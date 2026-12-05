// ============================================================================
// 【入口模块】main.jsx
// ============================================================================
// 模块角色：入口（Entry）
// 职责：把根组件 <App /> 挂到 index.html 里的 #root 节点上，并引入全局样式。
// 依赖模块：App.jsx（根组件）、styles.css（全局样式）。
// 被谁调用：index.html 通过 <script src="/src/main.jsx"> 加载。
// 说明：StrictMode 只在开发环境生效，用于提前发现副作用问题（如组件重复挂载），
//       不影响生产构建。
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
