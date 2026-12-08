#!/bin/bash
set -u
cd /downloads/tafqeet

# صفحة بنسخة المفتاح مفعّلة، وصفحة 404، للتصوير بس
cp 404.html _404.html

python3 -m http.server 8099 --directory /downloads/tafqeet >/tmp/serve.log 2>&1 &
SRV=$!
sleep 1.2

shot() {
  google-chrome --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor="$2" --window-size="$3" --virtual-time-budget=4000 \
    --screenshot="$1" "$4" >/dev/null 2>&1
  echo "shot: $1"
}

shot /downloads/shot-m2.png 2 390,844 'http://localhost:8099/?amount=1250.50'
shot /downloads/shot-tall.png 2 390,1700 'http://localhost:8099/?amount=1250.50'
shot /downloads/shot-checked.png 2 390,844 'http://localhost:8099/?amount=250.75&frame=1'
shot /downloads/shot-404.png 1 1100,700 'http://localhost:8099/_404.html'
shot /downloads/shot-desktop2.png 1 1280,1000 'http://localhost:8099/?amount=1234567.89'

kill $SRV 2>/dev/null
rm -f _checked.html _404.html
ls -la /downloads/shot-*.png
