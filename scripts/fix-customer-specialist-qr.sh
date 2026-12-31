#!/usr/bin/env bash
# 一次性修复：在官网服务器上把「客户专员」成员的微信二维码换成仓库里带的正确图片。
# 只改这一位成员的 qrUrl（姓名、微信号、专属链接、电话都不动），其他成员和主二维码不碰。
# 认不准是哪一位时（找不到、或找到多位）只打印成员名单并停手，不改任何数据。
# 运行前会自动备份 members.json 和旧二维码到 ~/backups/customer-qr-before-<时间>/。
# 从解压后的新版目录运行，例如：bash lky-<提交号>/scripts/fix-customer-specialist-qr.sh
SRC=$(cd "$(dirname "$0")/.." && pwd)
IMG="$SRC/public/uploads/customer-specialist-qr.png"
D=${LKY_DIR:-/var/www/lky.zhixunsys.cn}
S=${LKY_SERVICE:-lky-geo-cms}
PORT=${LKY_PORT:-3000}
SUDO=${LKY_SUDO-sudo}

stop(){ echo ""; echo "已停止: $1"; echo "===结束==="; exit 1; }

echo "===开始修复客户专员二维码==="
date
[ -f "$IMG" ] || stop "找不到二维码图片 $IMG，请在解压后的新版目录里运行本脚本，网站没有改动"
SIG=$(head -c 8 "$IMG" | od -An -tx1 | tr -d ' \n')
[ "$SIG" = "89504e470d0a1a0a" ] || stop "二维码图片不是有效 PNG，已停止，网站没有改动"
[ -f "$D/server.js" ] || stop "没找到官网程序（目录 $D），可能登录错服务器，网站没有改动"

DD=${LKY_DATA_DIR:-}
N=""
if [ -z "$DD" ]; then
  P=$(systemctl show -p MainPID --value "$S" 2>/dev/null || true)
  { [ -n "$P" ] && [ "$P" != "0" ]; } || stop "找不到服务 $S 的进程，可能登录错服务器，网站没有改动"
  N=$(readlink "/proc/$P/exe" 2>/dev/null || true)
  { [ -n "$N" ] && [ -x "$N" ]; } || stop "找不到官网程序的可执行文件，网站没有改动"
  DD=$($SUDO cat "/proc/$P/environ" 2>/dev/null | tr '\0' '\n' | sed -n 's/^LKY_DATA_DIR=//p' | head -1)
  DD=${DD:-$D/data}
else
  N=$(command -v node || true)
  [ -n "$N" ] || stop "找不到 node，网站没有改动"
fi

MEMBERS="$DD/members.json"
PUB="$D/public/uploads"
[ -f "$MEMBERS" ] || stop "找不到成员数据 $MEMBERS，网站没有改动（请把这页结果发给我）"

T=$(mktemp -d)
trap '$SUDO rm -rf "$T" 2>/dev/null; true' EXIT
$SUDO cp "$MEMBERS" "$T/members.json" || stop "读取成员数据失败，网站没有改动"

"$N" - "$T/members.json" "$T/plan.txt" <<'NODE'
const fs = require('fs');
const [membersPath, planPath] = process.argv.slice(2);
let members;
try {
  members = JSON.parse(fs.readFileSync(membersPath, 'utf8'));
} catch (e) {
  console.log('成员数据不是合法的名单文件，已停止，未改动。');
  process.exit(3);
}
if (!Array.isArray(members)) {
  console.log('成员数据格式不对，已停止，未改动。');
  process.exit(3);
}
const ROLE_SLUGS = new Set([
  'kehu-zhuan-yuan', 'kehuzhuanyuan', 'zhuan-yuan', 'zhuanyuan', 'kefu',
  'customer-service', 'customerservice', 'customer-specialist', 'specialist', 'kehu', 'service'
]);
function isCandidate(m) {
  const text = String(m.name || '') + ' ' + String(m.wechatName || '');
  const slug = String(m.slug || '').toLowerCase();
  return /专员|客服/.test(text) || ROLE_SLUGS.has(slug) || /(zhuan-?yuan|kefu|customer|specialist)/.test(slug);
}
function listAll() {
  members.forEach(m => {
    console.log('- 链接标识:' + (m.slug || '') + '｜显示名:' + (m.name || '') + '｜微信昵称:' + (m.wechatName || '') + '｜二维码:' + (m.qrUrl || '（未上传，回退主站）') + '｜启用:' + (m.enabled === false ? '否' : '是'));
  });
}
const candidates = members.filter(isCandidate);
if (candidates.length !== 1) {
  if (candidates.length === 0) {
    console.log('没有找到显示名/昵称带“专员/客服”或链接标识是常见专员写法的成员，未改动。下面是服务器上全部成员，请把这段发给我确认是哪一位：');
  } else {
    console.log('找到 ' + candidates.length + ' 位符合“客户专员”的成员，无法确定换哪一位，未改动。下面是全部成员，请把这段发给我确认：');
  }
  listAll();
  process.exit(2);
}
const m = candidates[0];
const slug = String(m.slug || '').trim().toLowerCase();
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 40) {
  console.log('找到的成员链接标识不合法（' + slug + '），已停止，未改动。');
  process.exit(3);
}
const oldQrUrl = typeof m.qrUrl === 'string' ? m.qrUrl : '';
const safeOldQrUrl = /^\/public\/uploads\/[A-Za-z0-9._-]+$/.test(oldQrUrl) ? oldQrUrl : '';
const destName = 'member-' + slug + '-qr.png';
m.qrUrl = '/public/uploads/' + destName;
m.updatedAt = new Date().toISOString();
fs.writeFileSync(membersPath, JSON.stringify(members, null, 2) + '\n');
fs.writeFileSync(planPath, [
  'SLUG=' + slug,
  'DEST_NAME=' + destName,
  'NEW_QR_URL=/public/uploads/' + destName,
  'OLD_QR_URL=' + safeOldQrUrl,
  'ENABLED=' + (m.enabled === false ? 'false' : 'true')
].join('\n') + '\n');
console.log('找到客户专员成员：显示名=' + (m.name || '') + '，链接标识=' + slug + '，旧二维码=' + (oldQrUrl || '（未上传）'));
NODE
NODE_STATUS=$?
if [ "$NODE_STATUS" -ne 0 ]; then
  echo ""
  echo "已停止，网站没有改动。请把上面这段结果发给我。"
  echo "===结束==="
  exit "$NODE_STATUS"
