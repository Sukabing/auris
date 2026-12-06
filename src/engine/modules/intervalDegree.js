// ============================================================================
// 【出题模块·音程度数】intervalDegree.js —— 只判"度数"的音程题
// ============================================================================
// 模块角色：出题（Interval Degree Question Generation）
// 职责：复用音程出题器，但只让玩家判断"度数"（二度～八度），性质不判。
// 链路位置：出题(本模块) → 播放音程 → 作答(选度数) → 核对 → 错因
// 依赖：engine/intervals.js（音程数据与出题）、choice.js（通用判分）。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / createQuestion / spec / score / selfTest
//
// 与 interval.js（度数+性质双维）的区别：
//   这是"单项专练"——降低认知负担，适合刚入门或专门补度数感。
// ============================================================================
import { generateInterval, DEGREE_LABEL } from '../intervals.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'interval-degree',
  name: '音程度数',
  category: '音程',
  short: '度数',
  description: '听两个音，只判断它们的度数（二度到八度）。',
  interaction: 'choice',
}

// 二度～八度。排除一度（同音），因为两音相同无法训练"距离感"。
const DEGREES = [2, 3, 4, 5, 6, 7, 8]
const OPTIONS = DEGREES.map((d) => ({ value: d, label: DEGREE_LABEL[d] }))

/**
 * 【出题】随机生成一个二度～八度的自然音程。
 * @returns {object} 与 generateInterval 相同的题目结构
 */
export function createQuestion() {
  return generateInterval({ minDegree: 2, maxDegree: 8 })
}

export const spec = {
  prompt: '听两个音，判断它们的度数（从第 1 个音数到第 2 个音）。',
  groups: () => [
    {
      key: 'degree',
      label: '度数',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.degree,
    },
  ],
  tags: (q) => [
    q.mode === 'harmonic' ? '和声音程' : '旋律音程',
    q.direction === 'asc' ? '上行' : '下行',
  ],
  answerText: (q) => DEGREE_LABEL[q.degree],
}

/**
 * 【核对】度数是否答对。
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
