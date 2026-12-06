// ============================================================================
// 【模块注册表 / 统一 API】modules.js —— 练耳单模块的唯一接线处
// ============================================================================
// 模块角色：配置 + 门面（Module Registry / Facade）
// 职责：
//   1. 把每个"练耳单模块"的出题、判分、播放、作答界面、总结界面接在一起；
//   2. 对上层（App 页面、以后的地图/关卡系统）暴露统一调用接口：
//        listModules()            列出全部模块元数据
//        getModule(id)            取某个完整模块
//        createQuestion(id)       出一题
//        scoreAnswer(id, q, a)    判一题
//        playModule(id, q)        播一题
//        createSession(id, n)     造一轮（地图关卡可直接用）
//   3. 提供分类（音高/音程/和弦/节奏/调式）供实验台与地图分组。
// 链路位置：App.jsx / LabScreen.jsx / 未来的 map 系统都只认这一层。
// 依赖：各 engine 模块 + audio 播放 + 作答/总结界面。
// 被谁调用：App.jsx（页面编排）、以后的地图/关卡系统、scripts/selftest.mjs（只测 engine 层）。
//
// 新增一个"选择题"模块只需三步：
//   1) 在 engine/modules/ 写 出题 + 判分 + spec + selfTest；
//   2) 在本文件 import 并加一条 choice(...)；
//   3) 在 MODULE_ORDER 里加 id。
// 不需要改 App、开始页、存档、总结页。
// ============================================================================
import { generateInterval } from './engine/intervals.js'
import { scoreInterval } from './engine/scoring.js'
import { generateRhythm } from './engine/rhythm.js'
import { scoreRhythm } from './engine/rhythmScoring.js'
import {
  playQuestion,
  playRhythm,
  playChordTones,
  playScale,
  playSequential,
  playMeterPattern,
} from './engine/audio.js'

import * as singleNote from './engine/modules/singleNote.js'
import * as intervalDegree from './engine/modules/intervalDegree.js'
import * as intervalQuality from './engine/modules/intervalQuality.js'
import * as intervalConsonance from './engine/modules/intervalConsonance.js'
import * as triadQuality from './engine/modules/triadQuality.js'
import * as triadInversion from './engine/modules/triadInversion.js'
import * as seventhQuality from './engine/modules/seventhQuality.js'
import * as scaleType from './engine/modules/scaleType.js'
import * as meter from './engine/modules/meter.js'
import { rhythmDotted, rhythmSyncopation } from './engine/modules/rhythmStyle.js'

import IntervalQuestionView from './components/QuestionView.jsx'
import IntervalSummaryView from './components/SummaryView.jsx'
import RhythmQuestionView from './components/RhythmQuestionView.jsx'
import RhythmSummaryView from './components/RhythmSummaryView.jsx'
import ChoiceQuestionView from './components/ChoiceQuestionView.jsx'
import GenericSummaryView from './components/GenericSummaryView.jsx'

// ── §1 接线辅助 ─────────────────────────────────────────────────────────────

/**
 * （接线）把一个"选择型 engine 模块"包装成完整模块。
 * 选择型模块统一复用 ChoiceQuestionView + GenericSummaryView。
 *
 * @param {object} engine 含 meta / createQuestion / score / spec 的模块
 * @param {(q:object) => Promise<void>} play 播放实现
 * @returns {object} 完整模块
 */
function choice(engine, play) {
  return {
    ...engine.meta,
    storageKey: `auris.${engine.meta.id}.v1`,
    createQuestion: engine.createQuestion,
    score: engine.score,
    spec: engine.spec,
    play,
    QuestionView: ChoiceQuestionView,
    SummaryView: GenericSummaryView,
  }
}

/**
 * （接线）把一个"节奏风格模块"包装成完整模块。
 * 复用已有的节奏作答界面与节奏判分。
 *
 * @param {object} style 含 meta / createQuestion 的节奏风格
 * @returns {object} 完整模块
 */
function rhythmStyleModule(style) {
  return {
    ...style.meta,
    storageKey: `auris.${style.meta.id}.v1`,
    createQuestion: style.createQuestion,
    score: scoreRhythm,
    play: playRhythm,
    QuestionView: RhythmQuestionView,
    SummaryView: RhythmSummaryView,
  }
}

// 单音听辨：先弹主和弦建立调性，再弹目标音。
async function playSingleNote(q) {
  await playChordTones([q.tonicMidi, q.tonicMidi + 4, q.tonicMidi + 7], {
    mode: 'block',
    duration: '4n',
  })
  await playSequential([q.targetMidi], { note: '2n', delay: 0.9 })
}

// ── §2 模块表 ───────────────────────────────────────────────────────────────

