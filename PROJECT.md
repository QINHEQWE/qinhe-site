# QINHE 个人网站 · 项目交接文档

> 最后更新：2026-12-13
> 项目根目录：`D:/AI/Work Buddy/个人网站`
> 用途：换到另一个开发环境（如 minimax code）时，不依赖历史对话即可接手。

---

## 1. 项目是什么

一个纯手写的个人网站，主题是「游戏 / AI / 音乐」，站点名 QINHE。

**技术约束（不要破坏）**

- 原生 HTML + CSS + JavaScript，**无框架、无构建、无外部依赖**
- 字体全部用系统字体栈，**不请求任何外部资源**（国内访问零延迟）
- 双击 `index.html` 就能跑（`file://` 协议必须可用）
- 音频全部自托管在 `audio/`，不嵌第三方播放器
- 视觉语言：深色底、单一主色（青）+ 三个领域身份色、卡片四角刻度、等宽字体标注、编辑感排版
  （第四轮去掉了卡片上的 `backdrop-filter` 和所有青→紫渐变，见 4.5）

**整站一共 5 个区块**：档案 Profile / 领域 Domains / 作品 Works / 终端 Terminal / 连接 Connect。
领域区块里有三个互动舞台（贪吃蛇、AI 网络可视化、目前最喜欢的歌），下方挂着音乐播放器。
导航栏还有两个入口：地球图标（网页搜索，快捷键 `/`）和 `⌘K`（命令面板）。

**整站是「一屏一页」的分页结构**（第十轮改的）：首页 Hero 是第 1 页，上面 5 个区块各占一页，
每页内部自己滚动，滚到页边继续滚 / `PageUp`·`PageDown` / 手机上下滑 / 导航 / 右侧刻度条都能翻页，
地址栏用 hash 同步（`#home #profile #hobbies #works #terminal #connect`），可以直接把某一页的链接发出去。
细节见 3.6。

---

## 2. 文件结构

| 文件 | 行数 | 职责 |
|---|---:|---|
| `index.html` | 472 | 页面结构、无脚本兜底、背景层、导航、Hero 搜索条、分页容器 `#pager` 与 6 个 `.page`、作品骨架、命令面板 / 搜索面板 / 灯箱 DOM；**五个内容容器里各有一份静态副本**（见 3.7） |
| `css/style.css` | 2136 | 全部样式，按编号段落组织（变量→基础→背景→…→分页容器 6.5→作品 6.6→响应式→降级→**16 联系入口 / 页底下一章 / 大屏放大**） |
| `js/config.js` | 267 | **所有内容**：身份、bio、标签、爱好（含单曲卡、图集）、作品 `works`、曲目、`contact`、社媒、页脚 |
| `js/pager.js` | 381 | 分页器：一屏一页、键盘/触屏/链接/前进后退、进度条（翻页带过渡）、刻度条、窄屏翻页胶囊；滚轮只管页内滚动 |
| `js/main.js` | 3099 | 全部逻辑，按编号段落组织（工具→主题→开机→渲染→联系入口→播放器→终端→命令面板（含站内搜索）→图片灯箱→页脚读数） |
| `assets/fonts/` | — | `space-grotesk-latin.woff2`（22KB，拉丁显示字体）+ `noto-serif-sc-subset.woff2`（13.5KB，中文标题子集，见 3.7） |
| `images/skyrim/thumb/` | — | 2 张 800px 缩略图（`scenery-02/04`），给作品封面卡用；灯箱仍读 `images/skyrim/` 里的 2000px 原图 |
| `audio/` | — | 6 首曲目（**约 24 MB，128kbps**）+ `covers/` 6 张封面 |
| `images/skyrim/` | — | 灯箱用的天际截图 8 张（`scenery-01..04` / `character-01..04`，2000×828），**同名 `.avif` 是首选格式、`.jpg` 是回落**；文件名要和 `config.hobbies[].galleries[].images` 里一致 |
| `404.html` | — | 不存在的路径由它接管（Netlify 根目录 404 约定）；不引用 main.js / pager.js，样式在 `style.css` 第 17 段 |
| `feed.xml` | — | 更新日志 RSS，由 `node .qh-tools/build-feed.mjs` 从 `config.changelog` 生成 |

**改内容只改 `js/config.js`**，HTML / CSS / JS 都不用动。结构：

```js
window.SITE_CONFIG = {
  name, roles[], intro, city,
  profile: { code, status, bio[], tags[] },
  hobbies: [{ id, no, title, en, desc, tags[], stat, links[], track?, galleries? }],
  works: [{ no, title, en, desc, tags[], meta, link: { label, url } }],
  musicCollection: { title, badge, localTracks: [{ title, en, artist, album, src, duration, cover, hue, glyph }] },
  socials: [{ id, name, handle, url, desc }],
  terminal: { host, extra[] },
  footer
};
```

`duration` 可以不填，播放器会在后台读元数据补上。但**填上更好**——不填的话 `hydrateDurations()` 会为每个缺项创建一个 probe `<audio>` 去读元数据，虽然不占用播放通道，但会多几次文件请求。当前 6 首的 `duration` 都是实测值。

---

## 3. 架构约定（改动前必读）

### 3.1 单一主循环

所有画布（背景粒子、音乐频谱、三个爱好舞台）统一由 `js/main.js` 里的 `frames[]` 驱动：

```js
var frames = [];   // 每帧回调
var resizers = []; // 窗口尺寸变化回调
// loop() 里一个 requestAnimationFrame 遍历 frames 全部执行
```

**不要给新画布单独开 rAF 循环**，push 进 `frames[]`。同理，尺寸适配 push 进 `resizers[]`。
背景粒子在 `prefers-reduced-motion` 下只 `draw()` 一次，不进主循环；播放器频谱同理（等面板插入文档后的下一帧画一次，状态切换时再补一帧）。
两个数组声明在**第 0 段工具区**而不是背景段——播放器在渲染阶段就要把自己的频谱注册进来。

### 3.2 跨模块通信用 CustomEvent

| 事件 | 谁发 | 谁收 | 用途 |
|---|---|---|---|
| `qh:theme` | `setTheme()` | favicon、各画布 | 主题变了要重画 |
| `qh:player-state` | 播放器 `setPlayIcon()` | 导航栏播放条、favicon | `{ playing, title, index }` |
| `qh:player-play` | 播放器 `play()` | 单曲卡 | 让卡片里的单曲停下来，避免两路声音叠加 |
| `qh:ambient-play` | 单曲卡 | 播放器 | 反向互斥，播放器暂停 |

**新增需要跨模块同步的东西，沿用这个模式**，不要直接摸另一个模块的 DOM。

### 3.3 主题色是单一真源

CSS 变量 `--c1-rgb` / `--c2-rgb` / `--c3-rgb` 是主题的唯一真源（`html[data-theme]` 切换）。
JS 侧的 `THEME.c1` 等字符串通过 `readTheme()` 从 computed style 读出来，供 canvas 用。
`document.dispatchEvent(new CustomEvent('qh:theme'))` 通知订阅者重画。

主题共 4 个：`cyan`（默认）/ `violet` / `matrix` / `amber`，存在 localStorage `qh_theme`。

### 3.4 播放器对外接口

```js
window.QH_PLAYER = {
  play, pause, toggle, next, prev, mute,
  playIndex(i),              // 直接跳到第 i 首并播放（命令面板 / 终端用）
  setVolume(v),              // v: 0~1（终端 vol 命令用）
  seekTo(p),                 // p: 0~1
  info()                     // { playing, index, total, title, artist, volume, shuffle, current, duration }
};
window.QH_CMD = { open, close };              // 命令面板
window.QH_SEARCH = { open, close, search(q) }; // 网页搜索：search(q) 用当前引擎直接搜
window.QH_LIGHTBOX = { open(id), close() };    // 图片灯箱：id 是爱好卡的 id
```

命令面板和键盘快捷键**都走 `window.QH_PLAYER`**，不靠 DOM 点按钮——这样状态不会分叉。
新增播放控制能力时，先往这个接口加方法，再让命令面板调用。

### 3.5 localStorage 键

| 键 | 内容 |
|---|---|
| `qh_theme` | 主题名 |
| `qh_vol` | 播放器音量 0.00~1.00 |
| `qh_card_vol` | 领域 03 单曲卡自己的音量 0.00~1.00（和播放器分开） |
| `qh_shuffle` | `'1'` / `'0'` |
| `qh_snake_best` | 贪吃蛇最高分 |
| `qh_engine` | 网页搜索上次用的引擎：`baidu` / `bing` / `google` |
| `qh_recent` | 最近 5 次搜索关键词（JSON 数组，只存本机） |

