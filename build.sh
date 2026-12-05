#!/usr/bin/env bash
# สร้างระบบหลังบ้านทั้งชุดเป็น Go binary เดียว (หน้าเว็บ embed อยู่ข้างใน)
#   ./build.sh          → dist/backoffice        (สำหรับเครื่องนี้)
#   ./build.sh linux    → dist/backoffice-linux  (สำหรับ VPS ทั่วไป x86_64)
set -euo pipefail
cd "$(dirname "$0")"

echo "==> 1/3 build หน้าเว็บ (Next.js static export)"
BUILD_STATIC=1 npm run build

echo "==> 2/3 ฝังหน้าเว็บเข้า server/webroot"
rm -rf server/webroot
mkdir -p server/webroot
cp -R out/. server/webroot/
touch server/webroot/.keep

echo "==> 3/3 build Go binary"
mkdir -p dist
cd server
if [[ "${1:-}" == "linux" ]]; then
  GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -ldflags="-s -w" -o ../dist/backoffice-linux .
  echo "เสร็จ → dist/backoffice-linux"
else
  CGO_ENABLED=0 go build -ldflags="-s -w" -o ../dist/backoffice .
  echo "เสร็จ → dist/backoffice"
fi
