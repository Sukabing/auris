import { useEffect, useState } from 'react'
import { generateInterval } from './engine/intervals.js'
import { scoreInterval } from './engine/scoring.js'
import { loadState, saveState } from './engine/storage.js'
import StartScreen from './components/StartScreen.jsx'
import QuestionView from './components/QuestionView.jsx'
import SummaryView from './components/SummaryView.jsx'

const QUESTIONS_PER_SESSION = 10

function createSession(count) {
  return {
    id: `s-${Date.now()}`,
    startedAt: Date.now(),
    questions: Array.from({ length: count }, () => ({
      question: generateInterval(),
      firstAnswer: null,
      firstScore: null,
      retryAnswer: null,
      retryScore: null,
    })),
    currentIndex: 0,
  }
}

export default function App() {
  const saved = loadState()
  const [history, setHistory] = useState(saved.history)
  const [session, setSession] = useState(saved.current)
  const [summary, setSummary] = useState(null)
  const [view, setView] = useState(saved.current ? 'play' : 'start')

  useEffect(() => {
    saveState({ history, current: session })
  }, [history, session])

  function startSession() {
    setSession(createSession(QUESTIONS_PER_SESSION))
    setSummary(null)
    setView('play')
  }

  function submitAnswer(answer, isRetry) {
    setSession((prev) => {
      if (!prev) return prev
      const score = scoreInterval(prev.questions[prev.currentIndex].question, answer)
      const questions = prev.questions.map((q, i) => {
        if (i !== prev.currentIndex) return q
        return isRetry
          ? { ...q, retryAnswer: answer, retryScore: score }
          : { ...q, firstAnswer: answer, firstScore: score }
      })
      return { ...prev, questions }
    })
  }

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

  return <StartScreen onStart={startSession} history={history} />
}
