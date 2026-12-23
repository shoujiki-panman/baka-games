import gzip,json,numpy as np
D='/home/claude/mpfb/src/mpfb/data/'
v=[];f=[];g='';
for l in open(D+'3dobjs/base.obj'):
    if l[:2]=='v ': v.append([float(x) for x in l.split()[1:4]])
    elif l[0]=='g': g=l.split()[1]
    elif l[:2]=='f ' : f.append((g,[int(x.split('/')[0])-1 for x in l.split()[1:]]))
v=np.array(v)
# 平均的な成人男性へ寄せる
def tgt(n,k):
    with gzip.open(D+f'targets/macrodetails/{n}.target.gz','rt') as h:
        for l in h:
            if l[0]=='#' or not l.strip(): continue
            a=l.split(); v[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
tgt('asian-male-young',1); tgt('universal-male-young-averagemuscle-averageweight',1)
P=np.stack([v[:,0],-v[:,2],v[:,1]],1)*.1
cubes={}
for g,q in f: cubes.setdefault(g,set()).update(q)
rig=json.load(open(D+'rigs/standard/rig.game_engine.json')); W=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
B={}
for n,b in rig.items():
    if not isinstance(b,dict) or 'head' not in b: continue
    def pt(e):
        c=e.get('cube_name'); s=e.get('strategy')
        if s=='CUBE' and c in cubes: return P[sorted(cubes[c])].mean(0).tolist()
        if s=='VERTEX': return P[e['vertex_index']].tolist()
        if s=='MEAN': return P[e['vertex_indices']].mean(0).tolist()
        return e['default_position']
    B[n]=dict(h=pt(b['head']),t=pt(b['tail']),r=b['roll'],p=b['parent'])
body=[q for g,q in f if g=='body']; used=sorted({i for q in body for i in q}); m={a:i for i,a in enumerate(used)}
json.dump(dict(v=P[used].round(5).tolist(),f=[[m[i] for i in q] for q in body],bones=B,w={k:[[m[i],round(x,4)] for i,x in q if i in m] for k,q in W.items()}),open('body.json','w'))
print(len(used),len(body),P[used].min(0),P[used].max(0)); print({k:b['h'] for k,b in B.items() if k in('head','hand_r','middle_01_r','pinky_01_r','index_01_r','upperarm_r','lowerarm_r','pelvis','thigh_r')})
