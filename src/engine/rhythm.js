// ============================================================================
// 【出题模块·节奏】rhythm.js —— 节奏题库规则 + 标准答案
// ============================================================================
// 模块角色：出题（Rhythm Question Generation）
// 职责：随机生成一小节节奏，并给出可核对的"标准答案"（事件序列）。
// 链路位置：出题(本模块) → 播放 → 作答(拼装节奏块) → 核对 → 错因 → 同类新题
// 依赖：无。纯逻辑，不依赖 React / DOM / 音频。
// 被谁调用：modules.js / App.jsx 建题；RhythmQuestionView.jsx 取节奏块/标签/换算；
//           engine/modules/rhythmStyle.js 用节奏型库出附点 / 切分题。
// 主要导出：generateRhythm()              随机拼时值出题
//           generateRhythmFromPatterns()  从人工节奏型库出题
//           RHYTHM_BLOCKS / DOTTED_BLOCKS / SYNC_BLOCKS  可用节奏块（作答面板用）
//           eventsFromBlocks()  作答块 → 事件序列（算起始位置）
//           blocksFromEvents()  事件序列 → 作答块（刷新还原用）
//           eventLabel()        事件/块的中文名
//           totalDuration()     事件总时长（格）
//
// 时间模型（16 分音符为最小单位）：
//   · 1 拍 = 4 个 16 分格；一小节 slotCount = beats × 4。
//   · 每个事件用 { start, duration, isRest } 表示：
//       start    = 起始格（0 起）
//       duration = 占几格（8=二分, 6=附点四分, 4=四分, 3=附点八分, 2=八分, 1=十六分）
//       isRest   = 是否休止
//   · 事件按 start 升序、首尾相接，恰好铺满一小节。
//
// 本文件分三段：
//   §1 常量与节奏块
//   §2 出题（随机拼时值 / 按节奏型库）
//   §3 换算/命名辅助函数
// ============================================================================

// ── §1 常量与节奏块 ────────────────────────────────────────────────────────

export const SLOTS_PER_BEAT = 4 // 每拍 4 个 16 分格
export const DEFAULT_BPM = 90 // 默认速度：1 拍 = 60/90 秒

// 作答面板里可点的节奏块。duration 单位是 16 分格。
// 音符与休止分开，界面上分成两组按钮。
export const RHYTHM_BLOCKS = [
  { id: 'half', duration: 8, isRest: false, label: '二分音符' },
  { id: 'quarter', duration: 4, isRest: false, label: '四分音符' },
  { id: 'eighth', duration: 2, isRest: false, label: '八分音符' },
  { id: 'sixteenth', duration: 1, isRest: false, label: '十六分音符' },
  { id: 'rest-half', duration: 8, isRest: true, label: '二分休止' },
  { id: 'rest-quarter', duration: 4, isRest: true, label: '四分休止' },
  { id: 'rest-eighth', duration: 2, isRest: true, label: '八分休止' },
  { id: 'rest-sixteenth', duration: 1, isRest: true, label: '十六分休止' },
]

// 附点节奏专练用的作答块：附点四分 = 6 格，附点八分 = 3 格。
export const DOTTED_BLOCKS = [
  { id: 'half', duration: 8, isRest: false, label: '二分音符' },
  { id: 'dotted-quarter', duration: 6, isRest: false, label: '附点四分音符' },
  { id: 'quarter', duration: 4, isRest: false, label: '四分音符' },
  { id: 'eighth', duration: 2, isRest: false, label: '八分音符' },
  { id: 'rest-quarter', duration: 4, isRest: true, label: '四分休止' },
  { id: 'rest-eighth', duration: 2, isRest: true, label: '八分休止' },
]

// 切分节奏专练用的作答块：以四分 / 八分 / 十六分为主。
export const SYNC_BLOCKS = [
  { id: 'half', duration: 8, isRest: false, label: '二分音符' },
  { id: 'quarter', duration: 4, isRest: false, label: '四分音符' },
  { id: 'eighth', duration: 2, isRest: false, label: '八分音符' },
  { id: 'sixteenth', duration: 1, isRest: false, label: '十六分音符' },
  { id: 'rest-quarter', duration: 4, isRest: true, label: '四分休止' },
  { id: 'rest-eighth', duration: 2, isRest: true, label: '八分休止' },
]

// 生成时随机挑选的拍号池（4/4 出现得更多）。
const METER_POOL = [4, 4, 3, 2]

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

// 自增序号：同一毫秒内连续出题时 id 也不重复。
let seq = 0

// ── §2 出题 ────────────────────────────────────────────────────────────────

/**
 * 【出题】随机生成一小节节奏。
 *
 * 做法：把整小节用 [二分, 四分, 八分, 十六分] 拼满（保证能被作答块还原），
 *       再随机把少量非首事件改成休止（不连续、且至少保留两个音符）。
 *
 * @param {object} [options]
 * @param {number} [options.beats]   指定拍数（不传则从 {4,4,3,2} 随机）
 * @param {number} [options.bpm=90]  速度
 * @returns {{
 *   id: string,
 *   beats: number, beatUnit: number, meter: string,
 *   bpm: number, slotCount: number,
 *   events: Array<{start:number, duration:number, isRest:boolean}>
 * }}
 */
