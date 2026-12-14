const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const {
  renderCoursePage, renderCourseDetailPage, safeAudioUrl,
  slideIndexAtTime, effectiveSlideStarts, parseDurationSec,
  groupCoursesBySeries, pickContinueCourse, averageSlideStarts
} = require('../views/course');
const { renderHomePage } = require('../views/home');
const { renderAdminPage } = require('../views/admin');
const geo = require('../lib/geo');
const store = require('../lib/store');

const settings = {
  companyName: '智讯网络科技有限公司', siteTitle: '智讯网络科技｜链客云私域增长系统',
  domain: 'example.com', protocol: 'https', wechatId: 'LKYSYS001', wechatName: '链客云光哥',
  qrUrl: '/public/uploads/wechat-qr.jpg', founderPhotoUrl: '/public/founder.svg',
  heroScreenshotUrl: '/public/shots/script-rewrite.svg', cloudLiveShotUrl: '/public/shots/live-control.svg',
  productName: '链客云产品体验', productIntro: 'i', productAudience: 'a', productExperienceRules: 'r', productToolRelation: 't'
};

const seedCourse = {
  id: 'course-xinren-diyi-ke',
  title: '新人第一课：双赛道、双金矿',
  subtitle: '普通人真正要抓住的，不只是一个产品，而是一套持续创造价值的方法',
  duration: '37:10',
  intro: '双赛道双金矿介绍',
  audioUrl: '',
  coverUrl: '',
  slides: [],
  coursewareUrl: '',
  coursewareName: '',
  sort: 1,
  published: true,
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z'
};

test('音频地址只接受站内 /media/ 与 https 直链', () => {
  assert.equal(safeAudioUrl('/media/audio-course-x.mp3'), '/media/audio-course-x.mp3');
  assert.equal(safeAudioUrl('https://cdn.example.com/a.mp3'), 'https://cdn.example.com/a.mp3');
  assert.equal(safeAudioUrl('http://cdn.example.com/a.mp3'), '');
  assert.equal(safeAudioUrl('javascript:alert(1)'), '');
  assert.equal(safeAudioUrl('/media/../settings.json'), '');
  assert.equal(safeAudioUrl(''), '');
});

test('课程列表只显示上架课，未上传音频显示即将上线', () => {
  const draft = { ...seedCourse, id: 'course-draft', title: '未上架的课', sort: 2, published: false };
  const html = renderCoursePage(settings, [seedCourse, draft]);
  assert.ok(html.includes('链客云新人课程'));
  assert.ok(html.includes('新人第一课：双赛道、双金矿'));
  assert.ok(html.includes('音频即将上线'));
  assert.ok(html.includes('href="/course/course-xinren-diyi-ke"'));
  assert.ok(!html.includes('未上架的课'), '下架课不出现在前台列表');
  assert.ok(html.includes('href="/course"'), '导航含新人课程入口');
  assert.ok(html.includes('>新人课程<'), '导航文案为新人课程');
  assert.ok(!/保证.*(收入|收益)|疗效保证/.test(html.replace(/不代表销量或收入保证，不作医疗疗效或固定收益承诺/, '')));
});

test('无上架课时列表显示空状态与联系入口', () => {
  const html = renderCoursePage(settings, [{ ...seedCourse, published: false }]);
  assert.ok(html.includes('课程整理中'));
  assert.ok(html.includes('LKYSYS001'));
  assert.ok(!html.includes('<audio'));
});

test('详情页未配置音频显示即将上线与封面，不出现坏播放器', () => {
  const course = { ...seedCourse, coverUrl: '/media/course-cover-x.jpg' };
  const html = renderCourseDetailPage(settings, course, [course]);
  assert.ok(html.includes('新人第一课：双赛道、双金矿'));
  assert.ok(html.includes('链客云光哥'));
  assert.ok(html.includes('37:10'));
  assert.ok(html.includes('音频即将上线'));
  assert.ok(html.includes('src="/media/course-cover-x.jpg"'), '无课件图时展示封面大图');
  assert.ok(!html.includes('<audio'));
});

