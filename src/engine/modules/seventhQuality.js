// ============================================================================
// 【出题模块·七和弦性质】seventhQuality.js —— 大小七 / 小小七 / 减小七 / 减减七
// ============================================================================
// 模块角色：出题（Seventh Chord Quality Question Generation）
// 职责：随机构造一个原位七和弦（柱式或分解），让玩家判断性质。
// 链路位置：出题(本模块) → 播放和弦 → 作答(选性质) → 核对 → 错因
// 依赖：theory.js、choice.js。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / SEVENTHS / createQuestion / spec / score / selfTest
//
// 七和弦 = 三和弦 + 七音。本模块取四种常见性质：
//   大小七 [0,4,7,10] · 小小七 [0,3,7,10] · 减小七 [0,3,6,10] · 减减七 [0,3,6,9]
// ============================================================================
import { makeId, pick, randInt, buildFromIntervals } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'seventh-quality',
  name: '七和弦性质',
  category: '和弦',
  short: '七和弦',
  description: '听一个七和弦，判断它是大小七 / 小小七 / 减小七 / 减减七。',
  interaction: 'choice',
}

export const SEVENTHS = {
  Mm7: { label: '大小七和弦', intervals: [0, 4, 7, 10] },
  mm7: { label: '小小七和弦', intervals: [0, 3, 7, 10] },
  dm7: { label: '减小七和弦', intervals: [0, 3, 6, 10] },
  dd7: { label: '减减七和弦', intervals: [0, 3, 6, 9] },
}

const QUALITIES = Object.keys(SEVENTHS)
const OPTIONS = QUALITIES.map((q) => ({ value: q, label: SEVENTHS[q].label }))

/**
 * 【出题】随机一个七和弦。
 * @returns {{
 *   id:string, quality:string, rootMidi:number,
 *   midis:number[], mode:'block'|'arpeggio'
 * }}
 */
export function createQuestion() {
  const quality = pick(QUALITIES)
  const rootMidi = randInt(45, 57) // A2~A3 附近，七和弦更厚
  const midis = buildFromIntervals(rootMidi, SEVENTHS[quality].intervals)
  const mode = pick(['block', 'arpeggio'])
  return { id: makeId('sq'), quality, rootMidi, midis, mode }
}

export const spec = {
  prompt: '听一个七和弦，判断它的性质。',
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
  answerText: (q) => SEVENTHS[q.quality].label,
}

/**
 * 【核对】七和弦性质是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】额外检查四个音的音程结构。
 */
export function selfTest() {
  const base = runChoiceSelfTest({ createQuestion, score, spec })
  const issues = [...base.issues]
  for (let i = 0; i < 100; i++) {
    const q = createQuestion()
    const expected = SEVENTHS[q.quality].intervals
    const actual = q.midis.map((m) => m - q.midis[0])
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      issues.push(`和弦结构不符：${q.quality} -> ${actual}`)
    }
  }
  return { ...base, ok: issues.length === 0, issues }
}
