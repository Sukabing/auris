// 音频播放（Tone.js）。合成音色先跑通，之后可换成钢琴采样。
import * as Tone from 'tone'

let synth = null

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

function ensureSynth() {
  if (!synth) {
    synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.005, decay: 0.2, sustain: 0.35, release: 0.7 },
    }).toDestination()
    synth.volume.value = -8
  }
  return synth
}

/**
 * 播放题目音程。必须在用户手势里调用（首次会触发 Tone.start）。
 */
export async function playQuestion(question) {
  await Tone.start()
  const s = ensureSynth()
  const f1 = midiToFreq(question.rootMidi)
  const f2 = midiToFreq(question.secondMidi)
  const now = Tone.now() + 0.05

  if (question.mode === 'harmonic') {
    s.triggerAttackRelease([f1, f2], '2n', now)
  } else {
    s.triggerAttackRelease(f1, '8n', now)
    s.triggerAttackRelease(f2, '8n', now + 0.5)
  }
}
