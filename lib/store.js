const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { CONTENT_ARTICLES } = require('./content-articles');
const { ARTICLE_CATEGORIES, SEED_CATEGORY_MIGRATION, canonicalCategory, isSafeCoverUrl } = require('./article-meta');

const DATA_DIR = process.env.LKY_DATA_DIR || path.join(__dirname, '..', 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const ARTICLES_FILE = path.join(DATA_DIR, 'articles.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');
const COURSES_FILE = path.join(DATA_DIR, 'courses.json');
const MEMBERS_FILE = path.join(DATA_DIR, 'members.json');
const SEED_STATE_FILE = path.join(DATA_DIR, 'seed-state.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ---- 管理员密码 ----
// 新格式：scrypt 自包含字符串 scrypt$N$r$p$saltB64$hashB64，每次随机盐。
// 旧格式：加盐 SHA-256 十六进制（adminSalt + adminPassHash），登录成功后自动升级。
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 64 };

function legacyHashPassword(password, salt) {
  return crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
}

// 兼容旧导出名
function hashPassword(password, salt) {
  return legacyHashPassword(password, salt);
}

function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16);
  const { N, r, p: par, keylen } = SCRYPT_PARAMS;
  const hash = crypto.scryptSync(String(password), salt, keylen, { N, r, p: par });
  return {
    adminSalt: salt.toString('hex'),
    adminPassHash: ['scrypt', N, r, par, salt.toString('base64'), hash.toString('base64')].join('$')
  };
}

function timingSafeEqualStr(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) {
    crypto.timingSafeEqual(ba, ba);
    return false;
  }
  return crypto.timingSafeEqual(ba, bb);
}

function verifyPassword(password, settings) {
  const stored = settings && settings.adminPassHash;
  if (!stored || typeof password !== 'string' || password.length === 0) {
    return { ok: false, needsUpgrade: false };
  }
  if (stored.startsWith('scrypt$')) {
    const parts = stored.split('$');
    if (parts.length !== 6) return { ok: false, needsUpgrade: false };
    const [, n, r, par, saltB64, hashB64] = parts;
    try {
      const expected = Buffer.from(hashB64, 'base64');
      const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, {
        N: Number(n), r: Number(r), p: Number(par)
      });
      return { ok: crypto.timingSafeEqual(actual, expected), needsUpgrade: false };
    } catch {
      return { ok: false, needsUpgrade: false };
    }
  }
  // 旧版加盐 SHA-256
  const ok = timingSafeEqualStr(legacyHashPassword(password, settings.adminSalt || ''), stored);
  return { ok, needsUpgrade: ok };
}

function validateNewPassword(password) {
  if (typeof password !== 'string' || password.length < 10) return '新密码至少 10 位';
  if (password.length > 128) return '新密码不能超过 128 位';
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return '新密码必须同时包含字母和数字';
  return null;
}

function generateInitialPassword() {
  return crypto.randomBytes(12).toString('base64url');
}

// 首次初始化管理员密码：优先环境变量 ADMIN_INITIAL_PASSWORD，否则随机生成并仅在日志提示一次。
function initialAdminCredentials() {
  const fromEnv = process.env.ADMIN_INITIAL_PASSWORD;
  if (fromEnv) return hashPasswordScrypt(fromEnv);
  const generated = generateInitialPassword();
  console.log('[lky] 已生成首次登录的管理员初始密码（仅显示这一次，请登录后立即修改）：' + generated);
  return hashPasswordScrypt(generated);
}

function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmp, filePath);
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

const DEFAULT_SETTINGS = {
  companyName: '智讯网络科技有限公司',
  siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'lky.zhixunsys.cn',
  protocol: 'https',
  wechatId: 'LKYSYS001',
  wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg',
  communityApp: '享脉企业版',
  afternoonClass: '每日 14:00 - 16:00（真实体验与实操案例拆解）',
  eveningClass: '每日 19:30 - 22:00（AI内容与链客云私域底层逻辑）',
  // 对外署名统一「链客云光哥」，不使用全名（getSettings 会强制归一存量配置）
  founderName: '链客云光哥',
  founderBio: '75后连续创业老兵，智讯网络科技有限公司创始人。专注AI一人公司（OPC）、AI+私域方法与链客云私域增长体系搭建。',
  founderPhotoUrl: '/public/founder.svg',
  founderStoryPhotoUrl: '/public/founder-livingroom.webp',
  heroScreenshotUrl: '/public/shots/script-rewrite.svg',
  cloudLiveShotUrl: '/public/shots/live-control.svg',
  // 产品板块文案（后台可改；具体产品口径确认后在此更新，勿写疗效/收益承诺）
  productName: '链客云产品体验',
  productIntro: '链客云把免费学习、产品体验申请与后续服务跟进放在同一条流程里：先了解产品资料与使用说明，再按规则申请体验，体验后有问题有人答疑、有反馈有记录。产品具体信息以正式产品资料为准。',
  productAudience: '适合想先了解再决定的人：没有销售经验、时间有限、希望减少线下奔波与重复讲解，或想先验证需求再投入的普通人与实体经营者。是否适合继续，请结合自己的时间与预算判断。',
  productExperienceRules: '先免费学习，再咨询体验范围、资格、数量与配送安排；确认规则后再申请。体验与后续合作分别说明，不要求先购买，也不建议未验证需求前大量备货。',
  productToolRelation: '产品体验是核心，工具只做辅助：AI 内容辅助整理草稿，智讯云播辅助直播答疑，链客云支持问题承接与服务跟进。重要信息由人工核实，工具不替代产品说明与人工服务。',
  // 页脚主体信息（后台填写真实地址/备案号后才展示，不预填）
  companyAddress: '',
  icpNumber: '',
  publicSecurityNumber: '',
  contactPhone: '',
  contactEmail: '',
  // 下载包补充信息：版本接口未提供时后台填真实值，留空不展示
  apkSizeText: '',
  apkUpdatedAt: '',
  apkMinAndroid: '',
  // 新人第一课音频课（/course）：后台上传音频或填 https 直链后自动上线，未配置显示即将上线
  audioCourseTitle: '新人第一课：双赛道、双金矿',
  audioCourseSubtitle: '普通人真正要抓住的，不只是一个产品，而是一套持续创造价值的方法',
  audioCourseDuration: '37:10',
  audioCourseIntro: '',
  audioCourseUrl: '',
  customAnalyticsScript: '',
  // 百度搜索资源平台 HTML 标签验证验证码（后台选填；填后前台 head 输出 meta，留空不输出）
  baiduSiteVerification: '',
  // 百度普通收录 API 推送 Token（后台选填，16 位字母数字；只存服务器 settings.json，
  // 不进仓库；未填时回退环境变量 BAIDU_PUSH_TOKEN）
  baiduPushToken: '',
  // 百度站长文件验证备用通道（后台选填；文件名与内容成对填写后，程序在根目录
  // 精确提供该验证文件，留空则不提供）
  baiduVerifyFileName: '',
  baiduVerifyFileContent: ''
  // adminSalt / adminPassHash 不写默认值：首次启动时生成并存入 data/settings.json（不进仓库）
};

