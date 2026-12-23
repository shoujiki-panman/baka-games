# shiba-demo/assets の写真素材を切り分けて、sanpo/atlas.webp と src/sanpo-atlas.json を作る（要 opencv-python-headless, Pillow）
# street.png / props.png -> one facade atlas + one prop atlas
import cv2,numpy as np,json,sys,os
os.makedirs('/tmp/atlas',exist_ok=True)
S='shiba-demo/assets/'
im=cv2.imread(S+'street.png',cv2.IMREAD_COLOR)
base=im.copy()
# things that stand in front of the walls: [x0,y0,x1,y1]
FRONT={'awA':(44,284,357,347),'awC':(892,262,1294,338),'awE':(1722,309,1990,351),'sgB':(565,260,748,320),'sgD':(1384,252,1606,310),'sgE':(1725,260,1976,311),
 'noC':(983,336,1192,399),'noD':(1335,317,1660,371),'laB':(474,342,528,430),'laC':(1218,342,1268,430),'shelf':(126,431,208,512),'case':(1416,411,1592,511),'fruit':(1826,423,1982,515),
 'ac':(775,221,850,275),'menu':(907,353,959,452),
 'potA':(0,415,106,516),'potB':(788,412,888,516),'potC':(1234,435,1296,516),'potD':(1303,392,1390,517),'potE':(1640,402,1728,517),'treeA':(346,365,425,517),'potC2':(886,455,945,516)}
def rectmask(l,g=2):
    m=np.zeros(im.shape[:2],np.uint8)
    for k in l:
        x0,y0,x1,y1=FRONT[k];m[max(0,y0-g):y1+g,max(0,x0-g):x1+g]=255
    return m
# rough fill: grab the wall right beside each thing, then soften and darken it (it is in their shade)
m=rectmask(['potA','potB','potC','potD','potE','treeA','potC2','laB','laC','ac','menu'])
base=cv2.inpaint(base,m,4,cv2.INPAINT_TELEA)
def dark(k,f):
    x0,y0,x1,y1=FRONT[k];r=base[y0:y1,x0:x1].astype(np.float32);b=cv2.GaussianBlur(r,(0,0),9);base[y0:y1,x0:x1]=np.clip(b*np.array([.55,.6,.75])*f,0,255).astype(np.uint8)
for k in ['awA','awC','awE','sgB','sgD','sgE','noC','noD']:
    x0,y0,x1,y1=FRONT[k];strip=im[y1+4:y1+10,x0:x1].mean(0,keepdims=True)*.55;base[y0:y1,x0:x1]=cv2.GaussianBlur(np.repeat(strip,y1-y0,0).astype(np.uint8),(0,0),3)
for k in ['shelf','case','fruit']:
    x0,y0,x1,y1=FRONT[k];w=np.repeat(im[y0-6:y0-2,x0:x1].mean(0,keepdims=True),y1-y0,0);base[y0:y1,x0:x1]=cv2.GaussianBlur((w*.6).astype(np.uint8),(0,0),2)
cv2.imwrite('/tmp/atlas/base.jpg',base)
def matte(k,it=6,pad=0,hint=None):
    x0,y0,x1,y1=FRONT[k];c=im[y0:y1,x0:x1].copy();h,w=c.shape[:2];g=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
    hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV);H,Sx,Vx=[hsv[...,i].astype(int) for i in range(3)]
    leaf=(H>22)&(H<75)&(Sx>70)&(Vx>75);g[leaf]=cv2.GC_PR_FGD;g[leaf&(Vx>120)]=cv2.GC_FGD
    if hint:
        for (a,b,cx,d) in hint: g[b:d,a:cx]=cv2.GC_FGD
    g[:3]=cv2.GC_BGD;g[:,:2]=cv2.GC_BGD;g[:,-2:]=cv2.GC_BGD
    cv2.grabCut(c,g,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK);a=np.where((g==1)|(g==3),255,0).astype(np.uint8)
    a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(a);
    for i in range(1,n):
        if st[i,4]<60:a[l==i]=0
    a=cv2.GaussianBlur(a,(0,0),.7)
    # push edge colour outward so mip-mapping doesn't bring in the wall
    f=cv2.inpaint(c,(a<200).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);c[a<200]=f[a<200];return np.dstack([c,a])
