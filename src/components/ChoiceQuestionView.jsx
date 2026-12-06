// ============================================================================
// 【作答界面模块·选择型】ChoiceQuestionView.jsx —— 通用选择题作答 + 错因
// ============================================================================
// 模块角色：界面 / 作答交互（Generic Choice Answer UI）
// 职责：用一个通用界面承载所有"听声音 → 在若干组选项里各选一个"的模块：
//       播放、选择、提交、分项对错、正确答案、重答、下一题。
// 链路位置：出题 → 播放 → 作答(本模块) → 核对 → 错因(本模块展示) → 下一题
// 依赖模块：
//   · module.play(question)          播放（由 modules.js 注入具体实现）
//   · module.score(question, answer) 核对（各模块自己的判分）
//   · module.spec                    选项组 / 标签 / 提示 / 正确答案文字
// 被谁调用：App.jsx（所有选择型模块共用本组件）。
//
// 设计意图：新增"选择题"科目只需要写出题 + 判分 + spec，不用再写界面。
//
// 状态机 mode：'answer' 首答 | 'result' 首答结果 | 'retry' 重答 | 'retry-result' 重答结果
// ============================================================================
import { useState } from 'react'

// 分项颜色：满分绿、有分中性、0 分红。
function dimClass(got, max) {
  return 'dim ' + (got >= max ? 'good' : got > 0 ? 'partial' : 'wrong')
}

/**
 * @param {object} props
 * @param {object} props.card    题目卡（含 question / 已存成绩）
 * @param {number} props.index   当前题号（0 起）
 * @param {number} props.total   总题数
 * @param {object} props.module  当前模块（含 play / score / spec / name）
 * @param {(answer:object, isRetry:boolean) => void} props.onSubmit
 * @param {() => void} props.onNext
 */
export default function ChoiceQuestionView({
  card,
  index,
  total,
  module,
  onSubmit,
  onNext,
}) {
  const { question } = card

  // 选项组由模块根据题目动态给出（例如"度数"一组、"性质"一组）。
  const groups = module.spec.groups(question)
  const tags = module.spec.tags ? module.spec.tags(question) : []
  // prompt 可以是字符串，也可以是 (question) => 字符串（例如"这是一个三度……"）。
  const prompt =
    typeof module.spec.prompt === 'function'
      ? module.spec.prompt(question)
      : module.spec.prompt

  // 当前选择：{ [group.key]: value }。
  const [answers, setAnswers] = useState({})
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

  const answering = mode === 'answer' || mode === 'retry'
  const canSubmit = groups.every((g) => answers[g.key] != null)

  // 【播放】调用模块自己的播放实现。
  async function handlePlay() {
    if (playing) return
    setPlaying(true)
    try {
      await module.play(question)
    } finally {
      setTimeout(() => setPlaying(false), 1200)
    }
  }

  // 【作答 + 核对】提交当前选择。
  function submit() {
    if (!canSubmit) return
    const answer = { ...answers }
    const score = module.score(question, answer) // ← 调用该模块的【核对模块】

    if (mode === 'answer') {
      setFirstResult({ answer, score })
      onSubmit(answer, false)
      setMode('result')
    } else if (mode === 'retry') {
      setRetryResult({ answer, score })
      onSubmit(answer, true)
      setMode('retry-result')
    }
    setAnswers({})
  }

  const result = mode === 'retry-result' ? retryResult : firstResult
  const isLast = index + 1 >= total

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">听界 · {module.name}</span>
        <span className="counter">
          {index + 1} / {total}
        </span>
      </header>

      <main className="panel">
        {/* 【播放】播放按钮 + 题目标签 */}
        <div className="play-row">
          <button className="btn primary" onClick={handlePlay} disabled={playing}>
            {playing ? '播放中…' : '▶ 播放'}
          </button>
          {tags.map((t, i) => (
            <span className="tag" key={i}>
              {t}
            </span>
          ))}
        </div>

        {prompt && <p className="muted small">{prompt}</p>}

        {/* 【作答区】首答或重答时显示 */}
        {answering && (
          <>
            {mode === 'retry' && <p className="muted small">重答一次（不计入首答成绩）</p>}

            {groups.map((g) => (
              <div className="field" key={g.key}>
                <div className="field-label">{g.label}</div>
                <div className="options">
                  {g.options.map((o) => (
                    <button
                      key={String(o.value)}
                      className={'opt' + (answers[g.key] === o.value ? ' selected' : '')}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [g.key]: o.value }))
                      }
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <button className="btn primary wide" disabled={!canSubmit} onClick={submit}>
              提交
            </button>
          </>
        )}

        {/* 【错因区】首答结果或重答结果时显示 */}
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

            {/* 分项：每组选项一行，标出你选 / 正确 */}
            <div className="breakdown">
              {result.score.dimensions.map((d) => (
                <div key={d.key} className={dimClass(d.got, d.max)}>
                  {d.label} {d.correct ? '✓' : '✗'}
                  <span className="dim-score">
                    {Math.round(d.got)} / {d.max}
                  </span>
                  <span className="dim-note">
                    你选 {d.answerLabel} · 正确 {d.correctLabel}
                  </span>
                </div>
              ))}
            </div>

            <p className="answer-name">正确答案：{module.spec.answerText(question)}</p>

            <div className="actions">
              <button className="btn" onClick={handlePlay} disabled={playing}>
                🎧 试听正确答案
              </button>
              {mode === 'result' && (
                <button
                  className="btn"
                  onClick={() => {
                    setMode('retry')
                    setAnswers({})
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