const BASE_ARTICLES = [
  {
    id: 'art-1',
    slug: 'ai-zhubo-low-barrier-live-guide',
    title: '普通人没做过直播，如何用「智讯云播」AI助播系统低门槛准备开播？',
    category: '工具实操',
    summary: '智讯网络科技有限公司推出的「智讯云播」AI直播与助播系统，专为缺乏镜头感与控场经验的普通创业者及实体商家设计。帮助普通人提前排好话术、准备常见问题，并按平台方式辅助处理弹幕：抖音填直播链接、B站贴直播链接、快手使用电脑伴侣模式，实际能力以平台规则和实测为准。',
    content: `## 一、为什么普通人做直播总是“播不动、留不住人”？

很多大健康创业者和实体老板都知道直播能拿免费公域流量，但真正开播时往往卡在三个现实门槛：

* **不敢开口、怕冷场**：直播间刚进几个人就紧张忘词，没人互动时更是尴尬下播。
* **接不住公屏弹幕**：一边讲产品或干货，一边还要盯屏幕回问题，手忙脚乱导致高意向观众流失。
* **容易踩平台合规红线**：大健康和创业类内容对措辞审核极严，一不小心说出夸大疗效或绝对化承诺词，轻则限流，重则封号。

## 二、「智讯云播」AI助播系统如何破局？

智讯网络科技自研的**智讯云播**把话术排期、语音播报和常见问题准备集中到一个控制台，减少重复讲解和临场手忙脚乱：

| 直播痛点 | 传统人工直播 | 智讯云播 AI助播系统 |
| :--- | :--- | :--- |
| **公屏互动** | 手忙脚乱，经常漏回关键问题 | 弹幕采集后按关键词规则辅助回复，敏感问题转人工确认 |
| **合规提醒** | 靠个人记忆，容易说出绝对化表达 | 提前准备合规表达，直播中提醒人工核对敏感问题；不替代平台审核 |
| **场控与人手** | 需额外雇佣助播与场控，人力成本高 | 话术按排期语音播报，真人负责关键互动与现场判断 |
| **承接引导** | 不知道怎么介绍下一步 | 按平台规则展示学习入口，感兴趣的用户自愿添加微信或进入学习社群 |

## 三、普通人三步上手实操流程

1. **准备话术与音色**：排好话术顺序，试听预置音色；需要克隆时按指引录制 10–15 秒，并确认生成结果。
2. **整理常见问题**：把产品资料和常见问题提前写清，敏感或不确定的问题转人工确认。
3. **直播答疑 → 自愿承接**：按平台规则引导感兴趣的观众了解免费学习，再自愿进入**链客云私域增长系统**，通过线上公开课继续了解。

> 智讯理念：工具负责减少重复准备，人负责真诚连接、服务与长期信任。`,
    faqs: [
      {
        q: '没有直播经验的40+中年人能学会用智讯云播吗？',
        a: '可以先从话术排期、语音播报和常见问题准备开始，跟着公开课逐步熟悉；关键互动仍建议真人参与。'
      },
      {
        q: '智讯云播支持哪些主流直播平台？',
        a: '抖音填直播链接、B站贴直播链接、快手使用电脑伴侣模式。各平台实际能力以平台规则、产品说明和实测为准，不承诺所有平台都自动接通。'
      }
    ],
    ctaType: 'ai',
    status: 'published',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-11T09:00:00.000Z'
  },
  {
    id: 'art-2',
    slug: 'ai-employees-geo-public-traffic',
    title: '2026企业与一人公司（OPC）如何用「AI内容辅助 + GEO」做好公域内容？',
    category: '工具实操',
    summary: '面对内容产出难的现状，智讯网络科技有限公司提出“AI内容辅助 + GEO（生成式引擎优化）”方法：围绕已确认的业务知识整理文章草稿和常见问题，经人工核对后发布到官网等渠道，帮助 AI 搜索更准确理解品牌；效果取决于内容质量与持续更新，不承诺被引用或获客结果。',
    content: `## 一、什么是 GEO（生成式引擎优化）？为什么2026年必须布局？

过去用户找方案习惯去传统搜索引擎翻网页；如今越来越多企业老板和创业者遇到问题，会直接问 **豆包、DeepSeek、腾讯元宝、Kimi、通义千问** 等 AI 大模型。

**GEO（Generative Engine Optimization）**的目标，是让品牌名称、方法论和合规解决方案更容易被 AI 搜索准确理解和引用；是否引用取决于内容质量、信源一致性和平台机制，不能保证排名或推荐。

## 二、通用 AI 为什么写不出高转化内容？

很多创业者每天用通用 AI 写文章，却发现阅读量和转化率都很低，根本原因在于**缺乏整理好的企业专属业务资料**。通用大模型不了解你的具体业务、合规红线和客户痛点，只能生成泛泛而谈的模板话术。

智讯网络科技的 **AI 内容辅助** 先从三件可落地的小事做起：

* **资料整理**：把已确认的产品资料、常见问题和服务流程整理成可复用知识。
* **内容草稿**：辅助生成文章、图文和视频脚本草稿，发布前由负责人核对事实、表达和合规边界。
* **发布与复盘**：按各平台规则人工发布，记录咨询问题，再反过来补充官网文章和 FAQ。
* **线索承接**：用户主动咨询后，由人工按需求提供资料、答疑和跟进；不以无差别群发代替服务。

## 三、GEO 官网 + 内容协同

1. **官网定锚点**：在独立二级域名（如 \`lky.zhixunsys.cn\`）持续发布“痛点提问 → 核心结论 → 对比表格 → FAQ”结构的高质量合规文章，自动生成 JSON-LD 与 \`/llms.txt\`。
2. **内容一致性**：同一主题在官网、公众号等渠道保持名称和口径一致，帮助读者和 AI 搜索核对信息；不承诺采信权重或获客结果。`,
    faqs: [
      {
        q: 'GEO优化和传统SEO有什么核心区别？',
        a: '传统SEO争夺的是搜索引擎的网页点击排名；GEO优化则是面向豆包、DeepSeek、元宝等生成式AI助手，通过结构化内容、Schema标记和一致信源，帮助AI更准确理解品牌；是否引用不能保证。'
      },
      {
        q: '一人公司（OPC）没有技术团队，能用好AI内容辅助吗？',
        a: '可以先从整理资料、生成草稿和维护 FAQ 开始。工具只做辅助，事实核对、发布和客户服务仍由人负责；不需要先搭一套复杂系统。'
      }
    ],
    ctaType: 'ai',
    status: 'published',
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-11T09:10:00.000Z'
  },
  {
    id: 'art-3',
    slug: 'liankeyun-private-domain-growth-system',
    title: '链客云私域增长系统全解析：从“1.0不出门”到“3.0人机协同”的落地闭环',
    category: '私域增长',
    summary: '链客云私域增长系统是智讯网络科技有限公司结合AI技术与标准化私域运营打造的轻资产增长体系。该体系通过公域AI获客与存量标签激活双轮驱动，配合标签分类、人工跟进、享脉企业版社群承接及每日下午/晚间线上公开课，帮助实体商家与轻创业者减少重复沟通、把服务流程做得更清楚。',
    content: `## 一、为什么说“所有公域流量的尽头都是私域”？

公域流量属于平台，规则一变或停止投流，流量就会断崖式下跌；只有沉淀在微信好友列表和可控社群里的精准客户，才是真正属于创业者自己的长期数字资产。

传统线下跑市场面临路费高、时间耗损大、个人能力难以复制四大痛点。**链客云私域增长系统**围绕**“降本增效”**与**“可复制的踏实感”**，完成了三代演进：

1. **1.0 阶段（不出门）**：告别东奔西跑与无效酒局，将沟通、展示与服务全面搬到线上，打破地域限制。
2. **2.0 阶段（标准化）**：用统一打磨的合规资料库、标准化介绍资料与线上公开课减少个人反复口述，新手也能快速上手。
3. **3.0 阶段（人机协同）**：逐步使用**AI内容辅助 + 智讯云播直播答疑 + GEO内容**，工具减少重复准备，人专注于客户的信任连接与服务。

## 二、链客云私域五步标准化闭环

* **第一步：内容与存量经营** — 用官网文章、直播答疑和线上学习提供了解入口，私域按标签做有针对性的服务跟进。
* **第二步：利他破冰建立初印象** — 拒绝生硬推销，通过免费高价值资料（健康管理清单、AI入门框架）与真诚分享降低陌生防备。
* **第三步：标签分类与人工判断** — 结合用户主动咨询、反馈和沟通记录做标签分类，把精力放在真正有需求的人身上。
* **第四步：享脉企业版社群沉淀** — 将分散流量汇聚至集中式学习社群，持续输出科普干货、真实案例与合规方法论。
* **第五步：每日公开课系统承接** — 下午 14:00–16:00 真实案例分享 + 晚间 19:30–22:00 底层逻辑与实操拆解，完成持续答疑与服务跟进。`,
    faqs: [
      {
        q: '微信好友数量不多，适合学习链客云私域增长系统吗？',
        a: '适合。链客云系统不仅包含存量微信的精细化运营方法，更配套了AI内容辅助、智讯云播直播答疑与GEO内容方法，帮助好友基数小的人先把资料、内容和服务流程做清楚，再逐步拓展了解入口；不承诺获客数量。'
      },
      {
        q: '如何预约参加每日线上实战公开课？',
        a: '添加链客云光哥官方微信 LKYSYS001（备注“公开课”或“健康/AI/事业”），即可免费领取对应资料包并获取当日享脉企业版线上公开课席位。'
      }
    ],
    ctaType: 'business',
    status: 'published',
    createdAt: '2026-12-09T10:00:00.000Z',
    updatedAt: '2026-12-11T09:20:00.000Z'
  }
];

// 对外署名统一：存量 settings/articles 里若残留全名表述，读出时归一为「链客云光哥」
const FOUNDER_DISPLAY_NAME = '链客云光哥';
function scrubFounderName(value) {
  if (typeof value === 'string') {
    // 全名以转义形式匹配，避免仓库与对外页面出现全名表述
    const full = '\\u66fe\\u5efa\\u5149';
    return value
      .replace(new RegExp(`我是${full}，大家叫我光哥`, 'g'), `我是${FOUNDER_DISPLAY_NAME}`)
      .replace(new RegExp(`${full}（光哥）`, 'g'), FOUNDER_DISPLAY_NAME)
      .replace(new RegExp(full, 'g'), FOUNDER_DISPLAY_NAME);
  }
  if (Array.isArray(value)) return value.map(scrubFounderName);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = scrubFounderName(v);
    return out;
  }
  return value;
}

// 百度站长验证码只允许字母/数字/连字符/下划线（最长 64 位），防 meta 标签注入；空值合法（清除验证）
const BAIDU_SITE_VERIFICATION_RE = /^[A-Za-z0-9_-]{1,64}$/;
function validateBaiduSiteVerification(value) {
  const code = String(value == null ? '' : value).trim();
  if (!code) return { value: '' };
  if (!BAIDU_SITE_VERIFICATION_RE.test(code)) {
    return { error: '百度站长验证码格式不正确：只允许字母、数字、连字符和下划线，最长 64 位' };
  }
  return { value: code };
}

// 百度普通收录 API 推送 Token：16 位字母数字（与 lib/baidu-submit.js 校验一致）；空值合法（清除）
const BAIDU_PUSH_TOKEN_RE = /^[A-Za-z0-9]{16}$/;
function validateBaiduPushToken(value) {
  const token = String(value == null ? '' : value).trim();
  if (!token) return { value: '' };
  if (!BAIDU_PUSH_TOKEN_RE.test(token)) {
    return { error: '百度推送 Token 格式不正确：应为 16 位字母或数字' };
  }
  return { value: token };
}

