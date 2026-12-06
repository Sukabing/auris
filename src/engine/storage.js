// ============================================================================
// 【存档模块】storage.js —— 本地持久化
// ============================================================================
// 模块角色：存档（Persistence）
// 职责：读写 localStorage，按"科目"分 key 保存历史与进行中的一轮；
//       并记住玩家上次选择的科目。
// 链路位置：贯穿始终——启动时读取；每次进度变化时写入（由 App.jsx 触发）。
// 依赖：浏览器 localStorage。
// 被谁调用：App.jsx（启动读、状态变化写、切科目时记一下）。
// 主要导出：loadState(key) / saveState(key, state)  按科目存/取
//           loadLastSubject() / saveLastSubject(id) 上次科目
//
// 现在进度只存在玩家自己的浏览器里（MVP）。结构刻意保持"可 JSON 序列化"，
// 以后接 Supabase 时，把 loadState/saveState 换成网络请求即可，其余代码不用改。
//
// 本文件分四段：
//   §1 存档结构说明
//   §2 读取 loadState()
//   §3 写入 saveState()
//   §4 上次科目
//
// 存档结构（每个科目一份，key 形如 auris.interval.v1 / auris.rhythm.v1）：
//   {
//     history: Session[],   // 已完成的每一轮练习
//     current: Session|null // 正在进行、还没结束的一轮（用于续玩）
//   }
//   Session = { id, subjectId, startedAt, currentIndex, questions: QuestionCard[] }
//   QuestionCard = { question, firstAnswer, firstScore, retryAnswer, retryScore }
// ============================================================================

// ── §1 存档结构说明 ────────────────────────────────────────────────────────
// （见文件头。key 由各科目在 subjects.js 里定义，带上 .v1 版本号。）

// 一个"空存档"的默认值，loadState 出错或首次访问时返回它。
function emptyState() {
  return { history: [], current: null }
}

// ── §2 读取 ────────────────────────────────────────────────────────────────

/**
 * 【存档·读】读取某个科目的存档。
 * 任何异常（无记录 / JSON 损坏 / 隐私模式禁用存储）都退回空存档，绝不抛错。
 *
 * @param {string} key 该科目的存档 key（见 subjects.js 的 storageKey）
 * @returns {{history: Array, current: object|null}}
 */
export function loadState(key) {
  try {
    const raw = localStorage.getItem(key)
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
 * 【存档·写】写入某个科目的存档。
 * 存储失败（隐私模式、配额满）时静默忽略——宁可这轮不记，也不打断玩家练习。
 *
 * @param {string} key 该科目的存档 key
 * @param {{history: Array, current: object|null}} state
 */
export function saveState(key, state) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    // 静默失败：不弹错、不中断游戏。
  }
}

// ── §4 上次科目 ────────────────────────────────────────────────────────────

// 单独存"上次玩的科目 id"，下次打开直接回到那一科。
const LAST_SUBJECT_KEY = 'auris.lastSubject'

/**
 * 【存档·读】读取上次选择的科目 id（没有则返回 null）。
 * @returns {string|null}
 */
export function loadLastSubject() {
  try {
    return localStorage.getItem(LAST_SUBJECT_KEY)
  } catch {
    return null
  }
}

/**
 * 【存档·写】记住这次选择的科目 id。
 * @param {string} id
 */
export function saveLastSubject(id) {
  try {
    localStorage.setItem(LAST_SUBJECT_KEY, id)
  } catch {
    // 静默失败
  }
}
