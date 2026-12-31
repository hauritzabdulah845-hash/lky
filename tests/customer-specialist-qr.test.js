const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');

const REPO = path.join(__dirname, '..');
const ASSET = path.join(REPO, 'public', 'uploads', 'customer-specialist-qr.png');
const SCRIPT = path.join(REPO, 'scripts', 'fix-customer-specialist-qr.sh');

async function setupEnv(members) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'customer-qr-'));
  const extract = path.join(root, 'extract');
  const site = path.join(root, 'site');
  const data = path.join(site, 'data');
  const pub = path.join(site, 'public', 'uploads');
  const home = path.join(root, 'home');
  fs.mkdirSync(path.join(extract, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(extract, 'public', 'uploads'), { recursive: true });
  fs.mkdirSync(pub, { recursive: true });
  fs.mkdirSync(data, { recursive: true });
  fs.mkdirSync(home, { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(extract, 'scripts', 'fix-customer-specialist-qr.sh'));
  fs.copyFileSync(ASSET, path.join(extract, 'public', 'uploads', 'customer-specialist-qr.png'));
  fs.writeFileSync(path.join(site, 'server.js'), '// dummy\n');
  fs.writeFileSync(path.join(data, 'members.json'), JSON.stringify(members, null, 2) + '\n');
  fs.writeFileSync(path.join(pub, 'wechat-qr.png'), 'MAIN-OLD');
  fs.writeFileSync(path.join(pub, 'member-zhangsan-qr.jpg'), 'ZS-OLD');

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (!url.pathname.startsWith('/public/uploads/')) { res.writeHead(404); return res.end('nf'); }
    const file = path.join(site, url.pathname);
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); return res.end('nf'); }
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      res.end(buf);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;

  // 必须异步跑：脚本验证时会访问本测试进程起的小服务器，同步 spawn 会堵住事件循环
  const run = () => new Promise((resolve, reject) => {
    const child = spawn('bash', [path.join(extract, 'scripts', 'fix-customer-specialist-qr.sh')], {
      env: {
        ...process.env,
        HOME: home,
        LKY_DIR: site,
        LKY_DATA_DIR: data,
        LKY_PORT: String(port),
        LKY_SUDO: ''
      }
    });
    let stdout = '', stderr = '';
    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });
    child.on('error', reject);
    child.on('close', code => resolve({ status: code, stdout, stderr }));
  });
  const cleanup = async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  };
  return { root, site, data, pub, home, run, cleanup };
}

const BASE_MEMBERS = [
  { slug: 'zhangsan', name: '张三', wechatId: 'zs-wx', wechatName: '张三老师', qrUrl: '/public/uploads/member-zhangsan-qr.jpg', phone: '13800000000', enabled: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  { slug: 'xiaowang-zhuanyuan', name: '小王（客户专员）', wechatId: 'wang-wx', wechatName: '小王', qrUrl: '/public/uploads/member-xiaowang-zhuanyuan-qr.jpg', phone: '13900000000', enabled: true, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }
];

test('客户专员二维码图入仓：真实 PNG 且脚本依赖齐全', () => {
  const buf = fs.readFileSync(ASSET);
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG 文件头');
  assert.ok(buf.length > 10000, '图片非空');
  const script = fs.readFileSync(SCRIPT, 'utf8');
  for (const k of ['customer-specialist-qr.png', '专员', '备份', '没有找到', '未改动']) {
    assert.ok(script.includes(k), k);
  }
});

test('修复脚本：只替换客户专员成员二维码，其他字段和成员不动', async (t) => {
  const env = await setupEnv(BASE_MEMBERS);
  t.after(env.cleanup);
  fs.writeFileSync(path.join(env.pub, 'member-xiaowang-zhuanyuan-qr.jpg'), 'WANG-OLD');

  const r = await env.run();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes('xiaowang-zhuanyuan'), '输出成员标识');
  assert.ok(r.stdout.includes('完成'), '输出完成');

  const saved = JSON.parse(fs.readFileSync(path.join(env.data, 'members.json'), 'utf8'));
  const target = saved.find(m => m.slug === 'xiaowang-zhuanyuan');
  assert.equal(target.qrUrl, '/public/uploads/member-xiaowang-zhuanyuan-qr.png');
  assert.equal(target.name, '小王（客户专员）');
  assert.equal(target.wechatId, 'wang-wx');
  assert.equal(target.wechatName, '小王');
  assert.equal(target.phone, '13900000000');
  const other = saved.find(m => m.slug === 'zhangsan');
  assert.deepEqual(other, BASE_MEMBERS[0]);

  const dest = fs.readFileSync(path.join(env.pub, 'member-xiaowang-zhuanyuan-qr.png'));
  assert.ok(dest.equals(fs.readFileSync(ASSET)), '新图与仓库图一致');
  assert.equal(fs.readFileSync(path.join(env.pub, 'wechat-qr.png'), 'utf8'), 'MAIN-OLD', '主二维码未动');
  assert.equal(fs.readFileSync(path.join(env.pub, 'member-zhangsan-qr.jpg'), 'utf8'), 'ZS-OLD', '其他成员图未动');

  const backups = fs.readdirSync(path.join(env.home, 'backups'));
  assert.equal(backups.length, 1, '生成一份备份');
  const bk = path.join(env.home, 'backups', backups[0]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(bk, 'members.json'), 'utf8')), BASE_MEMBERS);
  assert.equal(fs.readFileSync(path.join(bk, 'member-xiaowang-zhuanyuan-qr.jpg'), 'utf8'), 'WANG-OLD', '旧图已备份');
});

test('修复脚本：找不到客户专员时停手，不改任何数据', async (t) => {
  const members = [BASE_MEMBERS[0]];
  const env = await setupEnv(members);
  t.after(env.cleanup);

  const r = await env.run();
  assert.notEqual(r.status, 0, r.stdout + r.stderr);
  assert.ok((r.stdout + r.stderr).includes('没有找到'), '说明找不到');
  assert.ok((r.stdout + r.stderr).includes('zhangsan'), '列出全部成员供确认');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(env.data, 'members.json'), 'utf8')), members);
  assert.ok(!fs.existsSync(path.join(env.pub, 'member-zhangsan-qr.png')), '未安装新图');
});
