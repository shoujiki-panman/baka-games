import bpy,numpy as np,sys,json,subprocess
from mathutils import Vector
from mathutils.bvhtree import BVHTree
B=['Hips','Spine','Chest','Neck','Head','LClav','LArm','LFore','LHand','RClav','RArm','RFore','RHand','LUp','LLeg','LFoot','RUp','RLeg','RFoot']
def rd(fn):
    b=open(fn,'rb').read(); nv,ni=np.frombuffer(b,np.uint32,2); v=np.frombuffer(b,np.float32,nv*9,8).reshape(-1,9).copy(); i=np.frombuffer(b,np.uint32,ni,8+nv*36).reshape(-1,3).copy(); return v,i
def rig(n,**w):
    W=np.zeros((n,19)); 
    for k,x in w.items(): W[:,B.index(k)]=x
    return W
out,body,tris=sys.argv[1],sys.argv[2],int(sys.argv[3]); gear=[int(x) for x in sys.argv[4].split(',')]; gh='ghillie' in sys.argv
d=np.load(body); P,N,F,M,W=[d['P']],[d['N']],[d['F']],[d['M']],[d['W']]; off=len(P[0]); 
cut=1.675 if any(g in(10,11,13) for g in gear) else 1.668
f0=F[0]; keep=~((M[0][f0]==4).all(1)&(P[0][f0][:,:,1].min(1)>cut)&~((P[0][f0][:,:,2].min(1)>.10)&(P[0][f0][:,:,1].max(1)<1.70))); F[0]=f0[keep]
def add(v,i,Wt):
    global off
    P.append(v[:,:3]);N.append(v[:,3:6]);F.append(i+off);M.append(v[:,8]);W.append(Wt);off+=len(v)
for g in gear:
    v,i=rd(f'/home/claude/game/raw/g{g}.m')
    if g==0:
        y=v[:,1]; t=np.clip((y-.10)/.06,0,1); wt=rig(len(v)); wt[:,B.index('LFoot')]=1-t; wt[:,B.index('LLeg')]=t; add(v,i,wt)
        u=v.copy(); u[:,0]*=-1; u[:,3]*=-1; wt=rig(len(v)); wt[:,B.index('RFoot')]=1-t; wt[:,B.index('RLeg')]=t; add(u,i[:,::-1],wt)
    elif g in(10,11,13): add(v,i,rig(len(v),Head=1))
    elif g==12: t=np.clip((v[:,1]-1.54)/.05,0,1); wt=rig(len(v)); wt[:,4]=t; wt[:,3]=1-t; add(v,i,wt)
    elif g==4: add(v,i,rig(len(v),Hips=1))
    elif g in(1,2,5): t=np.clip((v[:,1]-1.05)/.16,0,1); wt=rig(len(v)); wt[:,2]=t; wt[:,1]=1-t; add(v,i,wt)
    elif g==3: y=v[:,1]; t=np.clip((y-1.02)/.16,0,1); wt=rig(len(v)); wt[:,2]=t; wt[:,1]=1-t; lo=y<1.0; wt[lo]=0; wt[lo,0]=1; add(v,i,wt)
