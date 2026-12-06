// ============================================================================
// 【作答界面模块·节奏】RhythmQuestionView.jsx —— 拼装作答 + 错因反馈
// ============================================================================
// 模块角色：界面 / 作答交互（Rhythm Answer UI）
// 职责：显示题目、用「节奏块」拼出听到的节奏（可撤销）、触发播放与核对、
//       展示分项分、逐拍错位、正确答案与玩家答案的对比。
// 链路位置：出题 → 播放 → 作答(本模块) → 核对 → 错因(本模块展示) → 下一题
// 依赖模块：
//   · rhythm.js          节奏块/换算/命名（RHYTHM_BLOCKS / eventsFromBlocks ...）
//   · rhythmScoring.js   核对（scoreRhythm）与权重常量
//   · audio.js           播放（playRhythm）
// 被谁调用：App.jsx（把当前题卡和 onSubmit/onNext 传进来）。
//
// 交互流程：
//   点「播放节奏」听一小节 → 从音符/休止两排节奏块里从左到右点选，拼满一小节
//   → 「撤销」退掉最后一块 → 填满后「提交」→ 看分项分与逐拍错位，可对比/重答。
// 状态机 mode：'answer' 首答 | 'result' 首答结果 | 'retry' 重答 | 'retry-result' 重答结果
// ============================================================================
import { useState } from 'react'
import { RHYTHM_BLOCKS, eventLabel, eventsFromBlocks, blocksFromEvents } from '../engine/rhythm.js'
import {
  scoreRhythm,
  ATTACK_WEIGHT,
  DURATION_WEIGHT,
  REST_WEIGHT,
} from '../engine/rhythmScoring.js'
import { playRhythm } from '../engine/audio.js'

// 逐格标记 -> 显示字符 & 说明。
const MARK_CHAR = { ok: '✓', missed: '漏', extra: '多', duration: '≠', idle: '·' }

// 分项颜色：满分绿、有分中性、0 分红。
function dimClass(got, max) {
  return 'dim ' + (got >= max ? 'good' : got > 0 ? 'partial' : 'wrong')
}

/**
 * @param {object} props
 * @param {object} props.card    题目卡（含 question / 已存成绩）
 * @param {number} props.index   当前题号（0 起）
 * @param {number} props.total   总题数
 * @param {object} [props.module] 当前模块（名字显示 + 播放实现）
 * @param {(answer:Array, isRetry:boolean) => void} props.onSubmit 交回 App 记录
 * @param {() => void} props.onNext 下一题 / 查看结果
 */