test('详情页已配置音频与课件：播放器、同步翻页、只显示当前页、课件下载', () => {
  const course = {
    ...seedCourse,
    audioUrl: '/media/audio-course-test.mp3',
    coverUrl: '/media/course-cover-x.jpg',
    coursewareUrl: '/media/courseware-x.pdf',
    coursewareName: '新人第一课.pdf',
    slides: [
      { id: 's1', url: '/media/course-slide-1.jpg', start: 0 },
      { id: 's2', url: '/media/course-slide-2.jpg', start: 205 },
      { id: 's3', url: '/media/course-slide-3.jpg', start: 460 }
    ]
  };
  const next = { ...seedCourse, id: 'course-2', title: '第二课', sort: 2, audioUrl: '/media/audio-course-2.mp3' };
  const html = renderCourseDetailPage(settings, course, [course, next]);
  assert.ok(html.includes('<audio id="courseAudio"'));
  assert.ok(html.includes('src="/media/audio-course-test.mp3"'));
  assert.ok(html.includes('data-rate="1.25"') && html.includes('data-rate="2"'));
  assert.ok(html.includes('zhixun_course_pos_'), '每节记住播放位置');
  assert.ok(html.includes('MediaMetadata'));
  assert.ok(html.includes("lkyTrack('audio_play'"));
  assert.ok(html.includes('id="slideImg"') && html.includes('src="/media/course-slide-1.jpg"'), '当前课件大图');
  assert.ok(html.includes('第 1 / 3 页') && html.includes('0:00 开始'), '页码与起始时间');
  assert.ok(!html.includes('/media/course-slide-2.jpg') && !html.includes('/media/course-slide-3.jpg'),
    '其余页图不内嵌前台，翻页按需请求');
  assert.ok(html.includes('/api/course-slide?courseId='), '按需取当前页接口');
  assert.ok(html.includes('同步跟随'), '同步跟随开关');
  assert.ok(html.includes('回到当前页'));
  assert.ok(html.includes('下载课件文件') && html.includes('新人第一课.pdf'));
  assert.ok(html.includes('/course/course-2'), '下一节入口');
  assert.ok(!html.includes('音频即将上线'));
});

test('同步切页逻辑：给定 currentTime 返回页索引', () => {
  const starts = [0, 205, 460];
  assert.equal(slideIndexAtTime(starts, 0), 0);
  assert.equal(slideIndexAtTime(starts, 204), 0);
  assert.equal(slideIndexAtTime(starts, 205), 1);
  assert.equal(slideIndexAtTime(starts, 9999), 2);
  assert.equal(slideIndexAtTime([], 10), -1);
  // 未设时间点按总时长等分
  assert.deepEqual(
    effectiveSlideStarts([{ start: null }, { start: null }, { start: null }], 30),
    [0, 10, 20]
  );
  // 部分设置：缺失沿用上一页，乱序钳制为升序
  assert.deepEqual(
    effectiveSlideStarts([{ start: 0 }, { start: null }, { start: 100 }, { start: 50 }], 600),
    [0, 0, 100, 100]
  );
  assert.equal(parseDurationSec('37:10'), 2230);
  assert.equal(parseDurationSec('1:02:03'), 3723);
});

test('首页、后台、sitemap、llms 均有新人课程入口', () => {
  const home = renderHomePage(settings, []);
  assert.ok(home.includes('href="/course"'));
  assert.ok(home.includes('新人课程'));
  const admin = renderAdminPage(settings);
  assert.ok(admin.includes('音频课程管理'));
  assert.ok(admin.includes('id="tab-courses"'));
  assert.ok(admin.includes('id="audioFile"') && admin.includes('uploadCourseAudio'));
  assert.ok(admin.includes('id="coverFile"') && admin.includes('uploadCourseCover'));
  assert.ok(admin.includes('id="materials"') && admin.includes('multiple'), '课件图可多选批量上传');
  assert.ok(admin.includes('id="materials"') && admin.includes('uploadCourseware'));
  assert.ok(admin.includes('averageDistribute'), '平均分配时间点');
  assert.ok(admin.includes('applyBatchTimes'), '批量粘贴时间列表');
  assert.ok(admin.includes('/api/admin/courses'));
  assert.ok(geo.generateSitemapXml(settings, []).includes('https://example.com/course'));
  assert.ok(geo.generateLlmsTxt(settings, []).includes('https://example.com/course'));
});