### 3.6 分页器（第十轮）

`js/pager.js` 在 `config.js` 之后、`main.js` 之前加载，是独立的纯脚本（不依赖 main.js 的任何变量），
所以它先接管 DOM 结构，main.js 才在上面补内容。

```js
window.QH_PAGER = {
  go(id, opts),   // id: 'home'|'profile'|'hobbies'|'works'|'terminal'|'connect'
                  // opts.scrollTo: 字符串选择器或节点，翻过去之后再滚到它
  next(), prev(), current(), index(), count()
};
```

- **结构**：`index.html` 里 `main#pager` 固定成一屏（`position:fixed; inset:0`），里面 6 个 `.page`（`position:absolute; overflow-y:auto`），
  `.is-active` 的那个才是可见、可滚动的，其余 `opacity:0; visibility:hidden; pointer-events:none`。
  → 所以 **`window.scrollY` 永远是 0**，任何"读页面滚动位置"的代码都要改成读 `当前 .page 的 scrollTop`。
  `body` 也不再有滚动条，锚点默认跳转被 pager 全部接管。
- **翻页触发**：`PageUp`/`PageDown`、`ArrowUp`/`ArrowDown`（只在页边生效）、触屏上下滑 64px、
  导航/刻度条/任何 `a[href^="#"]`、窄屏右下角胶囊、浏览器前进后退、命令行面板 `next`/`prev`。
  **滚轮只管页内滚动，不再翻页**（用户第十一轮要求）：`overscroll-behavior:contain` 兜住，滚到底就停住。
- **翻页后派发 `qh:page`**，`detail = { id, index, prev }`；视差、进度条这些订阅它。
- **翻过去会重新跑一次该页的 `[data-reveal]` 揭示动画**（`revealPage()`，最多错开 7 级 × 60ms）。
  注意：**JS 后渲染的内容必须在渲染完后自己补 `.in`**，否则会一直停在 `opacity:0`——
  `works()` 模块就是这么处理的（深链直接打开 `#works` 时 pager 的揭示早就跑过了）。
- **浮层优先**：`#cmd` / `#search` / `#lb` 打开、开机层没关、移动菜单展开时，键盘不翻页。
- **输入框优先**：`INPUT` / `TEXTAREA` / 终端输出区 / 滑块里不翻页；只有首屏搜索条（会自动聚焦）例外，它里面按 `PageDown` 照样翻页。
- **进度条**：`#scrollBar` 宽度 = `(页序号 + 页内滚动比例) / (总页数 - 1)`，所以首页 0%、最后一页 100%。
  翻页时临时挂上 `transition:width .52s`（内联，560ms 后摘掉）让线段自己滑过去；页内滚动仍是逐帧直写，跟手不加过渡。
- **刻度条**：`#rail` 由 pager 从 `[data-nav]` 重新生成（main.js 里原来那份已删除），只负责"现在是第几页"。
- 新增一页 = `index.html` 里加一个 `<section class="section page" id="xxx">` + 导航里加一条 `data-nav` + 需要的话在 `js/config.js` 里配内容。
  **不用改 pager.js**：页数、进度条、胶囊、快捷键 `1-5` 都会自动跟上（命令行面板里的区块列表在 main.js 的 `sections` 数组，记得同步）。

### 3.7 静态副本 + 子集字体（第十四轮新增，两条要维护的约定）

**(a) `index.html` 里有一份"给爬虫看的"静态内容副本**

百度对 JS 渲染支持很弱，而站点的正文、作品、社媒全部由 `js/config.js` 渲染进空 div。
所以 `#bio / #tags / #hobbyGrid / #worksGrid / #socials` 五个容器在 HTML 里各存了一份**静态副本**，
包在 `<!--STATIC:xxx-->…<!--/STATIC:xxx-->` 之间。内容真源仍然是 `config.js`，
JS 的 `render()` 现在会先 `innerHTML = ''` 再渲染，所以浏览器里看到的永远是 JS 渲染的那份。

改了 `config.js` 的文案之后要同步静态副本：

```bash
cd ".qh-tools"
node dump-static.mjs     # 用 Playwright 打开站点，把渲染后的 DOM 抓下来
node apply-static.mjs    # 写回 index.html 的五个插槽
```

**(b) 中文标题字体是子集，改了标题文案要重新生成子集**

`assets/fonts/noto-serif-sc-subset.woff2` 是思源宋体（Noto Serif SC，可变字重 200–900）的子集，
只含 5 个章节标题 + `config.roles` 里用到的字，13.5KB。拉丁字符**不在**子集里，会自动回落到 `--font-display`。

子集里含 `roles` 里出现过的拉丁字母（目前只有 "AI" 的 A、I 和空格），
其它没收录的字符会回落到 `--font-display`（不会出豆腐块，但字形气质会变）。

改了章节标题或 `roles` 的文案之后：

```bash
cd ".qh-tools"
node build-assets.mjs    # 重新生成字体子集 + images/skyrim/thumb/ 缩略图
```

**字体的预加载是按协议条件注入的**（`index.html` head 里的小脚本）：
`file://` 下 `rel="preload"` 必然被 CORS 拦掉、控制台报红，但 `@font-face` 本身在 `file://` 下是能正常加载的，
所以只在 http(s) 下注入 preload 链接。这样两种打开方式都：渲染一致 + 控制台干净 + HTTP 下不闪字体。

生成脚本放在仓库内的 `.qh-tools/`（点号目录不会被 Netlify 发布），用法见 `.qh-tools/README.md`；
不会上线。依赖：`subset-font`（字体子集）、`sharp`（缩略图）、`playwright-core`（截图/抓 DOM）。

---

## 4. 已完成功能

### 4.1 基础站点

- 开机加载层（进度条，1.6s 兜底关闭）
- 极光背景 + 网格 + 胶片颗粒 + 鼠标聚光 + 四周压暗
- 自定义光标（点 + 跟随环，hover 时放大）
- 顶部导航、时钟、滚动进度条、移动端汉堡菜单
- Hero：打字机身份短句、CTA 按钮磁吸、右侧六边形轨道装置
- 档案卡（六边形头像、条形码、状态行）
- 三个互动舞台：贪吃蛇、神经网络可视化、目前最喜欢的歌（单曲卡）
- 终端（12 个命令 + Tab 补全 + 历史上下键 + 矩阵雨彩蛋）
- 社交卡、页脚

### 4.2 音乐播放器（第二轮重做）

- 三栏「现在播放」舞台：132px 封面 / 信息控制 / 右侧镜像频谱柱
- 环境光：当前封面放大虚化垫在舞台后，**换歌时颜色跟着变**
- 曲目列表：专辑列、当前曲目左侧渐变指示条 + 标题染色 + 缩略图 hover 放大
- 随机播放、总时长、Media Session（系统媒体键）
- 进度条可拖动可键盘调、音量、静音
- 音量是控制条里的**横滑条**（`.np-vol`：喇叭键 + 80px 轨道），拖动按 clientX 算，↑/↓ 每次 5%，Home/End 到头。它只管播放器，单曲卡有自己的音量（见 4.7）
- 懒加载：`<audio preload="none">`，真正要播时才把 src 交给它（`ensureSrc()`），首屏不碰音频文件
- **file:// 下声音正常，HTTP 下用真实频谱**（见第 5 节）

### 4.3 视觉升级（第二轮）

- 卡片材质：左上受光的渐变描边 + 顶部内高光 + 深投影 + 深色基底
- 镂空大号区块序号（01–05）
- 揭示动画带模糊对焦（`filter: blur(8px)` → 0）
- 爱好卡顶部主题色高光线

### 4.4 动效与实用功能（第三轮）

- Hero 逐字入场：上浮 + `rotateX(-72deg)` 翻正 + 模糊对焦，交错 85ms
- 终端扫描线：1px 横纹 + 6.5s 循环下移亮带
- 滚动视差：轨道装置 0.28x、镂空序号 ±46px、极光 0.05~0.11x
- 动态 favicon：canvas 画的六边形 + Q，随主题变色；播放时三根柱子跳动
- 背景粒子鼠标互动：靠近推开、连线变亮、指针连线
- 导航栏：主题切换按钮、命令面板入口、"正在播放"迷你频谱条
- **命令面板**（`Ctrl/⌘ + K`）：26 条命令 + 6 首曲目，支持拼音首字母搜索、键盘全操作
- **全局快捷键**：`Space` 播放 / `M` 静音 / `N` `B` 切歌 / `S` 随机 / `T` 主题 / `G` 回顶 / `1-4` 跳转 / `?` 帮助