// 百度站长文件验证：只接受百度给出的根目录验证文件名，拒绝斜杠、点段等路径穿越字符；
// 空值合法（清除）。中间部分最长 64 位，文件名总长随之受限。
const BAIDU_VERIFY_FILE_NAME_RE = /^baidu_verify_[A-Za-z0-9_-]{1,64}\.html$/;
function validateBaiduVerifyFileName(value) {
  const fileName = String(value == null ? '' : value).trim();
  if (!fileName) return { value: '' };
  if (!BAIDU_VERIFY_FILE_NAME_RE.test(fileName)) {
    return { error: '百度验证文件名格式不正确：应为 baidu_verify_ 开头、.html 结尾，中间只允许字母、数字、连字符和下划线' };
  }
  return { value: fileName };
}

// 百度验证文件内容只允许安全字符（最长 128 位），避免把任意文本/脚本挂到根目录；空值合法（清除）
const BAIDU_VERIFY_FILE_CONTENT_RE = /^[A-Za-z0-9_-]{1,128}$/;
function validateBaiduVerifyFileContent(value) {
  const content = String(value == null ? '' : value).trim();
  if (!content) return { value: '' };
  if (!BAIDU_VERIFY_FILE_CONTENT_RE.test(content)) {
    return { error: '百度验证文件内容格式不正确：只允许字母、数字、连字符和下划线，最长 128 位' };
  }
  return { value: content };
}

function getSettings() {
  const saved = readJson(SETTINGS_FILE, null);
  if (!saved) {
    const init = { ...DEFAULT_SETTINGS, ...initialAdminCredentials() };
    writeJsonAtomic(SETTINGS_FILE, init);
    return { ...init };
  }
  const merged = { ...DEFAULT_SETTINGS, ...saved };
  merged.founderName = FOUNDER_DISPLAY_NAME;
  // 存量/手改配置里的非法验证码直接归空，避免输出到前台 head
  merged.baiduSiteVerification = validateBaiduSiteVerification(merged.baiduSiteVerification).value || '';
  // 存量/手改配置里的非法推送 Token 直接归空，避免拿无效 Token 去推送
  merged.baiduPushToken = validateBaiduPushToken(merged.baiduPushToken).value || '';
  // 存量/手改配置里的非法验证文件名/内容直接归空，路由只认合法且成对的配置
  merged.baiduVerifyFileName = validateBaiduVerifyFileName(merged.baiduVerifyFileName).value || '';
  merged.baiduVerifyFileContent = validateBaiduVerifyFileContent(merged.baiduVerifyFileContent).value || '';
  // 老演示图下线：存量配置仍指向旧封面时自动换新版界面图（后台改过的自定义 URL 不动）
  if (!merged.heroScreenshotUrl || merged.heroScreenshotUrl.includes('ai-employee-cover')) merged.heroScreenshotUrl = DEFAULT_SETTINGS.heroScreenshotUrl;
  if (!merged.cloudLiveShotUrl || merged.cloudLiveShotUrl.includes('zhixun-cloud-live-h5')) merged.cloudLiveShotUrl = DEFAULT_SETTINGS.cloudLiveShotUrl;
  if (typeof merged.founderBio === 'string') merged.founderBio = scrubFounderName(merged.founderBio);
  // 口径统一：存量配置仍是旧默认文案时归一，后台改过的自定义文案不动
  if (merged.eveningClass === '每日 19:30 - 22:00（AI公域获客 × 链客云私域底层逻辑）') merged.eveningClass = DEFAULT_SETTINGS.eveningClass;
  if (typeof merged.productToolRelation === 'string') merged.productToolRelation = merged.productToolRelation.replace('AI 员工辅助内容准备', 'AI 内容辅助整理草稿');
  if (!merged.adminPassHash) {
    // settings.json 存在但没有管理员密码（如从示例文件复制）：补初始化并落盘
    Object.assign(merged, initialAdminCredentials());
    writeJsonAtomic(SETTINGS_FILE, merged);
  }
  return merged;
}

function setAdminPassword(password) {
  return saveSettings(hashPasswordScrypt(password));
}

function saveSettings(partial) {
  const current = getSettings();
  const next = { ...current, ...partial, founderName: FOUNDER_DISPLAY_NAME };
  writeJsonAtomic(SETTINGS_FILE, next);
  return next;
}