test('音频与课件文件头识别', () => {
  assert.equal(store.detectAudioType(Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00\x00\x00\x00')), 'mp3');
  assert.equal(store.detectAudioType(Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(16)])), 'mp3');
  assert.equal(store.detectAudioType(Buffer.concat([Buffer.from([0xff, 0xf1, 0x50, 0x80]), Buffer.alloc(16)])), 'aac');
  assert.equal(store.detectAudioType(Buffer.from('\x00\x00\x00\x18ftypM4A \x00\x00\x00\x00')), 'm4a');
  assert.equal(store.detectAudioType(Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ')), 'wav');
  assert.equal(store.detectAudioType(Buffer.from('OggS\x00\x02\x00\x00\x00\x00\x00\x00')), 'ogg');
  assert.equal(store.detectAudioType(Buffer.from('not audio at all')), null);
  assert.equal(store.detectCoursewareType(Buffer.from('%PDF-1.7\n')), 'pdf');
  assert.equal(store.detectCoursewareType(Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(16)])), 'pptx');
  assert.equal(store.detectCoursewareType(Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0]), Buffer.alloc(16)])), 'ppt');
  assert.equal(store.detectCoursewareType(Buffer.from('not courseware')), null);
});

function fakeMp3() {
  return Buffer.concat([Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00\x00\x00\x00'), Buffer.alloc(200 * 1024, 7)]);
}
function fakeJpeg() {
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(4096, 3), Buffer.from([0xff, 0xd9])]);
}
function fakePng() {
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(4096, 5)]);
}

async function startServer(dir, port) {
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      LKY_DATA_DIR: dir,
      ADMIN_INITIAL_PASSWORD: 'testpass123',
      COOKIE_SECURE: '0'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const base = `http://127.0.0.1:${port}`;
  let up = false;
  for (let i = 0; i < 50 && !up; i++) {
    try {
      const r = await fetch(base + '/course');
      up = r.status === 200;
      if (up) await r.text();
    } catch { await new Promise(r => setTimeout(r, 200)); }
  }
  assert.ok(up, '服务启动');
  return { child, base };
}

async function login(base) {
  const res = await fetch(base + '/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'testpass123' })
  });
  assert.equal(res.status, 200);
  const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(cookie.startsWith('zx_admin_token='));
  return cookie;
}