spr={'potA1':None}
FRONT['potA1']=(34,436,106,516);FRONT['potA2']=(0,415,46,516);FRONT['potB1']=(792,412,852,516)
S_={}
S_['hyd']=matte('potA1',8,hint=[(20,48,52,78),(12,18,60,38)])
S_['potB']=matte('potB1',8,hint=[(14,76,46,102)])
S_['blo']=matte('potD',8,hint=[(28,92,58,122),(30,30,60,60)])
S_['potE']=matte('potE',8,hint=[(22,82,66,112),(30,30,60,60)])
S_['potC']=matte('potC',8,hint=[(8,56,28,80),(36,56,54,80)])
S_['treeA']=matte('treeA',8,hint=[(38,124,64,150)])
def rectspr(k):
    x0,y0,x1,y1=FRONT[k];c=im[y0:y1,x0:x1];return np.dstack([c,np.full(c.shape[:2],255,np.uint8)])
for k in ['awA','awC','awE','sgB','sgD','sgE','noC','noD','shelf','case','fruit','ac','menu']:S_[k]=rectspr(k)
for k in ['laB','laC']:
    s=rectspr(k);S_[k]=s
np.save('/tmp/atlas/spr.npy',S_,allow_pickle=True);np.save('/tmp/atlas/base.npy',base)
import cv2,numpy as np,json
from PIL import Image,ImageDraw,ImageFont
P=cv2.imread(S+'props.png',cv2.IMREAD_UNCHANGED)
# ---- walls: fill with real wall, mirrored, not smears
def tile(src,h,w,f=1.,grad=.25):
    x0,y0,x1,y1=src;c=im[y0:y1,x0:x1];c=np.concatenate([c,c[:,::-1]],1);c=np.concatenate([c,c[::-1]],0);c=np.tile(c,(h//c.shape[0]+1,w//c.shape[1]+1,1))[:h,:w].astype(np.float32)
    return np.clip(c*f*np.linspace(1,1-grad,h)[:,None,None],0,255).astype(np.uint8)
def fill(k,src,f=1.,rect=None):
    x0,y0,x1,y1=rect or FRONT[k];x0=max(x0,0);t=tile(src,y1-y0,x1-x0,f);m=np.zeros((y1-y0,x1-x0),np.float32);m[3:-1,3:-3]=1;m=cv2.GaussianBlur(m,(0,0),1.6)[...,None];base[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-m)*1.+t*m).astype(np.uint8) if 0 else np.where(m>.02,t,base[y0:y1,x0:x1])
PL=(66,352,100,412);WD=(782,150,846,214);PC=(893,165,960,246)
base=im.copy()
fill('potA',PL,.92);fill('treeA',PL,.8);fill('potB',WD,.9);fill('potC2',PC,.62);fill('potC',WD,.8);fill('potD',WD,.75);fill('potE',WD,.8);fill('ac',WD,1.);fill('laB',WD,.8);fill('laC',WD,.8);fill('menu',PC,.7)
for k,c in [('awA',(20,26,34)),('awC',(16,20,34)),('awE',(20,26,34)),('sgB',(22,26,36)),('sgD',(60,78,104)),('sgE',(22,26,34)),('noC',(24,60,110)),('noD',(18,24,38))]:
    x0,y0,x1,y1=FRONT[k];g=np.linspace(.75,1.25,y1-y0)[:,None,None];base[y0:y1,x0:x1]=np.clip(np.array(c)*g,0,255)
for k in ['shelf','case','fruit']:
    x0,y0,x1,y1=FRONT[k];w=np.repeat(im[y0-5:y0-2,x0:x1].mean(0,keepdims=True),y1-y0,0);base[y0:y1,x0:x1]=(cv2.GaussianBlur(w.astype(np.uint8),(0,0),1.5)*np.linspace(.7,.3,y1-y0)[:,None,None]).astype(np.uint8)
SH={'A':(20,48,372,508),'B':(457,90,853,508),'C':(886,76,1296,508),'D':(1294,138,1674,508),'E':(1679,192,1988,510)}
# ---- plants: leaves by colour, pots by outline
def plant(rect,pot,pink=False,ell=None):
    x0,y0,x1,y1=rect;c=im[y0:y1,x0:x1].copy();h,w=c.shape[:2];hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).astype(int);H,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    m=(H>=20)&(H<80)&(s>85)&(v>50)
    if pink:m=((H>150)|(H<9))&(s>30)&(s<150)&(v>105)|m&(v>70)
    if pink=='blue':m=m|((H>95)&(H<165)&(v>70)&(s>25))
    m=m.astype(np.uint8)*255
    if ell:
        e=np.zeros((h,w),np.uint8);cv2.ellipse(e,(ell[0]-x0,ell[1]-y0),(ell[2],ell[3]),0,0,360,255,-1);m&=e
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)));n,l,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        if st[i,4]<14:m[l==i]=0
    cv2.fillPoly(m,[np.array([(a-x0,b-y0) for a,b in pot])],255);a=cv2.GaussianBlur(m,(0,0),.6)
    f=cv2.inpaint(c,(a<150).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);c[a<150]=f[a<150];return np.dstack([c,a])
