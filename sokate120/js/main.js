/* ==========================================================================
   SO KATE 120 · 危险弧线 —— 交互脚本（零依赖 ES2020）
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     1. 开场幕布
     ------------------------------------------------------------------ */
  const curtain = $('#curtain');
  const curtainNum = $('#curtain-num');
  function dismissCurtain() {
    if (!curtain || curtain.classList.contains('is-done')) return;
    curtain.classList.add('is-done');
    window.setTimeout(() => curtain.remove(), 1200);
  }
  if (curtain) {
    if (reducedMotion) {
      curtain.remove();
    } else {
      const t0 = performance.now();
      function tick(now) {
        const p = Math.min(1, (now - t0) / 780);
        const eased = 1 - Math.pow(1 - p, 3);
        curtainNum.textContent = String(Math.round(eased * 120)).padStart(3, '0');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      window.setTimeout(dismissCurtain, 1050);
      curtain.addEventListener('click', dismissCurtain);
    }
  }

  /* ------------------------------------------------------------------
     2. 滚动进度、导航高亮、右侧刻度
     ------------------------------------------------------------------ */
  const header = $('#site-header');
  const scrollBar = $('#scroll-bar');
  const navLinks = $$('[data-nav]');
  const railLinks = $$('[data-rail]');
  const trackedSections = ['prologue', 'anatomy', 'rouge', 'palette', 'silhouette', 'cadence', 'gallery', 'notes']
    .map(id => document.getElementById(id)).filter(Boolean);

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollBar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

      let current = 'prologue';
      const probe = window.innerHeight * 0.38;
      for (const sec of trackedSections) {
        if (sec.getBoundingClientRect().top <= probe) current = sec.id;
      }
      navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.nav === current));
      railLinks.forEach(a => a.classList.toggle('is-active', a.dataset.rail === current));
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 移动端菜单
  const menuBtn = $('#menu-btn');
  const mobileNav = $('#mobile-nav');
  function closeMenu() {
    mobileNav.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', '打开菜单');
  }
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    if (open) closeMenu();
    else {
      mobileNav.hidden = false;
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.setAttribute('aria-label', '关闭菜单');
    }
  });
  $$('a', mobileNav).forEach(a => a.addEventListener('click', closeMenu));

  /* ------------------------------------------------------------------
     3. 滚动进场 & 光标环
     ------------------------------------------------------------------ */
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  const ring = $('#cursor-ring');
  if (ring && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let mx = -100, my = -100, rx = -100, ry = -100, raf = null;
    function loop() {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      if (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2) raf = requestAnimationFrame(loop);
      else raf = null;
    }
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      ring.classList.add('is-on');
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('mouseover', e => {
      const hit = e.target.closest('a, button, input, .wipe-stage, [role="button"]');
      ring.classList.toggle('is-hover', !!hit);
    });
  }

  /* ------------------------------------------------------------------
     4. HERO 漆面追光与微视差
     ------------------------------------------------------------------ */
  const hero = $('#prologue');
  const heroFigure = $('#hero-figure');
  const heroSheen = $('#hero-sheen');
  if (hero && heroFigure && heroSheen && !reducedMotion) {
    let targetX = 0, targetY = 0, curX = 0, curY = 0, heroRaf = null;
    function animHero() {
      curX += (targetX - curX) * 0.1;
      curY += (targetY - curY) * 0.1;
      heroFigure.style.setProperty('--tx', curX.toFixed(2) + 'px');
      heroFigure.style.setProperty('--ty', curY.toFixed(2) + 'px');
      if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) heroRaf = requestAnimationFrame(animHero);
      else heroRaf = null;
    }
    hero.addEventListener('pointermove', e => {
      const r = heroFigure.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      heroSheen.style.setProperty('--mx', px.toFixed(1) + '%');
      heroSheen.style.setProperty('--my', py.toFixed(1) + '%');
      targetX = ((e.clientX / window.innerWidth) - 0.5) * -14;
      targetY = ((e.clientY / window.innerHeight) - 0.5) * -10;
      if (!heroRaf) heroRaf = requestAnimationFrame(animHero);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; if (!heroRaf) heroRaf = requestAnimationFrame(animHero); });
  }

  /* ------------------------------------------------------------------
     5. 廓形解剖 Tabs + SVG 标注
     ------------------------------------------------------------------ */
  const tabs = $$('.anatomy-tab');
  const panels = $$('.anatomy-panel');
  const annoGroups = $$('.anno-group');
  const annoCaption = $('#anno-caption');
  const annoFrame = $('#anatomy-frame');
  const annoToggle = $('#anno-toggle');
  const captions = [
    'FIG.01 — LA POINTE · 匕首尖锋',
    'FIG.02 — L’ARCHE · 悬空满月',
    'FIG.03 — L’AIGUILLE · 120MM 钢针',
    'FIG.04 — DÉCOLLETÉ · 浅口留白'
  ];

  function selectStep(idx, focus) {
    tabs.forEach((t, i) => {
      const on = i === idx;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && focus) t.focus();
    });
    panels.forEach((p, i) => { p.hidden = i !== idx; });
    annoGroups.forEach((g, i) => g.classList.toggle('is-active', i === idx));
    annoCaption.textContent = captions[idx];
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectStep(i));
    tab.addEventListener('keydown', e => {
      let next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % tabs.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next !== null) { e.preventDefault(); selectStep(next, true); }
    });
  });
  selectStep(0);

  annoToggle.addEventListener('click', () => {
    const hidden = annoFrame.classList.toggle('anno-hidden');
    annoToggle.textContent = hidden ? '显示标注线' : '隐藏标注线';
    annoToggle.setAttribute('aria-pressed', hidden ? 'false' : 'true');
  });

  /* ------------------------------------------------------------------
     6. 红底拖动对比
     ------------------------------------------------------------------ */
  const wipeStage = $('#wipe-stage');
  const wipeRange = $('#wipe-range');
  const wipeReset = $('#wipe-reset');
  function setWipe(val) {
    const v = Math.max(0, Math.min(100, val));
    wipeStage.style.setProperty('--pos', v.toFixed(2) + '%');
    wipeRange.value = String(Math.round(v));
  }
  wipeRange.addEventListener('input', () => setWipe(Number(wipeRange.value)));
  wipeReset.addEventListener('click', () => setWipe(62));

  let wiping = false;
  function wipeFromEvent(e) {
    const r = wipeStage.getBoundingClientRect();
    setWipe(((e.clientX - r.left) / r.width) * 100);
  }
  wipeStage.addEventListener('pointerdown', e => {
    wiping = true;
    wipeStage.setPointerCapture(e.pointerId);
    wipeFromEvent(e);
  });
  wipeStage.addEventListener('pointermove', e => { if (wiping) wipeFromEvent(e); });
  const endWipe = () => { wiping = false; };
  wipeStage.addEventListener('pointerup', endWipe);
  wipeStage.addEventListener('pointercancel', endWipe);

  /* ------------------------------------------------------------------
     7. 色谱陈列室
     ------------------------------------------------------------------ */
  const PALETTES = [
    {
      key: 'noir', count: '01 / 04', ghost: 'NOIR', name: 'Noir', em: 'Vernis',
      sub: '黑漆皮 · 永不过时的权力色',
      desc: '黑得最深，亮得最狠。镜面黑漆皮吞掉周围的光，只留下两道凌厉的高光，把足弓曲线雕成雕塑。配黑西装是禁欲，配红裙是挑衅。',
      tags: ['克制', '权力感', '全天候气场']
    },
    {
      key: 'rouge', count: '02 / 04', ghost: 'ROUGE', name: 'Rouge', em: 'Vernis',
      sub: '正红漆皮 · 把宣言穿在脚上',
      desc: '当鞋身与鞋底都是同一种红，性感到几乎具有攻击性。它不需要任何珠宝陪衬，一条极简黑裙已经足够让全场视线让路。',
      tags: ['宣言', '聚光灯', '危险浓度']
    },
    {
      key: 'nude', count: '03 / 04', ghost: 'NUDE', name: 'Nude', em: 'Vernis',
      sub: '裸色漆皮 · 最温柔的拉长魔法',
      desc: '接近肤色的浅米裸调弱化了鞋子的边界，让脚背自然并入腿部线条。它比黑色更克制，却在比例上拥有最不动声色的优势。',
      tags: ['裸感延伸', '温柔锋利', '通勤友好']
    },
    {
      key: 'gold', count: '04 / 04', ghost: 'OR', name: 'Specchio', em: 'Or',
      sub: '香槟金镜面 · 流动的液态金属',
      desc: '镜面金属皮把灯光揉碎成金色涟漪，每转一个角度，鞋弓上的光泽都在重新流动。天生属于晚宴、香槟塔与午夜舞会。',
      tags: ['流光', '晚宴主角', '镜面金属']
    }
  ];
  const palWrap = $('#palette-wrap');
  const palImgs = $$('.palette-img');
  const swatches = $$('.swatch');
  const palCount = $('#palette-count');
  const palName = $('#palette-name');
  const palSub = $('#palette-subname');
  const palDesc = $('#palette-desc');
  const palTags = $('#palette-tags');
  const palGhost = $('#palette-ghost');
  let palIdx = 0;

  function selectPalette(idx, animate = true) {
    palIdx = (idx + PALETTES.length) % PALETTES.length;
    const p = PALETTES[palIdx];
    palWrap.dataset.palette = p.key;
    palImgs.forEach(img => img.classList.toggle('is-active', img.dataset.key === p.key));
    swatches.forEach(btn => {
      const on = btn.dataset.color === p.key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    palCount.textContent = p.count;
    palName.replaceChildren(document.createTextNode(p.name + ' '));
    const em = document.createElement('em');
    em.textContent = p.em;
    palName.appendChild(em);
    palSub.textContent = p.sub;
    palDesc.textContent = p.desc;
    palTags.replaceChildren();
    p.tags.forEach(t => {
      const s = document.createElement('span');
      s.textContent = t;
      palTags.appendChild(s);
    });
    palGhost.textContent = p.ghost;

    if (animate && !reducedMotion && typeof palGhost.animate === 'function') {
      palGhost.animate([{ opacity: 0.2, transform: 'translateX(-14px)' }, { opacity: 0.8, transform: 'translateX(0)' }], { duration: 650, easing: 'cubic-bezier(0.22,1,0.36,1)' });
    }
  }
  swatches.forEach((btn, i) => {
    btn.addEventListener('click', () => selectPalette(i));
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + PALETTES.length) % PALETTES.length;
        selectPalette(next);
        swatches[next].focus();
      }
    });
  });
  $('#palette-prev').addEventListener('click', () => selectPalette(palIdx - 1));
  $('#palette-next').addEventListener('click', () => selectPalette(palIdx + 1));

  /* ------------------------------------------------------------------
     8. 图鉴 + 灯箱
     ------------------------------------------------------------------ */
  const ARCHIVE = [
    { src: 'images/red-sole.jpg', title: '红漆底面', fr: 'La Semelle Rouge', alt: '斜置的黑色高跟鞋露出大面积红色漆面鞋底' },
    { src: 'images/editorial-legs.jpg', title: '子夜长廊', fr: 'Corridor à Minuit', alt: '酒店长廊中迈步的黑丝细高跟腿部摄影' },
    { src: 'images/velvet-still.jpg', title: '丝绒与香槟', fr: 'Velours & Champagne', alt: '酒红丝绒上的黑色高跟鞋与香槟杯' },
    { src: 'images/toe-pair.jpg', title: '双生匕首', fr: 'Deux Dagues', alt: '俯视角度下一双极尖黑色漆皮高跟鞋' },
    { src: 'images/heel-macro.jpg', title: '针尖与红弧', fr: 'L’Aiguille', alt: '120 毫米细跟鞋跟与红色足弓弧线微距特写' },
    { src: 'images/sole-curve.jpg', title: '赤红腰线', fr: 'Ligne Carmin', alt: '侧面视角下红色鞋身弧线与黑色漆皮光影' },
    { src: 'images/color-rouge.jpg', title: '正红宣言', fr: 'Rouge Vernis', alt: '纯正红色漆皮 So Kate 侧影' },
    { src: 'images/color-gold.jpg', title: '液态香槟金', fr: 'Or Specchio', alt: '香槟金镜面高跟鞋侧影' },
    { src: 'images/color-nude.jpg', title: '第二层肌肤', fr: 'Nude Vernis', alt: '裸色漆皮高跟鞋侧影' }
  ];
  // ARCHIVE[0..2] 对应 HTML 中静态按钮的 data-lightbox="0/1/2"

  const gridSpec = [
    { idx: 3, cls: 'g-span-7' },
    { idx: 4, cls: 'g-span-5' },
    { idx: 5, cls: 'g-span-6' },
    { idx: 6, cls: 'g-span-6' },
    { idx: 7, cls: 'g-span-7' },
    { idx: 8, cls: 'g-span-5' }
  ];
  const grid = $('#gallery-grid');
  const frag = document.createDocumentFragment();
  gridSpec.forEach(({ idx, cls }, order) => {
    const item = ARCHIVE[idx];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'g-item ' + cls;
    btn.dataset.lightbox = String(idx);
    btn.setAttribute('aria-label', '放大查看：' + item.title);

    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.alt;
    img.loading = 'lazy';

    const meta = document.createElement('span');
    meta.className = 'g-meta';
    const left = document.createElement('span');
    const strong = document.createElement('strong');
    strong.textContent = item.title;
    const em = document.createElement('em');
    em.textContent = item.fr;
    left.append(strong, em);
    const num = document.createElement('span');
    num.className = 'g-num';
    num.textContent = '0' + (order + 1) + ' ↗';
    meta.append(left, num);

    btn.append(img, meta);
    frag.appendChild(btn);
  });
  grid.appendChild(frag);

  const lb = $('#lightbox');
  const lbImg = $('#lb-img');
  const lbCaption = $('#lb-caption');
  const lbCounter = $('#lb-counter');
  let lbIdx = 0;
  let lastFocus = null;

  function renderLb() {
    const item = ARCHIVE[lbIdx];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    lbCaption.textContent = item.fr + ' · ' + item.title;
    lbCounter.textContent = (lbIdx + 1) + ' / ' + ARCHIVE.length;
  }
  function openLb(idx) {
    lastFocus = document.activeElement;
    lbIdx = idx;
    renderLb();
    lb.hidden = false;
    document.body.classList.add('lb-open');
    $('#lb-close').focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.classList.remove('lb-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }
  document.addEventListener('click', e => {
    const trigger = e.target.closest('[data-lightbox]');
    if (trigger) openLb(Number(trigger.dataset.lightbox));
  });
  $('[data-close-lb]', lb).addEventListener('click', closeLb);
  $('#lb-close').addEventListener('click', closeLb);
  $('#lb-prev').addEventListener('click', () => { lbIdx = (lbIdx - 1 + ARCHIVE.length) % ARCHIVE.length; renderLb(); });
  $('#lb-next').addEventListener('click', () => { lbIdx = (lbIdx + 1) % ARCHIVE.length; renderLb(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') $('#lb-prev').click();
    if (e.key === 'ArrowRight') $('#lb-next').click();
  });

  /* ------------------------------------------------------------------
     9. Web Audio 高跟鞋脚步声合成器
     ------------------------------------------------------------------ */
  const SURFACES = {
    marble: { bp: 3100, q: 2.6, metallic: 1.0, body: 0.14, decay: 1.9, wet: 0.42, soleDelay: 0.034 },
    wood:   { bp: 1850, q: 3.2, metallic: 0.65, body: 0.34, decay: 0.8, wet: 0.22, soleDelay: 0.042 },
    stone:  { bp: 2400, q: 2.2, metallic: 0.85, body: 0.2, decay: 1.25, wet: 0.3, soleDelay: 0.03 }
  };

  let audioCtx = null, master = null, dryBus = null, wetBus = null, convolver = null, noiseBuf = null;
  const irCache = {};
  let surface = 'marble';
  let bpm = 94;
  let walking = false, schedTimer = null, nextStepTime = 0, stepBeat = 0;
  const visualQueue = [];

  function buildIR(seconds, decayPow) {
    const rate = audioCtx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = audioCtx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decayPow);
      }
    }
    return buf;
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      master = audioCtx.createGain();
      master.gain.value = 0.85;
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;
      master.connect(comp);
      comp.connect(audioCtx.destination);

      dryBus = audioCtx.createGain();
      dryBus.gain.value = 1;
      dryBus.connect(master);

      convolver = audioCtx.createConvolver();
      wetBus = audioCtx.createGain();
      wetBus.gain.value = SURFACES[surface].wet;
      wetBus.connect(convolver);
      convolver.connect(master);

      // 预生成白噪声缓冲
      const nLen = Math.floor(audioCtx.sampleRate * 0.25);
      noiseBuf = audioCtx.createBuffer(1, nLen, audioCtx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

      applySurfaceIR();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }

  function applySurfaceIR() {
    if (!convolver) return;
    const s = SURFACES[surface];
    const key = surface;
    if (!irCache[key]) irCache[key] = buildIR(s.decay, 2.6 + 4 / s.decay);
    convolver.buffer = irCache[key];
    wetBus.gain.setTargetAtTime(s.wet, audioCtx.currentTime, 0.08);
  }

  function connectPanned(node, pan) {
    if (typeof audioCtx.createStereoPanner === 'function') {
      const p = audioCtx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(p);
      p.connect(dryBus);
      p.connect(wetBus);
    } else {
      node.connect(dryBus);
      node.connect(wetBus);
    }
  }

  function noiseBurst(t, freq, q, gainPeak, decay, pan) {
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainPeak, t + 0.0018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    src.connect(bp);
    bp.connect(g);
    connectPanned(g, pan);
    src.start(t);
    src.stop(t + decay + 0.02);
  }

  function ping(t, freq, gainPeak, decay, pan) {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.97, t + decay);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainPeak, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g);
    connectPanned(g, pan);
    osc.start(t);
    osc.stop(t + decay + 0.01);
  }

  function thump(t, startFreq, gainPeak, decay, pan) {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + decay);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainPeak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(g);
    connectPanned(g, pan);
    osc.start(t);
    osc.stop(t + decay + 0.02);
  }

  // 一次完整的单步：鞋跟尖先落（清脆金属核）→ 间隔二三十毫秒前掌漆底跟上
  function synthStep(t, pan, velocity) {
    const s = SURFACES[surface];
    const v = velocity;
    const det = 1 + (Math.random() - 0.5) * 0.07;

    noiseBurst(t, s.bp * det, s.q, 0.62 * v, 0.026, pan);
    ping(t, 2380 * det, 0.22 * s.metallic * v, 0.048, pan);
    ping(t, 3680 * det, 0.11 * s.metallic * v, 0.032, pan);
    thump(t, 190, s.body * v, 0.055, pan);

    const t2 = t + s.soleDelay * (0.88 + Math.random() * 0.24);
    noiseBurst(t2, 1250 * det, 1.6, 0.22 * v, 0.032, pan);
    thump(t2, 135, 0.09 * v, 0.04, pan);
  }

  const pad = $('#cadence-pad');
  const ringsBox = $('#pad-rings');
  const beatDots = $$('.beat-lights i');
  let beatFlashTimer = null;

  function spawnVisual(xPct, yPct, strong, beatNum) {
    if (ringsBox.children.length > 40) ringsBox.replaceChildren();
    const flash = document.createElement('div');
    flash.className = 'step-flash';
    flash.style.left = xPct + '%';
    flash.style.top = yPct + '%';
    const ringEl = document.createElement('div');
    ringEl.className = 'step-ring';
    ringEl.style.left = xPct + '%';
    ringEl.style.top = yPct + '%';
    ringsBox.append(flash, ringEl);
    window.setTimeout(() => { flash.remove(); ringEl.remove(); }, 1050);

    const dotIdx = Math.abs(typeof beatNum === 'number' ? beatNum : stepBeat) % 4;
    beatDots.forEach((d, i) => d.classList.toggle('on', i === dotIdx && strong));
  }

  // 视觉节拍与已排程音频时间对齐
  function visualLoop() {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    while (visualQueue.length && visualQueue[0].time <= now + 0.012) {
      const v = visualQueue.shift();
      const x = 50 + v.pan * 34;
      const y = 64 + (Math.random() - 0.5) * 16;
      spawnVisual(x, y, true, v.beat);
    }
    if (walking || visualQueue.length) requestAnimationFrame(visualLoop);
  }

  let schedBeat = 0;
  function scheduler() {
    if (!walking || !audioCtx) return;
    const lookahead = 0.14;
    while (nextStepTime < audioCtx.currentTime + lookahead) {
      const pan = (schedBeat % 2 === 0 ? -1 : 1) * (0.24 + Math.random() * 0.12);
      const vel = schedBeat % 4 === 0 ? 0.92 : 0.78 + Math.random() * 0.16;
      synthStep(nextStepTime, pan, vel);
      visualQueue.push({ time: nextStepTime, pan, beat: schedBeat });
      nextStepTime += (60 / bpm) * (0.985 + Math.random() * 0.03);
      schedBeat++;
    }
  }

  const walkBtn = $('#walk-toggle');
  const walkLabel = $('#walk-label');
  function startWalk() {
    if (!ensureAudio()) {
      walkLabel.textContent = '当前浏览器不支持音频';
      return;
    }
    if (walking) return;
    walking = true;
    schedBeat = 0;
    visualQueue.length = 0;
    nextStepTime = audioCtx.currentTime + 0.08;
    walkBtn.setAttribute('aria-pressed', 'true');
    walkLabel.textContent = '停下脚步';
    $('.walk-icon', walkBtn).textContent = '■';
    pad.classList.add('is-playing');
    scheduler();
    schedTimer = window.setInterval(scheduler, 30);
    requestAnimationFrame(visualLoop);
  }
  function stopWalk() {
    walking = false;
    if (schedTimer) { clearInterval(schedTimer); schedTimer = null; }
    walkBtn.setAttribute('aria-pressed', 'false');
    walkLabel.textContent = '让她走一段';
    $('.walk-icon', walkBtn).textContent = '▶';
    pad.classList.remove('is-playing');
  }
  walkBtn.addEventListener('click', () => { if (walking) stopWalk(); else startWalk(); });

  pad.addEventListener('pointerdown', e => {
    if (!ensureAudio()) return;
    const r = pad.getBoundingClientRect();
    const xPct = ((e.clientX - r.left) / r.width) * 100;
    const yPct = ((e.clientY - r.top) / r.height) * 100;
    const pan = (xPct / 50 - 1) * 0.8;
    synthStep(audioCtx.currentTime + 0.01, pan, 1);
    stepBeat++;
    spawnVisual(xPct, yPct, true);
  });
  pad.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!ensureAudio()) return;
      const pan = (Math.random() - 0.5) * 0.5;
      synthStep(audioCtx.currentTime + 0.01, pan, 1);
      stepBeat++;
      spawnVisual(50 + pan * 30, 62, true);
    }
  });

  // 材质与节奏切换
  $$('[data-surface]').forEach(btn => {
    btn.addEventListener('click', () => {
      surface = btn.dataset.surface;
      $$('[data-surface]').forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
      if (ensureAudio()) applySurfaceIR();
      if (ensureAudio()) {
        synthStep(audioCtx.currentTime + 0.01, -0.2, 0.9);
        synthStep(audioCtx.currentTime + 0.19, 0.2, 0.85);
        spawnVisual(48, 64, true);
      }
    });
  });
  $$('[data-bpm]').forEach(btn => {
    btn.addEventListener('click', () => {
      bpm = Number(btn.dataset.bpm);
      $$('[data-bpm]').forEach(b => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });
  });

  // 首屏“听，她走近的声音”：先在手势内解锁 AudioContext，再滚到声场开播
  const heroListen = $('#hero-listen-btn');
  heroListen.addEventListener('click', e => {
    e.preventDefault();
    ensureAudio();
    document.getElementById('cadence').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    window.setTimeout(() => startWalk(), reducedMotion ? 50 : 750);
  });

  // 离开声场视野或切后台时自动停下，避免脚步声一直跟着滚屏
  if ('IntersectionObserver' in window) {
    const cadObserver = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting && walking) stopWalk();
      });
    }, { threshold: 0.05 });
    cadObserver.observe($('#cadence'));
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && walking) stopWalk(); });
})();
