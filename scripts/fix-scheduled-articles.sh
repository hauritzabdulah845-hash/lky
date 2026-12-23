#!/usr/bin/env bash
# 在官网服务器上运行：把 lib/store.js 更新到 8c1b069，收回提前上线的排期文章。
# 先核对版本、用数据副本试运行、备份，再替换并重启；启动失败自动恢复旧版。
D=/var/www/lky.zhixunsys.cn; S=lky-geo-cms; F=$D/lib/store.js; U=http://127.0.0.1:3000
NEW=939c5bee54e7040720ef964afeaef7f90e018de3983bb6406030ea27c5126279
OLD="8891ffc87de2f7e6e39eae82ac9b6cd0d9caf244f6c8498f7f423c2f43eecf93 77629be624752445eb26f3c33feabffd0fc9e64519858b8be02e3322bd853b04"
stop(){ echo "已停止: $1"; echo "===结束==="; exit 1; }
sum(){ sudo sha256sum "$1" | cut -c1-64; }
code(){ curl -s -m 8 -o /dev/null -w '%{http_code}' "$U$1"; }
up(){ for i in $(seq 20); do [ "$(code /)" = 200 ] && return 0; sleep 1; done; return 1; }
echo "===开始==="; date
P=$(systemctl show -p MainPID --value $S); N=$(sudo readlink /proc/$P/exe)
[ -x "$N" ] && [ -f "$F" ] || stop "没找到官网程序"
T=$(mktemp -d); trap 'sudo rm -rf "$T"' EXIT
CUR=$(sum "$F"); echo "1. 当前版本: ${CUR:0:8}"
curl -fsSL -m 90 --retry 2 https://codeload.github.com/hauritzabdulah845-hash/lky/tar.gz/8c1b069 | tar xz -C "$T" --strip-components=1 --wildcards '*/lib/store.js' || stop "下载失败，网站没有改动"
[ "$(sum "$T/lib/store.js")" = $NEW ] || stop "下载的文件不完整，网站没有改动"
case " $OLD $NEW " in *" $CUR "*) ;; *) diff <(sudo cat "$F") "$T/lib/store.js" | head -60; stop "服务器上的文件被单独改过，网站没有改动";; esac
echo "2. 下载并核对: 正常"
DD=$(sudo cat /proc/$P/environ | tr '\0' '\n' | sed -n 's/^LKY_DATA_DIR=//p'); DD=${DD:-$D/data}
mkdir -p "$T/try/data"; sudo cp -r "$D/lib" "$T/try/lib"; sudo cp "$T/lib/store.js" "$T/try/lib/store.js"
sudo cp "$DD/articles.json" "$DD/seed-state.json" "$T/try/data/"; sudo chown -R "$(id -u)" "$T/try"
LKY_DATA_DIR="$T/try/data" "$N" -e 'const L=process.argv[1]+"/lib/",n=Date.now(),a=require(L+"store").getArticles(),p=require(L+"content-articles").CONTENT_ARTICLES.filter(x=>Date.parse(x.createdAt)>n).map(x=>x.slug);const k=a.filter(x=>p.includes(x.slug)).map(x=>x.slug);console.log("3. 用数据副本试运行: 保留 "+a.length+" 篇，待排期 "+p.length+" 篇，未收回 "+k.length+" 篇 "+k);require("fs").writeFileSync(process.argv[1]+"/list",p.filter(s=>!k.includes(s)).join("\n")+"\n")' "$T/try" || stop "试运行失败，网站没有改动"
BK=$HOME/backups/lky-before-fix-$(date +%Y%m%d-%H%M%S); mkdir -p "$BK/data" && chmod 700 "$BK" && sudo cp -a "$D/lib" "$BK/" && sudo cp -a "$DD"/*.json "$BK/data/" || stop "备份失败，网站没有改动"
echo "4. 已备份到: $BK"
put(){ sudo cp "$1" "$F.new" && sudo chown --reference="$F" "$F.new" && sudo chmod --reference="$F" "$F.new" && sudo mv "$F.new" "$F"; }
put "$T/lib/store.js" && [ "$(sum "$F")" = $NEW ] || stop "替换失败"
sudo systemctl restart $S
if ! up; then put "$BK/lib/store.js"; sudo systemctl restart $S; up && stop "新版没启动成功，已自动恢复旧版"; stop "网站没有启动，请马上把结果发给我"; fi
echo "5. 已更新并重启: 首页 $(code /)，今天的文章 $(code /insights/weixin-biaoqian-zenme-da)"
echo "6. 排期文章（404 = 已收回）:"
while read -r s; do [ -n "$s" ] && echo "   $(code /insights/$s) $s"; done < "$T/try/list"
echo "===结束==="
