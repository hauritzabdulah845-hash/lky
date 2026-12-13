const test = require('node:test');
const assert = require('node:assert/strict');
const { renderCourseDetailPage } = require('../views/course');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg'
};

const course = {
  id: 'course-detail-fix',
  title: '新人第二课：从卖产品到经营客户',
  subtitle: '副标题',
  duration: '31:23',
  intro: '双赛道双金矿介绍文字，必须清晰可读。',
  audioUrl: '/media/audio-1.mp3',
  coverUrl: '/media/cover-1.jpg',
  coursewareUrl: '/media/courseware-1.pptx',
  coursewareName: '第二课.pptx',
  series: '新人课程',
  published: true,
  views: 12,
  slides: [1, 2, 3].map(i => ({
    id: 'slide-' + i,
    url: '/media/slide-' + i + '.jpg',
    start: (i - 1) * 600,
    title: '第' + i + '页标题',
    bullets: ['要点' + i]
  }))
};

test('详情介绍区背景更淡且文字深色可读', () => {
  const html = renderCourseDetailPage(settings, course, [course]);
  assert.ok(html.includes('.detail-hero-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.10}'),
    '背景图低不透明度');
  assert.ok(html.includes('.detail-hero::after') && html.includes('rgba(248,250,252,.88)'), '浅色遮罩层');
  assert.ok(html.includes('.detail-intro{color:#334155'), '介绍深色文字');
  assert.ok(html.includes('color:#14233B'), '标题深海蓝');
  assert.ok(html.includes('双赛道双金矿介绍文字，必须清晰可读。'));
  // 无封面时纯浅色底、无背景图
  const noCover = renderCourseDetailPage(settings, { ...course, coverUrl: '' }, [course]);
  assert.ok(!noCover.includes('class="detail-hero-bg"'), '无封面不渲染背景图');
});

test('PPT 前台只显示当前页，不内嵌全部页图', () => {
  const html = renderCourseDetailPage(settings, course, [course]);
  assert.ok(html.includes('第 1 / 3 页'), '页码标签');
  assert.ok(html.includes('页面随音频自动翻页，拖动进度条可回看；最后一页保持到音频结束'), '原提示文案');
  assert.ok(html.includes('/media/slide-1.jpg'), '当前页大图');
  assert.ok(!html.includes('/media/slide-2.jpg') && !html.includes('/media/slide-3.jpg'),
    '其余页图 URL 不进前台源码');
  assert.ok(!html.includes('slide-grid') && !html.includes('slide-item'), '无全部页面列表/缩略图网格');
  assert.ok(html.includes('/api/course-slide?courseId='), '翻页按需请求后端当前页');
  assert.ok(html.includes('id="slidePrev"') && html.includes('id="slideNext"'), '上一页/下一页保留');
  assert.ok(html.includes('同步跟随：开'), '同步跟随开关保留');
  assert.ok(html.includes('下载课件文件'), '课件原文件下载保留');
});

test('详情页不再展示「这一课讲什么」板块（种子第一课也不例外）', () => {
  const seed = { ...course, id: 'course-xinren-diyi-ke' };
  const html = renderCourseDetailPage(settings, seed, [seed]);
  assert.ok(!html.includes('这一课讲什么'));
  assert.ok(!html.includes('outline-grid') && !html.includes('要点 1'));
  // 详情只保留介绍区 → PPT 同步卡 → 封面播放器（及下一节入口）
  assert.ok(html.indexOf('detail-hero') < html.indexOf('ppt-card'));
  assert.ok(html.indexOf('ppt-card') < html.indexOf('cover-player-card'));
});
