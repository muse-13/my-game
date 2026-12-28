# 霓虹贪吃蛇 · Neon Snake

一个用**原生 HTML5 Canvas** 编写的休闲小游戏，**零依赖、零构建**，双击 `index.html` 即可在浏览器里直接游玩，也可以直接上传到 GitHub 并用 GitHub Pages 部署。

## ✨ 特性

- 经典贪吃蛇玩法，霓虹风格视觉：发光蛇身、脉冲食物、吃食粒子、撞击震动。
- **四边穿墙（环绕）**：从一边出去会从另一边出来，不会因撞墙而结束。
- 分数 / 最高分 / 等级显示，**最高分自动保存在浏览器本地**。
- 速度随分数递增，越玩越有挑战。
- 键盘（方向键 / WASD）、触屏滑动、屏幕方向键三种操作方式。
- 支持暂停（空格键）、重开（R 键）、一键静音（M 键）。
- 响应式布局，手机、平板、桌面自适应；自动适配高分辨率屏幕（DPR）。
- 单文件、无外部资源、无网络请求，可离线运行。

## 🎮 玩法与操作

| 操作 | 按键 / 方式 |
| --- | --- |
| 移动 | `↑ ↓ ← →` 或 `W A S D` |
| 暂停 / 继续 | `空格`（空格在标题界面也可开始） |
| 重新开始 | `R` |
| 开关声音 | `M` |
| 手机 | 在棋盘上滑动，或使用屏幕下方的方向键 |

规则：吃到红色光点得分并变长；**四周是穿墙的**——从一边出去会从另一边出来（左右、上下环绕），只有咬到自己才会结束；每得 5 分升一级、速度加快。

## 🚀 本地运行

方式一（最简单）：下载后**双击 `index.html`**，用任意现代浏览器（Chrome / Edge / Firefox / Safari）打开即可。

方式二（本地静态服务器，可选）：

```bash
# 在项目目录下任选其一
python -m http.server 8080
# 或
npx serve .
```

然后浏览器访问 `http://localhost:8080`。

## 📦 上传到 GitHub & 在线游玩（GitHub Pages）

```bash
# 在项目目录下
git init
git add .
git commit -m "feat: neon snake game"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

然后在 GitHub 仓库页面：**Settings → Pages → Build and deployment → Source 选择 “Deploy from a branch” → Branch 选择 `main` / 根目录（/）→ Save**。
稍等片刻，访问 `https://<你的用户名>.github.io/<仓库名>/` 即可在线游玩。

## 📁 文件结构

```
.
├── index.html   # 游戏本体（HTML + CSS + JS，全部内联，单文件）
├── README.md    # 本说明
├── LICENSE      # MIT 许可证
└── .gitignore   # 忽略系统 / 编辑器杂项
```

## 🛠 技术说明

- 使用 `<canvas>` 2D 上下文绘制，`requestAnimationFrame` 驱动主循环，固定步进（accumulator）控制蛇的移动节奏，保证不同刷新率下速度一致。
- 得分采用 `localStorage` 持久化；在 `file://` 或隐私模式等无法写入时通过 `try/catch` 兜底，不会报错。
- 音效使用 Web Audio API 实时合成，无需任何音频文件。

## 📄 许可证

本项目基于 [MIT License](./LICENSE) 开源，欢迎自由使用与修改。