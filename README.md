# 听界 Auris

> 一个纯网页版的**视唱练耳肉鸽训练场**：模块化科目 + 匹配度评分 + 藏品/buff + 分叉地图，让练耳像打肉鸽一样上瘾。

**A browser-based roguelike trainer for ear training & sight-singing** — modular subjects, closeness-scoring feedback, collectibles & buffs, and a branching map. Turn ear training into a game you want to replay.

## 状态 Status

🚧 早期开发（Early development）—— 已可玩 **13 个练耳模块**：单音、音程（度数/性质/协和性/综合）、三和弦（性质/转位）、七和弦、音阶调式、拍号、节奏（听写/附点/切分）。每个模块都能在「练习实验室」独立跑一轮，统一走 `src/modules.js` 的接口；全部纯逻辑自检通过。地图/藏品/赛季尚未开始。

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
| `npm run test` | 跑全部练耳模块的纯逻辑自检（不开浏览器） |
| `npm run test:wire` | 真实加载模块注册表，验证全部模块的接线与满分逻辑 |
| `npm run test:all` | 上面两项一起跑 |

浏览器打开后，点开始页的「浏览全部练习模块（实验室）」即可单独练任意模块；
也可以直接用 `#lab` 打开实验室、用 `#m=<模块 id>` 打开某个模块。

## 目录结构 Project Layout

```
src/
  modules.js       【模块注册表 / 统一 API】实验台、页面、以后的地图都只认这一层
  engine/          纯逻辑，与 React / Tone 无关，可单测、可复用
    theory.js        【工具·乐理】MIDI/音名、随机、按半音模板构造
    choice.js        【核对·选择题】多组选项判分 + 通用自检
    summary.js       【核对·汇总】选择型一轮统计
    intervals.js     【出题·音程】随机出题 + 标准答案
    scoring.js       【核对·音程】度数/性质判分 + 汇总
    rhythm.js        【出题·节奏】一小节节奏 + 节奏型库 + 节奏块换算
    rhythmScoring.js 【核对·节奏】起音/时值/休止判分 + 逐格错位
    audio.js         【播放模块】音程 / 节奏 / 音序 / 和弦 / 音阶 / 拍号
    storage.js       【存档模块】按模块 key 存/取 localStorage
    modules/         【出题模块】每个单模块一个文件，自带 selfTest()
      singleNote.js · intervalDegree.js · intervalQuality.js
      intervalConsonance.js · triadQuality.js · triadInversion.js
      seventhQuality.js · scaleType.js · meter.js · rhythmStyle.js
  components/      只负责显示与交互
    QuestionView.jsx         【界面·音程作答】
    RhythmQuestionView.jsx   【界面·节奏作答】
    ChoiceQuestionView.jsx   【界面·通用选择题】
    SummaryView.jsx          【界面·音程总结】
    RhythmSummaryView.jsx    【界面·节奏总结】
    GenericSummaryView.jsx   【界面·通用总结】
    StartScreen.jsx          【界面·开始页】
    LabScreen.jsx            【界面·练习实验室】全部模块入口
  App.jsx          【流程控制】串起「开始 → 10 题 → 总结」，含实验室与 hash 路由
scripts/
  selftest.mjs     【自检脚本】npm run test
```

> 模块职责、统一 API、一次答题的完整数据流，见 [代码模块说明](docs/代码模块说明.md)。
> 全部模块清单与第二批计划，见 [练耳模块路线](docs/练耳模块路线.md)。

## 文档 Docs

- 完整策划案：[docs/策划案.md](docs/策划案.md)
- 视唱练耳内容分类：[docs/视唱练耳内容分类.md](docs/视唱练耳内容分类.md)
- 练耳模块路线（已完成 / 第二批）：[docs/练耳模块路线.md](docs/练耳模块路线.md)
- 代码模块说明（出题/核对/播放/存档/统一 API）：[docs/代码模块说明.md](docs/代码模块说明.md)
- 下一步 TODO：[TODO.md](TODO.md)

## 贡献 Contributing

见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证 License

[MIT](LICENSE)
