# 台詞を音声にして、無線機の音にする／水の音／夜の曲
import sys,os,json,subprocess,numpy as np,pyopenjtalk
from scipy.signal import butter,sosfilt,resample_poly
sys.path.insert(0,os.path.dirname(__file__)); from lines import L
O='/home/claude/game/build/story/'; R=np.random.RandomState(3)
def bp(x,lo,hi,sr,o=3): return sosfilt(butter(o,[lo,hi],'band',fs=sr,output='sos'),x)
def mp3(x,sr,n,br): 
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(sr),'-ac','1','-i','-','-b:a',br,O+n+'.mp3'],stdin=subprocess.PIPE); p.communicate((np.clip(x,-1,1)*32000).astype('<i2').tobytes())
tot=0; meta={}
for k,(t,y) in L.items():
    x,sr=pyopenjtalk.tts(y,speed=.98,half_tone=-1.5); x=x/32768; nz=np.where(np.abs(x)>.012)[0]; x=x[max(0,nz[0]-1500):nz[-1]+3000]
    x=resample_poly(x,1,2); sr//=2
    # 金属の箱の中から鳴っているような短い響き
    y2=x.copy()
    for d,g in((.0023,.35),(.0051,-.25),(.0089,.18)): n=int(d*sr); y2[n:]+=g*x[:-n]
    y2=bp(y2,330,3300,sr); y2/=np.abs(y2).max()+1e-9; y2=np.tanh(y2*2.6)/np.tanh(2.6)
    env=np.convolve(np.abs(y2),np.ones(600)/600,'same'); n=len(y2); hiss=bp(R.normal(size=n+int(.42*sr)),600,3600,sr)*.028
    out=np.zeros(n+int(.42*sr)); a=int(.14*sr); out[a:a+n]=y2*.72; out+=hiss
    q=int(.05*sr); out[:q]+=bp(R.normal(size=q),900,3400,sr)*np.hanning(q)*.5; s=a+n+int(.07*sr); q=int(.13*sr); out[s:s+q]+=bp(R.normal(size=q),700,3400,sr)*np.linspace(1,0,q)**.5*.42; out[s+q:]*=0
    out=out[:s+q]; mp3(out,sr,'v_'+k,'32k'); meta[k]=[t,round(len(out)/sr,2)]; tot+=len(out)/sr
sr=24000
# 水が噴き出す音
n=int(3.2*sr); t=np.arange(n)/sr; x=bp(R.normal(size=n),500,5200,sr)*(np.minimum(t*30,1))*np.exp(-t*1.1); x+=bp(R.normal(size=n),120,500,sr)*.8*np.exp(-t*1.4)*(1+.4*np.sin(t*37+3*np.sin(t*9))); mp3(x/np.abs(x).max()*.8,sr,'water','40k')
# 夜の曲：弦をはじく音と、低い持続音（自作の旋律）
T=48; n=T*sr; m=np.zeros(n+sr*6)
def pluck(f,d,a):
    N=int(sr/f); b=R.uniform(-1,1,N); b=np.convolve(b,np.ones(5)/5,'same'); y=np.zeros(int(d*sr)); 
    for i in range(0,len(y),N):
        e=min(N,len(y)-i); y[i:i+e]=b[:e]; b=(b+np.roll(b,1))*.5*.9965
    return y*a*np.minimum(1,np.arange(len(y))/60)*np.linspace(1,0,len(y))**.3
A=110; sc=lambda s:A*2**(s/12)
mel=[(0,12,1),(1.5,15,.7),(3,19,.9),(5,17,.7),(6.5,15,.8),(9,12,.9),(12,10,.9),(13.5,12,.7),(15,15,.8),(18,14,.9),(21,7,.8),(24,12,1),(25.5,19,.8),(27,22,.9),(29,20,.7),(30.5,19,.8),(33,15,.9),(36,17,.9),(37.5,15,.6),(39,14,.7),(42,12,1)]
for t0,s,a in mel: y=pluck(sc(s),4.6,a*.5); i=int(t0*sr); m[i:i+len(y)]+=y; y=pluck(sc(s)*1.002,4.2,a*.22); i+=int(.19*sr); m[i:i+len(y)]+=y
for t0,s in((0,0),(6,-2),(12,-5),(18,-5),(24,0),(30,-4),(36,-2),(42,-5)):
    d=int(7.2*sr); tt=np.arange(d)/sr; e=np.sin(np.pi*np.minimum(1,tt/7.2))**1.3; y=sum(np.sin(2*np.pi*sc(s)*h*tt+3*np.sin(tt*.7+h))/h**1.6 for h in(1,1.5,2,3))*e*.10; i=int(t0*sr); m[i:i+d]+=y
rv=m.copy()
for d,g in((.043,.4),(.071,.35),(.113,.3),(.171,.25),(.257,.2),(.391,.15)): k=int(d*sr); rv[k:]+=g*m[:-k]
rv[:6*sr]+=rv[n:n+6*sr]; rv=rv[:n]; rv=sosfilt(butter(2,5200,'low',fs=sr,output='sos'),rv); mp3(rv/np.abs(rv).max()*.75,sr,'music','56k')
json.dump(meta,open(O+'lines.json','w'),ensure_ascii=False,separators=(',',':')); print(len(L),'本',round(tot),'秒'); os.system(f'du -ch {O}*.mp3 | tail -1')
