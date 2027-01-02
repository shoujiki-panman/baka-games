# ゲーム内で使う文字だけを抜き出して、小さなフォントを assets/fonts に作る（元フォントは SIL OFL）
import subprocess,os,re,sys,glob
SRC=os.environ.get('FONT_SRC','/tmp/fonts');os.makedirs('fonts',exist_ok=True)
D={'somen':'ReggaeOne-Regular','dogeza':'DelaGothicOne-Regular','joya':'YujiBoku-Regular','mochi':'PottaOne-Regular','neko':'HachiMaruPop-Regular','santa':'MochiyPopOne-Regular','rush':'RocknRollOne-Regular','sabori':'DelaGothicOne-Regular','daruma':'ReggaeOne-Regular','kao':'RocknRollOne-Regular','toire':'DelaGothicOne-Regular','toho':'DelaGothicOne-Regular','sanpo':'YuseiMagic-Regular','nittei':'RocknRollOne-Regular','arashi':'YujiBoku-Regular','ari':'ZenOldMincho-Bold','cake':'MPLUSRounded1c-ExtraBold','futon':'ShipporiMinchoB1-ExtraBold','index':'DelaGothicOne-Regular'}
ONLY=sys.argv[1:]  # 例: python3 fonts.py ari index（body は毎回作る）
base=''.join(chr(c) for c in range(32,127))
allt=''
for g,f in D.items():
    fs=['index.html'] if g=='index' else [f'{g}/index.html']+glob.glob(f'src/{g}*.js')
    fs=[x for x in fs if os.path.exists(x)]
    if not fs: continue
    if g in('cake','futon'): fs.append('src/share.js')  # 共有のボタンの字も見出しフォントで出すゲーム
    t=''.join(open(x).read() for x in fs); allt+=t
    if ONLY and g not in ONLY: continue
    open('/tmp/t.txt','w').write(base+''.join(sorted(set(t))))
    subprocess.run(['pyftsubset',f'{SRC}/{f}.ttf','--text-file=/tmp/t.txt','--flavor=woff2',f'--output-file=fonts/{g}.woff2','--layout-features=*'],check=True)
    if g=='futon':  # 時計と見出しは一番太いゴシック
        subprocess.run(['pyftsubset',f'{SRC}/ZenKakuGothicNew-Black.ttf','--text-file=/tmp/t.txt','--flavor=woff2','--output-file=fonts/futon-k.woff2'],check=True)
allt+=open('src/share.js').read()
# 別に作ったフォントは、いまある字に、ページと共有のボタンの字を足す
from fontTools.ttLib import TTFont
for o,f in {'kijo':'DelaGothicOne-Regular','kijo-b':'ZenKakuGothicNew-Bold','rakugaki':'YuseiMagic-Regular'}.items():
    if ONLY and o not in ONLY: continue
    t=''.join(map(chr,TTFont(f'fonts/{o}.woff2').getBestCmap()))+''.join(open(x).read() for x in [f"{o.split('-')[0]}/index.html",'src/share.js'])+'机ごと'
    open('/tmp/t.txt','w').write(''.join(sorted(set(t))));subprocess.run(['pyftsubset',f'{SRC}/{f}.ttf','--text-file=/tmp/t.txt','--flavor=woff2',f'--output-file=fonts/{o}.woff2','--layout-features=*'],check=True)
# 共通フォントは、すでに入っている字を減らさない
if os.path.exists('fonts/body.woff2'):
    from fontTools.ttLib import TTFont
    allt+=''.join(map(chr,TTFont('fonts/body.woff2').getBestCmap()))
open('/tmp/t.txt','w').write(base+''.join(sorted(set(allt))))
subprocess.run(['pyftsubset',f'{SRC}/ZenKakuGothicNew-Bold.ttf','--text-file=/tmp/t.txt','--flavor=woff2','--output-file=fonts/body.woff2'],check=True)
