// 站点域名只有一个事实源：改这里，然后运行本脚本。
// 用法：node .qh-tools/build-site-meta.mjs https://xxx.netlify.app
//       node .qh-tools/build-site-meta.mjs            （沿用常量的默认值）
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

// ↓↓↓ 换域名时改这一行就够了（也可以命令行传参）
const DEFAULT_SITE = 'https://luminous-trifle-477bd2.netlify.app';

const arg = process.argv[2];
const SITE = (arg || DEFAULT_SITE).replace(/\/+$/, '');
if (!/^https?:\/\//.test(SITE)) throw new Error('域名要以 http(s):// 开头：' + SITE);

const rw = (file, fn) => {
  const p = path.join(ROOT, file);
  if (!existsSync(p)) { console.log('  skip (missing):', file); return; }
  const src = readFileSync(p, 'utf8');
  const out = fn(src);
  if (out === src) { console.log('  unchanged:', file); return; }
  writeFileSync(p, out);
  console.log('  updated:', file);
};

/* ---------- index.html：canonical / og / twitter / JSON-LD ---------- */
rw('index.html', (s) =>
  s
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${SITE}/">`)
    .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${SITE}/images/og-cover.jpg">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${SITE}/images/og-cover.jpg">`)
    .replace(/("url":\s*")[^"]*(")/, `$1${SITE}/$2`)
    .replace(/(<link rel="alternate" type="application\/rss\+xml"[^>]*href=")[^"]*(")/, `$1${SITE}/feed.xml$2`)
);

/* ---------- sitemap.xml ---------- */
rw('sitemap.xml', (s) =>
  s.replace(/<loc>[^<]*<\/loc>/, `<loc>${SITE}/</loc>`)
   .replace(/(<lastmod>)[^<]*(<\/lastmod>)/, (m, a, b) => a + new Date().toISOString().slice(0, 10) + b)
);

/* ---------- robots.txt ---------- */
rw('robots.txt', (s) => s.replace(/^Sitemap:\s*.*$/m, `Sitemap: ${SITE}/sitemap.xml`));

/* ---------- feed.xml：交给 build-feed 用同一个 SITE 重新生成 ---------- */
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, [path.join(HERE, 'build-feed.mjs')], {
  env: { ...process.env, QH_SITE: SITE },
  stdio: 'inherit'
});

console.log('SITE =', SITE);
