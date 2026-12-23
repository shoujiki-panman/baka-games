# 夜の車内と軽トラ(Blenderで描いた元画像)をwebpに詰める: python3 tools/cake-night.py 素材フォルダ
import sys; A=sys.argv[1]; src=open('tools/cake-pack.py').read(); exec(src[:src.index("sv(bleed(Image.open(A+'/out/cock.png'))")])
N=A+'/night/'
sv(bleed(Image.open(N+'cock.png')).resize((2048,2048),Image.LANCZOS),'cock.webp',88,92)
sv(bleed(Image.open(N+'back.png')).resize((1024,1024),Image.LANCZOS),'back.webp',76,60)
W,H=780,806; S=Image.new('RGBA',(W*5,H*5))
for k in range(25): S.paste(bleed(Image.open(N+f'w{k:02d}.png').resize((W,H),Image.LANCZOS)),((k%5)*W,(k//5)*H))
sv(S,'wheel.webp',84,85)
e=cv2.imread(N+'env.hdr',cv2.IMREAD_UNCHANGED); cv2.imwrite(O+'env.hdr',cv2.resize(e,(256,128),interpolation=cv2.INTER_AREA))
# 相手5種: 向き17枚ずつ
for n,f in(('daikon','rk'),('imo','imo'),('bus','bus'),('oden','oden'),('kotatsu','kotatsu')):
    S=Image.new('RGBA',(2050,1280))
    for k in range(17): S.paste(bleed(Image.open(A+f'/spr/{f}{k:02d}.png')).resize((410,256),Image.LANCZOS),((k%5)*410,(k//5)*256))
    sv(S,f'r_{n}.webp',84,88)