### 4.5 精密仪器感 + 实用度（第四轮）

方向是**减法和精度**，不是加效果。

**收敛光色**

- 极光三团改成主次分明：只有第一团（主色）真正亮，另外两团压到 `.12` / `.06`
- 全站青→紫渐变清零：滚动条、滚动进度条、logo、播放进度、当前曲目指示条、社交卡 hover 描边都改成单色
- 卡片 / 社交卡去掉 `backdrop-filter`（基底本来就接近不透明，模糊看不出效果，却要让每张卡参与背景重绘）
- 卡片 hover 的彩色光晕、`mark` 的文字辉光、封面下方的彩色投影全部去掉

**精度细节**

- 卡片四角 1px L 形刻度（`.card:not(.term)::after` / `.social::after`，爱好卡用各自的 `--accent`）
- 首屏底部一条 1px 地平线（实色 + 遮罩淡出两端）
- 大标题改用 `--font-display`（Win11 的 Segoe UI Variable Display），字距收到 `-.012em`
- 正文 `max-width:64ch` + `text-wrap:pretty`，标题 `text-wrap:balance`
- 控件圆角统一：按钮 / 导航项 / 终端快捷键 / toast 从胶囊改成 8–10px，胶囊只留给标签和进度条

**可读性**

- `--ink-dim` `#98a3b8` → `#b0b8c8`（APCA Lc 52 → 60，正文达标）
- `--ink-faint` `#5b6579` → `#78839a`（WCAG 3.5:1 → 4.8:1）；标注级文字故意停在 Lc 36，保住三级层次
- 全局 `:focus-visible` 主题色细环

**实用度**

- 右侧刻度导航 `#rail`：JS 从 `[data-nav]` 生成，改导航不用维护第二份；不在首页时淡入，≥1200px 才显示，≥1400px 才显示当前段序号，手机上换成右下角的 `03 / 06` 翻页胶囊
- 命令面板加「曲目」分组：敲歌名直接播（走 `QH_PLAYER.playIndex`）
- 页脚读数 `#footerSys`：视口 / 主题 / 曲目数 / 加载耗时，全部真实数据
- 页脚上半 `.footer-about`：左边一句站点自述（等宽小字、低对比）+ 一行快捷键提示，右边三格状态（`NOW PLAYING` 跟播放器/单曲卡联动、`RECENT`、`UPDATED` 取 `document.lastModified`，即最近一次部署日期）
- 社媒奇数个条目时，最后一个独占整行

### 4.6 单曲卡 + 网页搜索（第五轮）

**爱好 03：合成器 → 单曲卡**

- 舞台展示 `config.hobbies` 里 music 条目的 `track`：封面模糊后垫底，前面是封面 +「目前最喜欢的歌」+ 曲名 + 歌手 + 播放键，底部一条波形
- 音频不接 Web Audio（`file://` 下会变哑），波形跟着播放状态画
- 和下方播放器双向互斥：卡片开始播发 `qh:ambient-play`，播放器开始播发 `qh:player-play`
- 卡片底部三个「音乐站」外链，label 都是「音乐站」，hint 显示域名

**播放列表**

- 曲目顺序：01 Outside the Mountain（鸣潮先约电台/xBay/GONG）→ 02 Inferno（澤野弘之，`duration: 234`）→ 03 衡山路宛平路 → 04 SACRA → 05 昨夜风今宵月 → 06 初听
- mp3 已重命名为 `audio/inferno.mp3`，封面 `audio/covers/inferno.jpg`（PROMARE OST 原盘封面，400×400）；`hue`+`glyph` 保留作为没有封面时的兜底

**网页搜索（两个入口，一套状态）**

- **首屏常驻搜索条**（`#heroSearch`，Hero 里 CTA 下方）——日常主入口
  - 桌面端加载后约 1.9s 自动聚焦（等开机层收掉；这段时间里用户已经点了别处就不抢焦点）
  - 触屏设备不自动聚焦（用 `isFinePointer` 判断），避免一打开就弹键盘
  - 输入框空着时点一下展开「最近搜索」（最近 5 条，存在 `qh_recent`，带「清除」）
  - `Esc` 退出输入，全局快捷键恢复工作
- **居中浮层**（`#search`）——滚到页面中间时按 `/` 或点导航栏地球图标，`⌘K` 面板里也有入口
- 两处共用同一套引擎状态：百度 / Bing / Google，`Tab` / `Shift+Tab` 循环切换，存在 `qh_engine`
- `Enter` 或「搜索」按钮在**新标签**打开结果页，站子不跳走；浮层底部右侧显示当前引擎域名
- 材质复用命令面板（同一套渐变描边 / 投影 / 等宽页签）；浮层打开时锁 body 滚动
- `/` 在输入框和互动舞台里不触发；手机端搜索条字号 16px（低于 16px iOS 聚焦时会放大页面）

### 4.7 手感修复（第六轮）

**小游戏：从"玩不了"到能玩**

- 之前点一下就开始跑，132ms 一步、15 格宽的板子 0.9 秒撞墙——不是坏了，是没给人反应时间
- 现在有状态机：`ready`（棋盘上直接写 READY + 方向键开始）→ `running` → `paused` / `over`
- 起步 170ms 一步，吃到东西再加速（最快 85ms）
- 点舞台开始 / 暂停；焦点离开舞台、窗口失焦自动暂停；结束后先回 READY，选好方向再开局
- 覆盖层文字画在 canvas 上（READY / PAUSED / GAME OVER + SCORE），`.stage-tip` 已删除

**音量：两个音源各自独立**

- 播放器（声音实验室）用控制条里的横滑条，存 `qh_vol`；单曲卡存 `qh_card_vol`
- **默认音量都是 25%**（`DEFAULT_VOL` / `CARD_DEFAULT_VOL`）。老版本默认是 80% / 70%，迁移时用 `qh_vol_v2` / `qh_card_vol_v2` 打过标记：没手动改过的人跟着落到 25%，改过的保留原值
- 领域 03 的单曲卡在**曲名下面**有一条细横条 + 小喇叭（`.music-vol`）
- 两者互不影响；上一版的 `qh:vol` 联动已移除
- 竖直推子试过一版，看着不好看，已经回滚

**滑块跟手**

- 拖动期间给轨道加 `.is-dragging`，关掉 80ms 补间——之前手柄永远在追鼠标
- `pointermove` 用 rAF 合并，一帧最多算一次
- 进度条拖动时 `currentTime` 限到 ~15 次/秒，松手时精确落点
- **自定义光标改用 `pointermove`**：滑块 `pointerdown` 里的 `preventDefault()` 会掐掉这一串兼容性 `mousemove`，光标之前就是这么"卡住"的（见 5.4）

**性能（这条最值钱）**

- **极光去掉 `filter: blur(110px)`**：900px 的大层做 110px 高斯模糊还在做位移动画，无头实测把整页从 60 fps 拖到 **12 fps**。改用多一个中间色标的径向渐变，视觉几乎一致
- 背景粒子连线按透明度分 8 档，每帧 8 次 `stroke`（原来 ~780 次）
- 背景聚光改成固定尺寸 + `transform` 位移，不再每帧改渐变坐标
- 画布加可见性门控：离开视口就不画（`animateCanvas` / `watchCanvas`）
- 播放器频谱渐变按尺寸 + 主题缓存
- 实测同机同位置：9–12 fps → **58–60 fps**；每帧 JS 只占 0.1–0.6ms，瓶颈全在绘制

### 4.8 兜底与联通（第七轮）

**无脚本兜底**

- `index.html` 里加了 `<noscript>`：一张只读静态页（自我介绍 + 6 个主要链接），字段是手写的静态副本
- 它自带的 `<style>` 会隐藏开机层、导航、`main`、页脚、浮层——**没有 JS 时开机层永远不会关**，不藏掉就是纯黑一片
- 有 JS 时 `<noscript>` 完全不渲染，对正常版零影响

**手机端音量**

- 播放器音量条在 ≤720px 不再隐藏：控制条 `flex-wrap`，音量条 `flex:1 1 100%` 单独占一行（208px 的列宽塞不下 80px 滑条 + 5 个按钮）

**终端接上全站**

- `play 2` / `play inferno` → `QH_PLAYER.playIndex()`；不带参数列出曲目
- `search 关键词` → `QH_SEARCH.search()`（当前引擎，写入最近搜索）；不带参数打开搜索面板
- `vol 60` → `QH_PLAYER.setVolume()`；不带参数显示当前音量
- 新增接口：`QH_PLAYER.setVolume(v)`（0~1）、`QH_SEARCH.search(q)`

