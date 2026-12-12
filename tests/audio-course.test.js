const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const { renderCoursePage, safeAudioUrl } = require('../views/course');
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

test('音频地址只接受站内 /media/ 与 https 直链', () => {
  assert.equal(safeAudioUrl('/media/audio-course-x.mp3'), '/media/audio-course-x.mp3');
  assert.equal(safeAudioUrl('https://cdn.example.com/a.mp3'), 'https://cdn.example.com/a.mp3');
  assert.equal(safeAudioUrl('http://cdn.example.com/a.mp3'), '');
  assert.equal(safeAudioUrl('javascript:alert(1)'), '');
  assert.equal(safeAudioUrl('/media/../settings.json'), '');
  assert.equal(safeAudioUrl(''), '');
});

test('未配置音频时 /course 显示即将上线与联系入口，不出现坏播放器', () => {
  const html = renderCoursePage(settings);
  assert.ok(html.includes('新人第一课：双赛道、双金矿'));
  assert.ok(html.includes('链客云光哥'));
  assert.ok(html.includes('大健康AI+私域'));
  assert.ok(html.includes('37:10'));
  assert.ok(html.includes('音频即将上线'));
  assert.ok(html.includes('LKYSYS001'));
  assert.ok(!html.includes('<audio'));
  assert.ok(html.includes('href="/course"'), '导航含新人第一课入口');
  assert.ok(!/保证.*(收入|收益)|疗效保证/.test(html.replace(/不代表销量或收入保证，不作医疗疗效或固定收益承诺/, '')));
});

test('已配置音频时 /course 显示播放器、倍速、续播与 MediaSession', () => {
  const html = renderCoursePage({ ...settings, audioCourseUrl: '/media/audio-course-test.mp3' });
  assert.ok(html.includes('<audio id="courseAudio"'));
  assert.ok(html.includes('src="/media/audio-course-test.mp3"'));
  assert.ok(html.includes('data-rate="1.25"') && html.includes('data-rate="2"'));
  assert.ok(html.includes('zhixun_course_pos_v1'));
  assert.ok(html.includes('MediaMetadata'));
  assert.ok(html.includes("lkyTrack('audio_play'"));
  assert.ok(!html.includes('音频即将上线'));
});

test('首页、后台、sitemap、llms 均有音频课入口', () => {
  const home = renderHomePage(settings, []);
  assert.ok(home.includes('href="/course"'));
  assert.ok(home.includes('新人第一课'));
  const admin = renderAdminPage(settings);
  assert.ok(admin.includes('id="audioFile"'));
  assert.ok(admin.includes('uploadAudio'));
  assert.ok(admin.includes('/api/admin/upload-audio'));
  assert.ok(geo.generateSitemapXml(settings, []).includes('https://example.com/course'));
  assert.ok(geo.generateLlmsTxt(settings, []).includes('https://example.com/course'));
});

test('音频文件头识别', () => {
  assert.equal(store.detectAudioType(Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00\x00\x00\x00')), 'mp3');
  assert.equal(store.detectAudioType(Buffer.concat([Buffer.from([0xff, 0xfb, 0x90, 0x00]), Buffer.alloc(16)])), 'mp3');
  assert.equal(store.detectAudioType(Buffer.concat([Buffer.from([0xff, 0xf1, 0x50, 0x80]), Buffer.alloc(16)])), 'aac');
  assert.equal(store.detectAudioType(Buffer.from('\x00\x00\x00\x18ftypM4A \x00\x00\x00\x00')), 'm4a');
  assert.equal(store.detectAudioType(Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ')), 'wav');
  assert.equal(store.detectAudioType(Buffer.from('OggS\x00\x02\x00\x00\x00\x00\x00\x00')), 'ogg');
  assert.equal(store.detectAudioType(Buffer.from('not audio at all')), null);
});

test('集成：上传需登录、非法格式拒绝、上传后 /course 上线且 /media 支持 Range', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lky-audio-'));
  const port = 18700 + Math.floor(Math.random() * 200);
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
  try {
    let up = false;
    for (let i = 0; i < 50 && !up; i++) {
      try {
        const r = await fetch(base + '/course');
        up = r.status === 200;
        if (up) {
          const html = await r.text();
          assert.ok(html.includes('音频即将上线'));
          assert.ok((r.headers.get('content-security-policy') || '').includes("media-src 'self' https:"));
        }
      } catch { await new Promise(r => setTimeout(r, 200)); }
    }
    assert.ok(up, '服务启动');

    const fakeMp3 = Buffer.concat([Buffer.from('ID3\x04\x00\x00\x00\x00\x00\x00\x00\x00\x00'), Buffer.alloc(200 * 1024, 7)]);

    // 未登录上传被拒
    let res = await fetch(base + '/api/admin/upload-audio', {
      method: 'POST',
      headers: { 'X-Filename': encodeURIComponent('lesson.mp3') },
      body: fakeMp3
    });
    assert.equal(res.status, 401);

    // 登录
    res = await fetch(base + '/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'testpass123' })
    });
    assert.equal(res.status, 200);
    const cookie = (res.headers.get('set-cookie') || '').split(';')[0];
    assert.ok(cookie.startsWith('zx_admin_token='));

    // 非法扩展名被拒
    res = await fetch(base + '/api/admin/upload-audio', {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('evil.exe') },
      body: fakeMp3
    });
    assert.equal(res.status, 400);

    // 内容与扩展名不一致被拒
    res = await fetch(base + '/api/admin/upload-audio', {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('fake.mp3') },
      body: Buffer.from('this is not audio, just text padding........')
    });
    assert.equal(res.status, 400);

    // 正常上传
    res = await fetch(base + '/api/admin/upload-audio', {
      method: 'POST',
      headers: { Cookie: cookie, 'X-Filename': encodeURIComponent('新人第一课.mp3') },
      body: fakeMp3
    });
    assert.equal(res.status, 200);
    const uploaded = await res.json();
    assert.ok(uploaded.ok && uploaded.url.startsWith('/media/audio-course-'));
    assert.equal(uploaded.size, fakeMp3.length);
    assert.ok(fs.existsSync(path.join(dir, 'uploads', path.basename(uploaded.url))));

    // /course 自动上线播放器
    res = await fetch(base + '/course');
    const courseHtml = await res.text();
    assert.ok(courseHtml.includes(`src="${uploaded.url}"`));
    assert.ok(!courseHtml.includes('音频即将上线'));

    // Range 请求 206
    res = await fetch(base + uploaded.url, { headers: { Range: 'bytes=100-199' } });
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-range'), `bytes 100-199/${fakeMp3.length}`);
    assert.equal(res.headers.get('content-type'), 'audio/mpeg');
    const slice = Buffer.from(await res.arrayBuffer());
    assert.equal(slice.length, 100);
    assert.ok(slice.equals(fakeMp3.subarray(100, 200)));

    // 后缀 Range 与越界 416
    res = await fetch(base + uploaded.url, { headers: { Range: 'bytes=-50' } });
    assert.equal(res.status, 206);
    assert.equal(Buffer.from(await res.arrayBuffer()).length, 50);
    res = await fetch(base + uploaded.url, { headers: { Range: `bytes=${fakeMp3.length + 10}-` } });
    assert.equal(res.status, 416);

    // 目录穿越被拒
    res = await fetch(base + '/media/..%2fsettings.json');
    assert.equal(res.status, 404);
  } finally {
    child.kill('SIGTERM');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
