// ============================================================================
// 【出题模块·音阶/调式类型】scaleType.js —— 听音阶判调式
// ============================================================================
// 模块角色：出题（Scale / Mode Type Question Generation）
// 职责：随机一个调式模板，从某主音向上弹一拍音阶，让玩家判断调式类型。
// 链路位置：出题(本模块) → 播放音阶 → 作答(选调式) → 核对 → 错因
// 依赖：theory.js、choice.js。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / SCALES / createQuestion / spec / score / selfTest
//
// 收录的调式（覆盖大学练耳常见的自然/和声/旋律大小调与五声调式）：
//   自然大调、自然小调、和声小调、旋律小调（上行）、五声大调式（宫）、五声小调式（羽）
// ============================================================================
import { makeId, pick, randInt, buildFromIntervals, pcName } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'scale-type',
  name: '音阶与调式',
  category: '调式',
  short: '音阶',
  description: '听一条上行音阶，判断它是自然大调、小调还是五声调式。',
  interaction: 'choice',
}

export const SCALES = {
  major: { label: '自然大调', intervals: [0, 2, 4, 5, 7, 9, 11, 12] },
  naturalMinor: { label: '自然小调', intervals: [0, 2, 3, 5, 7, 8, 10, 12] },
  harmonicMinor: { label: '和声小调', intervals: [0, 2, 3, 5, 7, 8, 11, 12] },
  melodicMinor: { label: '旋律小调（上行）', intervals: [0, 2, 3, 5, 7, 9, 11, 12] },
  pentatonicMajor: { label: '五声大调式（宫）', intervals: [0, 2, 4, 7, 9, 12] },
  pentatonicMinor: { label: '五声小调式（羽）', intervals: [0, 3, 5, 7, 10, 12] },
}

const TYPES = Object.keys(SCALES)
const OPTIONS = TYPES.map((t) => ({ value: t, label: SCALES[t].label }))

/**
 * 【出题】随机调式 + 随机主音。
 * @returns {{
 *   id:string, type:string, rootMidi:number, notes:number[]
 * }}
 */
export function createQuestion() {
  const type = pick(TYPES)
  const rootMidi = randInt(55, 64) // G3~E4
  const notes = buildFromIntervals(rootMidi, SCALES[type].intervals)
  return { id: makeId('sc'), type, rootMidi, notes }
}

export const spec = {
  prompt: '听一条上行的音阶，判断它的调式类型。',
  groups: () => [
    {
      key: 'type',
      label: '调式',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.type,
    },
  ],
  tags: (q) => [`从 ${pcName(q.rootMidi)} 起`],
  answerText: (q) => SCALES[q.type].label,
}

/**
 * 【核对】调式类型是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】额外检查音数与该调式的半音模板一致。
 */
export function selfTest() {
  const base = runChoiceSelfTest({ createQuestion, score, spec })
  const issues = [...base.issues]
  for (let i = 0; i < 100; i++) {
    const q = createQuestion()
    const expected = SCALES[q.type].intervals
    const actual = q.notes.map((n) => n - q.notes[0])
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      issues.push(`音阶结构不符：${q.type}`)
    }
  }
  return { ...base, ok: issues.length === 0, issues }
}
