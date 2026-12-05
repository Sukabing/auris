// 评分：按实际作答维度计分（度数 50 + 性质 50）

export const DEGREE_WEIGHT = 50
export const QUALITY_WEIGHT = 50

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
 * 汇总一轮练习（只用首答成绩）。
 * @param {Array} questions 每个元素含 firstScore
 */
export function summarize(questions) {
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
