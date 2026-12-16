#!/usr/bin/env bash
# TENSILE の図版を、元リポジトリの手元の録画から切り出す。
#
# TENSILE は Windows の Unity 製で、ブラウザでも WSLg でも動かせないので、ほかの作品のように
# このリポジトリから操作して録らない。作者が実機で録った 1920×1080・60fps の録画
# （artifacts/game/_local/film/rec/。git の外）から切り出して 16:10 に詰める。
# 左右を切ると HUD が欠けて壊れた画面に見えるので、16:9 のまま上下に黒い帯を足す。
# 録画ツールが照準の上の OS のカーソルまで録っているので、遊んでいる場面ではそこを消す
# （メニューの場面はカーソルで操作しているので残す）。
#
# 使い方（WSL の bash で。ffmpeg が要る）:
#   bash scripts/cut-tensile.sh
# 置き終わったら `npm run sizes` と `npm run assets:sync -- --recorded=tensile`。
#
# 録り直したら、下の SRC と秒数を新しい録画に合わせて書き換える。
set -euo pipefail
cd "$(dirname "$0")/.."

REC="../artifacts/game/_local/film/rec"
MISSION="$REC/TENSILE 2026-12-14 00-59-25.mp4"   # メインミッション 03（運河のウィーバー）とフリープレイ
ARENA="$REC/TENSILE 2026-12-14 02-42-42.mp4"     # アリーナ（デスマッチ）
VID=public/video/tensile
IMG=public/images/tensile
TMP=$(mktemp -d)
mkdir -p "$VID" "$IMG"

# 1280×720 に縮めて上下に 40px ずつ帯を足し、1280×800・30fps・無音の H.264 にする
FIT="scale=1280:720:flags=lanczos,pad=1280:800:0:40:black"
# 照準に重なる OS のカーソル（元の 1920×1080 で x 959〜972・y 540〜558）
NOCURSOR="delogo=x=960:y=542:w=14:h=18"
PLAY="$NOCURSOR,$FIT"   # 遊んでいる場面
MENU="$FIT"             # メニューの場面
ENC=(-c:v libx264 -crf 35 -preset slow -pix_fmt yuv420p -an -movflags +faststart)

poster() { # 元 秒 名前 フィルター。圧縮したクリップからではなく元の録画から切る
  ffmpeg -v error -y -ss "$2" -i "$1" -vf "$4" -frames:v 1 -c:v libwebp -quality 82 "$IMG/$3-poster.webp"
}

clip() { # 名前 元 開始秒 長さ ポスターの秒（クリップ内） フィルター
  ffmpeg -v error -y -ss "$3" -t "$4" -i "$2" -vf "$6,fps=30" "${ENC[@]}" "$VID/$1.mp4"
  poster "$2" "$(awk "BEGIN{print $3 + $5}")" "$1" "$6"
}

clip swing  "$ARENA"   15.5 14 4    "$PLAY" # 街をワイヤーで飛ぶ（速さの倍率が x4.0 まで上がる）
clip combat "$MISSION" 84   14 11.5 "$PLAY" # ノードのまわりのウィーバーを落とし、バリアを割ってノードを壊す
clip build  "$MISSION" 54   14 11   "$MENU" # ミッション一覧 → 出撃準備 → アビリティツリー

# ヒーロー: 動きのある場面を 7 秒ずつ 0.7 秒の xfade でつなぐ（途中の 3 本は無劣化で持つ）
LOSSLESS=(-c:v libx264 -qp 0 -preset ultrafast -an)
ffmpeg -v error -y -ss 16   -t 7 -i "$ARENA"   -vf "$PLAY,fps=30" "${LOSSLESS[@]}" "$TMP/h1.mp4"
ffmpeg -v error -y -ss 90   -t 7 -i "$MISSION" -vf "$PLAY,fps=30" "${LOSSLESS[@]}" "$TMP/h2.mp4"
ffmpeg -v error -y -ss 180  -t 7 -i "$MISSION" -vf "$PLAY,fps=30" "${LOSSLESS[@]}" "$TMP/h3.mp4"
ffmpeg -v error -y -i "$TMP/h1.mp4" -i "$TMP/h2.mp4" -i "$TMP/h3.mp4" -filter_complex \
  "[0][1]xfade=transition=fade:duration=0.7:offset=6.3[a];[a][2]xfade=transition=fade:duration=0.7:offset=12.6" \
  "${ENC[@]}" "$VID/hero.mp4"
poster "$ARENA" 19 hero "$PLAY"

rm -rf "$TMP"
ls -la "$VID" "$IMG"
