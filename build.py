#!/usr/bin/env python3
# 把 src/ 組合成單一檔案 index.html
import pathlib

R = pathlib.Path(__file__).parent
S = R / 'src'

css = (S / '01-style.css').read_text(encoding='utf-8')
shell = (S / '02-shell.html').read_text(encoding='utf-8')

js = '\n'.join(
    f.read_text(encoding='utf-8')
    for f in sorted(S.glob('0[3-9]-*.js'))
)

head = '''<title>全民穿越外貌求生：只有不以貌取人才能活下來</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@400;700&family=Noto+Sans+TC:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap">
'''

page = f'''{head}<style>
{css}
</style>
{shell}
<script>
{js}
</script>
'''

(R / 'index.html').write_text(
    '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">'
    '<meta name="viewport" content="width=device-width,initial-scale=1">'
    '</head><body style="margin:0;font-size:14px">'
    + page +
    '</body></html>',
    encoding='utf-8'
)

print('index.html', len(page))