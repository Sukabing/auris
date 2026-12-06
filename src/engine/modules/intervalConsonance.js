// ============================================================================
// 【出题模块·音程协和性】intervalConsonance.js —— 协和 / 不完全协和 / 不协和
// ============================================================================
// 模块角色：出题（Interval Consonance Question Generation）
// 职责：生成一个自然音程，让玩家判断它属于哪一类协和性。
// 链路位置：出题(本模块) → 播放音程 → 作答(选协和类别) → 核对 → 错因
// 依赖：engine/intervals.js（出题）、choice.js（通用判分）。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / createQuestion / spec / score / selfTest
//
// 分类口径（传统和声学，自然音程范围内）：
//   · 完全协和：纯四度、纯五度、纯八度（纯一度同音，不在此模块出题）
//   · 不完全协和：大/小三度、大/小六度
//   · 不协和：大/小二度、大/小七度（以及增减音程；本模块先不涉及三全音）
// ============================================================================
import { generateInterval } from '../intervals.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'interval-consonance',
  name: '音程协和性',
  category: '音程',
  short: '协和',
  description: '听两个音，判断它们的协和性：完全协和 / 不完全协和 / 不协和。',
  interaction: 'choice',
}

const OPTIONS = [
  { value: 'perfect', label: '完全协和' },
  { value: 'imperfect', label: '不完全协和' },
  { value: 'dissonant', label: '不协和' },
]

/**
 * 【分类】给一个自然音程归类。
 * @param {{degree:number, quality:string}} q
 * @returns {'perfect'|'imperfect'|'dissonant'}
 */
export function classify(q) {
  const { degree, quality } = q
  // 纯音程里的完全协和：纯四、纯五、纯八（排除同度）。
  if (quality === 'P' && [4, 5, 8].includes(degree)) return 'perfect'
  // 大小三、六度：不完全协和。
  if ((quality === 'M' || quality === 'm') && [3, 6].includes(degree)) return 'imperfect'
  // 剩下的自然音程（二度、七度）是不协和。
  return 'dissonant'
}

/**
 * 【出题】随机一个二度～八度的自然音程。
 */
export function createQuestion() {
  return generateInterval({ minDegree: 2, maxDegree: 8 })
}

export const spec = {
  prompt: '听两个音，判断它们的协和性。',
  groups: () => [
    {
      key: 'consonance',
      label: '协和性',
      weight: 100,
      options: OPTIONS,
      correct: (q) => classify(q),
    },
  ],
  tags: (q) => [
    q.mode === 'harmonic' ? '和声音程' : '旋律音程',
    q.direction === 'asc' ? '上行' : '下行',
  ],
  answerText: (q) => OPTIONS.find((o) => o.value === classify(q)).label,
}

/**
 * 【核对】协和性是否答对。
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