test('集成：课程库增删改、上传绑定、同步时间点、上下架排序与删除清理', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-courses-'));
  const port = 18900 + Math.floor(Math.random() * 200);
  const { child, base } = await startServer(dir, port);
  try {
    // 首次启动种子新人第一课，前台列表可见、详情即将上线
    let res = await fetch(base + '/course');
    let html = await res.text();
    assert.ok(html.includes('新人第一课：双赛道、双金矿'));
    assert.ok((res.headers.get('content-security-policy') || '').includes("media-src 'self' https:"));
    res = await fetch(base + '/course/course-xinren-diyi-ke');
    html = await res.text();
    assert.ok(html.includes('音频即将上线'));
    assert.ok(fs.existsSync(path.join(dir, 'courses.json')), '课程库落盘 data/courses.json');

    // 未登录写接口被拒
    res = await fetch(base + '/api/admin/courses', { method: 'POST', body: '{}' });
    assert.equal(res.status, 401);
    res = await fetch(base + '/api/admin/upload-audio', {
      method: 'POST', headers: { 'X-Filename': 'a.mp3' }, body: fakeMp3()
    });
    assert.equal(res.status, 401);

    const cookie = await login(base);
    const jsonHeaders = { Cookie: cookie, 'Content-Type': 'application/json' };

    // 新增一节课
    res = await fetch(base + '/api/admin/courses', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ title: '第二课：私域信任', subtitle: '副标题', duration: '0:15', intro: '介绍', published: true })
    });
    assert.equal(res.status, 200);
    const created = (await res.json()).course;
    assert.ok(created.id && created.sort === 2);

    // 标题为空与非法音频地址被拒
    res = await fetch(base + '/api/admin/courses', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ title: '' })
    });
    assert.equal(res.status, 400);
    res = await fetch(base + '/api/admin/courses', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ id: created.id, title: '第二课', audioUrl: 'http://evil.example.com/a.mp3' })
    });
    assert.equal(res.status, 400);

    // 上传音频绑定到指定课程 + Range
    const mp3 = fakeMp3();
    res = await fetch(base + '/api/admin/upload-audio?courseId=' + created.id, {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('第二课.mp3') },
      body: mp3
    });
    assert.equal(res.status, 200);
    const uploaded = await res.json();
    assert.ok(uploaded.url.startsWith('/media/audio-course-'));
    assert.equal(uploaded.courseId, created.id);
    const audioFile = path.join(dir, 'uploads', path.basename(uploaded.url));
    assert.ok(fs.existsSync(audioFile));

    res = await fetch(base + uploaded.url, { headers: { Range: 'bytes=100-199' } });
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-range'), `bytes 100-199/${mp3.length}`);
    assert.equal(Buffer.from(await res.arrayBuffer()).length, 100);
    res = await fetch(base + '/media/..%2fcourses.json');
    assert.equal(res.status, 404);

    // 非法格式拒绝：音频内容不一致、图片伪装、课件伪装
    res = await fetch(base + '/api/admin/upload-audio?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'fake.mp3' },
      body: Buffer.from('this is not audio, just text padding........')
    });
    assert.equal(res.status, 400);
    res = await fetch(base + '/api/admin/upload-course-image?kind=cover&courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'fake.jpg' },
      body: Buffer.from('not an image at all........')
    });
    assert.equal(res.status, 400);
    res = await fetch(base + '/api/admin/upload-courseware?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'fake.pdf' },
      body: Buffer.from('not a pdf at all........')
    });
    assert.equal(res.status, 400);

    // 上传封面 + 3 张课件图 + 课件文件
    res = await fetch(base + '/api/admin/upload-course-image?kind=cover&courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'cover.jpg' }, body: fakeJpeg()
    });
    assert.equal(res.status, 200);
    const cover = await res.json();
    const slideUrls = [];
    for (let i = 0; i < 3; i++) {
      res = await fetch(base + '/api/admin/upload-course-image?kind=slide&courseId=' + created.id, {
        method: 'POST', headers: { Cookie: cookie, 'X-Filename': `slide-${i + 1}.png` }, body: fakePng()
      });
      assert.equal(res.status, 200);
      slideUrls.push((await res.json()).url);
    }
    res = await fetch(base + '/api/admin/upload-courseware?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('第二课课件.pdf') },
      body: Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(4096, 9)])
    });
    assert.equal(res.status, 200);
    const courseware = await res.json();
    assert.equal(courseware.name, '第二课课件.pdf');

    // 设时间点 0 / 0:05 / 0:10（mm:ss 输入），乱序保存后按升序排列
    res = await fetch(base + '/api/admin/courses', { headers: { Cookie: cookie } });
    let courses = await res.json();
    let course2 = courses.find(c => c.id === created.id);
    assert.equal(course2.slides.length, 3);
    assert.equal(course2.coverUrl, cover.url);
    const slideIds = course2.slides.map(s => s.id);
    res = await fetch(base + '/api/admin/courses/slide-times', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({
        courseId: created.id,
        times: [
          { slideId: slideIds[0], start: '0:10' },
          { slideId: slideIds[1], start: '0:00' },
          { slideId: slideIds[2], start: 5 }
        ]
      })
    });
    assert.equal(res.status, 200);
    course2 = (await res.json()).course;
    assert.deepEqual(course2.slides.map(s => s.start), [0, 5, 10], '保存后按时间升序');
    // 非法时间被拒
    res = await fetch(base + '/api/admin/courses/slide-times', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ courseId: created.id, times: [{ slideId: slideIds[0], start: 'abc' }] })
    });
    assert.equal(res.status, 400);
    res = await fetch(base + '/api/admin/courses/slide-times', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ courseId: created.id, times: [{ slideId: slideIds[0], start: -5 }] })
    });
    assert.equal(res.status, 400);

    // 前台详情含封面/课件图/播放器/下载，列表含第二课
    res = await fetch(base + '/course/' + created.id);
    html = await res.text();
    assert.ok(html.includes(`src="${uploaded.url}"`), '详情播放器音频');
    // 前台只显示当前页：不渲染全部页图列表，源码只含第一页图，其余按需请求
    assert.ok(!html.includes('slide-grid') && !html.includes('PPT 课件（3 页）'), '无全部页图列表');
    assert.ok(html.includes(slideUrls[1]), '当前页（按时间排序第一页）课件图展示');
    for (const u of [slideUrls[0], slideUrls[2]]) assert.ok(!html.includes(u), '其余页图不内嵌前台 ' + u);
    assert.ok(html.includes('第 1 / 3 页') && html.includes('页面随音频自动翻页'));
    assert.ok(html.includes('下载课件文件'));
    // 按需接口：翻到哪页取哪页
    res = await fetch(base + '/api/course-slide?courseId=' + created.id + '&index=1');
    assert.equal(res.status, 200);
    const slideData = await res.json();
    assert.equal(slideData.total, 3);
    assert.equal(slideData.slide.url, slideUrls[2]);
    res = await fetch(base + '/api/course-slide?courseId=' + created.id + '&index=9');
    assert.equal(res.status, 404);
    res = await fetch(base + '/course');
    html = await res.text();
    assert.ok(html.includes('第二课：私域信任') && html.includes(cover.url));

    // 换音频清理旧文件
    res = await fetch(base + '/api/admin/upload-audio?courseId=' + created.id, {
      method: 'POST', headers: { Cookie: cookie, 'X-Filename': 'new.mp3' }, body: fakeMp3()
    });
    assert.equal(res.status, 200);
    const newAudio = await res.json();
    assert.ok(!fs.existsSync(audioFile), '旧音频文件已清理');
    assert.ok(fs.existsSync(path.join(dir, 'uploads', path.basename(newAudio.url))));

    const reorder = (original, ids) => fetch(base + '/api/admin/courses/reorder', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ original, ids })
    });
    const beforeOrder = (await (await fetch(base + '/api/admin/courses', { headers: jsonHeaders })).json()).map(c => c.id);
    const reversed = beforeOrder.slice().reverse();
    assert.equal((await reorder(beforeOrder, beforeOrder.map(() => created.id))).status, 400);
    const reordered = await (await reorder(beforeOrder, reversed)).json();
    assert.deepEqual(reordered.courses.map(c => c.id), reversed);
    assert.equal((await reorder(beforeOrder, reversed)).status, 409);
    assert.equal((await reorder(reversed, beforeOrder)).status, 200);

    // 排序上移 + 下架后前台消失、详情 404
    res = await fetch(base + '/api/admin/courses/move', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: created.id, direction: 'up' })
    });
    assert.equal(res.status, 200);
    courses = (await res.json()).courses;
    assert.equal(courses[0].id, created.id);
    res = await fetch(base + '/api/admin/courses/publish', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: created.id, published: false })
    });
    assert.equal(res.status, 200);
    res = await fetch(base + '/course');
    html = await res.text();
    assert.ok(!html.includes('第二课：私域信任'), '下架后列表消失');
    res = await fetch(base + '/course/' + created.id);
    assert.equal(res.status, 404);
    res = await fetch(base + '/api/admin/courses/publish', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ id: created.id, published: true })
    });
    assert.equal(res.status, 200);

    // 删除一页课件图连带删文件
    res = await fetch(base + '/api/admin/courses', { headers: { Cookie: cookie } });
    course2 = (await res.json()).find(c => c.id === created.id);
    const delSlide = course2.slides[0];
    const delSlideFile = path.join(dir, 'uploads', path.basename(delSlide.url));
    assert.ok(fs.existsSync(delSlideFile));
    res = await fetch(base + `/api/admin/courses/slide?courseId=${created.id}&slideId=${delSlide.id}`, {
      method: 'DELETE', headers: { Cookie: cookie }
    });
    assert.equal(res.status, 200);
    assert.ok(!fs.existsSync(delSlideFile), '课件图文件已清理');

    // 删除课程连带清理音频/封面/课件图/课件文件
    const remainFiles = [newAudio.url, cover.url, courseware.url, ...slideUrls]
      .map(u => path.join(dir, 'uploads', path.basename(u)));
    res = await fetch(base + '/api/admin/courses?id=' + created.id, {
      method: 'DELETE', headers: { Cookie: cookie }
    });
    assert.equal(res.status, 200);
    for (const f of remainFiles) assert.ok(!fs.existsSync(f), '删除课程清理文件 ' + f);
    res = await fetch(base + '/api/admin/courses', { headers: { Cookie: cookie } });
    courses = await res.json();
    assert.equal(courses.length, 1);
    assert.equal(courses[0].id, 'course-xinren-diyi-ke');
    const draft = (await (await fetch(base+'/api/admin/courses', {
      method:'POST',headers:jsonHeaders,body:JSON.stringify({title:'HTML 试听',duration:'0:15',published:false})
    })).json()).course;
    const deck = starts => fetch(base+'/api/admin/courses/html-deck', {
      method:'POST',headers:jsonHeaders,body:JSON.stringify({courseId:draft.id,
        pages:starts.map((start,i)=>({markup:`<section>画面${i}</section>`,title:'标题'+i,bullets:['要点'],start}))})
    });
    assert.equal((await deck([0,5,4])).status,400);
    for (const starts of [[null,null,null],[0,4,9]]) {
      assert.equal((await deck(starts)).status,200);
      const list = await (await fetch(base+'/api/admin/courses',{headers:jsonHeaders})).json();
      assert.equal(list.find(c=>c.id===draft.id).slides[1].markup,"<section>画面1</section>");
      assert.deepEqual(list.find(c=>c.id===draft.id).slides.map(sl=>sl.start),starts[0]===null?[0,5,10]:starts);
    }
  } finally {
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('集成：旧单节配置迁移为种子课且不丢音频', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-migrate-'));
  fs.mkdirSync(path.join(dir, 'uploads'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'uploads', 'audio-course-legacy.mp3'), fakeMp3());
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({
    audioCourseTitle: '新人第一课：双赛道、双金矿',
    audioCourseSubtitle: '旧副标题',
    audioCourseDuration: '37:10',
    audioCourseIntro: '旧介绍',
    audioCourseUrl: '/media/audio-course-legacy.mp3'
  }));
  const port = 19100 + Math.floor(Math.random() * 200);
  const { child, base } = await startServer(dir, port);
  try {
    const res = await fetch(base + '/course/course-xinren-diyi-ke');
    const html = await res.text();
    assert.ok(html.includes('src="/media/audio-course-legacy.mp3"'), '旧音频迁移到种子课');
    assert.ok(html.includes('旧副标题'));
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'courses.json'), 'utf-8'));
    assert.equal(saved.length, 1);
    assert.equal(saved[0].audioUrl, '/media/audio-course-legacy.mp3');
  } finally {
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('平均分配同步：69 页 / 1883 秒真实量级，最后一页保持到结束', () => {
  const starts = averageSlideStarts(69, 1883);
  assert.equal(starts.length, 69);
  assert.equal(starts[0], 0);
  assert.equal(starts[1], Math.round(1883 / 69));
  assert.equal(starts[68], Math.round(68 * 1883 / 69));
  assert.equal(slideIndexAtTime(starts, 1883), 68, '音频结束仍停在最后一页');
  assert.equal(slideIndexAtTime(starts, 99999), 68);
  // 时长未知：全部 0，前台拿到真实时长后运行时平均分配
  assert.deepEqual(averageSlideStarts(3, 0), [0, 0, 0]);
  assert.deepEqual(effectiveSlideStarts([{ start: 0 }, { start: 0 }, { start: 0 }], 90), [0, 30, 60],
    'at 全为 0 时按时长平均');
});

test('系列分组、课程序号与继续学习逻辑', () => {
  const groups = groupCoursesBySeries([
    { id: 'a', series: '新人课程', title: '第一课', published: true },
    { id: 'b', title: '第二课', published: true },
    { id: 'c', series: '进阶课程', title: '进阶一', published: true },
    { id: 'd', series: '新人课程', title: '下架课', published: false }
  ]);
  assert.deepEqual(groups.map(g => [g.name, g.courses.map(c => c.lessonNo)]),
    [['新人课程', [1, 2]], ['进阶课程', [1]]]);
  const courses = [{ id: 'a', durationSec: 1000 }, { id: 'b', durationSec: 1000 }, { id: 'c', durationSec: 1000 }];
  assert.equal(pickContinueCourse(courses, {
    a: { pos: 500, done: true, ts: 30 },
    b: { pos: 200, done: false, ts: 20 },
    c: { pos: 100, done: false, ts: 10 }
  }), 'b', '取最近未听完');
  assert.equal(pickContinueCourse(courses, { a: { pos: 3, ts: 1 } }), '');
  assert.equal(pickContinueCourse(courses, {}), '');
});

test('详情页版式对齐原小程序三段式，页图缺失降级文字卡片', () => {
  const course = {
    ...seedCourse, series: '新人课程', views: 5, duration: '31:23',
    audioUrl: 'https://card.example.com/a.mp3', coverUrl: 'https://card.example.com/c.jpg',
    slides: [
      { id: 's1', url: 'https://card.example.com/1.jpg', start: 0, title: '第一页', bullets: ['要点一'] },
      { id: 's2', url: '', start: 27, title: '第二页标题', bullets: ['要点二'] }
    ]
  };
  const html = renderCourseDetailPage(settings, course, [course]);
  assert.ok(html.includes('链客云光哥 · 创始人 · 5 次浏览'));
  assert.ok(html.includes('第 1 / 2 页'));
  assert.ok(html.includes('页面随音频自动翻页，拖动进度条可回看；最后一页保持到音频结束'));
  assert.ok(html.includes('链客云光哥 · 可后台收听'));
  assert.ok(html.indexOf('detail-hero') < html.indexOf('ppt-card'), '标题介绍在 PPT 卡上方');
  assert.ok(html.indexOf('ppt-card') < html.indexOf('cover-player-card'), 'PPT 卡在封面播放卡上方');
  assert.ok(html.includes('slide-text-card'), '无页图降级文字卡片容器');
  assert.ok(!html.includes('第二页标题'), '第二页内容不内嵌前台，翻到该页才请求');
  assert.ok(html.includes('manualStarts'), '前端知道是否手动时间（决定运行时平均分配）');
});

test('批量导入映射：MediaContent 导出、平均生成 at、去重与非法拒绝', () => {
  const payload = [
    {
      title: '新人第一课：双赛道、双金矿', description: '介绍一',
      assetUrl: 'https://card.example.com/lesson1.mp3', coverUrl: 'https://card.example.com/c1.jpg',
      estimatedSeconds: 2231, tabCategory: '新人课程', sortOrder: 1,
      slideDeck: [
        { at: 0, title: '封面', bullets: [], imageUrl: 'https://card.example.com/1-1.jpg' },
        { at: 120, title: '双赛道', bullets: ['AI', '大健康'], imageUrl: 'https://card.example.com/1-2.jpg' }
      ]
    },
    {
      title: '新人第二课：从卖产品到经营客户', description: '介绍二',
      assetUrl: 'https://card.example.com/lesson2.mp3', coverUrl: 'https://card.example.com/c2.jpg',
      estimatedSeconds: 1883, tabCategory: '新人课程', sortOrder: 2,
      slideDeck: Array.from({ length: 69 }, (_, i) => ({
        at: 0, title: `第${i + 1}页`, bullets: [], imageUrl: `https://card.example.com/2-${i + 1}.jpg`
      }))
    },
    { title: '坏课', assetUrl: 'http://evil.example.com/a.mp3', slideDeck: [] },
    { title: '', assetUrl: 'https://card.example.com/x.mp3' }
  ];
  const seed = { ...seedCourse, series: '新人课程' };
  const plan = store.planCourseImport(payload, [seed]);
  assert.equal(plan.report.total, 4);
  assert.equal(plan.report.updated, 1, '同标题种子课无音频，导入填入不重复建');
  assert.equal(plan.report.created, 1);
  assert.equal(plan.report.skipped, 2, 'http 音频与无标题被跳过');

  const applied = store.applyCourseImport(payload, [seed]);
  assert.equal(applied.courses.length, 2);
  const lesson1 = applied.courses.find(c => c.id === seed.id);
  assert.equal(lesson1.audioUrl, 'https://card.example.com/lesson1.mp3');
  assert.equal(lesson1.duration, '37:11');
  assert.deepEqual(lesson1.slides.map(sl => sl.start), [0, 120], '自带 at 保留原值');
  assert.equal(lesson1.slidesManualTimes, true);
  const lesson2 = applied.courses.find(c => c.title.startsWith('新人第二课'));
  assert.equal(lesson2.series, '新人课程');
  assert.equal(lesson2.duration, '31:23');
  assert.equal(lesson2.slides.length, 69);
  assert.equal(lesson2.slides[0].start, 0);
  assert.equal(lesson2.slides[1].start, Math.round(1883 / 69), 'at 全 0 按时长平均生成');
  assert.equal(lesson2.slides[68].start, Math.round(68 * 1883 / 69));
  assert.equal(lesson2.slidesManualTimes, false, '平均生成不算手动，换音频可重算');

  // 重复导入只更新不重复建
  const again = store.applyCourseImport(payload.slice(0, 2), applied.courses);
  assert.equal(again.courses.length, 2);
  assert.equal(again.report.created, 0);
  assert.equal(again.report.updated, 2);

  // 非法格式与超限
  assert.ok(store.planCourseImport({ nope: true }, []).error);
  assert.ok(store.planCourseImport([], []).error);
  const tooManySlides = store.planCourseImport([{
    title: 'x', assetUrl: 'https://e.com/a.mp3',
    slideDeck: Array.from({ length: 101 }, () => ({ at: 0, imageUrl: 'https://e.com/1.jpg' }))
  }], []);
  assert.equal(tooManySlides.report.skipped, 1);
  const badAt = store.planCourseImport([{
    title: 'x', assetUrl: 'https://e.com/a.mp3',
    slideDeck: [{ at: -5, imageUrl: 'https://e.com/1.jpg' }]
  }], []);
  assert.equal(badAt.report.skipped, 1);
});

test('集成：批量导入预览/确认/重复导入与前台同步展示', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-import-'));
  const port = 19300 + Math.floor(Math.random() * 200);
  const { child, base } = await startServer(dir, port);
  try {
    const payload = [
      {
        title: '新人第一课：双赛道、双金矿', description: '双赛道双金矿介绍',
        assetUrl: 'https://card.example.com/lesson1.mp3', coverUrl: 'https://card.example.com/c1.jpg',
        estimatedSeconds: 2231, tabCategory: '新人课程', sortOrder: 1,
        slideDeck: [
          { at: 0, title: '封面', bullets: [], imageUrl: 'https://card.example.com/1-1.jpg' },
          { at: 300, title: '双赛道', bullets: ['人工智能', '大健康'], imageUrl: 'https://card.example.com/1-2.jpg' }
        ]
      },
      {
        title: '新人第二课：从卖产品到经营客户', description: '经营客户介绍',
        assetUrl: 'https://card.example.com/lesson2.mp3', coverUrl: 'https://card.example.com/c2.jpg',
        estimatedSeconds: 1883, tabCategory: '新人课程', sortOrder: 2,
        slideDeck: [
          { title: '开场', bullets: ['从卖产品到经营客户'], imageUrl: 'https://card.example.com/2-1.jpg' },
          { title: '机会', bullets: [], imageUrl: 'https://card.example.com/2-2.jpg' },
          { title: '行动', bullets: [], imageUrl: '' }
        ]
      }
    ];

    // 未登录导入被拒
    let res = await fetch(base + '/api/admin/courses/import', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: JSON.stringify(payload) })
    });
    assert.equal(res.status, 401);

    const cookie = await login(base);
    const jsonHeaders = { Cookie: cookie, 'Content-Type': 'application/json' };

    // 非法 JSON 被拒
    res = await fetch(base + '/api/admin/courses/import', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ text: '{not json' })
    });
    assert.equal(res.status, 400);

    // 预览不写入
    res = await fetch(base + '/api/admin/courses/import', {
      method: 'POST', headers: jsonHeaders,
      body: JSON.stringify({ text: JSON.stringify(payload), dryRun: true })
    });
    assert.equal(res.status, 200);
    let data = await res.json();
    assert.equal(data.report.updated, 1);
    assert.equal(data.report.created, 1);
    res = await fetch(base + '/course');
    let html = await res.text();
    assert.ok(!html.includes('新人第二课'), '预览阶段前台还没有第二课');

    // 确认导入
    res = await fetch(base + '/api/admin/courses/import', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ text: JSON.stringify(payload) })
    });
    assert.equal(res.status, 200);
    data = await res.json();
    assert.equal(data.report.created, 1);
    assert.equal(data.courses.length, 2, '种子课被更新 + 新增第二课');

    // 前台列表按系列分组，详情同步版式
    res = await fetch(base + '/course');
    html = await res.text();
    assert.ok(html.includes('新人课程 · 2 节'), '系列标题带数量');
    assert.ok(html.includes('新人第二课：从卖产品到经营客户'));
    assert.ok(html.includes('播客音频') && html.includes('点击收听'), '元信息拆行展示');
    assert.ok(html.includes('继续学习'));
    const lesson2 = data.courses.find(c => c.title.startsWith('新人第二课'));
    assert.deepEqual(lesson2.slides.map(sl => sl.start),
      [0, Math.round(1883 / 3), Math.round(2 * 1883 / 3)], '无 at 按时长平均');
    res = await fetch(base + '/course/' + lesson2.id);
    html = await res.text();
    assert.ok(html.includes('第 1 / 3 页'));
    assert.ok(html.includes('页面随音频自动翻页，拖动进度条可回看；最后一页保持到音频结束'));
    assert.ok(html.includes('链客云光哥 · 可后台收听'));
    assert.ok(html.includes('https://card.example.com/lesson2.mp3'));
    assert.ok(html.includes('次浏览'));

    // 重复导入不产生重复课
    res = await fetch(base + '/api/admin/courses/import', {
      method: 'POST', headers: jsonHeaders, body: JSON.stringify({ text: JSON.stringify(payload) })
    });
    data = await res.json();
    assert.equal(data.report.created, 0);
    assert.equal(data.report.updated, 2);
    assert.equal(data.courses.length, 2);
  } finally {
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