### 4.9 图片灯箱（第八轮）

**入口**

- 爱好卡可以带 `galleries: [{ id, label, images: [{ src, caption }] }]`，每个图集渲染成 `.hobby-link` 同款的一行按钮；**多个图集会并排两列**（现在是「天际景色 · 4 张」+「天际角色 · 4 张」）
- 图集数量不用手写：`hint` 不填会自动显示 `N 张`
- 图片放 `images/skyrim/`，命名 `scenery-01..04.jpg` / `character-01..04.jpg`；`caption` 留空的就只显示计数
- 当前 8 张：2560×~1070 原图（单张 3–6MB）已统一转成 **2000px 宽、JPEG q82**，加上作品封面共约 2.0MB（原 43MB）

**灯箱行为**

- 全屏放映：`←` / `→` 翻页（首尾环绕）、`Esc` 或点背景关闭、手机左右滑
- 打开时锁 body 滚动，关闭后焦点回到触发按钮；预热前后各一张
- 键盘在**捕获阶段**拦下（`window` + `true` + `stopPropagation`），`Space` / `M` / 数字这些全局快捷键不会在灯箱里误触
- 图还没放进来时显示虚线占位 + 文件路径，不是一张破图（`img` 的 `error` 事件）
- 对外接口：`QH_LIGHTBOX.open(id)` / `close()`

**图片本身的建议（重要）**

- 灯箱展示用 **1600–2000px 宽、JPEG q80** 足够，单张 200–400KB；原图如果是 4K 超宽，直接放进去会让页面变重
- 天际原图偏暖橙，建议**降 8–12% 饱和、压一点高光、加轻暗角**，才和站子的青灰主色合得上
- 角色特写（自定义脸/MOD 展示）和"美景"不是一类，最好别混在同一个灯箱里

### 4.10 分页改造（第十轮）

- 原来是"一整页往下滚"，现在拆成 6 页：Hero 首页 + 档案 / 领域 / 作品 / 终端 / 连接，一屏一页
- 触发方式见 3.6；页面切换是"上一层淡出 + 下一层 18px 上浮"的玻璃片过渡（`prefers-reduced-motion` 下直接切换）
- 顶部进度条改成"第几页 + 页内滚了多少"，不再是全站滚动比例
- 页脚从 `</main>` 之后搬进「连接」页内部，`margin-top:auto` 压到底，最后一页自带收尾感
- 换页时地址栏同步 hash，浏览器前进/后退、直接粘 `#works` 都能落对；`#top` 兼容成 `#home`
- 原来的 `smoothWheel()`（第九轮的滚动缓动）整段删掉了——现在每个 `.page` 都是短滚动，系统和触控板的惯性已经够顺，再多一层缓动反而和"到边翻页"打架
- 滚动视差改成读当前页的 `scrollTop`（`window.scrollY` 恒为 0，见 3.6 的坑）

### 4.11 作品页（第十轮新增）

> 坑：`.section > *` 把子元素统一成 `width:min(1180px,100%); margin-inline:auto`，而 `.works-lead` 曾用 `margin-inline:0 auto` 覆盖，导致宽屏下引言孤零零贴在视口左边缘。现在改成 `max-width:none; margin-inline:auto`，三者的左边缘一条线。

- 新的一页 `#works`，插在「领域」和「终端」之间，后面区块序号顺延成 04 / 05
- 内容全在 `js/config.js` 的 `works` 数组：`no / title / en / desc / tags / meta / link{label,url}`，可选 `images[]` / `alts[]` / `dl{}`、`tags` 里以 `*` 开头的是重点标签（渲染成高亮胶囊）、以 `!` 开头的是出处标签（社区预设/出处感，颜色直接取主题主色 `--c1`，切主题就换色）
- 两列卡片（≤1080px 变一列）：左上序号 + 右上状态标注、标题 + 英文副题、一句话说明、标签、底部一个入口
- 外链自动 `target=_blank rel=noopener`，站内 `#xxx` 链接交给 pager 翻页而不是跳转
- 现在 4 条：我的天际（NexusMods + 网盘下载，封面两张风景图）、心同人站（hsinfox）、QINHE.SYS（本站）、声音实验室（本站播放器）
- **封面卡**：条目带 `images:[...]`（或单张 `image`）就渲染成 `.work-featured`——横跨两列、左右各 `1fr`（中缝正好压在下方两列卡片的列间隙中线上，竖向节奏对齐），图往右淡出接卡片底色；
  右栏按三段排（`work-top` / `work-main` / `work-foot`）：信息条（编号 + meta）用发丝线压住、标题句组（28px 标题 + 英文小字 + 描述 + 标签）居中段、操作条（下载 / 提取码 / 尺寸说明 + 外链）贴底，`justify-content:space-between` 均分余量；图文之间一条竖向发丝线，单列时自动换成上边线
  多张图在左列按数量排（`media-N` 类）：1 张铺满整列、2 张上下各 `aspect-ratio:2.9/1`、4 张 2×2 等分卡片高度（中间 1px 缝当分隔线），`alts` 按顺序配 alt；≤1080px 变成上下排列（1–2 张 `aspect-ratio:2.4/1`，4 张 `1.4/1`）
- **下载**：带 `dl:{label,url,pass,meta}` 就渲染「下载按钮 + 提取码 + 说明」。提取码点击复制（`navigator.clipboard`，file:// 或没权限时只提示手动复制）。目前天际卡用的是蓝奏云整包 `.rar`（用户选的：很多自制 MOD 没上 N 网，逐条发版权麻烦）
- 站点不托管安装包，只放外链，避免 Netlify 部署体积和再分发风险

### 4.12 第十一轮调整（按用户截图反馈）

- **档案页撑满一屏**：`#profile.page` 改成 flex 列，`.profile` `flex:1 0 auto`；身份卡跟着拉高，
  `.idcard` 变 flex 列、`.idcard-rows` `flex:1 1 auto` 让 4 行等分中间高度，条形码贴底，右侧文字垂直居中。
  ≤820px 仍按内容自然排（`flex:0 0 auto`），不拉高。
- **顶部进度条平滑**：见 3.6 的进度条说明——翻页时临时加 `transition:width .52s cubic-bezier(.22,.61,.36,1)`，
  560ms 后摘掉，于是"翻页顺滑、页内滚动跟手"两者不打架。
- **滚轮不再翻页**：`onWheel` 整段删除（含 `wheel` 监听），滚轮到页边就停住；翻页只留给键盘/导航/刻度条/胶囊/触屏。
  触屏上下滑仍在（手机上除了胶囊没有别的翻页入口）。

### 4.13 第四轮打磨（作品封面卡 + 深链修复）

- **作品封面卡排版**：左右各 `1fr`，中缝落在下方两列卡片列间隙的中线上（同一竖向节奏）；右栏分
  `work-top` / `work-main` / `work-foot` 三段，发丝线分隔、`space-between` 均分余量；标题 28px、描述限宽 44ch。
- **图片比例**：两张图各 `aspect-ratio:2.9/1`（四张时 2×2 等分卡片高度），卡片高度约 409px。
- **标签体系**：`tags` 前缀 `*` = 蓝色高亮，`!` = 金色，无前缀 = 灰色。
- **深链/刷新整页空白的 bug**：卡片是 `main.js` 现渲染的，而 `pager.js` 在解析期就跑了一次揭示动画，
  那时 `[data-reveal]` 还不存在 → 直接打开 `#hobbies` 会看到空白。修法：`QH_PAGER` 暴露 `revealCurrent()`，
  `main.js` 末尾（以及 `load` 事件）再补跑一次。
- **音乐卡文案**：`最近在听的歌`（原「目前最喜欢的歌」），`config.hobbies` 里的 `desc` 同步。

### 4.14 审美优化（第十二轮，外部 AI 改稿 + 收口）

功能不动，只改 `css/style.css` 和 `js/main.js` 的呈现层，目标是"少即是多"：

- **背景降噪**：网格 `.06 → .038`、颗粒 `.04 → .028`、粒子数量 −30%，连线与光点透明度下调——正文旁边不再穿粒子线。
- **强调色纪律**：导航激活态只留底线（去掉胶囊）；区块序号去掉描边胶囊，只留等宽编号；卡片角标改中性色；
  下载按钮去掉渐变和光晕改单色；正文关键词全站只高亮首次出现。
