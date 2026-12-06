// ============================================================================
// 【核对模块·节奏】rhythmScoring.js —— 节奏序列判分
// ============================================================================
// 模块角色：核对（Rhythm Answer Checking / Scoring）
// 职责：把玩家的节奏序列与标准答案按"拍位"逐格比对，产出分项分与逐格错位标记。
// 链路位置：出题 → 播放 → 作答 → 核对(本模块) → 错因 → 同类新题
// 依赖：无。纯逻辑，不依赖 React / DOM。
// 被谁调用：RhythmQuestionView.jsx（提交后算分并展示错位）
//           App.jsx（写存档前再核对一次）
//           RhythmSummaryView.jsx（整轮汇总）
// 主要导出：scoreRhythm()     单题核对
//           summarizeRhythm() 整轮汇总
//           ATTACK_WEIGHT / DURATION_WEIGHT / REST_WEIGHT
//
// 评分口径（来自策划案「节奏型」）：
//   · 起音 60：2 × 匹配起音数 ÷ (标准起音数 + 作答起音数)。
//       起音 = 音符的起始格；按拍位一对一匹配，整体平移不算对。
//   · 时值 30：标准音符事件为分母；起音对齐且时值相同才计。30 × 正确数 ÷ 标准音符数。
//   · 休止 10：休止结构。标准无休止时关闭该项，总分按 100 归一化。
//       有休止时：10 × 2 × 匹配休止数 ÷ (标准休止数 + 作答休止数)。
//   · 目标漏一个音，其它对的音仍得分；整条提前半拍不能靠平移拿满分。
//
// 本文件分三段：
//   §1 权重与工具
//   §2 单题核对 scoreRhythm()
//   §3 整轮汇总 summarizeRhythm()
// ============================================================================

// ── §1 权重与工具 ──────────────────────────────────────────────────────────

export const ATTACK_WEIGHT = 60 // 起音项满分
export const DURATION_WEIGHT = 30 // 时值项满分
export const REST_WEIGHT = 10 // 休止项满分

// 按 start 建索引（同一 start 只应有一个事件）。
function indexByStart(events) {
  const map = new Map()
  for (const e of events) map.set(e.start, e)
  return map
}

// ── §2 单题核对 ────────────────────────────────────────────────────────────

/**
 * 【核对】给一次节奏作答打分。
 *
 * @param {object} question 标准答案（含 events / slotCount / beats）
 * @param {Array<{start:number, duration:number, isRest:boolean}>} answer 玩家作答事件
 * @returns {{
 *   total: number,
 *   attackScore: number, durationScore: number, restScore: number,
 *   restDisabled: boolean,
 *   matchedAttacks: number, stdAttackCount: number, ansAttackCount: number,
 *   durationCorrect: number, stdNoteCount: number,
 *   matchedRests: number, stdRestCount: number, ansRestCount: number,
 *   marks: string[]  // 每个 16 分格的比对状态，供界面画错位
 * }}
 * marks 取值：'ok' 两方都有且时值同 | 'duration' 起音同但时值不同 |
 *            'missed' 标准有、作答漏 | 'extra' 作答多 | 'idle' 都没有
 */
