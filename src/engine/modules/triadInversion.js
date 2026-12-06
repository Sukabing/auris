// ============================================================================
// 【出题模块·三和弦转位】triadInversion.js —— 原位 / 第一转位 / 第二转位
// ============================================================================
// 模块角色：出题（Triad Inversion Question Generation）
// 职责：构造一个三和弦的某个转位，让玩家只听"低音"判断转位。
// 链路位置：出题(本模块) → 播放和弦 → 作答(选转位) → 核对 → 错因
// 依赖：theory.js、choice.js。
// 被谁调用：modules.js 注册表；selfTest() 自检。
// 主要导出：meta / createQuestion / spec / score / selfTest
//
// 转位由"最低音是哪一个和弦音"决定：
//   原位：低音 = 根音；第一转位：低音 = 三音；第二转位：低音 = 五音。
// 构造方式（root 为原位根音，t=三音半音数，f=五音半音数）：
//   原位   [root, root+t, root+f]
//   一转   [root+t, root+f, root+12]
//   二转   [root+f, root+12, root+12+t]
// ============================================================================
import { makeId, pick, randInt } from '../theory.js'
import { scoreChoice, runChoiceSelfTest } from '../choice.js'

export const meta = {
  id: 'triad-inversion',
  name: '三和弦转位',
  category: '和弦',
  short: '转位',
  description: '听一个三和弦，根据低音判断它是原位、第一转位还是第二转位。',
  interaction: 'choice',
}

// 只关心三音 / 五音的半音位置；性质不参与判分。
const TRIAD_SHAPES = {
  M: { third: 4, fifth: 7 },
  m: { third: 3, fifth: 7 },
  A: { third: 4, fifth: 8 },
  d: { third: 3, fifth: 6 },
}

export const INVERSIONS = [
  { value: 0, label: '原位', bass: '根音' },
  { value: 1, label: '第一转位', bass: '三音' },
  { value: 2, label: '第二转位', bass: '五音' },
]

const OPTIONS = INVERSIONS.map((i) => ({ value: i.value, label: i.label }))

/**
 * 【出题】随机性质 + 随机转位。
 * @returns {{
 *   id:string, quality:string, inversion:0|1|2,
 *   rootMidi:number, midis:number[], mode:'block'|'arpeggio'
 * }}
 */
export function createQuestion() {
  const quality = pick(Object.keys(TRIAD_SHAPES))
  const { third, fifth } = TRIAD_SHAPES[quality]
  const inversion = randInt(0, 2)
  const rootMidi = randInt(48, 58)

  let midis
  if (inversion === 0) {
    midis = [rootMidi, rootMidi + third, rootMidi + fifth]
  } else if (inversion === 1) {
    midis = [rootMidi + third, rootMidi + fifth, rootMidi + 12]
  } else {
    midis = [rootMidi + fifth, rootMidi + 12, rootMidi + 12 + third]
  }

  const mode = pick(['block', 'arpeggio'])
  return { id: makeId('ti'), quality, inversion, rootMidi, midis, mode }
}

export const spec = {
  prompt: '听一个三和弦，根据最低音判断它的转位。',
  groups: () => [
    {
      key: 'inversion',
      label: '转位',
      weight: 100,
      options: OPTIONS,
      correct: (q) => q.inversion,
    },
  ],
  tags: (q) => [q.mode === 'block' ? '柱式' : '分解'],
  answerText: (q) => {
    const inv = INVERSIONS.find((i) => i.value === q.inversion)
    return `${inv.label}（低音为${inv.bass}）`
  },
}

/**
 * 【核对】转位是否答对。
 */
export function score(question, answer) {
  return scoreChoice(spec.groups(question), question, answer)
}

/**
 * 【自检】额外检查最低音是否与转位定义一致。
 */
export function selfTest() {
  const base = runChoiceSelfTest({ createQuestion, score, spec })
  const issues = [...base.issues]
  for (let i = 0; i < 100; i++) {
    const q = createQuestion()
    const { third, fifth } = TRIAD_SHAPES[q.quality]
    const expectedBass = q.rootMidi + [0, third, fifth][q.inversion]
    if (q.midis[0] !== expectedBass) {
      issues.push(`低音与转位不符：inv=${q.inversion} bass=${q.midis[0]}`)
    }
    // 三个音必须严格升序。
    for (let k = 1; k < q.midis.length; k++) {
      if (q.midis[k] <= q.midis[k - 1]) issues.push('和弦音未升序')
    }
  }
  return { ...base, ok: issues.length === 0, issues }
}
