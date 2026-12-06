// ============================================================================
// 【出题模块·节奏风格】rhythmStyle.js —— 附点 / 切分 节奏专练
// ============================================================================
// 模块角色：出题（Rhythm Style Question Generation）
// 职责：用"人工校对过的节奏型库"出题，而不是纯随机拼时值；
//       保证附点题一定含附点、切分题一定含跨拍切分。
// 链路位置：出题(本模块) → 播放(playRhythm) → 拼装作答 → scoreRhythm → 错因
// 依赖：engine/rhythm.js（节奏块 / 事件换算 / 从节奏型出题）、
//       engine/rhythmScoring.js（自检时验证满分）。
// 被谁调用：modules.js 注册表；scripts/selftest.mjs 通过 selfTest() 自检。
// 主要导出：rhythmDotted / rhythmSyncopation（各含 meta/createQuestion/selfTest）
//
// 时间单位仍是 16 分音符（1 拍 = 4 格）：
//   附点四分 = 6 格，附点八分 = 3 格，四分 = 4，八分 = 2。
// 每个节奏型都严格铺满一小节，出题器会再做一次校验。
// ============================================================================
import {
  DOTTED_BLOCKS,
  SYNC_BLOCKS,
  generateRhythmFromPatterns,
  totalDuration,
} from '../rhythm.js'
import { scoreRhythm } from '../rhythmScoring.js'

// ── 附点节奏 ────────────────────────────────────────────────────────────────

// 每个 pattern 是一串音符时值（格），必须恰好填满 beats×4 格。
const DOTTED_GROUPS = [
  {
    beats: 4,
    patterns: [
      [6, 2, 8],
      [8, 6, 2],
      [6, 2, 4, 4],
      [4, 6, 2, 4],
      [4, 4, 6, 2],
      [2, 6, 4, 4],
      [6, 2, 2, 6],
    ],
  },
  {
    beats: 3,
    patterns: [
      [6, 2, 4],
      [4, 6, 2],
      [6, 6],
      [2, 6, 4],
    ],
  },
  {
    beats: 2,
    patterns: [[6, 2]],
  },
]

export const rhythmDotted = {
  meta: {
    id: 'rhythm-dotted',
    name: '附点节奏',
    category: '节奏',
    short: '附点',
    description: '听一小节含附点音符的节奏，用节奏块拼出来。',
    interaction: 'sequence',
  },
  createQuestion: () =>
    generateRhythmFromPatterns(DOTTED_GROUPS, { blocks: DOTTED_BLOCKS }),
  selfTest: () => testRhythmStyle(DOTTED_GROUPS, '附点节奏'),
}

// ── 切分节奏 ────────────────────────────────────────────────────────────────

// 切分的关键：某个音从弱拍（或弱位）开始，并跨过下一个强拍。
// 例如 [4,2,4,2,4] 的第 2 个音从第 6 格（第 2 拍后半）开始、持续 4 格，跨过第 3 拍。
const SYNC_GROUPS = [
  {
    beats: 4,
    patterns: [
      [4, 2, 4, 2, 4],
      [2, 4, 4, 2, 4],
      [4, 4, 2, 4, 2],
      [2, 2, 4, 2, 2, 4],
      [4, 2, 2, 4, 4],
      [2, 4, 2, 4, 4],
      [4, 2, 4, 4, 2],
    ],
  },
  {
    beats: 3,
    patterns: [
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 2, 4],
    ],
  },
  {
    beats: 2,
    patterns: [
      [4, 2, 2],
      [2, 4, 2],
    ],
  },
]

export const rhythmSyncopation = {
  meta: {
    id: 'rhythm-syncopation',
    name: '切分节奏',
    category: '节奏',
    short: '切分',
    description: '听一小节含切分音的节奏，用节奏块拼出来。',
    interaction: 'sequence',
  },
  createQuestion: () =>
    generateRhythmFromPatterns(SYNC_GROUPS, { blocks: SYNC_BLOCKS }),
  selfTest: () => testRhythmStyle(SYNC_GROUPS, '切分节奏'),
}

// ── 自检 ────────────────────────────────────────────────────────────────────

/**
 * 【自检】反复出题，检查：
 *   · 每个节奏型恰好铺满一小节；
 *   · 首音不是休止、至少有 2 个音符；
 *   · 用标准答案作答时 scoreRhythm 恰好 100。
 *
 * @param {Array<{beats:number, patterns:number[][]}>} groups
 * @param {string} name
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
function testRhythmStyle(groups, name) {
  const issues = []
  const push = (m) => {
    if (issues.length < 10) issues.push(m)
  }
  for (let i = 0; i < 400; i++) {
    let q
    try {
      q = generateRhythmFromPatterns(groups, {})
    } catch (e) {
      push(`出题抛错：${e.message}`)
      continue
    }
    if (totalDuration(q.events) !== q.slotCount) push('未铺满一小节')
    if (q.events[0].isRest) push('首音是休止')
    if (q.events.filter((e) => !e.isRest).length < 2) push('音符太少')
    const s = scoreRhythm(q, q.events)
    if (s.total !== 100) push(`满分不是 100（${s.total}）`)
  }
  return { ok: issues.length === 0, rounds: 400, issues, name }
}
