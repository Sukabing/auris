// ============================================================================
// 【出题模块·拍号】meter.js —— 听两小节重音，判断拍号
// ============================================================================
// 模块角色：出题（Meter Question Generation）
// 职责：随机一个拍号，生成"两小节带重音"的脉冲模板，让玩家判断拍号。
// 链路位置：出题(本模块) → 播放重音脉冲 → 作答(选拍号) → 核对 → 错因
// 依赖：theory.js（随机 / id）、choice.js（通用判分）。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / METERS / createQuestion / spec / score / selfTest
//
// 重音强度：2 = 强拍，1 = 次强，0 = 弱拍。
//   4/4 为"强-弱-次强-弱"；6/8 为复二拍"强-弱-弱-次强-弱-弱"。
// 只听重音分组，不需要真的记谱，所以判分很干净。
// ============================================================================
import { makeId, pick, randInt } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'meter',
  name: '拍号听辨',
  category: '节奏',
  short: '拍号',
  description: '听两小节带重音的脉冲，判断它是 2/4、3/4、4/4 还是 6/8。',
  interaction: 'choice',
}

// accents 的长度 = beats，数值越大越强。
export const METERS = {
  '2/4': { beats: 2, beatUnit: 4, accents: [2, 0], feel: '二拍子' },
  '3/4': { beats: 3, beatUnit: 4, accents: [2, 0, 0], feel: '三拍子' },
  '4/4': { beats: 4, beatUnit: 4, accents: [2, 0, 1, 0], feel: '四拍子' },
  '6/8': { beats: 6, beatUnit: 8, accents: [2, 0, 0, 1, 0, 0], feel: '复二拍（两个大拍）' },
}

const KEYS = Object.keys(METERS)
const OPTIONS = KEYS.map((k) => ({ value: k, label: k }))

/**
 * 【出题】随机拍号，附带速度与两小节标记。
 * @returns {{
 *   id:string, meter:string, beats:number, beatUnit:number,
 *   accents:number[], bpm:number, bars:number
 * }}
 */
export function createQuestion() {
  const meter = pick(KEYS)
  const m = METERS[meter]
  return {
    id: makeId('mt'),
    meter,
    beats: m.beats,
    beatUnit: m.beatUnit,
    accents: m.accents,
    bpm: randInt(76, 104),
    bars: 2,
  }
}

export const spec = {
  prompt: '听两小节带重音的脉冲，判断拍号。',
  groups: () => [
    {
      key: 'meter',
      label: '拍号',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.meter,
    },
  ],
  tags: (q) => [`${q.bpm} BPM`, '两小节'],
  answerText: (q) => `${q.meter}（${METERS[q.meter].feel}）`,
}

/**
 * 【核对】拍号是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】额外检查重音数组长度与拍数一致。
 */
export function selfTest() {
  const base = runChoiceSelfTest({ createQuestion, score, spec })
  const issues = [...base.issues]
  for (let i = 0; i < 100; i++) {
    const q = createQuestion()
    if (q.accents.length !== q.beats) issues.push('重音数组长度与拍数不符')
    if (!METERS[q.meter]) issues.push('未知拍号')
  }
  return { ...base, ok: issues.length === 0, issues }
}