- **构图收紧**：档案卡回到紧凑证件版（信息行按内容自然行高，不再拉满一屏——用户确认保留这版）；
  领域三卡的描述块等高，标签行/统计行横向对齐；作品页导语改左对齐；连接页从两列网格改成一栏清单（5 条一屏收完）；
  终端高度随内容收紧、扫描线减淡；首屏轨道装置收进视口。
- **字体**：`--font-sans` / `--font-display` 优先 `Noto Sans SC` / `思源黑体`（装了才生效，否则回落雅黑），
  标题字重 700 → 600、字距放宽到 `.18em`。全部系统字体，不联网。
- **本轮的收口修补**（我做的）：
  - `!` 出处标签的颜色从硬编码金色改成 `var(--c1)` / `var(--c1-rgb)`（先试过四套主题各给一组 `--gold`，默认 cyan 下仍是暖金，看起来像没生效，最终直接绑主色）
  - 旧记录（已废弃）：第一版是四套主题各给一组 `--gold`（cyan 暖金 / violet 蜜桃 / matrix 橙 / amber 冷蓝），
    想保留"出处"的暖金语义，但默认主题下看起来像没生效，最终改绑主色。
  - 页脚文案改成 `© 2026 QINHE · AI 协作 · 无框架 · 无依赖`，和档案页 bio、作品卡的 `AI 协作` 口径一致。

> 注：`2 / `3 里关于视觉细节（间距、配色权重、区块序号样式）的描述以本节为准；结构与功能（分页、作品卡、灯箱、播放器）仍按前文。

### 4.15 外部评审落地（第十三轮）

按 WorkBuddy 那份「审美 + 性能」评审逐条改（1–11 全部落地）：

1. **作品网格 2 列 → 3 列**：封面卡通栏（`grid-column:1/-1`），剩下 02/03/04 一行三张填满；删掉旧的"孤立卡通栏"规则，换成 3 列下的 `3n+2` / `3n+1` 孤行保护。≤1080px 仍是单列。
2. **领域卡底部沉底**：`.hobby-foot{ margin-bottom:auto }`，三张卡的链接组底部同一条基线（实测都是 733px）。
3. **连接页 2 列**：`.socials{ grid-template-columns:repeat(2,minmax(0,1fr)) }`，网易云那张通栏（`last-child:nth-child(odd)`）。
4. **页底「下一章」入口**：`pager.js` 的 `buildNextHints()` 给每页末尾插 `.page-next`（序号 + 名称 + ↓，点击翻页）；首页和最后一页跳过。注意 `.section > *` 会把它拉成 1180 宽，必须有 `.page.section > .page-next{ width:fit-content; align-self:center }` 压回去。
5. **开机层不再白等**：`#boot` 只在首次访问（`qh_boot_seen`）且未开 `prefers-reduced-motion` 时播；否则直接 `close()`。节点不能删——`pager.js` 已持有引用，删了会永远等不到 `.done`。
6. **两个细节**：导航 `kbd` 按平台显示 `⌘K` / `Ctrl K`（`platformKeys()`）；输入框保留 I 形光标（`body.cursor-text` 淡出自定义光标）。
7. **外来图片降调**：`.work-media img{ filter:saturate(.84) contrast(1.04) brightness(.9) }`；音乐卡虚化底 `saturate 130%→105%`、播放器 glow `160%→118%`。
8. **游戏卡待机不再死黑**：棋盘底色/网格线随 `performance.now()/2100` 慢呼吸（`.026–.042` / `.042–.072`）。
9. **待机频谱铺开**：idle 目标从 `0.1±` 提到 `0.26–0.48` 的慢呼吸，柱子推到中段并整体起伏。
10. **Hero kicker 换成有用信息**：`WELCOME TO MY SPACE` → `QINHE.SYS · 游戏 / AI / 音乐`；窄屏 `letter-spacing .34em→.16em`、`12px→10.5px`（否则 21 个字会顶满 390px）。
11. **自托管 Latin 显示字体**：`assets/fonts/space-grotesk-latin.woff2`（22KB variable，OFL），`--font-latin` 只给 `.hero-title` / `.section-no` / `.pagechip .pc-no` 用，中文继续走系统字体；`index.html` 里 `preload`，`netlify.toml` 给 `/assets/fonts/*` 加 30 天缓存。

顺手清掉的三处代码问题：

- `html{ scroll-behavior:smooth }` 是死代码（文档本身不滚动），删掉。
- `6.5 分页容器` 的注释写着"滚到边再继续滚 → 翻到下一页"，与 `pager.js` 实际行为相反，已改成"滚轮只滚页内、到边停住"。
- 作品图 `width="2000" height="829"`（2.41:1）与 CSS 的 `aspect-ratio:2.9/1` 对不上，改成 `2000×690`，避免预留高度算错引起跳动。

> 资源版本号本轮升到 `?v=20261213d`；改 CSS/JS 后记得同步升，手机缓存很顽固。

### 4.16 第十四轮：排版 / 字体 / SEO / 站内搜索

**中文字体**：新增自托管思源宋体子集，`--font-serif` 给 `.section-title`（900）和 `.hero-role`（700）。
中文标题从雅黑换成粗宋，和拉丁标题（Space Grotesk）+ 等宽标注形成"宋 / 黑 / 楷"三层对比。
子集只有 13.5KB，零外部依赖。

**高窗口不再空**：先量了 1440×1220 下各页的留白（`measure.mjs`），发现真正的空洞不在作品页和档案页，
而在**终端页**（下方 441px）和**连接页**（社交卡与页脚之间约 300px）。于是：
- `#terminal.page` 改成 flex 列，`.term` 用 `flex:1 1 auto; max-height:700px` 吃掉剩余高度，
  `.term-body` 去掉 `max-height` 改成 `flex:1`；终端开机输出补了一段系统读数，窗口不再空荡。
- `.socials` 加 `margin-block:auto`，`#connect .footer` 去掉 `margin-top:auto`：社交卡在标题和页脚之间垂直居中。
- 新增 `@media (min-width:1700px) and (min-height:1000px)`：2K/4K 屏上字号和容器整体放大一档，
  1440×900 的设计基准观感完全不变。

**首屏减法**：主按钮从实心近白改成主题色描边 + 淡填充（原来它是首屏最亮的元素，压过大标题）；
搜索条从卡片材质收成一条 1px 线的工具条；搜索按钮改成中性描边。
首屏现在只有一个视觉重心——大标题。

**首屏取景器（已撤回）**：第十四轮曾把轨道装置中间的 Q 换成天际截图轮播，
但用户反馈"太丑"，**已整体撤回**：`#heroShot` 元素、`.hero-shot*` 样式、`config.heroShots`、
`main.js` 的 7.5 段模块全部删除，轨道装置回到纯装饰的六边形 + Q（`.hero-orbit` 的 `aria-hidden` 也恢复了）。
`QH_LIGHTBOX.open` 的第三个参数 `start` 同样撤回，灯箱接口仍是 `open(id, trigger)`。

**SEO**：五个内容容器加静态副本（见 3.7）+ JSON-LD `Person`。canonical / og:url 仍指向
`luminous-trifle-477bd2.netlify.app`，换域名时要一起改。

**站内搜索**：命令面板新增"站内"分组，搜 bio / 爱好 / 作品正文，命中直接跳页。
解决的问题是：一屏一页 + 非当前页 `visibility:hidden` → 浏览器 Ctrl+F 找不到别的页。
无查询时不显示该组（默认列表仍然干净），少于 2 个字也不匹配（长文本会刷屏）。

**滚轮反馈 + 首页 SCROLL + 每页"下一章"（已撤回）**：第十四轮曾加过滚轮到底的顶一下动画、
首页底部的 `SCROLL` 提示条、每页末尾的"下一章"入口（`.page-next`），用户觉得多余，
**已全部删除**：`main.js` 的 7.6 段 `wheelNudge` 模块、`index.html` 的 `.scroll-hint`、
`pager.js` 的 `buildNextHints()`、对应的 CSS 全部清掉。
翻页入口现在只剩：顶部导航、右侧刻度条（桌面）、右下角胶囊（手机）、`PageUp/PageDown`、触屏上下滑。

**联系入口**：`config.contact.email` 非空时，连接页多一行邮箱（点开写信 + 一键复制）。
**当前留空，所以页面上不显示**——需要填一个真实邮箱才会出现。

**文案修正**：作品 01 的描述重写（原来断句和空格都乱）；作品 03 的 meta 从"WEB · 维护中"改成"WEB · 你在这里"；
音乐三条外链 label 从三个一模一样的"音乐站"改成域名主干。

