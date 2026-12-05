import { useState } from 'react'
import { DEGREE_LABEL, QUALITY_LABEL, intervalName } from '../engine/intervals.js'
import { scoreInterval } from '../engine/scoring.js'
import { playQuestion } from '../engine/audio.js'

const DEGREES = [1, 2, 3, 4, 5, 6, 7, 8]
const QUALITIES = [
  ['P', '纯'],
  ['M', '大'],
  ['m', '小'],
]

export default function QuestionView({ card, index, total, onSubmit, onNext }) {
  const { question } = card
  const [degree, setDegree] = useState(null)
  const [quality, setQuality] = useState(null)
  const [firstResult, setFirstResult] = useState(
    card.firstScore ? { answer: card.firstAnswer, score: card.firstScore } : null,
  )
  const [retryResult, setRetryResult] = useState(
    card.retryScore ? { answer: card.retryAnswer, score: card.retryScore } : null,
  )
  const [mode, setMode] = useState(
    card.retryScore ? 'retry-result' : card.firstScore ? 'result' : 'answer',
  )
  const [playing, setPlaying] = useState(false)

  const canSubmit = degree != null && quality != null

  async function handlePlay() {
    if (playing) return
    setPlaying(true)
    try {
      await playQuestion(question)
    } finally {
      setTimeout(() => setPlaying(false), 800)
    }
  }

  function submit() {
    if (!canSubmit) return
    const answer = { degree, quality }
    const score = scoreInterval(question, answer)
    if (mode === 'answer') {
      setFirstResult({ answer, score })
      onSubmit(answer, false)
      setMode('result')
    } else if (mode === 'retry') {
      setRetryResult({ answer, score })
      onSubmit(answer, true)
      setMode('retry-result')
    }
    setDegree(null)
    setQuality(null)
  }

  const result = mode === 'retry-result' ? retryResult : firstResult
  const isLast = index + 1 >= total

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">听界 · 音程听辨</span>
        <span className="counter">
          {index + 1} / {total}
        </span>
      </header>

      <main className="panel">
        <div className="play-row">
          <button className="btn primary" onClick={handlePlay} disabled={playing}>
            {playing ? '播放中…' : '▶ 播放音程'}
          </button>
          <span className="tag">{question.mode === 'harmonic' ? '和声音程' : '旋律音程'}</span>
          <span className="tag">{question.direction === 'asc' ? '上行' : '下行'}</span>
        </div>

        {(mode === 'answer' || mode === 'retry') && (
          <>
            {mode === 'retry' && <p className="muted small">重答一次（不计入首答成绩）</p>}

            <div className="field">
              <div className="field-label">度数</div>
              <div className="options">
                {DEGREES.map((d) => (
                  <button
                    key={d}
                    className={'opt' + (degree === d ? ' selected' : '')}
                    onClick={() => setDegree(d)}
                  >
                    {DEGREE_LABEL[d]}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field-label">性质</div>
              <div className="options">
                {QUALITIES.map(([k, label]) => (
                  <button
                    key={k}
                    className={'opt' + (quality === k ? ' selected' : '')}
                    onClick={() => setQuality(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button className="btn primary wide" disabled={!canSubmit} onClick={submit}>
              提交
            </button>
          </>
        )}

        {(mode === 'result' || mode === 'retry-result') && result && (
          <div className="result">
            <div className="score-big">
              <span
                className={
                  result.score.total >= 100 ? 'ok' : result.score.total >= 50 ? 'mid' : 'bad'
                }
              >
                {result.score.total}
              </span>
              <span className="unit">分</span>
            </div>

            <div className="breakdown">
              <div className={'dim ' + (result.score.degreeCorrect ? 'good' : 'wrong')}>
                度数 {result.score.degreeCorrect ? '✓' : '✗'}
                <span className="dim-note">
                  你选 {DEGREE_LABEL[result.answer.degree]} · 正确 {DEGREE_LABEL[question.degree]}
                </span>
              </div>
              <div className={'dim ' + (result.score.qualityCorrect ? 'good' : 'wrong')}>
                性质 {result.score.qualityCorrect ? '✓' : '✗'}
                <span className="dim-note">
                  你选 {QUALITY_LABEL[result.answer.quality]} · 正确{' '}
                  {QUALITY_LABEL[question.quality]}
                </span>
              </div>
            </div>

            <p className="answer-name">
              正确答案：{intervalName(question.degree, question.quality)}
            </p>

            <div className="actions">
              <button className="btn" onClick={handlePlay} disabled={playing}>
                🎧 试听正确答案
              </button>
              {mode === 'result' && (
                <button
                  className="btn"
                  onClick={() => {
                    setMode('retry')
                    setDegree(null)
                    setQuality(null)
                  }}
                >
                  重答一次
                </button>
              )}
              <button className="btn primary" onClick={onNext}>
                {isLast ? '查看结果' : '下一题'}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
