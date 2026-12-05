// ============================================================================
// main.jsx · 应用入口
// ----------------------------------------------------------------------------
// Vite 从这里启动：把 <App /> 挂到 index.html 里的 #root 节点上。
// StrictMode 只在开发环境生效，用于提前发现副作用问题（如组件重复挂载），
// 不影响生产构建。
// ============================================================================
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css' // 全局样式

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
