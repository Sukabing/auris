// ============================================================================
// 【播放模块】audio.js —— 声音输出（音程 + 节奏）
// ============================================================================
// 模块角色：播放（Audio Playback）
// 职责：把题目数据变成声音。
//   · 音程题：把两个 MIDI 音高转频率，用合成器发声（旋律 / 和声）。
//   · 节奏题：把事件序列变成打击点（带一小节预备拍）。
//   · 选择型模块：通用音序 / 和弦 / 音阶 / 拍号脉冲。
// 链路位置：出题 → 播放(本模块) → 作答 → 核对 → 错因 → 同类新题
// 依赖：Tone.js。浏览器要求音频必须在"用户手势"里启动。
// 被谁调用：modules.js 为各模块注入播放实现；作答界面的播放按钮。
// 主要导出：playQuestion()     播放一道音程题
//           playRhythm()       播放一道节奏题
//           playSequential()   依次播放一组 MIDI
//           playChordTones()   柱式 / 分解和弦
//           playScale()        上行 / 下行音阶
//           playMeterPattern() 两小节带重音的拍号脉冲
//           midiToFreq()       MIDI 编号 → 频率(Hz)
//
// 本文件分五段：
//   §1 MIDI → 频率换算
//   §2 音程用合成器（懒创建）
//   §3 播放音程题
//   §4 节奏用打击音 + 预备拍 + 播放节奏题
//   §5 通用播放（音序 / 和弦 / 音阶 / 拍号）
// ============================================================================
import * as Tone from 'tone'

// ── §1 MIDI → 频率 ─────────────────────────────────────────────────────────

/**
 * MIDI 编号 -> 频率(Hz)。
 * 公式来源：规定 A4(69) = 440Hz，每 12 个半音翻一倍（八度）。
 *   freq = 440 * 2^((midi - 69) / 12)
 * 例：midi 69 -> 440Hz；midi 81 -> 880Hz（高八度）。
 *
 * @param {number} midi
 * @returns {number} 频率（赫兹）
 */
export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

// ── §2 音程用合成器（懒创建） ──────────────────────────────────────────────

// 合成器做一次、全局复用。null 表示还没创建。
let synth = null

// 懒创建合成器：第一次播放时才真正实例化，避免页面加载就占用音频资源。
function ensureSynth() {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      // 三角波：音头比正弦清晰，适合听辨，又不至于像方波那么刺耳。
      oscillator: { type: 'triangle' },
      // 包络：快速起音 + 适中衰减，模拟钢琴"叮"一下的音头，便于判断音高。
      envelope: { attack: 0.005, decay: 0.2, sustain: 0.35, release: 0.7 },
    }).toDestination()
    // 整体音量压一点，避免叠加时爆音。
    synth.volume.value = -8
  }
  return synth
}

// ── §3 播放音程题 ──────────────────────────────────────────────────────────

/**
 * 【播放·音程】播放一道音程题。
 * 必须在用户手势（如按钮 onClick）里调用，首次会触发 Tone.start() 解锁音频。
 *
 * @param {{
 *   mode: 'melodic'|'harmonic',
 *   rootMidi: number,
 *   secondMidi: number
 * }} question
 * @returns {Promise<void>}
 */
export async function playQuestion(question) {
  await Tone.start() // 解锁浏览器音频（幂等，调多次也没事）
  const s = ensureSynth()
  const f1 = midiToFreq(question.rootMidi)
  const f2 = midiToFreq(question.secondMidi)
  // 留 50ms 余量再排程，避免和当前音频时钟抢拍导致第一个音被吞。
  const now = Tone.now() + 0.05

  if (question.mode === 'harmonic') {
    // 和声音程：两个音同一时刻发声，用数组一次性触发，持续一个二分音符('2n')。
    s.triggerAttackRelease([f1, f2], '2n', now)
  } else {
    // 旋律音程：先根音、隔 0.5 秒再第二个音，各响一个八分音符('8n')。
    s.triggerAttackRelease(f1, '8n', now)
    s.triggerAttackRelease(f2, '8n', now + 0.5)
  }
}

// ── §4 节奏播放 ────────────────────────────────────────────────────────────

// 节奏用的两种音色：打击点（音符）和预备拍（更轻的提示音）。
let clickSynth = null
let metroSynth = null

function ensureClick() {
  if (!clickSynth) {
    // MembraneSynth 像鼓/木鱼，"啪"一下，适合标记节奏点。
    clickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 4,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0, release: 0.05 },
    }).toDestination()
    clickSynth.volume.value = -6
  }
  return clickSynth
}

function ensureMetronome() {
  if (!metroSynth) {
    // 预备拍用很短的方波"滴"，比节奏点轻很多，用来给速度和拍号。
    metroSynth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
    }).toDestination()
    metroSynth.volume.value = -20
  }
  return metroSynth
}

