// ============================================================================
// 【自检脚本·接线】wirecheck.mjs —— 验证模块注册表与真实调用链
// ============================================================================
// 模块角色：测试 / 集成自检（Registry & Wiring Check）
// 职责：
//   1. 用 Vite 的 SSR 加载器真实 import src/modules.js（含 JSX 界面与 Tone 播放模块），
//      确认注册表能正常求值、没有漏接线；
//   2. 检查全部已注册模块的 id / storageKey 唯一、作答与总结界面齐全；
//   3. 每个模块出 60 题，用"标准答案"作答，必须恰好 100 分。
// 链路位置：开发期命令行工具；比 selftest.mjs 更接近浏览器真实加载。
// 依赖：vite（SSR 加载）、src/modules.js 及其全部依赖。
// 被谁调用：npm run test:wire / npm run test:all。
// 退出码：全部通过 0；有失败 1。
// ============================================================================
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const ROUNDS = 60

const server = await createServer({
  root,
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

let failed = false

try {
  const m = await server.ssrLoadModule('/src/modules.js')
  const mods = m.listModules()

  console.log('\n听界 Auris · 模块接线自检\n' + '='.repeat(46))
  console.log(`模块数量：${mods.length}（展示顺序 ${m.MODULE_ORDER.length}）`)
  if (mods.length !== m.MODULE_ORDER.length) {
    console.log('FAIL 模块数量与展示顺序不一致')
    failed = true
  }

  const ids = new Set()
  const keys = new Set()

  for (const mod of mods) {
    const issues = []

    if (!mod.id) issues.push('缺少 id')
    if (ids.has(mod.id)) issues.push(`id 重复：${mod.id}`)
    ids.add(mod.id)

    if (!mod.storageKey) issues.push('缺少 storageKey')
    if (keys.has(mod.storageKey)) issues.push(`storageKey 重复：${mod.storageKey}`)
    keys.add(mod.storageKey)

    if (typeof mod.createQuestion !== 'function') issues.push('缺少 createQuestion')
    if (typeof mod.score !== 'function') issues.push('缺少 score')
    if (typeof mod.play !== 'function') issues.push('缺少 play')
    if (!mod.QuestionView) issues.push('缺少 QuestionView')
    if (!mod.SummaryView) issues.push('缺少 SummaryView')

    for (let i = 0; i < ROUNDS; i++) {
      const q = mod.createQuestion()
      if (!q || !q.id) {
        issues.push('题目缺少 id')
        break
      }

      // 按模块类型构造"标准答案"。
      let answer
      if (mod.spec) {
        answer = {}
        for (const g of mod.spec.groups(q)) answer[g.key] = g.correct(q)
      } else if (mod.id === 'interval') {
        answer = { degree: q.degree, quality: q.quality }
      } else {
        answer = q.events // 节奏类：标准事件序列
      }

      const score = mod.score(q, answer)
      if (!score || score.total !== 100) {
        issues.push(`标准答案不是 100 分（${score && score.total}）`)
        break
      }
    }

    if (issues.length === 0) {
      console.log(`PASS  ${mod.id.padEnd(20)} ${ROUNDS} 题`)
    } else {
      failed = true
      console.log(`FAIL  ${mod.id.padEnd(20)}`)
      for (const issue of issues) console.log(`      · ${issue}`)
    }
  }
} catch (e) {
  failed = true
  console.log('FAIL 注册表加载失败：' + e.message)
} finally {
  await server.close()
}

console.log('='.repeat(46))
if (!failed) {
  console.log('接线自检全部通过\n')
  process.exit(0)
} else {
  console.log('接线自检有失败\n')
  process.exit(1)
}
