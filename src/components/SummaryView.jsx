import { summarize } from '../engine/scoring.js'

export default function SummaryView({ session, onRestart, onHome }) {
  const stats = summarize(session.questions)

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>本轮结果</h1>

        {stats ? (
          <>
            <div className="stat-row">
              <div className="stat">
                <div className="stat-num">{stats.avgScore}</div>
                <div className="stat-label">平均匹配度</div>
              </div>
              <div className="stat">
                <div className="stat-num">{stats.fullRate}%</div>
                <div className="stat-label">完全正确率</div>
              </div>
            </div>
            <div className="stat-row">
              <div className="stat">
                <div className="stat-num">{stats.degreeRate}%</div>
                <div className="stat-label">度数正确率</div>
              </div>
              <div className="stat">
                <div className="stat-num">{stats.qualityRate}%</div>
                <div className="stat-label">性质正确率</div>
              </div>
            </div>
          </>
        ) : (
          <p className="muted">这一轮没有作答记录。</p>
        )}

        <div className="actions">
          <button className="btn primary" onClick={onRestart}>
            再来一轮
          </button>
          <button className="btn" onClick={onHome}>
            返回首页
          </button>
        </div>
      </div>
    </div>
  )
}