/**
 * 【播放·节奏】播放一小节节奏。
 * 先响一小节预备拍（节拍器），再按拍位响节奏音符；休止处不发声。
 * 同样必须在用户手势里调用。
 *
 * @param {{
 *   beats: number, bpm: number,
 *   events: Array<{start:number, duration:number, isRest:boolean}>
 * }} rhythm
 * @returns {Promise<void>}
 */
export async function playRhythm(rhythm) {
  await Tone.start()
  const click = ensureClick()
  const metro = ensureMetronome()

  const bpm = rhythm.bpm || 90
  const beatSec = 60 / bpm // 一拍多少秒
  const slotSec = beatSec / 4 // 一个 16 分格多少秒
  const start = Tone.now() + 0.12
  const beats = rhythm.beats || 4

  // 1) 预备拍：先响一整小节的拍点，给玩家速度与拍号。
  for (let b = 0; b < beats; b++) {
    metro.triggerAttackRelease('C5', '32n', start + b * beatSec)
  }

  // 2) 正式节奏：在预备拍之后开始，每个音符按其 start 格排程。
  const rhythmStart = start + beats * beatSec + 0.05
  for (const ev of rhythm.events) {
    if (!ev.isRest) {
      click.triggerAttackRelease('C2', '32n', rhythmStart + ev.start * slotSec)
    }
  }
}

// ── §5 通用播放（音高/和弦/音阶/拍号） ────────────────────────────────────
// 这些函数供"选择型模块"直接组合调用；都必须在用户手势里调用。

/**
 * 【播放·音序】把一组 MIDI 依次弹出。
 *
 * @param {number[]} midis
 * @param {object} [options]
 * @param {string} [options.note='8n'] 每个音的时值
 * @param {number} [options.gap=0.4]   相邻音起点间隔（秒）
 * @param {number} [options.delay=0]   整体延后多少秒开始（用于"先主和弦后目标音"）
 * @returns {Promise<void>}
 */
export async function playSequential(midis, options = {}) {
  await Tone.start()
  const { note = '8n', gap = 0.4, delay = 0 } = options
  const s = ensureSynth()
  const now = Tone.now() + 0.05 + delay
  midis.forEach((m, i) => {
    s.triggerAttackRelease(midiToFreq(m), note, now + i * gap)
  })
}

/**
 * 【播放·和弦】柱式（同时响）或分解（琶音）弹一个和弦。
 *
 * @param {number[]} midis
 * @param {object} [options]
 * @param {'block'|'arpeggio'} [options.mode='block']
 * @param {number} [options.gap=0.18]        分解时相邻音间隔（秒）
 * @param {string} [options.duration='2n']   柱式时长
 * @param {number} [options.delay=0]         整体延后（秒）
 * @returns {Promise<void>}
 */
export async function playChordTones(midis, options = {}) {
  await Tone.start()
  const { mode = 'block', gap = 0.18, duration = '2n', delay = 0 } = options
  const s = ensureSynth()
  const now = Tone.now() + 0.05 + delay

  if (mode === 'arpeggio') {
    midis.forEach((m, i) => {
      s.triggerAttackRelease(midiToFreq(m), '8n', now + i * gap)
    })
  } else {
    s.triggerAttackRelease(midis.map(midiToFreq), duration, now)
  }
}

/**
 * 【播放·音阶】按顺序弹一组音（可反向）。
 *
 * @param {number[]} midis
 * @param {object} [options]
 * @param {boolean} [options.descending=false] 是否反向（下行）
 * @param {number} [options.gap=0.28]
 * @returns {Promise<void>}
 */
export async function playScale(midis, options = {}) {
  const { descending = false, gap = 0.28 } = options
  const seq = descending ? [...midis].reverse() : midis
  await playSequential(seq, { note: '8n', gap })
}

/**
 * 【播放·拍号】敲两小节带重音的脉冲，帮助听出拍号分组。
 *
 * accents[beat]：2 = 强拍，1 = 次强，0 = 弱拍。
 * 强/次强用木鱼音色的高低区分，弱拍用更轻的节拍器音。
 *
 * @param {{
 *   beats:number, accents:number[], bpm?:number, bars?:number
 * }} pattern
 * @returns {Promise<void>}
 */
export async function playMeterPattern(pattern) {
  await Tone.start()
  const click = ensureClick()
  const metro = ensureMetronome()
  const beats = pattern.beats || 4
  const accents = pattern.accents || []
  const bars = pattern.bars || 2
  const bpm = pattern.bpm || 90
  const pulseSec = 60 / bpm
  const start = Tone.now() + 0.12

  for (let i = 0; i < beats * bars; i++) {
    const beat = i % beats
    const strength = accents[beat] ?? 0
    const when = start + i * pulseSec
    if (strength >= 2) {
      click.triggerAttackRelease('C2', '32n', when)
    } else if (strength === 1) {
      click.triggerAttackRelease('G2', '32n', when)
    } else {
      metro.triggerAttackRelease('C5', '32n', when)
    }
  }
}
