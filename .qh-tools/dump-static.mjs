import { chromium } from 'playwright-core';
import fs from 'node:fs';

import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:8788/?dump=1#profile', { waitUntil: 'load' });
await page.waitForTimeout(3200);

const data = await page.evaluate(() => {
  const clean = (html) => {
    const d = document.createElement('div');
    d.innerHTML = html;
    d.querySelectorAll('canvas').forEach((c) => c.remove());
    d.querySelectorAll('*').forEach((n) => {
      const keep = [...n.classList].filter((c) => c !== 'in' && !c.startsWith('is-'));
      if (keep.length) n.className = keep.join(' ');
      else n.removeAttribute('class');
    });
    return d.innerHTML.trim();
  };
  const g = (id) => {
    const n = document.getElementById(id);
    return n ? clean(n.innerHTML) : '';
  };
  return { bio: g('bio'), tags: g('tags'), hobby: g('hobbyGrid'), works: g('worksGrid'), socials: g('socials') };
});
await browser.close();
fs.writeFileSync(new URL('./static-dump.json', import.meta.url), JSON.stringify(data, null, 2));
console.log(JSON.stringify(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), null, 2));
