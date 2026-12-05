// ============================================================================
// 【构建配置】vite.config.js
// ============================================================================
// 模块角色：构建配置（Build Config），不属于运行时业务模块。
// 职责：启用 @vitejs/plugin-react，让 Vite 能编译 JSX 并支持 React 快速刷新。
// 说明：目前没有别名、代理等额外配置；需要时在这里追加。
// ============================================================================
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})
