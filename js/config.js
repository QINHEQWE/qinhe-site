/* ============================================================
 *  QINHE · 个人站点内容配置
 *  ------------------------------------------------------------
 *  想改内容？只改这个文件就够了，HTML / CSS 都不用动。
 *  改完保存，刷新浏览器即可看到效果。
 * ============================================================ */

window.SITE_CONFIG = {
  /* ---------- 基本身份 ---------- */
  name: 'QINHE',
  // 首页大标题下面循环打字机效果的短句
  roles: ['游戏玩家', 'AI 探索者', '音乐爱好者', '数字世界居民'],
  // 一句话介绍（显示在首页）
  intro: '在游戏里构建世界，在 AI 里探索未知，在音乐里安放情绪。',
  // 所在城市（显示在档案卡里，可以填真实城市）
  city: '地球 · 某个有网的角落',

  /* ---------- 档案卡 ---------- */
  profile: {
    code: 'QH-0001',
    status: 'ONLINE',
    bio: [
      '你好，我是 QINHE。',
      '我把时间花在三件事上：打游戏、折腾 AI、听音乐。游戏是最早教会我「规则」的东西——在有限的规则里找到最优解；AI 让我第一次看到机器也能「思考」的轮廓；音乐则负责在两者之间留出呼吸的空隙。',
      '我也是个天际 MOD 爱好者，喜欢折腾画面、材质和光影，把游戏世界调成自己喜欢的样子。',
      '这个站点是和 AI 一起搭出来的：没有框架、没有外部依赖，页面、终端、播放器都是一边聊一边改出来的。'
    ],
    // 标签：可以随便加
    tags: ['单机游戏', '联机开黑', '天际MOD', '大模型', 'Agent', '本地部署', '提示工程', '合成器', '深夜歌单']
  },

  /* ---------- 三大爱好（卡片内容） ---------- */
  hobbies: [
    {
      id: 'game',
      no: '01',
      title: '游戏',
      en: 'GAMING',
      desc: '从独立小品到开放世界，好的游戏是「可交互的叙事」。这里藏了一个小游戏，方向键或 WASD 就能玩。',
      tags: ['单机', '联机', '独立游戏', '开放世界'],
      stat: { label: '最高分', value: '—' },   // 运行时会自动替换成真实最高分
      // 卡片底部的外链按钮（支持多个）；label / url / hint 都可以改
      links: [
        { label: 'NexusMods 个人主页', hint: '天际 MOD · 我的作品', url: 'https://www.nexusmods.com/profile/QINHE777' },
        { label: '心同人站', hint: '我的另一个网站', url: 'https://hsinfox.netlify.app/#home' }
      ],
      // 卡片底部的图集入口：一个爱好可以挂多个图集，点开都是全屏灯箱
      // 图片放 images/skyrim/，文件名和下面一致就行；加图只在对应数组里加一条
      galleries: [
        {
          id: 'scenery',
          label: '天际景色',
          images: [
            { src: 'images/skyrim/scenery-01.jpg', caption: '高山草甸 · 雪峰与晨雾' },
            { src: 'images/skyrim/scenery-02.jpg', caption: '北境海岸 · 日出与雪原' },
            { src: 'images/skyrim/scenery-03.jpg', caption: '长廊 · 烛火与货栈' },
            { src: 'images/skyrim/scenery-04.jpg', caption: '大图书馆 · 穹顶与吊灯' }
          ]
        },
        {
          id: 'character',
          label: '天际角色',
          images: [
            { src: 'images/skyrim/character-01.jpg', caption: '绿光下 · 圆框眼镜' },
            { src: 'images/skyrim/character-02.jpg', caption: '冷蓝 · 侧影' },
            { src: 'images/skyrim/character-03.jpg', caption: '阳光里 · 黑裙与金发' },
            { src: 'images/skyrim/character-04.jpg', caption: '酒馆 · 炉火与烤架' }
          ]
        }
      ]
    },
    {
      id: 'ai',
      no: '02',
      title: 'AI',
      en: 'INTELLIGENCE',
      desc: '把模型当工具，把好奇心当燃料。聊大模型、Agent、本地部署，以及「它到底是怎么学会说话的」。',
      tags: ['大模型', 'Agent', '本地部署', '提示工程'],
      stat: { label: '网络结构', value: '3-5-5-2' },
      links: [
        { label: '选模型 · 模真真', hint: '能力 / 价格对比', url: 'https://mozhenzhen.com/models' },
        { label: '高质量提示词 · LangGPT', hint: '结构化提示词框架', url: 'https://github.com/langgptai/LangGPT' }
      ]
    },
    {
      id: 'music',
      no: '03',
      title: '音乐',
      en: 'MUSIC',
      desc: '最近在听的歌。点播放，从这张封面开始听。',
      tags: ['氛围', '合成器', '后摇', '深夜歌单'],
      stat: { label: '时长', value: '3:37' },
      // 卡片舞台上展示的单曲：独立于下方播放器，只播这一首
      track: {
        title: 'Made of Stars',
        artist: '平原綾香',
        album: 'Shine',
        src: 'audio/made-of-stars.mp3',
        cover: 'audio/covers/27969060.jpg',
        duration: 217
      },
      // 卡片底部的外链按钮（支持多个）；label / url / hint 都可以改
      links: [
        { label: 'gdstudio 音乐站', hint: 'music.gdstudio.xyz', url: 'https://music.gdstudio.xyz/' },
        { label: 'liumingye 音乐站', hint: 'so.liumingye.cn', url: 'https://so.liumingye.cn/#/' },
        { label: 'gequbao 音乐站', hint: 'gequbao.com', url: 'https://www.gequbao.com/' }
      ]
    }
  ],

  /* ---------- 作品（独立一页 #works） ----------
     加一条就多一张卡：
       no   序号（左上）        title 标题        en 英文副标
       desc 说明                tags 标签         meta 右上角状态
       link 底部入口 { label, url }，url 写 "#hobbies" 就是站内跳转
     -------------------------------------------------- */
  works: [
    {
      no: '01',
      title: '我的天际',
      en: 'MY SKYRIM',
      desc: '画面整合：底子是 Community Shaders 的白菜预设，光照、材质、天气各调过一轮。附带一个纯 AI 打包的 SKSE 插件合集，零手工，装上就能用。',
      tags: ['!Community Shaders', '材质', '光影', 'SKSE'],
      meta: 'MOD · 合集',
      images: ['images/skyrim/scenery-04.jpg', 'images/skyrim/scenery-02.jpg'],
      alts: ['天际 · 冬堡学院图书馆内景，暖色烛光', '天际 · 雪原日落，远处冰海与两个旅人'],
      // 卡片里只显示 600 多像素宽，用 800px 缩略图；灯箱走 hobbies[].galleries 的原图
      thumbs: ['images/skyrim/thumb/scenery-04.jpg', 'images/skyrim/thumb/scenery-02.jpg'],
      dl: {
        label: '下载 MOD 合集',
        url: 'https://wwbsg.lanzouq.com/iRypN4jg6ndc',
        pass: '66v0',
        meta: '蓝奏云 · .rar · 整包'
      },
      link: { label: 'NexusMods 主页', url: 'https://www.nexusmods.com/profile/QINHE777' }
    },
    {
      no: '02',
      title: '心同人站',
      en: 'HSINFOX',
      desc: '另一个站点。长滚动、分区的叙事型页面，也是这次改成分页的参考。',
      tags: ['*AI 协作', '网站', '长页叙事'],
      meta: 'WEB · 在线',
      link: { label: 'hsinfox.netlify.app', url: 'https://hsinfox.netlify.app/#home' }
    },
    {
      no: '03',
      title: 'QINHE.SYS',
      en: 'THIS SITE',
      desc: '这个站点是 DeepSeek 和 MiniMax 一起搭的。',
      tags: ['*AI 协作', '原生 JS', 'Canvas', 'WebAudio'],
      meta: 'WEB · 你在这里',
      link: { label: '你现在就在这儿', url: '#home' }
    },
    {
      no: '04',
      title: '声音实验室',
      en: 'SOUND LAB',
      desc: '自托管的深夜歌单：正在循环的那几首，用浏览器原生播放，不嵌任何第三方播放器。',
      tags: ['歌单', '自托管音频'],
      meta: 'MUSIC · 6 首',
      link: { label: '去听', url: '#hobbies' }
    }
  ],

  /* ---------- 音乐播放器 ----------
     只播放本站自托管音频（audio/ 目录），不嵌任何第三方播放器。
     · 加歌：把 mp3 放进 audio/，在 localTracks 里加一条 { title, artist, src }。
     · duration 可以不填，播放器会在后台读音频元数据自动补上。
     · 可选：album / cover（封面图片路径）/ hue（封面渐变色相）/ glyph（无封面时的图标）。
     -------------------------------------------------- */
  musicCollection: {
    title: '声音实验室',
    badge: 'PLAYLIST',

    localTracks: [
      {
        title: 'Outside the Mountain',
        en: 'OUTSIDE THE MOUNTAIN',
        artist: '鸣潮先约电台 / xBay / GONG',
        album: '先约电台 EP3.6',
        src: 'audio/outside-the-mountain.mp3',
        duration: 253,
        cover: 'audio/covers/outside-the-mountain.jpg'
      },
      {
        title: 'Inferno',
        en: 'INFERNO',
        artist: '澤野弘之',
        album: 'PROMARE ORIGINAL SOUNDTRACK',
        src: 'audio/inferno.mp3',
        duration: 234,
        cover: 'audio/covers/inferno.jpg',
        hue: 74,
        glyph: 'star'
      },
      {
        title: '衡山路宛平路',
        en: 'HENGSHAN ROAD',
        artist: 'ChiliChill乐团',
        album: '混入人类计划',
        src: 'audio/hengshan-lu.mp3',
        duration: 237,
        cover: 'audio/covers/2619645817.jpg'
      },
      {
        title: 'SACRA',
        en: 'SACRA',
        artist: 'ReoNa',
        album: 'HUMAN',
        src: 'audio/sacra.mp3',
        duration: 190,
        cover: 'audio/covers/2023989553.jpg'
      },
      {
        title: '昨夜风今宵月',
        en: 'LAST NIGHT WIND',
        artist: '陈卓璇',
        album: '昨夜风今宵月',
        src: 'audio/zuo-ye-feng.mp3',
        duration: 141,
        cover: 'audio/covers/2738035652.jpg'
      },
      {
        title: '初听',
        en: 'FIRST LISTEN',
        artist: '杨一歌',
        album: '初听',
        src: 'audio/chu-ting.m4a',
        duration: 228,
        cover: 'audio/covers/2052095470.jpg'
      }
    ]
  },

  /* ---------- 社媒（国内平台） ---------- */
  // url 填你的个人主页地址；handle 填你的 ID 展示用
  socials: [
    { id: 'bilibili', name: '哔哩哔哩', handle: 'UID 13313729', url: 'https://space.bilibili.com/13313729?spm_id_from=333.1007.0.0', desc: '视频 · 动态' },
    { id: 'xhs',      name: '小红书',   handle: '@QINHE',        url: 'https://www.xiaohongshu.com/user/profile/5c80d1610000000010026e33', desc: '笔记 · 种草' },
    { id: 'weibo',    name: '微博',     handle: '@QINHE',        url: 'https://weibo.com/u/5678303542', desc: '日常 · 动态' },
    { id: 'nexusmods',name: 'NexusMods', handle: 'QINHE777',     url: 'https://www.nexusmods.com/profile/QINHE777', desc: '天际 MOD · 作品' },
    { id: 'netease',  name: '网易云音乐', handle: '我的主页',      url: 'https://music.163.com/#/my/m/music/playlist?id=400504425', desc: '歌单 · 我的收藏' },
    { id: 'github',   name: 'GitHub',    handle: '@QINHEQWE',    url: 'https://github.com/QINHEQWE', desc: '代码 · 仓库' }
  ],

  /* ---------- 终端里 whoami 命令输出的补充资料 ---------- */
  terminal: {
    host: 'qinhe@core',
    extra: [
      '系统   : QINHE-OS 2026',
      '爱好   : 游戏 / AI / 音乐',
      'motto  : 保持好奇，保持在线'
    ]
  },

  /* ---------- 联系入口 ----------
     填上邮箱后，连接页会多一行：点开直接写信，右边按钮一键复制地址。
     留空则整块不渲染——页面上不会出现一个假地址。 */
  contact: {
    email: '',
    label: '邮箱',
    desc: '点开直接写信'
  },

  /* ---------- 更新日志（只喂给 feed.xml，不在页面上渲染） ---------- */
  /* 加一条就往数组最前面插一条，然后跑 node .qh-tools/build-feed.mjs */
  changelog: [
    { date: '2026-12-13', title: '首页实时天气', text: '接在身份行右侧：IP 定位城市、open-meteo 出温度；同省只显示默认城市，接口挂了就整块隐藏。' },
    { date: '2026-12-13', title: '404 页、AVIF 图片、音频瘦身', text: '不存在的路径有了同款深色 404；天际图转 AVIF，音频压到 128k，整站体积从约 60MB 降到约 25MB。' },
    { date: '2026-12-13', title: '页脚与导航收口', text: '页脚加快捷键提示与三格状态；导航激活下划线改挂中文标签，居中不再漂。' },
    { date: '2026-12-12', title: '作品页 3 列 + 领域卡对齐', text: '作品封面卡通栏、其余三张一行；领域三张卡底部对齐。' },
    { date: '2026-12-12', title: '宋体标题与静态副本', text: '章节标题换中文宋体子集；五个内容容器补静态副本，不执行 JS 的爬虫也能读到内容。' },
    { date: '2026-12-12', title: '上线', text: 'Netlify + GitHub Pages 之前的一版：分页器、终端、播放器、灯箱、命令面板全部就位。' }
  ],

  /* ---------- 访问统计（默认关闭，注册后填两行即生效） ----------
     支持 umami / plausible / goatcounter 三种，main.js 里只有 12 行注入逻辑。
     umami:      provider:'umami',      src:'https://xxx/script.js', websiteId:'xxxx'
     plausible:  provider:'plausible',  src:'https://plausible.io/js/script.js'
     goatcounter:provider:'goatcounter', src:'https://xxx.goatcounter.com/count' */
  analytics: {
    provider: '',
    src: '',
    websiteId: ''
  },

  /* ---------- 首屏实时天气 ----------
     数据源 open-meteo（免费、无 key、支持跨域、不需要注册）。
     换城市：把 city / lat / lon 改成你的位置即可（经纬度精确到小数点后 3 位就够）。
     查坐标：https://www.open-meteo.com/en/docs 页面顶部有 geocoding 搜索。
     enabled:false 可以整体关掉，首屏不会留空位。 */
  weather: {
    enabled: true,
    useIP: true,              // 打开后先用 IP 定位，失败/超时再用下面的默认坐标（南京）
    city: "南京",
    region: "江苏",  // 和默认城市同省时，IP 定位到邻市也只显示上面这个城市名
    lat: 32.0603,
    lon: 118.7969
  },

  /* ---------- 页面底部 ---------- */
  footer: '© 2026 QINHE · AI 协作 · 无框架 · 无依赖'
};