---

### 4.17 第十五轮：404 / AVIF / 音频瘦身 / RSS / 统计占位

> **换域名只剩一条命令**：`node .qh-tools/build-site-meta.mjs https://新域名`
> 它会改写 index.html 的 canonical / og:url / og:image / twitter:image / JSON-LD / RSS alternate、
> sitemap.xml 的 `<loc>`、robots.txt 的 Sitemap 行，并调用 build-feed 重新生成 feed.xml（含 guid）。
> 常量在脚本顶部 `DEFAULT_SITE`，也可以在命令行传参。

- **404**：根目录 `404.html`，Netlify 自动接管所有未命中路径。它刻意不加载 `main.js`/`pager.js`——分页器会拦截 `/ #` 链接，而这一页的链接必须是真的跳转。样式在 `style.css` 第 17 段（`.err-page`）。
- **AVIF**：`images/skyrim/**/*.avif` 与同名 jpg 并存，尺寸一致。前端靠 `avifOf()`（`js/main.js` 顶层工具）把 `x.jpg` 推成 `x.avif`，用 `<picture><source type="image/avif">` 包住 `<img>`；灯箱是 `#lbSrc` + `#lbImg` 两层。**没有 avif 的图会自动回落**，不存在的 source 不影响渲染。
  - 生成命令（本机临时 ffmpeg，工程外）：`-vf scale=in_range=full:out_range=full,format=yuv444p -c:v libaom-av1 -crf 28 -still-picture 1 -cpu-used 4 -color_range pc -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1`
  - 必须带 full-range + 4:4:4，否则浏览器解码会发灰（踩过）。
- **音频**：6 首从 ~320kbps 压到 **128kbps**（mp3 用 libmp3lame，m4a 用 aac，`-vn` 去掉封面视频轨），总 57MB → 24MB，时长逐首对齐（`ffprobe` 校验）。
- **RSS**：`config.changelog` 是唯一事实源，`node .qh-tools/build-feed.mjs` 生成 `feed.xml`；页脚 `UPDATED` 那格同时是 RSS 入口（`#footerUpdated a`），改日期时只写 `<a>` 里的文字，保留链接。
- **统计（占位）**：`config.analytics = { provider, src, websiteId }`，支持 umami / plausible / goatcounter；配置为空时 `main.js` 里那 12 行注入逻辑什么都不做。注册后填两行即生效。

### 4.18 部署状态：Netlify 免费额度用尽（2026-12-13 记录）

> **现状**：代码全在 GitHub 上，线上站点停在 `20261213k`，新版本推不上去。

- 起因：Netlify 团队月度 **credits 用尽**，控制台横幅原文：
  *"Your published sites are still live, but production deploys and Agent Runners are paused… Upgrade your team or wait for your next billing cycle to resume."*
- 影响面：**已发布站点仍在线**（只是内容停在旧版）；Deploys 列表里的历史版本都在，可以 `Publish deploy` 回滚（不重新构建）。
- 处理决定（用户 2026-12-13）：**等下个计费周期**，不升级、不迁移。
- 备用路径（试过一次，都不通）：
  - GitHub Pages：`POST /repos/QINHEQWE/qinhe-site/pages` 返回 **403**，现有 PAT 只有 `Contents` 权限，需要补 `Pages: Read and write`。
  - Cloudflare Pages：可行（免费、构建不限），但需要在浏览器里点一次 GitHub 授权。

**恢复后怎么发**：直接 `git push` 即可，Netlify 会自动构建；若没触发，去 `Deploys → Trigger deploy → Deploy site`。

**尚未上线的积累（下次推送一次带上，都是细节打磨）**：

| 已推未发 | 提交 |
| --- | --- |
| 404 页、AVIF 图（22 张）、音频 57M→24M、RSS、统计占位、构建脚本 | `1635607` |
| 站点地址收敛为 `qinhesys.netlify.app`（canonical/og/sitemap/robots/feed 统一由脚本改写） | `099d224` `6566ff4` |
| 首页天气（Open-Meteo + IP 定位 + 方案 B：出境回落南京） | `d8b1921` `a9b7782` `8e8edf7` |
| mono 字体补中文回退（修宋体）、天气可读性、国家兜底 | `d2968fc` |
| 连接页 GitHub 卡片（第 6 张，2×3 补满） | `f85f577` |
| 作品页 3 列 / 页底下一章 / 手机页脚避让胶囊 / 缩略图对齐 | `378ed5f` |

> 恢复部署后，记得顺手核一次：`?v=` 版本号、天气是否出现、`/nope` 是否落到 404 页、灯箱是否走 avif。

### 4.19 连接页 GitHub 卡（2026-12-14）

> 用户要把 `github.com/QINHEQWE` 放进站点，位置没想好，最终采用「连接页第 6 张卡」。

**为什么放连接页**
- 语义一致：连接页说的是「在这些地方能找到我」，GitHub 是账号，不是作品。
- 版式收益：原来 5 张时最后一张得通栏；6 张正好 2×3，三行等高（585×2）。
- 不稀释作品页：作品页讲产出，仓库要不要算作品由作者决定，混进去会打架。

**实现（三处，改一处要同步三处）**
- `js/config.js` → `socials` 追加 `{ id:'github', name:'GitHub', handle:'@QINHEQWE', url:'https://github.com/QINHEQWE', desc:'代码 · 仓库' }`
- `js/main.js` → `ICONS` 加 `github`（实心 octocat，`fill="currentColor" stroke="none"`）
- `index.html` → `<!--STATIC:socials-->` 区块手写同款静态卡（爬虫副本）。**注意**：`.qh-tools/dump-static.mjs` 依赖 `playwright-core`，本机没装，所以这里是手写的，不是脚本生成的。

**验证**：`#socials .social` 共 6 张、`grid-template-columns: 585px 585px`、桌面 1440 / 手机 390 都正常、console 无报错。

**待办**：随下个计费周期一起推（见 4.18）。若以后想加强存在感，备选是「连接页底部通栏代码卡 + GitHub API 拉最近仓库」，接口 `api.github.com/users/QINHEQWE/repos?sort=pushed&per_page=3`，CORS 可用、未登录 60 次/小时，需 1 小时缓存。

---

## 5. 关键坑（踩过，别再踩）

### 5.1 `file://` 下接 Web Audio 会让音频永久变哑 ⚠️ 最重要

Chrome 把本地音频视为跨域。**`createMediaElementSource()` 一旦被调用，节点只输出静音，且不可逆**——那个 `<audio>` 从此再也发不出声音。

表现极具迷惑性：**进度条在走、时间在涨、状态显示播放中，但一点声音都没有**。

正确做法是**先判断再决定接不接**，不能接了再检测频谱是不是全零：

```js
var webAudioSafe = (function () {
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !tracks.length) return false;
  if (location.protocol === 'file:') return false;       // ← 关键
  try {
    return tracks.every(function (t) {
      return !t.src || new URL(t.src, location.href).origin === location.origin;
    });
  } catch (e) { return false; }
})();

function initAnalyser() {
  if (actx || !audio || !webAudioSafe) return;   // ← 不安全就不接
  ...
}
```

不接时 `<audio>` 走原生直出，声音必响；频谱自动用模拟数据（跟随播放状态）。部署到 HTTP 后自动用回真实频谱。
领域 03 的单曲卡干脆**完全不接** Web Audio，波形是画出来的——它没有频谱需求，也就没有理由冒这个险。

**验证方法**：注入 hook 统计调用次数，`file://` 下应为 `0`，`http://` 下应为 `1`：

```js
page.addInitScript(() => {
  window.__mes = 0;
  const orig = AudioContext.prototype.createMediaElementSource;
  AudioContext.prototype.createMediaElementSource = function (...a) {
    window.__mes++; return orig.apply(this, a);
  };
});
```

### 5.2 卡片必须有深色基底

加了极光背景后，如果卡片只有半透明白色渐变，极光会直接透上来，舞台区发灰、卡片像薄膜。
`.card` / `.social` 的 `background` 必须叠一层深色 padding-box：

```css
linear-gradient(160deg,rgba(16,22,36,.72),rgba(7,10,18,.8)) padding-box
```

### 5.3 动画属性不要打架

