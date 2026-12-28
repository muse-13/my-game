# 霓虹俄罗斯方块 · Neon Tetris

一个用**原生 HTML5 Canvas** 编写的俄罗斯方块小游戏，**零依赖、零构建**，双击 `index.html` 即可直接游玩，也可直接上传 GitHub 并用 GitHub Pages 部署。

## ✨ 特性

- 经典俄罗斯方块玩法：7 种方块（7-bag 公平随机），旋转、移动、软降、瞬降。
- **落点预览（Ghost）**：半透明显示方块落地位置，方便规划。
- **下一个方块预览**、分数 / 等级 / 消行 / 最高分实时显示。
- 消行计分（1/2/3/4 行分别 100/300/500/800 × 等级），每消 10 行升一级、下落加速。
- 最高分自动保存在浏览器本地。
- 键盘（← → 移动 / ↑ 旋转 / ↓ 软降 / 空格瞬降）与手机触控按钮（可长按连发）。
- 暂停（P）、重开（R）、一键静音（M）；自动适配高分辨率屏幕。

## 🎮 操作

| 操作 | 键盘 | 手机 |
| --- | --- | --- |
| 左移 / 右移 | ← → 或 A D | ◀ ▶ |
| 旋转 | ↑ 或 W | ⟳ |
| 软降 | ↓ 或 S | ▼ |
| 瞬降（直接落地） | 空格 | — |
| 暂停 / 重开 | P / R | 侧栏按钮 |

规则：方块落定后若某一行被填满则消除该行并计分；方块堆到顶部、新方块无法生成即游戏结束。

## 🚀 本地运行

方式一（最简单）：**双击 `index.html`**，用现代浏览器打开即可。

方式二（可选，本地静态服务器）：

```bash
python -m http.server 8080
# 或
npx serve .
```

浏览器访问 `http://localhost:8080`。

## 📦 上传到 GitHub & 在线游玩

```bash
git init
git add .
git commit -m "feat: neon tetris game"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

然后在仓库 **Settings → Pages → Source：Deploy from a branch → 选择 `main` 与根目录 `/` → Save**。稍后访问 `https://<你的用户名>.github.io/<仓库名>/` 即可在线游玩。

## 📁 文件结构

```
.
├── index.html   # 游戏本体（HTML + CSS + JS 全内联，单文件）
├── README.md    # 本说明
├── LICENSE      # MIT 许可证
└── .gitignore
```

## 🛠 技术说明

- `<canvas>` 2D 渲染，`requestAnimationFrame` 主循环 + 累加器控制下落节奏，不同刷新率下手感一致。
- 方块旋转采用矩阵顺时针旋转，并对旋转做简单的"踢墙"位移尝试（左右轻推），避免贴墙时无法旋转。
- 最高分使用 `localStorage` 持久化，`file://` 等环境写入失败时通过 `try/catch` 兜底。
- 音效使用 Web Audio API 实时合成，无需任何音频素材。

## 📄 许可证

本项目基于 [MIT License](./LICENSE) 开源。