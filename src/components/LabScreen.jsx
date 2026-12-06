// ============================================================================
// 【界面模块·实验台】LabScreen.jsx —— 浏览并独立启动任意一个模块
// ============================================================================
// 模块角色：界面（View）—— 练习实验室 / 模块目录
// 职责：按类别列出全部练耳模块，点任意一个即可"独立跑一轮"，不依赖其他模块。
// 链路位置：开始页 → 实验室 → 选中模块 → 开始页/答题页。
// 依赖模块：无（只看父组件传入的 categories）。
// 被谁调用：App.jsx。
//
// 设计意图：满足"每个单模块尽量都能独立运行"——
//   这张表就是全部模块的入口，也是后续组地图时的"关卡菜单"原型。
// ============================================================================

/**
 * @param {object} props
 * @param {Array<{name:string, modules:Array<object>}>} props.categories
 * @param {(id:string) => void} props.onPick 选一个模块并开始独立练习
 * @param {() => void} props.onHome
 */
export default function LabScreen({ categories, onPick, onHome }) {
  return (
    <div className="screen lab-screen">
      <div className="lab-head">
        <h1>练习实验室</h1>
        <p className="muted small">
          每个模块都能独立跑一轮。后续地图系统会通过 <code>src/modules.js</code>{' '}
          的统一接口调用它们。
        </p>
      </div>

      {categories.map((cat) => (
        <section className="lab-cat" key={cat.name}>
          <h2 className="lab-cat-title">{cat.name}</h2>
          <div className="lab-grid">
            {cat.modules.map((m) => (
              <button className="lab-card" key={m.id} onClick={() => onPick(m.id)}>
                <span className="lab-name">{m.name}</span>
                <span className="lab-desc">{m.description}</span>
                <span className="lab-go">开始 / 继续 →</span>
              </button>
            ))}
          </div>
        </section>
      ))}

      <div className="actions">
        <button className="btn" onClick={onHome}>
          返回首页
        </button>
      </div>
    </div>
  )
}