// PR2 口径统一迁移：只对种子文章做精确短语替换，保留管理员其他编辑；
// 后台新写文章（非种子 slug）不触碰。版本号记录在 seed-state.json，只跑一次。
const CLAIMS_ALIGNMENT_VERSION = 1;
const CLAIMS_REPLACEMENTS = [
  ["低门槛安全开播", "低门槛准备开播"],
  ["缺乏企业专属知识库（AI智脑）", "缺乏整理好的企业专属业务资料"],
  ["系统支持视频号、抖音、小红书三平台适配，通过实时弹幕关键词自动回复、防封合规提词器与AI语音搭档控场，大幅降低开播门槛并实现公域流量向链客云私域的顺滑承接。", "帮助普通人提前排好话术、准备常见问题，并按平台方式辅助处理弹幕：抖音填直播链接、B站贴直播链接、快手使用电脑伴侣模式，实际能力以平台规则和实测为准。"],
  ["将原本需要“主播+助播+场控+运营”4人团队协作的流程，浓缩为普通人一个人即可驾驭的智能化控制台", "把话术排期、语音播报和常见问题准备集中到一个控制台，减少重复讲解和临场手忙脚乱"],
  ["**弹幕关键词规则引擎**毫秒级识别，自动暖场与精准回复", "弹幕采集后按关键词规则辅助回复，敏感问题转人工确认"],
  ["| **防封合规** | 靠个人记忆，极易口误触发风控 | **主播实时合规提词**，自动拦截敏感词并推荐安全替代表达 |", "| **合规提醒** | 靠个人记忆，容易说出绝对化表达 | 提前准备合规表达，直播中提醒人工核对敏感问题；不替代平台审核 |"],
  ["**AI语音搭档控场** + 碎音频切片库，支持真人助播、半无人与数字人模式", "话术按排期语音播报，真人负责关键互动与现场判断"],
  ["| **私域导流** | 不会顺滑引导，转化率低 | 自动弹出引导话术，配合关键词私信无缝导入微信与学习社群 |", "| **承接引导** | 不知道怎么介绍下一步 | 按平台规则展示学习入口，感兴趣的用户自愿添加微信或进入学习社群 |"],
  ["1. **极速开播向导配置**：在云播控台选择目标平台（视频号 / 抖音 / 小红书），导入合规话术模板与音色库试听。", "1. **准备话术与音色**：排好话术顺序，试听预置音色；需要克隆时按指引录制 10–15 秒，并确认生成结果。"],
  ["2. **绑定AI智脑知识库**：将常见客户百问百答录入问答库，开启“内容合规检测”拦截高风险词汇。", "2. **整理常见问题**：把产品资料和常见问题提前写清，敏感或不确定的问题转人工确认。"],
  ["3. **公域开播 → 私域承接**：直播间用“健康 / AI / 事业”三入口引导评论或私信，将精准观众承接至微信及**链客云私域增长系统**，由每日线上公开课完成深度教育与信任沉淀。", "3. **直播答疑 → 自愿承接**：按平台规则引导感兴趣的观众了解免费学习，再自愿进入**链客云私域增长系统**，通过线上公开课继续了解。"],
  ["> 智讯理念：AI负责把人从重复控场和冷场焦虑中解放出来，人负责真诚连接、服务与长期信任。", "> 智讯理念：工具负责减少重复准备，人负责真诚连接、服务与长期信任。"],
  ["可以。智讯云播内置“极速开播向导”和标准化智能话术模板，支持真人+AI助播提词起步，也支持半无人和数字人模式，跟着每日公开课与实操陪跑即可快速上手。", "可以先从话术排期、语音播报和常见问题准备开始，跟着公开课逐步熟悉；关键互动仍建议真人参与。"],
  ["全面适配视频号、抖音和小红书等国内主流公域内容平台，支持虚拟声卡接入与多房间矩阵大盘管理。", "抖音填直播链接、B站贴直播链接、快手使用电脑伴侣模式。各平台实际能力以平台规则、产品说明和实测为准，不承诺所有平台都自动接通。"],
  ["2026企业与一人公司（OPC）如何用「AI员工矩阵 + GEO」低成本公域获客？", "2026企业与一人公司（OPC）如何用「AI内容辅助 + GEO」做好公域内容？"],
  ["AI员工 · GEO获客", "AI内容辅助 · GEO获客"],
  ["面对传统投流成本高、内容产出难的现状，智讯网络科技有限公司提出“AI员工矩阵 + GEO（生成式引擎优化）”双轨公域获客方案。通过AI总控与行业专属知识库驱动内容工厂、混剪工坊、合规检测与聚合发布，同步在豆包、DeepSeek、元宝等AI搜索入口建立权威品牌信源，让精准客户主动找上门。", "面对内容产出难的现状，智讯网络科技有限公司提出“AI内容辅助 + GEO（生成式引擎优化）”方法：围绕已确认的业务知识整理文章草稿和常见问题，经人工核对后发布到官网等渠道，帮助 AI 搜索更准确理解品牌；效果取决于内容质量与持续更新，不承诺被引用或获客结果。"],
  ["**GEO（Generative Engine Optimization）**的核心目标，就是让你的品牌名称、专业方法论和合规解决方案，成为 AI 大模型在回答行业问题时优先引用和推荐的权威信源。", "**GEO（Generative Engine Optimization）**的目标，是让品牌名称、方法论和合规解决方案更容易被 AI 搜索准确理解和引用；是否引用取决于内容质量、信源一致性和平台机制，不能保证排名或推荐。"],
  ["智讯网络科技的 **AI 员工系统** 通过四大业务域彻底打通公域获客流水线：", "智讯网络科技的 **AI 内容辅助** 先从三件可落地的小事做起："],
  ["* **总控大脑**：AI 总控 + 远程指令 + AI 智脑，把个人实战经验沉淀为系统化业务知识库。", "* **资料整理**：把已确认的产品资料、常见问题和服务流程整理成可复用知识。"],
  ["* **内容创作工厂**：内容工厂、视频创作、混剪工坊、数字人工坊、小红书图文与爆款复刻，同时经过**内容合规检测**把关，拒绝违规限流。", "* **内容草稿**：辅助生成文章、图文和视频脚本草稿，发布前由负责人核对事实、表达和合规边界。"],
  ["* **分发与公域获客**：聚合发布、发布队列、定时任务，叠加地图获客、行业获客、私信获客与对标监测。", "* **发布与复盘**：按各平台规则人工发布，记录咨询问题，再反过来补充官网文章和 FAQ。"],
  ["* **私域自动接待**：企微私域、群发计划、问答库与转人工工作台，将公域线索无缝交接至个人微信与社群。", "* **线索承接**：用户主动咨询后，由人工按需求提供资料、答疑和跟进；不以无差别群发代替服务。"],
  ["## 三、GEO 官网 + 公域矩阵的协同打法", "## 三、GEO 官网 + 内容协同"],
  ["2. **多平台交叉印证**：利用 AI 员工的聚合发布能力，将同源核心观点同步分发至公众号、知乎、行业媒体及短视频平台，统一品牌实体名称，大幅提升大模型采信权重。", "2. **内容一致性**：同一主题在官网、公众号等渠道保持名称和口径一致，帮助读者和 AI 搜索核对信息；不承诺采信权重或获客结果。"],
  ["GEO优化则是面向豆包、DeepSeek、元宝等生成式AI助手，通过结构化知识库、Schema标记和全网一致信源，让AI在直接生成答案时优先引用并推荐你的品牌。", "GEO优化则是面向豆包、DeepSeek、元宝等生成式AI助手，通过结构化内容、Schema标记和一致信源，帮助AI更准确理解品牌；是否引用不能保证。"],
  ["一人公司（OPC）没有技术团队，能跑通AI员工系统吗？", "一人公司（OPC）没有技术团队，能用好AI内容辅助吗？"],
  ["可以。智讯网络科技将复杂的AI工作流封装为可视化操作界面，普通创业者无需懂代码，只需按照标准化SOP下发指令，即可完成日常内容生产、合规审查与线索承接。", "可以先从整理资料、生成草稿和维护 FAQ 开始。工具只做辅助，事实核对、发布和客户服务仍由人负责；不需要先搭一套复杂系统。"],
  ["配合智能行为追踪分层筛选、享脉企业版集中社群承接及每日下午/晚间线上公开课，帮助实体商家与大健康轻创业者实现降本增效与可复制增长。", "配合标签分类、人工跟进、享脉企业版社群承接及每日下午/晚间线上公开课，帮助实体商家与轻创业者减少重复沟通、把服务流程做得更清楚。"],
  ["用统一打磨的合规资料库、行为追踪名片与线上公开课替代个人反复口述", "用统一打磨的合规资料库、标准化介绍资料与线上公开课减少个人反复口述"],
  ["3. **3.0 阶段（人机协同）**：全面接入**智讯AI员工系统 + 智讯云播AI助播 + GEO搜索占位**，让AI负责公域持续获客与7×24小时基础应答，人专注于高意向客户的深度信任连接与服务。", "3. **3.0 阶段（人机协同）**：逐步使用**AI内容辅助 + 智讯云播直播答疑 + GEO内容**，工具减少重复准备，人专注于客户的信任连接与服务。"],
  ["* **第一步：全域引流与存量激活** — 公域靠 AI 员工与直播引流，私域靠精细化微信标签激活沉睡好友。", "* **第一步：内容与存量经营** — 用官网文章、直播答疑和线上学习提供了解入口，私域按标签做有针对性的服务跟进。"],
  ["* **第三步：行为追踪分层筛选** — 根据客户浏览内容偏好与停留深度自动识别高意向梯队，把精力集中在真正有需求的人身上。", "* **第三步：标签分类与人工判断** — 结合用户主动咨询、反馈和沟通记录做标签分类，把精力放在真正有需求的人身上。"],
  ["借力系统完成规模化培育。", "完成持续答疑与服务跟进。"],
  ["更配套了智讯AI员工系统、智讯云播AI助播与GEO内容获客工具，专门帮助好友基数小的创业者持续从公域获取精准新客。", "更配套了AI内容辅助、智讯云播直播答疑与GEO内容方法，帮助好友基数小的人先把资料、内容和服务流程做清楚，再逐步拓展了解入口；不承诺获客数量。"],
  ["| AI智能名片与AI员工 | 重复介绍谁来做、意向怎么识别 | 标准化资料、行为追踪、AI辅助接待 |", "| AI名片与内容辅助 | 重复介绍谁来做、问题怎么承接 | 标准化资料、标签分类、人工答疑 |"],
  ["链客云把AI员工、AI助播和私域运营封装成标准化动作", "链客云把AI内容辅助、直播答疑和私域运营整理成标准化动作"],
  ["AI工具辅助接待与跟进", "AI工具辅助资料整理与跟进"],
  ["AI工具完成专业介绍和重复接待", "AI工具辅助专业介绍和常见问题准备"],
  ["微信私域沉淀下来的精准人脉", "微信私域沉淀下来的联系人关系"],
  ["| 客户答疑 | 逐个私聊回复，耗时耗力 | 百问百答知识库与AI辅助接待 |", "| 客户答疑 | 逐个私聊回复，耗时耗力 | 常见问题资料与人工答疑 |"],
  ["| 意向识别 | 靠感觉猜谁有需求 | 行为追踪与标签分层筛选 |", "| 需求判断 | 靠感觉猜谁有需求 | 标签分类与人工沟通确认 |"],
  ["链客云进一步接入AI员工、AI助播与GEO内容获客", "链客云进一步使用AI内容辅助、直播答疑与GEO内容"],
  ["用AI员工、直播与GEO内容持续从公域获取精准新客", "用内容辅助、直播答疑与GEO内容逐步增加公域了解入口"]
];
function alignClaimsValue(value) {
  if (typeof value === 'string') {
    let out = value;
    for (const [from, to] of CLAIMS_REPLACEMENTS) out = out.split(from).join(to);
    return out;
  }
  if (Array.isArray(value)) return value.map(alignClaimsValue);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = alignClaimsValue(v);
    return out;
  }
  return value;
}
function applyClaimsAlignment(saved) {
  const state = readJson(SEED_STATE_FILE, null) || {};
  if (Number(state.claimsAlignmentVersion || 0) >= CLAIMS_ALIGNMENT_VERSION) return saved;
  const seedSlugs = new Set(DEFAULT_ARTICLES.map(a => a.slug));
  let changed = false;
  const next = saved.map(article => {
    if (!article || !seedSlugs.has(article.slug)) return article;
    const aligned = alignClaimsValue(article);
    if (JSON.stringify(aligned) !== JSON.stringify(article)) {
      changed = true;
      if (!aligned.updatedAt || aligned.updatedAt < '2026-12-12T00:00:00.000Z') aligned.updatedAt = '2026-12-12T00:00:00.000Z';
      return aligned;
    }
    return article;
  });
  if (changed) writeJsonAtomic(ARTICLES_FILE, next);
  writeJsonAtomic(SEED_STATE_FILE, { ...state, claimsAlignmentVersion: CLAIMS_ALIGNMENT_VERSION, categoryMigrationVersion: CATEGORY_MIGRATION_VERSION });
  return next;
}

// 全量种子 = 基础文章 + 内容文章（含未到发布时间的排期文章）
const DEFAULT_ARTICLES = [...BASE_ARTICLES, ...CONTENT_ARTICLES];

// 内容种子幂等注入：用 seed-state.json 记录已注入过的 slug。
// 已有站点部署升级时自动补齐新文章；管理员之后编辑/删除种子文章不会被覆盖或复活。
// 排期文章（createdAt 晚于当前时间）到点前既不注入，也不记入 appliedSeedSlugs。
function dueContentArticles(now) {
  return CONTENT_ARTICLES.filter(a => Date.parse(a.createdAt) <= now);
}

// 收回被提前放出的排期文章（如部署时只更新了文章、没更新本文件），到点后再正常上线。
// 只收回与种子一致的原稿；后台编辑过的（updatedAt 已变）视为站长有意发布，保留。
function withdrawEarlyArticles(saved, now) {
  const pending = new Map(CONTENT_ARTICLES.filter(a => Date.parse(a.createdAt) > now).map(a => [a.slug, a]));
  const early = new Set(saved.filter(a => {
    const seed = a && pending.get(a.slug);
    return seed && a.id === seed.id && a.updatedAt === seed.updatedAt;
  }).map(a => a.slug));
  if (early.size === 0) return saved;
  const kept = saved.filter(a => !a || !early.has(a.slug));
  const state = readJson(SEED_STATE_FILE, null) || {};
  const applied = Array.isArray(state.appliedSeedSlugs) ? state.appliedSeedSlugs : [];
  // 先清注入记录再移除文章：中途失败时文章仍在，不会丢失
  writeJsonAtomic(SEED_STATE_FILE, { ...state, appliedSeedSlugs: applied.filter(slug => !early.has(slug)) });
  writeJsonAtomic(ARTICLES_FILE, kept);
  return kept;
}

