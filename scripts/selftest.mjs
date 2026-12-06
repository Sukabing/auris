// ============================================================================
// 【自检脚本】selftest.mjs —— 一次性验证全部练耳模块的纯逻辑
// ============================================================================
// 模块角色：测试 / 自检（Module Self-Test Runner）
// 职责：
//   1. 汇总各模块自带的 selfTest()（出题不变量 + 满分 = 100）；
//   2. 给音程、节奏两个"老模块"补上等价的随机不变量检查；
//   3. 检查全部模块元数据字段齐全、id 不重复。
// 链路位置：开发期命令行工具；不进入浏览器构建产物。
// 依赖：src/engine 下的纯逻辑模块（不含 React / Tone.js）。
// 被谁调用：npm run test（见 package.json）。
// 退出码：全部通过 0；有失败 1（方便 CI / pre-push 使用）。
//
// 用法：
//   npm run test
// ============================================================================
import * as singleNote from '../src/engine/modules/singleNote.js'
import * as intervalDegree from '../src/engine/modules/intervalDegree.js'
import * as intervalQuality from '../src/engine/modules/intervalQuality.js'
import * as intervalConsonance from '../src/engine/modules/intervalConsonance.js'
import * as triadQuality from '../src/engine/modules/triadQuality.js'
import * as triadInversion from '../src/engine/modules/triadInversion.js'
import * as seventhQuality from '../src/engine/modules/seventhQuality.js'
import * as scaleType from '../src/engine/modules/scaleType.js'
import * as meter from '../src/engine/modules/meter.js'
import { rhythmDotted, rhythmSyncopation } from '../src/engine/modules/rhythmStyle.js'

import { generateInterval } from '../src/engine/intervals.js'
import { scoreInterval } from '../src/engine/scoring.js'
import { generateRhythm, totalDuration } from '../src/engine/rhythm.js'
import { scoreRhythm } from '../src/engine/rhythmScoring.js'
import { readFileSync } from 'node:fs'

// ── §1 测试清单 ─────────────────────────────────────────────────────────────

const choiceModules = [
  singleNote,
  intervalDegree,
  intervalQuality,
  intervalConsonance,
  triadQuality,
  triadInversion,
  seventhQuality,
  scaleType,
  meter,
]

// 每个条目：{ name, run() -> {ok, rounds, issues} }
const tests = choiceModules.map((mod) => ({
  name: mod.meta.name,
  run: () => mod.selfTest(),
}))

tests.push(
  {
    name: rhythmDotted.meta.name,
    run: () => rhythmDotted.selfTest(),
  },
  {
    name: rhythmSyncopation.meta.name,
    run: () => rhythmSyncopation.selfTest(),
  },
  {
    name: '音程听辨（老模块）',
    run: () => testInterval(),
  },
  {
    name: '节奏听写（老模块）',
    run: () => testRhythm(),
  },
  {
    name: '模块元数据契约',
    run: () => testMeta(),
  },
  {
    name: '注册表接线',
    run: () => testWiring(),
  },
)

// ── §2 老模块的等价不变量 ───────────────────────────────────────────────────