fi
[ -f "$T/plan.txt" ] || stop "没有生成替换计划，网站没有改动"
getplan(){ sed -n "s/^$1=//p" "$T/plan.txt" | head -1; }
SLUG=$(getplan SLUG)
DEST_NAME=$(getplan DEST_NAME)
NEW_QR_URL=$(getplan NEW_QR_URL)
OLD_QR_URL=$(getplan OLD_QR_URL)
ENABLED=$(getplan ENABLED)
{ [ -n "$SLUG" ] && [ -n "$DEST_NAME" ] && [ -n "$NEW_QR_URL" ]; } || stop "替换计划不完整，网站没有改动"

BK="$HOME/backups/customer-qr-before-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BK" || stop "创建备份目录失败，网站没有改动"
$SUDO cp -a "$MEMBERS" "$BK/members.json" || stop "备份成员数据失败，网站没有改动"
if [ -n "$OLD_QR_URL" ]; then
  OLDBASE=$(basename "$OLD_QR_URL")
  [ -f "$D$OLD_QR_URL" ] && $SUDO cp -a "$D$OLD_QR_URL" "$BK/$OLDBASE" 2>/dev/null || true
fi
if [ -f "$PUB/$DEST_NAME" ]; then
  $SUDO cp -a "$PUB/$DEST_NAME" "$BK/$DEST_NAME" 2>/dev/null || true
fi

$SUDO mkdir -p "$PUB" || stop "创建上传目录失败，网站没有改动"
$SUDO install -m 0644 "$IMG" "$PUB/$DEST_NAME" || stop "安装新二维码失败，成员数据没有改动（备份在 $BK）"
IMG_SHA=$(sha256sum "$IMG" | cut -d' ' -f1)
DEST_SHA=$($SUDO sha256sum "$PUB/$DEST_NAME" | cut -d' ' -f1)
[ "$IMG_SHA" = "$DEST_SHA" ] || stop "新二维码校验不一致，成员数据没有替换（备份在 $BK）"

$SUDO cp "$T/members.json" "$DD/members.json.new" || stop "写入新成员数据失败，旧数据仍在（备份在 $BK）"
$SUDO chown --reference="$MEMBERS" "$DD/members.json.new" 2>/dev/null || true
$SUDO chmod --reference="$MEMBERS" "$DD/members.json.new" 2>/dev/null || true
$SUDO mv "$DD/members.json.new" "$MEMBERS" || stop "替换成员数据失败（备份在 $BK）"

CODE=$(curl -s -m 8 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT$NEW_QR_URL" || true)
if [ "$CODE" != "200" ]; then
  echo ""
  echo "已停止: 成员数据已更新，但本机访问新二维码返回 $CODE"
  echo "备份在: $BK（需要时把备份里的 members.json 和旧二维码拷回即可恢复）"
  echo "请把这页结果发给我。"
  echo "===结束==="
  exit 1
fi

if [ "$ENABLED" = "false" ]; then
  echo "提醒：这位成员目前是停用状态，前台会继续回退主站二维码；在后台启用他之后新二维码才会显示。"
elif curl -s -m 8 "http://127.0.0.1:$PORT/?ref=$SLUG" | grep -qF "$NEW_QR_URL"; then
  echo "验证通过：专属链接页面已显示新二维码。"
else
  echo "提醒：首页暂时没有匹配到新二维码（可能是页面缓存），二维码文件本身已验证可以打开，刷新稍等再看。"
fi

echo ""
echo "===完成==="
echo "客户专员成员链接标识: $SLUG"
echo "新二维码: $NEW_QR_URL"
echo "备份在: $BK"
echo "不用重启网站。用这位专员的专属链接打开页面，扫码看到的应该就是新二维码；个别浏览器缓存要等一会才刷新。"
echo "===结束==="
