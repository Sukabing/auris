// ============================================================================
// 【科目注册表】subjects.js —— 把各科目接到同一套流程上
// ============================================================================
// 模块角色：配置 / 注册表（Subject Registry）
// 职责：集中声明每个科目用哪个出题函数、评分函数、作答界面、总结界面、存档 key。
// 链路位置：App.jsx 通过这张表拿到当前科目需要的模块，从而"加科目只加表项"。
// 依赖：各科目的 engine 与界面组件。
// 被谁调用：App.jsx（读取当前科目配置、渲染开始页科目切换）。
//
// 设计意图：App 的流程（建题 → 作答 → 核对 → 存档 → 总结）对所有科目都一样，
// 科目之间只差"用哪个模块"。新增科目时，在这里加一行即可，不用改 App 逻辑。
// ============================================================================
import { generateInterval } from './engine/intervals.js'
import { scoreInterval } from './engine/scoring.js'
import { generateRhythm } from './engine/rhythm.js'
import { scoreRhythm } from './engine/rhythmScoring.js'
import IntervalQuestionView from './components/QuestionView.jsx'
import IntervalSummaryView from './components/SummaryView.jsx'
import RhythmQuestionView from './components/RhythmQuestionView.jsx'
import RhythmSummaryView from './components/RhythmSummaryView.jsx'

/**
 * 科目配置。每个科目对外暴露统一接口：
 *   createQuestion() 出题
 *   score(question, answer) 核对
 *   QuestionView / SummaryView 界面组件
 *   storageKey 独立存档 key
 */
export const SUBJECTS = {
  interval: {
    id: 'interval',
    name: '音程听辨',
    short: '音程',
    description: '听两个音，判断它们的度数（50 分）和性质（50 分）。',
    storageKey: 'auris.interval.v1',
    createQuestion: generateInterval,
    score: scoreInterval,
    QuestionView: IntervalQuestionView,
    SummaryView: IntervalSummaryView,
  },
  rhythm: {
    id: 'rhythm',
    name: '节奏听写',
    short: '节奏',
    description: '听一小节节奏，用节奏块拼出来；按起音、时值、休止分别评分。',
    storageKey: 'auris.rhythm.v1',
    createQuestion: generateRhythm,
    score: scoreRhythm,
    QuestionView: RhythmQuestionView,
    SummaryView: RhythmSummaryView,
  },
}

// 开始页科目按钮的显示顺序。
export const SUBJECT_ORDER = ['interval', 'rhythm']

// 默认科目（第一次打开时）。
export const DEFAULT_SUBJECT = 'interval'
