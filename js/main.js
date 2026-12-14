/* ============================================================
   QINHE · 个人站点主脚本
   无依赖、无构建。直接双击 index.html 就能跑。
   模块顺序：工具 → 主题 → 开机 → 渲染内容 → 背景 → 打字机
          → 滚动/导航 → 卡片交互 → 光标 → 三大爱好 → 终端
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     0. 工具函数
     ------------------------------------------------------------ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var el = function (tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  // 同目录同名的 .avif 由 .qh-tools/build-assets.mjs 生成；不存在时浏览器自动回落 <img>
  var avifOf = function (src) {
    return /\.jpe?g$/i.test(String(src || '')) ? src.replace(/\.jpe?g$/i, '.avif') : '';
  };
  // 把「游戏 / AI / 音乐」高亮（每个词全站只在第一次出现的地方上色，避免满屏都是颜色）
  var richSeen = {};
  var rich = function (s) {
    return esc(s).replace(/(游戏|AI|音乐)/g, function (m) {
      if (richSeen[m]) return m;
      richSeen[m] = true;
      return '<mark>' + m + '</mark>';
    });
  };

  var CFG = window.SITE_CONFIG || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 所有画布统一由主循环驱动（见第 5 段），不各自开 requestAnimationFrame。
  // 声明必须放在渲染内容之前：播放器在渲染阶段就要把自己的频谱注册进来。
  var frames = [];      // 每帧回调
  var resizers = [];    // 窗口尺寸变化回调

  /* 画布只在视口里才画：页面上有 6 块 canvas，滚到首屏时另外几块其实在画给没人看的地方。 */
  var canvasIO = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.__qhVis = en.isIntersecting; });
      }, { rootMargin: '160px' })
    : null;

  function watchCanvas(cv) {
    if (!cv) return cv;
    cv.__qhVis = true;                 // 观察器回调来之前先按可见处理
    if (canvasIO) canvasIO.observe(cv);
    return cv;
  }

  // 注册一个每帧回调，并让它跟着画布的可见性自动启停
  function animateCanvas(cv, draw) {
    if (!cv) return;
    watchCanvas(cv);
    frames.push(function () { if (cv.__qhVis !== false) draw(); });
  }

  /* ------------------------------------------------------------
     1. 社媒图标（自绘线性图标，不引用任何外部素材）
     ------------------------------------------------------------ */
  var ICONS = {
    bilibili: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="4"/><path d="M8 3l3 4M16 3l-3 4"/><path d="M9 12v2M15 12v2"/></svg>',
    xhs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5c-2-1.4-4.6-1.7-8-1v13c3.4-.7 6-.4 8 1 2-1.4 4.6-1.7 8-1v-13c-3.4-.7-6-.4-8 1z"/><path d="M12 6.5v13"/></svg>',
    weibo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5c0 3.9-3.6 7-8 7-1.1 0-2.2-.2-3.2-.6L5 20.5l1.2-3.2C4.8 15.9 4 13.8 4 11.5c0-3.9 3.6-7 8-7s8 3.1 8 7z"/><circle cx="9" cy="11.5" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="11.5" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="11.5" r=".9" fill="currentColor" stroke="none"/></svg>',
    netease: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 15.5V8.5l5-1v7"/><circle cx="8.8" cy="15.5" r="1.5"/><circle cx="13.8" cy="14.5" r="1.5"/></svg>',
    // NexusMods：折角方形 + N 形笔画
    nexusmods: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h13l3 3v13H7l-3-3z"/><path d="M9 16V8l6 8V8"/></svg>',
    github: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.52 2.87 8.35 6.84 9.7.5.09.68-.22.68-.48 0-.24-.01-.87-.01-1.7-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.9-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05.79-.22 1.63-.33 2.47-.33.84 0 1.68.11 2.47.33 1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.58.69.48A10.02 10.02 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>'
  };

  /* ------------------------------------------------------------
     2. 主题色（终端 theme 命令可切换）
     ------------------------------------------------------------ */
  var THEMES = ['cyan', 'violet', 'matrix', 'amber'];
  var THEME = { c1: '94,242,255', c2: '160,107,255', c3: '255,77,157' };

  function readTheme() {
    var cs = getComputedStyle(document.documentElement);
    THEME.c1 = cs.getPropertyValue('--c1-rgb').trim() || THEME.c1;
    THEME.c2 = cs.getPropertyValue('--c2-rgb').trim() || THEME.c2;
    THEME.c3 = cs.getPropertyValue('--c3-rgb').trim() || THEME.c3;
  }

  function setTheme(name) {
    if (THEMES.indexOf(name) < 0) return false;
    if (name === 'cyan') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', name);
    try { localStorage.setItem('qh_theme', name); } catch (e) { /* 无痕模式等场景会失败，忽略 */ }
    readTheme();
    // 通知订阅者（favicon、背景、画布等需要重画的东西）
    document.dispatchEvent(new CustomEvent('qh:theme', { detail: { name: name } }));
    return true;
  }

  try {
    var savedTheme = localStorage.getItem('qh_theme');
    if (savedTheme) setTheme(savedTheme); else readTheme();
  } catch (e) { readTheme(); }

  /* ------------------------------------------------------------
     2. 开机加载层（最前面执行，保证后面任何报错都不会卡住页面）
     ------------------------------------------------------------ */
  (function boot() {
    var box = $('#boot');
    if (!box) return;
    var fill = $('#bootFill'), text = $('#bootText');
    var p = 0;
    var close = function () { box.classList.add('done'); };

    /* 静态站没有任何异步加载，这根进度条是假的——它是个仪式，不是加载。
       每天打开都要白等半秒，对一个"打开就是为了搜索"的首页来说太贵。
       所以：只在第一次来时放完整动画，之后直接跳过；系统开了「减少动态效果」也跳过。
       注意不能把节点删掉：pager.js 在这之前已经拿到了它的引用，
       删掉后它永远等不到 .done，翻页会被 overlayOpen() 一直拦住。 */
    var seen = false;
    try { seen = localStorage.getItem('qh_boot_seen') === '1'; } catch (e) { seen = false; }
    if (seen || reduceMotion) {
      box.style.transition = 'none';
      close();
      return;
    }
    try { localStorage.setItem('qh_boot_seen', '1'); } catch (e) { /* 无痕模式下写不进去，下次照放 */ }

    var timer = setInterval(function () {
      p = Math.min(100, p + 22 + Math.random() * 22);
      if (fill) fill.style.width = p + '%';
      if (text) text.textContent = 'LOADING ' + Math.round(p) + '%';
      if (p >= 100) { clearInterval(timer); setTimeout(close, 120); }
    }, 90);

    // 兜底：无论发生什么，1.6 秒后一定关闭
    setTimeout(close, 1600);
  })();

  /* ------------------------------------------------------------
     3. 渲染内容（全部来自 js/config.js）
     ------------------------------------------------------------ */
  var NAME = CFG.name || 'QINHE';

  (function render() {
    var set = function (id, v) { var n = $('#' + id); if (n && v != null) n.textContent = v; };

    set('heroIntro', CFG.intro);
    set('idName', NAME);
    set('idCode', CFG.profile && CFG.profile.code);
    set('idStatus', CFG.profile && CFG.profile.status);
    set('idCity', CFG.city);
    set('footerCopy', CFG.footer);

    // 自我介绍
    var bio = $('#bio');
    if (bio && CFG.profile && CFG.profile.bio) {
      bio.innerHTML = '';   // index.html 里有一份给爬虫看的静态副本，先清掉再渲染
      CFG.profile.bio.forEach(function (line) {
        var p = el('p');
        p.innerHTML = rich(line);
        bio.appendChild(p);
      });
    }

    // 标签
    var tags = $('#tags');
    if (tags && CFG.profile && CFG.profile.tags) {
      tags.innerHTML = '';
      CFG.profile.tags.forEach(function (t) { tags.appendChild(el('span', 'tag', esc(t))); });
    }

    // 三大爱好卡片
    var wrap = $('#hobbyGrid');
    if (wrap && CFG.hobbies) {
      wrap.innerHTML = '';
      CFG.hobbies.forEach(function (h, i) {
        var art = el('article', 'hobby card');
        art.setAttribute('data-accent', h.id);
        art.setAttribute('data-reveal', '');
        art.setAttribute('data-tilt', '');
        art.style.setProperty('--d', (i * 90) + 'ms');

        var tagsHtml = (h.tags || []).map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
        var stat = h.stat || {};

        // 卡片外链按钮：支持 links（多个）和 link（单个，兼容旧配置）
        var linkItems = h.links || (h.link ? [h.link] : []);
        var linkHtml = linkItems.filter(function (l) { return l && l.url; }).map(function (l) {
          return '<a class="hobby-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
              '<span class="hobby-link-label">' + esc(l.label) + '</span>' +
              '<span class="hobby-link-hint">' + esc(l.hint || '') + '</span>' +
              '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">' +
                '<path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
              '</svg>' +
            '</a>';
        }).join('');

        // 图集入口：和 links 同一排样式，但它是按钮（打开灯箱）。
        // 一个爱好可以挂多个图集（比如「天际景色」和「天际角色」分开），并排两列
        var galleryButtons = (h.galleries || []).filter(function (g) {
          return g && g.images && g.images.length;
        }).map(function (g) {
          return '<button class="hobby-link hobby-gallery" type="button" data-gallery="' + esc(g.id) + '">' +
              '<span class="hobby-link-label">' + esc(g.label || '图集') + '</span>' +
              '<span class="hobby-link-hint">' + esc(g.hint || (g.images.length + ' 张')) + '</span>' +
              '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">' +
                '<rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
                '<circle cx="8.5" cy="10" r="1.4" fill="currentColor"/>' +
                '<path d="M4 17l5-4 4 3 3-2 4 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
              '</svg>' +
            '</button>';
        }).join('');
        var galleryHtml = galleryButtons ? '<div class="hobby-galleries">' + galleryButtons + '</div>' : '';

        art.innerHTML =
          '<div class="hobby-head">' +
            '<span class="hobby-no">' + esc(h.no) + '</span>' +
            '<div class="hobby-title"><h3>' + esc(h.title) + '</h3><em>' + esc(h.en) + '</em></div>' +
          '</div>' +
          '<div class="hobby-stage" data-stage="' + esc(h.id) + '">' +
            '<canvas></canvas>' +
            '<div class="stage-hud"><span></span><b></b></div>' +
          '</div>' +
          '<p class="hobby-desc">' + esc(h.desc) + '</p>' +
          '<div class="hobby-tags">' + tagsHtml + '</div>' +
          '<div class="hobby-foot"><span>' + esc(stat.label || '') + '</span><b>' + esc(stat.value || '') + '</b></div>' +
          linkHtml + galleryHtml;

        wrap.appendChild(art);
      });

      // 收藏集挂载位：放在三张卡片下方，独立整行。
      // 播放器结构 / 交互全部在 buildPlayer() 里，避免 render 函数过长。
      var panel = buildPlayer();
      if (panel) wrap.parentNode.insertBefore(panel, wrap.nextSibling);
    }

    // 社媒
    var soc = $('#socials');
    if (soc && CFG.socials) {
      soc.innerHTML = '';
      CFG.socials.forEach(function (s, i) {
        var a = el('a', 'social');
        a.href = s.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('data-reveal', '');
        a.style.setProperty('--d', (i * 60) + 'ms');
        a.innerHTML =
          '<span class="social-icon">' + (ICONS[s.id] || ICONS.link) + '</span>' +
          '<span class="social-body">' +
            '<div class="social-name">' + esc(s.name) + '</div>' +
            '<div class="social-handle">' + esc(s.handle) + '</div>' +
            '<div class="social-desc">' + esc(s.desc || '') + '</div>' +
          '</span>' +
          '<span class="social-arrow">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</span>';
        soc.appendChild(a);
      });
    }
  })();

  /* ------------------------------------------------------------
     3.6 联系入口
     config.contact.email 留空就整块不渲染——页面上不会出现一个假地址。
     ------------------------------------------------------------ */
  (function contact() {
    var host = $('#contact');
    if (!host) return;
    var c = CFG.contact || {};
    var mail = String(c.email || '').trim();
    if (!mail) return;

    host.innerHTML =
      '<div class="social" data-reveal>' +
        '<span class="social-icon">' + (ICONS.mail || ICONS.link) + '</span>' +
        '<a class="social-body" href="mailto:' + esc(mail) + '">' +
          '<span class="social-name">' + esc(c.label || '邮箱') + '</span>' +
          '<span class="social-handle">' + esc(mail) + '</span>' +
          '<span class="social-desc">' + esc(c.desc || '') + '</span>' +
        '</a>' +
        '<button class="social-copy" type="button" data-copy aria-label="复制邮箱地址">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' +
            '<rect x="9" y="9" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
            '<path d="M5 15V6a2 2 0 0 1 2-2h8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
          '</svg>' +
        '</button>' +
      '</div>';
    host.hidden = false;

    var btn = $('[data-copy]', host);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var done = function () { toast('已复制邮箱地址'); };
      var fail = function () {
        var ta = el('textarea');
        ta.value = mail;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败，请手动选中'); }
        document.body.removeChild(ta);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(done, fail);
      else fail();
    });
  })();

  /* ------------------------------------------------------------
     3.5 播放器
     ------------------------------------------------------------
     只播 audio/ 下自托管的曲目，不嵌任何第三方播放器。
     原生 <audio>（懒加载：真正要播时才挂 src）+ 可选 Web Audio 频谱 +
     Media Session。进度、音量、静音、随机、切歌全部可控，
     对外统一走 window.QH_PLAYER，命令面板和快捷键都调它。
     ------------------------------------------------------------ */
  function buildPlayer() {
    var mc = CFG.musicCollection || {};
    var tracks = (mc.localTracks || []).slice();
    var hasTracks = tracks.length > 0;

    var ICO = {
      play: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>',
      pause: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5h3.2v14H8zM12.8 5H16v14h-3.2z" fill="currentColor"/></svg>',
      prev: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5v14M19 5.5l-9 6.5 9 6.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      next: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M17 5v14M5 5.5l9 6.5-9 6.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      vol: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 9v6h3l4 3V6L7 9H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      mute: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 9v6h3l4 3V6L7 9H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 10l4 4M20 10l-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
      shuffle: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      music: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="16.5" cy="16" r="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'
    };

    var GLYPH = {
      moon: '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M20.6 13.3A8.6 8.6 0 1 1 10.7 3.4a7 7 0 0 0 9.9 9.9z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      star: '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M12 2.8l2.2 6.3 6.6.2-5.3 4 2 6.4L12 16l-5.5 3.7 2-6.4-5.3-4 6.6-.2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
      mist: '<svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M3 8.5h18M5 12.5h14M7 16.5h10M9.5 20.5h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
    };

    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var fmt = function (s) {
      s = Math.max(0, Math.round(s || 0));
      return Math.floor(s / 60) + ':' + pad2(s % 60);
    };

    var panel = el('div', 'collection card');
    panel.setAttribute('data-reveal', '');

    var header =
      '<div class="collection-head">' +
        '<span class="collection-badge">' + esc(mc.badge || 'PLAYLIST') + '</span>' +
        '<span class="collection-title">' + esc(mc.title || '我的歌单') + '</span>' +
        '<em class="collection-src" data-src>' + (hasTracks ? tracks.length + ' 首 · 自托管' : '待添加曲目') + '</em>' +
      '</div>';

    if (!hasTracks) {
      panel.innerHTML = header +
        '<div class="player-empty">' +
          '<div class="player-empty-mark">' + ICO.music + '</div>' +
          '<h3>还没有曲目</h3>' +
          '<p>把 mp3 放进 <code>audio/</code>，然后在 <code>js/config.js</code> 的 <code>localTracks</code> 里加一条：</p>' +
          '<pre><code>{ title: "歌名", artist: "歌手", src: "audio/song.mp3" }</code></pre>' +
          '<p class="player-empty-hint">时长会自动读取；封面可选，填 <code>cover: "audio/covers/song.jpg"</code>。</p>' +
        '</div>';
      return panel;
    }

    panel.innerHTML = header +
      '<div class="player-body">' +
        '<div class="np">' +
          '<div class="np-glow" aria-hidden="true"><img data-glow alt=""></div>' +
          '<div class="np-cover" data-cover aria-hidden="true">' +
            '<span class="np-glyph">' + GLYPH.moon + '</span>' +
            '<img class="np-art" data-art alt="" hidden>' +
            '<i class="np-ring"></i><i class="np-ring np-ring-2"></i>' +
          '</div>' +
          '<div class="np-main">' +
            '<div class="np-kicker"><i class="np-live"></i><span data-state>READY</span> · 本站曲目</div>' +
            '<h3 class="np-title" data-title>—</h3>' +
            '<p class="np-meta" data-meta>—</p>' +
            '<div class="np-track" data-seek role="slider" tabindex="0" aria-label="播放进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
              '<i class="np-fill" data-fill></i><i class="np-knob" data-knob></i>' +
            '</div>' +
            '<div class="np-time"><span data-cur>0:00</span><span data-dur>0:00</span></div>' +
            '<div class="np-controls">' +
              '<button class="np-btn" type="button" data-prev aria-label="上一首">' + ICO.prev + '</button>' +
              '<button class="np-btn np-play" type="button" data-play aria-label="播放">' + ICO.play + '</button>' +
              '<button class="np-btn" type="button" data-next aria-label="下一首">' + ICO.next + '</button>' +
              '<button class="np-btn np-btn-sm" type="button" data-shuffle aria-label="随机播放" aria-pressed="false">' + ICO.shuffle + '</button>' +
              '<div class="np-vol">' +
                '<button class="np-btn np-btn-sm" type="button" data-mute aria-label="静音" title="静音 (M)">' + ICO.vol + '</button>' +
                '<div class="np-vol-track" data-vol role="slider" tabindex="0" aria-label="音量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="80"><i data-volfill></i></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="np-side" aria-hidden="true">' +
            '<canvas class="np-bars" data-vis></canvas>' +
            '<div class="np-side-hud"><span data-vislabel>STANDBY</span><b data-pos>01 / ' + pad2(tracks.length) + '</b></div>' +
          '</div>' +
          '<audio data-audio preload="none"></audio>' +
        '</div>' +
        '<ol class="track-list" data-local-list>' +
          tracks.map(function (t, i) {
            var thumb = t.cover
              ? '<img src="' + esc(t.cover) + '" alt="" loading="lazy">'
              : (GLYPH[t.glyph] || GLYPH.moon);
            return '<li class="track-row" data-i="' + i + '" tabindex="0" style="--track-hue:' + (t.hue || 190) + '">' +
              '<span class="track-index"><span class="track-no">' + pad2(i + 1) + '</span>' +
                '<span class="track-eq" aria-hidden="true"><i></i><i></i><i></i></span></span>' +
              '<span class="track-thumb" aria-hidden="true">' + thumb + '</span>' +
              '<span class="track-name">' + esc(t.title || '未命名') + '<em>' + esc(t.en || '') + '</em></span>' +
              '<span class="track-artist">' + esc(t.artist || t.key || '') + '</span>' +
              '<span class="track-album">' + esc(t.album || '') + '</span>' +
              '<span class="track-dur">' + (t.duration ? fmt(t.duration) : '--:--') + '</span>' +
              '<button class="track-play" type="button" tabindex="-1" aria-hidden="true">' + ICO.play + '</button>' +
            '</li>';
          }).join('') +
        '</ol>' +
        '<p class="np-note">音频全部自托管在 <code>audio/</code>，不依赖任何第三方音源；换歌只需替换文件并改 <code>config.js</code> 里的条目。</p>' +
      '</div>';

    /* ---------- 播放器状态 ---------- */
    var audio = $('[data-audio]', panel);
    var titleEl = $('[data-title]', panel);
    var metaEl = $('[data-meta]', panel);
    var coverEl = $('.np-cover', panel);
    var glyphEl = $('.np-glyph', panel);
    var artEl = $('[data-art]', panel);
    var playBtn = $('[data-play]', panel);
    var prevBtn = $('[data-prev]', panel);
    var nextBtn = $('[data-next]', panel);
    var muteBtn = $('[data-mute]', panel);
    var seek = $('[data-seek]', panel);
    var fill = $('[data-fill]', panel);
    var knob = $('[data-knob]', panel);
    var curEl = $('[data-cur]', panel);
    var durEl = $('[data-dur]', panel);
    var volTrack = $('[data-vol]', panel);
    var volFill = $('[data-volfill]', panel);
    var vis = $('[data-vis]', panel);
    var visCtx = vis ? vis.getContext('2d') : null;
    var stateEl = $('[data-state]', panel);
    var glowImg = $('[data-glow]', panel);
    var glowEl = glowImg ? glowImg.parentNode : null;
    var visLabel = $('[data-vislabel]', panel);
    var posEl = $('[data-pos]', panel);
    var shuffleBtn = $('[data-shuffle]', panel);
    var srcEl = $('[data-src]', panel);

    var curIdx = 0, isPlaying = false, dragging = false, volDragging = false, lastSeekAt = 0;
    var actx = null, analyser = null, freq = null;
    var bars = [];                 // 频谱柱的平滑高度（0~1）
    var shuffle = false;
    var DEFAULT_VOL = 0.25;        // 默认音量 25%，够听又不炸耳
    var lastVol = DEFAULT_VOL;
    var vol = DEFAULT_VOL;
    var loadedIdx = -1;            // <audio> 当前真正挂着的是哪一首（-1 = 还没挂）

    /* 真正的懒加载入口：只有这一刻才把 src 交给 <audio>。
       audio/ 有几十 MB，首屏为了显示歌名去请求音频文件是纯浪费。 */
    function ensureSrc() {
      if (!audio || !hasTracks) return;
      if (loadedIdx === curIdx) return;
      var t = tracks[curIdx];
      if (!t || !t.src) return;
      audio.src = t.src;
      loadedIdx = curIdx;
      audio.load();
    }

    /* 能不能把 <audio> 接进 Web Audio 拿真实频谱？
       Chrome 把 file:// 下的本地音频当跨域：一旦 createMediaElementSource()，
       节点就只输出静音，而且不可逆——这个 <audio> 从此再也发不出声音。
       所以必须先判断再决定接不接，不能先接了再检测。
       不满足条件时 <audio> 走原生直出，声音一定能响，频谱用模拟的。 */
    var webAudioSafe = (function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !tracks.length) return false;
      if (location.protocol === 'file:') return false;
      /* 手机上不接 Web Audio：iOS/Android 的音频上下文会被来电、锁屏、系统音频焦点
         打断，一旦 createMediaElementSource 之后再挂起，<audio> 就变成哑的。
         手机上直接让 <audio> 原生出声，频谱退回模拟柱（观感差别很小）。 */
      var ua = navigator.userAgent || '';
      var touchy = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
      if (touchy && /iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return false;
      try {
        return tracks.every(function (t) {
          return !t.src || new URL(t.src, location.href).origin === location.origin;
        });
      } catch (e) { return false; }
    })();
    try {
      var savedVol = parseFloat(localStorage.getItem('qh_vol'));
      /* 老版本默认是 80%：没手动改过的人跟着新版一起落到 25%，改过的保留原值 */
      if (parseFloat(localStorage.getItem('qh_vol_v2')) !== 1) {
        if (!isNaN(savedVol) && Math.abs(savedVol - 0.8) < 0.001) savedVol = DEFAULT_VOL;
        localStorage.setItem('qh_vol_v2', '1');
      }
      if (!isNaN(savedVol)) vol = Math.max(0, Math.min(1, savedVol));
      shuffle = localStorage.getItem('qh_shuffle') === '1';
    } catch (e) { /* ignore */ }
    lastVol = vol || DEFAULT_VOL;
    if (audio) audio.volume = vol;

    if (artEl) {
      artEl.addEventListener('error', function () {
        artEl.hidden = true;
        if (coverEl) coverEl.classList.remove('has-art');
      });
    }

    function initAnalyser() {
      // 不安全就不接：宁可没有真实频谱，也不能让 <audio> 变哑
      if (actx || !audio || !webAudioSafe) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        actx = new AC();
        var src = actx.createMediaElementSource(audio);
        analyser = actx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.78;
        freq = new Uint8Array(analyser.frequencyBinCount);
        src.connect(analyser);
        analyser.connect(actx.destination);
      } catch (e) { actx = null; analyser = null; }
    }

    /* 右侧频谱柱：
       · 正常情况读 analyser 的真实频谱（对数取样，低频不至于挤成一坨）
       · 待机时是一组缓慢起伏的假柱，像设备通着电在待命
       · 用 file:// 直接双击打开时，浏览器把本地音频当跨域，analyser 只会
         返回全 0。连续检测到静默就自动切到「跟随播放进度的模拟频谱」，
         保证任何打开方式下都有画面。部署到 HTTP 后会自动用回真实数据。
       · 由主循环驱动（push 进 frames[]），不自己开 rAF。
       柱子上下镜像，中间一条基线 —— 呼应封面的唱片环 */
    var silentFrames = 0, synthMode = false, synthTick = 0;
    var visGrad = null, visGradKey = '';

    function drawVis() {
      if (!vis || !visCtx) return;
      var d = Math.min(window.devicePixelRatio || 1, 2);
      var W = vis.clientWidth, H = vis.clientHeight;
      if (!W || !H) return;
      if (vis.width !== Math.round(W * d) || vis.height !== Math.round(H * d)) {
        vis.width = W * d; vis.height = H * d;
        visCtx.setTransform(d, 0, 0, d, 0, 0);
      }
      visCtx.clearRect(0, 0, W, H);

      var live = !!(analyser && isPlaying && freq);
      if (live) {
        analyser.getByteFrequencyData(freq);
        // 取前 64 个频点判断是否真的在出声
        var peak = 0;
        for (var k = 0; k < 64; k++) { if (freq[k] > peak) peak = freq[k]; }
        if (peak === 0) { if (++silentFrames > 24) synthMode = true; }
        else { silentFrames = 0; synthMode = false; }
      }

      var N = 28;
      var gap = 3, bw = Math.max(1.5, (W - gap * (N - 1)) / N);
      var mid = H * 0.5, amp = H * 0.44;
      var now = Date.now() / 1000;
      var i, target, h, x, y;

      // 渐变按尺寸 + 主题缓存：每帧新建一个 createLinearGradient 是白给的分配开销
      var gradKey = W + 'x' + H + '|' + THEME.c1 + '|' + THEME.c2;
      if (!visGrad || visGradKey !== gradKey) {
        visGrad = visCtx.createLinearGradient(0, mid - amp, 0, mid + amp);
        visGrad.addColorStop(0, 'rgba(' + THEME.c2 + ',0.85)');
        visGrad.addColorStop(0.5, 'rgba(' + THEME.c1 + ',0.95)');
        visGrad.addColorStop(1, 'rgba(' + THEME.c2 + ',0.85)');
        visGradKey = gradKey;
      }
      var grad = visGrad;

      synthTick++;
      for (i = 0; i < N; i++) {
        if (live && !synthMode) {
          // 对数映射：把 0~400 采样点摊到 N 根柱子上
          var bin = Math.floor(Math.pow(i / (N - 1), 1.9) * 380);
          target = Math.pow(freq[Math.min(freq.length - 1, bin)] / 255, 0.85);
        } else if (isPlaying) {
          // 模拟频谱：低频厚、高频薄，叠三层不同速度的波，像在放一段真音乐
          var tilt = 1 - (i / (N - 1)) * 0.62;
          var beat = 0.5 + 0.5 * Math.sin(now * 5.2);
          target = tilt * (0.34 + 0.3 * beat * Math.sin(i * 0.31 + now * 2.4)
                  + 0.2 * Math.sin(now * 7.1 + i * 0.83)
                  + 0.14 * Math.random());
          target = Math.max(0.05, Math.min(1, target));
        } else {
          /* 待机不是躺平：柱子铺到中段、整体慢慢呼吸，
             否则右侧频谱区上半截是一大片空。 */
          var idleBreath = 0.5 + 0.5 * Math.sin(now * 0.55);
          target = (0.26 + 0.22 * idleBreath)
                 + 0.1 * Math.sin(i * 0.42 + now * 0.9)
                 + 0.05 * Math.sin(i * 0.9 - now * 0.7);
          target = Math.max(0.07, Math.min(0.88, target));
        }
        var ease = (live && !synthMode) ? 0.34 : (isPlaying ? 0.2 : 0.08);
        bars[i] = bars[i] == null ? target : bars[i] + (target - bars[i]) * ease;
        h = Math.max(1.5, bars[i] * amp);
        x = i * (bw + gap);
        y = mid - h;
        visCtx.fillStyle = grad;
        visCtx.fillRect(x, y, bw, h * 2);
      }

      // 基线
      visCtx.fillStyle = 'rgba(255,255,255,.10)';
      visCtx.fillRect(0, mid - 0.5, W, 1);
    }

    function setShuffle(on) {
      shuffle = !!on;
      if (shuffleBtn) {
        shuffleBtn.classList.toggle('is-on', shuffle);
        shuffleBtn.setAttribute('aria-pressed', shuffle ? 'true' : 'false');
      }
      try { localStorage.setItem('qh_shuffle', shuffle ? '1' : '0'); } catch (e) { /* ignore */ }
    }

    // 随机播放：换一首不重复的（列表只有一首时直接重播）
    function nextIndex(step) {
      if (!shuffle || tracks.length < 2) return curIdx + step;
      var n;
      do { n = Math.floor(Math.random() * tracks.length); } while (n === curIdx);
      return n;
    }

    function setPlayIcon(on) {
      isPlaying = on;
      if (playBtn) {
        playBtn.innerHTML = on ? ICO.pause : ICO.play;
        playBtn.setAttribute('aria-label', on ? '暂停' : '播放');
        playBtn.classList.toggle('is-on', on);
      }
      if (stateEl) {
        stateEl.textContent = on ? 'NOW PLAYING' : (audio && audio.currentTime > 0.2 ? 'PAUSED' : 'READY');
      }
      panel.classList.toggle('is-playing', on);
      if (visLabel) visLabel.textContent = on ? 'LIVE SPECTRUM' : 'STANDBY';
      // 频谱平时由主循环驱动；这里补一帧，保证「减少动态效果」下状态切换也有画面
      drawVis();
      // 通知外部（导航栏迷你播放条、favicon 等）
      document.dispatchEvent(new CustomEvent('qh:player-state', {
        detail: { playing: on, title: titleEl ? titleEl.textContent : '', index: curIdx }
      }));
    }

    function updateProgress() {
      if (!audio) return;
      var d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (tracks[curIdx] && tracks[curIdx].duration) || 0;
      var c = audio.currentTime || 0;
      var p = d ? Math.min(1, c / d) : 0;
      if (fill) fill.style.width = (p * 100) + '%';
      if (knob) knob.style.left = (p * 100) + '%';
      if (curEl) curEl.textContent = fmt(c);
      if (durEl && d) durEl.textContent = fmt(d);
      if (seek) seek.setAttribute('aria-valuenow', Math.round(p * 100));
    }

    function updateMediaSession(t) {
      if (!('mediaSession' in navigator) || !window.MediaMetadata) return;
      try {
        var info = {
          title: t.title || '未命名',
          artist: t.artist || 'QINHE',
          album: t.album || (mc.title || '我的歌单')
        };
        if (t.cover) info.artwork = [{ src: t.cover }];
        navigator.mediaSession.metadata = new window.MediaMetadata(info);
        navigator.mediaSession.setActionHandler('play', play);
        navigator.mediaSession.setActionHandler('pause', pause);
        navigator.mediaSession.setActionHandler('previoustrack', function () { setTrack(curIdx - 1, true); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { setTrack(nextIndex(1), true); });
        navigator.mediaSession.setActionHandler('seekto', function (d) {
          if (d && d.seekTime != null && audio) audio.currentTime = d.seekTime;
        });
      } catch (e) { /* 某些浏览器不支持部分 action，忽略 */ }
    }

    function setTrack(i, autoplay) {
      if (!hasTracks || !audio) return;
      curIdx = ((i % tracks.length) + tracks.length) % tracks.length;
      var t = tracks[curIdx];

      /* 懒加载：audio/ 目录有几十 MB，首屏不该为了显示歌名去碰音频文件。
         只有真正要播时才把 src 交给 <audio>；切歌但不播时把上一首的 src 摘掉，
         免得浏览器继续在后台缓冲。UI 需要的时长优先用 config 里的 duration。 */
      if (autoplay) {
        ensureSrc();
      } else if (loadedIdx !== curIdx && loadedIdx !== -1) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        loadedIdx = -1;
      }

      if (titleEl) titleEl.textContent = t.title || '未命名';
      if (metaEl) {
        var meta = [t.artist, t.album, t.key, t.bpm ? t.bpm + ' BPM' : ''].filter(Boolean).join(' · ');
        metaEl.textContent = meta || '本站音频';
      }
      if (durEl) durEl.textContent = t.duration ? fmt(t.duration) : '--:--';
      if (curEl) curEl.textContent = '0:00';
      if (fill) fill.style.width = '0%';
      if (knob) knob.style.left = '0%';
      if (coverEl) coverEl.style.setProperty('--track-hue', t.hue || 190);
      if (artEl) {
        if (t.cover) {
          artEl.src = t.cover;
          artEl.hidden = false;
          if (coverEl) coverEl.classList.add('has-art');
        } else {
          artEl.hidden = true;
          artEl.removeAttribute('src');
          if (coverEl) coverEl.classList.remove('has-art');
        }
      }
      // 环境光：同一张封面放大虚化后垫在舞台后面，颜色跟着歌走
      if (glowEl && glowImg) {
        if (t.cover) { glowImg.src = t.cover; glowEl.classList.add('is-on'); }
        else { glowImg.removeAttribute('src'); glowEl.classList.remove('is-on'); }
      }
      if (glyphEl) glyphEl.innerHTML = GLYPH[t.glyph] || GLYPH.moon;
      if (posEl) posEl.textContent = pad2(curIdx + 1) + ' / ' + pad2(tracks.length);
      $$('.track-row', panel).forEach(function (row, idx) {
        row.classList.toggle('is-active', idx === curIdx);
      });
      updateMediaSession(t);
      if (autoplay) play();
    }

    function play() {
      if (!audio) return;
      // 首播时 <audio> 还没有 src（懒加载），这里补挂；不要走 setTrack(false)，那会反向把 src 摘掉
      ensureSrc();
      initAnalyser();
      if (actx && actx.state === 'suspended') actx.resume();
      document.dispatchEvent(new CustomEvent('qh:player-play'));
      var p = audio.play();
      if (p && p.catch) p.catch(function () {
        setPlayIcon(false);
        if (typeof toast === 'function') toast('浏览器拦下了这次播放，再点一下播放键试试');
      });
    }

    function pause() { if (audio) audio.pause(); }

    function seekTo(clientX, commit) {
      if (!seek || !audio) return;
      var r = seek.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      var d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (tracks[curIdx] && tracks[curIdx].duration) || 0;
      // 拖动中每帧改 currentTime 会把音频拖卡：限制到 ~15 次/秒，松手时精确落点
      if (d) {
        var now = Date.now();
        if (commit || now - lastSeekAt > 60) { audio.currentTime = p * d; lastSeekAt = now; }
      }
      if (fill) fill.style.width = (p * 100) + '%';
      if (knob) knob.style.left = (p * 100) + '%';
      if (curEl) curEl.textContent = fmt(p * d);
      if (seek) seek.setAttribute('aria-valuenow', Math.round(p * 100));
    }

    function setVol(v, save) {
      vol = Math.max(0, Math.min(1, v));
      if (audio) { audio.volume = vol; audio.muted = false; }
      if (volFill) volFill.style.width = (vol * 100) + '%';
      if (muteBtn) muteBtn.innerHTML = vol === 0 ? ICO.mute : ICO.vol;
      if (volTrack) volTrack.setAttribute('aria-valuenow', Math.round(vol * 100));
      if (vol > 0) lastVol = vol;
      if (save !== false) {
        try { localStorage.setItem('qh_vol', vol.toFixed(2)); } catch (e) { /* ignore */ }
      }
    }

    // 横滑条：从左往右算
    function volFromX(clientX) {
      if (!volTrack) return;
      var r = volTrack.getBoundingClientRect();
      setVol((clientX - r.left) / r.width);
    }

    // 用户只填 title/artist/src 时，时长在后台逐个读取元数据补上
    function hydrateDurations() {
      var pending = [];
      tracks.forEach(function (t, i) { if (!t.duration) pending.push(i); });
      var syncMeta = function () {
        var total = 0;
        tracks.forEach(function (t) { total += t.duration || 0; });
        if (srcEl && hasTracks) {
          srcEl.textContent = tracks.length + ' 首 · ' + fmt(total) + ' · 自托管';
        }
      };
      syncMeta();
      if (!pending.length) return;
      var p = 0;
      function next() {
        if (p >= pending.length) return;
        var idx = pending[p++];
        var probe = new Audio();
        var done = false;
        probe.preload = 'metadata';
        var finish = function () {
          if (done) return;
          done = true;
          probe.src = '';
          next();
        };
        probe.addEventListener('loadedmetadata', function () {
          if (isFinite(probe.duration) && probe.duration > 0) {
            tracks[idx].duration = Math.round(probe.duration);
            var row = $$('.track-row', panel)[idx];
            if (row) { var d = $('.track-dur', row); if (d) d.textContent = fmt(tracks[idx].duration); }
            if (idx === curIdx && durEl) durEl.textContent = fmt(tracks[idx].duration);
            syncMeta();
          }
          finish();
        });
        probe.addEventListener('error', finish);
        probe.src = tracks[idx].src;
      }
      next();
    }

    if (audio) {
      setTrack(0, false);
      setVol(vol, false);

      playBtn.addEventListener('click', function () { isPlaying ? pause() : play(); });
      prevBtn.addEventListener('click', function () {
        if (audio.currentTime > 3) { audio.currentTime = 0; updateProgress(); }
        else setTrack(curIdx - 1, true);
      });
      nextBtn.addEventListener('click', function () { setTrack(nextIndex(1), true); });
      if (shuffleBtn) {
        shuffleBtn.addEventListener('click', function () { setShuffle(!shuffle); });
        setShuffle(shuffle);
      }

      muteBtn.addEventListener('click', function () {
        if (vol > 0) setVol(0); else setVol(lastVol || DEFAULT_VOL);
      });

      $$('.track-row', panel).forEach(function (row) {
        var playRow = function () {
          setTrack(parseInt(row.getAttribute('data-i'), 10), true);
        };
        row.addEventListener('click', playRow);
        row.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playRow(); }
        });
      });

      var seekRaf = 0, seekX = 0;
      seek.addEventListener('pointerdown', function (e) {
        dragging = true;
        seek.classList.add('is-dragging');   // 拖动期间关掉补间，手柄才跟手
        try { seek.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        seekX = e.clientX;
        seekTo(seekX, true);
        e.preventDefault();
      });
      // pointermove 可能比屏幕刷新还密，按帧合并：一帧最多算一次
      seek.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        seekX = e.clientX;
        if (!seekRaf) seekRaf = requestAnimationFrame(function () {
          seekRaf = 0;
          if (dragging) seekTo(seekX);
        });
      });
      var endSeek = function (e) {
        dragging = false;
        seek.classList.remove('is-dragging');
        if (seekRaf) { cancelAnimationFrame(seekRaf); seekRaf = 0; }
        try { seek.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      seek.addEventListener('pointerup', function (e) { seekTo(seekX, true); endSeek(e); });
      seek.addEventListener('pointercancel', endSeek);
      seek.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        var d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        audio.currentTime = Math.max(0, Math.min(d, audio.currentTime + (e.key === 'ArrowRight' ? 5 : -5)));
        updateProgress();
      });

      var volRaf = 0, volX = 0;
      volTrack.addEventListener('pointerdown', function (e) {
        volDragging = true;
        volTrack.classList.add('is-dragging');
        try { volTrack.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        volX = e.clientX;
        volFromX(volX);
        e.preventDefault();
      });
      volTrack.addEventListener('pointermove', function (e) {
        if (!volDragging) return;
        volX = e.clientX;
        if (!volRaf) volRaf = requestAnimationFrame(function () {
          volRaf = 0;
          if (volDragging) volFromX(volX);
        });
      });
      // 键盘也能调：↑/↓ 5%，Home/End 到头
      volTrack.addEventListener('keydown', function (e) {
        var v;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') v = vol + 0.05;
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') v = vol - 0.05;
        else if (e.key === 'Home') v = 0;
        else if (e.key === 'End') v = 1;
        else return;
        e.preventDefault();
        setVol(v);
      });
      var endVol = function (e) {
        volDragging = false;
        volTrack.classList.remove('is-dragging');
        if (volRaf) { cancelAnimationFrame(volRaf); volRaf = 0; }
        try { volTrack.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      volTrack.addEventListener('pointerup', endVol);
      volTrack.addEventListener('pointercancel', endVol);

      audio.addEventListener('play', function () { setPlayIcon(true); });
      audio.addEventListener('pause', function () { setPlayIcon(false); });
      audio.addEventListener('timeupdate', updateProgress);
      audio.addEventListener('loadedmetadata', function () {
        if (isFinite(audio.duration) && audio.duration > 0) {
          tracks[curIdx].duration = Math.round(audio.duration);
          var row = $$('.track-row', panel)[curIdx];
          if (row) { var d = $('.track-dur', row); if (d) d.textContent = fmt(tracks[curIdx].duration); }
        }
        updateProgress();
      });
      audio.addEventListener('ended', function () { setTrack(nextIndex(1), true); });
      audio.addEventListener('error', function () {
        if (metaEl) metaEl.textContent = '音频加载失败 · 检查 audio/ 目录';
      });

      document.addEventListener('qh:ambient-play', function () {
        if (isPlaying) audio.pause();
      });

      // 面板此刻还没插进文档，clientWidth 是 0，所以「减少动态效果」下要等下一帧再画一次
      if (reduceMotion) requestAnimationFrame(drawVis); else animateCanvas(vis, drawVis);
      hydrateDurations();

      /* 对外接口：命令面板和快捷键靠它驱动播放器。
         放在这里而不是用 DOM 选择器去点按钮，是为了让命令面板和按钮走同一条路径，
         状态不会分叉。 */
      window.QH_PLAYER = {
        play: play,
        pause: pause,
        toggle: function () { isPlaying ? pause() : play(); },
        next: function () { setTrack(nextIndex(1), true); },
        prev: function () {
          if (audio.currentTime > 3) { audio.currentTime = 0; updateProgress(); }
          else setTrack(curIdx - 1, true);
        },
        playIndex: function (i) { setTrack(i, true); },
        mute: function () { if (vol > 0) setVol(0); else setVol(lastVol || DEFAULT_VOL); },
        setVolume: function (v) { setVol(v); },
        seekTo: function (p) {
          var d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
          if (!d) return;
          audio.currentTime = Math.max(0, Math.min(d, d * p));
          updateProgress();
        },
        hasAnalyser: function () { return !!analyser; },
        info: function () {
          return {
            playing: isPlaying, index: curIdx, total: tracks.length,
            title: tracks[curIdx] ? tracks[curIdx].title : '',
            artist: tracks[curIdx] ? tracks[curIdx].artist : '',
            volume: vol, shuffle: shuffle,
            current: audio.currentTime || 0,
            duration: isFinite(audio.duration) ? audio.duration : 0
          };
        }
      };
    }

    return panel;
  }

  /* ------------------------------------------------------------
     4. 背景：缓慢漂移的粒子纹理
     刻意做得很淡、很慢——背景只负责给页面一点呼吸感，不该抢内容的注意力。
     鼠标靠近时会轻轻推开粒子、连线变亮，是唯一一处跟指针互动的地方。
     ------------------------------------------------------------ */
  (function background() {
    var cv = $('#bg');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, pts = [];
    var mx = -999, my = -999;          // 指针位置
    var R = 150, R2 = R * R;           // 鼠标影响半径

    function resize() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.max(14, Math.min(32, Math.round(W * H / 48000)));
      pts = [];
      for (var i = 0; i < n; i++) {
        pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.16, vy: (Math.random() - 0.5) * 0.16,
          r: Math.random() * 0.9 + 0.5,
          push: 0
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      var i, j, p, q, dx, dy, d2;

      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        // 鼠标靠近时轻轻推开粒子，离开后由"推力衰减"带回原速
        dx = p.x - mx; dy = p.y - my; d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          var f = (1 - d2 / R2) * 0.55;
          var len = Math.sqrt(d2);
          p.x += dx / len * f; p.y += dy / len * f;
          p.push = Math.min(1, p.push + 0.08);
        } else if (p.push > 0) {
          p.push = Math.max(0, p.push - 0.012);
        }
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }

      /* 连线：同一条线按透明度分档，最后每档只 stroke 一次。
         之前是每条线单独设置 strokeStyle + beginPath + stroke，
         40 个粒子就是 ~780 次调用，一帧下来足够把帧率拖到 10 帧。 */
      ctx.lineWidth = 1;
      var BUCKETS = 8, bk;
      var paths = [];
      for (bk = 0; bk < BUCKETS; bk++) paths.push(null);
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        for (j = i + 1; j < pts.length; j++) {
          q = pts[j];
          dx = p.x - q.x; dy = p.y - q.y; d2 = dx * dx + dy * dy;
          if (d2 >= 14400) continue;
          // 被鼠标拨动过的粒子连线更亮一点，像被"唤醒"
          var boost = 1 + Math.max(p.push, q.push) * 1.4;
          var a = Math.min(0.2, (1 - d2 / 14400) * 0.06 * boost);
          var bi = Math.min(BUCKETS - 1, Math.floor(a / 0.2 * BUCKETS));
          var path = paths[bi] || (paths[bi] = new Path2D());
          path.moveTo(p.x, p.y);
          path.lineTo(q.x, q.y);
        }
      }
      for (bk = 0; bk < BUCKETS; bk++) {
        if (!paths[bk]) continue;
        ctx.strokeStyle = 'rgba(' + THEME.c1 + ',' + (((bk + 0.5) / BUCKETS) * 0.2).toFixed(3) + ')';
        ctx.stroke(paths[bk]);
      }

      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        ctx.fillStyle = 'rgba(' + THEME.c1 + ',' + (0.34 + p.push * 0.5).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + p.push * 0.9, 0, 6.2832); ctx.fill();
      }

      // 指针与邻近粒子之间连一条细线：给背景一个明确的"我在响应你"
      if (mx > -100) {
        for (i = 0; i < pts.length; i++) {
          p = pts[i];
          dx = p.x - mx; dy = p.y - my; d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            ctx.strokeStyle = 'rgba(' + THEME.c2 + ',' + ((1 - d2 / R2) * 0.13).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
        }
      }
    }

    if (isFinePointer) {
      // pointermove：滑块按住时会掐掉兼容性 mousemove，背景粒子也跟着停
      window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
      document.addEventListener('mouseleave', function () { mx = -999; my = -999; });
    }

    window.addEventListener('resize', resize);
    resize();
    if (!reduceMotion) frames.push(draw); else draw();
  })();

  /* ------------------------------------------------------------
     5. 主循环：统一一个 rAF 驱动所有画布，避免各自开循环
     ------------------------------------------------------------ */
  (function loop() {
    function tick(now) {
      for (var i = 0; i < frames.length; i++) frames[i](now);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* ------------------------------------------------------------
     6. 导航栏时钟
     ------------------------------------------------------------ */
  (function clock() {
    var el = $('#clock');
    if (!el) return;
    var pad = function (v) { return (v < 10 ? '0' : '') + v; };
    function tick() {
      var d = new Date();
      el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    tick(); setInterval(tick, 1000);
  })();

  /* ------------------------------------------------------------
     6.5 标题逐字入场
     把 QINHE 拆成单字母，各自上浮 + 翻正 + 由模糊到清晰。
     动画结束后把字母的 transform 收掉，避免影响后续 hover 和文字选中。
     ------------------------------------------------------------ */
  (function heroTitle() {
    var title = $('#heroTitle');
    if (!title) return;
    var main = $('.hero-title-main', title);
    if (!main) return;
    var text = main.textContent || '';

    if (reduceMotion || !text) { title.classList.add('is-in', 'is-done'); return; }

    // 拆字：每个字母一个 span，延迟逐个递增
    main.textContent = '';
    main.classList.add('is-split');
    var chars = [];
    for (var i = 0; i < text.length; i++) {
      var c = el('span', 'hero-char');
      c.textContent = text[i];
      c.style.setProperty('--cd', (220 + i * 85) + 'ms');
      main.appendChild(c);
      chars.push(c);
    }

    // 等开机层收掉再触发，否则动画被遮住白跑
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { title.classList.add('is-in'); });
      });
      var total = 220 + chars.length * 85 + 1000;
      setTimeout(function () { title.classList.add('is-done'); }, total);
    };

    if (document.readyState === 'complete') setTimeout(start, 380);
    else window.addEventListener('load', function () { setTimeout(start, 380); });
    setTimeout(start, 2400);   // 兜底：无论怎样都要播
  })();

  /* ------------------------------------------------------------
     6.6 滚动视差
     首屏的轨道装置、镂空序号、极光以不同速率位移，滚起来有前后层次。
     全部用 transform，不触发重排；位移量有上限，不会跑偏。
     分页之后 window 不再滚动，位移量改从"当前这一页自己的 scrollTop"取。
     ------------------------------------------------------------ */
  (function parallax() {
    if (reduceMotion) return;
    var orbit = $('.hero-orbit');
    var ghosts = $$('.section-ghost');
    var aurora = $$('.au');
    var hero = $('.hero');
    var sy = 0, ticking = false;

    function page() { return document.querySelector('.page.is-active'); }

    function apply() {
      ticking = false;
      var vh = window.innerHeight || 1;

      // 轨道装置：比页面滚得慢一点，停在原地"多看一会儿"
      if (orbit && hero) {
        var inHero = sy < vh * 1.2;
        orbit.style.transform = inHero ? 'translate3d(0,' + (sy * 0.28).toFixed(1) + 'px,0)' : '';
      }

      // 镂空序号：各自按所在区块的位置做反向位移
      for (var i = 0; i < ghosts.length; i++) {
        var g = ghosts[i], head = g.parentNode;
        if (!head) continue;
        var r = head.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        var p = (r.top + r.height / 2 - vh / 2) / vh;   // -1 ~ 1
        g.style.transform = 'translate3d(0,' + (p * 46).toFixed(1) + 'px,0)';
      }

      // 极光：整体很慢地反向漂移
      for (var j = 0; j < aurora.length; j++) {
        aurora[j].style.setProperty('--py', (-sy * (0.05 + j * 0.03)).toFixed(1) + 'px');
      }
    }

    function onScroll() {
      var p = page();
      sy = p ? p.scrollTop : 0;
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }

    $$('.page').forEach(function (p) { p.addEventListener('scroll', onScroll, { passive: true }); });
    window.addEventListener('qh:page', function () { sy = 0; apply(); });
    apply();
  })();

  /* ------------------------------------------------------------
     6.7 动态 favicon
     用 canvas 现画：底色 + 六边形 + Q 字，颜色读当前主题。
     切换主题时重画；播放音乐时叠三根跳动的柱子。
     ------------------------------------------------------------ */
  (function favicon() {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) return;
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    var ctx = cv.getContext('2d');
    var playing = false, raf = 0, t = 0;

    function hexPath(cx, cy, r) {
      ctx.beginPath();
      for (var i = 0; i < 6; i++) {
        var a = Math.PI / 180 * (60 * i - 90);
        var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    function draw() {
      ctx.clearRect(0, 0, 64, 64);
      // 圆角底
      ctx.fillStyle = '#05070d';
      ctx.fillRect(0, 0, 64, 64);
      // 六边形描边：主色 → 辅色
      var g = ctx.createLinearGradient(10, 10, 54, 54);
      g.addColorStop(0, 'rgb(' + THEME.c1 + ')');
      g.addColorStop(1, 'rgb(' + THEME.c2 + ')');
      hexPath(32, 32, 23);
      ctx.strokeStyle = g; ctx.lineWidth = 3.4; ctx.stroke();
      // 中心字
      ctx.fillStyle = '#eef3fb';
      ctx.font = '800 25px Consolas, "Cascadia Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Q', 32, 34);

      if (playing) {
        // 底部三根跳动的柱子：一眼就能看出在放音乐
        for (var i = 0; i < 3; i++) {
          var h = 6 + 8 * (0.5 + 0.5 * Math.sin(t * 5.2 + i * 1.9));
          ctx.fillStyle = 'rgb(' + THEME.c1 + ')';
          ctx.fillRect(25 + i * 5.4, 58 - h, 3.4, h);
        }
      }
      link.href = cv.toDataURL('image/png');
    }

    // 播放状态：每 120ms 重画一帧就够了，favicon 是小图，没必要 60fps
    function loop() {
      if (!playing) { raf = 0; draw(); return; }
      t += 0.12;
      draw();
      raf = setTimeout(loop, 120);
    }

    document.addEventListener('qh:theme', draw);
    document.addEventListener('qh:player-state', function (e) {
      playing = !!(e.detail && e.detail.playing);
      if (playing && !raf) loop();
      else if (!playing) { clearTimeout(raf); raf = 0; draw(); }
    });
    draw();
  })();

  /* ------------------------------------------------------------
     7. 打字机（循环显示身份短句）
     ------------------------------------------------------------ */
  (function typewriter() {
    var out = $('#typewriter');
    if (!out) return;
    var words = CFG.roles && CFG.roles.length ? CFG.roles : [NAME];
    var wi = 0, ci = 0, deleting = false;

    function step() {
      var word = words[wi];
      if (!deleting) {
        ci++; out.textContent = word.slice(0, ci);
        if (ci >= word.length) { deleting = true; setTimeout(step, 1500); return; }
        setTimeout(step, 62);
      } else {
        ci--; out.textContent = word.slice(0, ci);
        if (ci <= 0) { deleting = false; wi = (wi + 1) % words.length; setTimeout(step, 260); return; }
        setTimeout(step, 30);
      }
    }
    if (reduceMotion) { out.textContent = words[0]; return; }
    setTimeout(step, 600);
  })();

  /* ------------------------------------------------------------
     8. 作品列表（#works 页）
     ------------------------------------------------------------
     内容全部来自 config.js 的 works；加一条就多一张卡。
     翻页动画 / 揭示动画都由 js/pager.js 负责，这里只画 DOM。
     ------------------------------------------------------------ */
  /* ---------- 访问统计（配置为空就什么都不做） ---------- */
  (function analytics() {
    var a = CFG.analytics;
    if (!a || !a.provider || !a.src) return;
    var s = document.createElement('script');
    s.defer = true;
    if (a.provider === 'umami') {
      s.src = a.src;
      s.setAttribute('data-website-id', a.websiteId || '');
    } else if (a.provider === 'plausible') {
      s.src = a.src;
      s.setAttribute('data-domain', a.websiteId || location.hostname);
    } else if (a.provider === 'goatcounter') {
      s.src = a.src;
      s.setAttribute('data-goatcounter', a.src);
      s.async = true;
    } else return;
    document.head.appendChild(s);
  })();

  (function works() {
    var host = $('#worksGrid');
    if (!host) return;
    var list = CFG.works || [];
    if (!list.length) { host.hidden = true; return; }

    var arrow = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    host.innerHTML = list.map(function (w) {
      /* 标签前缀 * 表示重点：渲染成高亮样式（AI 协作这种要显眼的） */
      var tags = (w.tags || []).map(function (t) {
        var mark = t.charAt(0);
        var cls = mark === '*' ? ' class="is-key"' : (mark === '!' ? ' class="is-gold"' : '');
        return '<span' + cls + '>' + esc(mark === '*' || mark === '!' ? t.slice(1) : t) + '</span>';
      }).join('');
      var link = '';
      if (w.link && w.link.url) {
        var ext = /^https?:\/\//.test(w.link.url);
        link = '<a class="work-go" href="' + esc(w.link.url) + '"' +
          (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
          esc(w.link.label || '查看') + arrow + '</a>';
      }
      var down = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 4v12M6 11l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

      /* 带图（单张 image 或 images 数组）的写成"横跨两列的封面卡"：左图右文 + 下载按钮 */
      var imgs = (w.images && w.images.length) ? w.images : (w.image ? [w.image] : []);
      var media = imgs.length
        ? '<figure class="work-media media-' + imgs.length + '">' + imgs.map(function (src, k) {
            var alt = (w.alts && w.alts[k]) || (k === 0 && w.imageAlt) || w.title || '';
            // 卡片里只显示 600 多像素宽：有缩略图就用缩略图，灯箱仍然走原图
            var thumb = (w.thumbs && w.thumbs[k]) || src;
            // 和 CSS 的 aspect-ratio 对齐（作品图统一 2.9:1），避免预留高度和实际渲染差一截
            var dim = thumb === src ? ' width="2000" height="690"' : ' width="800" height="276"';
            var av = avifOf(thumb);
            return (av ? '<picture><source type="image/avif" srcset="' + esc(av) + '">' : '') +
              '<img src="' + esc(thumb) + '" alt="' + esc(alt) + '"' +
              ' loading="lazy" decoding="async"' + dim + '>' +
              (av ? '</picture>' : '');
          }).join('') + '</figure>'
        : '';

      var dl = '';
      if (w.dl && w.dl.url) {
        dl = '<div class="work-actions">' +
          '<a class="work-dl" href="' + esc(w.dl.url) + '" target="_blank" rel="noopener noreferrer">' +
            down + esc(w.dl.label || '下载') + '</a>' +
          (w.dl.pass
            ? '<button type="button" class="work-pass" data-pass="' + esc(w.dl.pass) +
              '" title="点击复制提取码">提取码 <b>' + esc(w.dl.pass) + '</b></button>'
            : '') +
          (w.dl.meta ? '<span class="work-dlmeta">' + esc(w.dl.meta) + '</span>' : '') +
          '</div>';
      }

      var head =
        '<div class="work-top">' +
          '<span class="work-no">' + esc(w.no || '') + '</span>' +
          '<span class="work-meta">' + esc(w.meta || '') + '</span>' +
        '</div>';
      /* 标题 / 描述 / 标签 是一组，别被均分间距拆散 */
      var main =
        '<div class="work-main">' +
          '<h3 class="work-title">' + esc(w.title || '') +
            (w.en ? '<em>' + esc(w.en) + '</em>' : '') + '</h3>' +
          '<p class="work-desc">' + esc(w.desc || '') + '</p>' +
          (tags ? '<div class="work-tags">' + tags + '</div>' : '') +
        '</div>';
      var foot = (dl || link) ? '<div class="work-foot">' + dl + link + '</div>' : '';

      if (!media) {
        return '<article class="work" data-reveal>' + head + main + foot + '</article>';
      }
      return '<article class="work work-featured" data-reveal>' + media +
        '<div class="work-body">' + head + main + foot + '</div></article>';
    }).join('');

    /* 提取码：点一下复制（file:// 或老浏览器没有 clipboard API 时退回"长按复制"） */
    [].forEach.call(host.querySelectorAll('.work-pass'), function (btn) {
      btn.addEventListener('click', function () {
        var code = btn.getAttribute('data-pass') || '';
        var label = btn.querySelector('b');
        if (!label) return;
        var ok = function () {
          label.textContent = '已复制';
          btn.classList.add('is-copied');
          setTimeout(function () { label.textContent = code; btn.classList.remove('is-copied'); }, 1600);
        };
        var fail = function () {
          // file:// 或没授权的浏览器：粘贴板被禁，退回"帮你选中 + 提示按键"
          label.textContent = code;
          btn.classList.add('is-copied');
          try {
            var range = document.createRange();
            range.selectNodeContents(label);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } catch (e) { /* 选中失败也不影响看码 */ }
          if (typeof toast === 'function') {
            toast('浏览器不允许直接复制，提取码已选中，按 <b>Ctrl / ⌘ + C</b>', 2600);
          } else {
            btn.title = '浏览器不让直接复制，手动选中一下';
          }
          setTimeout(function () { btn.classList.remove('is-copied'); }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(ok, fail);
        } else fail();
      });
    });

    /* 直接打开 #works 时，pager 的揭示动画在我们画卡片之前就跑完了，
       新卡片会一直停在 opacity:0，这里补一次"进场"。 */
    if (host.closest('.page') && host.closest('.page').classList.contains('is-active')) {
      [].forEach.call(host.children, function (n, k) {
        n.style.transitionDelay = Math.min(k, 7) * 60 + 'ms';
        n.classList.add('in');
      });
    }
  })();

  /* ------------------------------------------------------------
     9. 卡片交互：3D 倾斜 + 光斑跟随 + 按钮磁吸
     ------------------------------------------------------------ */
  (function interactions() {
    if (!isFinePointer) return;

    // 背景聚光：整页背景跟着指针走，页面不再是死的
    var spot = $('#bgSpot');
    if (spot) {
      var sx = window.innerWidth / 2, sy = window.innerHeight * 0.4, tx = sx, ty = sy;
      window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; }, { passive: true });
      // 只改 transform：改渐变坐标会每帧重新栅格化一整层，改位移是交给合成的
      frames.push(function () {
        sx += (tx - sx) * 0.08; sy += (ty - sy) * 0.08;
        spot.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0)';
      });
      document.body.classList.add('has-spot');
    }

    $$('[data-tilt]').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        var rx = ((y / r.height) - 0.5) * -3.5;
        var ry = ((x / r.width) - 0.5) * 3.5;
        card.classList.add('is-tilting');
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        card.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      });
      card.addEventListener('mouseleave', function () {
        card.classList.remove('is-tilting');
        card.style.transform = '';
      });
    });

    $$('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' +
                                             ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
    });
  })();

  /* ------------------------------------------------------------
     10. 自定义光标
     ------------------------------------------------------------ */
  (function cursor() {
    var dot = $('#cursor'), ring = $('#cursorRing');
    if (!dot || !ring || !isFinePointer) return;
    var mx = -100, my = -100, rx = -100, ry = -100;

    // 用 pointermove 而不是 mousemove：滑块按下时会 preventDefault + 指针捕获，
    // 那会掐掉这一串兼容性鼠标事件，光标就会"卡住不跟"。
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.opacity = 1; ring.style.opacity = 1;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      document.body.classList.add('cursor-on');
    });

    // 站内播放器没有 iframe，自定义光标全程可用，不需要再做边界处理。
    document.addEventListener('mouseleave', function () {
      dot.style.opacity = 0; ring.style.opacity = 0;
    });

    frames.push(function () {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px)';
    });

    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('a,button,input,.hobby-stage,.track-row,.np-track,.np-vol-track,.music-vol-track') : null;
      ring.classList.toggle('is-hover', !!t);
      /* 文本输入框里把自定义光标收掉：原生 I 形光标本来就在，
         再压一个 34px 的圆环上去会挡住插入符，搜索框又是每天要用的地方。 */
      var typing = e.target.closest ? e.target.closest('input[type="text"],input[type="search"],textarea') : null;
      document.body.classList.toggle('cursor-text', !!typing);
    });
  })();

  /* ------------------------------------------------------------
     10.5 快捷键标注按平台显示
     ------------------------------------------------------------
     导航栏那个 kbd 写死的是 ⌘K，可 title 写的是 "Ctrl/⌘ + K"。
     在 Windows 上看到 ⌘ 只会让人以为这个功能没有快捷键。 */
  (function platformKeys() {
    var plat = (navigator.userAgentData && navigator.userAgentData.platform) ||
               navigator.platform || navigator.userAgent || '';
    var isMac = /Mac|iPhone|iPad|iPod/i.test(plat);
    $$('.nav-cmd kbd').forEach(function (k) { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  })();

  /* ------------------------------------------------------------
     11. 爱好 01：贪吃蛇小游戏
     ------------------------------------------------------------ */
  (function snake() {
    var stage = $('[data-stage="game"]');
    if (!stage) return;
    var cv = $('canvas', stage), ctx = cv.getContext('2d');
    var hudL = $('.stage-hud span', stage), hudR = $('.stage-hud b', stage);

    var N = 15;
    var body, dir, next, food, score = 0, best = 0, timer = null;
    var W = 0, H = 0;

    try { best = parseInt(localStorage.getItem('qh_snake_best'), 10) || 0; } catch (e) { best = 0; }

    // 卡片底部的「最高分」显示真实记录
    var card = stage.closest('.hobby');
    var footVal = card ? $('.hobby-foot b', card) : null;

    // 触屏方向键
    var dpad = el('div', 'dpad',
      '<button class="u" data-dir="0,-1" aria-label="上">▲</button>' +
      '<button class="l" data-dir="-1,0" aria-label="左">◀</button>' +
      '<button class="d" data-dir="0,1" aria-label="下">▼</button>' +
      '<button class="r" data-dir="1,0" aria-label="右">▶</button>');
    stage.appendChild(dpad);
    $$('button', dpad).forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var v = b.getAttribute('data-dir').split(',');
        turn(parseInt(v[0], 10), parseInt(v[1], 10));
      });
    });

    /* 状态机：ready（摆好等你按方向）→ running → paused / over。
       之前一点击就开跑，132ms 一步、15 格宽的板子 0.9 秒就撞墙，
       玩家根本来不及反应，看起来就像"玩不了"。 */
    var state = 'ready';

    function reset() {
      body = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
      dir = { x: 1, y: 0 }; next = { x: 1, y: 0 };
      score = 0;
      state = 'ready';
      placeFood();
      hud();
      draw();
    }

    function placeFood() {
      var free = false, fx = 0, fy = 0, guard = 0;
      while (!free && guard++ < 200) {
        fx = Math.floor(Math.random() * N); fy = Math.floor(Math.random() * N);
        free = !body.some(function (s) { return s.x === fx && s.y === fy; });
      }
      food = { x: fx, y: fy };
    }

    function hud() {
      if (hudL) hudL.textContent = 'SCORE ' + score;
      if (hudR) hudR.textContent = 'BEST ' + best;
      if (footVal) footVal.textContent = best;
    }

    function fit() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      draw();
    }

    function draw() {
      if (!W || !H) return;
      var cell = Math.floor(Math.min(W, H - 46) / N);   // 顶部留给 HUD，底部留给提示文字
      var ox = (W - cell * N) / 2, oy = 26 + (H - 46 - cell * N) / 2;
      ctx.clearRect(0, 0, W, H);

      // 棋盘：待机时很慢地呼吸一下，免得三张卡并排时只有这块是死的
      var breath = 0.5 + 0.5 * Math.sin(performance.now() / 2100);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.026 + breath * 0.016).toFixed(3) + ')';
      ctx.fillRect(ox, oy, cell * N, cell * N);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.042 + breath * 0.03).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 0; i <= N; i++) {
        ctx.moveTo(ox + i * cell + 0.5, oy); ctx.lineTo(ox + i * cell + 0.5, oy + cell * N);
        ctx.moveTo(ox, oy + i * cell + 0.5); ctx.lineTo(ox + cell * N, oy + i * cell + 0.5);
      }
      ctx.stroke();

      // 食物
      var pulse = 0.5 + 0.5 * Math.sin(performance.now() / 220);
      ctx.fillStyle = 'rgba(' + THEME.c3 + ',' + (0.55 + pulse * 0.45) + ')';
      ctx.beginPath();
      ctx.arc(ox + (food.x + 0.5) * cell, oy + (food.y + 0.5) * cell, cell * (0.26 + pulse * 0.07), 0, 6.2832);
      ctx.fill();

      // 蛇身
      for (var k = body.length - 1; k >= 0; k--) {
        var s = body[k], pad = k === 0 ? 1 : 2;
        var a = k === 0 ? 1 : 0.35 + 0.5 * (1 - k / body.length);
        ctx.fillStyle = 'rgba(' + THEME.c1 + ',' + a.toFixed(3) + ')';
        var x = ox + s.x * cell + pad, y = oy + s.y * cell + pad, w = cell - pad * 2;
        ctx.fillRect(x, y, w, w);
      }

      // 覆盖层：准备 / 暂停 / 结束，都在棋盘上直接说清楚
      if (state === 'ready' || state === 'paused' || state === 'over') {
        ctx.fillStyle = state === 'ready' ? 'rgba(3,5,10,.5)' : 'rgba(3,5,10,.72)';
        ctx.fillRect(ox, oy, cell * N, cell * N);
        ctx.textAlign = 'center';
        var cy = oy + cell * N / 2;
        if (state === 'ready') {
          ctx.fillStyle = 'rgba(' + THEME.c1 + ',.95)';
          ctx.font = '600 13px Consolas, monospace';
          ctx.fillText('READY', W / 2, cy - 5);
          ctx.fillStyle = 'rgba(238,243,251,.6)';
          ctx.font = '11px Consolas, monospace';
          ctx.fillText('方向键 / WASD 开始', W / 2, cy + 13);
        } else if (state === 'paused') {
          ctx.fillStyle = 'rgba(238,243,251,.8)';
          ctx.font = '600 13px Consolas, monospace';
          ctx.fillText('PAUSED', W / 2, cy - 5);
          ctx.fillStyle = 'rgba(' + THEME.c1 + ',.8)';
          ctx.font = '11px Consolas, monospace';
          ctx.fillText('点击继续', W / 2, cy + 13);
        } else {
          ctx.fillStyle = '#fff';
          ctx.font = '600 15px Consolas, monospace';
          ctx.fillText('GAME OVER', W / 2, cy - 6);
          ctx.fillStyle = 'rgba(' + THEME.c1 + ',.92)';
          ctx.font = '12px Consolas, monospace';
          ctx.fillText('SCORE ' + score + ' · 点击重新开始', W / 2, cy + 14);
        }
      }
    }

    function step() {
      dir = next;
      var head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
      var hit = head.x < 0 || head.x >= N || head.y < 0 || head.y >= N ||
                body.some(function (s) { return s.x === head.x && s.y === head.y; });
      if (hit) return gameOver();

      body.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        if (score > best) { best = score; try { localStorage.setItem('qh_snake_best', best); } catch (e) {} }
        placeFood();
        restartTimer();
      } else {
        body.pop();
      }
      hud(); draw();
    }

    function restartTimer() {
      clearInterval(timer);
      // 起步 170ms 一步，吃到东西再慢慢加速，最快 85ms
      var ms = Math.max(85, 170 - Math.floor(score / 30) * 8);
      timer = setInterval(step, ms);
    }

    function start() {
      if (state === 'running') return;
      state = 'running';
      restartTimer();
      draw();
    }

    function pause() {
      if (state !== 'running') return;
      clearInterval(timer); timer = null;
      state = 'paused';
      draw();
    }

    function gameOver() {
      clearInterval(timer); timer = null;
      state = 'over';
      draw();
    }

    function turn(dx, dy) {
      if (state === 'running') {
        if (dx === -dir.x && dy === -dir.y) return;   // 不允许 180° 掉头
        next = { x: dx, y: dy };
        return;
      }
      // 没在跑的时候：按哪个方向就朝哪边开局（touch 方向键也走这里）
      if (state === 'over') reset();
      dir = { x: dx, y: dy }; next = { x: dx, y: dy };
      start();
    }

    stage.setAttribute('tabindex', '0');
    stage.setAttribute('role', 'application');
    stage.setAttribute('aria-label', '贪吃蛇小游戏，方向键或 WASD 控制');
    stage.addEventListener('click', function () {
      stage.focus();
      if (state === 'running') pause();
      else if (state === 'over') reset();   // 结束后先回到 READY，让你选方向
      else start();
    });

    stage.addEventListener('keydown', function (e) {
      var map = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0]
      };
      var v = map[e.code];
      if (v) { e.preventDefault(); turn(v[0], v[1]); }
    });

    // 焦点离开舞台（点了别处）就暂停；点到舞台里的方向键不算离开
    stage.addEventListener('focusout', function (e) {
      if (e.relatedTarget && stage.contains(e.relatedTarget)) return;
      pause();
    });
    window.addEventListener('blur', pause);

    resizers.push(fit);
    watchCanvas(cv);
    reset();
    fit();
    frames.push(function () { if (state !== 'running' && cv.__qhVis !== false) draw(); });
  })();

  /* ------------------------------------------------------------
     12. 爱好 02：神经网络可视化
     ------------------------------------------------------------ */
  (function neural() {
    var stage = $('[data-stage="ai"]');
    if (!stage) return;
    var cv = $('canvas', stage), ctx = cv.getContext('2d');
    var hudL = $('.stage-hud span', stage), hudR = $('.stage-hud b', stage);

    var LAYERS = [3, 5, 5, 2];
    var W = 0, H = 0, nodes = [], edges = [], t = 0;
    var mouse = { x: -999, y: -999 };

    function fit() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);

      nodes = []; edges = [];
      var padX = W * 0.15, usableX = W - padX * 2;
      var top = H * 0.24, usableY = H * 0.6;
      LAYERS.forEach(function (n, li) {
        var x = padX + usableX * (li / (LAYERS.length - 1));
        for (var i = 0; i < n; i++) {
          nodes.push({
            x: x, y: top + usableY * ((i + 0.5) / n), layer: li,
            a: 0, ph: Math.random() * 6.2832, sp: 0.6 + Math.random() * 1.5
          });
        }
      });
      var base = 0;
      for (var li = 0; li < LAYERS.length - 1; li++) {
        var a0 = base, a1 = base + LAYERS[li];
        for (var i2 = 0; i2 < LAYERS[li]; i2++) {
          for (var j = 0; j < LAYERS[li + 1]; j++) {
            edges.push({ a: a0 + i2, b: a1 + j, p: Math.random(), sp: 0.25 + Math.random() * 0.6 });
          }
        }
        base += LAYERS[li];
      }
      if (hudL) hudL.textContent = 'LAYERS ' + LAYERS.join('-');
      if (hudR) hudR.textContent = 'NODES ' + nodes.length;
    }

    function draw() {
      if (!W || !H) return;
      t += 0.016;
      ctx.clearRect(0, 0, W, H);

      var i, n, e;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        n.a = 0.5 + 0.5 * Math.sin(t * n.sp + n.ph);
        var dx = n.x - mouse.x, dy = n.y - mouse.y;
        if (dx * dx + dy * dy < 9000) n.a = Math.min(1, n.a + 0.5);
      }

      ctx.lineWidth = 1;
      for (i = 0; i < edges.length; i++) {
        e = edges[i];
        var a = nodes[e.a], b = nodes[e.b];
        ctx.strokeStyle = 'rgba(' + THEME.c2 + ',' + (0.04 + 0.3 * a.a * b.a).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

        // 沿连接流动的信号
        e.p += e.sp * 0.011;
        if (e.p > 1) e.p = 0;
        ctx.fillStyle = 'rgba(' + THEME.c1 + ',' + (0.7 * a.a).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * e.p, a.y + (b.y - a.y) * e.p, 1.5, 0, 6.2832);
        ctx.fill();
      }

      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var r = 3 + n.a * 2.4;
        ctx.fillStyle = 'rgba(' + THEME.c2 + ',' + (0.16 + n.a * 0.3).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, r + 4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(' + THEME.c1 + ',' + (0.45 + n.a * 0.55).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, 6.2832); ctx.fill();
      }
    }

    cv.addEventListener('mousemove', function (e) {
      var r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    cv.addEventListener('mouseleave', function () { mouse.x = -999; mouse.y = -999; });

    resizers.push(fit);
    fit();
    if (reduceMotion) draw(); else animateCanvas(cv, draw);
  })();

  /* ------------------------------------------------------------
     13. 爱好 03：最近在听的歌
     ------------------------------------------------------------
     卡片展示 config 里 music 爱好的 track：模糊封面垫底，封面 + 曲名 + 歌手，
     底部一条波形，右下角一个播放键。
     播放走原生 <audio>，刻意不接 Web Audio——file:// 下浏览器把本地音频当
     跨域，一旦 createMediaElementSource 声音就永久变哑（见 PROJECT.md 5.1）。
     所以波形是跟着播放状态画的，不是频谱。
     ------------------------------------------------------------ */
  (function musicCard() {
    var stage = $('[data-stage="music"]');
    if (!stage) return;
    var cv = $('canvas', stage), ctx = cv.getContext('2d');
    var hudL = $('.stage-hud span', stage), hudR = $('.stage-hud b', stage);

    var hobby = null;
    (CFG.hobbies || []).forEach(function (h) { if (h.id === 'music') hobby = h; });
    var T = (hobby && hobby.track) || {};
    if (!T.src) return;

    /* 自己的音量：和下方播放器分开，存在 qh_card_vol */
    var CARD_VOL_KEY = 'qh_card_vol';
    var CARD_VOL_KEY_V2 = 'qh_card_vol_v2';
    var CARD_DEFAULT_VOL = 0.25;   // 和下方播放器统一：默认 25%
    var cardVol = CARD_DEFAULT_VOL;
    try {
      var cv0 = parseFloat(localStorage.getItem(CARD_VOL_KEY));
      /* 老版本默认 70%：没改过的跟着新版落到 25% */
      if (parseFloat(localStorage.getItem(CARD_VOL_KEY_V2)) !== 1) {
        if (!isNaN(cv0) && Math.abs(cv0 - 0.7) < 0.001) cv0 = CARD_DEFAULT_VOL;
        localStorage.setItem(CARD_VOL_KEY_V2, '1');
      }
      if (!isNaN(cv0)) cardVol = Math.max(0, Math.min(1, cv0));
    } catch (e) { /* ignore */ }

    var ICO = {
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>',
      pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h3.2v14H8zM12.8 5H16v14h-3.2z" fill="currentColor"/></svg>'
    };
    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var fmt = function (s) {
      s = Math.max(0, Math.round(s || 0));
      return Math.floor(s / 60) + ':' + pad2(s % 60);
    };

    var W = 0, H = 0, t = 0, playing = false, smooth = [], loaded = false;

    /* ---------- 舞台结构 ---------- */
    if (T.cover) {
      var bg = el('img', 'music-bg');
      bg.src = T.cover; bg.alt = ''; bg.setAttribute('aria-hidden', 'true');
      stage.insertBefore(bg, stage.firstChild);
    }

    var face = el('div', 'music-face');
    var cover = el('div', 'music-cover');
    if (T.cover) {
      var art = el('img');
      art.src = T.cover; art.alt = '';
      cover.appendChild(art);
      cover.addEventListener('click', function () { playing ? pause() : play(); });
    }
    cover.appendChild(el('i', 'music-ring'));
    face.appendChild(cover);

    var meta = el('div', 'music-meta');
    meta.innerHTML =
      '<span class="music-kicker">最近在听的歌</span>' +
      '<strong class="music-title">' + esc(T.title || '') + '</strong>' +
      '<span class="music-artist">' + esc([T.artist, T.album].filter(Boolean).join(' · ')) + '</span>' +
      // 自己的音量：细横条 + 小喇叭，跟着曲名走，不占别的地方
      '<div class="music-vol">' +
        '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M4 9v6h3l4 3V6L7 9H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
        '<div class="music-vol-track" data-card-vol role="slider" tabindex="0" aria-label="音量" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(cardVol * 100) + '">' +
          '<i class="music-vol-fill" data-card-fill></i>' +
          '<i class="music-vol-knob" data-card-knob></i>' +
        '</div>' +
      '</div>';
    face.appendChild(meta);

    var btn = el('button', 'music-play', ICO.play);
    btn.type = 'button';
    btn.setAttribute('aria-label', '播放 ' + (T.title || ''));
    face.appendChild(btn);

    stage.appendChild(face);

    /* ---------- 自己的音量：和下方播放器分开 ---------- */
    var audio = el('audio');
    audio.preload = 'none';
    audio.volume = cardVol;
    stage.appendChild(audio);

    var cardTrack = $('[data-card-vol]', stage);
    var cardFill = $('[data-card-fill]', stage);
    var cardKnob = $('[data-card-knob]', stage);

    function setCardVol(v, save) {
      cardVol = Math.max(0, Math.min(1, v));
      audio.volume = cardVol;
      if (cardFill) cardFill.style.width = (cardVol * 100) + '%';
      if (cardKnob) cardKnob.style.left = (cardVol * 100) + '%';
      if (cardTrack) cardTrack.setAttribute('aria-valuenow', Math.round(cardVol * 100));
      if (save !== false) {
        try { localStorage.setItem(CARD_VOL_KEY, cardVol.toFixed(2)); } catch (e) { /* ignore */ }
      }
    }
    setCardVol(cardVol, false);

    if (cardTrack) {
      var cardDrag = false, cardRaf = 0, cardX = 0;
      var cardVolFromX = function (clientX) {
        var r = cardTrack.getBoundingClientRect();
        setCardVol((clientX - r.left) / r.width);
      };
      cardTrack.addEventListener('pointerdown', function (e) {
        cardDrag = true;
        cardTrack.classList.add('is-dragging');
        try { cardTrack.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        cardX = e.clientX;
        cardVolFromX(cardX);
        e.preventDefault();
        e.stopPropagation();
      });
      cardTrack.addEventListener('pointermove', function (e) {
        if (!cardDrag) return;
        cardX = e.clientX;
        if (!cardRaf) cardRaf = requestAnimationFrame(function () {
          cardRaf = 0;
          if (cardDrag) cardVolFromX(cardX);
        });
      });
      var endCardVol = function (e) {
        cardDrag = false;
        cardTrack.classList.remove('is-dragging');
        if (cardRaf) { cancelAnimationFrame(cardRaf); cardRaf = 0; }
        try { cardTrack.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      };
      cardTrack.addEventListener('pointerup', endCardVol);
      cardTrack.addEventListener('pointercancel', endCardVol);
      cardTrack.addEventListener('keydown', function (e) {
        var v;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') v = cardVol + 0.05;
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') v = cardVol - 0.05;
        else if (e.key === 'Home') v = 0;
        else if (e.key === 'End') v = 1;
        else return;
        e.preventDefault();
        setCardVol(v);
      });
    }

    /* 首播才挂 src：卡片首屏不该为了显示时长去碰音频文件 */
    function ensure() {
      if (loaded) return;
      audio.src = T.src;
      audio.load();
      loaded = true;
    }

    function hud() {
      var d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (T.duration || 0);
      if (hudR) hudR.textContent = fmt(audio.currentTime || 0) + ' / ' + fmt(d);
    }

    function setPlaying(on) {
      playing = on;
      stage.classList.toggle('is-playing', on);
      btn.innerHTML = on ? ICO.pause : ICO.play;
      btn.setAttribute('aria-label', (on ? '暂停 ' : '播放 ') + (T.title || ''));
      if (hudL) hudL.textContent = on ? 'NOW PLAYING' : 'STANDBY';
      if (!on) hud();
    }

    function play() {
      ensure();
      // 和下方播放器互斥：告诉它先停
      document.dispatchEvent(new CustomEvent('qh:ambient-play'));
      var p = audio.play();
      if (p && p.catch) p.catch(function () { setPlaying(false); });
    }
    function pause() { audio.pause(); }

    btn.addEventListener('click', function (e) { e.stopPropagation(); playing ? pause() : play(); });
    audio.addEventListener('play', function () { setPlaying(true); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('ended', function () { audio.currentTime = 0; setPlaying(false); });
    audio.addEventListener('timeupdate', hud);
    audio.addEventListener('loadedmetadata', hud);
    audio.addEventListener('error', function () { if (hudR) hudR.textContent = '音频缺失'; });
    // 下方播放器开始播放时停掉这一首，避免两路声音叠在一起
    document.addEventListener('qh:player-play', function () { if (playing) audio.pause(); });

    /* ---------- 波形 ---------- */
    function fit() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }

    function draw() {
      if (!W || !H) return;
      t += 0.016;
      ctx.clearRect(0, 0, W, H);

      var N = 30, padX = 16, base = H - 14, maxH = 28;
      var bw = (W - padX * 2) / N;
      var barColor = playing ? 'rgba(' + THEME.c3 + ',.9)' : 'rgba(255,255,255,.15)';
      for (var i = 0; i < N; i++) {
        var target = playing
          ? 0.4 + 0.28 * Math.sin(t * 2.6 + i * 0.52) + 0.2 * Math.sin(t * 6.1 - i * 0.9) + 0.12 * Math.random()
          : 0.07 + 0.05 * Math.sin(t * 0.9 + i * 0.42);
        target = Math.max(0.05, Math.min(1, target));
        smooth[i] = smooth[i] == null ? target : smooth[i] + (target - smooth[i]) * (playing ? 0.3 : 0.08);
        var h = Math.max(2, smooth[i] * maxH);
        ctx.fillStyle = barColor;
        ctx.fillRect(padX + i * bw + bw * 0.2, base - h, Math.max(1.5, bw * 0.58), h);
      }
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      ctx.fillRect(padX, base, W - padX * 2, 1);
    }

    resizers.push(fit);
    fit();
    if (hudL) hudL.textContent = 'STANDBY';
    hud();
    if (reduceMotion) draw(); else animateCanvas(cv, draw);
  })();

  window.addEventListener('resize', function () { resizers.forEach(function (f) { f(); }); });

  /* ------------------------------------------------------------
     14. 终端
     ------------------------------------------------------------ */
  (function terminal() {
    var body = $('#termBody'), form = $('#termForm'), input = $('#termInput');
    if (!body || !form || !input) return;

    var host = (CFG.terminal && CFG.terminal.host) || 'qinhe@core';
    var promptText = host + ':~$';
    var promptEl = $('#termPrompt'), titleEl = $('#termTitle');
    if (promptEl) promptEl.textContent = promptText;
    if (titleEl) titleEl.textContent = host + ':~';

    var history = [], hIdx = 0;

    function print(html, cls) {
      var line = el('div', 'term-line' + (cls ? ' ' + cls : ''), html);
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;
      return line;
    }
    var P = '<span class="p">' + esc(promptText) + '</span> ';

    var CMD = {
      help: function () {
        print([
          '<span class="acc">可用命令</span>',
          '  help        显示这份帮助',
          '  whoami      我是谁',
          '  hobbies     我的三个爱好',
          '  social      列出社媒，<span class="acc">open &lt;序号&gt;</span> 直接打开',
          '  open        例如 open 1 / open bilibili',
          '  play        播放曲目：play 2 / play inferno',
          '  search      搜一下：search 关键词（不带参数打开面板）',
          '  vol         音量：vol 0-100（不带参数看当前值）',
          '  theme       切换主题色：' + THEMES.join(' / '),
          '  matrix      彩蛋',
          '  date        当前时间',
          '  echo        回显',
          '  clear       清屏'
        ].join('\n'));
      },
      whoami: function () {
        var lines = ['<span class="ok">' + esc(NAME) + '</span>', esc(CFG.intro || '')];
        if (CFG.terminal && CFG.terminal.extra) {
          CFG.terminal.extra.forEach(function (x) { lines.push(esc(x)); });
        }
        print(lines.join('\n'));
      },
      hobbies: function () {
        print((CFG.hobbies || []).map(function (h, i) {
          return '<span class="acc">[' + (i + 1) + ']</span> ' + esc(h.title) + '  ' + esc(h.en) + '\n     ' + esc(h.desc);
        }).join('\n'));
      },
      social: function () {
        print((CFG.socials || []).map(function (s, i) {
          return '<span class="acc">[' + (i + 1) + ']</span> ' + esc(s.name) + '  ' + esc(s.handle);
        }).join('\n') + '\n输入 <span class="acc">open 序号</span> 打开，例如 open 1');
      },
      open: function (arg) {
        var list = CFG.socials || [];
        var item = null;
        if (/^\d+$/.test(arg || '')) item = list[parseInt(arg, 10) - 1];
        else item = list.filter(function (s) { return s.id === (arg || '').toLowerCase() || s.name === arg; })[0];
        if (!item) { print('<span class="warn">用法：open 1  或  open bilibili</span>'); return; }
        print('正在打开 ' + esc(item.name) + ' …');
        window.open(item.url, '_blank', 'noopener');
      },
      play: function (arg) {
        var list = (CFG.musicCollection && CFG.musicCollection.localTracks) || [];
        if (!window.QH_PLAYER) { print('<span class="warn">播放器没有初始化</span>'); return; }
        var idx = -1, a = (arg || '').trim().toLowerCase(), i;
        if (/^\d+$/.test(a)) idx = parseInt(a, 10) - 1;
        else if (a) {
          for (i = 0; i < list.length; i++) {
            if (String(list[i].title || '').toLowerCase().indexOf(a) >= 0) { idx = i; break; }
          }
        }
        if (idx < 0 || idx >= list.length) {
          print(list.length
            ? list.map(function (t, k) {
                return '<span class="acc">[' + (k + 1) + ']</span> ' + esc(t.title || '') + (t.artist ? '  ' + esc(t.artist) : '');
              }).join('\n') + '\n用法：<span class="acc">play 1</span> 或 <span class="acc">play inferno</span>'
            : '<span class="warn">播放列表是空的</span>');
          return;
        }
        QH_PLAYER.playIndex(idx);
        print('播放 <span class="ok">' + esc(list[idx].title || '') + '</span>');
      },
      search: function (arg) {
        var q = (arg || '').trim();
        if (!window.QH_SEARCH) { print('<span class="warn">搜索还没准备好</span>'); return; }
        if (!q) { QH_SEARCH.open(); print('打开搜索面板'); return; }
        QH_SEARCH.search(q);
        print('搜索 <span class="acc">' + esc(q) + '</span> 已在新标签打开');
      },
      vol: function (arg) {
        if (!window.QH_PLAYER) { print('<span class="warn">播放器没有初始化</span>'); return; }
        var v = parseInt(arg, 10);
        if (isNaN(v)) {
          print('当前音量 <span class="acc">' + Math.round(QH_PLAYER.info().volume * 100) + '</span>　用法：<span class="acc">vol 0-100</span>');
          return;
        }
        v = Math.max(0, Math.min(100, v));
        QH_PLAYER.setVolume(v / 100);
        print('音量 <span class="ok">' + v + '</span>');
      },
      theme: function (arg) {
        if (!arg) {
          var cur = document.documentElement.getAttribute('data-theme') || 'cyan';
          print('当前主题：<span class="acc">' + esc(cur) + '</span>\n可选：' + THEMES.join(' / '));
          return;
        }
        if (setTheme(arg.toLowerCase())) print('<span class="ok">主题已切换为 ' + esc(arg) + '</span>');
        else print('<span class="warn">没有这个主题。可选：' + THEMES.join(' / ') + '</span>');
      },
      matrix: function () { matrix(); },
      date: function () { print(esc(new Date().toLocaleString('zh-CN', { hour12: false }))); },
      echo: function (arg) { print(esc(arg || '')); },
      clear: function () { body.innerHTML = ''; },
      sudo: function () { print('<span class="warn">权限不足：你不需要 root，你只需要好奇心。</span>'); },
      exit: function () { print('这是一个网页终端，没有可以退出的地方 :)'); }
    };

    function run(raw) {
      var line = raw.trim();
      print(P + esc(raw), 'cmd');
      if (!line) return;
      history.push(line); hIdx = history.length;
      var sp = line.indexOf(' ');
      var cmd = (sp < 0 ? line : line.slice(0, sp)).toLowerCase();
      var arg = sp < 0 ? '' : line.slice(sp + 1).trim();
      if (CMD[cmd]) CMD[cmd](arg);
      else print('<span class="warn">未知命令：' + esc(cmd) + '</span>　输入 <span class="acc">help</span> 查看可用命令');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value;
      input.value = '';
      run(v);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') {
        if (hIdx > 0) { hIdx--; input.value = history[hIdx]; e.preventDefault(); }
      } else if (e.key === 'ArrowDown') {
        if (hIdx < history.length - 1) { hIdx++; input.value = history[hIdx]; }
        else { hIdx = history.length; input.value = ''; }
        e.preventDefault();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        var v = input.value.trim().toLowerCase();
        if (!v) return;
        var hit = Object.keys(CMD).filter(function (k) { return k.indexOf(v) === 0; })[0];
        if (hit) input.value = hit;
      }
    });

    // 点击终端任意位置聚焦输入框
    var term = body.closest('.term');
    if (term) term.addEventListener('click', function () { input.focus(); });

    // 快捷命令按钮
    $$('[data-cmd]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        run(b.getAttribute('data-cmd'));
      });
    });

    // 开场：窗口现在能撑满一屏，只印两行字会显得空，补一段系统读数
    print('<span class="ok">' + esc(NAME) + ' SYSTEM</span> · 终端就绪');
    var boot = ['  ────────────────────────────────'];
    ((CFG.terminal && CFG.terminal.extra) || []).forEach(function (x) { boot.push('  ' + esc(x)); });
    boot.push('  命令   : ' + Object.keys(CMD).length + ' 条 · Tab 补全 · ↑↓ 历史');
    boot.push('  ────────────────────────────────');
    print(boot.join('\n'));
    print('输入 <span class="acc">help</span> 查看可用命令，<span class="acc">theme</span> 换主题色。\n');

    // 彩蛋：矩阵雨
    function matrix() {
      if ($('#matrixRain')) return;
      var cv = el('canvas');
      cv.id = 'matrixRain';
      cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:55;pointer-events:none;';
      document.body.appendChild(cv);
      var c = cv.getContext('2d');
      var w = cv.width = innerWidth, h = cv.height = innerHeight;
      var cols = Math.floor(w / 16), drops = [];
      for (var i = 0; i < cols; i++) drops[i] = Math.random() * -50;
      var chars = 'QINHE01アイウエオカキクケコサシスセソ';
      var raf;
      var end = performance.now() + 6000;
      (function draw() {
        c.fillStyle = 'rgba(3,5,10,0.09)';
        c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(' + THEME.c1 + ',0.85)';
        c.font = '14px Consolas, monospace';
        for (var x = 0; x < cols; x++) {
          c.fillText(chars[Math.floor(Math.random() * chars.length)], x * 16, drops[x] * 16);
          drops[x]++;
          if (drops[x] * 16 > h && Math.random() > 0.975) drops[x] = 0;
        }
        if (performance.now() < end) raf = requestAnimationFrame(draw);
        else {
          cancelAnimationFrame(raf);
          cv.style.transition = 'opacity .6s'; cv.style.opacity = 0;
          setTimeout(function () { if (cv.parentNode) cv.parentNode.removeChild(cv); }, 650);
        }
      })();
    }
  })();

  /* ------------------------------------------------------------
     15. 轻提示
     ------------------------------------------------------------ */
  var toastTimer = 0;
  function toast(html, ms) {
    var t = $('#toast');
    if (!t) return;
    t.innerHTML = html;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, ms || 2000);
  }

  /* ------------------------------------------------------------
     16. 命令面板（Ctrl / ⌘ + K）
     一个入口覆盖全站动作：跳转、换肤、播放控制、复制、打开外链。
     搜索同时匹配标题、说明、关键词，中英文都能敲。
     ------------------------------------------------------------ */
  (function commandPalette() {
    var root = $('#cmd'), input = $('#cmdInput'), list = $('#cmdList'), countEl = $('#cmdCount');
    var openBtn = $('#cmdBtn');
    if (!root || !input || !list) return;

    var I = {
      go: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
      up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
      theme: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.4"/><path d="M12 3.6a8.4 8.4 0 0 1 0 16.8z" fill="currentColor"/></svg>',
      play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>',
      pause: '<svg viewBox="0 0 24 24"><path d="M8 5h3.2v14H8zM12.8 5H16v14h-3.2z" fill="currentColor"/></svg>',
      next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 5v14M5 5.5l9 6.5-9 6.5z"/></svg>',
      prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5v14M19 5.5l-9 6.5 9 6.5z"/></svg>',
      mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h3l4 3V6L7 9H4z"/><path d="M16 10l4 4M20 10l-4 4"/></svg>',
      shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
      link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>',
      copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><ellipse cx="12" cy="12" rx="3.8" ry="8.6"/><path d="M3.6 12h16.8"/></svg>',
      key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/></svg>',
      mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/></svg>'
    };

    var P = window.QH_PLAYER;
    var sectionNames = { home: '首页', profile: '档案', hobbies: '领域', works: '作品', terminal: '终端', connect: '连接' };

    // 翻页统一走分页器；target 是页内要滚到的元素（比如播放器）
    function jump(id, target) {
      if (window.QH_PAGER) { window.QH_PAGER.go(id, target ? { scrollTo: target } : null); return; }
      var sec = document.getElementById(id);
      if (sec) sec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    function copy(text, label) {
      var done = function () { toast('已复制 ' + label); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else fallback();
      function fallback() {
        var ta = el('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { toast('复制失败'); }
        document.body.removeChild(ta);
      }
    }

    var THEME_LABEL = { cyan: '青蓝', violet: '紫', matrix: '矩阵绿', amber: '琥珀' };
    // 拼音首字母：中文用户习惯敲首字母找命令（zt → 主题，bf → 播放）
    var PY = {
      '回到顶部': 'hddb top', '档案': 'da dang an', '领域': 'ly ling yu', '终端': 'zd zhong duan',
      '首页': 'sy shou ye home', '作品': 'zp zuo pin works',
      '连接': 'lj lian jie', '播放': 'bf bo fang', '暂停': 'zt zan ting', '下一首': 'xys xia yi shou',
      '上一首': 'sys shang yi shou', '静音': 'jy jing yin', '随机播放': 'sjbf sui ji',
      '开启随机播放': 'kqsjbf', '关闭随机播放': 'gbsjbf', '跳到开头': 'tdkt tiao dao',
      '复制本站链接': 'fzbdlj fu zhi', '查看快捷键': 'ckkjj cha kan', '主题': 'zt zhu ti',
      '青蓝': 'ql qing lan', '紫': 'z zi', '矩阵绿': 'jzl ju zhen lv', '琥珀': 'hp hu po',
      '取消静音': 'qxjy qu xiao'
    };
    var pyOf = function (s) { return PY[s] || ''; };

    // 命令表：每次打开时重建，播放状态和当前主题才能是最新的
    function build() {
      var items = [];

      items.push({ group: '跳转', title: '回到首页', sub: '#home', keys: ['G'], icon: I.up, kw: 'top home 顶部 首页 hero ' + pyOf('回到顶部'), run: function () { jump('home'); } });

      ['profile', 'hobbies', 'works', 'terminal', 'connect'].forEach(function (id, i) {
        items.push({
          group: '跳转', title: sectionNames[id], sub: '#' + id, keys: [String(i + 1)], icon: I.go,
          kw: id + ' section 跳转 ' + pyOf(sectionNames[id]),
          run: function () { jump(id); }
        });
      });

      if (P) {
        var info = P.info();
        var t1 = info.playing ? '暂停' : '播放';
        items.push({ group: '播放', title: t1, sub: info.title || '本站曲目', keys: ['Space'], icon: info.playing ? I.pause : I.play, kw: 'play pause 音乐 music ' + pyOf(t1), run: function () { P.toggle(); } });
        items.push({ group: '播放', title: '下一首', sub: (info.index + 1) + ' / ' + info.total, keys: ['N'], icon: I.next, kw: 'next ' + pyOf('下一首'), run: function () { P.next(); } });
        items.push({ group: '播放', title: '上一首', sub: '重播 / 切回', keys: ['B'], icon: I.prev, kw: 'prev ' + pyOf('上一首'), run: function () { P.prev(); } });
        var t2 = info.volume > 0 ? '静音' : '取消静音';
        items.push({ group: '播放', title: t2, sub: '当前音量 ' + Math.round(info.volume * 100) + '%', keys: ['M'], icon: I.mute, kw: 'mute 音量 volume ' + pyOf(t2), run: function () { P.mute(); } });
        var t3 = info.shuffle ? '关闭随机播放' : '开启随机播放';
        items.push({ group: '播放', title: t3, sub: '顺序 / 随机', keys: ['S'], icon: I.shuffle, kw: 'shuffle 随机 ' + pyOf(t3), run: function () {
          var b = $('[data-shuffle]'); if (b) b.click();
        } });
        items.push({ group: '播放', title: '跳到开头', sub: '从头开始听', icon: I.prev, kw: 'restart 重播 开头 ' + pyOf('跳到开头'), run: function () { P.seekTo(0); } });

        // 曲目：敲歌名就能直接放，不用先滚到播放器
        var tracks = ((CFG.musicCollection || {}).localTracks || []).slice();
        var curInfo = P.info();
        tracks.forEach(function (t, i) {
          var isCur = curInfo.index === i;
          items.push({
            group: '曲目', title: t.title || '未命名',
            sub: [t.artist, t.album, isCur ? (curInfo.playing ? '正在播放' : '当前曲目') : ''].filter(Boolean).join(' · '),
            icon: I.play,
            kw: 'play 播放 歌 曲目 track ' + (t.artist || '') + ' ' + (t.album || '') + ' ' + (t.en || ''),
            run: function () { P.playIndex(i); toast('正在播放 ' + (t.title || '')); }
          });
        });
      }

      THEMES.forEach(function (name) {
        var cur = (document.documentElement.getAttribute('data-theme') || 'cyan') === name;
        items.push({
          group: '主题', title: '主题 · ' + THEME_LABEL[name], sub: cur ? '当前' : name, icon: I.theme,
          kw: 'theme 颜色 color ' + name + ' ' + pyOf('主题') + ' ' + pyOf(THEME_LABEL[name]),
          run: function () { setTheme(name); toast('主题：' + THEME_LABEL[name]); }
        });
      });

      (CFG.socials || []).forEach(function (s) {
        items.push({
          group: '打开', title: s.name, sub: s.handle || s.desc || '', icon: I.link,
          kw: 'open 打开 ' + s.id + ' ' + (s.desc || ''),
          run: function () { window.open(s.url, '_blank', 'noopener'); }
        });
      });

      (CFG.hobbies || []).forEach(function (h) {
        (h.links || (h.link ? [h.link] : [])).forEach(function (l) {
          if (!l || !l.url) return;
          items.push({
            group: '打开', title: l.label, sub: l.hint || h.title, icon: I.link,
            kw: 'open 打开 ' + h.title,
            run: function () { window.open(l.url, '_blank', 'noopener'); }
          });
        });
      });

      items.push({ group: '其他', title: '网页搜索', sub: '百度 / Bing / Google', keys: ['/'], icon: I.search, kw: 'search web 搜索 引擎 百度 bing google', run: function () { if (window.QH_SEARCH) window.QH_SEARCH.open(); } });
      items.push({ group: '其他', title: '复制本站链接', sub: location.href.replace(/#.*$/, ''), icon: I.copy, kw: 'copy 链接 url share ' + pyOf('复制本站链接'), run: function () { copy(location.href.replace(/#.*$/, ''), '链接'); } });
      items.push({ group: '其他', title: '查看快捷键', sub: '键盘可以干的事', keys: ['?'], icon: I.key, kw: 'shortcut keys 帮助 help ' + pyOf('查看快捷键'), run: function () { showKeys(); } });

      /* 站内内容：一屏一页 + 非当前页 visibility:hidden，Ctrl+F 找不到别的页。
         这里补一个全站搜索——敲到关键词就跳到对应那一页。 */
      var cut = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; };
      var site = [];
      ((CFG.profile && CFG.profile.bio) || []).forEach(function (line) {
        var t = String(line).replace(/<[^>]+>/g, '');
        if (t.length > 6) site.push({ title: cut(t, 22), sub: '档案 · 自我介绍', page: 'profile', target: '#bio', kw: t });
      });
      (CFG.hobbies || []).forEach(function (h) {
        site.push({
          title: h.title + (h.en ? ' · ' + h.en : ''), sub: '领域 · ' + cut(h.desc, 24),
          page: 'hobbies', target: '[data-stage="' + h.id + '"]',
          kw: (h.desc || '') + ' ' + (h.tags || []).join(' ')
        });
      });
      (CFG.works || []).forEach(function (w, i) {
        var grid = document.getElementById('worksGrid');
        site.push({
          title: w.title + (w.en ? ' · ' + w.en : ''), sub: '作品 · ' + cut(w.desc, 24),
          page: 'works', target: grid ? grid.children[i] : null,
          kw: (w.desc || '') + ' ' + (w.tags || []).join(' ')
        });
      });
      site.forEach(function (s) {
        items.push({
          group: '站内', site: true, title: s.title, sub: s.sub, icon: I.search, kw: s.kw,
          run: function () { jump(s.page, s.target); }
        });
      });

      return items;
    }

    function showKeys() {
      toast('<kbd>Space</kbd>播放 <kbd>M</kbd>静音 <kbd>N</kbd>/<kbd>B</kbd>切歌 <kbd>T</kbd>主题 <kbd>/</kbd>搜索 <kbd>K</kbd>面板 <kbd>1</kbd>-<kbd>5</kbd>跳转 <kbd>?</kbd>帮助', 5600);
    }

    var all = [], view = [], sel = 0;

    // 模糊匹配：支持敲拼音首字母（"zt"→主题）、英文片段、跳过中间字符（"zhut"→主题）
    function fuzzy(hay, q) {
      var qi = 0, gaps = 0;
      for (var i = 0; i < hay.length && qi < q.length; i++) {
        if (hay[i] === q[qi]) qi++; else if (qi > 0) gaps++;
      }
      return qi === q.length ? Math.max(1, 40 - gaps) : 0;
    }

    function score(item, q) {
      if (!q) return item.site ? 0 : 1;      // 站内内容只在敲了字之后出现，否则默认列表会被淹没
      if (item.site && q.length < 2) return 0;  // 整段长文本，单字会刷屏
      var title = item.title.toLowerCase();
      var hay = (title + ' ' + (item.sub || '') + ' ' + (item.kw || '')).toLowerCase();
      if (title.indexOf(q) === 0) return 100;
      if (title.indexOf(q) >= 0) return 80;
      if (hay.indexOf(q) >= 0) return 60;
      return fuzzy(hay, q);
    }

    function render() {
      var q = (input.value || '').trim().toLowerCase();
      // 搜索时按相关度排序（同分保持原有顺序，结果不会跳动）；
      // 没搜索时保持命令表的原始分组顺序
      view = all.map(function (it, i) { return { it: it, s: score(it, q), i: i }; })
                .filter(function (x) { return x.s > 0; })
                .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
                .map(function (x) { return x.it; });

      if (sel >= view.length) sel = 0;

      if (!view.length) {
        list.innerHTML = '<li class="cmd-empty">没有匹配的命令</li>';
        if (countEl) countEl.textContent = '0';
        return;
      }

      var html = '', group = '';
      view.forEach(function (it, i) {
        if (!q && it.group !== group) {
          group = it.group;
          html += '<li class="cmd-group">' + esc(group) + '</li>';
        }
        html += '<li class="cmd-item' + (i === sel ? ' is-sel' : '') + '" role="option" data-i="' + i + '">' +
          '<span class="cmd-item-icon">' + it.icon + '</span>' +
          '<span class="cmd-item-body">' +
            '<div class="cmd-item-title">' + esc(it.title) + '</div>' +
            (it.sub ? '<div class="cmd-item-sub">' + esc(it.sub) + '</div>' : '') +
          '</span>' +
          (it.keys ? '<span class="cmd-item-keys">' + it.keys.map(function (k) { return '<kbd>' + esc(k) + '</kbd>'; }).join('') + '</span>' : '') +
        '</li>';
      });
      list.innerHTML = html;
      if (countEl) countEl.textContent = view.length + ' 项';

      var selEl = $('.cmd-item.is-sel', list);
      if (selEl && selEl.scrollIntoView) selEl.scrollIntoView({ block: 'nearest' });
    }

    function isOpen() { return !root.hidden; }
    function open() {
      if (isOpen()) return;
      root.hidden = false;
      all = build();
      sel = 0;
      input.value = '';
      render();
      document.body.style.overflow = 'hidden';
      setTimeout(function () { input.focus(); }, 20);
    }
    function close() {
      if (!isOpen()) return;
      root.hidden = true;
      document.body.style.overflow = '';
      if (openBtn) openBtn.focus();
    }
    function exec(i) {
      var it = view[i];
      if (!it) return;
      close();
      it.run();
    }

    input.addEventListener('input', function () { sel = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (view.length) { sel = (sel + 1) % view.length; render(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (view.length) { sel = (sel - 1 + view.length) % view.length; render(); } }
      else if (e.key === 'Enter') { e.preventDefault(); exec(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); if (view.length) { sel = (sel + (e.shiftKey ? -1 : 1) + view.length) % view.length; render(); } }
    });

    list.addEventListener('click', function (e) {
      var item = e.target.closest ? e.target.closest('.cmd-item') : null;
      if (item) exec(parseInt(item.getAttribute('data-i'), 10));
    });
    list.addEventListener('mousemove', function (e) {
      var item = e.target.closest ? e.target.closest('.cmd-item') : null;
      if (!item) return;
      var i = parseInt(item.getAttribute('data-i'), 10);
      if (i !== sel) { sel = i; render(); }
    });

    $$('[data-cmd-close]').forEach(function (n) { n.addEventListener('click', close); });
    if (openBtn) openBtn.addEventListener('click', function () { isOpen() ? close() : open(); });

    // 全局快捷键
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); isOpen() ? close() : open(); return; }
      if (e.key === 'Escape' && isOpen()) { e.preventDefault(); close(); return; }
      if (isOpen()) return;   // 面板打开时不响应下面的单键

      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // 焦点在互动舞台里（贪吃蛇吃 WASD / 方向键）时，单键全部让给舞台，
      // 否则玩蛇按 S 向下走会顺带切换随机播放
      var tgt = e.target;
      if (tgt && tgt.closest && tgt.closest('[data-stage]')) return;
      // 焦点在按钮 / 链接 / 曲目行上时，空格留给它们自己——原生语义就是"激活"
      if (e.key === ' ' && tgt && tgt.closest && tgt.closest('button,a,.track-row')) return;

      if (e.key === ' ') { e.preventDefault(); if (P) P.toggle(); }
      else if (k === 'm') { if (P) P.mute(); }
      else if (k === 'n') { if (P) P.next(); }
      else if (k === 'b') { if (P) P.prev(); }
      else if (k === 's') { var sb = $('[data-shuffle]'); if (sb) sb.click(); }
      else if (k === 't') {
        var cur = document.documentElement.getAttribute('data-theme') || 'cyan';
        var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
        setTheme(next);
        toast('主题：' + THEME_LABEL[next]);
      }
      else if (k === 'g' || k === 'h') { jump('home'); }
      else if (k === 'k') { e.preventDefault(); open(); }
      else if (k >= '1' && k <= '5') { jump(['profile', 'hobbies', 'works', 'terminal', 'connect'][+k - 1]); }
      else if (k === '?' || (k === '/' && e.shiftKey)) { showKeys(); }
    });

    window.QH_CMD = { open: open, close: close };
  })();

  /* ------------------------------------------------------------
     17. 导航栏：主题切换按钮 + 正在播放指示器
     ------------------------------------------------------------ */
  (function navExtras() {
    var themeBtn = $('#themeBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') || 'cyan';
        var next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
        setTheme(next);
        toast('主题：' + { cyan: '青蓝', violet: '紫', matrix: '矩阵绿', amber: '琥珀' }[next]);
      });
    }

    var now = $('#navNow'), nowText = $('#navNowText');
    if (!now || !nowText) return;
    var panel = $('.collection');

    /* 播放/暂停后不要收起：暂停态也留着，才能再点一下继续 */
    document.addEventListener('qh:player-state', function (e) {
      var d = e.detail || {};
      if (d.title) nowText.textContent = d.title;
      now.hidden = false;
      now.classList.toggle('is-paused', !d.playing);
      now.setAttribute('aria-label', d.playing ? '正在播放，点击暂停' : '已暂停，点击继续');
      now.title = d.playing ? '点击暂停 · 双击跳到播放器' : '点击继续 · 双击跳到播放器';
      now.setAttribute('aria-pressed', d.playing ? 'true' : 'false');
    });

    /* 单击＝暂停/继续；双击＝跳到播放器（想调音量/换歌时用） */
    now.addEventListener('click', function () {
      if (window.QH_PLAYER) window.QH_PLAYER.toggle();
    });
    now.addEventListener('dblclick', function (e) {
      e.preventDefault();
      if (window.QH_PAGER) { window.QH_PAGER.go('hobbies', { scrollTo: panel }); return; }
      if (panel) panel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
  })();

  /* ------------------------------------------------------------
     18. 页脚读数
     ------------------------------------------------------------
     刻度导航（右侧那道刻度）已经交给 js/pager.js：它知道现在停在第几页，
     这里只留页脚那排实时读数。
     ------------------------------------------------------------ */
  (function instruments() {
    /* 页脚读数：全是真实数据，换主题、拖窗口大小都会跟着变 */
    var sys = $('#footerSys');
    if (sys) {
      var paint = function () {
        var theme = document.documentElement.getAttribute('data-theme') || 'cyan';
        var tracks = ((CFG.musicCollection || {}).localTracks || []).length;
        sys.innerHTML =
          '<span>VIEWPORT <b>' + window.innerWidth + '×' + window.innerHeight + '</b></span>' +
          '<span>THEME <b>' + esc(theme.toUpperCase()) + '</b></span>' +
          '<span>TRACKS <b>' + (tracks < 10 ? '0' : '') + tracks + '</b></span>' +
          '<span>LOAD <b>' + (performance.now() / 1000).toFixed(2) + 's</b></span>';
      };
      /* UPDATED：取页面自身的 Last-Modified（Netlify 每次部署都会更新），
         本地 file:// 打开时拿不到就退回构建日期 */
      var updEl = $('#footerUpdated');
      if (updEl) {
        var mod = new Date(document.lastModified);
        var ok = !isNaN(mod.getTime()) && mod.getFullYear() > 2000;
        var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };
        // 这一格同时是 RSS 入口：只改里面那层文字，保留 <a>
        var txt = ok
          ? mod.getFullYear() + '.' + pad2(mod.getMonth() + 1) + '.' + pad2(mod.getDate())
          : CFG.changelog && CFG.changelog[0] ? CFG.changelog[0].date.replace(/-/g, '.') : '2026.12.12';
        var link = updEl.querySelector('a');
        if (link) { link.textContent = txt; link.title = 'RSS 订阅更新' + (ok ? ' · 最后部署 ' + mod.toLocaleString() : ''); }
        else { updEl.textContent = txt; }
      }

      /* NOW PLAYING：播放器或单曲卡开始放歌时，页脚这格跟着换成曲名 */
      var nowEl = $('#footerNow');
      var setNow = function (title) {
        if (!nowEl) return;
        nowEl.textContent = title || 'IDLE';
        nowEl.title = title || '';
      };
      document.addEventListener('qh:player-state', function (e) {
        var d = e.detail || {};
        setNow(d.playing ? (d.title || '正在播放') : 'IDLE');
      });
      document.addEventListener('qh:ambient-play', function () {
        var t = document.querySelector('.music-title');
        setNow(t ? t.textContent.replace(/\s+/g, ' ').trim() : '正在播放');
      });

      var timer = 0;
      window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(paint, 200); });
      document.addEventListener('qh:theme', paint);
      paint();
    }
  })();

  /* ------------------------------------------------------------
     19. 网页搜索（百度 / Bing / Google）
     ------------------------------------------------------------
     两个入口、一套状态：
     · 首屏常驻搜索条（#heroSearch）——每天打开直接敲，桌面端加载完自动聚焦
     · 居中浮层（#search）——滚到页面中间时按 / 或点导航栏地球图标
     Tab / Shift+Tab 循环切引擎，Enter 搜索，Esc 收起；引擎记在 localStorage，
     最近 5 次查询也记着（只存本机），点一下就能再搜一次。
     结果页一律在新标签打开，站子不跳走。
     ------------------------------------------------------------ */
  (function webSearch() {
    var ENGINES = {
      baidu:  { label: '百度',   url: 'https://www.baidu.com/s?wd=',      host: 'baidu.com' },
      bing:   { label: 'Bing',   url: 'https://www.bing.com/search?q=',   host: 'bing.com' },
      google: { label: 'Google', url: 'https://www.google.com/search?q=', host: 'google.com' }
    };
    var ORDER = ['baidu', 'bing', 'google'];
    var RECENT_KEY = 'qh_recent';
    var engine = 'baidu';
    try {
      var saved = localStorage.getItem('qh_engine');
      if (ENGINES[saved]) engine = saved;
    } catch (e) { /* ignore */ }

    // 浮层
    var root = $('#search'), input = $('#searchInput'), form = $('#searchForm');
    var openBtn = $('#searchBtn'), hostEl = $('#searchEngineUrl');
    var tabs = root ? $$('[data-engine]', root) : [];
    // 首屏搜索条
    var hero = $('#heroSearch'), heroInput = $('#heroSearchInput'), heroRecent = $('#heroRecent');
    var heroTabs = hero ? $$('[data-engine]', hero) : [];

    function paintTabs(list) {
      list.forEach(function (b) {
        var on = b.getAttribute('data-engine') === engine;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
    }

    function paint() {
      var ph = '用 ' + ENGINES[engine].label + ' 搜索…';
      paintTabs(tabs);
      paintTabs(heroTabs);
      if (input) input.placeholder = ph;
      if (heroInput) heroInput.placeholder = ph;
      if (hostEl) hostEl.textContent = ENGINES[engine].host;
    }

    function setEngine(name) {
      if (!ENGINES[name]) return;
      engine = name;
      try { localStorage.setItem('qh_engine', name); } catch (e) { /* ignore */ }
      paint();
    }

    function step(dir, focusEl) {
      var i = ORDER.indexOf(engine);
      setEngine(ORDER[(i + dir + ORDER.length) % ORDER.length]);
      if (focusEl) focusEl.focus();
    }

    function go(q) {
      q = (q || '').trim();
      if (!q) return false;
      window.open(ENGINES[engine].url + encodeURIComponent(q), '_blank', 'noopener');
      return true;
    }

    // 记一笔最近搜索再打开结果页：首屏条 / 浮层 / 终端三个入口共用
    function submitQuery(q) {
      q = (q || '').trim();
      if (!q) return false;
      pushRecent(q);
      return go(q);
    }

    /* ---------- 最近搜索（只存本机，不上传） ---------- */
    function readRecent() {
      try {
        var raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
        if (!Array.isArray(raw)) return [];
        return raw.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 5);
      } catch (e) { return []; }
    }

    function pushRecent(q) {
      var list = readRecent().filter(function (x) { return x !== q; });
      list.unshift(q);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5))); } catch (e) { /* ignore */ }
    }

    function paintRecent() {
      if (!heroRecent) return;
      var list = readRecent();
      if (!list.length) { heroRecent.hidden = true; heroRecent.innerHTML = ''; return; }
      heroRecent.innerHTML =
        '<div class="hs-recent-head"><span>最近搜索</span><button type="button" data-recent-clear>清除</button></div>' +
        list.map(function (q) {
          return '<button type="button" class="hs-recent-item" data-q="' + esc(q) + '">' +
              '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              '<span>' + esc(q) + '</span>' +
            '</button>';
        }).join('');
      heroRecent.hidden = false;
    }

    /* ---------- 浮层 ---------- */
    function isOpen() { return !!(root && !root.hidden); }

    function open() {
      if (!root || isOpen()) return;
      if (window.QH_CMD) QH_CMD.close();   // 不和命令面板叠着开
      root.hidden = false;
      paint();
      document.body.style.overflow = 'hidden';
      setTimeout(function () { input.focus(); input.select(); }, 20);
    }

    function close() {
      if (!isOpen()) return;
      root.hidden = true;
      document.body.style.overflow = '';
      if (openBtn) openBtn.focus();
    }

    if (root && input && form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = input.value.trim();
        if (!q) { input.focus(); return; }
        if (submitQuery(q)) { input.value = ''; close(); }
      });

      tabs.forEach(function (b) {
        b.addEventListener('click', function () { setEngine(b.getAttribute('data-engine')); input.focus(); });
      });

      // Tab / Shift+Tab 循环切引擎（和命令面板里 Tab 的语义一致），不占数字键
      input.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        e.preventDefault();
        step(e.shiftKey ? -1 : 1, input);
      });

      $$('[data-search-close]').forEach(function (n) { n.addEventListener('click', close); });
      if (openBtn) openBtn.addEventListener('click', function () { isOpen() ? close() : open(); });
    }

    /* ---------- 首屏搜索条 ---------- */
    var autoFocusing = false;

    if (hero && heroInput) {
      hero.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = heroInput.value.trim();
        if (!q) { heroInput.focus(); return; }
        if (submitQuery(q)) {
          heroInput.value = '';
          if (heroRecent) heroRecent.hidden = true;
        }
      });

      heroTabs.forEach(function (b) {
        b.addEventListener('click', function () { setEngine(b.getAttribute('data-engine')); heroInput.focus(); });
      });

      heroInput.addEventListener('focus', function () {
        if (!autoFocusing && !heroInput.value.trim()) paintRecent();
      });
      heroInput.addEventListener('click', function () {
        if (!heroInput.value.trim()) paintRecent();
      });
      heroInput.addEventListener('input', function () {
        if (heroRecent) heroRecent.hidden = true;
      });
      heroInput.addEventListener('blur', function () {
        // 延后收起：否则点"最近搜索"的那一下会先被 blur 吞掉
        setTimeout(function () { if (heroRecent) heroRecent.hidden = true; }, 140);
      });
      heroInput.addEventListener('keydown', function (e) {
        if (e.key === 'Tab') { e.preventDefault(); step(e.shiftKey ? -1 : 1, heroInput); return; }
        if (e.key === 'Escape') heroInput.blur();
      });

      if (heroRecent) {
        heroRecent.addEventListener('click', function (e) {
          var clear = e.target.closest ? e.target.closest('[data-recent-clear]') : null;
          if (clear) {
            try { localStorage.removeItem(RECENT_KEY); } catch (err) { /* ignore */ }
            heroRecent.hidden = true;
            heroRecent.innerHTML = '';
            heroInput.focus();
            return;
          }
          var item = e.target.closest ? e.target.closest('[data-q]') : null;
          if (!item) return;
          var q = item.getAttribute('data-q');
          heroRecent.hidden = true;
          if (submitQuery(q)) heroInput.value = '';
        });
      }

      // 天天打开就是来搜索的：桌面端等开机层收掉再聚焦。
      // 如果这段时间里用户已经点了别的东西，就不抢焦点。
      if (isFinePointer && !location.hash) {
        setTimeout(function () {
          var active = document.activeElement;
          if (active && active !== document.body && active !== document.documentElement) return;
          autoFocusing = true;
          try { heroInput.focus({ preventScroll: true }); } catch (err) { heroInput.focus(); }
          autoFocusing = false;
        }, 1900);
      }
    }

    /* ---------- 全局快捷键 ---------- */
    document.addEventListener('keydown', function (e) {
      if (isOpen()) {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        return;
      }
      if (e.key !== '/') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var tgt = e.target, tag = tgt && tgt.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (tgt && tgt.closest && tgt.closest('[data-stage]')) return;
      e.preventDefault();
      open();
    });

    paint();
    window.QH_SEARCH = { open: open, close: close, search: submitQuery };
  })();

  /* ------------------------------------------------------------
     20. 图片灯箱
     ------------------------------------------------------------
     入口在爱好卡的 gallery 配置里（现在只有游戏卡的「天际摄影」）。
     全屏放映：←/→ 翻页、Esc 关、点背景也关；打开时锁 body 滚动，
     关闭后焦点回到触发按钮；手机上可以左右滑。
     图还没放进项目时显示提示，而不是一张破图。
     ------------------------------------------------------------ */
  (function lightbox() {
    var root = $('#lb');
    if (!root) return;
    var img = $('#lbImg'), lbSrc = $('#lbSrc'), missing = $('#lbMissing'), pathEl = $('#lbPath');
    var capText = $('#lbText'), countEl = $('#lbCount');
    var prevBtn = $('[data-lb-prev]', root), nextBtn = $('[data-lb-next]', root);
    var closeBtn = $('.lb-close', root);
    var list = [], idx = 0, lastTrigger = null, warmed = {};

    var pad2 = function (n) { return (n < 10 ? '0' : '') + n; };

    function itemsOf(gid) {
      var out = [];
      (CFG.hobbies || []).forEach(function (h) {
        (h.galleries || []).forEach(function (g) {
          if (!g || g.id !== gid || !g.images) return;
          g.images.forEach(function (im) {
            if (im && im.src) out.push({ src: im.src, caption: im.caption || '' });
          });
        });
      });
      return out;
    }

    function paintMissing(on) {
      if (missing) missing.hidden = !on;
      if (img) img.hidden = on;
    }

    function show(i) {
      if (!list.length) return;
      idx = ((i % list.length) + list.length) % list.length;
      var it = list[idx];
      paintMissing(false);
      if (pathEl) pathEl.textContent = it.src;
      if (img) {
        img.alt = it.caption || '天际摄影';
        var av = avifOf(it.src);
        if (lbSrc) { if (av) lbSrc.srcset = av; else lbSrc.removeAttribute('srcset'); }
        img.src = it.src;
      }
      if (capText) capText.textContent = it.caption || '';
      if (countEl) countEl.textContent = pad2(idx + 1) + ' / ' + pad2(list.length);
      var multi = list.length > 1;
      if (prevBtn) prevBtn.hidden = !multi;
      if (nextBtn) nextBtn.hidden = !multi;
      // 预热前后各一张，翻页不白屏
      [-1, 1].forEach(function (d) {
        var t = list[(idx + d + list.length) % list.length];
        if (t && !warmed[t.src]) {
          warmed[t.src] = 1;
          var p = new Image(); p.src = t.src;
          var pa = avifOf(t.src);
          if (pa) { var q = new Image(); q.src = pa; }
        }
      });
    }

    function open(id, trigger) {
      list = itemsOf(id);
      if (!list.length) return;
      lastTrigger = trigger || null;
      root.hidden = false;
      document.body.style.overflow = 'hidden';
      show(0);
      if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 20);
    }

    function close() {
      if (root.hidden) return;
      root.hidden = true;
      document.body.style.overflow = '';
      if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
    }

    if (img) {
      img.addEventListener('error', function () {
        paintMissing(true);
        if (capText) capText.textContent = '这张图还没放进来';
      });
    }

    $$('[data-gallery]').forEach(function (btn) {
      btn.addEventListener('click', function () { open(btn.getAttribute('data-gallery'), btn); });
    });
    $$('[data-lb-close]', root).forEach(function (n) { n.addEventListener('click', close); });
    if (prevBtn) prevBtn.addEventListener('click', function () { show(idx - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { show(idx + 1); });

    // 捕获阶段拦下来：灯箱开着时，Space / M / 数字这些全局快捷键都不该生效
    window.addEventListener('keydown', function (e) {
      if (root.hidden) return;
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    }, true);

    // 手机上左右滑
    var sx = 0, sy = 0;
    root.addEventListener('touchstart', function (e) {
      if (!e.touches.length) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (!e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    window.QH_LIGHTBOX = { open: open, close: close };
  })();

  /* ============================================================
   * 14. 首屏天气（open-meteo 出数据，IP 定位出位置）
   * ------------------------------------------------------------
   *  位置优先级：localStorage 里 6 小时的定位结果 > IP 定位 > config 默认城市。
   *  IP 服务按顺序试，谁先答应用谁；全挂了就用默认坐标。
   *  关键细节：国内 IP 库常把江苏的用户标成苏州/上海，所以只要 IP 落在
   *  和默认城市同一个省，就仍然显示默认城市名（南京），只是用 IP 的坐标算天气。
   *  这样人在南京时不会跳成邻市，出门到外省又会自动跟随。
   * ============================================================ */
  (function weather() {
    var box = document.getElementById('heroWeather');
    var cfg = CFG.weather;
    if (!box || !cfg || !cfg.enabled) return;

    // WMO 天气代码 → [中文, 图标]
    var ICONS = {
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
      cloud: '<path d="M7.5 18h9a3.8 3.8 0 0 0 .5-7.56A5.4 5.4 0 0 0 6.3 11.2 3.4 3.4 0 0 0 7.5 18Z"/>',
      rain: '<path d="M7.5 15h9a3.8 3.8 0 0 0 .5-7.56A5.4 5.4 0 0 0 6.3 8.2 3.4 3.4 0 0 0 7.5 15Z"/><path d="M8.5 18.5l-1 2M12.5 18.5l-1 2M16.5 18.5l-1 2"/>',
      snow: '<path d="M7.5 15h9a3.8 3.8 0 0 0 .5-7.56A5.4 5.4 0 0 0 6.3 8.2 3.4 3.4 0 0 0 7.5 15Z"/><path d="M8 19h.01M12 19h.01M16 19h.01M10 21.4h.01M14 21.4h.01"/>',
      fog: '<path d="M4 10h16M6 14h12M4 18h16"/>',
      storm: '<path d="M7.5 14h9a3.8 3.8 0 0 0 .5-7.56A5.4 5.4 0 0 0 6.3 7.2 3.4 3.4 0 0 0 7.5 14Z"/><path d="M12.5 15.5l-2 3.5h3L12 23"/>'
    };
    var MAP = {
      0: ['晴', 'sun'], 1: ['少云', 'sun'], 2: ['多云', 'cloud'], 3: ['阴', 'cloud'],
      45: ['雾', 'fog'], 48: ['雾凇', 'fog'],
      51: ['毛毛雨', 'rain'], 53: ['毛毛雨', 'rain'], 55: ['毛毛雨', 'rain'],
      56: ['冻雨', 'rain'], 57: ['冻雨', 'rain'],
      61: ['小雨', 'rain'], 63: ['中雨', 'rain'], 65: ['大雨', 'rain'],
      66: ['冻雨', 'rain'], 67: ['冻雨', 'rain'],
      71: ['小雪', 'snow'], 73: ['中雪', 'snow'], 75: ['大雪', 'snow'], 77: ['雪粒', 'snow'],
      80: ['阵雨', 'rain'], 81: ['阵雨', 'rain'], 82: ['强阵雨', 'rain'],
      85: ['阵雪', 'snow'], 86: ['阵雪', 'snow'],
      95: ['雷阵雨', 'storm'], 96: ['雷阵雨', 'storm'], 99: ['雷暴', 'storm']
    };

    // 城市英文名 → 中文（没收录的照原样显示）
    var CITY_CN = {
      Beijing: '北京', Shanghai: '上海', Guangzhou: '广州', Shenzhen: '深圳',
      Nanjing: '南京', Hangzhou: '杭州', Suzhou: '苏州', Chengdu: '成都',
      Wuhan: '武汉', "Xi'an": '西安', Chongqing: '重庆', Tianjin: '天津',
      Changsha: '长沙', Zhengzhou: '郑州', Qingdao: '青岛', Dalian: '大连',
      Xiamen: '厦门', Fuzhou: '福州', Hefei: '合肥', Jinan: '济南',
      Kunming: '昆明', Nanning: '南宁', Harbin: '哈尔滨', Shenyang: '沈阳',
      Shijiazhuang: '石家庄', Taiyuan: '太原', Nanchang: '南昌', Guiyang: '贵阳',
      Lanzhou: '兰州', Urumqi: '乌鲁木齐', Wuxi: '无锡', Ningbo: '宁波',
      Changzhou: '常州', Nantong: '南通', Xuzhou: '徐州', Yangzhou: '扬州'
    };

    // 省份英文名 → 中文（用来判断"同省"）
    var PROV_CN = {
      Jiangsu: '江苏', Zhejiang: '浙江', Anhui: '安徽', Shanghai: '上海',
      Beijing: '北京', Tianjin: '天津', Chongqing: '重庆', Guangdong: '广东',
      Shandong: '山东', Henan: '河南', Hubei: '湖北', Hunan: '湖南',
      Sichuan: '四川', Fujian: '福建', Jiangxi: '江西', Hebei: '河北',
      Shanxi: '山西', Shaanxi: '陕西', Liaoning: '辽宁', Jilin: '吉林',
      Heilongjiang: '黑龙江', Yunnan: '云南', Guizhou: '贵州', Guangxi: '广西',
      Gansu: '甘肃', Qinghai: '青海', Ningxia: '宁夏', Xinjiang: '新疆',
      Tibet: '西藏', Xizang: '西藏', Hainan: '海南', InnerMongolia: '内蒙古',
      'Inner Mongolia': '内蒙古'
    };

    // 国家/地区中文名：城市名没收录、又不是中国时，用它兜底（比如走代理出口在香港）
    var COUNTRY_CN = {
      HK: '香港', TW: '台湾', MO: '澳门', CN: '中国', SG: '新加坡', JP: '日本',
      KR: '韩国', US: '美国', GB: '英国', CA: '加拿大', AU: '澳大利亚', NZ: '新西兰',
      DE: '德国', FR: '法国', NL: '荷兰', IT: '意大利', ES: '西班牙', RU: '俄罗斯',
      TH: '泰国', MY: '马来西亚', VN: '越南', PH: '菲律宾', ID: '印尼', IN: '印度',
      AE: '阿联酋', TR: '土耳其', BR: '巴西'
    };

    // 依次尝试的 IP 定位服务；pick() 统一成 { lat, lon, city, region, cc }
    var PROVIDERS = [
      {
        url: 'https://ipinfo.io/json',
        pick: function (j) {
          if (!j || !j.loc) return null;
          var a = String(j.loc).split(',');
          if (a.length !== 2) return null;
          return { lat: parseFloat(a[0]), lon: parseFloat(a[1]), city: j.city, region: j.region, cc: j.country };
        }
      },
      {
        url: 'https://api.ip.sb/geoip',
        pick: function (j) {
          if (!j || !j.latitude) return null;
          return { lat: j.latitude, lon: j.longitude, city: j.city, region: j.region, cc: j.country_code };
        }
      },
      {
        url: 'https://freeipapi.com/api/json',
        pick: function (j) {
          if (!j || !j.latitude) return null;
          return { lat: j.latitude, lon: j.longitude, city: j.cityName, region: j.regionName, cc: j.countryCode };
        }
      },
      {
        url: 'https://ipwho.is/',
        pick: function (j) {
          if (!j || j.success === false || !j.latitude) return null;
          return { lat: j.latitude, lon: j.longitude, city: j.city, region: j.region, cc: j.country_code };
        }
      }
    ];

    var WKEY = 'qh_weather', GKEY = 'qh_geo';
    var W_TTL = 30 * 60e3;      // 天气缓存 30 分钟
    var G_TTL = 6 * 3600e3;     // 定位缓存 6 小时

    function near(a, b) { return Math.abs(a - b) < 0.8; }

    function provOf(region) {
      if (!region) return '';
      return PROV_CN[String(region).trim()] || '';
    }

    function paint(cur, loc) {
      if (!cur || cur.temperature_2m == null) return;
      var t = Math.round(cur.temperature_2m);
      var pair = MAP[cur.weather_code] || ['—', 'cloud'];
      var feel = cur.apparent_temperature == null ? null : Math.round(cur.apparent_temperature);
      $('.hw-city', box).textContent = loc.city;
      $('.hw-temp', box).textContent = t + '°';
      $('.hw-cond', box).textContent = pair[0];
      $('.hw-icon', box).innerHTML = ICONS[pair[1]] || ICONS.cloud;
      box.title = loc.city + ' ' + t + '°C ' + pair[0] +
                  (feel != null && feel !== t ? '（体感 ' + feel + '°C）' : '') +
                  (loc.note ? ' · ' + loc.note : '');
      box.setAttribute('aria-label', loc.city + '当前天气 ' + t + ' 度 ' + pair[0]);
      box.hidden = false;
    }

    function loadWeather(loc) {
      var key = WKEY + '_' + loc.lat.toFixed(2) + ',' + loc.lon.toFixed(2);
      var cached = null;
      try { cached = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) { cached = null; }
      if (cached && cached.t && Date.now() - cached.t < W_TTL) { paint(cached.d, loc); return; }

      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 7000) : 0;
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + loc.lat + '&longitude=' + loc.lon +
            '&current=temperature_2m,apparent_temperature,weather_code&timezone=auto',
            ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (timer) clearTimeout(timer);
          var cur = j && j.current;
          if (!cur) return;
          paint(cur, loc);
          try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: cur })); } catch (e) {}
        })
        .catch(function () { if (timer) clearTimeout(timer); });
    }

    function withLocation() {
      var fallback = { lat: cfg.lat, lon: cfg.lon, city: cfg.city };
      if (!cfg.useIP) { loadWeather(fallback); return; }

      var geo = null;
      try { geo = JSON.parse(localStorage.getItem(GKEY) || 'null'); } catch (e) { geo = null; }
      if (geo && geo.t && geo.lat && !geo.abroad && Date.now() - geo.t < G_TTL) {
        loadWeather({ lat: geo.lat, lon: geo.lon, city: geo.city || cfg.city });
        return;
      }

      var idx = 0;
      function next() {
        if (idx >= PROVIDERS.length) { loadWeather(fallback); return; }
        var p = PROVIDERS[idx++];
        var ctrl = window.AbortController ? new AbortController() : null;
        var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 4000) : 0;
        fetch(p.url, ctrl ? { signal: ctrl.signal } : undefined)
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (timer) clearTimeout(timer);
            var hit = p.pick(j);
            if (!hit || !isFinite(hit.lat) || !isFinite(hit.lon)) { next(); return; }

            var cc = String(hit.cc || '').toUpperCase();
            // 方案 B：出口 IP 不在中国大陆（多半是代理/加速器），不跟随，直接用默认城市
            if (cc && cc !== 'CN') {
              try {
                localStorage.setItem(GKEY, JSON.stringify({ t: Date.now(), abroad: 1 }));
              } catch (e) {}
              loadWeather({ lat: cfg.lat, lon: cfg.lon, city: cfg.city,
                            note: COUNTRY_CN[cc] ? '出口 IP 在' + COUNTRY_CN[cc] + '，已用默认城市' : '出口 IP 在境外，已用默认城市' });
              return;
            }
            var sameProv = cfg.region && provOf(hit.region) === cfg.region;
            var sameCity = near(hit.lat, cfg.lat) && near(hit.lon, cfg.lon);
            var city;
            if (sameProv || sameCity) city = cfg.city;
            else if (CITY_CN[hit.city]) city = CITY_CN[hit.city];
            else city = hit.city || cfg.city;

            var loc = { lat: hit.lat, lon: hit.lon, city: city };
            try {
              localStorage.setItem(GKEY, JSON.stringify({ t: Date.now(), lat: loc.lat, lon: loc.lon, city: loc.city }));
            } catch (e) {}
            loadWeather(loc);
          })
          .catch(function () { if (timer) clearTimeout(timer); next(); });
      }
      next();
    }

    withLocation();
  })();

  /* 卡片 / 图集都是脚本现渲染的：pager.js 在解析期跑揭示动画时它们还不存在，
     这里补跑一次，直接带 #hash 打开（或刷新）时才不会整页空白 */
  window.addEventListener('load', function () {
    if (window.QH_PAGER && window.QH_PAGER.revealCurrent) window.QH_PAGER.revealCurrent();
  });
  if (window.QH_PAGER && window.QH_PAGER.revealCurrent) window.QH_PAGER.revealCurrent();

})();
