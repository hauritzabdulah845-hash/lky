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
    kind: 'image', src: '/public/shots/script-rewrite.svg', alt: '智讯云播话术改写界面'
  },
  'founder-story-ai-private-domain': {
    kind: 'image', src: '/public/founder.svg', alt: '链客云光哥客厅形象照'
  },
  '39-boxes-lesson-private-domain': {
    kind: 'text', eyebrow: '经历复盘', title: '先验证需求\n再决定备多少货'
  },
  'private-domain-1-0-2-0': {
    kind: 'text', eyebrow: '链客云方法论', title: '1.0 不出门\n2.0 不开口'
  },
  'four-dimensions-good-business': {
    kind: 'text', eyebrow: '选品框架', title: '判断一门生意\n先看四个维度'
  },
  'trust-first-sampling-logic': {
    kind: 'text', eyebrow: '信任型获客', title: '先体验\n再谈合作'
  },
  'value-marketing-talent-system': {
    kind: 'image', src: '/public/founder.svg', alt: '链客云光哥客厅形象照'
  },
  'liankeyun-private-domain-growth-system': {
    kind: 'text', eyebrow: '私域增长', title: '学习 · 体验\n工具 · 服务'
  },
  'product-usage-faq': {
    kind: 'text', eyebrow: '产品使用', title: '四籽油与极睡\n使用问答'
  }
};

const CATEGORY_TEXT_COVERS = {
  '创始人与方法论': { eyebrow: '创始人与方法论', title: '把教训\n做成方法' },
  '私域增长': { eyebrow: '私域增长', title: '先学习\n再体验' },
  '工具实操': { eyebrow: '工具实操', title: '工具辅助\n人工服务' },
  '产品使用': { eyebrow: '产品使用', title: '按标签说明\n稳妥使用' }
};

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
  return { kind: 'text', ...(CATEGORY_TEXT_COVERS[category] || { eyebrow: category, title: '链客云\n实操分享' }) };
}

function renderArticleCover(article, settings = {}, className = 'article-cover') {
  const cover = getArticleCover(article, settings);
  if (cover.kind === 'image') {
    return `<div class="${className} article-cover-image"><img src="${escapeHtml(cover.src)}" alt="${escapeHtml(cover.alt)}" width="640" height="360" loading="lazy" /></div>`;
  }
  const title = escapeHtml(cover.title).replace(/\n/g, '<br />');
  return `<div class="${className} article-cover-text" aria-hidden="true"><span>${escapeHtml(cover.eyebrow)}</span><strong>${title}</strong></div>`;
}

const ARTICLE_COVER_CSS = `
  .article-cover{aspect-ratio:16/9;border-radius:12px;overflow:hidden;margin-bottom:14px;background:linear-gradient(135deg,rgba(14,165,233,.22),rgba(99,102,241,.18));border:1px solid var(--border)}
  .article-cover-image img{width:100%;height:100%;object-fit:cover;object-position:top center}
  .article-cover-text{display:flex;flex-direction:column;justify-content:center;gap:8px;padding:22px;background:radial-gradient(420px 220px at 82% 0%,rgba(56,189,248,.28),transparent 60%),linear-gradient(135deg,#0b1628,#11192c)}
  .article-cover-text span{color:var(--cyan);font-size:13px;font-weight:700;letter-spacing:1px}
  .article-cover-text strong{color:#fff;font-size:clamp(22px,3vw,30px);line-height:1.35}
`;

module.exports = {
  ARTICLE_CATEGORIES,
  SEED_CATEGORY_MIGRATION,
  LEGACY_CATEGORY_MAP,
  canonicalCategory,
  isSafeCoverUrl,
  getArticleCover,
  renderArticleCover,
  ARTICLE_COVER_CSS
};
