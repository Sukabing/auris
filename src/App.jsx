// ============================================================================
// App.jsx · 会话主控
// ----------------------------------------------------------------------------
// 整个应用只有这一处"状态拥有者"（source of truth），它负责：
//   · 从存档恢复上一次的进度；
//   · 开始新的一轮、记录每道题的首答/重答、切到下一题；
//   · 一轮结束进入总结页；
//   · 每次状态变化自动写回 localStorage。
//
// 三个页面（开始 / 答题 / 总结）通过 view 字符串切换。
// 组件本身不存"业务数据"，只把用户操作通过回调（onStart / onSubmit / onNext）汇报上来，
// 这样换 UI 不会影响规则，加新科目也只是换一个 QuestionView。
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

/**
 * 造一轮新练习。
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
      question: generateInterval(), // 题目本身：度数/性质/两个音的 MIDI
      firstAnswer: null, // 首答内容
      firstScore: null, // 首答成绩（总结只用这个）
      retryAnswer: null, // 重答内容（可选）
      retryScore: null, // 重答成绩（不计入平均分）
    })),
    currentIndex: 0, // 当前在第几题
  }
}

export default function App() {
  // 只在首次渲染读一次存档。注意 useState 的初始值表达式也只在首渲染求值，
  // 所以后面的 re-render 不会反复读 localStorage。
  const saved = loadState()
  const [history, setHistory] = useState(saved.history) // 已完成的所有轮
  const [session, setSession] = useState(saved.current) // 当前进行中的轮（null=没有）
  const [summary, setSummary] = useState(null) // 刚结束那轮的快照，用于总结页
  const [view, setView] = useState(saved.current ? 'play' : 'start') // 当前页面

  // 只要 history 或 session 变了，就自动写回存档。
  // useEffect 在渲染之后执行，保证写到的是最新状态。
  useEffect(() => {
    saveState({ history, current: session })
  }, [history, session])

  // 开始一轮新练习：清掉旧总结，造新 session，进入答题页。
  function startSession() {
    setSession(createSession(QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
  }

  /**
   * 记录一次作答。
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

  // —— 按 view 渲染对应页面 ——
  // 总结页：显示刚结束那轮的成绩。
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

  // 答题页：把当前这道题和回调交给 QuestionView。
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

  // 其余情况（含首次进入）：开始页。
  return <StartScreen onStart={startSession} history={history} />
}