export function scoreRhythm(question, answer) {
  const std = question.events || []
  const ans = answer || []
  const stdMap = indexByStart(std)
  const ansMap = indexByStart(ans)

  const stdNotes = std.filter((e) => !e.isRest)
  const ansNotes = ans.filter((e) => !e.isRest)
  const stdAttacks = new Set(stdNotes.map((e) => e.start))
  const ansAttacks = new Set(ansNotes.map((e) => e.start))

  // —— 起音 60：F1 式，按 start 集合交集匹配 ——
  let matchedAttacks = 0
  for (const s of stdAttacks) if (ansAttacks.has(s)) matchedAttacks += 1
  const attackDenom = stdAttacks.size + ansAttacks.size
  const attackScore = attackDenom === 0 ? 0 : (ATTACK_WEIGHT * 2 * matchedAttacks) / attackDenom

  // —— 时值 30：标准音符为分母，起音对齐且时值相同才计 ——
  let durationCorrect = 0
  for (const se of stdNotes) {
    const ae = ansMap.get(se.start)
    if (ae && !ae.isRest && ae.duration === se.duration) durationCorrect += 1
  }
  const durationScore =
    stdNotes.length === 0 ? 0 : (DURATION_WEIGHT * durationCorrect) / stdNotes.length

  // —— 休止 10：标准无休止则关闭 ——
  const stdRests = std.filter((e) => e.isRest)
  const ansRests = ans.filter((e) => e.isRest)
  const restDisabled = stdRests.length === 0
  let restScore = 0
  let matchedRests = 0
  if (!restDisabled) {
    for (const sr of stdRests) {
      const ar = ansMap.get(sr.start)
      if (ar && ar.isRest && ar.duration === sr.duration) matchedRests += 1
    }
    const denom = stdRests.length + ansRests.length
    restScore = denom === 0 ? 0 : (REST_WEIGHT * 2 * matchedRests) / denom
  }

  // —— 总分：休止禁用时把 90 分归一到 100 ——
  const total = restDisabled
    ? ((attackScore + durationScore) / (ATTACK_WEIGHT + DURATION_WEIGHT)) * 100
    : attackScore + durationScore + restScore

  // —— 逐格标记，供界面标出漏音 / 多音 / 时值不同 ——
  const marks = []
  for (let s = 0; s < question.slotCount; s++) {
    const stdHas = stdAttacks.has(s)
    const ansHas = ansAttacks.has(s)
    if (stdHas && ansHas) {
      const se = stdMap.get(s)
      const ae = ansMap.get(s)
      marks.push(se && ae && se.duration === ae.duration ? 'ok' : 'duration')
    } else if (stdHas) {
      marks.push('missed')
    } else if (ansHas) {
      marks.push('extra')
    } else {
      marks.push('idle')
    }
  }

  return {
    total: Math.round(total),
    attackScore,
    durationScore,
    restScore,
    restDisabled,
    matchedAttacks,
    stdAttackCount: stdAttacks.size,
    ansAttackCount: ansAttacks.size,
    durationCorrect,
    stdNoteCount: stdNotes.length,
    matchedRests,
    stdRestCount: stdRests.length,
    ansRestCount: ansRests.length,
    marks,
  }
}

// ── §3 整轮汇总 ────────────────────────────────────────────────────────────

/**
 * 【核对·汇总】汇总一轮节奏练习（只用首答成绩）。
 * 各分项按"占该项满分的百分比"求平均，便于跨题比较。
 *
 * @param {Array<{firstScore: object|null}>} questions
 * @returns {null | {
 *   count: number, avgScore: number,
 *   attackRate: number, durationRate: number, restRate: number|null
 * }}
 */
export function summarizeRhythm(questions) {
  const scored = questions.filter((q) => q.firstScore)
  const n = scored.length
  if (n === 0) return null

  const avg = (sel) => scored.reduce((s, q) => s + sel(q.firstScore), 0) / n
  const avgScore = Math.round(avg((s) => s.total))
  const attackRate = Math.round(avg((s) => (s.attackScore / ATTACK_WEIGHT) * 100))
  const durationRate = Math.round(avg((s) => (s.durationScore / DURATION_WEIGHT) * 100))

  // 休止只统计"本题有休止"的题；若整轮都没有休止，则显示 null（界面显示 —）。
  const restQs = scored.filter((q) => !q.firstScore.restDisabled)
  const restRate = restQs.length
    ? Math.round(
        restQs.reduce((s, q) => s + (q.firstScore.restScore / REST_WEIGHT) * 100, 0) / restQs.length,
      )
    : null

  return { count: n, avgScore, attackRate, durationRate, restRate }
}
