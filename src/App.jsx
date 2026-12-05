// ============================================================================
// 【流程控制模块】App.jsx —— 会话编排 + 全局状态源
// ============================================================================
// 模块角色：流程控制（Orchestration / State Owner）
// 职责：串联 出题 → 播放 → 作答 → 核对 → 下一题/总结，
//       并负责读存档、写存档、切换页面。整个应用只有这一处"业务状态源"。
// 链路位置：总调度。它不亲自出题/发声/判分，而是调用对应模块并编排顺序。
// 依赖模块：
//   · intervals.js  出题      （createSession 时调用 generateInterval）
//   · scoring.js    核对      （submitAnswer 时调用 scoreInterval）
//   · storage.js    存档      （启动 loadState / 变化 saveState）
//   · components/*  界面      （开始页 / 答题页 / 总结页）
// 被谁调用：main.jsx 把 <App /> 挂到页面根节点。
// 主要导出：默认导出根组件 App。
//
// 本文件分五段：
//   §1 建一轮练习
//   §2 根组件状态
//   §3 记录作答
//   §4 切题 / 结束
//   §5 按 view 渲染页面
// ============================================================================
import { useEffect, useState } from 'react'
import { generateInterval } from './engine/intervals.js'
import { scoreInterval } from './engine/scoring.js'
import { loadState, saveState } from './engine/storage.js'
import StartScreen from './components/StartScreen.jsx'
import QuestionView from './components/QuestionView.jsx'
import SummaryView from './components/SummaryView.jsx'

// 一轮固定 10 题。想调长度就改这里。
const QUESTIONS_PER_SESSION = 10

// ── §1 建一轮练习 ──────────────────────────────────────────────────────────

/**
 * （出题调度）造一轮新练习。
 * 每题预先出好题（question），答案/成绩字段先留空，等玩家作答时再填。
 * 预先出题的好处：题目顺序与内容在一轮内固定，刷新续玩也不会变。
 *
 * @param {number} count 题目数量
 * @returns {object} Session
 */
function createSession(count) {
  return {
    id: `s-${Date.now()}`,
    startedAt: Date.now(),
    questions: Array.from({ length: count }, () => ({
      question: generateInterval(), // ← 调用【出题模块】拿到题目 + 标准答案
      firstAnswer: null, // 首答内容
      firstScore: null, // 首答成绩（总结只用这个）
      retryAnswer: null, // 重答内容（可选）
      retryScore: null, // 重答成绩（不计入平均分）
    })),
    currentIndex: 0, // 当前在第几题
  }
}

// ── §2 根组件状态 ──────────────────────────────────────────────────────────

export default function App() {
  // 只在首次渲染读一次存档。useState 的初始值表达式只在首渲染求值，
  // 所以后面的 re-render 不会反复读 localStorage。
  const saved = loadState()
  const [history, setHistory] = useState(saved.history) // 已完成的所有轮
  const [session, setSession] = useState(saved.current) // 当前进行中的轮（null=没有）
  const [summary, setSummary] = useState(null) // 刚结束那轮的快照，用于总结页
  const [view, setView] = useState(saved.current ? 'play' : 'start') // 当前页面

  // 只要 history 或 session 变了，就自动写回存档。
  // useEffect 在渲染之后执行，保证写到的是最新状态。
  useEffect(() => {
    saveState({ history, current: session }) // ← 调用【存档模块】
  }, [history, session])

  // 开始一轮新练习：清掉旧总结，造新 session，进入答题页。
  function startSession() {
    setSession(createSession(QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
  }

  // ── §3 记录作答 ──────────────────────────────────────────────────────────

  /**
   * （核对调度）记录一次作答。
   * @param {{degree:number, quality:string}} answer 玩家答案
   * @param {boolean} isRetry true=重答（写 retry 字段），false=首答（写 first 字段）
   *
   * 用函数式 setSession(prev => ...) 而不是直接读 session：
   * 保证拿到的是 React 内部最新状态，避免快速连点时用到旧值。
   */
  function submitAnswer(answer, isRetry) {
    setSession((prev) => {
      if (!prev) return prev
      const currentQuestion = prev.questions[prev.currentIndex].question
      // ← 调用【核对模块】把作答与标准答案比对，得到分数
      const score = scoreInterval(currentQuestion, answer)

      const questions = prev.questions.map((q, i) => {
        if (i !== prev.currentIndex) return q // 其它题原样不动
        // 只更新当前这道题：首答和重答写到不同字段，互不覆盖。
        return isRetry
          ? { ...q, retryAnswer: answer, retryScore: score }
          : { ...q, firstAnswer: answer, firstScore: score }
      })
      return { ...prev, questions }
    })
  }

  // ── §4 切题 / 结束 ───────────────────────────────────────────────────────

  // 点"下一题"：不是最后一题就前进；是最后一题就归档并进总结页。
  function goNext() {
    if (!session) return
    const isLast = session.currentIndex >= session.questions.length - 1

    if (isLast) {
      // 这一轮结束：把它存进历史，同时用快照喂给总结页，然后清空进行中的 session。
      setHistory((h) => [...h, session])
      setSummary(session)
      setSession(null)
      setView('summary')
    } else {
      setSession((prev) => (prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev))
    }
  }

  // ── §5 按 view 渲染页面 ──────────────────────────────────────────────────

  // 总结页：显示刚结束那轮的成绩。（界面模块 SummaryView，内部调用【核对】汇总）
  if (view === 'summary' && summary) {
    return (
      <SummaryView
        session={summary}
        onRestart={startSession}
        onHome={() => {
          setView('start')
          setSummary(null)
        }}
      />
    )
  }

  // 答题页：把当前这道题和回调交给 QuestionView（作答界面模块）。
  // key 用题目 id：换题时强制组件重新挂载，内部作答状态自动清空，避免串题。
  if (view === 'play' && session) {
    const card = session.questions[session.currentIndex]
    return (
      <QuestionView
        key={card.question.id}
        card={card}
        index={session.currentIndex}
        total={session.questions.length}
        onSubmit={submitAnswer}
        onNext={goNext}
      />
    )
  }

  // 其余情况（含首次进入）：开始页（界面模块 StartScreen）。
  return <StartScreen onStart={startSession} history={history} />
}
