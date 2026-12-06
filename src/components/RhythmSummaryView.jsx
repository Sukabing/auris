// ============================================================================
// 【界面模块·节奏总结】RhythmSummaryView.jsx
// ============================================================================
// 模块角色：界面（View）—— 节奏听写的一轮总结页
// 职责：把这一轮的 session 交给【节奏核对模块】汇总，渲染平均分与分项正确率。
// 链路位置：一轮最后一题结束 → 总结页。
// 依赖模块：rhythmScoring.js（summarizeRhythm）。
// 被谁调用：App.jsx（通过 modules.js 注册表里的 SummaryView 字段）。
// 说明：纯展示组件，不修改数据；休止项若整轮都没有休止，显示「—」。
// ============================================================================
import { summarizeRhythm } from '../engine/rhythmScoring.js'

/**
 * @param {object} props
 * @param {object} props.session    刚结束的一轮（含 questions）
 * @param {() => void} props.onRestart 再来一轮
 * @param {() => void} props.onHome    返回首页
 */
export default function RhythmSummaryView({ session, module, onRestart, onHome }) {
  // ← 调用【核对模块·节奏】汇总；只用首答成绩。
  const stats = summarizeRhythm(session.questions)

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>本轮结果 · {module?.name || '节奏听写'}</h1>

        {stats ? (
          <>
            {/* 第一行：平均匹配度 + 起音正确率 */}
            <div className="stat-row">
              <div className="stat">
                <div className="stat-num">{stats.avgScore}</div>
                <div className="stat-label">平均匹配度</div>
              </div>
              <div className="stat">
                <div className="stat-num">{stats.attackRate}%</div>
                <div className="stat-label">起音正确率</div>
              </div>
            </div>

            {/* 第二行：时值正确率 + 休止正确率（无休止显示 —） */}
            <div className="stat-row">
              <div className="stat">
                <div className="stat-num">{stats.durationRate}%</div>
                <div className="stat-label">时值正确率</div>
              </div>
              <div className="stat">
                <div className="stat-num">{stats.restRate == null ? '—' : `${stats.restRate}%`}</div>
                <div className="stat-label">休止正确率</div>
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
