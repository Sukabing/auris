// ============================================================================
// 【界面模块·通用总结】GenericSummaryView.jsx —— 选择型模块的一轮总结
// ============================================================================
// 模块角色：界面（View）—— 通用一轮总结页
// 职责：把 session 交给 engine/summary.js 汇总，渲染平均分、完全正确率、
//       各维度正确率；供所有选择型模块复用。
// 链路位置：一轮最后一题结束 → 总结页。
// 依赖模块：engine/summary.js（summarizeDimensions）。
// 被谁调用：App.jsx（通过 modules.js 的 SummaryView 字段）。
// 说明：纯展示组件，不修改数据；只统计首答成绩。
// ============================================================================
import { summarizeDimensions } from '../engine/summary.js'

/**
 * @param {object} props
 * @param {object} props.session   刚结束的一轮（含 questions）
 * @param {object} props.module    当前模块（用于显示名字）
 * @param {() => void} props.onRestart
 * @param {() => void} props.onHome
 */
export default function GenericSummaryView({ session, module, onRestart, onHome }) {
  const stats = summarizeDimensions(session.questions)

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>本轮结果 · {module.name}</h1>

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

            {stats.dimensions.length > 0 && (
              <div className="stat-row">
                {stats.dimensions.map((d) => (
                  <div className="stat" key={d.key}>
                    <div className="stat-num">{d.rate}%</div>
                    <div className="stat-label">{d.label}正确率</div>
                  </div>
                ))}
              </div>
            )}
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
