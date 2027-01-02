#!/bin/bash
# 概念图：bash render.sh [final]。不加 final 是 800×450 小样。在这个文件夹里跑。
set -e
[ -d v ] || { python3 -m venv v; v/bin/pip -q install bpy numba scipy pillow fonttools brotli; }
. v/bin/activate; mkdir -p out fonts
[ -f fonts/caveat.ttf ] || { (cd fonts && npm pack --silent @fontsource/caveat && tar xzf fontsource-caveat-*.tgz)
  python -c "
from fontTools.ttLib import TTFont; t=TTFont('fonts/package/files/caveat-latin-400-normal.woff2'); t.flavor=None; t.save('fonts/caveat.ttf'); open('fonts/map.json','w').write('{}')"; }
for i in 1 2 4 5; do python s$i.py $1; python c$i.py out/F$i.png; done
for i in 0 1 2 3; do python s3.py $i $1; done; python c3.py out/F3.png