export function generateRhythm(options = {}) {
  const beats = options.beats || pick(METER_POOL)
  const beatUnit = 4
  const bpm = options.bpm || DEFAULT_BPM
  const slotCount = beats * SLOTS_PER_BEAT

  // 1) 用音符把整小节拼满：每次从能放进剩余空间的时值里加权抽一个。
  //    权重让四分/八分更常见，避免全是十六分或全是大时值。
  const events = []
  let pos = 0
  while (pos < slotCount) {
    const remaining = slotCount - pos
    const weighted = []
    for (const d of [8, 4, 2, 1]) {
      if (d > remaining) continue
      // 不让第一块就占满整小节（如 2/4 只放一个二分音符）：太简单且无节奏可言。
      if (events.length === 0 && d === remaining) continue
      const weight = d === 4 ? 5 : d === 2 ? 4 : d === 8 ? 2 : 1
      for (let i = 0; i < weight; i++) weighted.push(d)
    }
    const duration = pick(weighted)
    events.push({ start: pos, duration, isRest: false })
    pos += duration
  }

  // 2) 随机把少量"非首事件"改成休止（首事件保持音符，结束可以留休止）。
  const candidates = events.map((e, i) => ({ e, i })).filter((x) => x.i > 0)
  // 洗牌候选顺序，让休止位置随机
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
  }
  // 最多 2 个休止；并保证候选里至少留 1 个音符（加上首个音符，总共 ≥2 音符）。
  const maxRests = Math.max(0, Math.min(2, candidates.length - 1))
  let restCount = 0
  for (const { e, i } of candidates) {
    if (restCount >= maxRests) break
    if (events[i - 1].isRest) continue // 不制造连续休止
    if (Math.random() < 0.4) {
      e.isRest = true
      restCount += 1
    }
  }
  // 兜底清理：万一出现连续休止，把后一个还原成音符。
  for (let i = 1; i < events.length; i++) {
    if (events[i].isRest && events[i - 1].isRest) events[i].isRest = false
  }
  // 兜底：确保至少两个音符。
  if (events.filter((e) => !e.isRest).length < 2) {
    const firstRest = events.find((e, i) => i > 0 && e.isRest)
    if (firstRest) firstRest.isRest = false
  }

  seq += 1
  return {
    id: `r-${Date.now()}-${seq}`,
    beats,
    beatUnit,
    meter: `${beats}/${beatUnit}`,
    bpm,
    slotCount,
    events,
  }
}

// ── §3 节奏型库出题 / 换算 / 命名辅助 ─────────────────────────────────────

/**
 * 【出题·节奏型库】按"人工校对过的节奏型库"生成一小节节奏。
 *
 * 与随机拼时值相比，节奏型库能保证题目真的有目标特征
 * （附点题一定有附点、切分题一定有跨拍切分），也更好听。
 *
 * @param {Array<{beats:number, patterns:number[][]}>} groups
 *        每组含拍数与若干节奏型；每个节奏型是"时值（格）"数组，必须铺满 beats×4。
 * @param {object} [options]
 * @param {Array} [options.blocks] 作答面板可用节奏块（挂到题目上，界面按题取用）
 * @param {number} [options.bpm=90]
 * @returns {{
 *   id:string, beats:number, beatUnit:number, meter:string, bpm:number,
 *   slotCount:number, events:Array<{start:number,duration:number,isRest:boolean}>,
 *   blocks:Array
 * }}
 */
export function generateRhythmFromPatterns(groups, options = {}) {
  const group = pick(groups)
  const beats = group.beats
  const bpm = options.bpm || DEFAULT_BPM
  const slotCount = beats * SLOTS_PER_BEAT
  const cells = pick(group.patterns)

  // 把时值数组转成带起始位的事件序列，并校验是否恰好铺满。
  let pos = 0
  const events = cells.map((duration) => {
    const ev = { start: pos, duration, isRest: false }
    pos += duration
    return ev
  })
  if (pos !== slotCount) {
    // 节奏型库写错时立刻暴露（自检会跑到这里）。
    throw new Error(`节奏型未铺满小节：${pos}/${slotCount} 格`)
  }

  seq += 1
  return {
    id: `r-${Date.now()}-${seq}`,
    beats,
    beatUnit: 4,
    meter: `${beats}/4`,
    bpm,
    slotCount,
    events,
    blocks: options.blocks || RHYTHM_BLOCKS,
  }
}

/**
 * 【命名】事件或节奏块的中文名，例如 {duration:4,isRest:true} -> "四分休止"。
 * @param {{duration:number, isRest:boolean}} e
 * @returns {string}
 */
export function eventLabel(e) {
  const names = {
    8: '二分',
    6: '附点四分',
    4: '四分',
    3: '附点八分',
    2: '八分',
    1: '十六分',
  }
  return `${names[e.duration] || e.duration + '格'}${e.isRest ? '休止' : '音符'}`
}

/**
 * 【换算】把作答面板里"顺序排列的节奏块"转成带起始位的事件序列。
 * 每个块用 { duration, isRest } 表示；起始位置由前面块的时长累加得到。
 *
 * @param {Array<{duration:number, isRest:boolean}>} blocks
 * @returns {Array<{start:number, duration:number, isRest:boolean}>}
 */
export function eventsFromBlocks(blocks) {
  let pos = 0
  return (blocks || []).map((b) => {
    const ev = { start: pos, duration: b.duration, isRest: !!b.isRest }
    pos += b.duration
    return ev
  })
}

/**
 * 【换算】把事件序列还原成作答块（刷新续玩时用）。
 * @param {Array<{duration:number, isRest:boolean}>} events
 * @returns {Array<{duration:number, isRest:boolean}>}
 */
export function blocksFromEvents(events) {
  return (events || []).map((e) => ({ duration: e.duration, isRest: !!e.isRest }))
}

/**
 * 【换算】事件序列的总时长（格）。用于判断是否铺满一小节。
 * @param {Array<{duration:number}>} events
 * @returns {number}
 */
export function totalDuration(events) {
  return (events || []).reduce((s, e) => s + e.duration, 0)
}
