// ============================================================================
// vite.config.js · Vite 配置
// ----------------------------------------------------------------------------
// @vitejs/plugin-react 让 Vite 能编译 JSX，并支持 React 的快速刷新（热更新）。
// 目前没有别名、代理等额外配置；需要时在这里追加上去。
// ============================================================================
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
