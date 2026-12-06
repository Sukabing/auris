# 听界 Auris

> 一个纯网页版的**视唱练耳肉鸽训练场**：模块化科目 + 匹配度评分 + 藏品/buff + 分叉地图，让练耳像打肉鸽一样上瘾。

**A browser-based roguelike trainer for ear training & sight-singing** — modular subjects, closeness-scoring feedback, collectibles & buffs, and a branching map. Turn ear training into a game you want to replay.

## 状态 Status

🚧 早期开发（Early development）—— 已可玩两个练习切片：**音程听辨**、**节奏听写**（各 10 题一轮、含评分与错因、本地存档）。地图/藏品/赛季尚未开始。

## 目标用户 Audience

音乐专业 / 音乐教育专业大学生、艺考生（先专精，再扩散到中小学与业余爱好者）。

## 为什么是肉鸽 Why a roguelike

- **关卡 = 组件式题目**，模块化、可扩展
- **匹配度评分**（而非对/错）→ 刷分 = 反复练习 = 学到东西
- **藏品 + 随机 buff** 让每次闯关不同
- **生命不归零**：答错过多会"锁节点"，去训练场练会即可解锁，不劝退

## 技术栈 Tech Stack

| 层 | 选型 |
|---|---|
| 前端 | Vite + React + JavaScript |
| 音频 | Tone.js（浏览器内合成，不买素材） |
| 谱面 | ABCjs / VexFlow（后期 MusicXML 用 OSMD） |
| 音高检测 | pitchfinder / ml5.js(CREPE)（视唱阶段） |
| 存储 | localStorage（MVP）→ Supabase |
| 部署 | Vercel / Netlify / Cloudflare Pages（免费静态托管） |

## 运行 Run

需要 Node.js 18+。首次先装依赖，再启动开发服务器：

```bash
npm install
npm run dev
```

浏览器打开终端提示的地址（默认 http://localhost:5173/ ）。

| 命令 | 作用 |
|---|---|
| `npm run dev` | 本地开发（热更新） |
| `npm run build` | 生产构建，产物在 `dist/` |
| `npm run preview` | 预览生产构建 |

## 目录结构 Project Layout

```
src/
  subjects.js      【科目注册表】音程 / 节奏 分别用哪些模块
  engine/          纯逻辑，与 React 无关，可单测、可复用
    intervals.js      【出题·音程】随机出题 + 标准答案
    scoring.js        【核对·音程】度数/性质判分 + 汇总
    rhythm.js         【出题·节奏】一小节节奏 + 事件序列 + 节奏块
    rhythmScoring.js  【核对·节奏】起音/时值/休止判分 + 逐格错位
    audio.js          【播放模块】音程发声 + 节奏发声（含预备拍）
    storage.js        【存档模块】按科目 key 存/取 localStorage
  components/      只负责显示与交互
    QuestionView.jsx        【界面·音程作答】作答 + 错因
    RhythmQuestionView.jsx  【界面·节奏作答】节奏块拼装 + 错位 + 对比
    StartScreen.jsx         【界面·开始页】科目切换 + 开始/继续
    SummaryView.jsx         【界面·音程总结】
    RhythmSummaryView.jsx   【界面·节奏总结】
  App.jsx          【流程控制】科目无关地串起「开始 → 10 题 → 总结」
```

> 模块职责、调用关系与一次答题的完整数据流，见 [代码模块说明](docs/代码模块说明.md)。

## 文档 Docs

- 完整策划案：[docs/策划案.md](docs/策划案.md)
- 视唱练耳内容分类：[docs/视唱练耳内容分类.md](docs/视唱练耳内容分类.md)
- 代码模块说明（出题/核对/播放/存档）：[docs/代码模块说明.md](docs/代码模块说明.md)
- 下一步 TODO：[TODO.md](TODO.md)

## 贡献 Contributing

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证 License

[MIT](LICENSE)
