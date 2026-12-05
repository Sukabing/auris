// ============================================================================
// QuestionView.jsx · 单题答题页
// ----------------------------------------------------------------------------
// 只负责"这一道题"的显示与交互，业务数据（成绩）通过 onSubmit 交回 App 保存。
//
// 内部有一个小状态机 mode，决定现在显示哪块界面：
//   'answer'      首答中：显示度数/性质选项 + 提交
//   'result'      首答已提交：显示分数、错因、正确答案
//   'retry'       重答中：再次显示选项（成绩不计入平均分）
//   'retry-result' 重答已提交：显示重答结果
//
// firstResult / retryResult 保存本地的作答结果用于展示；
// 真正的持久化在 App.submitAnswer 里完成。
// ============================================================================
import { useState } from 'react'
import { DEGREE_LABEL, QUALITY_LABEL, intervalName } from '../engine/intervals.js'
import { scoreInterval } from '../engine/scoring.js'
import { playQuestion } from '../engine/audio.js'

// 可选的度数。与 engine 的出题范围一致（1~8 度）。
const DEGREES = [1, 2, 3, 4, 5, 6, 7, 8]
// 可选的性质（本切片只出自然音程，所以只有 纯/大/小）。
const QUALITIES = [
  ['P', '纯'],
  ['M', '大'],
  ['m', '小'],
]

/**
 * @param {object} props
 * @param {object} props.card    这道题的题目卡（含 question / 已存的作答成绩）
 * @param {number} props.index   当前题号（0 起）
 * @param {number} props.total   总题数
 * @param {(answer:object, isRetry:boolean) => void} props.onSubmit 交回 App 记录成绩
 * @param {() => void} props.onNext 进入下一题 / 查看结果
 */
export default function QuestionView({ card, index, total, onSubmit, onNext }) {
  const { question } = card

  // 当前正在选择的答案（还没提交）。
  const [degree, setDegree] = useState(null)
  const [quality, setQuality] = useState(null)

  // 已提交的结果，用 card 里已存的成绩初始化（刷新续玩时能还原界面）。
  const [firstResult, setFirstResult] = useState(
    card.firstScore ? { answer: card.firstAnswer, score: card.firstScore } : null,
  )
  const [retryResult, setRetryResult] = useState(
    card.retryScore ? { answer: card.retryAnswer, score: card.retryScore } : null,
  )

  // 状态机初始值：有重答成绩 -> 展示重答结果；有首答成绩 -> 展示首答结果；否则答题中。
  const [mode, setMode] = useState(
    card.retryScore ? 'retry-result' : card.firstScore ? 'result' : 'answer',
  )

  // 播放中的短暂锁，防止连点同一次播放叠在一起。
  const [playing, setPlaying] = useState(false)

  // 两个维度都选了才允许提交。
  const canSubmit = degree != null && quality != null

  // 点播放：解锁音频并播放；结束后 800ms 再解锁按钮，避免疯狂连点。
  async function handlePlay() {
    if (playing) return
    setPlaying(true)
    try {
      await playQuestion(question)
    } finally {
      setTimeout(() => setPlaying(false), 800)
    }
  }

  // 提交当前选择。
  function submit() {
    if (!canSubmit) return
    const answer = { degree, quality }
    const score = scoreInterval(question, answer)

    if (mode === 'answer') {
      // 首答：本地先展示结果，同时把成绩交回 App 存 first 字段。
      setFirstResult({ answer, score })
      onSubmit(answer, false)
      setMode('result')
    } else if (mode === 'retry') {
      // 重答：同样展示，但存 retry 字段（不影响平均分）。
      setRetryResult({ answer, score })
      onSubmit(answer, true)
      setMode('retry-result')
    }

    // 清空选择，回到干净的选项状态。
    setDegree(null)
    setQuality(null)
  }

  // 根据当前状态决定展示哪一份结果。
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
        {/* 顶部：播放按钮 + 本题是旋律/和声、上行/下行的标签 */}
        <div className="play-row">
          <button className="btn primary" onClick={handlePlay} disabled={playing}>
            {playing ? '播放中…' : '▶ 播放音程'}
          </button>
          <span className="tag">{question.mode === 'harmonic' ? '和声音程' : '旋律音程'}</span>
          <span className="tag">{question.direction === 'asc' ? '上行' : '下行'}</span>
        </div>

        {/* 作答区：首答或重答时显示 */}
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

        {/* 结果区：首答结果或重答结果时显示 */}
        {(mode === 'result' || mode === 'retry-result') && result && (
          <div className="result">
            {/* 大字分数：100 绿 / 50 黄 / 0 红 */}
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

            {/* 维度分解：分别显示度数、性质对错，并给出"你选/正确"对照 */}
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

            {/* 结果页操作：试听正确答案 / 重答一次 / 下一题 */}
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
