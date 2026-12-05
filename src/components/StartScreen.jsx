export default function StartScreen({ onStart, history }) {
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
