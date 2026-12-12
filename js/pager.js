/* ============================================================
 *  QINHE · 分页器
 *  ------------------------------------------------------------
 *  把整页滚动改成「一屏一页」：每个 .page 自己内部滚动，滚轮只滚当前页；
 *  PageUp·PageDown / 页边的 ↑↓ / 触屏上下滑 / 导航 / 刻度条 / 窄屏胶囊 → 翻页。
 *  地址栏用 hash 同步（#home #profile #hobbies #works #terminal #connect），
 *  浏览器前进后退、直接粘某个锚点都能落到对应的一页。
 *
 *  对外接口（main.js 里的命令面板、导航按钮都走这里）：
 *    window.QH_PAGER = { go, next, prev, current, index, count, revealCurrent }
 *  翻页后派发 qh:page 事件，detail = { id, index, prev }。
 * ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('pager');
  if (!root) return;

  var pages = [].slice.call(root.querySelectorAll('.page'));
  if (!pages.length) return;

  var navEl = document.getElementById('nav');
  var railHost = document.getElementById('rail');
  var bar = document.getElementById('scrollBar');
  var bootEl = document.getElementById('boot');
  var burger = document.getElementById('burger');
  var menu = document.getElementById('navLinks');
  var navLinks = [].slice.call(document.querySelectorAll('[data-nav]'));

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var byId = {};
  pages.forEach(function (p) { if (p.id) byId[p.id] = p; });

  var idx = 0;
  var railItems = [];
  var lastSwitch = 0;
  var raf = 0;

  /* ---------------- 工具 ---------------- */
  function normId(id) {
    id = String(id || '').replace(/^#/, '');
    if (id === 'top' || id === '') return 'home';
    return id;
  }

  function indexOf(id) {
    id = normId(id);
    for (var k = 0; k < pages.length; k++) if (pages[k].id === id) return k;
    return -1;
  }

  function overlayOpen() {
    var locks = ['cmd', 'search', 'lb'];
    for (var k = 0; k < locks.length; k++) {
      var n = document.getElementById(locks[k]);
      if (n && !n.hidden && window.getComputedStyle(n).display !== 'none') return true;
    }
    if (bootEl && !bootEl.classList.contains('done')) return true;
    if (menu && menu.classList.contains('is-open')) return true;
    return false;
  }

  function atTop(page) { return page.scrollTop <= 2; }
  function atBottom(page) { return page.scrollTop + page.clientHeight >= page.scrollHeight - 2; }

  /* ---------------- 进度条 ---------------- */
  var glide = false, glideTimer = 0;
  function paintProgress() {
    raf = 0;
    if (!bar) return;
    var page = pages[idx];
    var inner = page.scrollHeight - page.clientHeight;
    /* 这一页根本不用滚：当成"停在页首"，别把进度条推到页尾 */
    var ratio = inner > 8 ? Math.min(1, Math.max(0, page.scrollTop / inner)) : 0;
    var denom = Math.max(1, pages.length - 1);
    var pct = ((idx + ratio) / denom) * 100;
    var w = Math.max(0, Math.min(100, pct)) + '%';
    if (glide) {
      /* 翻页时让线段自己滑过去，别硬跳；
         页内滚动则保持逐帧直写，跟手不加过渡。 */
      glide = false;
      bar.style.transition = 'width .52s cubic-bezier(.22,.61,.36,1)';
      bar.style.width = w;
      clearTimeout(glideTimer);
      glideTimer = setTimeout(function () { bar.style.transition = ''; }, 560);
    } else {
      bar.style.width = w;
    }
  }
  function queueProgress(isGlide) {
    if (isGlide) glide = true;
    if (!raf) raf = requestAnimationFrame(paintProgress);
  }

  /* ---------------- 揭示动画（每翻到一页重新跑一次） ---------------- */
  function revealPage(page) {
    var nodes = page.querySelectorAll('[data-reveal]');
    for (var k = 0; k < nodes.length; k++) {
      var n = nodes[k];
      n.classList.remove('in');
      if (reduce) { n.classList.add('in'); continue; }
      n.style.transitionDelay = Math.min(k, 7) * 60 + 'ms';
      /* 强制一次样式计算，保证移除 .in 后能重新过渡 */
      void n.offsetWidth;
      n.classList.add('in');
    }
  }

  /* ---------------- 刻度导航 ---------------- */
  function buildRail() {
    if (!railHost || !navLinks.length) return;
    railHost.innerHTML = '';
    railItems = [];
    navLinks.forEach(function (a) {
      var id = normId(a.getAttribute('href'));
      var no = a.querySelector('i');
      var noText = no ? no.textContent.trim() : '';
      var name = a.textContent.replace(noText, '').trim();
      var item = document.createElement('a');
      item.className = 'rail-item';
      item.href = '#' + id;
      item.setAttribute('data-label', noText + ' ' + name);
      item.setAttribute('aria-label', '跳到' + name);
      item.innerHTML = '<i class="rail-no">' + noText + '</i><i class="rail-tick"></i>';
      railHost.appendChild(item);
      railItems.push({ id: id, node: item });
    });
  }

  /* ---------------- 窄屏翻页胶囊 ----------------
     手机上刻度条是收起来的，全靠上下滑容易不知道还有下一页；
     右下角给一个 03 / 06 加两个箭头。桌面端交给 CSS 隐藏。 */
  var chip = null, chipNo = null, chipPrev = null, chipNext = null;

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function buildChip() {
    chip = document.createElement('div');
    chip.className = 'pagechip';
    chip.setAttribute('role', 'group');
    chip.setAttribute('aria-label', '翻页');
    chip.innerHTML =
      '<button type="button" class="pc-prev" aria-label="上一页">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<span class="pc-no"><em>01</em><i>/' + pad2(pages.length) + '</i></span>' +
      '<button type="button" class="pc-next" aria-label="下一页">' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>';
    document.body.appendChild(chip);
    chipPrev = chip.querySelector('.pc-prev');
    chipNext = chip.querySelector('.pc-next');
    chipNo = chip.querySelector('.pc-no');
    chipPrev.addEventListener('click', function () { prev(); });
    chipNext.addEventListener('click', function () { next(); });
    paintChip();
  }

  function paintChip() {
    if (!chipNo) return;
    chipNo.innerHTML = '<em>' + pad2(idx + 1) + '</em><i>/' + pad2(pages.length) + '</i>';
    if (chipPrev) chipPrev.disabled = idx === 0;
    if (chipNext) chipNext.disabled = idx === pages.length - 1;
  }

  /* ---------------- 状态渲染 ---------------- */
  function paintState(isGlide) {
    var id = pages[idx].id;
    pages.forEach(function (p, k) {
      var on = k === idx;
      p.classList.toggle('is-active', on);
      p.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    document.body.classList.toggle('is-home', id === 'home');
    if (navEl) navEl.classList.toggle('is-scrolled', id !== 'home');
    if (railHost) railHost.classList.toggle('is-on', id !== 'home');
    navLinks.forEach(function (a) {
      var on = normId(a.getAttribute('href')) === id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    railItems.forEach(function (it) { it.node.classList.toggle('is-active', it.id === id); });
    queueProgress(isGlide);
    paintChip();
  }

  /* ---------------- 翻页 ---------------- */
  function activate(i, opts) {
    opts = opts || {};
    if (i < 0 || i >= pages.length) return false;
    if (i === idx && !opts.force) return false;

    var prev = pages[idx];
    var next = pages[i];

    idx = i;

    if (prev !== next) prev.classList.remove('is-active');
    next.classList.add('is-active');
    next.scrollTop = 0;

    paintState(true);
    revealPage(next);

    if (opts.scrollTo) {
      var t = typeof opts.scrollTo === 'string' ? document.querySelector(opts.scrollTo) : opts.scrollTo;
      if (t) {
        setTimeout(function () {
          try { t.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
          catch (e) { t.scrollIntoView(); }
        }, 60);
      }
    }

    if (menu) menu.classList.remove('is-open');
    if (burger) burger.classList.remove('is-open');

    try {
      window.dispatchEvent(new CustomEvent('qh:page', {
        detail: { id: next.id, index: idx, prev: prev.id }
      }));
    } catch (e) { /* 老浏览器忽略 */ }

    return true;
  }

  function setHash(id) {
    if (location.hash === '#' + id) return;
    try { history.pushState({ page: id }, '', '#' + id); }
    catch (e) { location.hash = id; }
  }

  function go(id, opts) {
    var i = indexOf(id);
    if (i < 0) return false;
    var changed = activate(i, opts);
    if (!opts || !opts.silent) setHash(pages[i].id);
    return changed;
  }

  function next() { return go(pages[Math.min(idx + 1, pages.length - 1)].id); }
  function prev() { return go(pages[Math.max(idx - 1, 0)].id); }

  /* ---------------- 滚轮：只在当前页里滚，不翻页 ----------------
     用户要求滚轮只管页内滚动；翻页交给导航、刻度条、键盘和窄屏胶囊。
     页内滚到头时滚轮交给浏览器（overscroll-behavior:contain 兜底）。 */

  /* ---------------- 触屏：上下滑 ---------------- */
  var tY = 0, tX = 0, tracking = false;
  function onTouchStart(e) {
    if (overlayOpen() || e.touches.length !== 1) { tracking = false; return; }
    tracking = true;
    tY = e.touches[0].clientY;
    tX = e.touches[0].clientX;
  }
  function onTouchEnd(e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches && e.changedTouches[0];
    if (!t) return;
    var dy = t.clientY - tY, dx = t.clientX - tX;
    if (Math.abs(dy) < 64 || Math.abs(dy) < Math.abs(dx) * 1.25) return;
    var page = pages[idx];
    if (dy < 0 && atBottom(page)) { lastSwitch = performance.now(); next(); }
    else if (dy > 0 && atTop(page)) { lastSwitch = performance.now(); prev(); }
  }

  /* ---------------- 键盘 ---------------- */
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    var tag = t && t.tagName;
    /* 首屏搜索条会自动聚焦：单行输入框里 PageDown 没有别的含义，照样翻页 */
    var heroSearch = t && t.id === 'heroSearchInput';
    if (!heroSearch && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable))) return;
    if (t && t.closest && t.closest('[data-stage],[role="slider"],.term-body,.cmd')) return;
    if (overlayOpen()) return;

    if (e.key === 'PageDown') { e.preventDefault(); lastSwitch = performance.now(); next(); return; }
    if (e.key === 'PageUp') { e.preventDefault(); lastSwitch = performance.now(); prev(); return; }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      var page = pages[idx];
      var edge = e.key === 'ArrowDown' ? atBottom(page) : atTop(page);
      if (!edge) return;                       /* 页内还能滚：留给原生滚动 */
      if (performance.now() - lastSwitch < 500) { e.preventDefault(); return; }
      e.preventDefault();
      lastSwitch = performance.now();
      if (e.key === 'ArrowDown') next(); else prev();
    }
  }

  /* ---------------- 链接拦截 ---------------- */
  function onLinkClick(e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = normId(a.getAttribute('href'));
    if (!byId[id]) return;
    e.preventDefault();
    go(id);
  }

  /* ---------------- 页底「下一章」入口 ----------------
     滚轮只管页内滚动，滚到页底继续滚什么都不发生；右边那几道刻度太淡，
     不足以提示"还有下一页"。这里给每一页末尾补一个不抢戏的入口，点一下就翻页。
     序号和名称直接从导航链接里取——导航改了，这里跟着改。
     首屏已经有 SCROLL 提示，最后一页没有下一章，都跳过。 */
  function buildNextHints() {
    pages.forEach(function (p, k) {
      if (k >= pages.length - 1 || p.id === 'home') return;
      var nextId = pages[k + 1].id;
      var link = navLinks.filter(function (a) { return normId(a.getAttribute('href')) === nextId; })[0];
      var noEl = link && link.querySelector('i');
      var no = noEl ? noEl.textContent.trim() : pad2(k + 2);
      var label = link && link.querySelector('span');
      var name = label ? label.textContent.trim() : (link ? link.textContent.replace(no, '').trim() : nextId);
      var a = document.createElement('a');
      a.className = 'page-next';
      a.href = '#' + nextId;
      a.setAttribute('aria-label', '下一页：' + name);
      a.innerHTML = '<span>' + no + '</span><b>' + name + '</b>' +
        '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
        '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      var foot = p.querySelector('.footer');
      if (foot) p.insertBefore(a, foot); else p.appendChild(a);
    });
  }

  /* ---------------- 初始化 ---------------- */
  buildRail();
  buildNextHints();

  pages.forEach(function (p) {
    p.addEventListener('scroll', function () { if (pages[idx] === p) queueProgress(); }, { passive: true });
  });

  root.addEventListener('touchstart', onTouchStart, { passive: true });
  root.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('keydown', onKey);
  document.addEventListener('click', onLinkClick);

  window.addEventListener('popstate', function () {
    var i = indexOf(location.hash);
    if (i >= 0 && i !== idx) activate(i, { silent: true });
  });

  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
    });
  }

  /* 首屏：有 hash 就进那一页，没有就首页；先把所有页的揭示动画清掉 */
  var start = indexOf(location.hash);
  idx = start >= 0 ? start : 0;
  pages.forEach(function (p, k) {
    p.classList.toggle('is-active', k === idx);
    p.setAttribute('aria-hidden', k === idx ? 'false' : 'true');
  });
  buildChip();
  paintState();
  revealPage(pages[idx]);
  window.addEventListener('resize', queueProgress);

  window.QH_PAGER = {
    go: go,
    next: next,
    /* 内容由 main.js 临时渲染的：它跑完后再补一次揭示动画，
       否则直接带 #hash 打开时 [data-reveal] 会一直停在 opacity:0 */
    revealCurrent: function () { revealPage(pages[idx]); },
    prev: prev,
    current: function () { return pages[idx].id; },
    index: function () { return idx; },
    count: pages.length
  };
})();
