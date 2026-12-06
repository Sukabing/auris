// ============================================================================
// 【核对模块·汇总】summary.js —— 选择型模块的整轮统计
// ============================================================================
// 模块角色：核对 / 汇总（Summary）
// 职责：把一轮练习里各题的 firstScore（标准化的 { total, dimensions }）
//       汇总成总结页需要的数字：平均分、完全正确率、各维度正确率。
// 链路位置：一轮最后一题结束 → 总结页（GenericSummaryView）读取本模块结果。
// 依赖：无。纯逻辑。
// 被谁调用：components/GenericSummaryView.jsx。
// 主要导出：summarizeDimensions()
//
// 说明：只统计首答（firstScore），重答不计入平均分，避免刷分。
// ============================================================================

/**
 * 【汇总】汇总一轮选择型练习（只用首答）。
 *
 * @param {Array<{firstScore: object|null}>} questions 一轮里的题目卡
 * @returns {null | {
 *   count: number,
 *   avgScore: number,
 *   fullRate: number,
 *   dimensions: Array<{key:string, label:string, rate:number}>
 * }}
 */
export function summarizeDimensions(questions) {
  const scored = (questions || []).filter((q) => q && q.firstScore)
  const n = scored.length
  if (n === 0) return null

  const avgScore = Math.round(
    scored.reduce((sum, q) => sum + q.firstScore.total, 0) / n,
  )
  const fullRate = Math.round(
    (scored.filter((q) => q.firstScore.total === 100).length / n) * 100,
  )

  // 按维度 key 累计"答对次数 / 出现次数"。
  const map = new Map()
  for (const q of scored) {
    const dims = q.firstScore.dimensions || []
    for (const d of dims) {
      if (!map.has(d.key)) {
        map.set(d.key, { key: d.key, label: d.label, ok: 0, total: 0 })
      }
      const rec = map.get(d.key)
      rec.total += 1
      if (d.correct) rec.ok += 1
    }
  }

  const dimensions = [...map.values()].map((d) => ({
    key: d.key,
    label: d.label,
    rate: d.total === 0 ? 0 : Math.round((d.ok / d.total) * 100),
  }))

  return { count: n, avgScore, fullRate, dimensions }
}
