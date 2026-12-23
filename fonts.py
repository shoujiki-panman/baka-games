# ゲーム内で使う文字だけを抜き出して、小さなフォントを assets/fonts に作る（元フォントは SIL OFL）
import subprocess,os,re,sys,glob
SRC=os.environ.get('FONT_SRC','/tmp/fonts');os.makedirs('fonts',exist_ok=True)
D={'somen':'ReggaeOne-Regular','dogeza':'DelaGothicOne-Regular','joya':'YujiBoku-Regular','mochi':'PottaOne-Regular','neko':'HachiMaruPop-Regular','santa':'MochiyPopOne-Regular','rush':'RocknRollOne-Regular','sabori':'DelaGothicOne-Regular','daruma':'ReggaeOne-Regular','kao':'RocknRollOne-Regular','toire':'DelaGothicOne-Regular','sanpo':'YuseiMagic-Regular','nittei':'RocknRollOne-Regular','arashi':'YujiBoku-Regular','index':'DelaGothicOne-Regular'}
base=''.join(chr(c) for c in range(32,127))
allt=''
for g,f in D.items():
    fs=['index.html'] if g=='index' else [f'{g}/index.html']+glob.glob(f'src/{g}*.js')
    fs=[x for x in fs if os.path.exists(x)]
    if not fs: continue
    t=''.join(open(x).read() for x in fs); allt+=t
    open('/tmp/t.txt','w').write(base+''.join(sorted(set(t))))
    subprocess.run(['pyftsubset',f'{SRC}/{f}.ttf','--text-file=/tmp/t.txt','--flavor=woff2',f'--output-file=fonts/{g}.woff2','--layout-features=*'],check=True)
open('/tmp/t.txt','w').write(base+''.join(sorted(set(allt))))
subprocess.run(['pyftsubset',f'{SRC}/ZenKakuGothicNew-Bold.ttf','--text-file=/tmp/t.txt','--flavor=woff2','--output-file=fonts/body.woff2'],check=True)