export default function RhythmQuestionView({ card, index, total, module, onSubmit, onNext }) {
  const { question } = card

  // 本题可用的节奏块：题目带 blocks 就用题目的（附点/切分专练），否则用基础套。
  const allBlocks = question.blocks || RHYTHM_BLOCKS
  const noteBlocks = allBlocks.filter((b) => !b.isRest)
  const restBlocks = allBlocks.filter((b) => b.isRest)

  // 玩家拼出的节奏块（顺序）。刷新续玩时用已存首答还原。
  const [blocks, setBlocks] = useState(() => blocksFromEvents(card.firstAnswer))
  // 已提交结果（本地面板用），用存档初始化。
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

  // 已填格数 / 剩余格数（16 分格）。
  const used = blocks.reduce((s, b) => s + b.duration, 0)
  const remaining = question.slotCount - used
  const canSubmit = used === question.slotCount
  const answering = mode === 'answer' || mode === 'retry'

  // 【作答】追加一个节奏块（放不下就不加）。
  function addBlock(block) {
    if (!answering || block.duration > remaining) return
    setBlocks((prev) => [...prev, { duration: block.duration, isRest: block.isRest }])
  }

  // 【作答】撤销最后一块。
  function undo() {
    if (!answering) return
    setBlocks((prev) => prev.slice(0, -1))
  }

  // 【播放】播放标准节奏（预备拍 + 节奏点）。锁按钮到播放结束，避免叠音。
  async function handlePlay() {
    if (playing) return
    setPlaying(true)
    const beatSec = 60 / (question.bpm || 90)
    const lockMs = (question.beats * 2 + 1) * beatSec * 1000
    try {
      // 优先用模块注册表注入的播放实现；老调用方式回退到 playRhythm。
      await (module?.play || playRhythm)(question) // ← 调用【播放模块】
    } finally {
      setTimeout(() => setPlaying(false), lockMs)
    }
  }

  // 【作答 + 核对】提交拼好的节奏。
  function submit() {
    if (!canSubmit) return
    const answer = eventsFromBlocks(blocks) // 块 → 带起始位的事件
    const score = scoreRhythm(question, answer) // ← 调用【核对模块】

    if (mode === 'answer') {
      setFirstResult({ answer, score })
      onSubmit(answer, false)
      setMode('result')
    } else if (mode === 'retry') {
      setRetryResult({ answer, score })
      onSubmit(answer, true)
      setMode('retry-result')
    }
  }

  const result = mode === 'retry-result' ? retryResult : firstResult
  const isLast = index + 1 >= total

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">听界 · {module?.name || '节奏听写'}</span>
        <span className="counter">
          {index + 1} / {total}
        </span>
      </header>

      <main className="panel">
        {/* 【播放】播放按钮 + 拍号 + 速度 */}
        <div className="play-row">
          <button className="btn primary" onClick={handlePlay} disabled={playing}>
            {playing ? '播放中…' : '▶ 播放节奏'}
          </button>
          <span className="tag">{question.meter}</span>
          <span className="tag">{question.bpm} BPM</span>
        </div>

        {/* 【作答区】首答或重答时显示 */}
        {answering && (
          <>
            {mode === 'retry' && <p className="muted small">重答一次（不计入首答成绩）</p>}

            {/* 进度：已填 / 总格数 */}
            <div className="rhythm-progress">
              <span>
                已填 {used} / {question.slotCount} 格（16 分音符为单位）
              </span>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min(100, (used / question.slotCount) * 100)}%` }}
                />
              </div>
            </div>

            {/* 音符块 */}
            <div className="field">
              <div className="field-label">音符</div>
              <div className="options">
                {noteBlocks.map((b) => (
                  <button
                    key={b.id}
                    className="opt block-opt"
                    disabled={b.duration > remaining}
                    onClick={() => addBlock(b)}
                  >
                    {b.label}
                    <span className="block-beats">{b.duration} 格</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 休止块 */}
            <div className="field">
              <div className="field-label">休止</div>
              <div className="options">
                {restBlocks.map((b) => (
                  <button
                    key={b.id}
                    className="opt block-opt"
                    disabled={b.duration > remaining}
                    onClick={() => addBlock(b)}
                  >
                    {b.label}
                    <span className="block-beats">{b.duration} 格</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 已拼出的节奏序列 */}
            <div className="field">
              <div className="field-label">你的节奏</div>
              <div className="seq">
                {blocks.length === 0 ? (
                  <span className="muted small">
                    从上面点选节奏块，从左到右拼出你听到的节奏
                  </span>
                ) : (
                  blocks.map((b, i) => (
                    <span key={i} className={'seq-chip' + (b.isRest ? ' rest' : '')}>
                      {eventLabel(b)}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="actions">
              <button className="btn" onClick={undo} disabled={blocks.length === 0}>
                ↶ 撤销
              </button>
              <button className="btn primary" onClick={submit} disabled={!canSubmit}>
                提交
              </button>
            </div>
          </>
        )}

        {/* 【错因区】首答结果或重答结果时显示 */}
        {(mode === 'result' || mode === 'retry-result') && result && (
          <div className="result">
            {/* 大字总分 */}
            <div className="score-big">
              <span
                className={
                  result.score.total >= 85 ? 'ok' : result.score.total >= 50 ? 'mid' : 'bad'
                }
              >
                {result.score.total}
              </span>
              <span className="unit">分</span>
            </div>

            {/* 分项：起音 60 / 时值 30 / 休止 10 */}
            <div className="breakdown">
              <div className={dimClass(result.score.attackScore, ATTACK_WEIGHT)}>
                起音 {Math.round(result.score.attackScore)} / {ATTACK_WEIGHT}
                <span className="dim-note">
                  匹配 {result.score.matchedAttacks} · 标准 {result.score.stdAttackCount} · 你{' '}
                  {result.score.ansAttackCount}
                </span>
              </div>
              <div className={dimClass(result.score.durationScore, DURATION_WEIGHT)}>
                时值 {Math.round(result.score.durationScore)} / {DURATION_WEIGHT}
                <span className="dim-note">
                  正确 {result.score.durationCorrect} · 标准音符 {result.score.stdNoteCount}
                </span>
              </div>
              {result.score.restDisabled ? (
                <div className="dim partial">
                  休止 —（本题无休止，此项已关闭，总分按 100 归一）
                </div>
              ) : (
                <div className={dimClass(result.score.restScore, REST_WEIGHT)}>
                  休止 {Math.round(result.score.restScore)} / {REST_WEIGHT}
                  <span className="dim-note">
                    匹配 {result.score.matchedRests} · 标准 {result.score.stdRestCount} · 你{' '}
                    {result.score.ansRestCount}
                  </span>
                </div>
              )}
            </div>

            {/* 逐拍错位：每 4 格 = 1 拍 */}
            <div className="field">
              <div className="field-label">逐拍错位（每 4 格 = 1 拍）</div>
              <div className="slot-grid">
                {Array.from({ length: question.beats }).map((_, beat) => (
                  <div className="beat-group" key={beat}>
                    {Array.from({ length: 4 }).map((_, k) => {
                      const s = beat * 4 + k
                      const mark = result.score.marks[s] || 'idle'
                      return (
                        <span key={k} className={'slot ' + mark} title={s + 1}>
                          {MARK_CHAR[mark]}
                        </span>
                      )
                    })}
                  </div>
                ))}
              </div>
              <div className="legend">
                <span className="slot ok" /> 正确
                <span className="slot missed" /> 漏音
                <span className="slot extra" /> 多音
                <span className="slot duration" /> 时值不同
                <span className="slot idle" /> 空
              </div>
            </div>

            {/* 正确答案 vs 你的答案 */}
            <div className="field">
              <div className="field-label">正确答案</div>
              <div className="seq">
                {question.events.map((e, i) => (
                  <span key={i} className={'seq-chip' + (e.isRest ? ' rest' : '')}>
                    {eventLabel(e)}
                  </span>
                ))}
              </div>
            </div>
            <div className="field">
              <div className="field-label">你的答案</div>
              <div className="seq">
                {result.answer && result.answer.length ? (
                  result.answer.map((e, i) => (
                    <span key={i} className={'seq-chip' + (e.isRest ? ' rest' : '')}>
                      {eventLabel(e)}
                    </span>
                  ))
                ) : (
                  <span className="muted small">（空）</span>
                )}
              </div>
            </div>

            {/* 结果页操作 */}
            <div className="actions">
              <button className="btn" onClick={handlePlay} disabled={playing}>
                🎧 试听正确答案
              </button>
              {mode === 'result' && (
                <button
                  className="btn"
                  onClick={() => {
                    setMode('retry')
                    setBlocks([])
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
