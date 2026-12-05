// ============================================================================
// 【存档模块】storage.js —— 本地持久化
// ============================================================================
// 模块角色：存档（Persistence）
// 职责：读写 localStorage，保存"已完成的轮次历史"和"进行中的那一轮"。
// 链路位置：贯穿始终——启动时读取；每次进度变化时写入（由 App.jsx 触发）。
// 依赖：浏览器 localStorage。
// 被谁调用：App.jsx（启动时 loadState，状态变化时 saveState）。
// 主要导出：loadState() 读取
//           saveState() 写入
//
// 现在进度只存在玩家自己的浏览器里（MVP）。结构刻意保持"可 JSON 序列化"，
// 以后接 Supabase 时，把 loadState/saveState 换成网络请求即可，其余代码不用改。
//
// 本文件分三段：
//   §1 存档结构与 key
//   §2 读取 loadState()
//   §3 写入 saveState()
//
// 存档结构：
//   {
//     history: Session[],   // 已完成的每一轮练习
//     current: Session|null // 正在进行、还没结束的一轮（用于刷新后续玩）
//   }
//   Session = { id, startedAt, currentIndex, questions: QuestionCard[] }
//   QuestionCard = { question, firstAnswer, firstScore, retryAnswer, retryScore }
// ============================================================================

// ── §1 存档结构与 key ──────────────────────────────────────────────────────

// key 里带版本号 .v1：以后存档结构大改时，换个 key 就能"冷启动"，
// 不会读到旧格式导致报错（旧的先留着，需要时再做迁移）。
const KEY = 'auris.interval.v1'

// 一个"空存档"的默认值，loadState 出错或首次访问时返回它。
function emptyState() {
  return { history: [], current: null }
}

// ── §2 读取 ────────────────────────────────────────────────────────────────

/**
 * 【存档·读】读取存档。
 * 任何异常（无记录 / JSON 损坏 / 隐私模式禁用存储）都退回空存档，绝不抛错。
 *
 * @returns {{history: Array, current: object|null}}
 */
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw)
    // 防御式校验：字段类型不对就当作空，避免脏数据把界面搞崩。
    return {
      history: Array.isArray(parsed.history) ? parsed.history : [],
      current: parsed.current ?? null,
    }
  } catch {
    return emptyState()
  }
}

// ── §3 写入 ────────────────────────────────────────────────────────────────

/**
 * 【存档·写】写入存档。
 * 存储失败（隐私模式、配额满）时静默忽略——宁可这轮不记，也不打断玩家练习。
 *
 * @param {{history: Array, current: object|null}} state
 */
export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // 静默失败：不弹错、不中断游戏。
  }
}