/**
 * 音程：反复出题，检查音高走向与「满分 = 100」。
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
function testInterval() {
  const issues = []
  for (let i = 0; i < 2000; i++) {
    const q = generateInterval()
    const diff = q.secondMidi - q.rootMidi
    if (q.direction === 'asc' && diff !== q.semitones) {
      issues.push(`上行半音数不符：${diff} != ${q.semitones}`)
    }
    if (q.direction === 'desc' && diff !== -q.semitones) {
      issues.push(`下行半音数不符：${diff} != ${-q.semitones}`)
    }
    if (!q.id) issues.push('题目缺少 id')
    const full = scoreInterval(q, { degree: q.degree, quality: q.quality })
    if (full.total !== 100) issues.push(`满分不是 100（${full.total}）`)
    if (issues.length > 10) break
  }
  return { ok: issues.length === 0, rounds: 2000, issues }
}

/**
 * 节奏：反复出题，检查铺满一小节、无连续休止、首音不是休止、满分 = 100。
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
function testRhythm() {
  const issues = []
  for (let i = 0; i < 3000; i++) {
    const q = generateRhythm()
    if (totalDuration(q.events) !== q.slotCount) issues.push('未铺满一小节')
    if (q.events[0].isRest) issues.push('首音是休止')
    if (q.events.filter((e) => !e.isRest).length < 2) issues.push('音符少于 2 个')
    for (let k = 1; k < q.events.length; k++) {
      if (q.events[k].isRest && q.events[k - 1].isRest) issues.push('出现连续休止')
      if (q.events[k].start !== q.events[k - 1].start + q.events[k - 1].duration) {
        issues.push('事件没有首尾相接')
      }
    }
    if (scoreRhythm(q, q.events).total !== 100) issues.push('满分不是 100')
    if (issues.length > 10) break
  }
  return { ok: issues.length === 0, rounds: 3000, issues }
}

// ── §3 模块元数据契约 ───────────────────────────────────────────────────────

/**
 * 每个模块都必须有 id / name / category / interaction / description，
 * 且 id 全局唯一。这是地图与实验台按 id 调用的前提。
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
function testMeta() {
  const issues = []
  const seen = new Set()
  const all = [
    ...choiceModules.map((m) => m.meta),
    rhythmDotted.meta,
    rhythmSyncopation.meta,
  ]
  for (const meta of all) {
    for (const key of ['id', 'name', 'category', 'interaction', 'description']) {
      if (!meta[key]) issues.push(`${meta.id || '(无 id)'} 缺少 ${key}`)
    }
    if (seen.has(meta.id)) issues.push(`id 重复：${meta.id}`)
    seen.add(meta.id)
  }
  return { ok: issues.length === 0, rounds: all.length, issues }
}

/**
 * 注册表接线：读 src/modules.js（不能直接 import：里面有 JSX / Tone），
 * 解析 MODULE_ORDER，确认每个已实现模块都进了展示顺序。
 * 这是"新模块写完忘了接线"的兜底检查。
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
function testWiring() {
  const issues = []
  const text = readFileSync(new URL('../src/modules.js', import.meta.url), 'utf8')
  const block = text.match(/export const MODULE_ORDER = \[([\s\S]*?)\]/)
  if (!block) {
    return { ok: false, rounds: 0, issues: ['找不到 MODULE_ORDER'] }
  }
  const order = [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
  const engineIds = [
    ...choiceModules.map((m) => m.meta.id),
    rhythmDotted.meta.id,
    rhythmSyncopation.meta.id,
  ]
  for (const id of engineIds) {
    if (!order.includes(id)) issues.push(`模块未进 MODULE_ORDER：${id}`)
  }
  if (new Set(order).size !== order.length) issues.push('MODULE_ORDER 有重复 id')
  // 11 个 engine 模块 + interval + rhythm 两个老模块 = 13。
  const expected = engineIds.length + 2
  if (order.length !== expected) {
    issues.push(`MODULE_ORDER 数量 ${order.length}，期望 ${expected}`)
  }
  return { ok: issues.length === 0, rounds: order.length, issues }
}

// ── §4 运行与输出 ───────────────────────────────────────────────────────────
let failed = 0
console.log('\n听界 Auris · 练耳模块自检\n' + '='.repeat(46))

for (const t of tests) {
  let result
  try {
    result = t.run()
  } catch (e) {
    result = { ok: false, rounds: 0, issues: [`运行抛错：${e.message}`] }
  }
  const mark = result.ok ? 'PASS' : 'FAIL'
  console.log(`${mark}  ${t.name.padEnd(18, '　')} ${result.rounds} 次`)
  if (!result.ok) {
    failed += 1
    for (const issue of result.issues) console.log(`      · ${issue}`)
  }
}

console.log('='.repeat(46))
if (failed === 0) {
  console.log(`全部通过（${tests.length} 项）\n`)
  process.exit(0)
} else {
  console.log(`有 ${failed} 项失败\n`)
  process.exit(1)
}
