// ============================================================================
// StartScreen.jsx · 开始页（首页）
// ----------------------------------------------------------------------------
// 纯展示组件：显示玩法说明、上一轮成绩，以及"开始练习"按钮。
// 不持有业务状态，点按钮只调用父组件传来的 onStart。
// ============================================================================
export default function StartScreen({ onStart, history }) {
  // 取最近一轮（history 末尾），算出它的平均分用于展示。
  // 注意：这里算的是"存档里最后完成的一轮"，不是当前进行中的一轮。
  const last = history[history.length - 1]
  let lastAvg = null
  if (last) {
    const scored = last.questions.filter((q) => q.firstScore)
    if (scored.length) {
      lastAvg = Math.round(scored.reduce((s, q) => s + q.firstScore.total, 0) / scored.length)
    }
  }

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>听界 · 音程听辨</h1>
        <p className="muted">
          听两个音，判断它们的<strong>度数</strong>和<strong>性质</strong>。每轮 10 题。
        </p>

        {/* 有历史成绩时才显示这一行 */}
        {lastAvg != null && (
          <p className="muted small">
            上次练习平均 {lastAvg} 分 · 已完成 {history.length} 轮
          </p>
        )}

        <button className="btn primary wide" onClick={onStart}>
          开始练习
        </button>

        <p className="muted small">
          先点「播放」，再选「度数」和「性质」；答错会告诉你错在哪，并可试听正确答案。
        </p>
      </div>
    </div>
  )
}