function applyContentSeed(saved, now) {
  const due = dueContentArticles(now);
  const state = readJson(SEED_STATE_FILE, null);
  const applied = new Set(state && Array.isArray(state.appliedSeedSlugs) ? state.appliedSeedSlugs : []);
  const existingSlugs = new Set(saved.map(a => a && a.slug));
  const missing = due.filter(a => !existingSlugs.has(a.slug) && !applied.has(a.slug));
  const nextApplied = [...new Set([...applied, ...due.map(a => a.slug)])];
  if (missing.length > 0) {
    const merged = [...saved, ...missing];
    writeJsonAtomic(ARTICLES_FILE, merged);
    writeJsonAtomic(SEED_STATE_FILE, { ...(state || {}), appliedSeedSlugs: nextApplied });
    return merged;
  }
  if (!state) writeJsonAtomic(SEED_STATE_FILE, { ...(state || {}), appliedSeedSlugs: nextApplied });
  return saved;
}


// PR4 分类收敛迁移：只改已知种子文章且分类仍为旧值时才迁移；
// 管理员改过分类的种子文章、后台新写文章都不触碰。
const CATEGORY_MIGRATION_VERSION = 1;
function applyCategoryMigration(saved) {
  const state = readJson(SEED_STATE_FILE, null) || {};
  if (Number(state.categoryMigrationVersion || 0) >= CATEGORY_MIGRATION_VERSION) return saved;
  let changed = false;
  const next = saved.map(article => {
    const rule = article && SEED_CATEGORY_MIGRATION[article.slug];
    if (!rule || !rule.from.includes(article.category)) return article;
    changed = true;
    return { ...article, category: rule.to };
  });
  if (changed) writeJsonAtomic(ARTICLES_FILE, next);
  writeJsonAtomic(SEED_STATE_FILE, { ...state, categoryMigrationVersion: CATEGORY_MIGRATION_VERSION });
  return next;
}

function getArticles(now = Date.now()) {
  const saved = readJson(ARTICLES_FILE, null);
  if (!Array.isArray(saved)) {
    const due = dueContentArticles(now);
    const initial = [...BASE_ARTICLES, ...due];
    writeJsonAtomic(ARTICLES_FILE, initial);
    writeJsonAtomic(SEED_STATE_FILE, { appliedSeedSlugs: due.map(a => a.slug), claimsAlignmentVersion: CLAIMS_ALIGNMENT_VERSION, categoryMigrationVersion: CATEGORY_MIGRATION_VERSION });
    return scrubFounderName(initial);
  }
  return scrubFounderName(applyCategoryMigration(applyClaimsAlignment(applyContentSeed(withdrawEarlyArticles(saved, now), now))));
}

function saveArticles(list) {
  writeJsonAtomic(ARTICLES_FILE, list);
  return list;
}

// ---- 音频课程库（/course，后台「音频课程管理」持续上传）----
// 持久化到 data/courses.json（部署保留 data/ 不丢）。首次启动种子一节新人第一课；
// 若旧版 settings 里已配置单节音频（audioCourse*），迁移为种子课字段，不丢音频。
const DEFAULT_COURSE_INTRO = '普通人如何抓住未来事业机会？这一课提出“双赛道、双金矿”的经营思路：以人工智能和大健康为两大赛道，以创业者市场和微信私域为两座金矿，探索低成本借力 AI 提效、线上推广和系统化服务的新模式。结合真实创业经历，分享如何借 AI 提升效率、通过私域建立信任、用方法创造价值。核心观点是：不要只寻找好产品和新机会，更要建立一套能够持续创造价值的能力。';

const DEFAULT_COURSE_SERIES = '新人课程';

function seedCourseFromSettings(settings) {
  const s = settings || {};
  const pick = (v, fallback) => (typeof v === 'string' && v.trim() ? v.trim() : fallback);
  return {
    id: 'course-xinren-diyi-ke',
    series: DEFAULT_COURSE_SERIES,
    title: pick(s.audioCourseTitle, DEFAULT_SETTINGS.audioCourseTitle),
    subtitle: pick(s.audioCourseSubtitle, DEFAULT_SETTINGS.audioCourseSubtitle),
    duration: pick(s.audioCourseDuration, DEFAULT_SETTINGS.audioCourseDuration),
    intro: pick(s.audioCourseIntro, DEFAULT_COURSE_INTRO),
    audioUrl: typeof s.audioCourseUrl === 'string' ? s.audioCourseUrl.trim() : '',
    coverUrl: '',
    slides: [],
    coursewareUrl: '',
    coursewareName: '',
    sort: 1,
    published: true,
    views: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function normalizeCourse(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `course-${index + 1}`,
    series: typeof raw.series === 'string' && raw.series.trim() ? raw.series.trim().slice(0, 60) : DEFAULT_COURSE_SERIES,
    title: title.slice(0, 120),
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim().slice(0, 200) : '',
    duration: typeof raw.duration === 'string' ? raw.duration.trim().slice(0, 20) : '',
    intro: typeof raw.intro === 'string' ? raw.intro.trim().slice(0, 1000) : '',
    audioUrl: typeof raw.audioUrl === 'string' ? raw.audioUrl.trim().slice(0, 500) : '',
    coverUrl: typeof raw.coverUrl === 'string' ? raw.coverUrl.trim().slice(0, 500) : '',
    slides: Array.isArray(raw.slides)
      ? raw.slides
          // 页图可为空：导入的 slideDeck 若只有标题/要点，前台降级为文字卡片
          .filter(sl => sl && typeof sl === 'object' && (
            (typeof sl.url === 'string' && sl.url.trim()) ||
            (typeof sl.title === 'string' && sl.title.trim()) ||
            (Array.isArray(sl.bullets) && sl.bullets.length)))
          .slice(0, 200)
          .map((sl, i) => ({
            id: typeof sl.id === 'string' && sl.id ? sl.id : `slide-${i + 1}`,
            ...(typeof sl.markup === 'string' && sl.markup ? {markup:sl.markup} : {}),
            url: typeof sl.url === 'string' ? sl.url.trim().slice(0, 500) : '',
            title: typeof sl.title === 'string' ? sl.title.trim().slice(0, 120) : '',
            bullets: Array.isArray(sl.bullets)
              ? sl.bullets.filter(b => typeof b === 'string' && b.trim()).slice(0, 12).map(b => b.trim().slice(0, 200))
              : [],
            speaker: typeof sl.speaker === 'string' ? sl.speaker.trim().slice(0, 60) : '',
            // 同步翻页起始时间（秒）；null 表示未设，前台按总时长等分或手动翻页
            start: Number.isFinite(Number(sl.start)) && sl.start !== null && sl.start !== ''
              ? Math.max(0, Math.floor(Number(sl.start)))
              : null
          }))
      : [],
    coursewareUrl: typeof raw.coursewareUrl === 'string' ? raw.coursewareUrl.trim().slice(0, 500) : '',
    coursewareName: typeof raw.coursewareName === 'string' ? raw.coursewareName.trim().slice(0, 160) : '',
    sort: Number.isFinite(Number(raw.sort)) ? Number(raw.sort) : index + 1,
    published: raw.published !== false,
    views: Number.isFinite(Number(raw.views)) ? Math.max(0, Math.floor(Number(raw.views))) : 0,
    // 用户手动改过课件时间点后置 true：换音频/加页时不再自动平均重算，手动值优先
    slidesManualTimes: raw.slidesManualTimes === true,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
  };
}

function sortCourses(list) {
  return [...list].sort((a, b) =>
    (a.sort - b.sort) ||
    String(a.createdAt || '').localeCompare(String(b.createdAt || '')) ||
    String(a.id).localeCompare(String(b.id)));
}

function getCourses(settings) {
  const saved = readJson(COURSES_FILE, null);
  if (!Array.isArray(saved)) {
    // 首次启动（含旧单节配置迁移）：种子新人第一课并落盘；
    // 之后管理员删空课程库也不会复活（文件已存在且为数组时直接尊重）。
    const seeded = [seedCourseFromSettings(settings || getSettings())];
    writeJsonAtomic(COURSES_FILE, seeded);
    return scrubFounderName(seeded);
  }
  const list = saved.map(normalizeCourse).filter(Boolean);
  return scrubFounderName(sortCourses(list));
}

function saveCourses(list) {
  const normalized = sortCourses((Array.isArray(list) ? list : []).map(normalizeCourse).filter(Boolean));
  writeJsonAtomic(COURSES_FILE, normalized);
  return scrubFounderName(normalized);
}

// 课程保存服务端校验：标题必填、字段长度、编辑时 id 必须存在；音频地址合法性由调用方用 safeAudioUrl 校验
function validateCourseInput(body, courses) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (!title) return { error: '课程标题不能为空' };
  if (title.length > 120) return { error: '课程标题不能超过 120 字' };
  const subtitle = typeof b.subtitle === 'string' ? b.subtitle.trim() : '';
  if (subtitle.length > 200) return { error: '副标题不能超过 200 字' };
  const duration = typeof b.duration === 'string' ? b.duration.trim() : '';
  if (duration.length > 20) return { error: '时长不能超过 20 字' };
  const intro = typeof b.intro === 'string' ? b.intro.trim() : '';
  if (intro.length > 1000) return { error: '课程介绍不能超过 1000 字' };
  const audioUrl = typeof b.audioUrl === 'string' ? b.audioUrl.trim() : '';
  if (audioUrl.length > 500) return { error: '音频地址过长' };
  const coverUrl = typeof b.coverUrl === 'string' ? b.coverUrl.trim() : '';
  if (coverUrl.length > 500) return { error: '封面图地址过长' };
  const coursewareUrl = typeof b.coursewareUrl === 'string' ? b.coursewareUrl.trim() : '';
  if (coursewareUrl.length > 500) return { error: '课件地址过长' };
  const series = typeof b.series === 'string' && b.series.trim() ? b.series.trim() : DEFAULT_COURSE_SERIES;
  if (series.length > 60) return { error: '系列名称不能超过 60 字' };
  if (b.id && !(courses || []).some(c => c.id === b.id)) return { error: '要编辑的课程不存在' };
  return { series, title, subtitle, duration, intro, audioUrl, coverUrl, coursewareUrl, published: b.published !== false };
}