sp={}
sp['hyd']=plant((34,434,106,516),[(52,486),(88,486),(82,514),(58,514)],'blue',(70,470,36,36))
sp['bush']=plant((786,410,856,516),[(801,487),(839,487),(831,513),(809,513)],False,(820,450,34,40))
_=plant((1300,392,1390,517),[(1326,482),(1336,478),(1361,478),(1369,484),(1366,498),(1358,515),(1337,515),(1328,498)],True,(1346,440,46,48))
sp['oak']=plant((1640,400,1728,517),[(1663,484),(1672,479),(1694,479),(1702,484),(1699,500),(1691,516),(1674,516),(1665,500)],False,(1682,442,40,42))
sp['tall']=plant((350,368,424,517),[(379,487),(417,487),(409,515),(387,515)],False,(396,430,34,62))
sp['leaf']=plant((452,138,592,300),[(0,0),(1,0),(1,1)],False,(520,215,72,80))
sp['ivy']=plant((2005,180,2095,500),[(2005,498),(2006,498),(2006,499)],'blue',(2052,360,44,170))
for k in ['awA','awE','noC','noD','shelf','case','fruit','ac','menu']:sp[k]=rectspr(k)
FRONT['laB']=(476,343,526,428);FRONT['laC']=(1219,344,1267,428)
for k in ['laB','laC']:sp[k]=rectspr(k)
FRONT['walk']=(1000,508,1256,546);sp['walk']=rectspr('walk')
FRONT['tile']=(80,60,330,104);sp['tile']=rectspr('tile')
# ---- skyline
def bld(rect,poly):
    x0,y0,x1,y1=rect;c=im[y0:y1,x0:x1].copy();a=np.zeros(c.shape[:2],np.uint8);cv2.fillPoly(a,[np.array([(p-x0,q-y0) for p,q in poly])],255,cv2.LINE_AA);f=cv2.inpaint(c,(a<200).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);c[a<200]=f[a<200];return np.dstack([c,a])
