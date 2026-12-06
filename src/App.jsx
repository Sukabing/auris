// ============================================================================
// 【流程控制模块】App.jsx —— 科目无关的会话编排 + 全局状态源
// ============================================================================
// 模块角色：流程控制（Orchestration / State Owner）
// 职责：串联 出题 → 播放 → 作答 → 核对 → 下一题/总结，并负责按科目读写存档、
//       切换页面、切换科目。整个应用只有这一处"业务状态源"。
// 链路位置：总调度。它不亲自出题/发声/判分，而是从 subjects.js 拿到当前科目的
//           模块并编排顺序。所以"加科目"在这里几乎不用改代码。
// 依赖模块：
//   · subjects.js  科目注册表（当前科目用哪套出题/评分/界面）
//   · storage.js   存档（按科目 key 读取/写入）
//   · components/StartScreen.jsx 开始页（科目切换）
// 被谁调用：main.jsx 把 <App /> 挂到页面根节点。
// 主要导出：默认导出根组件 App。
//
// 本文件分六段：
//   §1 建一轮练习
//   §2 根组件状态（含按科目初始化）
//   §3 切换科目
//   §4 记录作答
//   §5 开始/继续、切题、结束
//   §6 按 view 渲染页面
// ============================================================================
import { useEffect, useState } from 'react'
import { SUBJECTS, SUBJECT_ORDER, DEFAULT_SUBJECT } from './subjects.js'
import {
  loadState,
  saveState,
  loadLastSubject,
  saveLastSubject,
} from './engine/storage.js'
import StartScreen from './components/StartScreen.jsx'

// 一轮固定 10 题。想调长度就改这里。
const QUESTIONS_PER_SESSION = 10

// ── §1 建一轮练习 ──────────────────────────────────────────────────────────

/**
 * （出题调度）给指定科目造一轮新练习。
 * 每题预先出好题（question），答案/成绩字段先留空，等玩家作答时再填。
 *
 * @param {object} subject 科目配置（subjects.js 的一项）
 * @param {number} count    题目数量
 * @returns {object} Session
 */
function createSession(subject, count) {
  return {
    id: `s-${Date.now()}`,
    subjectId: subject.id, // 记下这轮属于哪一科，方便以后迁移/统计
    startedAt: Date.now(),
    questions: Array.from({ length: count }, () => ({
      question: subject.createQuestion(), // ← 调用该科目的【出题模块】
      firstAnswer: null, // 首答内容
      firstScore: null, // 首答成绩（总结只用这个）
      retryAnswer: null, // 重答内容（可选）
      retryScore: null, // 重答成绩（不计入平均分）
    })),
    currentIndex: 0,
  }
}

// 读取上次科目 id，并回退到默认科目。
function resolveInitialSubject() {
  const id = loadLastSubject()
  return id && SUBJECTS[id] ? id : DEFAULT_SUBJECT
}

// ── §2 根组件状态 ──────────────────────────────────────────────────────────

export default function App() {
  // 用 lazy initializer 只算一次：确定初始科目并读取它的存档。
  const [initial] = useState(() => {
    const id = resolveInitialSubject()
    return { id, saved: loadState(SUBJECTS[id].storageKey) }
  })

  const [subjectId, setSubjectId] = useState(initial.id)
  const [history, setHistory] = useState(initial.saved.history) // 当前科目的历史（已完成轮次）
  const [session, setSession] = useState(initial.saved.current) // 当前科目进行中的轮（null=没有）
  const [summary, setSummary] = useState(null) // 刚结束那轮的快照
  const [view, setView] = useState('start') // 当前页面：start / play / summary

  const subject = SUBJECTS[subjectId]

  // 当前科目的 history / session 一变，就写回该科目自己的存档 key。
  useEffect(() => {
    saveState(subject.storageKey, { history, current: session }) // ← 调用【存档模块】
  }, [subject, history, session])

  // ── §3 切换科目 ──────────────────────────────────────────────────────────

  // 切到另一科：读取那科自己的存档，替换当前历史/进行中的轮，回到开始页。
  // 注意：这里把 subjectId 与 history/session 一起 set，React 会合批，
  // 保存 effect 在之后用"新科目 + 新数据"执行，不会把旧数据写进新 key。
  function selectSubject(id) {
    if (id === subjectId || !SUBJECTS[id]) return
    const saved = loadState(SUBJECTS[id].storageKey)
    saveLastSubject(id)
    setSubjectId(id)
    setHistory(saved.history)
    setSession(saved.current)
    setSummary(null)
    setView('start')
  }

  // ── §4 记录作答 ──────────────────────────────────────────────────────────

  /**
   * （核对调度）记录一次作答。
   * @param {object|Array} answer 玩家答案（音程是 {degree,quality}；节奏是事件数组）
   * @param {boolean} isRetry true=重答（写 retry 字段），false=首答（写 first 字段）
   *
   * 用函数式 setSession(prev => ...) 保证拿到最新状态，避免快速连点用旧值。
   */
  function submitAnswer(answer, isRetry) {
    setSession((prev) => {
      if (!prev) return prev
      const currentQuestion = prev.questions[prev.currentIndex].question
      // ← 调用当前科目的【核对模块】
      const score = subject.score(currentQuestion, answer)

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

  // ── §5 开始 / 继续 / 切题 / 结束 ─────────────────────────────────────────

  // 开始一轮新练习（会丢弃当前科目的"进行中"进度）。
  function startSession() {
    setSession(createSession(subject, QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
  }

  // 继续当前科目"进行中"的那一轮。
  function resumeSession() {
    if (session) setView('play')
  }

  // 点"下一题"：不是最后一题就前进；是最后一题就归档并进总结页。
  function goNext() {
    if (!session) return
    const isLast = session.currentIndex >= session.questions.length - 1

    if (isLast) {
      setHistory((h) => [...h, session])
      setSummary(session)
      setSession(null)
      setView('summary')
    } else {
      setSession((prev) => (prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev))
    }
  }

  // ── §6 按 view 渲染页面 ──────────────────────────────────────────────────

  // 总结页：用当前科目的总结组件。
  if (view === 'summary' && summary) {
    const Summary = subject.SummaryView
    return (
      <Summary
        session={summary}
        onRestart={startSession}
        onHome={() => {
          setView('start')
          setSummary(null)
        }}
      />
    )
  }

  // 答题页：用当前科目的作答组件。key 用题目 id，换题自动重挂载、清空作答状态。
  if (view === 'play' && session) {
    const Question = subject.QuestionView
    const card = session.questions[session.currentIndex]
    return (
      <Question
        key={card.question.id}
        card={card}
        index={session.currentIndex}
        total={session.questions.length}
        onSubmit={submitAnswer}
        onNext={goNext}
      />
    )
  }

  // 开始页：科目切换 + 开始/继续。
  return (
    <StartScreen
      subjects={SUBJECT_ORDER.map((id) => SUBJECTS[id])}
      activeId={subjectId}
      onSelect={selectSubject}
      onStart={startSession}
      onResume={resumeSession}
      history={history}
      session={session}
    />
  )
}
