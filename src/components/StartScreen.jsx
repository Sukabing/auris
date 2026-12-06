// ============================================================================
// 【界面模块·开始页】StartScreen.jsx —— 科目选择 + 开始/继续
// ============================================================================
// 模块角色：界面（View）—— 开始页
// 职责：显示科目切换按钮、当前科目说明与上次成绩；提供"开始 / 继续 / 重新开始"。
// 链路位置：应用启动、切换科目、一轮结束返回首页时。
// 依赖模块：无（只读父组件传入的 subjects / history / session）。
// 被谁调用：App.jsx。
// 说明：纯展示组件，不持有业务状态；所有动作只调用父组件传来的回调。
// ============================================================================
export default function StartScreen({
  subjects,
  activeId,
  onSelect,
  onStart,
  onResume,
  history,
  session,
}) {
  // 当前科目配置（找不到就退回第一个）。
  const active = subjects.find((s) => s.id === activeId) || subjects[0]

  // 取当前科目最近完成的一轮，算出平均分用于展示。
  const last = history[history.length - 1]
  let lastAvg = null
  if (last) {
    const scored = last.questions.filter((q) => q.firstScore)
    if (scored.length) {
      lastAvg = Math.round(scored.reduce((s, q) => s + q.firstScore.total, 0) / scored.length)
    }
  }

  const hasSession = !!session
  const resumeLabel = hasSession
    ? `继续上次练习（${session.currentIndex + 1} / ${session.questions.length}）`
    : ''

  return (
    <div className="screen center">
      <div className="panel intro">
        <h1>听界 Auris</h1>

        {/* 科目切换：音程 / 节奏 … */}
        <div className="subject-tabs">
          {subjects.map((s) => (
            <button
              key={s.id}
              className={'subject-tab' + (s.id === activeId ? ' active' : '')}
              onClick={() => onSelect(s.id)}
            >
              {s.name}
            </button>
          ))}
        </div>

        <p className="muted">
          {active.description} 每轮 10 题。
        </p>

        {/* 当前科目的上次成绩 */}
        {lastAvg != null && (
          <p className="muted small">
            上次练习平均 {lastAvg} 分 · 已完成 {history.length} 轮
          </p>
        )}

        {/* 有进行中的一轮：继续 or 重新开始；否则直接开始 */}
        {hasSession ? (
          <div className="actions">
            <button className="btn primary wide" onClick={onResume}>
              {resumeLabel}
            </button>
            <button className="btn" onClick={onStart}>
              重新开始
            </button>
          </div>
        ) : (
          <button className="btn primary wide" onClick={onStart}>
            开始练习
          </button>
        )}

        <p className="muted small">
          先点「播放」再作答；答错会告诉你错在哪，并可试听正确答案。
        </p>
      </div>
    </div>
  )
}
