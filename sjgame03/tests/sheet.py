# 把几张截图拼成一张看：python3 sheet.py 输出 列数 宽 图...
import sys
from PIL import Image
out, cols, w, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(n).convert('RGB') for n in names]; ims = [i.resize((w, i.height * w // i.width)) for i in ims]; h = max(i.height for i in ims); rows = -(-len(ims) // cols)
S = Image.new('RGB', (cols * (w + 4), rows * (h + 4)), '#888')
for k, i in enumerate(ims): S.paste(i, (k % cols * (w + 4), k // cols * (h + 4)))
S.save(out)
