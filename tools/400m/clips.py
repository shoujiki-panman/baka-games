import subprocess,json,numpy as np
from scipy.spatial.transform import Rotation as R, Slerp
G='/home/claude/cmu'; A='/home/claude/game/assets/'
B=['Hips','Spine','Chest','Neck','Head','LClav','LArm','LFore','LHand','RClav','RArm','RFore','RHand','LUp','LLeg','LFoot','RUp','RLeg','RFoot']
PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17]
BV=['Hips','LowerBack','Spine1','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot']
J=json.load(open(A+'joints.json')); JP=np.array([J[b] for b in B])
def bvh(path):
    t=subprocess.run(['git','-C',G,'show','HEAD:'+path],capture_output=True,text=True).stdout.split('\n'); names=[];par=[];off=[];ch=[];st=[];i=0
    while not t[i].startswith('MOTION'):
        l=t[i].split()
        if l and l[0] in('ROOT','JOINT'): names.append(l[1]);par.append(st[-1] if st else -1);cur=len(names)-1;off.append(None);ch.append([])
        elif l and l[0]=='End': cur=-9
        elif l and l[0]=='{': st.append(cur)
        elif l and l[0]=='}': st.pop()
        elif l and l[0]=='OFFSET' and cur>=0: off[cur]=[float(x) for x in l[1:]]
        elif l and l[0]=='CHANNELS': ch[cur]=l[2:]
        i+=1
    n=int(t[i+1].split()[1]); M=np.array([[float(x) for x in r.split()] for r in t[i+3:i+3+n]]); return names,par,np.array(off),ch,M
def al(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;s=np.linalg.norm(v)
    return R.identity() if s<1e-6 else R.from_rotvec(v/s*np.arctan2(s,c))
def clip(path,name,lo,hi,f0):
    n,pa,off,ch,M=bvh(path); M=M[1:]; T=len(M); glo=[None]*len(n); k=0; hip=None
    for j in range(len(n)):
        c=ch[j]; d=M[:,k:k+len(c)]; k+=len(c)
        if len(c)==6: hip=d[:,:3]*.056444; d=d[:,3:]
        r=R.from_euler('ZYX',d,degrees=True); glo[j]=r if pa[j]<0 else glo[pa[j]]*r
    child={6:'LeftForeArm',7:'LeftHand',10:'RightForeArm',11:'RightHand',13:'LeftLeg',14:'LeftFoot',16:'RightLeg',17:'RightFoot'}; ch2={6:7,7:8,10:11,11:12,13:14,14:15,16:17,17:18}
    gl=np.zeros((T,19,4))
    for b in range(19):
        a=R.identity()
        if b in child: a=al(JP[ch2[b]]-JP[b],off[n.index(child[b])])
        if b in(15,18): a=al(np.array(J['tip']['LToe'])*([1,1,1] if b==15 else [-1,1,1])-JP[b],off[n.index('LeftToeBase' if b==15 else 'RightToeBase')])
        if b in(8,12): a=al(JP[b]-JP[b-1],off[n.index('LeftHand' if b==8 else 'RightHand')])
        gl[:,b]=(glo[n.index(BV[b])]*a).as_quat()
    # find cycle
    best=None
    feat=np.concatenate([R.from_quat(gl[:,b]).apply([0,1,0]) for b in(13,14,16,17,6,10)],1)
    for L in range(lo,hi):
        for s in range(f0,T-L-6,3):
            e=np.abs(feat[s:s+5]-feat[s+L:s+L+5]).mean()
            if best is None or e<best[0]: best=(e,s,L)
    e,s,L=best; N=24; out=np.zeros((N,19,4)); hp=np.zeros((N,3)); sp=(hip[s+L]-hip[s]); print(name,'err',round(e,4),'start',s,'len',L,'speed',sp/(L/120))
    Rf=al(np.array([sp[0],0,sp[2]]),np.array([0,0,1.]))
    ts=s+np.arange(N)*L/N
    loc=[]
    for b in range(19):
        q=R.from_quat(gl[:,b]); q=Rf*q; sl=Slerp(np.arange(T),q); a=sl(ts); bl=8
        gl2=a.as_quat()
        # blend the last quarter toward the start for a clean loop
        w=np.clip((np.arange(N)-(N-6))/6,0,1); pre=np.clip(ts-L,0,T-1); a2=sl(pre).as_quat(); sg=np.sign((gl2*a2).sum(1,keepdims=True)); gl2=gl2*(1-w[:,None])+a2*sg*w[:,None] if s>=L*.3 else gl2
        out[:,b]=gl2/np.linalg.norm(gl2,axis=1,keepdims=True)
    lq=np.zeros_like(out)
    for b in range(19): q=R.from_quat(out[:,b]); lq[:,b]=(q if PAR[b]<0 else R.from_quat(out[:,PAR[b]]).inv()*q).as_quat()
    y=np.interp(ts,np.arange(T),hip[:,1]); yb=hip[s:s+L,1]
    # plant feet: hip height from FK so that the lowest foot touches the ground
    hh=np.zeros(N)
    for i in range(N):
        pos=np.zeros((19,3)); 
        for b in range(1,19): pos[b]=pos[PAR[b]]+R.from_quat(out[i,PAR[b]]).apply(JP[b]-JP[PAR[b]])
        toe=[pos[b]+R.from_quat(out[i,b]).apply(np.array([0,-.072,o])) for b in(15,18) for o in(-.05,.15)]; hh[i]=-min(p[1] for p in toe)
    air=y-yb.min(); hh=np.maximum(np.minimum(hh,np.median(hh)+.05),0)*0+ (np.min(hh)+air*.9); 
    for b in range(19):
        for i in range(1,N):
            if (lq[i,b]*lq[i-1,b]).sum()<0: lq[i,b]*=-1
    return dict(n=N,dur=L/120,speed=float(np.linalg.norm(sp)/(L/120)),q=np.round(lq,4).reshape(N,-1).tolist(),y=np.round(hh,4).tolist())
C=dict(run=clip('data/009/09_01.bvh','run',70,110,5),jog=clip('data/035/35_17.bvh','jog',76,120,5),walk=clip('data/035/35_01.bvh','walk',100,160,5))
json.dump(dict(bones=B,par=PAR,joints=JP.tolist(),tip=J['tip'],clips=C),open(A+'rig.json','w'),separators=(',',':')); import os; print(os.path.getsize(A+'rig.json')//1024,'KB')
