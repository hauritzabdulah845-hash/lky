// 文章分类与封面统一规则：知识库、首页、后台、GEO 共用，避免各写一份。
const { escapeHtml } = require('./markdown');

const ARTICLE_CATEGORIES = ['创始人与方法论', '私域增长', '工具实操', '产品使用'];

// 种子文章旧分类 -> 新分类。迁移时只有分类仍等于旧值才改，管理员改过的分类不动。
const SEED_CATEGORY_MIGRATION = {
  'ai-zhubo-low-barrier-live-guide': { from: ['智讯云播 · AI助播'], to: '工具实操' },
  'ai-employees-geo-public-traffic': { from: ['AI员工 · GEO获客', 'AI内容辅助 · GEO获客'], to: '工具实操' },
  'liankeyun-private-domain-growth-system': { from: ['链客云私域 · 增长闭环'], to: '私域增长' },
  'founder-story-ai-private-domain': { from: ['品牌故事 · 创始人专栏'], to: '创始人与方法论' },
  '39-boxes-lesson-private-domain': { from: ['案例复盘 · 私域教训'], to: '创始人与方法论' },
  'private-domain-1-0-2-0': { from: ['链客云私域 · 方法论'], to: '私域增长' },
  'four-dimensions-good-business': { from: ['商业认知 · 选品框架'], to: '创始人与方法论' },
  'trust-first-sampling-logic': { from: ['信任获客 · 经营理念'], to: '私域增长' },
  'value-marketing-talent-system': { from: ['品牌理念 · 创始人专栏'], to: '创始人与方法论' },
  'product-usage-faq': { from: ['产品使用 · 常见问题'], to: '产品使用' }
};

const LEGACY_CATEGORY_MAP = Object.fromEntries(
  Object.values(SEED_CATEGORY_MIGRATION).flatMap(({ from, to }) => from.map(old => [old, to]))
);

function canonicalCategory(articleOrCategory) {
  const article = articleOrCategory && typeof articleOrCategory === 'object' ? articleOrCategory : null;
  const category = String(article ? article.category || '' : articleOrCategory || '').trim();
  const seed = article && SEED_CATEGORY_MIGRATION[article.slug];
  if (seed && seed.from.includes(category)) return seed.to;
  if (ARTICLE_CATEGORIES.includes(category)) return category;
  if (LEGACY_CATEGORY_MAP[category]) return LEGACY_CATEGORY_MAP[category];
  return category || '私域增长';
}

