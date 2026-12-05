// 本地存档（localStorage）。结构保持可序列化，方便以后迁 Supabase。
const KEY = 'auris.interval.v1'

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { history: [], current: null }
    const parsed = JSON.parse(raw)
    return {
      history: Array.isArray(parsed.history) ? parsed.history : [],
      current: parsed.current ?? null,
    }
  } catch {
    return { history: [], current: null }
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // 存储失败（隐私模式/配额）时静默，不打断练习
  }
}
