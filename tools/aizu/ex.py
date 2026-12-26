# 上司・蚊・電話の形
import man
from man import *
def boss():
    keep=(man.OR.copy(),man.YE.copy(),man.SI.copy(),man.NV.copy());su=srgb('#3b3f47');M=Mesh()
    B=body();n=0;parts=list(zip(B.V,B.N,B.UV,B.M,B.T,B.F));o=0
    for i,(V,N,UV,MM,T,F) in enumerate(parts):
        F=F-o;o+=len(V)
        if i>=4:continue           # ヘルメットなどは使わない
        c=MM.copy()
        if i in(0,2):c[:,:3]=su;c[:,3]=.8
        if i==2:                    # 白いえり
            b=V[:,2]>1.468;c[b,:3]=srgb('#eceae4')
        if i==3:c[:,:3]=np.where((V[:,2:3]>1.615)&(V[:,0:1]<.05)|(V[:,2:3]>1.71),srgb('#24201e'),srgb('#c99775'))
        M.V.append(V);M.N.append(N);M.UV.append(UV);M.M.append(c);M.T.append(T);M.F.append(F+M.n);M.n+=len(V)
    return M
def blimb(k):
    L=limb(k);M=Mesh();o=0;su=srgb('#3b3f47')
    for i,(V,N,UV,MM,T,F) in enumerate(zip(L.V,L.N,L.UV,L.M,L.T,L.F)):
        F=F-o;o+=len(V);c=MM.copy()
        if i==0:c[:,:3]=su;c[:,3]=.8
        if i==1:c[:,:3]=srgb('#c99775');c[:,3]=.6
        if i==2:continue
        M.V.append(V);M.N.append(N);M.UV.append(UV);M.M.append(c);M.T.append(T);M.F.append(F+M.n);M.n+=len(V)
    return M
def mosq(): # 大げさに大きい蚊。前=+x
    M=Mesh();rev(M,[(-.115,.002),(-.10,.009),(-.05,.013),(-.01,.011),(.0,.006)],14,'x',col='#4a3a30',rough=.5)
    for x in(-.09,-.065,-.04):rev(M,[(x-.005,.0135),(x+.005,.0138)],14,'x',col='#d8d2c4',rough=.6)
    rev(M,[(-.005,.004),(.008,.016),(.022,.016),(.034,.004)],14,'x',Tm((0,0,.004)),col='#3a2d26',rough=.5);rev(M,[(.034,.003),(.042,.010),(.052,.009),(.058,.002)],12,'x',col='#7a1f16',rough=.25);tube(M,[(.056,0,0),(.08,0,-.012),(.105,0,-.03)],.0016,6,col='#1c1613',rough=.5)
    for s in(1,-1):
        for x,a in((.004,-.05),(.014,0),(.024,.05)):tube(M,[(x,s*.01,0),(x+a*.6,s*.045,.028),(x+a,s*.07,-.035),(x+a*1.2,s*.082,-.045)],.0015,6,col='#1c1613',rough=.5)
        V=[(.018,s*.006,.018),(-.01,s*.05,.04),(-.05,s*.085,.045),(-.06,s*.06,.04),(-.03,s*.015,.024)]
        for f in([[0,1,2],[0,2,3],[0,3,4]],[[2,1,0],[3,2,0],[4,3,0]]):M.add(V,f,col='#cfd6da',rough=.15)
    return M
def phone():
    M=Mesh();box(M,(0,0,0),(.012,.078,.155),.005,col='#17191d',rough=.25);box(M,(.0066,0,0),(.002,.070,.145),.001,col='#7fb4e8',rough=.1);return M
if __name__=='__main__':
    import bl;bl.BAKE=1