- **极光视差**用 `translate: 0 var(--py)`，不用 `transform`——`transform` 已经被 `@keyframes auroraA/B/C` 占用，两个会互相覆盖。
- **Hero 逐字入场**的渐变必须挂在每个 `.hero-char` 上（挂在父级字母一动渐变就不跟着走）；动画期间父级不能有 `filter`（会压平 3D），投影等 `is-done` 类加上后再补。
- **终端扫描线**不要用 `mix-blend-mode: overlay`——深色底上几乎看不见，直接半透明白色 `.045` 才够。
- **打字机那行必须固定高度**：`#typewriter` 被删空时 span 高度会塌成 0，而 `.hero-role` 是 flex、Hero 又是垂直居中的，行高差 2.8px 就会让下面整块每隔两秒上下跳一下。所以 `.hero-role` 的 `line-height` 和 `min-height` 必须是同一个值（现在都是 `1.7` / `1.7em`）。
- **别给大面积元素加 `filter: blur()` 再让它动**：极光那三团 900px 的层做 `blur(110px)` + 位移动画，占掉了几乎全部帧预算（60 fps → 12 fps）。柔光用多段色标的 `radial-gradient` 就够了。

### 5.4 其他小坑

- `.np-glow.is-on` 的 class 必须加在**外层 div** 上，加在 `<img>` 上选择器不命中。
- 光晕别太亮：img opacity `.46` + `::after` 左侧 `.74` 渐变，再亮就冲淡文字对比。
- **滑块 `pointerdown` 里调 `preventDefault()` 会掐掉后续的 `mousemove`**：指针捕获 + 取消默认行为之后，这一串就不再派发兼容性鼠标事件。所以自定义光标、背景粒子、背景聚光这些"跟随指针"的东西必须监听 `pointermove`，不能监听 `mousemove`——否则一按住滑块，鼠标特效就冻住不动。
- 全局快捷键必须先判断焦点在哪，否则会抢键：

  ```js
  var tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  var tgt = e.target;
  // 焦点在互动舞台里（贪吃蛇吃 WASD / 方向键）：单键全让给舞台
  if (tgt && tgt.closest && tgt.closest('[data-stage]')) return;
  // 焦点在按钮 / 链接 / 曲目行上：空格留给原生「激活」语义
  if (e.key === ' ' && tgt && tgt.closest && tgt.closest('button,a,.track-row')) return;
  ```

  少了后两条的具体表现：玩贪吃蛇按 `S` 向下走会顺带切换随机播放；
  键盘聚焦某一行曲目按空格，会先播放这一行、紧接着被全局空格抵消成暂停。

- 命令面板结果排序用 `.sort((a,b) => b.s - a.s || a.i - b.i)`，同分保持原序，否则打字时结果乱跳。
- 拼音首字母搜索靠 `PY` 映射表（`zt` → 主题、`bf` → 播放），新增中文命令时要顺手补映射。
- **新增浮层时先看层级**：自定义光标是 `z-index:120`，必须压在所有浮层之上，否则一打开面板指针就"掉到画面后面"。
  现有层级：内容 2 / 刻度导航 35 / 导航 40 / 滚动进度 50 / 矩阵雨 55 / 窄屏翻页胶囊 60 / 命令面板·搜索面板 90 / toast 95 / 开机层 100 / 光标 120。

### 5.5 第十四轮新踩的坑

- **全宽块级元素会挡住右边的可点区域**：`.hero-role` 作为 `<p>` 原本铺满整个 `.hero-body`（1180px），
  会盖住右侧轨道装置所在的位置。现在加了 `width:fit-content`（`.hero-orbit` 是 `pointer-events:none` 的装饰层，
  本来就点不到，但保持这条能避免以后再放交互元素时被挡）。**加任何绝对定位的交互元素前，
  先看它左边有没有全宽块级兄弟。**
- **静态副本会让内容渲染两遍**：`render()` 之前是纯 append，加了 HTML 里的静态副本后
  必须先 `innerHTML = ''`，否则同一段 bio 会出现两次。
- **`file://` 下 `rel="preload"` 的字体一定会被 CORS 拦掉**：控制台报
  "Access to font at 'file://…' from origin 'null' has been blocked by CORS policy"，但
  **`@font-face` 本身在 file:// 下是能正常加载的**（实测：file:// 与 http:// 下标题字形像素差 0.08%，与雅黑差 11.76%）。
  所以别被那条报错骗了以为字体没加载，也别为了消错去 base64 内联（内联多付 36% 体积、还失去 preload）。
  正确做法：**preload 按协议条件注入**，见 3.7(b)。
  另外 `document.fonts.check()` 在字体加载失败时仍然返回 true，别信它——要看渲染像素才知道字体到底有没有生效。
  还有一点：中文字形是全角，**画布宽度量不出字体差异**，只能比像素。
- **作品卡的图有 3 倍冗余**：卡片里只显示 600 多像素宽，却加载 2000px 原图（201KB/张）。
  现在卡片用 `images/skyrim/thumb/` 的 800px 缩略图，灯箱仍用原图——
  `config.works[].thumbs` 是可选的，缺了就退回原图。

---

## 6. 如何验证

用 Playwright（Node 环境，`npm i playwright` + `npx playwright install chromium`）。

**音频验证**：`file://` 打开，点播放，等 3 秒，检查：

> 手机端（iPhone/iPad/Android + 触摸）**故意不接 Web Audio**：
> iOS/Android 的 AudioContext 会被来电、锁屏、系统音频焦点打断，挂起后经 `createMediaElementSource()` 接过去的 `<audio>` 会变成哑的（且不可逆）。
> 所以 `webAudioSafe` 里对「触摸设备 + 移动 UA」直接返回 false，让 `<audio>` 原生直出，频谱退回模拟柱。
> 验收：桌面 `QH_PLAYER.hasAnalyser() === true`；手机 UA 下应返回 `false` 且能正常出声。

```js
const a = document.querySelector('[data-audio]');
// paused:false, currentTime 在涨, volume>0, muted:false, error:null
// window.__mes === 0
```

**视觉验证**：1440×900 / 900×1000 / 390×844 三种宽度截图，检查 `document.documentElement.scrollWidth === window.innerWidth`。

**完整回归清单**（1–11 项上一轮全过，12–33 是本轮新增）：

1. 逐字入场完成后 `.hero-title` 含 `is-in is-done`，末字母 opacity = 1
2. 滚动 500px 后 `.hero-orbit` 的 transform 有 Y 位移
3. `.term-scan` 存在且 `::after` 的 `animationName === 'termScan'`
4. 点主题按钮后 favicon 的 dataURL 变化
5. `Space` 能播放/暂停
6. `M` 能静音/取消
7. `N` 能切下一首
8. `T` 能切主题
9. `1-4` 能跳区块
10. `/#termInput` 聚焦时按 `M` 不误触（音量保持）
11. 音频正常、无控制台报错
12. 单曲卡：点播放键 → 舞台加 `.is-playing`、HUD 变 `NOW PLAYING`；再点一次回到 `STANDBY`
13. 单曲卡与播放器互斥：任一方开始播放，另一方必须暂停
14. `/` 打开搜索面板，`Tab` 切引擎（`qh_engine` 落盘），`Enter` 在新标签打开该引擎的结果页
15. 搜索面板打开时在输入框里打 `/` 不会重开；终端输入框里打 `/` 也不会触发
16. 首屏搜索条：桌面端加载后自动聚焦；开启触摸模拟（`pointer: coarse`）后不聚焦
17. 首屏搜索提交 → 新标签打开对应引擎；`qh_recent` 记录去重，点「最近搜索」能再搜一次
18. 两个入口共用引擎：任一处切到 Google，另一处的页签和 placeholder 同步
19. 播放器音量横条：拖到 25% 处 → `QH_PLAYER.info().volume ≈ 0.25`，`qh_vol` 落盘
20. Hero 打字机空档不引起位移：连续采样 12s，`.hs-bar` 的 top / height 始终不变
21. 小游戏：初始是 READY，点一下才开跑；方向键能控；撞墙后回 READY（不再一点就死）
22. 音量分离：拖播放器音量条，单曲卡的 `audio.volume` 不变；反之亦然
23. 拖动进度条 / 任一滑条时，轨道有 `.is-dragging`，手柄的 `transitionDuration === '0s'`
24. 按住滑块拖动时，`#cursor` 的 transform 跟着指针走（监听的是 `pointermove`）
25. 关掉 JS：`.no-js` 可见、`main` 与 `.boot` 都隐藏、6 个外链可点
26. 390px 下播放器音量条可见，且单独占一行（控制条 90px 高）
27. 终端 `play 3` / `vol 45` / `search 关键词` 三条都能用，`search` 会写进 `qh_recent`
28. 点「天际景色 / 天际角色」→ 灯箱各自打开：图、计数、说明正确；单张的图集不显示左右翻页键；body 锁滚动；焦点落在关闭键
29. 灯箱里 `→` / `←` 翻页（首尾环绕）；按 `m` 不会静音；`Esc` 关闭且焦点回到触发按钮；点背景也能关
30. 把某张图路径改成不存在的文件 → 显示虚线占位 + 路径，翻到下一张能恢复
31. 首屏滚轮只滚页内、不翻页（首页没有可滚内容，滚了也停在 `#home`）；`PageDown` 才翻到 `#profile`
32. 领域页滚轮只滚页内、到底再滚也不翻页（页面停住）；终端输出区里滚轮只滚 `#termBody`
33. `PageDown` / `PageUp` 一页一按，首尾不越界；`1-5` 跳区块；`g` / `h` 回首页；浮层打开时都不翻页
34. 直接打开 `http://localhost:8080/#works` → 落在作品页，4 张卡都可见（不是 opacity:0 的空白）
35. 导航点击 / 刻度条点击 / 浏览器后退 三者都能翻到对应页，地址栏 hash 跟着变
36. 390px 下右下角出现 `04/06` 胶囊，点上下箭头能翻页；桌面端胶囊隐藏、右侧刻度条出现
37. 1440×900 下档案页占满一屏（`#profile` 的 `scrollHeight` = 视口高，身份卡拉高到 ~630px，条形码贴底）；1280×720 也一样
38. 翻页时顶部进度条是滑过去的（0.52s），不是瞬间跳；页内滚动时仍跟手
39. `?` 提示里的快捷键是 `1-5`（不是 1-4）
40. `file://`（或剪贴板被拒）点提取码 → toast「提取码已选中」且正文出现 `66v0` 选区，不再静默无反应
41. 作品卡 `is-gold` 标签颜色跟着 `--c1` 走（cyan/violet/matrix/amber 四主题实测）