export const MODULES = {
  // 音高
  'single-note': choice(singleNote, playSingleNote),

  // 音程
  interval: {
    id: 'interval',
    name: '音程听辨',
    category: '音程',
    short: '音程',
    description: '听两个音，判断它们的度数（50 分）和性质（50 分）。',
    interaction: 'custom',
    storageKey: 'auris.interval.v1',
    // 排除一度（同音），只练二度～八度。
    createQuestion: () => generateInterval({ minDegree: 2, maxDegree: 8 }),
    score: scoreInterval,
    play: playQuestion,
    QuestionView: IntervalQuestionView,
    SummaryView: IntervalSummaryView,
  },
  'interval-degree': choice(intervalDegree, playQuestion),
  'interval-quality': choice(intervalQuality, playQuestion),
  'interval-consonance': choice(intervalConsonance, playQuestion),

  // 和弦
  'triad-quality': choice(triadQuality, (q) =>
    playChordTones(q.midis, { mode: q.mode }),
  ),
  'triad-inversion': choice(triadInversion, (q) =>
    playChordTones(q.midis, { mode: q.mode }),
  ),
  'seventh-quality': choice(seventhQuality, (q) =>
    playChordTones(q.midis, { mode: q.mode }),
  ),

  // 节奏
  rhythm: {
    id: 'rhythm',
    name: '节奏听写',
    category: '节奏',
    short: '节奏',
    description: '听一小节节奏，用节奏块拼出来；按起音、时值、休止分别评分。',
    interaction: 'custom',
    storageKey: 'auris.rhythm.v1',
    createQuestion: () => generateRhythm(),
    score: scoreRhythm,
    play: playRhythm,
    QuestionView: RhythmQuestionView,
    SummaryView: RhythmSummaryView,
  },
  'rhythm-dotted': rhythmStyleModule(rhythmDotted),
  'rhythm-syncopation': rhythmStyleModule(rhythmSyncopation),
  meter: choice(meter, (q) => playMeterPattern(q)),

  // 调式
  'scale-type': choice(scaleType, (q) => playScale(q.notes)),
}

// 实验台 / 开始页的展示顺序（也决定地图里的默认分组顺序）。
export const MODULE_ORDER = [
  'single-note',
  'interval',
  'interval-degree',
  'interval-quality',
  'interval-consonance',
  'triad-quality',
  'triad-inversion',
  'seventh-quality',
  'rhythm',
  'rhythm-dotted',
  'rhythm-syncopation',
  'meter',
  'scale-type',
]

// 分类顺序。
export const CATEGORY_ORDER = ['音高', '音程', '和弦', '节奏', '调式']

// 【接线自检】MODULE_ORDER 里的 id 必须都在 MODULES 里接过线，
// 且两者数量一致。写错时开发期立刻报错，而不是等实验台渲染时崩。
for (const id of MODULE_ORDER) {
  if (!MODULES[id]) throw new Error(`模块未接线：${id}`)
}
if (MODULE_ORDER.length !== Object.keys(MODULES).length) {
  throw new Error('MODULE_ORDER 与 MODULES 数量不一致：有模块没进展示顺序')
}

// 按类别分组，供实验台渲染。
export const CATEGORIES = CATEGORY_ORDER.map((name) => ({
  name,
  modules: MODULE_ORDER.map((id) => MODULES[id]).filter((m) => m.category === name),
})).filter((c) => c.modules.length > 0)

// 默认模块（第一次打开时）。
export const DEFAULT_MODULE = 'interval'

// ── §3 统一调用接口（给 App / 地图 / 以后的关卡系统） ──────────────────────

/**
 * 【API】列出全部模块（按展示顺序）。
 * @returns {object[]}
 */
export function listModules() {
  return MODULE_ORDER.map((id) => MODULES[id])
}

/**
 * 【API】按 id 取完整模块；不存在返回 null。
 * @param {string} id
 * @returns {object|null}
 */
export function getModule(id) {
  return MODULES[id] || null
}

/**
 * 【API】出一个题。地图里"一个关卡 = 一次 createQuestion"。
 * @param {string} moduleId
 * @param {object} [options] 传给该模块出题器的选项
 * @returns {object} 题目（含标准答案）
 */
export function createQuestion(moduleId, options) {
  const m = getModule(moduleId)
  if (!m) throw new Error(`未知练耳模块：${moduleId}`)
  return m.createQuestion(options)
}

/**
 * 【API】判一题。
 * @param {string} moduleId
 * @param {object} question
 * @param {object|Array} answer
 * @returns {object} 分数（total 统一为 0~100；dimensions 等字段随模块而定）
 */
export function scoreAnswer(moduleId, question, answer) {
  const m = getModule(moduleId)
  if (!m) throw new Error(`未知练耳模块：${moduleId}`)
  return m.score(question, answer)
}

/**
 * 【API】播放一题。
 * 必须在用户手势里调用（浏览器音频限制）。
 * @param {string} moduleId
 * @param {object} question
 * @returns {Promise<void>}
 */
export async function playModule(moduleId, question) {
  const m = getModule(moduleId)
  if (!m) throw new Error(`未知练耳模块：${moduleId}`)
  return m.play(question)
}

/**
 * 【API】造一轮练习 / 一组关卡题目。地图可以直接拿这个数据结构。
 * @param {string} moduleId
 * @param {number} [count=10]
 * @param {object} [options]
 * @returns {{
 *   id:string, moduleId:string, subjectId:string, startedAt:number,
 *   questions:Array<{question:object, firstAnswer:null, firstScore:null,
 *                    retryAnswer:null, retryScore:null}>,
 *   currentIndex:number
 * }}
 */
export function createSession(moduleId, count = 10, options) {
  const m = getModule(moduleId)
  if (!m) throw new Error(`未知练耳模块：${moduleId}`)
  return {
    id: `s-${Date.now()}`,
    moduleId,
    subjectId: moduleId, // 兼容旧字段名
    startedAt: Date.now(),
    questions: Array.from({ length: count }, () => ({
      question: m.createQuestion(options),
      firstAnswer: null,
      firstScore: null,
      retryAnswer: null,
      retryScore: null,
    })),
    currentIndex: 0,
  }
}

// ── §4 兼容旧名字（subjects.js 时代） ───────────────────────────────────────
// App 已改用新名字；保留别名避免旧文档/外部脚本突然失效。
export const SUBJECTS = MODULES
export const SUBJECT_ORDER = MODULE_ORDER
export const DEFAULT_SUBJECT = DEFAULT_MODULE