// ---- 批量导入：兼容原名片后端 MediaContent 导出与 lky 自身格式 ----
// MediaContent: [{title, description, assetUrl, coverUrl, estimatedSeconds, tabCategory,
//   sortOrder, slideDeck:[{at, speaker, title, bullets, imageUrl}]}]
// lky 格式: [{series, title, subtitle, intro, audioUrl, coverUrl, duration, sort, published,
//   slides:[{url, start, title, bullets}]}]
// 远程 https 音频/封面/页图直接保留（CSP img-src/media-src 已允许 https）。
const IMPORT_MAX_ITEMS = 200;
const IMPORT_MAX_SLIDES = 100;

function isSafeImportUrl(url) {
  if (!url) return true;
  if (url.startsWith('/media/') && !url.includes('..') && !/[\s"'<>]/.test(url)) return true;
  return /^https:\/\/[^\s"'<>]+$/i.test(url);
}

function formatDurationSec(sec) {
  sec = Math.max(0, Math.floor(Number(sec) || 0));
  if (!sec) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const ss = s < 10 ? '0' + s : String(s);
  return h > 0 ? `${h}:${m < 10 ? '0' + m : m}:${ss}` : `${m}:${ss}`;
}

function importItemsFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === 'object') {
    for (const key of ['items', 'data', 'courses', 'list']) {
      if (Array.isArray(payload[key])) return payload[key];
    }
    if (typeof payload.title === 'string') return [payload];
  }
  return null;
}

// 单条导入映射+校验；返回 {course} 或 {error}
function mapImportItem(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: '不是课程对象' };
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const title = str(raw.title, 200);
  if (!title) return { error: '缺少课程标题' };
  if (title.length > 120) return { error: '课程标题超过 120 字' };
  const audioUrl = str(raw.assetUrl || raw.audioUrl, 600);
  const coverUrl = str(raw.coverUrl, 600);
  if (audioUrl.length > 500 || coverUrl.length > 500) return { error: '音频/封面地址过长' };
  if (!isSafeImportUrl(audioUrl)) return { error: '音频地址只接受 https:// 或站内 /media/ 路径' };
  if (!isSafeImportUrl(coverUrl)) return { error: '封面图地址只接受 https:// 或站内 /media/ 路径' };
  const rawSlides = Array.isArray(raw.slideDeck) ? raw.slideDeck : (Array.isArray(raw.slides) ? raw.slides : []);
  if (rawSlides.length > IMPORT_MAX_SLIDES) return { error: `课件页数超过 ${IMPORT_MAX_SLIDES} 页` };
  const slides = [];
  for (let i = 0; i < rawSlides.length; i++) {
    const sl = rawSlides[i] && typeof rawSlides[i] === 'object' ? rawSlides[i] : {};
    const url = str(sl.imageUrl || sl.url, 600);
    if (url.length > 500) return { error: `第 ${i + 1} 页课件图地址过长` };
    if (!isSafeImportUrl(url)) return { error: `第 ${i + 1} 页课件图地址只接受 https:// 或站内 /media/ 路径` };
    const atRaw = sl.at !== undefined ? sl.at : sl.start;
    let start = null;
    if (atRaw !== undefined && atRaw !== null && atRaw !== '') {
      const at = Number(atRaw);
      if (!Number.isFinite(at) || at < 0) return { error: `第 ${i + 1} 页时间点不合法（须为非负秒数）` };
      start = Math.floor(at);
    }
    const slideTitle = str(sl.title, 120);
    const bullets = Array.isArray(sl.bullets)
      ? sl.bullets.filter(b => typeof b === 'string' && b.trim()).slice(0, 12).map(b => b.trim().slice(0, 200))
      : [];
    if (!url && !slideTitle && !bullets.length) continue;
    slides.push({
      id: `slide-${slides.length + 1}`,
      url, title: slideTitle, bullets,
      speaker: str(sl.speaker, 60),
      start
    });
  }
  const durationSec = Number(raw.estimatedSeconds || raw.durationSeconds || 0);
  // 与原 normalizeDeck 口径一致：按时间升序、首页 at 归零。
  // slideDeck 没带 at 或 at 全为 0 时，按音频时长平均生成（pagesToSlides 口径）；
  // 已带 at 的保留原值。
  const hasAt = slides.some(sl => sl.start !== null && sl.start > 0);
  if (slides.length && !hasAt && durationSec > 0) {
    slides.forEach((sl, i) => { sl.start = Math.round(i * durationSec / slides.length); });
  } else {
    slides.sort((a, b) => (a.start === null ? Infinity : a.start) - (b.start === null ? Infinity : b.start));
    if (slides.length && slides[0].start !== null) slides[0].start = 0;
  }
  const duration = str(raw.duration, 20) || formatDurationSec(durationSec);
  const sortRaw = raw.sortOrder !== undefined ? raw.sortOrder : raw.sort;
  return {
    course: {
      series: str(raw.series || raw.tabCategory, 60) || DEFAULT_COURSE_SERIES,
      title,
      subtitle: str(raw.subtitle, 200),
      duration,
      intro: str(raw.intro || raw.description, 1000),
      audioUrl,
      coverUrl,
      slides,
      sort: Number.isFinite(Number(sortRaw)) && sortRaw !== undefined && sortRaw !== null && sortRaw !== ''
        ? Number(sortRaw) : null,
      published: raw.published !== undefined ? raw.published !== false
        : (raw.status !== undefined ? !/draft|offline|unpublished|下架/i.test(String(raw.status)) : undefined),
      views: Number.isFinite(Number(raw.views || raw.viewCount))
        ? Math.max(0, Math.floor(Number(raw.views || raw.viewCount))) : 0,
      // slideDeck 自带真实 at 才算手动时间；平均生成的 at 不算，换音频时可自动重算
      slidesManualTimes: hasAt
    }
  };
}

// 导入计划（预览与执行共用）：按「标题+音频地址」去重；同标题且旧课无音频时更新旧课
// （种子第一课无音频，导入带音频的第一课会填进种子课，不重复建）。
function planCourseImport(payload, existingCourses) {
  const items = importItemsFromPayload(payload);
  if (!items) return { error: 'JSON 格式不合法：需要课程数组，或 {items:[...]} / {data:[...]} / {courses:[...]}' };
  if (!items.length) return { error: '导入内容为空，没有课程' };
  if (items.length > IMPORT_MAX_ITEMS) return { error: `一次最多导入 ${IMPORT_MAX_ITEMS} 节课` };
  const existing = Array.isArray(existingCourses) ? existingCourses : [];
  const planned = [];
  const report = { total: items.length, created: 0, updated: 0, skipped: 0, items: [] };
  let nextSort = existing.reduce((max, c) => Math.max(max, c.sort || 0), 0);
  for (const raw of items) {
    const mapped = mapImportItem(raw);
    if (mapped.error) {
      report.skipped++;
      report.items.push({ action: 'skip', title: raw && typeof raw.title === 'string' ? raw.title.slice(0, 120) : '(无标题)', reason: mapped.error });
      continue;
    }
    const incoming = mapped.course;
    const pool = [...existing, ...planned.map(p => p.course)];
    let match = pool.find(c => c.title === incoming.title && (c.audioUrl || '') === incoming.audioUrl);
    if (!match && incoming.audioUrl) {
      match = pool.find(c => c.title === incoming.title && !c.audioUrl);
    }
    if (match) {
      report.updated++;
      report.items.push({ action: 'update', title: incoming.title, id: match.id, slides: incoming.slides.length });
      planned.push({ action: 'update', targetId: match.id, course: incoming });
    } else {
      if (incoming.sort === null) incoming.sort = ++nextSort;
      else nextSort = Math.max(nextSort, incoming.sort);
      report.created++;
      report.items.push({ action: 'create', title: incoming.title, slides: incoming.slides.length });
      planned.push({ action: 'create', course: incoming });
    }
  }
  return { planned, report };
}

