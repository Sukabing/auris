// ============================================================================
// 【出题模块·音程性质】intervalQuality.js —— 只判"性质"的音程题
// ============================================================================
// 模块角色：出题（Interval Quality Question Generation）
// 职责：生成一个音程，让玩家只判断性质：纯 / 大 / 小 / 增 / 减。
// 链路位置：出题(本模块) → 播放音程 → 作答(选性质) → 核对 → 错因
// 依赖：engine/intervals.js（半音表与显示名）、theory.js、choice.js。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / createQuestion / spec / score / selfTest
//
// 与 intervals.js 的区别：
//   · 原音程模块只出自然音程（纯/大/小），本模块额外加入增/减音程，
//     用来专练"性质"这一个维度。
//   · 增/减音程与其它度数的自然音程可能半音数相同（例如减三度 = 大二度），
//     光靠听无法区分；所以本题会把「度数」直接告诉玩家，
//     玩家只需在半音数基础上判断性质。这样增/减才有听辨意义。
// ============================================================================
import { SEMITONES, QUALITY_LABEL, DEGREE_LABEL } from '../intervals.js'
import { makeId, pick, randInt } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'interval-quality',
  name: '音程性质',
  category: '音程',
  short: '性质',
  description: '度数已知，听两个音判断音程性质：纯、大、小、增、减。',
  interaction: 'choice',
}

// 精心挑选的"度数 + 性质"组合：都落在常规音区；
// 因为度数会直接告诉玩家，同一度数下各性质半音数不同，所以都能判断。
const PAIRS = [
  [2, 'M'], [2, 'm'], [2, 'A'],
  [3, 'M'], [3, 'm'], [3, 'd'],
  [4, 'P'], [4, 'A'],
  [5, 'P'], [5, 'd'],
  [6, 'M'], [6, 'm'], [6, 'A'], [6, 'd'],
  [7, 'M'], [7, 'm'], [7, 'd'],
  [8, 'P'],
]

// 五种性质的中文名（选项文字统一从这里取）。
const QUALITY_OPTIONS = ['P', 'M', 'm', 'A', 'd'].map((q) => ({
  value: q,
  label: QUALITY_LABEL[q],
}))

// 每个度数只给"可能存在"的性质，避免出现"纯二度"这种不存在的选项。
//   1/4/5/8 度：纯、增、减
//   2/3/6/7 度：大、小、增、减
function optionsFor(degree) {
  const allowed = [4, 5, 8].includes(degree) ? ['P', 'A', 'd'] : ['M', 'm', 'A', 'd']
  return QUALITY_OPTIONS.filter((o) => allowed.includes(o.value))
}

/**
 * 【出题】随机一个（度数, 性质）组合并计算两个音高。
 * @returns {{
 *   id:string, degree:number, quality:string, semitones:number,
 *   rootMidi:number, secondMidi:number, direction:'asc'|'desc',
 *   mode:'melodic'|'harmonic'
 * }}
 */
export function createQuestion() {
  const [degree, quality] = pick(PAIRS)
  const semitones = SEMITONES[`${degree}${quality}`]
  const rootMidi = randInt(57, 72)
  const direction = pick(['asc', 'desc'])
  const mode = pick(['melodic', 'harmonic'])
  const secondMidi = direction === 'asc' ? rootMidi + semitones : rootMidi - semitones
  return {
    id: makeId('iq'),
    degree,
    quality,
    semitones,
    rootMidi,
    secondMidi,
    direction,
    mode,
  }
}

export const spec = {
  prompt: (q) => `这是一个${DEGREE_LABEL[q.degree]}（度数已知），判断它的性质。`,
  groups: (q) => [
    {
      key: 'quality',
      label: '性质',
      weight: 100,
      options: optionsFor(q.degree),
      correct: (q) => q.quality,
    },
  ],
  tags: (q) => [
    DEGREE_LABEL[q.degree],
    q.mode === 'harmonic' ? '和声音程' : '旋律音程',
    q.direction === 'asc' ? '上行' : '下行',
  ],
  answerText: (q) => `${QUALITY_LABEL[q.quality]}${DEGREE_LABEL[q.degree]}`,
}

/**
 * 【核对】性质是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】
 */
export function selfTest() {
  return runChoiceSelfTest({ createQuestion, score, spec })
}
