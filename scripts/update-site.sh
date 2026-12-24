#!/usr/bin/env bash
# 在官网服务器上运行：把网站程序更新到本脚本所在的版本（只动 server.js、lib/、views/，不动 data/ 和 public/）。
# 顺序：核对服务器上的文件没有被单独改过 → 用数据副本试运行 → 备份 → 替换并重启；启动失败自动恢复。
SRC=$(cd "$(dirname "$0")/.." && pwd)
D=${LKY_DIR:-/var/www/lky.zhixunsys.cn}; S=${LKY_SERVICE:-lky-geo-cms}; U=http://127.0.0.1:${LKY_PORT:-3000}; TP=${LKY_TRY_PORT:-3987}
KNOWN=$SRC/scripts/known-versions.txt
stop(){ echo "已停止: $1"; echo "===结束==="; exit 1; }
sum(){ sudo sha256sum "$1" 2>/dev/null | cut -c1-64; }
code(){ curl -s -m 8 -o /dev/null -w '%{http_code}' "$1"; }
up(){ for _ in $(seq 20); do [ "$(code "$1/")" = 200 ] && return 0; sleep 1; done; return 1; }
echo "===开始==="; date
P=$(systemctl show -p MainPID --value "$S"); N=$(sudo readlink "/proc/$P/exe")
{ [ -x "$N" ] && sudo test -f "$D/server.js"; } || stop "没找到官网程序，可能登录错了服务器"
T=$(mktemp -d); TRY=
trap '[ -n "$TRY" ] && kill "$TRY" 2>/dev/null; sudo rm -rf "$T"' EXIT

cd "$SRC" && [ -f "$KNOWN" ] || stop "更新文件不完整，网站没有改动"
CHANGED=(); ODD=()
for f in server.js lib/*.js views/*.js; do
  new=$(sha256sum "$f" | cut -c1-64); cur=$(sum "$D/$f")
  [ "$cur" = "$new" ] && continue
  CHANGED+=("$f")
  [ -z "$cur" ] || grep -qx "$cur $f" "$KNOWN" || ODD+=("$f")
done
if [ ${#ODD[@]} -gt 0 ]; then echo "单独改过的文件: ${ODD[*]}"; stop "为避免覆盖，网站没有改动"; fi
[ ${#CHANGED[@]} -gt 0 ] || stop "已经是最新版，不用更新"
echo "1. 核对正常，要更新 ${#CHANGED[@]} 个文件"

DD=$(sudo cat "/proc/$P/environ" | tr '\0' '\n' | sed -n 's/^LKY_DATA_DIR=//p'); DD=${DD:-$D/data}
mkdir -p "$T/site" "$T/data"
cp -r server.js lib views package.json "$T/site/"; ln -s "$D/public" "$T/site/public"
sudo sh -c "cp '$DD'/*.json '$T/data/'" || stop "读取数据失败，网站没有改动"
sudo chown -R "$(id -u)" "$T/data"
[ "$(code "http://127.0.0.1:$TP/")" = 000 ] || stop "试运行端口被占用，网站没有改动"
LKY_DATA_DIR="$T/data" PORT=$TP BAIDU_AUTO_PUSH=off "$N" "$T/site/server.js" >"$T/log" 2>&1 & TRY=$!
up "http://127.0.0.1:$TP" || { tail -5 "$T/log"; stop "试运行失败，网站没有改动"; }
for p in /insights /course /sitemap.xml; do [ "$(code "http://127.0.0.1:$TP$p")" = 200 ] || stop "试运行时 $p 打不开，网站没有改动"; done
kill "$TRY"; TRY=
echo "2. 用数据副本试运行: 正常"

BK=$HOME/backups/lky-before-update-$(date +%Y%m%d-%H%M%S)
{ mkdir -p "$BK/data" && chmod 700 "$BK" && sudo cp -a "$D/server.js" "$D/lib" "$D/views" "$BK/" && sudo sh -c "cp -a '$DD'/*.json '$BK/data/'"; } || stop "备份失败，网站没有改动"
echo "3. 已备份到: $BK"

put(){ sudo cp "$1" "$D/$2.new" && sudo chown --reference="$BK/server.js" "$D/$2.new" && sudo chmod --reference="$BK/server.js" "$D/$2.new" && sudo mv "$D/$2.new" "$D/$2"; }
restore(){ for f in "${CHANGED[@]}"; do if sudo test -f "$BK/$f"; then put "$BK/$f" "$f"; else sudo rm -f "$D/$f"; fi; done; sudo systemctl restart "$S"; }
back(){ restore; up "$U" && stop "$1，已自动恢复旧版"; stop "网站没有启动，请马上把结果发给我"; }
for f in "${CHANGED[@]}"; do put "$f" "$f" || back "替换文件失败"; done
sudo systemctl restart "$S"; up "$U" || back "新版没启动成功"
echo "4. 已更新并重启: 首页 $(code "$U/")，文章列表 $(code "$U/insights")"
"$N" -e '
const n=Date.now(),d=x=>new Date(Date.parse(x)+288e5).toISOString().slice(0,10);
const c=require(process.argv[1]+"/lib/content-articles").CONTENT_ARTICLES,w=c.filter(a=>Date.parse(a.createdAt)>n);
console.log("5. 排期文章还有 "+w.length+" 篇"+(w.length?"，每天早上 8 点自动上线，排到 "+d(w[w.length-1].createdAt):""));' "$SRC"
echo "===结束==="
