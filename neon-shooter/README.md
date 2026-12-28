# 霓虹太空射击 · Neon Space Shooter

一个用**原生 HTML5 Canvas** 编写的竖版太空射击小游戏，**零依赖、零构建**，双击 `index.html` 即可直接游玩，也可直接上传 GitHub 并用 GitHub Pages 部署。

## ✨ 特性

- 飞船**自动开火**，你只需专注左右走位、躲避敌人与弹幕。
- 多种敌人：普通小兵与更耐打、更值钱的「精英」敌机；敌人会随机发射子弹。
- 击毁敌机得分并产生爆炸粒子；难度随时间递增（生成更快、飞得更快）。
- 3 点生命，被撞或中弹掉血，受伤后有短暂无敌闪烁。
- 分数 / 最高分实时显示，最高分自动保存在浏览器本地。
- 键盘（← → / A D 移动）与手机拖动控制；暂停（P）、重开（R）、静音（M）。
- 星空滚动背景、霓虹发光视觉、Web Audio 合成音效，随窗口自适应。

## 🎮 操作

| 操作 | 键盘 | 手机 |
| --- | --- | --- |
| 左右移动 | ← → 或 A D | 在画面上拖动飞船 |
| 开火 | 自动 | 自动 |
| 暂停 | P | 顶部按钮 |
| 重开 | R | — |

规则：击毁敌机 +分，被敌机撞击或被子弹击中 −1 生命；生命耗尽游戏结束。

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
git commit -m "feat: neon space shooter game"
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

- `<canvas>` 2D 渲染，`requestAnimationFrame` 主循环，基于时间的位移（乘以 dt）保证不同刷新率下速度一致。
- 碰撞检测使用圆形距离判定，简单高效。
- 最高分使用 `localStorage` 持久化，`file://` 等写入失败场景用 `try/catch` 兜底。
- 音效由 Web Audio API 实时合成，无任何外部音频素材。

## 📄 许可证

本项目基于 [MIT License](./LICENSE) 开源。