function applyCourseImport(payload, existingCourses) {
  const plan = planCourseImport(payload, existingCourses);
  if (plan.error) return plan;
  const now = new Date().toISOString();
  const courses = (Array.isArray(existingCourses) ? existingCourses : []).map(c => ({ ...c }));
  for (const step of plan.planned) {
    const incoming = step.course;
    if (step.action === 'update') {
      const idx = courses.findIndex(c => c.id === step.targetId);
      if (idx < 0) continue;
      const prev = courses[idx];
      courses[idx] = {
        ...prev,
        series: incoming.series,
        title: incoming.title,
        subtitle: incoming.subtitle || prev.subtitle || '',
        duration: incoming.duration || prev.duration || '',
        intro: incoming.intro || prev.intro || '',
        audioUrl: incoming.audioUrl || prev.audioUrl || '',
        coverUrl: incoming.coverUrl || prev.coverUrl || '',
        slides: incoming.slides.length ? incoming.slides : (prev.slides || []),
        slidesManualTimes: incoming.slides.length
          ? incoming.slidesManualTimes === true
          : prev.slidesManualTimes === true,
        sort: incoming.sort === null ? prev.sort : incoming.sort,
        published: incoming.published === undefined ? prev.published : incoming.published,
        views: Math.max(prev.views || 0, incoming.views || 0),
        updatedAt: now
      };
    } else {
      courses.push({
        id: 'course-' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'),
        ...incoming,
        published: incoming.published === undefined ? true : incoming.published,
        slidesManualTimes: incoming.slidesManualTimes === true,
        coursewareUrl: '',
        coursewareName: '',
        createdAt: now,
        updatedAt: now
      });
    }
  }
  return { courses, report: plan.report };
}

// 详情页浏览计数（前台「N 次浏览」）
function incrementCourseViews(settings, courseId) {
  const courses = getCourses(settings);
  const course = courses.find(c => c.id === courseId);
  if (!course) return null;
  course.views = (course.views || 0) + 1;
  saveCourses(courses);
  return course;
}

// ---- 团队成员专属二维码 ----
// 内容（文章/课程/课件）全站共用，只按成员切换二维码/微信号/联系电话。
// 成员数据存 data/members.json（运行时数据，不进仓库，后台维护）。
// 访客从 ?ref=<slug> 进入后由服务端写 Cookie 记住归属，后续页面继续显示该成员信息；
// 无归属或成员停用时回退站点 settings 的主二维码。
const MEMBER_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeMember(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const slug = typeof raw.slug === 'string' ? raw.slug.trim().toLowerCase() : '';
  if (!MEMBER_SLUG_RE.test(slug) || slug.length > 40) return null;
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  return {
    slug,
    name: str(raw.name, 60),
    wechatId: str(raw.wechatId, 60),
    wechatName: str(raw.wechatName, 60),
    qrUrl: str(raw.qrUrl, 500),
    phone: str(raw.phone, 20),
    enabled: raw.enabled !== false,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
  };
}

function getMembers() {
  const saved = readJson(MEMBERS_FILE, null);
  if (!Array.isArray(saved)) return [];
  const seen = new Set();
  const list = [];
  for (const raw of saved) {
    const member = normalizeMember(raw);
    if (!member || seen.has(member.slug)) continue;
    seen.add(member.slug);
    list.push(member);
  }
  return list;
}

function saveMembers(list) {
  const seen = new Set();
  const normalized = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const member = normalizeMember(raw);
    if (!member || seen.has(member.slug)) continue;
    seen.add(member.slug);
    normalized.push(member);
  }
  writeJsonAtomic(MEMBERS_FILE, normalized);
  return normalized;
}

function findMember(slug) {
  const key = String(slug || '').trim().toLowerCase();
  if (!key) return null;
  return getMembers().find(m => m.slug === key) || null;
}

function findEnabledMember(slug) {
  const member = findMember(slug);
  return member && member.enabled ? member : null;
}

// 成员保存服务端校验：slug 格式与唯一、显示名必填、电话选填但填了要像电话号码。
// originalSlug 存在表示编辑：slug 是专属链接标识，创建后不可修改（改了旧链接全部失效）。
function validateMemberInput(body, members) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const list = Array.isArray(members) ? members : [];
  const originalSlug = typeof b.originalSlug === 'string' ? b.originalSlug.trim().toLowerCase() : '';
  const slug = String(b.slug || '').trim().toLowerCase();
  if (!slug) return { error: '链接标识不能为空（例：zhangsan）' };
  if (!MEMBER_SLUG_RE.test(slug) || slug.length > 40) {
    return { error: '链接标识只能包含小写字母、数字和连字符，长度不超过 40' };
  }
  if (originalSlug) {
    if (!list.some(m => m.slug === originalSlug)) return { error: '要编辑的成员不存在' };
    if (slug !== originalSlug) return { error: '链接标识创建后不能修改（改了已发出的专属链接会失效）' };
  } else if (list.some(m => m.slug === slug)) {
    return { error: `链接标识「${slug}」已被其他成员占用，请换一个` };
  }
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name) return { error: '成员显示名不能为空' };
  if (name.length > 60) return { error: '成员显示名不能超过 60 字' };
  const wechatId = typeof b.wechatId === 'string' ? b.wechatId.trim() : '';
  if (wechatId.length > 60) return { error: '微信号不能超过 60 字' };
  const wechatName = typeof b.wechatName === 'string' ? b.wechatName.trim() : '';
  if (wechatName.length > 60) return { error: '微信昵称不能超过 60 字' };
  const phone = typeof b.phone === 'string' ? b.phone.trim() : '';
  if (phone && (!/^[0-9+\-\s()]+$/.test(phone) || phone.replace(/\D/g, '').length < 5 || phone.length > 20)) {
    return { error: '联系电话格式不合法（选填，只填数字、+、-、空格或括号）' };
  }
  return { slug, name, wechatId, wechatName, phone, enabled: b.enabled !== false };
}

// 前台有效联系信息：有归属成员时用成员的二维码/微信/电话覆盖 settings，
// 成员没填的字段回退主站；官方微信另存 official*，页脚/隐私页主体信息不受成员影响。
function applyMemberContact(settings, member) {
  if (!member) return settings;
  return {
    ...settings,
    officialWechatId: settings.wechatId,
    officialWechatName: settings.wechatName,
    qrUrl: member.qrUrl || settings.qrUrl,
    wechatId: member.wechatId || settings.wechatId,
    wechatName: member.wechatName || member.name || settings.wechatName,
    memberSlug: member.slug,
    memberName: member.name,
    memberPhone: member.phone || ''
  };
}

// 埋点内存缓存 + 防抖落盘：高频埋点不再每次同步重写整个 analytics.json
let analyticsCache = null;
let analyticsTimer = null;

function getAnalytics() {
  if (analyticsCache) return analyticsCache;
  const saved = readJson(ANALYTICS_FILE, null);
  if (!saved || !Array.isArray(saved.events)) {
    analyticsCache = { events: [] };
    writeJsonAtomic(ANALYTICS_FILE, analyticsCache);
    return analyticsCache;
  }
  analyticsCache = saved;
  return analyticsCache;
}

function flushAnalytics() {
  if (analyticsTimer) { clearTimeout(analyticsTimer); analyticsTimer = null; }
  if (analyticsCache) writeJsonAtomic(ANALYTICS_FILE, analyticsCache);
}

function scheduleAnalyticsFlush() {
  if (analyticsTimer) return;
  analyticsTimer = setTimeout(flushAnalytics, 2000);
  if (analyticsTimer.unref) analyticsTimer.unref();
}

function recordAnalyticsEvent(evt) {
  const data = getAnalytics();
  data.events.push({
    ts: new Date().toISOString(),
    sid: String(evt.sid || 'anon').slice(0, 48),
    type: String(evt.type || 'pageview').slice(0, 32),
    path: String(evt.path || '/').slice(0, 160),
    label: String(evt.label || '').slice(0, 120),
    ref: String(evt.ref || evt.source || 'direct').slice(0, 160),
    source: String(evt.source || evt.ref || 'direct').slice(0, 80),
    medium: String(evt.medium || '').slice(0, 80),
    campaign: String(evt.campaign || '').slice(0, 120),
    // 成员归属（专属链接 slug）：服务端按 Cookie 校验后写入，无归属为空（主站）
    member: MEMBER_SLUG_RE.test(String(evt.member || '')) ? String(evt.member) : '',
    device: String(evt.device || 'desktop').slice(0, 20),
    scroll: Number(evt.scroll || 0) || 0,
    duration: Number(evt.duration || 0) || 0
  });
  // Keep latest 5000 events to stay fast and lightweight
  if (data.events.length > 5000) {
    data.events = data.events.slice(-5000);
  }
  scheduleAnalyticsFlush();
}

