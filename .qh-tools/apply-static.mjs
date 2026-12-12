import fs from 'node:fs';
import path from "node:path";
import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const htmlPath = path.join(ROOT, 'index.html');
const dump = JSON.parse(fs.readFileSync(path.join(HERE, 'static-dump.json'), 'utf8'));
let html = fs.readFileSync(htmlPath, 'utf8');

const NOTE = '<!-- 静态副本：给不执行 JS 的爬虫看（百度对 JS 渲染支持弱）。内容真源仍是 js/config.js，改文案后请重跑 .qh-tools/dump-static.mjs + apply-static.mjs 同步 -->';

for (const key of ['bio', 'tags', 'hobby', 'works', 'socials']) {
  const re = new RegExp('<!--STATIC:' + key + '-->[\\s\\S]*?<!--/STATIC:' + key + '-->');
  if (!re.test(html)) throw new Error('slot not found: ' + key);
  const replacement = '<!--STATIC:' + key + '-->' + NOTE + dump[key] + '<!--/STATIC:' + key + '-->';
  html = html.replace(re, () => replacement);
}

fs.writeFileSync(htmlPath, html);
console.log('applied slots:', Object.keys(dump).join(','), '| html bytes', html.length);
