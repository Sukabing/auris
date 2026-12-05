// 音程定义与随机出题（纯逻辑，不依赖 React / DOM）

export const QUALITY_LABEL = { P: '纯', M: '大', m: '小', A: '增', d: '减' }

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

// 度数 + 性质 -> 半音数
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

// 自然音程（纯 / 大 / 小）每个度数允许的性质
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

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

let seq = 0

/**
 * 随机生成一个音程题。
 * @param {object} options
 * @param {number} [options.minDegree=1]
 * @param {number} [options.maxDegree=8]
 * @param {'melodic'|'harmonic'|'random'} [options.mode='random']
 * @param {'asc'|'desc'|'random'} [options.direction='random']
 * @param {[number,number]} [options.rootMidiRange=[57,72]]
 */
export function generateInterval(options = {}) {
  const {
    minDegree = 1,
    maxDegree = 8,
    mode = 'random',
    direction = 'random',
    rootMidiRange = [57, 72],
  } = options

  const degree = minDegree + Math.floor(Math.random() * (maxDegree - minDegree + 1))
  const quality = pick(NATURAL_QUALITIES[degree])
  const semitones = SEMITONES[`${degree}${quality}`]

  const actualMode = mode === 'random' ? pick(['melodic', 'harmonic']) : mode
  const actualDirection = direction === 'random' ? pick(['asc', 'desc']) : direction

  const rootMidi =
    rootMidiRange[0] + Math.floor(Math.random() * (rootMidiRange[1] - rootMidiRange[0] + 1))
  const secondMidi = actualDirection === 'asc' ? rootMidi + semitones : rootMidi - semitones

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

export function intervalName(degree, quality) {
  return `${QUALITY_LABEL[quality]}${DEGREE_LABEL[degree]}`
}
