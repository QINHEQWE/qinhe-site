# .qh-tools · 站点生成脚本

三个脚本负责"代码里有两份、需要同步"的东西。**它们不在发布范围里**（点号目录不会被 Netlify 发布），但必须跟着仓库走，否则换台机器就没法重建。

## 一次性准备

```bash
cd .qh-tools
npm install          # playwright-core / sharp / subset-font / fontkit
```

`dump-static.mjs` 用的是本机 Chrome（`C:/Program Files/Google/Chrome/Application/chrome.exe`），换机器改这一行或设环境变量。

## 改完文案 / 标题之后要跑的

静态副本（给不执行 JS 的爬虫看，`index.html` 里的 `<!--STATIC:*-->` 块）：

```bash
node serve.mjs 8788          # 先在站点根目录起本地服务（任选一种静态服务器）
node .qh-tools/dump-static.mjs   # 渲染当前页面 → static-dump.json
node .qh-tools/apply-static.mjs  # 把 dump 写回 index.html 的五个槽位
```

中文标题子集（`assets/fonts/noto-serif-sc-subset.woff2`）：

```bash
node .qh-tools/build-assets.mjs  # 从 index.html + js/config.js 收集用字，重生成子集 + 作品缩略图
```

## 顺序很重要

1. 改 `js/config.js` / 章节标题
2. `build-assets.mjs`（字）→ 否则新字会掉字形，回落到 `--font-display`
3. `dump-static.mjs` → `apply-static.mjs`（静态副本）
4. 升 `index.html` 里 CSS/JS 的 `?v=` 版本号
5. `git commit`

## 文件

| 文件 | 作用 |
|---|---|
| `dump-static.mjs` | 用 Chrome 渲染页面，抓出 bio/tags/hobby/works/socials 五块 HTML |
| `apply-static.mjs` | 把 dump 写回 `index.html` 的 `<!--STATIC:xxx-->` 槽位 |
| `build-assets.mjs` | 中文字体子集 + 作品卡 800px 缩略图 |
| `_strip-blocks.mjs` | 辅助：清空某个槽位（调试用） |
