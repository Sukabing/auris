// ============================================================================
// 【流程控制模块】App.jsx —— 模块无关的会话编排 + 全局状态源
// ============================================================================
// 模块角色：流程控制（Orchestration / State Owner）
// 职责：串联 出题 → 播放 → 作答 → 核对 → 下一题/总结，并负责按模块读写存档、
//       切换页面、进入"练习实验室"、按 URL hash 直接打开某个模块。
// 链路位置：总调度。它不亲自出题/发声/判分，而是从 modules.js 拿到当前模块的
//           出题/判分/界面并编排顺序。所以"加模块"几乎不用改这里。
// 依赖模块：
//   · modules.js   模块注册表 + 统一 API（当前模块用哪套出题/评分/界面）
//   · engine/storage.js  存档（按模块 key 读取/写入）
//   · components/StartScreen.jsx  开始页
//   · components/LabScreen.jsx    练习实验室（全部模块入口）
// 被谁调用：main.jsx 把 <App /> 挂到页面根节点。
// 主要导出：默认导出根组件 App。
//
// 本文件分七段：
//   §1 建一轮练习
//   §2 根组件状态（含按模块初始化）
//   §3 首页 / 实验室 / 切模块
//   §4 记录作答
//   §5 开始/继续、切题、结束
//   §6 URL hash（独立打开某模块）
//   §7 按 view 渲染页面
// ============================================================================
import { useEffect, useRef, useState } from 'react'
import { MODULES, CATEGORIES, DEFAULT_MODULE } from './modules.js'
import {
  loadState,
  saveState,
  loadLastSubject,
  saveLastSubject,
} from './engine/storage.js'
import StartScreen from './components/StartScreen.jsx'
import LabScreen from './components/LabScreen.jsx'

// 一轮固定 10 题。想调长度就改这里。
const QUESTIONS_PER_SESSION = 10

// ── §1 建一轮练习 ──────────────────────────────────────────────────────────

/**
 * （出题调度）给指定模块造一轮新练习。
 * 每题预先出好题，答案/成绩字段先留空，等玩家作答时再填。
 *
 * @param {object} module 模块配置（modules.js 的一项）
 * @param {number} count  题目数量
 * @returns {object} Session
 */
function createSession(module, count) {
  return {
    id: `s-${Date.now()}`,
    subjectId: module.id, // 兼容旧字段；地图期会同时看 moduleId
    moduleId: module.id,
    startedAt: Date.now(),
    questions: Array.from({ length: count }, () => ({
      question: module.createQuestion(), // ← 调用该模块的【出题模块】
      firstAnswer: null,
      firstScore: null,
      retryAnswer: null,
      retryScore: null,
    })),
    currentIndex: 0,
  }
}

// 读取上次模块 id，并回退到默认模块。
function resolveInitialModule() {
  const id = loadLastSubject()
  return id && MODULES[id] ? id : DEFAULT_MODULE
}

// ── §2 根组件状态 ──────────────────────────────────────────────────────────

