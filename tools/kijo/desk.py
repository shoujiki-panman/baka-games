# 検証用の「机を撮った映像」。1 = カメラの高さ(約45cm)
import bpy,math,json,sys,random
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);random.seed(4);sc=bpy.context.scene
def mat(n,c,r=.5,m=0):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;return x
def img(n,fn,w=512,h=512):
    from PIL import Image,ImageDraw,ImageFont;im=Image.new('RGB',(w,h));fn(ImageDraw.Draw(im),w,h,ImageFont);p=f'/home/claude/w/tx_{n}.png';im.save(p);x=mat(n,(1,1,1),.55);t=x.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(p);x.node_tree.links.new(t.outputs[0],x.node_tree.nodes['Principled BSDF'].inputs['Base Color']);return x
w=mat('wood',(1,1,1),.42);nt=w.node_tree;L=nt.links.new;N=nt.nodes.new
tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1.2,9,1);n1=N('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=5;n1.inputs['Detail'].default_value=9;n1.inputs['Distortion'].default_value=1.2
n2=N('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=60;cr=N('ShaderNodeValToRGB');cr.color_ramp.elements[0].position=.32;cr.color_ramp.elements[0].color=(.30,.155,.065,1);cr.color_ramp.elements[1].position=.7;cr.color_ramp.elements[1].color=(.62,.40,.21,1)
L(tc.outputs['Object'],mp.inputs[0]);L(mp.outputs[0],n1.inputs['Vector']);L(mp.outputs[0],n2.inputs['Vector']);mx=N('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=.25;L(n2.outputs[0],mx.inputs[0]);ms=N('ShaderNodeMath');ms.operation='MULTIPLY';ms.inputs[1].default_value=.8;L(n1.outputs[0],ms.inputs[0]);L(ms.outputs[0],mx.inputs[2]);L(mx.outputs[0],cr.inputs[0]);L(cr.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
def cube(c,s,m,rz=0,bev=.008):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c,rotation=(0,0,rz));o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(scale=True,location=False,rotation=False);o.data.materials.append(m)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3
    return o
def cyl(c,r,h,m,rot=(0,0,0)):bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=h,location=c,rotation=rot,vertices=48);o=bpy.context.object;o.data.materials.append(m);bpy.ops.object.shade_auto_smooth();return o
cube((0,1.2,-.05),(4.2,2.7,.1),w,bev=0);cube((0,5,1),(12,.1,6),mat('wall',(.62,.6,.56),.9),bev=0);cube((0,0,-1.6),(14,14,.1),mat('floor',(.25,.2,.17),.8),bev=0)
def tissue(d,W,H,F):
    d.rectangle((0,0,W,H),fill=(222,232,236))
    for i in range(60):x,y=random.random()*W,random.random()*H;r=random.random()*26+6;d.ellipse((x-r,y-r,x+r,y+r),fill=random.choice([(120,178,196),(172,206,214),(240,196,190),(90,140,170)]))
    d.rectangle((W*.2,H*.36,W*.8,H*.64),fill=(250,250,248));d.text((W*.26,H*.42),'TISSUE 200',fill=(40,70,110),font=F.load_default(48))
def book(d,W,H,F):
    d.rectangle((0,0,W,H),fill=(170,38,34));d.rectangle((26,26,W-26,H-26),outline=(236,200,120),width=6);d.text((60,90),'THE ART\nOF DESK\nWARFARE',fill=(244,226,180),font=F.load_default(74));d.text((60,420),'second edition',fill=(236,200,120),font=F.load_default(30))
def note(d,W,H,F):
    d.rectangle((0,0,W,H),fill=(246,245,240))
    for y in range(30,H,26):
        d.line((0,y,W,y),fill=(170,190,215));x=20
        while x<W-60 and random.random()<.93:l=random.randint(14,60);d.line((x,y-8,x+l,y-8+random.randint(-4,4)),fill=(50,50,70),width=3);x+=l+12
cube((-.20,1.02,.065),(.50,.25,.13),img('tissue',tissue),.22);pp=mat('paper',(.95,.95,.95),.9)
bpy.ops.mesh.primitive_grid_add(size=.16,location=(-.2,1.02,.16),x_subdivisions=14,y_subdivisions=14);o=bpy.context.object;o.data.materials.append(pp)
for v in o.data.vertices:v.co.z=.05*(1-(v.co.x/.08)**2)*random.uniform(.6,1);v.co.y*=.35
mg=mat('mug',(.86,.84,.78),.25);cyl((.30,.80,.10),.085,.20,mg);bpy.ops.mesh.primitive_torus_add(location=(.40,.80,.10),rotation=(math.pi/2,0,0),major_radius=.055,minor_radius=.014);bpy.context.object.data.materials.append(mg);cyl((.30,.80,.196),.075,.012,mat('coffee',(.05,.02,.01),.1));cyl((.30,.80,.12),.0862,.05,mat('band',(.05,.2,.42),.4))
cube((.33,1.45,.035),(.47,.34,.07),img('book',book),-.3);cube((-.42,.60,.004),(.34,.46,.004),img('note',note),.12,bev=0)
rm=mat('remote',(.03,.03,.035),.45);cube((.05,.47,.024),(.38,.095,.048),rm,.5,.012)
for i in range(4):
    for j in range(7):a=.5;x=-.15+j*.045;y=-.028+i*.0186;cube((.05+x*math.cos(a)-y*math.sin(a),.47+x*math.sin(a)+y*math.cos(a),.049),(.022,.011,.006),mat('k',(.7,.7,.7) if random.random()<.8 else (.8,.1,.1),.5),a,.002)
cyl((-.52,1.55,.20),.075,.40,mat('bottle',(.05,.35,.16),.12));cyl((-.52,1.55,.21),.0762,.16,img('lab',tissue));cyl((-.52,1.55,.44),.03,.09,mat('cap',(.9,.9,.9),.4))
cyl((.02,.74,.012),.012,.34,mat('pen',(.05,.1,.5),.3),(math.pi/2,0,1.1));cube((.12,1.12,.01),(.12,.12,.02),mat('post',(.95,.85,.1),.8),.4,.002)
for i in range(26):cyl((random.uniform(-.7,.7),random.uniform(.3,2.2),.002),random.uniform(.004,.012),.003,mat('cr',(random.random()*.6,random.random()*.4,.1),.8))
def area(p,s,e,c):l=bpy.data.lights.new('a','AREA');l.energy=e;l.size=s;l.color=c;o=bpy.data.objects.new('a',l);o.location=p;o.rotation_euler=(Vector((0,1,0))-Vector(p)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
area((-2.2,2.6,3.2),1.0,120,(1,.94,.84));area((3,-1,3.4),2.5,55,(.8,.9,1));wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.5,.52,.56,1);wd.node_tree.nodes['Background'].inputs[1].default_value=.55
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.sensor_fit='VERTICAL';cam.sensor_height=36;cam.lens=.72*36
r=sc.render;r.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;r.resolution_x=360;r.resolution_y=640;r.image_settings.file_format='JPEG';r.image_settings.quality=88;sc.view_settings.view_transform='AgX';sc.cycles.max_bounces=4;r.use_persistent_data=True
sm=lambda a,b,t:(lambda x:x*x*(3-2*x))(max(0,min(1,(t-a)/(b-a))))
def path(f):
    t=f/30;w=lambda a,p:a*(math.sin(t*2.1+p)+.6*math.sin(t*4.7+p*2))
    x=.55*sm(1,2.6,t)-1.15*sm(2.9,4.7,t)+.6*sm(5.0,5.7,t);y=.18*sm(1.2,2.4,t)+.12*sm(3,4,t)-.3*sm(5,5.7,t);z=1-.22*sm(3,4.4,t)+.22*sm(5,5.7,t)
    return Vector((x+w(.006,0),y+w(.006,1),z+w(.005,2))),Vector((.0+w(.008,3)*0+.03*math.sin(t*3)*sm(1,1.3,t),.90+w(.004,4),.0))
NF=180;J=[];mode=sys.argv[-1]
if mode=='hi':r.resolution_x,r.resolution_y=1080,1920;sc.cycles.samples=48;fs=[0]
else:fs=range(NF)
for f in fs:
    p,tg=path(f);co.location=p;co.rotation_euler=(tg-p).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update()
    M=co.matrix_world;J.append(dict(p=list(M.translation),R=[list(q) for q in M.to_3x3()]))
    r.filepath=f'/home/claude/w/seq/{"hi" if mode=="hi" else "%03d"%f}.jpg';bpy.ops.render.render(write_still=True)
if mode!='hi':json.dump(J,open('/home/claude/w/seq/gt.json','w'))
