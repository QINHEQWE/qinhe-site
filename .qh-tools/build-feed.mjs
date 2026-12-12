// 从 js/config.js 的 changelog 生成 feed.xml（仓库根目录）
// 用法：node .qh-tools/build-feed.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

// 站点地址：换自定义域名时改这一行（和 index.html 里的 canonical 保持一致）
const SITE = (process.env.QH_SITE || 'https://luminous-trifle-477bd2.netlify.app').replace(/\/+$/, '');
const TITLE = 'QINHE · 更新';
const DESC = '一个普通人的数字角落：在玩的游戏、在折腾的 AI、在听的歌。';

const src = readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
const m = src.match(/changelog:\s*\[([\s\S]*?)\n  \],/);
if (!m) throw new Error('config.js 里找不到 changelog 数组');

const entries = [...m[1].matchAll(/\{\s*date:\s*'([^']+)',\s*title:\s*'([^']*)',\s*text:\s*'([^']*)'\s*\}/g)]
  .map(([, date, title, text]) => ({ date, title, text }));

if (!entries.length) throw new Error('changelog 是空的');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const stamp = (d) => new Date(d + 'T09:00:00+08:00').toUTCString();

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(TITLE)}</title>
    <link>${SITE}/</link>
    <description>${esc(DESC)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${stamp(entries[0].date)}</lastBuildDate>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
${entries.map((e, i) => `    <item>
      <title>${esc(e.title)}</title>
      <link>${SITE}/#works</link>
      <guid isPermaLink="false">${SITE}/update/${e.date}-${i}</guid>
      <pubDate>${stamp(e.date)}</pubDate>
      <description>${esc(e.text)}</description>
    </item>`).join('\n')}
  </channel>
</rss>
`;

writeFileSync(path.join(ROOT, 'feed.xml'), xml);
console.log('feed.xml written:', entries.length, 'items');
