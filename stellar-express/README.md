# 星际快递 · STELLAR EXPRESS

一款霓虹像素风的俯视角网页小游戏：驾驶小飞船在太空中**收集能量包 → 送回中央空间站得分**，同时**躲避移动的陨石**。

- 纯原生 **HTML + CSS + JavaScript**，无框架、无构建工具、无后端、无外部资源
- 全部使用**相对路径**，可直接部署到 **GitHub Pages**（或任何静态托管）
- 适配电脑（键盘 + 鼠标点击）与手机（触屏虚拟摇杆）
- 最高分保存在浏览器本地（`localStorage`）

---

## 玩法规则

| 元素 | 说明 |
| --- | --- |
| 🟩 能量包 | 散落在战场四周的绿色像素钻石，碰到即拾取，单次最多携带 3 个 |
| 🔵 空间站 | 屏幕中央的蓝色六边形，携带能量包时靠近即可**交付得分**（每包 100 分） |
| 🔴 陨石 | 从屏幕边缘飞入并循环移动，碰到损失 1 条命 |
| ❤️ 生命 | 共 3 条；每次碰撞损失 1 条，归零即游戏结束 |
| 📈 难度 | 每获得 250 分提升 1 级危险度：**陨石数量变多、移动速度变快** |
| 🏆 最高分 | 自动保存到本地存储，刷新/下次打开仍然保留 |

界面包含：开始界面、暂停界面（继续 / 重新开始）、游戏结束界面（本局得分 / 最高分 / 新纪录提示 / 再来一局）。

---

## 操作方式

### 电脑
| 按键 | 功能 |
| --- | --- |
| `↑` `↓` `←` `→` 或 `W` `A` `S` `D` | 移动飞船 |
| `P` 或 `Esc` | 暂停 / 继续 |
| `M` 或右上角 🔊 按钮 | 音效开关 |
| 右上角 `Ⅱ` 按钮 | 暂停（也可点暂停面板的「继续」） |
| `Enter` / `空格` | 在开始界面 / 结算界面快速开始 |

### 手机 / 平板
- **在屏幕上按住并拖动**：以触点为圆心出现虚拟摇杆，朝任意方向移动
- 右上角 `Ⅱ`：暂停
- 右上角 `🔊`：音效开关

> 飞船前方的绿色小箭头会指向当前目标：没带货时指向最近的能量包，带货后指向空间站。
> 飞船上方 3 个小方块显示当前携带数量。

---

## 目录结构

```
stellar-express/
├── index.html        # 页面结构与界面（开始 / 暂停 / 结算）
├── css/
│   └── style.css     # 霓虹像素风样式（纯 CSS，无外部字体/图片）
├── js/
│   └── game.js       # 全部游戏逻辑（Canvas 绘制 + 输入 + 音效合成）
└── README.md
```

整个项目没有任何外部请求，断网也能运行。

---

## 本地运行

### 方法一：直接双击（最简单）
双击 `index.html`，用浏览器打开即可游玩。
> 少数浏览器在 `file://` 协议下对 `localStorage` 的持久化较严格；
> 如果发现最高分没有保存，请用下面任意一种本地服务器方式打开。

### 方法二：Python 本地服务器
在项目根目录（`index.html` 所在目录）打开终端：

```bash
# Python 3
python -m http.server 8080
```

然后浏览器访问：<http://localhost:8080/>

### 方法三：Node 工具
```bash
npx serve .
# 或安装 http-server 后：http-server -p 8080
```

### 方法四：VS Code
安装 Live Server 插件 → 右键 `index.html` → **Open with Live Server**。

---

## 上传到 GitHub

先创建一个空的 GitHub 仓库（不要勾选 Initialize with README，避免冲突）。

### 方法 A：命令行（推荐）

```bash
cd stellar-express

git init
git add .
git commit -m "feat: 星际快递 initial release"

git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

### 方法 B：网页上传（不用命令行）

1. 登录 GitHub，点击右上角 **+** → **New repository**
2. 填写仓库名（如 `stellar-express`）→ 选 **Public** → 点 **Create repository**
3. 在新仓库页面点击 **uploading an existing file**（或 *Add file → Upload files*）
4. 把 `index.html`、`css/`、`js/`、`README.md` 拖进去
   - ⚠️ 注意目录层级：**`index.html` 必须在仓库根目录**（打开仓库第一层就能看到它），不要多套一层 `stellar-express/` 文件夹
5. 写提交说明 → 点 **Commit changes**

---

## 开启 GitHub Pages

1. 打开该仓库页面 → 顶部 **Settings**（设置）
2. 左侧菜单 → **Pages**
3. 在 **Build and deployment** 区域：
   - **Source** 选择 **Deploy from a branch**
   - **Branch** 选择 **main**（旧仓库可能叫 master），目录选 **/ (root)**
   - 点击 **Save**
4. 等待 1～3 分钟（页面顶部会出现 "Your site is live at ..." 提示）
5. 访问地址：

```
https://<你的用户名>.github.io/<仓库名>/
```

例如仓库叫 `stellar-express`，地址就是 `https://你的用户名.github.io/stellar-express/`。

> 更新代码后只需 `git push`，Pages 会在 1～2 分钟内自动重新发布；偶尔需要强制刷新（Ctrl+F5）。

### 常见问题

| 现象 | 排查 |
| --- | --- |
| 打开 404 | 确认 **Pages 的 Branch 选的是 main 且目录为 /(root)**；确认 `index.html` 在仓库根目录 |
| 页面能打开但样式/脚本 404 | 确认 `css/style.css`、`js/game.js` 的目录层级与 `index.html` 中的相对路径一致（区分大小写） |
| 改了没生效 | 等 1～2 分钟；按 Ctrl+F5 强制刷新；仓库 Settings → Pages 里看最近一次 build 状态 |
| 最高分有时不保存 | 检查是否处于浏览器无痕模式；无痕模式或禁用存储时 `localStorage` 不可用，游戏仍可玩但最高分不保留 |

---

## 自定义（可选）

想调整手感，改 `js/game.js` 顶部的常量即可：

```js
const MAX_LIVES = 3;      // 生命数
const MAX_CARGO = 3;      // 单次最多携带能量包数
const PACK_SCORE = 100;   // 每包得分
const LEVEL_STEP = 250;   // 每多少分提升一级危险度
const SHIP_SPEED = 300;   // 飞船最大速度（像素/秒）
const PACK_IN_FIELD = 2;  // 场上同时存在的能量包数量
```

难度曲线在 `speedMul()`（陨石速度倍率）与 `targetAsteroids()`（陨石数量上限）两个函数里。

配色集中在 `css/style.css`（界面）与 `js/game.js` 中的颜色常量（`#58e8ff` 飞船 / `#7dff5c` 能量包 / `#ff6b6b` 陨石 / `#36c9ff` 空间站）。

---

## 浏览器支持

- 桌面：Chrome / Edge / Firefox / Safari 最新两个大版本
- 移动：iOS Safari / Android Chrome / 微信内置浏览器（`file://` 或 HTTPS 均可）
- 依赖能力：Canvas 2D、`requestAnimationFrame`、`touch` 事件、`localStorage`、Web Audio（音效，缺失时静默降级）

## 许可

MIT License，可自由修改与再发布。
