// ============================================================================
// 【出题模块】intervals.js —— 题库规则 + 标准答案
// ============================================================================
// 模块角色：出题（Question Generation）
// 职责：按音程规则随机生成一道题，并给出可核对的"标准答案"
//       （度数 / 性质 / 半音数 / 两个音高）。
// 链路位置：出题(本模块) → 播放 → 作答 → 核对 → 错因 → 同类新题
// 依赖：无。纯逻辑，不依赖 React / DOM / 音频。
// 被谁调用：App.jsx 建一轮题目时调用 generateInterval()；
//           QuestionView.jsx 用 intervalName() 显示中文名。
// 主要导出：generateInterval() 出题
//           intervalName()    拼中文名
//           SEMITONES / NATURAL_QUALITIES 等乐理数据表
//
// 本文件分两段：
//   §1 乐理数据表（性质、度数、半音数、允许的性质）
//   §2 出题函数与命名函数
//
// 乐理速记（本切片用到的部分）：
//   · 音程 = 两个音之间的音高距离，用「度数 + 性质」描述。
//       - 度数：五线谱上从第一个音数到第二个音（含首尾）的音级数。
//               C→E 是 3 个音级（C、D、E），所以是「三度」。
//       - 性质：纯(P) / 大(M) / 小(m) / 增(A) / 减(d)，
//               它决定这个度数到底是几个半音。
//   · 半音数：真正的音高差。相邻两键 = 1 个半音，12 个半音 = 一个八度。
//   · MIDI 编号：给每个音高编一个整数，每 +1 升高一个半音。
//               规定 69 = A4 = 440Hz，60 = C4（中央 C）。
// ============================================================================

// ── §1 乐理数据表 ──────────────────────────────────────────────────────────

// 性质的显示文字：程序里用单个字母，界面显示中文。
// P=纯 M=大 m=小 A=增 d=减
export const QUALITY_LABEL = { P: '纯', M: '大', m: '小', A: '增', d: '减' }

// 度数的显示文字：1~8 对应中文的"X 度"。
export const DEGREE_LABEL = {
  1: '一度',
  2: '二度',
  3: '三度',
  4: '四度',
  5: '五度',
  6: '六度',
  7: '七度',
  8: '八度',
}

// 度数 + 性质 -> 半音数。（出题与核对共用的唯一"标准答案表"）
// 键的写法是「度数 + 性质字母」，例如 '3M' = 大三度 = 4 个半音。
// 说明：
//   · 1/4/5/8 度只有"纯"，2/3/6/7 度有"大/小"；增减是它们的变体。
//   · 增四度(6) 与 减五度(6) 半音数相同但记谱不同，听感上都是"三全音"。
export const SEMITONES = {
  '1P': 0, '1A': 1,
  '2m': 1, '2M': 2, '2A': 3, '2d': 0,
  '3m': 3, '3M': 4, '3A': 5, '3d': 2,
  '4P': 5, '4A': 6, '4d': 4,
  '5P': 7, '5A': 8, '5d': 6,
  '6m': 8, '6M': 9, '6A': 10, '6d': 7,
  '7m': 10, '7M': 11, '7A': 12, '7d': 9,
  '8P': 12, '8A': 13, '8d': 11,
}

// 每个度数允许的「自然音程」性质（出题时的白名单）。
// 本切片只出自然音程（纯/大/小），暂不出增/减：
//   · 1、4、5、8 度 -> 只有纯
//   · 2、3、6、7 度 -> 大 或 小
// 想开增减音程时，改这里 + 在作答选项里加对应按钮（见 TODO Step 6）。
export const NATURAL_QUALITIES = {
  1: ['P'],
  2: ['M', 'm'],
  3: ['M', 'm'],
  4: ['P'],
  5: ['P'],
  6: ['M', 'm'],
  7: ['M', 'm'],
  8: ['P'],
}

// ── §2 出题函数与命名函数 ──────────────────────────────────────────────────

// 从数组里随机取一个元素。
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

// 自增序号：同一毫秒内连续出题时，保证每道题的 id 也不重复。
let seq = 0

/**
 * 【出题】随机生成一道音程题，返回的 degree/quality/semitones 就是标准答案。
 *
 * @param {object} options                 可选配置（都有默认值，可直接无参调用）
 * @param {number} [options.minDegree=1]   最小度数（含）
 * @param {number} [options.maxDegree=8]   最大度数（含）
 * @param {'melodic'|'harmonic'|'random'} [options.mode='random']
 *        旋律音程 = 两音先后响；和声音程 = 两音同时响；random = 随机
 * @param {'asc'|'desc'|'random'} [options.direction='random']
 *        上行 / 下行 / 随机
 * @param {[number,number]} [options.rootMidiRange=[57,72]]
 *        第一个音（根音）的 MIDI 范围，默认 57(A3)~72(C5)，中音区，听着舒服
 * @returns {{
 *   id: string, degree: number, quality: string, semitones: number,
 *   mode: 'melodic'|'harmonic', direction: 'asc'|'desc',
 *   rootMidi: number, secondMidi: number
 * }}
 */
export function generateInterval(options = {}) {
  const {
    minDegree = 1,
    maxDegree = 8,
    mode = 'random',
    direction = 'random',
    rootMidiRange = [57, 72],
  } = options

  // 1) 随机定"度数"，再从该度数允许的性质里随机挑一个"性质"。
  const degree = minDegree + Math.floor(Math.random() * (maxDegree - minDegree + 1))
  const quality = pick(NATURAL_QUALITIES[degree])

  // 2) 查表得到这个音程到底是多少个半音（这就是标准答案之一）。
  const semitones = SEMITONES[`${degree}${quality}`]

  // 3) random 时各抛硬币决定"旋律/和声"和"上行/下行"。
  const actualMode = mode === 'random' ? pick(['melodic', 'harmonic']) : mode
  const actualDirection = direction === 'random' ? pick(['asc', 'desc']) : direction

  // 4) 在给定音区里随机取根音 MIDI；第二个音 = 根音 ± 半音数。
  //    上行加、下行减，这样 direction 与真实音高走向一致。
  const rootMidi =
    rootMidiRange[0] + Math.floor(Math.random() * (rootMidiRange[1] - rootMidiRange[0] + 1))
  const secondMidi = actualDirection === 'asc' ? rootMidi + semitones : rootMidi - semitones

  // 5) 组装成一道题。semitones 同时保留，方便音频和校验使用。
  seq += 1
  return {
    id: `q-${Date.now()}-${seq}`,
    degree,
    quality,
    semitones,
    mode: actualMode,
    direction: actualDirection,
    rootMidi,
    secondMidi,
  }
}

/**
 * 【出题辅助】把「度数 + 性质」拼成中文名，例如 (3, 'M') -> "大三度"。
 * @param {number} degree
 * @param {string} quality
 * @returns {string}
 */
export function intervalName(degree, quality) {
  return `${QUALITY_LABEL[quality]}${DEGREE_LABEL[degree]}`
}