**自动化审查（2026-12-12 全量）**：`D:\AI\DSH\个人网站\tools\` 下脚本可直接跑，站点走 `http://127.0.0.1:8788`：

| 脚本 | 覆盖 |
| --- | --- |
| `audit-static.mjs` | 语法、本地引用是否存在、冗余图、id 重复、CSS 花括号、未定义变量、数据字段、SEO |
| `audit1`/ `audit6` | 导航·历史·键盘·深链·资源；滚轮页内、胶囊首尾禁用、连点对抗 |
| `audit2`/ `audit2b` | 命令面板·搜索·灯箱·终端命令·提取码复制 |
| `audit3`/ `audit4` | 刻度条·播放器·四主题·移动端·矮屏；小游戏·reduced-motion·6 视口溢出 |
| `audit5`/ `audit7` | HUD·file:// 深链；站内锚点·刻度高亮·剪贴板降级 |
| `audit8`/ `audit9`/ `audit10` | 搜索提交·命令面板执行·数字键；修复回归；输入框焦点守卫 |

已知误报：`audio/song.mp3`（终端空状态代码块里的示例路径）、`--py/--cd/--d`（JS 用 `setProperty` 写入 + 有 fallback）、works 03/04 的 `#home`/`#hobbies` 站内锚点。

**监听错误**：

```js
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
```

---

## 7. 下一步建议

按性价比排序（第十四轮之后的状态）：

0. **两件要你决定的事**：① `config.contact.email` 填一个真实邮箱，连接页才会出现联系入口；
   ② 换自定义域名时，`index.html` 里的 canonical / og:url / twitter:image / JSON-LD 的 url 要一起改。

1. **浅色主题** —— 现在 4 个主题都是深色调。加一个 light 主题需要把 `--bg` / `--ink` / `--line` 等基础变量也纳入 `data-theme` 分支，卡片深色基底要跟着变，工作量中等但视觉冲击大。
2. **领域区块做成技能树 / 时间轴** —— 现在三张横排卡片信息密度低，改成纵向时间轴或节点图会更有叙事感。
3. **PWA** —— 加 `manifest.json` + service worker，可安装、离线缓存封面和音频元数据。
4. **终端做成真沙盒** —— 目前是命令解释器，可以扩展成能跑一小段 JS 的 playground（注意隔离，别用 `eval` 直接跑在页面上下文）。
5. **作品页继续加卡片** —— 结构已经就位（见 4.11），下一步是把「我的天际」配上更多对比图（前后/材质特写）、"声音实验室"接播放器，卡片里加缩略图。

> 音频懒加载已经做了（`preload="none"` + `ensureSrc()`），不用再排。
>
> 已完成的可选项：音频压到 128kbps（57MB → 24MB）、天际图转 AVIF（1.8MB → 776KB）、404 页、RSS、统计占位。
> 仍然可做：
> 站内搜索再扩到曲目和灯箱说明、给作品 02/03/04 也配缩略图。

---

## 8. 快速上手命令

```bash
# 起本地服务器（想看真实频谱时用 HTTP，双击打开则用模拟频谱）
cd "D:/AI/Work Buddy/个人网站"
python -m http.server 8080
# 浏览器打开 http://localhost:8080

# 语法检查
node --check js/pager.js && node --check js/main.js && node --check js/config.js

# 改完内容后同步静态副本 + 字体子集（见 3.7）
cd ".qh-tools"
node build-assets.mjs      # 字体子集 + images/skyrim/thumb/ 缩略图
node dump-static.mjs && node apply-static.mjs   # index.html 的五份静态副本

# 本机没装 python，用 node 起服务（想看真实频谱时用 HTTP，双击打开则用模拟频谱）
node serve.mjs             # http://127.0.0.1:8788
node shot.mjs shots 1440 1220 1440x1220           # 截图
node measure.mjs 1440 1220                        # 量各页留白
node check-new.mjs                                # 取景器 / 站内搜索 / 滚轮反馈 交互自测
```

> 工具目录 `.qh-tools`（`serve.mjs` / `shot.mjs` / `measure.mjs` / `check-new.mjs` /
> `build-assets.mjs` / `dump-static.mjs` / `apply-static.mjs`）不在发布目录里，不会上线。

**关键文件快速定位**：

| 想改什么 | 去哪里 |
|---|---|
| 歌曲、社交链接、自我介绍 | `js/config.js` |
| 播放器 UI 与逻辑 | `js/main.js` → `buildPlayer()` |
| 单曲卡（封面 / 波形 / 播放键） | `js/main.js` → 第 13 段 `musicCard()`；内容在 `config.hobbies` 的 music 条目 `track` |
| 命令面板命令表 | `js/main.js` → `commandPalette()` 内的 `build()` |
| 终端命令表 | `js/main.js` → `terminal()` 里的 `CMD`（Tab 补全自动跟着走） |
| 图集 / 灯箱 | `js/main.js` → 第 20 段 `lightbox()`；图片放 `images/skyrim/`，条目在 `config.hobbies[].galleries` |
| 分页 / 翻页触发 / 进度条 | `js/pager.js`（`QH_PAGER`、`qh:page`；页数自动算，加页只改 HTML 和 config） |
| 作品列表内容 | `js/config.js` → `works`；渲染在 `js/main.js` → 第 8 段 `works()` |
| 滚轮平滑 | 已经删掉了（第十轮换成分页，见 4.10）；第十一轮起滚轮也不再翻页，见 4.12 |
| 网页搜索（引擎 / 键位 / 最近搜索） | `js/main.js` → 第 19 段 `webSearch()`；DOM 在 `index.html` 的 `#heroSearch`（首屏条）和 `#search`（浮层） |
| 快捷键 | `js/main.js` → `commandPalette()` 末尾的全局 keydown + `webSearch()` 里的 `/` |
| 主题色 | `css/style.css` 顶部 `:root` 与 `html[data-theme=...]` |
| 中文标题字体 | `assets/fonts/noto-serif-sc-subset.woff2`（子集，重生成见 3.7） |
| 联系入口 | `js/config.js` → `contact.email`（留空则不渲染） |
| 静态副本 / 子集重生成 | `.qh-tools/`（见 3.7） |
| 三级文字色 | `css/style.css` → `:root` 的 `--ink` / `--ink-dim` / `--ink-faint` |
| 卡片材质与四角刻度 | `css/style.css` → `.card` / `.card:not(.term)::after` / `.card.hobby::after` |
| 右侧刻度导航、页脚读数 | 刻度条在 `js/pager.js` 的 `buildRail()`；页脚读数在 `js/main.js` 的 `instruments()` |
| 响应式断点 | `css/style.css` → 第 14 段 |
| 动效降级 | `css/style.css` → 第 15 段 `prefers-reduced-motion` |