function isSafeCoverUrl(value) {
  const url = String(value || '').trim();
  return url.length <= 500 && (/^\/(?!\/)/.test(url) || /^https:\/\/[^\s<>"']+$/i.test(url));
}

// 默认封面只用已批准/真实素材：工具截图、选定的创始人客厅图；其余用品牌文字封面，不伪造场景。
const SLUG_COVERS = {
  'ai-zhubo-low-barrier-live-guide': {
    kind: 'image', src: '/public/shots/live-control.svg', alt: '智讯云播新版直播中控界面'
  },
  'ai-employees-geo-public-traffic': {
    kind: 'text', eyebrow: 'AI 内容辅助 · GEO', title: '让 AI 先读懂\n你的业务', note: '内容有依据，人工再核对', mark: 'GEO', tone: 'geo'
  },
  'founder-story-ai-private-domain': {
    kind: 'image', src: '/public/founder.svg', alt: '链客云光哥客厅形象照', position: '50% 18%'
  },
  '39-boxes-lesson-private-domain': {
    kind: 'text', eyebrow: '经历复盘', title: '先验证需求\n再决定备多少货', note: '39 箱货留下的教训', mark: '39', tone: 'warm'
  },
  'private-domain-1-0-2-0': {
    kind: 'text', eyebrow: '链客云方法论', title: '1.0 不出门\n2.0 不开口', note: '普通人的私域经营路径', mark: '1.0', tone: 'blue'
  },
  'four-dimensions-good-business': {
    kind: 'text', eyebrow: '选品框架', title: '判断一门生意\n先看四个维度', note: '认可 · 复购 · 推荐 · 获益', mark: '04', tone: 'violet'
  },
  'trust-first-sampling-logic': {
    kind: 'text', eyebrow: '信任型获客', title: '先体验\n再谈合作', note: '尊重选择，也讲清规则', mark: '信任', tone: 'green'
  },
  'value-marketing-talent-system': {
    kind: 'image', src: '/public/founder.svg', alt: '链客云光哥客厅形象照', position: '72% 12%'
  },
  'liankeyun-private-domain-growth-system': {
    kind: 'text', eyebrow: '私域增长', title: '学习 · 体验\n工具 · 服务', note: '一条能跟着走的闭环', mark: '闭环', tone: 'blue'
  },
  'product-usage-faq': {
    kind: 'text', eyebrow: '产品使用', title: '四籽油与极睡\n使用问答', note: '用量与禁忌以标签为准', mark: '问答', tone: 'warm'
  }
};

const CATEGORY_TEXT_COVERS = {
  '创始人与方法论': { eyebrow: '创始人与方法论', title: '把教训\n做成方法', note: '链客云光哥实操分享', mark: '方法', tone: 'violet' },
  '私域增长': { eyebrow: '私域增长', title: '先学习\n再体验', note: '把服务一步步接起来', mark: '增长', tone: 'blue' },
  '工具实操': { eyebrow: '工具实操', title: '工具辅助\n人工服务', note: '先看清能力，再决定用法', mark: '实操', tone: 'geo' },
  '产品使用': { eyebrow: '产品使用', title: '按标签说明\n稳妥使用', note: '有疑问先问清楚', mark: '问答', tone: 'warm' }
};

function titleKeywordCover(article, category) {
  const base = CATEGORY_TEXT_COVERS[category] || { eyebrow: category, title: '链客云\n实操分享', note: '把方法讲清楚', mark: '分享', tone: 'blue' };
  const rawTitle = String((article && article.title) || '').replace(/[《》「」“”]/g, '').trim();
  const phrase = rawTitle.split(/[：:，,？?！!；;、]/).map(s => s.trim()).find(s => s.length >= 4) || '';
  if (!phrase || phrase.length > 18) return { kind: 'text', ...base };
  const splitAt = Math.ceil(phrase.length / 2);
  return {
    kind: 'text',
    ...base,
    title: phrase.length > 9 ? `${phrase.slice(0, splitAt)}\n${phrase.slice(splitAt)}` : phrase,
    note: base.note
  };
}

function getArticleCover(article, settings = {}) {
  const customUrl = String((article && article.coverUrl) || '').trim();
  if (customUrl && isSafeCoverUrl(customUrl)) {
    return {
      kind: 'image',
      src: customUrl,
      alt: String(article.coverAlt || `${article.title || '文章'}封面`).slice(0, 120)
    };
  }
  const mapped = SLUG_COVERS[article && article.slug];
  if (mapped) {
    if (mapped.kind === 'image' && mapped.src === '/public/founder.svg' && settings.founderPhotoUrl) {
      return { ...mapped, src: settings.founderPhotoUrl };
    }
    return { ...mapped };
  }
  const category = canonicalCategory(article);
  return titleKeywordCover(article, category);
}

function renderArticleCover(article, settings = {}, className = 'article-cover') {
  const cover = getArticleCover(article, settings);
  if (cover.kind === 'image') {
    const position = cover.position ? ` style="object-position:${escapeHtml(cover.position)}"` : '';
    return `<div class="${className} article-cover-image"><img src="${escapeHtml(cover.src)}" alt="${escapeHtml(cover.alt)}" width="640" height="360" loading="lazy"${position} /></div>`;
  }
  const title = escapeHtml(cover.title).replace(/\n/g, '<br />');
  const tone = /^[a-z]+$/.test(cover.tone || '') ? cover.tone : 'blue';
  return `<div class="${className} article-cover-text cover-tone-${tone}" aria-hidden="true">
    <div class="cover-topline"><span>${escapeHtml(cover.eyebrow)}</span><span class="cover-brand">链客云</span></div>
    <strong>${title}</strong>
    <div class="cover-footline"><span>${escapeHtml(cover.note || '链客云实操分享')}</span><span class="cover-mark">${escapeHtml(cover.mark || '分享')}</span></div>
  </div>`;
}

const ARTICLE_COVER_CSS = `
  .article-cover{aspect-ratio:16/9;border-radius:12px;overflow:hidden;margin-bottom:14px;background:linear-gradient(135deg,rgba(37,99,235,.20),rgba(59,130,246,.14));border:1px solid var(--border)}
  .article-cover-image img{width:100%;height:100%;object-fit:cover;object-position:top center}
  .article-cover-text{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:18px 20px;isolation:isolate;background:radial-gradient(420px 220px at 88% -10%,rgba(59,130,246,.34),transparent 62%),linear-gradient(135deg,#0a1730,#101b31 58%,#13233d)}
  .article-cover-text:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(rgba(148,197,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(148,197,255,.07) 1px,transparent 1px);background-size:34px 34px;mask-image:linear-gradient(90deg,transparent 18%,#000 78%)}
  .article-cover-text:after{content:"";position:absolute;right:-44px;bottom:-72px;width:190px;height:190px;border:1px solid rgba(147,197,253,.34);border-radius:50%;box-shadow:0 0 0 26px rgba(59,130,246,.06),0 0 0 58px rgba(59,130,246,.035);z-index:-1}
  .cover-tone-geo{background:radial-gradient(420px 230px at 88% -10%,rgba(45,212,191,.34),transparent 62%),linear-gradient(135deg,#071d2b,#0b2233 58%,#102a3a)}
  .cover-tone-warm{background:radial-gradient(420px 230px at 88% -10%,rgba(251,191,36,.30),transparent 62%),linear-gradient(135deg,#21170d,#2a1d12 58%,#332416)}
  .cover-tone-violet{background:radial-gradient(420px 230px at 88% -10%,rgba(167,139,250,.36),transparent 62%),linear-gradient(135deg,#17112e,#20163d 58%,#2a1d4d)}
  .cover-tone-green{background:radial-gradient(420px 230px at 88% -10%,rgba(52,211,153,.32),transparent 62%),linear-gradient(135deg,#08231d,#0b2b24 58%,#10362d)}
  .cover-topline,.cover-footline{display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:0}
  .cover-topline>span:first-child{color:var(--cyan);font-size:12.5px;font-weight:800;letter-spacing:1.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cover-brand{flex:0 0 auto;color:rgba(226,242,255,.72);font-size:12px;font-weight:700;letter-spacing:2px}
  .article-cover-text strong{color:#fff;font-size:clamp(22px,3vw,31px);line-height:1.32;letter-spacing:.2px;text-wrap:balance}
  .cover-footline{padding-top:10px;border-top:1px solid rgba(148,197,255,.22);color:rgba(203,225,245,.82);font-size:12.5px;line-height:1.45}
  .cover-footline>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cover-mark{flex:0 0 auto;padding:3px 8px;border:1px solid rgba(147,197,253,.42);border-radius:999px;color:#BFDBFE;font-weight:800;letter-spacing:1px}
  @media (max-width:480px){.article-cover-text{padding:15px 16px}.article-cover-text strong{font-size:23px}.cover-footline{font-size:12px}}
`;

// 最新发布的排在前面；没有发布时间的排最后，时间相同保持原顺序
function newestFirst(articles) {
  const time = a => Date.parse((a && a.createdAt) || '') || 0;
  return [...articles].sort((x, y) => time(y) - time(x));
}

module.exports = {
  ARTICLE_CATEGORIES,
  newestFirst,
  SEED_CATEGORY_MIGRATION,
  LEGACY_CATEGORY_MAP,
  canonicalCategory,
  isSafeCoverUrl,
  getArticleCover,
  renderArticleCover,
  ARTICLE_COVER_CSS
};
