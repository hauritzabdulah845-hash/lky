const test = require('node:test');
const assert = require('node:assert/strict');
const { renderCoursePage, renderCourseDetailPage, parseTitleLessonNo, displayLessonNo } = require('../views/course');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg'
};

const lesson2 = {
  id: 'course-xinren-dier-ke',
  title: '新人第二课：从卖产品到经营客户',
  subtitle: 'AI时代，普通人如何抓住大健康与私域增长的新机会',
  duration: '31:23',
  intro: '从卖产品到经营客户的介绍',
  audioUrl: '/media/audio-course-2.mp3',
  coverUrl: '/media/course-cover-2.jpg',
  series: '新人课程',
  slides: Array.from({ length: 69 }, (_, i) => ({ id: `s${i}`, url: `/media/slide-${i}.jpg`, start: i * 27 })),
  published: true,
  sort: 1
};

test('标题课次解析优先于列表顺序，不出现第1课配第二课标题', () => {
  assert.equal(parseTitleLessonNo('新人第二课：从卖产品到经营客户'), 2);
  assert.equal(parseTitleLessonNo('新人第一课：双赛道、双金矿'), 1);
  assert.equal(parseTitleLessonNo('第 3 课：实操'), 3);
  assert.equal(displayLessonNo({ title: '新人第二课：x', lessonNo: 1 }, 1), 2);
  assert.equal(displayLessonNo({ title: '无课次标题', lessonNo: 1 }, 1), 0, '单节无课次不显示误导序号');
  assert.equal(displayLessonNo({ title: '无课次标题', lessonNo: 2 }, 3), 2);
  const html = renderCoursePage(settings, [lesson2]);
  assert.ok(html.includes('第 2 课'));
  assert.ok(!html.includes('第 1 课'));
});

test('只有一节一个系列时隐藏筛选器与共N节，封面收敛蓝白呈现', () => {
  const html = renderCoursePage(settings, [lesson2]);
  assert.ok(!html.includes('<nav class="series-pills"'), '单系列不显示筛选器');
  assert.ok(!html.includes('共 1 节'), '不暴露空目录感');
  assert.ok(html.includes('course-cover-wrap'));
  assert.ok(html.includes('object-position:center 32%'), '封面合理裁切');
  assert.ok(html.includes('aspect-ratio:16/10'), '封面比例收敛不喧宾夺主');
  assert.ok(html.includes('cover-play'), '封面带播放标识');
  assert.ok(html.includes('时长 31:23'));
  assert.ok(html.includes('PPT 课件 69 页'));
  assert.ok(html.includes('同步翻页'));
  assert.ok(html.includes('可收听'));
});

test('多系列时筛选器与节数正常显示', () => {
  const other = { ...lesson2, id: 'c2', title: '新人第一课：双赛道、双金矿', series: '进阶课程', sort: 2 };
  const html = renderCoursePage(settings, [lesson2, other]);
  assert.ok(html.includes('<nav class="series-pills"'));
  assert.ok(html.includes('共 2 节'));
});

test('无封面时浅蓝品牌占位带播放标识', () => {
  const html = renderCoursePage(settings, [{ ...lesson2, coverUrl: '' }]);
  assert.ok(html.includes('course-cover-fallback'));
  assert.ok(html.includes('linear-gradient(135deg,#EAF2FF,#D5E4FA)'));
  assert.ok(html.includes('cover-play'));
});

test('课程页有添加老师微信 CTA 与二维码弹窗，顶栏命名统一', () => {
  const html = renderCoursePage(settings, [lesson2]);
  assert.ok(html.includes('>添加老师微信</button>'), '顶栏与下一步 CTA 统一命名');
  assert.ok(html.includes('id="qrModal"'), '二维码弹窗存在');
  assert.ok(html.includes('openQrModal()'));
  assert.ok(html.includes('享脉学习群'));
  assert.ok(html.includes('不会自动进群'));
  assert.ok(html.includes('LKYSYS001'));
  const detail = renderCourseDetailPage(settings, lesson2, [lesson2]);
  assert.ok(detail.includes('>添加老师微信</button>'));
  assert.ok(detail.includes('id="qrModal"'));
  assert.ok(detail.includes('第 2 课'));
  assert.ok(!detail.includes('第 1 课'));
});

test('无本地进度时不显示继续学习与进度条', () => {
  const html = renderCoursePage(settings, [lesson2]);
  // 继续学习卡默认隐藏，仅本地有进度时由脚本加 show
  assert.ok(html.includes('class="card continue-card" id="continueCard"'));
  assert.ok(!html.includes('continue-card show'));
  assert.ok(!html.includes('progress-track show'));
});
