import bl;bl.BAKE=1
from bl import *;from man import *
import cv2,time,sys
B='/home/claude/real/w/';s=reset();b=world(B+'env.hdr');z=np.load('light.npz');E=float(z['sunE'].max());su=sun(z['sd'],E,(z['sunE']/E).tolist())
ms=[mat('g'),mat('f',B+'fus.png'),mat('w',B+'wing.png'),mat('t',B+'fin.png'),mat('a',B+'atlas.png'),mat('c')]
from ex import *
gs=dict(boss=boss().get(),bup=blimb('up').get(),bfo=blimb('fo').get(),mosq=mosq().get(),phone=phone().get(),plane=plane().get())
o={k:obj(k,g,ms) for k,g in gs.items()};p2=bpy.data.objects.new('p2',o['plane'].data);p2.location=(0,68,0);s.collection.objects.link(p2)
X0,Y0,SZ=-110,-75,200
G=Mesh();G.add([(X0,Y0,0),(X0+SZ,Y0,0),(X0+SZ,Y0+SZ,0),(X0,Y0+SZ,0)],[[0,1,2,3]],[(0,1),(1,1),(1,0),(0,0)],col='#9a9790',rough=.8);gm=mat('ground');go=obj('ground',G.get(),[gm])
G2=Mesh();G2.add([(-900,-900,-.02),(900,-900,-.02),(900,900,-.02),(-900,900,-.02)],[[0,1,2,3]],col='#6f7752',rough=.9);obj('grass',G2.get(),[ms[0]])
s.cycles.use_adaptive_sampling=False;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=3;s.cycles.sample_clamp_indirect=6
def bake(ob,sm,sunonly,vert=True):
    bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;b.inputs[1].default_value=0 if sunonly else 1;s.cycles.samples=sm;r=s.render.bake;r.use_pass_direct=True;r.use_pass_indirect=not sunonly;r.use_pass_color=False;r.margin=4
    if vert:
        me=ob.data;n='bk'
        if n not in me.color_attributes:me.color_attributes.new(n,'FLOAT_COLOR','POINT')
        me.color_attributes.active_color=me.color_attributes[n];r.target='VERTEX_COLORS';bpy.ops.object.bake(type='DIFFUSE');a=np.zeros(len(me.vertices)*4,np.float32);me.color_attributes[n].data.foreach_get('color',a);return a.reshape(-1,4)[:,:3]
    r.target='IMAGE_TEXTURES';bpy.ops.object.bake(type='DIFFUSE');a=np.zeros(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);return a.reshape(im.size[1],im.size[0],4)[::-1,:,:3].copy()
sc=(z['sunE']/pi)
def two(ob,vert=True,sm=(120,4)):
    t0=time.time();tot=bake(ob,sm[0],False,vert);d=bake(ob,sm[1],True,vert);print(ob.name,'焼き込み %.0f秒'%(time.time()-t0),flush=True);return (tot-d).clip(0),d
R={};import pickle
def only(*a):
    for k in o:o[k].hide_render=k not in a
def rec(k):
    a,d=two(o[k],sm=(200,4) if 1 else (110,4));nd=(gs[k][1]@z['sd']).clip(.02);R[k]=(a,(d[:,0]/sc[0]/nd).clip(0,1))
p2.hide_render=True
for k in('boss','bup','bfo','mosq','phone'):only(k);rec(k)
g0,r0,q=pickle.load(open('baked_g.pkl','rb'))
for k in R:g0[k]=gs[k];r0[k]=R[k]
pickle.dump((g0,r0,q),open('baked_g.pkl','wb'));print('終わり',{k:len(v[0]) for k,v in g0.items()})