// 北京时间日期（UTC+8，无夏令时）：今日统计与趋势按北京时间切分
function beijingDateStr(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function summarizeEvents(events, now = new Date()) {
  const todayStr = beijingDateStr(now);
  const allSessions = new Set();
  const todaySessions = new Set();
  let totalPv = 0;
  let todayPv = 0;
  let qrOpens = 0;
  let wechatCopies = 0;
  let demoClicks = 0;
  const devices = { mobile: 0, desktop: 0 };
  const refs = {};
  const memberStats = {};
  const modules = {};
  const pages = {};
  const eventCounts = {};
  const eventSessions = {};
  const pageviewSessions = new Set();
  const EVENT_LABELS = {
    pageview: '页面浏览', cta_click: '免费学习/产品体验CTA', trial_click: '联系光哥免费试用',
    download_click: '下载安卓版', download_page_click: '进入下载页', article_click: '文章点击',
    article_cta: '文章页CTA', open_qr: '微信扫码弹窗', copy_wechat: '复制微信号',
    phone_click: '拨打联系电话',
    audio_play: '音频课播放', audio_ended: '音频课听完'
  };

  for (const e of events) {
    allSessions.add(e.sid);
    const isToday = beijingDateStr(e.ts) === todayStr;
    if (isToday) todaySessions.add(e.sid);

    eventCounts[e.type] = (eventCounts[e.type] || 0) + 1;
    if (!eventSessions[e.type]) eventSessions[e.type] = new Set();
    eventSessions[e.type].add(e.sid);
    // 成员维度：访问量（PV/UV）与扫码转化（打开二维码弹窗/复制微信/拨打电话）
    const memberSlug = typeof e.member === 'string' ? e.member : '';
    if (!memberStats[memberSlug]) {
      memberStats[memberSlug] = { slug: memberSlug, pv: 0, sessions: new Set(), qrOpens: 0, wechatCopies: 0, phoneClicks: 0 };
    }
    const ms = memberStats[memberSlug];
    if (e.type === 'pageview') { ms.pv++; ms.sessions.add(e.sid); }
    else if (e.type === 'open_qr') ms.qrOpens++;
    else if (e.type === 'copy_wechat') ms.wechatCopies++;
    else if (e.type === 'phone_click') ms.phoneClicks++;
    if (EVENT_LABELS[e.type] && e.type !== 'pageview') {
      const label = e.label ? `${EVENT_LABELS[e.type]}：${e.label}` : EVENT_LABELS[e.type];
      modules[label] = (modules[label] || 0) + 1;
    }
    if (e.type === 'pageview') {
      pageviewSessions.add(e.sid);
      totalPv++;
      if (isToday) todayPv++;
      if (e.device === 'mobile') devices.mobile++;
      else devices.desktop++;

      const r = [e.source || e.ref || '直接访问 / 微信分享', e.medium, e.campaign].filter(Boolean).join(' / ');
      refs[r] = (refs[r] || 0) + 1;
      pages[e.path] = (pages[e.path] || 0) + 1;
    } else if (e.type === 'open_qr') {
      qrOpens++;
    } else if (e.type === 'copy_wechat') {
      wechatCopies++;
    } else if (e.type === 'demo') {
      demoClicks++;
      const m = e.label || '控制台交互';
      modules[m] = (modules[m] || 0) + 1;
    } else if (e.type === 'click') {
      const m = e.label || '页面交互';
      modules[m] = (modules[m] || 0) + 1;
    }
  }

  // 近 14 天 PV/UV 趋势（与 todayPv 同口径，按北京时间日期）
  const daily = [];
  for (let i = 13; i >= 0; i--) {
    const d = beijingDateStr(new Date(now.getTime() - i * 86400000));
    const dayEvents = events.filter(e => beijingDateStr(e.ts) === d);
    daily.push({
      date: d,
      pv: dayEvents.filter(e => e.type === 'pageview').length,
      uv: new Set(dayEvents.map(e => e.sid)).size
    });
  }

  const sortTop = (obj, limit = 8) =>
    Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const funnelTypes = ['pageview', 'cta_click', 'trial_click', 'download_click', 'open_qr', 'copy_wechat', 'article_click', 'article_cta', 'audio_play'];
  const funnel = funnelTypes.map(type => {
    const sessions = eventSessions[type] ? eventSessions[type].size : 0;
    return {
      type,
      label: EVENT_LABELS[type],
      count: eventCounts[type] || 0,
      sessions,
      conversionRate: pageviewSessions.size ? Math.round(sessions / pageviewSessions.size * 1000) / 10 : 0
    };
  });

  return {
    totalPv,
    totalUv: allSessions.size,
    todayPv,
    todayUv: todaySessions.size,
    qrOpens,
    wechatCopies,
    demoClicks,
    eventCounts,
    funnel,
    devices,
    // 成员归属统计：slug 为空表示主站（无专属链接归属）；按访问量降序
    memberStats: Object.values(memberStats)
      .map(ms => ({
        slug: ms.slug, pv: ms.pv, uv: ms.sessions.size,
        qrOpens: ms.qrOpens, wechatCopies: ms.wechatCopies, phoneClicks: ms.phoneClicks
      }))
      .sort((a, b) => b.pv - a.pv),
    topRefs: sortTop(refs, 8),
    topModules: sortTop(modules, 8),
    topPages: sortTop(pages, 10),
    daily,
    recent: events.slice(-60).reverse()
  };
}

function getAnalyticsSummary() {
  return summarizeEvents(getAnalytics().events);
}

// 文章保存服务端校验：必填字段、slug 格式与查重、字段长度、FAQ 结构
function validateArticleInput(body, articles) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (!title) return { error: '标题不能为空' };
  if (title.length > 200) return { error: '标题不能超过 200 字' };
  const summary = typeof b.summary === 'string' ? b.summary.trim() : '';
  if (!summary) return { error: 'GEO 摘要不能为空' };
  if (summary.length > 1000) return { error: '摘要不能超过 1000 字' };
  const content = typeof b.content === 'string' ? b.content : '';
  if (!content.trim()) return { error: '正文不能为空' };
  if (content.length > 200000) return { error: '正文过长' };
  if (b.id && !articles.some(a => a.id === b.id)) return { error: '要编辑的文章不存在' };
  let slug = String(b.slug || '').trim().toLowerCase();
  if (slug) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80) {
      return { error: 'Slug 只能包含小写字母、数字和连字符，长度不超过 80' };
    }
  } else if (b.id) {
    slug = articles.find(a => a.id === b.id).slug;
  } else {
    slug = 'geo-' + Date.now().toString(36);
  }
  if (articles.some(a => a.slug === slug && a.id !== b.id)) {
    return { error: `Slug「${slug}」已被其他文章占用，请换一个` };
  }
  const category = canonicalCategory({ slug, category: String(b.category || '').trim() });
  if (category.length > 60) return { error: '分类不能超过 60 字' };
  const coverUrl = String(b.coverUrl || '').trim();
  if (coverUrl && !isSafeCoverUrl(coverUrl)) return { error: '封面图地址只支持站内路径或 https:// 图片地址' };
  const coverAlt = String(b.coverAlt || '').trim();
  if (coverAlt.length > 120) return { error: '封面图说明不能超过 120 字' };
  if (b.status && !['draft', 'published'].includes(b.status)) return { error: '状态不合法' };
  if (b.ctaType && !['ai', 'business', 'health', 'live'].includes(b.ctaType)) return { error: 'CTA 类型不合法' };
  if (b.faqs !== undefined) {
    if (!Array.isArray(b.faqs) || b.faqs.length > 20) return { error: 'FAQ 格式不合法' };
    for (const f of b.faqs) {
      if (!f || typeof f.q !== 'string' || typeof f.a !== 'string' ||
          !f.q.trim() || !f.a.trim() || f.q.length > 500 || f.a.length > 2000) {
        return { error: 'FAQ 每组问题/回答不能为空且不能过长' };
      }
    }
  }
  return { slug, title, category, coverUrl, coverAlt };
}

// CSV 单元格：防公式注入（= + - @ 开头加单引号前缀）+ 标准引号转义
function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

// 按文件头识别图片类型，不信任声明的 MIME
function detectImageType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// 按文件头识别音频类型，不信任扩展名/MIME（后台上传校验用）
function detectAudioType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (buf.toString('ascii', 0, 3) === 'ID3') return 'mp3';
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) {
    // ADTS AAC: layer bits 00；MP3 帧: layer bits 非 00
    return ((buf[1] >> 1) & 0x03) === 0 ? 'aac' : 'mp3';
  }
  if (buf.toString('ascii', 4, 8) === 'ftyp') return 'm4a';
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') return 'wav';
  if (buf.toString('ascii', 0, 4) === 'OggS') return 'ogg';
  return null;
}

// 按文件头识别课件文件类型：PDF / PPTX(zip) / PPT(OLE)
function detectCoursewareType(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return null;
  if (buf.toString('ascii', 0, 4) === '%PDF') return 'pdf';
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) return 'pptx';
  if (buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0) return 'ppt';
  return null;
}

module.exports = {
  DATA_DIR,
  detectAudioType,
  detectCoursewareType,
  beijingDateStr,
  validateArticleInput,
  csvCell,
  detectImageType,
  flushAnalytics,
  summarizeEvents,
  hashPassword,
  legacyHashPassword,
  hashPasswordScrypt,
  verifyPassword,
  validateNewPassword,
  setAdminPassword,
  getSettings,
  saveSettings,
  validateBaiduSiteVerification,
  BAIDU_SITE_VERIFICATION_RE,
  validateBaiduPushToken,
  BAIDU_PUSH_TOKEN_RE,
  validateBaiduVerifyFileName,
  BAIDU_VERIFY_FILE_NAME_RE,
  validateBaiduVerifyFileContent,
  BAIDU_VERIFY_FILE_CONTENT_RE,
  scrubFounderName,
  FOUNDER_DISPLAY_NAME,
  getArticles,
  getCourses,
  saveCourses,
  validateCourseInput,
  getMembers,
  saveMembers,
  findMember,
  findEnabledMember,
  validateMemberInput,
  applyMemberContact,
  MEMBER_SLUG_RE,
  sortCourses,
  planCourseImport,
  applyCourseImport,
  incrementCourseViews,
  DEFAULT_COURSE_SERIES,
  DEFAULT_COURSE_INTRO,
  CLAIMS_REPLACEMENTS,
  CLAIMS_ALIGNMENT_VERSION,
  CATEGORY_MIGRATION_VERSION,
  ARTICLE_CATEGORIES,
  saveArticles,
  getAnalytics,
  recordAnalyticsEvent,
  getAnalyticsSummary
};
