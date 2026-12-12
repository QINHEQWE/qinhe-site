import fs from 'node:fs';
import path from "node:path";
import { fileURLToPath } from "node:url";

const cut = (file, startMark, endMark) => {
  const p = ROOT + file;
  let s = fs.readFileSync(p, 'utf8');
  const a = s.indexOf(startMark);
  if (a < 0) { console.log('skip (already removed): ' + file); return null; }
  const b = s.indexOf(endMark, a);
  if (b < 0) throw new Error('end not found in ' + file);
  const next = s.slice(0, a) + s.slice(b);
  fs.writeFileSync(p, next);
  return { file, removedChars: b - a };
};

const r1 = cut('/js/pager.js',
  '  /* ---------------- 页底「下一章」入口 ----------------',
  '  /* ---------------- 窄屏翻页胶囊 ----------------');
console.log(JSON.stringify(r1));