P=np.concatenate(P);N=np.concatenate(N);F=np.concatenate(F);M=np.concatenate(M);W=np.concatenate(W)
def raw(fn,P,N,A,E,M,W,F):
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=np.maximum(w.sum(1,keepdims=True),1e-6); a=np.concatenate([P,N,A[:,None],E[:,None],M[:,None],o,w],1).astype(np.float32); open(fn,'wb').write(np.array([len(P),F.size],np.uint32).tobytes()+a.tobytes()+F.astype(np.uint32).tobytes())
raw('/tmp/as.raw',P,N,np.ones(len(P)),np.full(len(P),.5),M,W,F)
js="""import fs from 'fs';import {MeshoptSimplifier as S} from '/home/claude/game/node_modules/meshoptimizer/index.js';await S.ready;const b=fs.readFileSync('/tmp/as.raw');const nv=b.readUInt32LE(0),ni=b.readUInt32LE(4);const f=new Float32Array(b.buffer.slice(b.byteOffset+8,b.byteOffset+8+nv*68));const ix=new Uint32Array(b.buffer.slice(b.byteOffset+8+nv*68,b.byteOffset+8+nv*68+ni*4));const p=new Float32Array(nv*3),a=new Float32Array(nv*4);for(let i=0;i<nv;i++){for(let k=0;k<3;k++){p[i*3+k]=f[i*17+k];a[i*4+k]=f[i*17+3+k];}a[i*4+3]=f[i*17+8];}
const [r,e]=S.simplifyWithAttributes(ix,p,3,a,4,[.25,.25,.25,1.0],null,Math.min(ni,+process.argv[2]*3),1,['Prune']);const m=new Int32Array(nv).fill(-1);let n=0;const u=[];for(const i of r)if(m[i]<0){m[i]=n++;u.push(i);}const o=Buffer.alloc(8+n*68+r.length*4);o.writeUInt32LE(n,0);o.writeUInt32LE(r.length,4);u.forEach((i,j)=>{for(let k=0;k<17;k++)o.writeFloatLE(f[i*17+k],8+j*68+k*4);});r.forEach((i,j)=>o.writeUInt32LE(m[i],8+n*68+j*4));fs.writeFileSync('/tmp/as2.raw',o);console.log('verts',n,'tris',r.length/3,'err',e);"""
open('/tmp/simp.mjs','w').write(js); print(subprocess.run(['node','/tmp/simp.mjs',str(tris)],capture_output=True,text=True).stdout.strip())
b=open('/tmp/as2.raw','rb').read(); nv,ni=np.frombuffer(b,np.uint32,2); v=np.frombuffer(b,np.float32,nv*17,8).reshape(-1,17).copy(); F=np.frombuffer(b,np.uint32,ni,8+nv*68).reshape(-1,3).copy()
bv=BVHTree.FromPolygons([tuple(map(float,x)) for x in v[:,:3]],[tuple(map(int,x)) for x in F]); rng=np.random.default_rng(1)
dirs=rng.normal(size=(64,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
for i in range(nv):
    n=Vector(v[i,3:6].tolist()); 
    if n.length<1e-3: n=Vector((0,1,0))
    n.normalize(); o=Vector(v[i,:3].tolist())+n*.006; s=0;t=0
    for dd in dirs[(i*7)%32:(i*7)%32+26]:
        q=Vector(dd.tolist()); 
        if q.dot(n)<0: q=-q
        c=q.dot(n)
        if c<.12: continue
        h=bv.ray_cast(o,q,.45); t+=c; s+=c*(1 if h[0] is None else min(1,(h[3]/.45))**.8)
    v[i,6]=s/max(t,1e-3)
if gh:
    # ghillie strips: shoulders, upper back, head, pack, upper arms
    rng=np.random.default_rng(7); J=json.loads(str(d['joints'])); cand=[]; Pn=v[:,:3]; Nn=v[:,3:6]
    m=(Pn[:,1]>1.22)&(Nn[:,2]<.55)&(np.abs(Pn[:,0])<.36)&(v[:,8]!=4); idx=np.nonzero(m)[0]; hw=np.nonzero((Pn[:,1]>1.60)&(Nn[:,2]<.75)&(v[:,8]!=4))[0]
    nv0=len(v); add_v=[];add_f=[]; base=nv0
    pick=np.concatenate([rng.choice(idx,1500),rng.choice(hw,650)])
    for q in pick:
        p=Pn[q].copy(); n=Nn[q]; L=rng.uniform(.07,.20); wd=rng.uniform(.006,.015); t=np.array([rng.normal(0,.55),-1.0+rng.normal(0,.35),rng.normal(-.1,.4)]); t-=n*(t@n)*.75; t/=np.linalg.norm(t); s=np.cross(t,n); s/=np.linalg.norm(s)+1e-6; pass
        col=rng.uniform(0,1); prev=None; cur=p+n*.004; dirv=t+n*rng.uniform(.15,.75)
        for k in range(4):
            w=wd*(1-.18*k); tw=s*np.cos(k*.5)+n*np.sin(k*.5)*.6
            for sg in(-1,1): r=np.zeros(17,np.float32); r[:3]=cur+tw*w*sg; r[3:6]=(n*.8+dirv*.1+tw*sg*.35); r[3:6]/=np.linalg.norm(r[3:6]); r[6]=(.45+.18*k); r[7]=col; r[8]=6; r[9:17]=v[q,9:17]; add_v.append(r)
            if k: a=base+len(add_v)-4; add_f+= [[a,a+1,a+2],[a+1,a+3,a+2]]
            dirv=dirv/np.linalg.norm(dirv); cur=cur+dirv*L/3; dirv=dirv+t*.35-n*.28+rng.normal(0,.22,3)
    v=np.concatenate([v,np.array(add_v,np.float32)]); F=np.concatenate([F,np.array(add_f,np.uint32)]); nv=len(v); print('ghillie verts',nv,'tris',len(F))
mn=v[:,:3].min(0);ex=v[:,:3].max(0)-mn; o=np.zeros((nv,20),np.uint8); o[:,0:6]=np.round((v[:,:3]-mn)/ex*65535).astype('<u2').view(np.uint8).reshape(-1,6); o[:,6]=np.clip(v[:,6]*255,0,255); o[:,7]=np.clip(v[:,7]*255,0,255); o[:,8:11]=np.round(np.clip(v[:,3:6],-1,1)*127).astype(np.int8).view(np.uint8); o[:,11]=v[:,8]; o[:,12:16]=v[:,9:13]; w=np.round(v[:,13:17]*255); w[:,0]+=255-w.sum(1); o[:,16:20]=np.clip(w,0,255)
hd=np.array([0x534b494e,nv,F.size,0],np.uint32).tobytes()+mn.astype(np.float32).tobytes()+ex.astype(np.float32).tobytes(); assert nv<65536
open(out,'wb').write(hd+o.tobytes()+F.astype('<u2').tobytes()); print(out,nv,len(F),round(len(hd+o.tobytes())/1024+F.size*2/1024),'KB')
