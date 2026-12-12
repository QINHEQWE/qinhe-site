# QINHE.SYS · 个人站

一个零框架、零外部依赖的个人主页：深色科技风，六个页面用滚轮/键盘/触屏整屏翻页，
里面塞了终端、贪吃蛇、自托管音乐播放器和天际 MOD 作品页。

## 页面

| hash | 内容 |
| --- | --- |
| `#home` | 首屏：逐字入场标题、轨道动画、搜索条 |
| `#profile` | 档案：身份卡 + 自我介绍 |
| `#hobbies` | 领域：游戏（可玩贪吃蛇）、AI（网络图）、音乐（播放器）三张卡 |
| `#works` | 作品：我的天际（网盘下载）、心同人站、本站说明、声音实验室 |
| `#terminal` | 终端：`help` / `whoami` / `hobbies` / `social` / `play n` / `theme xxx` / `clear` |
| `#connect` | 连接：社交平台外链 |

## 目录

```
index.html          页面骨架（六个 section.page + 各种浮层）
css/style.css       全部样式（主题变量、卡片、终端、播放器、响应式）
js/config.js        所有文案与数据（改内容只动这里）
js/main.js          交互：打字机、命令面板、搜索、灯箱、终端、小游戏、播放器、主题
js/pager.js         分页器：整屏切换、hash 同步、进度条、刻度条、窄屏胶囊
images/skyrim/      天际截图（2000px 宽 JPEG）
audio/              自托管音频（未压缩，浏览器原生播放）
```

## 本地预览

```bash
# 任意静态服务器都行，例如
npx serve .          # 或 python -m http.server 8788
```

直接双击 `index.html`（`file://`）也能用，但浏览器会限制剪贴板（提取码复制会降级成"已选中"）。

## 技术约定

- **没有构建步骤**：原生 HTML / CSS / ES2020，改完刷新即可
- **没有外部依赖**：字体、图标、播放器、搜索都自己写
- **文案集中在 `js/config.js`**，`*` 前缀的标签会渲染成高亮重点标签
- **主题**：`data-theme` 四套配色（cyan / violet / matrix / amber），存 `localStorage.qh_theme`
- **翻页**：滚轮只滚当前页，`PageUp`/`PageDown`、页边 `↑↓`、触屏上下滑、导航、刻度条、窄屏胶囊翻页

## 分享预览 & SEO

`index.html` 里已带 Open Graph / Twitter Card / canonical，分享到社交平台时会显示封面图
（`images/og-cover.jpg`）。`robots.txt` 与 `sitemap.xml` 在根目录。

## 许可

内容（文字、截图、音乐）版权归作者所有，代码可参考但请勿直接整站搬运。
