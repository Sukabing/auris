// ============================================================================
// 【乐理工具模块】theory.js —— 全科目共用的音高 / 音阶 / 和弦纯计算
// ============================================================================
// 模块角色：工具 / 乐理基础（Music Theory Utilities）
// 职责：提供与 React、DOM、音频完全无关的纯计算：
//   · MIDI ↔ 音名、音级（pitch class）
//   · 随机取数 / 随机取样 / 洗牌 / 唯一 id
//   · 按"半音模板"构造音阶与和弦（各出题模块共用）
// 链路位置：被各【出题模块】引用；不参与播放、判分、存档。
// 依赖：无。
// 被谁调用：engine/modules/*.js。
// 主要导出：PITCH_NAMES / SOLFEGE / mod12 / pcName / midiName /
//           buildFromIntervals / pick / randInt / shuffle / makeId
//
// 约定：
//   · MIDI 60 = C4（中央 C），69 = A4 = 440Hz。
//   · pitch class（音级）= MIDI % 12，0=C、1=C#、…、11=B。
//   · 所有"半音模板"都以根音为 0，例如大三和弦 [0,4,7]。
// ============================================================================

// 十二平均律音名（用升号记法，界面统一显示）。
export const PITCH_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
]

// 大调音阶唱名（固定 do 唱名法）。
export const SOLFEGE = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si']

// 自然大调各音级相对主音的半音数（第 1~7 级）。
export const MAJOR_DEGREE_SEMITONES = [0, 2, 4, 5, 7, 9, 11]

// 默认速度（节奏/拍号类）。
export const DEFAULT_BPM = 90

/**
 * 【换算】把任意整数映射到 0~11 的音级。处理负数（下行音）。
 * @param {number} n
 * @returns {number}
 */
export function mod12(n) {
  return ((n % 12) + 12) % 12
}

/**
 * 【命名】音级 -> 音名，例如 4 -> "E"。
 * @param {number} pc 0~11
 * @returns {string}
 */
export function pcName(pc) {
  return PITCH_NAMES[mod12(pc)]
}

/**
 * 【命名】MIDI -> 带八度的音名，例如 60 -> "C4"。
 * @param {number} midi
 * @returns {string}
 */
export function midiName(midi) {
  // MIDI 12 = C0，所以八度 = floor(midi/12) - 1。
  return pcName(midi) + (Math.floor(midi / 12) - 1)
}

/**
 * 【构造】按半音模板从根音生成一组 MIDI，例如 (60,[0,4,7]) -> [60,64,67]。
 * @param {number} rootMidi
 * @param {number[]} intervals
 * @returns {number[]}
 */
export function buildFromIntervals(rootMidi, intervals) {
  return intervals.map((i) => rootMidi + i)
}

/**
 * 【随机】从数组里取一个元素。
 * @template T
 * @param {T[]} arr
 * @returns {T}
 */
export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * 【随机】取 [min, max] 闭区间内的整数。
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1))
}

/**
 * 【随机】原地洗牌（Fisher–Yates），返回同一个数组。
 * @template T
 * @param {T[]} arr
 * @returns {T[]}
 */
export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// 自增序号：同一毫秒内连续出题时，保证 id 也不重复。
let idSeq = 0

/**
 * 【id】生成一个带前缀的唯一 id，例如 makeId('q') -> "q-1712345678901-3"。
 * @param {string} prefix
 * @returns {string}
 */
export function makeId(prefix) {
  idSeq += 1
  return `${prefix}-${Date.now()}-${idSeq}`
}
