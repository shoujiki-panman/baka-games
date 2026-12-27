import numpy as np,subprocess,os
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100; A='/home/claude/game/assets/'; rng=np.random.default_rng(2)
def N(t): return rng.standard_normal(int(t*SR))
def T(t): return np.arange(int(t*SR))/SR
def bp(x,lo,hi,o=2): 
    if lo<=0: s=butter(o,hi/(SR/2),'low',output='sos')
    elif hi>=SR/2: s=butter(o,lo/(SR/2),'high',output='sos')
    else: s=butter(o,[lo/(SR/2),hi/(SR/2)],'band',output='sos')
    return sosfilt(s,x)
def env(n,a,d): t=np.arange(n)/SR; return np.minimum(t/a,1)*np.exp(-t/d)
def add(b,x,at,g=1): i=int(at*SR); n=min(len(x),len(b)-i); b[i:i+n]+=x[:n]*g
def save(n,x,g=.9,q='64k'):
    x=x/np.max(np.abs(x))*g; f=int(.004*SR); x[:20]*=np.linspace(0,1,20); x[-f:]*=np.linspace(1,0,f); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',q,A+n+'.mp3'],input=x.astype(np.float32).tobytes(),check=True)
def sweep(t,f0,f1,d): x=T(t); f=f1+(f0-f1)*np.exp(-x/d); return np.sin(2*np.pi*np.cumsum(f)/SR)
L=2.8; b=np.zeros(int(L*SR))
add(b,N(.05)*env(int(.05*SR),.0004,.006),0,1.6); add(b,bp(N(.35),300,5200)*env(int(.35*SR),.001,.045),0,2.2); add(b,np.tanh(sweep(.5,190,42,.045)*2)*env(int(.5*SR),.001,.13),0,1.15); add(b,bp(N(.7),30,240)*env(int(.7*SR),.002,.16),0.004,3.2)
dry=b[:int(.4*SR)].copy(); 
for at,g,hi in ((.21,.20,2200),(.37,.15,1600),(.58,.13,1100),(.86,.09,800),(1.2,.06,600)): add(b,bp(dry,60,hi),at,g)
add(b,bp(N(2.6),80,900)*env(int(2.6*SR),.03,.55),.05,.55); save('shot',np.tanh(b*1.3),.97,'96k')
# bolt
b=np.zeros(int(1.05*SR))
def click(f,d,g=1): t=T(.12); x=sum(np.sin(2*np.pi*f*r*t+rng.random()*6)*np.exp(-t/(d/r)) for r in(1,1.71,2.43,3.6)); return (x*.4+bp(N(.12),1500,9000)*np.exp(-t/.006))*g
for at,f,g in((.03,2300,.7),(.10,1700,.9),(.33,1500,1.0),(.62,1900,.8),(.72,2500,1.0),(.80,1300,.6)): add(b,click(f,.02),at,g)
add(b,bp(N(.2),1200,5200)*np.hanning(int(.2*SR)),.12,.28); add(b,bp(N(.22),1000,4600)*np.hanning(int(.22*SR)),.42,.28); save('bolt',b,.6)
b=np.zeros(int(1.6*SR)); [add(b,click(f,.025),at,g) for at,f,g in((.05,1500,.8),(.42,900,.6),(.95,1100,1.),(1.02,1900,.8),(1.38,1600,.9))]; add(b,bp(N(.4),500,3000)*np.hanning(int(.4*SR)),.5,.2); save('reload',b,.6)
# impacts
save('sand',bp(N(.45),250,3200)*env(int(.45*SR),.002,.07)+.6*bp(N(.45),60,260)*env(int(.45*SR),.002,.05)*2,.7)
t=T(.7); m=sum(np.sin(2*np.pi*f*t)*np.exp(-t/d)*g for f,d,g in((830,.16,1),(1390,.12,.8),(2210,.09,.7),(3170,.06,.6),(4630,.04,.5),(290,.09,1.1))); save('metal',m+2.2*bp(N(.7),900,8000)*env(int(.7*SR),.0005,.012)+bp(N(.7),80,400)*env(int(.7*SR),.001,.05)*2,.8)
save('body',np.tanh(sweep(.35,150,60,.03)*1.4)*env(int(.35*SR),.001,.06)+bp(N(.35),200,1500)*env(int(.35*SR),.001,.022)*1.6,.8)
# explosion
L=4.2; b=np.zeros(int(L*SR)); add(b,np.tanh(sweep(1.6,85,24,.16)*2.4)*env(int(1.6*SR),.003,.45),0,1.3); add(b,bp(N(4),25,190)*env(int(4*SR),.006,.85),0,4.2); add(b,bp(N(3),150,1400)*env(int(3*SR),.003,.28),0,1.3); add(b,N(.06)*env(int(.06*SR),.0006,.012),0,1.0); cr=bp(N(4),300,2600)*(rng.random(int(4*SR))>.9985).astype(float); add(b,fftconvolve(cr*18,np.exp(-T(.05)/.008))[:int(4*SR)]*np.exp(-T(4)/1.3),.2,.30); save('boom',np.tanh(b*1.2),.97,'96k')
# engine loop 3s
t=T(3); f=36; w=.0; e=sum(np.sin(2*np.pi*f*k*t+rng.random()*6+.25*np.sin(2*np.pi*(f/2)*t))*a for k,a in((1,1),(2,.9),(3,.55),(4,.5),(5,.25),(6,.33),(8,.2),(11,.1))); fn=np.fft.rfft(N(3)); fr=np.fft.rfftfreq(3*SR,1/SR); nz=np.fft.irfft(fn*np.exp(-((np.log(fr+1)-np.log(420))/1.0)**2),3*SR); nz/=nz.std(); save('engine',e+nz*.55*(1+.5*np.sin(2*np.pi*f*t)),.7)
# wind loop 8s (periodic)
n=8*SR; fr=np.fft.rfftfreq(n,1/SR); t=np.arange(n)/SR
def per(c,wd): z=np.fft.irfft(np.fft.rfft(rng.standard_normal(n))*np.exp(-((np.log(fr+1)-np.log(c))/wd)**2),n); return z/z.std()
w=per(260,.8)*(.55+.3*np.sin(2*np.pi*t/8)+.2*np.sin(2*np.pi*3*t/8+1))+per(900,.35)*.18*(1+np.sin(2*np.pi*2*t/8+2)); save('wind',w,.6)
b=np.zeros(int(.9*SR)); add(b,N(.03)*env(int(.03*SR),.0003,.005),0,1.2); add(b,bp(N(.3),500,3800)*env(int(.3*SR),.0006,.022),0,2); add(b,bp(N(.8),90,700)*env(int(.8*SR),.002,.13),0,1.6); save('eshot',b,.8)
t=T(.5); sw=np.sin(2*np.pi*np.cumsum(3200*np.exp(-t*3.2)+500)/SR)*np.exp(-((t-.10)/.09)**2)*.25; b=sw+bp(N(.5),1800,7000)*np.exp(-((t-.09)/.06)**2)*.9; add(b,N(.02)*env(int(.02*SR),.0002,.003),.085,1.5); save('whiz',b,.8)
t=T(.8); save('hurt',np.tanh(sweep(.8,120,38,.06)*2)*env(int(.8*SR),.001,.12)+bp(N(.8),200,1800)*env(int(.8*SR),.001,.04)+.10*np.sin(2*np.pi*3400*t)*np.exp(-t/.4),.9)
t=T(.5); save('cloth',bp(N(.5),600,5200)*(np.hanning(int(.5*SR))**2)*(1+.6*np.sin(2*np.pi*17*t))+.5*bp(N(.5),150,600)*np.hanning(int(.5*SR)),.45)
t=T(1.1); save('breath',bp(N(1.1),700,3600)*np.sin(np.pi*np.clip(t/1.1,0,1))**1.6,.35)
t=T(.5); save('heart',(np.sin(2*np.pi*52*t)*np.exp(-((t-.05)/.04)**2)+.7*np.sin(2*np.pi*46*t)*np.exp(-((t-.25)/.045)**2)),.8)
print(sum(os.path.getsize(A+f) for f in os.listdir(A) if f.endswith('mp3'))//1024,'KB')
