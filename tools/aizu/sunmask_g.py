import pickle,numpy as np,cv2
gs,R,(X0,Y0,SZ)=pickle.load(open('baked_g.pkl','rb'));s=np.load('light.npz')['sd'];r=8192;im=np.full((r,r),255,np.uint8)
def go(g,o=(0,0)):
    V=g[0];p=V[:,:2]-V[:,2:3]*s[:2]/s[2]+o;q=((p-[X0,Y0])/SZ*r*16)[g[5]].clip(-2e6,2e6).round().astype(np.int32)
    for t in q:cv2.fillConvexPoly(im,t,0,shift=4)
go(gs['near']);go(gs['far']);go(gs['plane'],(0,68));np.save('mask_g.npy',cv2.resize(im,(2048,2048),interpolation=cv2.INTER_AREA)[::-1])
