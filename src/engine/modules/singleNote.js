// ============================================================================
// 【出题模块·单音】singleNote.js —— 调内单音听辨（唱名）
// ============================================================================
// 模块角色：出题（Single-Note Question Generation）
// 职责：先给一个主和弦确定调性，再给出一个调内音；玩家判断它的唱名
//       （do / re / mi / fa / sol / la / si）。
// 链路位置：出题(本模块) → 播放(主和弦 + 目标音) → 作答(选唱名) → 核对 → 错因
// 依赖：theory.js（随机 / 音名）、choice.js（通用判分）。
// 被谁调用：modules.js 注册表；scripts/selftest.mjs 通过 selfTest() 自检。
// 主要导出：meta / createQuestion / spec / score / selfTest
//
// 为什么用"调内唱名"而不是"绝对音名"：
//   绝对音高（无参考听音名）对多数人是长期训练目标，不适合当首练模块。
//   先听 Ⅰ 级主和弦建立调性，再判断调内音的唱名，才是大学视唱练耳的标准入口。
//   绝对音高训练留作后续独立模块（absolute-pitch）。
// ============================================================================
import { MAJOR_DEGREE_SEMITONES, SOLFEGE, makeId, pick, randInt, pcName } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'single-note',
  name: '单音听辨',
  category: '音高',
  short: '单音',
  description: '先听主和弦确定调性，再听一个调内音，判断它的唱名（do re mi…）。',
  interaction: 'choice',
}

// 只选白键大调（C D E F G A B），避免升降号把调名讲复杂。
const MAJOR_TONICS = [0, 2, 4, 5, 7, 9, 11]

// 七个唱名作为选项，value 用音级 1~7，便于和 answer.degree 直接比较。
const OPTIONS = SOLFEGE.map((label, i) => ({ value: i + 1, label }))

/**
 * 【出题】随机一个白键大调 + 一个调内音级，返回主和弦与目标音。
 * @returns {{
 *   id:string, tonicPc:number, keyName:string, degree:number,
 *   tonicMidi:number, targetMidi:number
 * }}
 */
export function createQuestion() {
  const tonicPc = pick(MAJOR_TONICS)
  const tonicMidi = 60 + tonicPc // 让主音落在 C4~B4 附近
  const degree = randInt(1, 7)
  const targetMidi = tonicMidi + MAJOR_DEGREE_SEMITONES[degree - 1]
  return {
    id: makeId('sn'),
    tonicPc,
    keyName: `${pcName(tonicPc)} 大调`,
    degree,
    tonicMidi,
    targetMidi,
  }
}

export const spec = {
  prompt: '先听主和弦（Ⅰ 级）确定调性，再听目标音，判断它的唱名。',
  groups: () => [
    {
      key: 'degree',
      label: '唱名',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.degree,
    },
  ],
  tags: (q) => [q.keyName],
  answerText: (q) => `${SOLFEGE[q.degree - 1]}（${q.keyName} 第 ${q.degree} 级）`,
}

/**
 * 【核对】判断唱名是否答对。
 * @param {object} question
 * @param {{degree:number}} answer
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】出题 / 选项 / 判分不变量。
 * @returns {{ok:boolean, rounds:number, issues:string[]}}
 */
export function selfTest() {
  return runChoiceSelfTest({ createQuestion, score, spec })
}
