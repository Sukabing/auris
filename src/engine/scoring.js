// ============================================================================
// scoring.js · 评分与汇总
// ----------------------------------------------------------------------------
// 设计原则（来自策划案 P0 决策）：
//   · 只按"实际作答的维度"计分，一道音程题拆成两个维度，各占一半：
//       度数 50 分 + 性质 50 分 = 满分 100。
//   · 首答、重答、辅助条件要分开记录；本文件只计算"这一题这一次作答"的分数，
//     至于是首答还是重答，由调用方（App.jsx）决定存到哪个字段。
// ============================================================================

export const DEGREE_WEIGHT = 50
export const QUALITY_WEIGHT = 50

/**
 * 给一次音程作答打分。
 *
 * @param {{degree:number, quality:string}} question 正确答案（题目本身）
 * @param {{degree:number, quality:string}} answer   玩家作答
 * @returns {{
 *   total: number,           总分 0 / 50 / 100
 *   degreeCorrect: boolean,  度数是否答对
 *   qualityCorrect: boolean, 性质是否答对
 *   degreeScore: number,     度数维度得分
 *   qualityScore: number     性质维度得分
 * }}
 *
 * 例：答对度数、答错性质 -> total 50，degreeCorrect true，qualityCorrect false。
 */
export function scoreInterval(question, answer) {
  const degreeCorrect = answer.degree === question.degree
  const qualityCorrect = answer.quality === question.quality
  return {
    total: (degreeCorrect ? DEGREE_WEIGHT : 0) + (qualityCorrect ? QUALITY_WEIGHT : 0),
    degreeCorrect,
    qualityCorrect,
    degreeScore: degreeCorrect ? DEGREE_WEIGHT : 0,
    qualityScore: qualityCorrect ? QUALITY_WEIGHT : 0,
  }
}

/**
 * 汇总一轮练习。注意：只用"首答"成绩（firstScore），
 * 重答成绩不计入，避免刷分把平均分抬高。
 *
 * @param {Array<{firstScore: object|null}>} questions 一轮里的所有题目卡
 * @returns {null | {
 *   count: number,      有效作答的题数
 *   avgScore: number,   平均匹配度（0~100 四舍五入）
 *   fullRate: number,   完全正确率（满分题占比，百分比）
 *   degreeRate: number, 度数正确率（百分比）
 *   qualityRate: number 性质正确率（百分比）
 * }}
 */
export function summarize(questions) {
  // 只统计有首答成绩的题；跳过（未作答）的题不计入分母。
  const scored = questions.filter((q) => q.firstScore)
  const n = scored.length
  if (n === 0) return null

  const avg = scored.reduce((s, q) => s + q.firstScore.total, 0) / n
  const full = scored.filter((q) => q.firstScore.total === 100).length
  const degreeOk = scored.filter((q) => q.firstScore.degreeCorrect).length
  const qualityOk = scored.filter((q) => q.firstScore.qualityCorrect).length

  return {
    count: n,
    avgScore: Math.round(avg),
    fullRate: Math.round((full / n) * 100),
    degreeRate: Math.round((degreeOk / n) * 100),
    qualityRate: Math.round((qualityOk / n) * 100),
  }
}
