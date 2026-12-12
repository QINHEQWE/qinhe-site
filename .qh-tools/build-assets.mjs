import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import subsetFont from 'subset-font';
import sharp from 'sharp';

import path from "node:path";
import { fileURLToPath } from "node:url";
const SRC_FONT = process.env.QH_SRC_FONT || 'C:/Windows/Fonts/NotoSerifSC-VF.ttf';
const OUT_FONT = path.join(ROOT, 'assets/fonts/noto-serif-sc-subset.woff2');

/* ---------- 1. 中文字体子集 ---------- */
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8'), ctx);
const CFG = ctx.window.SITE_CONFIG;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const titles = [...html.matchAll(/<h2 class="section-title">([^<]+)</g)].map((m) => m[1]);
const roles = CFG.roles || [];
// 标题 + roles 里出现过的所有字符（含其中的拉丁字母，例如 "AI" 的 A、I）
const chars = [...new Set((titles.join('') + roles.join('')).split(''))].join('');

const buf = fs.readFileSync(SRC_FONT);
const out = await subsetFont(buf, chars, { targetFormat: 'woff2' });
fs.writeFileSync(OUT_FONT, out);

/* ---------- 2. 缩略图：只给作品卡用到的两张 ---------- */
const thumbDir = path.join(ROOT, 'images/skyrim/thumb');
fs.mkdirSync(thumbDir, { recursive: true });
const shots = ['scenery-02', 'scenery-04'];   // config.works[0].thumbs 引用的就是这两张
const thumbs = [];
for (const name of shots) {
  const src = path.join(ROOT, 'images/skyrim', name + '.jpg');
  const dst = path.join(thumbDir, name + '.jpg');
  const info = await sharp(src).resize({ width: 800 }).jpeg({ quality: 82, mozjpeg: true }).toFile(dst);
  thumbs.push({ name, kb: +(info.size / 1024).toFixed(1), w: info.width, h: info.height });
}

console.log(JSON.stringify({
  titles, roles, chars,
  fontKB: +(out.length / 1024).toFixed(1),
  thumbs
}, null, 2));
