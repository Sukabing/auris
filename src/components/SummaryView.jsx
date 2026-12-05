// ============================================================================
// 【界面模块·总结页】SummaryView.jsx
// ============================================================================
// 模块角色：界面（View）—— 一轮结束的总结页
// 职责：把这一轮的 session 交给【核对模块】汇总，再渲染成数字卡片。
// 链路位置：一轮最后一题结束 → 总结页。
// 依赖模块：scoring.js（summarize 汇总统计）。
// 被谁调用：App.jsx。
// 说明：纯展示组件，不修改任何数据。
// ============================================================================
import { summarize } from '../engine/scoring.js'

/**
 * @param {object} props
 * @param {object} props.session    刚结束的一轮（含 questions）
 * @param {() => void} props.onRestart 再来一轮
 * @param {() => void} props.onHome    返回首页
 */
export default function SummaryView({ session, onRestart, onHome }) {
  // ← 调用【核对模块】的汇总；只用首答成绩，没有任何作答时返回 null。
  const stats = summarize(session.questions)

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>本轮结果</h1>

        {stats ? (
          <>
            {/* 第一行：平均匹配度 + 完全正确率 */}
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

            {/* 第二行：两个维度的正确率，便于看出弱项 */}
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
