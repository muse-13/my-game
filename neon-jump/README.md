# 霓虹跳跃 · Neon Jump

一个用**原生 HTML5 Canvas** 编写的向上跳跃小游戏（Doodle Jump 风格），**零依赖、零构建**，双击 `index.html` 即可直接游玩，也可直接上传 GitHub 并用 GitHub Pages 部署。

## ✨ 特性

- 角色**自动向上弹跳**，你只需左右移动，踩着平台一路往上爬。
- 平台随机生成、间距与跳跃高度经过调校，保证可达、节奏舒适。
- 平台种类：普通平台、**移动平台**（左右滑动）、**易碎平台**（踩一次消失）、**弹簧平台**（跳得更高）。
- 左右穿过屏幕边缘会从另一侧出现，走位更自由。
- 以**爬升高度**计分，最高分自动保存在浏览器本地。
- 键盘（← → / A D）与手机（左右拖动 / 按住两侧）操作；暂停 P、重开 R、静音 M。
- 掉落出屏幕即结束；星空视差背景 + 霓虹发光视觉 + Web Audio 音效。

## 🎮 操作

| 操作 | 键盘 | 手机 |
| --- | --- | --- |
| 左右移动 | ← → 或 A D | 在画面上左右拖动 / 按住左右两侧 |
| 暂停 | P | 顶部按钮 |
| 重开 | R | — |

规则：不断向上跳跃、踩平台爬高；踩到弹簧会跳得更高；掉出屏幕底部游戏结束。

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
git commit -m "feat: neon jump game"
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

- `<canvas>` 2D 渲染，`requestAnimationFrame` 主循环，基于 dt（时间步）的物理，保证不同刷新率下手感一致。
- 落地判定采用"上一帧脚底与当前帧脚底是否跨过平台顶面 + 水平重叠"，简单稳定，不会抖动或穿透。
- 相机只向上跟随，角色爬升时保持在屏幕上方，滚出屏幕底部的平台自动回收。
- 最高分使用 `localStorage` 持久化，`file://` 等写入失败场景用 `try/catch` 兜底。

## 📄 许可证

本项目基于 [MIT License](./LICENSE) 开源。