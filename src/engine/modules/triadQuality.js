// ============================================================================
// 【出题模块·三和弦性质】triadQuality.js —— 大 / 小 / 增 / 减三和弦
// ============================================================================
// 模块角色：出题（Triad Quality Question Generation）
// 职责：随机构造一个原位三和弦（柱式或分解），让玩家判断性质。
// 链路位置：出题(本模块) → 播放和弦 → 作答(选性质) → 核对 → 错因
// 依赖：theory.js（随机 / id）、choice.js（通用判分）。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / TRIADS / createQuestion / spec / score / selfTest
//
// 三和弦 = 根音上叠两个三度。四种性质由"三音 / 五音"的半音数决定：
//   大三 [0,4,7] · 小三 [0,3,7] · 增三 [0,4,8] · 减三 [0,3,6]
// ============================================================================
import { makeId, pick, randInt, buildFromIntervals } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'triad-quality',
  name: '三和弦性质',
  category: '和弦',
  short: '三和弦',
  description: '听一个三和弦（柱式或分解），判断它是大 / 小 / 增 / 减三和弦。',
  interaction: 'choice',
}

// 四种三和弦的半音模板与中文名。
export const TRIADS = {
  M: { label: '大三和弦', intervals: [0, 4, 7] },
  m: { label: '小三和弦', intervals: [0, 3, 7] },
  A: { label: '增三和弦', intervals: [0, 4, 8] },
  d: { label: '减三和弦', intervals: [0, 3, 6] },
}

const QUALITIES = Object.keys(TRIADS)
const OPTIONS = QUALITIES.map((q) => ({ value: q, label: TRIADS[q].label }))

/**
 * 【出题】随机一个三和弦。
 * @returns {{
 *   id:string, quality:'M'|'m'|'A'|'d', rootMidi:number,
 *   midis:number[], mode:'block'|'arpeggio'
 * }}
 */
export function createQuestion() {
  const quality = pick(QUALITIES)
  const rootMidi = randInt(48, 60) // C3~C4 附近，声音厚实但不糊
  const midis = buildFromIntervals(rootMidi, TRIADS[quality].intervals)
  const mode = pick(['block', 'arpeggio'])
  return { id: makeId('tq'), quality, rootMidi, midis, mode }
}

export const spec = {
  prompt: '听一个三和弦，判断它的性质。',
  groups: () => [
    {
      key: 'quality',
      label: '性质',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.quality,
    },
  ],
  tags: (q) => [q.mode === 'block' ? '柱式' : '分解'],
  answerText: (q) => TRIADS[q.quality].label,
}

/**
 * 【核对】三和弦性质是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】额外检查三个音的音程结构是否与性质一致。
 */
export function selfTest() {
  const base = runChoiceSelfTest({ createQuestion, score, spec })
  const issues = [...base.issues]
  for (let i = 0; i < 100; i++) {
    const q = createQuestion()
    const expected = TRIADS[q.quality].intervals
    const actual = q.midis.map((m) => m - q.midis[0])
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      issues.push(`和弦结构不符：${q.quality} -> ${actual}`)
    }
    if (q.midis[0] !== q.rootMidi) issues.push('根音不是最低音')
  }
  return { ...base, ok: issues.length === 0, issues }
}
