# 公開のたびに版の番号を上げる（古いファイルと新しいファイルが混ざらないように）： python3 tools/400m/bump.py
import re,glob,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../400m/'); h=open(R+'index.html').read(); n=max([int(x) for x in re.findall(r'game\.js\?v=(\d+)',h)]+[0])+1
open(R+'index.html','w').write(re.sub(r'(js/game\.js)(\?v=\d+)?',rf'\1?v={n}',h))
for f in glob.glob(R+'js/*.js'):
    s=open(f).read(); s=re.sub(r"(from|import\()( ?)'(\./\w+\.js)(\?v=\d+)?'",rf"\1\2'\3?v={n}'",s); s=re.sub(r"'story\.bin(\?v=\d+)?'",f"'story.bin?v={n}'",s); open(f,'w').write(s)
print('v',n)
