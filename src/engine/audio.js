// ============================================================================
// 【播放模块】audio.js —— 声音输出
// ============================================================================
// 模块角色：播放（Audio Playback）
// 职责：把题目里的 MIDI 音高转成频率，用 Tone.js 发声（旋律 / 和声两种方式）。
// 链路位置：出题 → 播放(本模块) → 作答 → 核对 → 错因 → 同类新题
// 依赖：Tone.js。浏览器要求音频必须在"用户手势"里启动。
// 被谁调用：QuestionView.jsx 的「播放音程 / 试听正确答案」按钮。
// 主要导出：playQuestion() 播放一道题
//           midiToFreq()  MIDI 编号 → 频率(Hz)
//
// 本文件分三段：
//   §1 MIDI → 频率换算
//   §2 合成器（懒创建）
//   §3 播放题目
//
// 现阶段用合成音色（三角波）先把链路跑通，之后可替换成钢琴采样（Tone.Sampler）。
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

// ── §2 合成器（懒创建） ────────────────────────────────────────────────────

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

// ── §3 播放题目 ────────────────────────────────────────────────────────────

/**
 * 【播放】播放一道音程题。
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