sp['b1']=bld((1352,16,1430,140),[(1357,24),(1361,24),(1361,21),(1390,20),(1392,24),(1395,20),(1421,20),(1422,40),(1424,90),(1427,139),(1354,139),(1356,90)])
sp['b2']=bld((1466,66,1558,140),[(1469,72),(1504,69),(1524,69),(1555,77),(1555,139),(1469,139)])
sp['b3']=bld((1636,74,1714,176),[(1640,175),(1640,145),(1648,118),(1662,98),(1684,80),(1700,76),(1711,90),(1711,175)])
sp['b4']=bld((1761,130,1848,192),[(1764,138),(1800,132),(1844,139),(1844,191),(1764,191)])
# ---- props
def prop(x0,y0,x1,y1,s):
    c=P[y0:y1,x0:x1];c=cv2.resize(c,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);a=c[...,3];b=c[...,:3].copy();f=cv2.inpaint(b,(a<235).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);b[a<235]=f[a<235];return np.dstack([b,a])
def solid(s):s=s.copy();s[...,3]=255;return s
sp['cone']=solid(prop(138,28,412,482,.6));sp['bin']=solid(prop(1114,536,1442,998,.6));sp['truck']=solid(prop(12,606,514,910,1.))
sp['vtop']=solid(prop(618,36,854,272,1.));sp['vcol']=solid(prop(864,24,926,300,1.));sp['vslot']=solid(prop(668,342,838,391,.7));sp['bask']=solid(prop(1408,132,1510,220,.8));sp['seat']=solid(prop(1176,166,1256,204,.8))
q=np.float32([[667,563],[841,563],[803,902],[621,890]]);W,Hh=230,400;M=cv2.getPerspectiveTransform(np.float32([[650,541],[866,538],[822,1008],[591,990]]),np.float32([[0,0],[W,0],[W,Hh],[0,Hh]]));w_=cv2.warpPerspective(P[...,:3],M,(W,Hh),flags=cv2.INTER_AREA);sp['cafe']=np.dstack([w_,np.full((Hh,W),255,np.uint8)])[4:372,3:-3]
sp['wood']=np.dstack([cv2.resize(P[640:960,872:902,:3][:, :],(40,200)),np.full((200,40),255,np.uint8)])
# ---- more shops: the same cloth and boards, other names
F='/tmp/fonts/YujiBoku-Regular.ttf'
def blankrow(k,x0,x1):
    a,b,c,d=FRONT[k];t=im[b:d,x0:x1];t=np.concatenate([t,t[:,::-1]],1);w=c-a;t=np.tile(t,(1,w//t.shape[1]+2,1))[:,:w].copy();lo=cv2.GaussianBlur(im[b:d,a:c],(0,0),1);t[:,:9]=im[b:d,a:a+9];t[:,-9:]=im[b:d,c-9:c];return t
def hue(img,c):
    g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY).astype(np.float32);g/=np.median(g);return np.clip(np.array(c[::-1],np.float32)*g[...,None],0,255).astype(np.uint8)
def text(img,t,col,box,shadow=True):
    p=Image.fromarray(cv2.cvtColor(img,cv2.COLOR_BGR2RGB));d=ImageDraw.Draw(p);x0,y0,x1,y1=box;s=200
    while s>8:
        f=ImageFont.truetype(F,s);b=d.textbbox((0,0),t,font=f)
        if b[2]-b[0]<=x1-x0 and b[3]-b[1]<=y1-y0:break
        s-=1
    x=(x0+x1-(b[2]-b[0]))/2-b[0];y=(y0+y1-(b[3]-b[1]))/2-b[1]
    if shadow:d.text((x+1,y+1.5),t,font=f,fill=(0,0,0))
    d.text((x,y),t,font=f,fill=col,stroke_width=1,stroke_fill=col);o=cv2.cvtColor(np.array(p),cv2.COLOR_RGB2BGR);return cv2.addWeighted(o,.93,cv2.GaussianBlur(o,(0,0),.8),.07,0)
awn=blankrow('awC',900,985);AW=[('横浜ラーメン',None),('餃子 大きめ',(150,40,24)),('喫茶 ひるね',(96,60,36)),('居酒屋 帰さない',(26,40,78)),('中華 まだある',(176,96,22)),('銭湯 ぬるめ',(24,74,104)),('カレー 甘口のみ',(150,110,24)),('金物 たぶん有る',(30,78,56)),('パン 朝は無い',(170,80,60))]
for i,(t,c) in enumerate(AW):
    a,b,x,d=FRONT['awC'];s=im[b:d,a:x] if c is None else text(hue(awn,c),t,(246,238,220),(60,18,x-a-60,60));sp[f'aw{i}']=np.dstack([s,np.full(s.shape[:2],255,np.uint8)])
def board(k,x0,x1,t,col,c=None):
    a,b,x,d=FRONT[k];s=im[b:d,a:x].copy();t0=im[b+9:d-10,x0:x1];t0=np.concatenate([t0,t0[:,::-1]],1);w=x-a-18;t0=np.tile(t0,(1,w//t0.shape[1]+2,1))[:,:w];t0=cv2.GaussianBlur(t0,(9,1),0);s[9:d-b-10,9:9+w]=t0
    if c:s=hue(s,c)
    return text(s,t,col,(22,11,x-a-22,d-b-11),False)
BD=[('sgB',None,None,0,0),('sgD',None,None,0,0),('sgE',None,None,0,0),('sgB','そば 無口',(30,18,10),574,583,(206,140,78)),('sgB','古道具 言い値',(30,18,10),574,583,(206,140,78)),('sgD','立呑み 座れます',(24,18,14),1394,1403),('sgD','豆腐 かため',(30,50,90),1394,1403),('sgE','八百屋 気分',(30,90,50),1732,1742),('sgE','質屋 ないしょ',(30,24,20),1732,1742),('sgB','おでん 冬だけ',(30,18,10),574,583,(206,140,78)),('sgE','花屋 雨天決行',(150,40,70),1732,1742),('sgD','畳 い草の香り',(40,70,40),1394,1403)]
for i,(k,t,c,x0,x1,*hc) in enumerate(BD):
    s=rectspr(k)[...,:3] if t is None else board(k,x0,x1,t,c,hc[0] if hc else None);sp[f'sg{i}']=np.dstack([s,np.full(s.shape[:2],255,np.uint8)])
# vertical blades that face the runner
VB=[('もつ焼',(178,30,22),(255,240,214)),('質',(24,60,120),(255,255,255)),('酒',(28,84,60),(250,244,220)),('ゆ',(20,58,110),(255,250,240)),('ラーメン',(196,132,20),(60,14,8)),('スナック 朝',(110,30,90),(255,220,240)),('薬',(20,120,80),(255,255,255)),('古本',(120,70,30),(255,240,210))]
for i,(t,c,k) in enumerate(VB):
    w,h=72,200;g=np.full((h,w,3),c[::-1],np.uint8);n=np.random.default_rng(i).normal(0,5,(h,w,1));g=np.clip(g*(.86+.2*np.linspace(1,0,h)[:,None,None])+cv2.GaussianBlur(n.astype(np.float32),(0,0),1.2)[...,None]*2,0,255).astype(np.uint8);cv2.rectangle(g,(3,3),(w-4,h-4),k[::-1],1,cv2.LINE_AA);p=Image.fromarray(g[...,::-1]);d=ImageDraw.Draw(p);T_=t.replace(' ','');s=min(58,int(178/len(T_)));f=ImageFont.truetype(F,s)
    for j,ch in enumerate(T_):
        ch2={'ー':'｜'}.get(ch,ch);b=d.textbbox((0,0),ch2,font=f);step=184/len(T_);d.text(((w-(b[2]-b[0]))/2-b[0],8+step*(j+.5)-(b[3]-b[1])/2-b[1]),ch2,font=f,fill=k,stroke_width=1,stroke_fill=k)
    sp[f'vb{i}']=np.dstack([np.array(p)[...,::-1],np.full((h,w),255,np.uint8)])
# blossom cluster, drawn here
rs=np.random.default_rng(4);bl=Image.new('RGBA',(300,300),(0,0,0,0));bd=ImageDraw.Draw(bl)
for i in range(330):
    a=rs.uniform(0,6.28);r=138*rs.uniform(0,1)**.6;x=150+np.cos(a)*r;y=150+np.sin(a)*r*.92;R=rs.uniform(7,13);k=rs.uniform(.72,1.0)*(1-.18*(y-60)/240);tilt=rs.uniform(.55,1);rot=rs.uniform(0,6.28);base_=np.array([252,206,220]) if rs.random()<.7 else np.array([255,232,238])
    if i%9==0:
        bd.line([(150+np.cos(a)*r*.3,150+np.sin(a)*r*.3),(x,y)],fill=(84,58,50,255),width=2)
    for j in range(5):
        t=rot+j*1.2566;px=x+np.cos(t)*R*.58;py=y+np.sin(t)*R*.58*tilt;c=tuple(int(v) for v in np.clip(base_*k*rs.uniform(.94,1.05),0,255));bd.ellipse([px-R*.5,py-R*.5*tilt,px+R*.5,py+R*.5*tilt],fill=c+(255,))
    bd.ellipse([x-R*.2,y-R*.2,x+R*.2,y+R*.2],fill=(214,96,128,255))
bl=bl.resize((150,150),Image.LANCZOS);sk=cv2.cvtColor(np.array(bl),cv2.COLOR_RGBA2BGRA);f_=cv2.inpaint(sk[...,:3],(sk[...,3]<150).astype(np.uint8)*255,3,cv2.INPAINT_TELEA);sk[...,:3][sk[...,3]<150]=f_[sk[...,3]<150];sp['sakura']=sk
sp['pole']=np.dstack([cv2.inpaint(im[0:520,424:455],(lambda m:m)(np.zeros((520,31),np.uint8)),1,cv2.INPAINT_TELEA),np.full((520,31),255,np.uint8)])
sp['white']=np.full((24,24,4),255,np.uint8)
# ---- pack
items=[('S'+k,np.dstack([base[r[1]:r[3],r[0]:r[2]],np.full((r[3]-r[1],r[2]-r[0]),255,np.uint8)])) for k,r in SH.items()]+sorted(sp.items(),key=lambda a:-a[1].shape[0])
G=5;AWD=2048;X=Y=G;rh=0;pos={}
for k,s in items:
    h,w=s.shape[:2]
    if X+w+G>AWD:X=G;Y+=rh+2*G;rh=0
    pos[k]=(X,Y,w,h);X+=w+2*G;rh=max(rh,h)
AH=Y+rh+G;A=np.zeros((AH,AWD,4),np.uint8)
for k,s in items:
    x,y,w,h=pos[k];A[y-G:y+h+G,x-G:x+w+G]=cv2.copyMakeBorder(s,G,G,G,G,cv2.BORDER_REPLICATE)
print('atlas',AWD,AH)
im_=Image.fromarray(cv2.cvtColor(A,cv2.COLOR_BGRA2RGBA));im_.save('/tmp/atlas/atlas.png');import os
os.makedirs('sanpo',exist_ok=True)
for q_ in (72,80):
    im_.save(f'/tmp/atlas/a{q_}.webp',quality=q_,method=6,alpha_quality=70);print(q_,os.path.getsize(f'/tmp/atlas/a{q_}.webp'))
json.dump({'w':AWD,'h':AH,'r':{k:list(v) for k,v in pos.items()},'s':{k:list(v) for k,v in SH.items()}},open('/tmp/atlas/atlas.json','w'))
bgc=np.full((AH,AWD,3),(150,90,60),np.uint8);al=A[...,3:]/255.;cv2.imwrite('/tmp/atlas/atlas.jpg',(A[...,:3]*al+bgc*(1-al)).astype(np.uint8))

import shutil;shutil.copy('/tmp/atlas/a80.webp','sanpo/atlas.webp');shutil.copy('/tmp/atlas/atlas.json','src/sanpo-atlas.json')