export default function App() {
  // 用 lazy initializer 只算一次：确定初始模块并读取它的存档。
  const [initial] = useState(() => {
    const id = resolveInitialModule()
    return { id, saved: loadState(MODULES[id].storageKey) }
  })

  const [moduleId, setModuleId] = useState(initial.id)
  const [history, setHistory] = useState(initial.saved.history) // 当前模块的历史
  const [session, setSession] = useState(initial.saved.current) // 当前模块进行中的轮
  const [summary, setSummary] = useState(null) // 刚结束那轮的快照
  const [view, setView] = useState('start') // start / lab / play / summary
  const bootRef = useRef(false) // 防止 StrictMode 双执行 hash 引导

  const subject = MODULES[moduleId]

  // 当前模块的 history / session 一变，就写回该模块自己的存档 key。
  useEffect(() => {
    saveState(subject.storageKey, { history, current: session }) // ← 调用【存档模块】
  }, [subject, history, session])

  // ── §3 首页 / 实验室 / 切模块 ────────────────────────────────────────────

  // 从实验室选一个模块：读取它自己的存档；有进行中的一轮就续玩，否则新开一轮。
  // 这里显式传入 mod，避免依赖尚在更新中的 state。
  function startModule(id) {
    const mod = MODULES[id]
    if (!mod) return
    const saved = loadState(mod.storageKey)
    saveLastSubject(id)
    setModuleId(id)
    setHistory(saved.history)
    setSession(saved.current || createSession(mod, QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
    writeHash(`m=${id}`)
  }

  // 打开练习实验室（全部模块入口）。
  function openLab() {
    setView('lab')
    writeHash('lab')
  }

  // 回首页。
  function goHome() {
    setView('start')
    setSummary(null)
    writeHash(null)
  }

  // ── §4 记录作答 ──────────────────────────────────────────────────────────

  /**
   * （核对调度）记录一次作答。
   * @param {object|Array} answer 玩家答案
   * @param {boolean} isRetry true=重答（写 retry 字段），false=首答（写 first 字段）
   */
  function submitAnswer(answer, isRetry) {
    setSession((prev) => {
      if (!prev) return prev
      const currentQuestion = prev.questions[prev.currentIndex].question
      // ← 调用当前模块的【核对模块】
      const score = subject.score(currentQuestion, answer)

      const questions = prev.questions.map((q, i) => {
        if (i !== prev.currentIndex) return q
        return isRetry
          ? { ...q, retryAnswer: answer, retryScore: score }
          : { ...q, firstAnswer: answer, firstScore: score }
      })
      return { ...prev, questions }
    })
  }

  // ── §5 开始 / 继续 / 切题 / 结束 ─────────────────────────────────────────

  // 开始一轮新练习（会丢弃当前模块"进行中"的进度）。
  function startSession() {
    setSession(createSession(subject, QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
    writeHash(`m=${subject.id}`)
  }

  // 继续当前模块"进行中"的那一轮。
  function resumeSession() {
    if (session) {
      setView('play')
      writeHash(`m=${subject.id}`)
    }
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
      writeHash(null)
    } else {
      setSession((prev) => (prev ? { ...prev, currentIndex: prev.currentIndex + 1 } : prev))
    }
  }

  // ── §6 URL hash：支持 #m=<模块id> 直接独立打开、#lab 打开实验室 ──────────

  useEffect(() => {
    if (bootRef.current) return
    bootRef.current = true
    const id = readHashModule()
    if (id && MODULES[id]) {
      startModule(id)
    } else if (window.location.hash === '#lab') {
      setView('lab')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── §7 按 view 渲染页面 ──────────────────────────────────────────────────

  // 练习实验室：全部模块的独立入口。
  if (view === 'lab') {
    return <LabScreen categories={CATEGORIES} onPick={startModule} onHome={goHome} />
  }

  // 总结页：用当前模块的总结组件。
  if (view === 'summary' && summary) {
    const Summary = subject.SummaryView
    return (
      <Summary
        session={summary}
        module={subject}
        onRestart={startSession}
        onHome={goHome}
      />
    )
  }

  // 答题页：用当前模块的作答组件。key 用题目 id，换题自动重挂载、清空作答状态。
  if (view === 'play' && session) {
    const Question = subject.QuestionView
    const card = session.questions[session.currentIndex]
    return (
      <Question
        key={card.question.id}
        card={card}
        index={session.currentIndex}
        total={session.questions.length}
        module={subject}
        onSubmit={submitAnswer}
        onNext={goNext}
      />
    )
  }

  // 开始页：当前模块说明 + 开始/继续 + 进入实验室。
  return (
    <StartScreen
      active={subject}
      onStart={startSession}
      onResume={resumeSession}
      onOpenLab={openLab}
      history={history}
      session={session}
    />
  )
}

// ── URL hash 辅助（只在浏览器里用） ────────────────────────────────────────

// 读取 #m=<模块id>。
function readHashModule() {
  const m = window.location.hash.match(/^#m=(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

// 写 hash：#lab / #m=<id> / 清空。用 replaceState 避免制造大量历史记录。
function writeHash(value) {
  try {
    const url = value
      ? `#${value}`
      : window.location.pathname + window.location.search
    window.history.replaceState(null, '', url)
  } catch {
    // 非浏览器环境或受限环境：忽略。
  }
}
