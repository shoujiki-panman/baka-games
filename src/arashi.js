// 嵐喰い：飛ばされた鯉のぼりが、食べて、げっぷして、竜になる
import * as THREE from 'three';import {copy} from './inapp.js';
const T=THREE,MODELS=window.MODELS;
const $=i=>document.getElementById(i),{sin,cos,PI,abs,min,max,hypot,atan2,exp,random,floor,sqrt,sign}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?random()*a:a+random()*(b-a);
const wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI},V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const pickOne=a=>a[floor(random()*a.length)];

/* ───────── 描画の土台 ───────── */
const R=new T.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
R.autoClear=false;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),fx=new T.Scene(),cam=new T.PerspectiveCamera(66,1,1,6000);
const SUN=V(-.6,.6,-.53).normalize(),HAZE=new T.Color(.7,.86,.92);
// 光を2段に切って、塗り絵のような陰影にする
T.ShaderChunk.lights_physical_pars_fragment=T.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL = saturate\( dot\( geometryNormal, directLight.direction \) \);\s*vec3 irradiance = dotNL/,'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n dotNL=mix(dotNL,smoothstep(.1,.24,dotNL)*.72+smoothstep(.62,.76,dotNL)*.28,.88);\n vec3 irradiance = dotNL');
scene.fog=new T.FogExp2(HAZE,.0011);
const sun=new T.DirectionalLight(new T.Color(1,.93,.8),3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:10,far:420});sun.shadow.bias=-.0012;sun.shadow.normalBias=.5;
scene.add(sun,sun.target,new T.HemisphereLight(new T.Color(.62,.78,1),new T.Color(.55,.62,.4),1.75));
const boltL=new T.PointLight(new T.Color(.5,.85,1),0,600,1.2);scene.add(boltL);
const gunL=new T.PointLight(new T.Color(1,.6,.25),0,120,1.6);scene.add(gunL);

/* 3Dノイズ（雲・竜巻・煙で共用） */
function noise3(n){
  const out=new Uint8Array(n*n*n*2);
  const grid=c=>{const a=new Float32Array(c*c*c*3);for(let i=0;i<a.length;i++)a[i]=random();return a};
  const wor=(g,c,x,y,z)=>{x*=c;y*=c;z*=c;const X=floor(x),Y=floor(y),Z=floor(z);let m=9;
    for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const a=(X+i+c)%c,b=(Y+j+c)%c,d=(Z+k+c)%c,q=(a+b*c+d*c*c)*3;
      const u=X+i+g[q]-x,v=Y+j+g[q+1]-y,w=Z+k+g[q+2]-z,s=u*u+v*v+w*w;if(s<m)m=s}return 1-min(1,sqrt(m))};
  const val=(g,c,x,y,z)=>{x*=c;y*=c;z*=c;const X=floor(x),Y=floor(y),Z=floor(z);let a=x-X,b=y-Y,d=z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);d=d*d*(3-2*d);
    const h=(i,j,k)=>g[((X+i)%c+((Y+j)%c)*c+((Z+k)%c)*c*c)*3];
    return mix(mix(mix(h(0,0,0),h(1,0,0),a),mix(h(0,1,0),h(1,1,0),a),b),mix(mix(h(0,0,1),h(1,0,1),a),mix(h(0,1,1),h(1,1,1),a),b),d)};
  const g4=grid(4),g8=grid(8),g16=grid(16),w5=grid(5),w8=grid(8),w14=grid(14);let q=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=x/n,b=y/n,c=z/n;
    const f=val(g4,4,a,b,c)*.55+val(g8,8,a,b,c)*.3+val(g16,16,a,b,c)*.15;
    const w=wor(w5,5,a,b,c)*.6+wor(w8,8,a,b,c)*.4;
    out[q++]=255*clamp((f*.55+w*.6-.28)*1.55);out[q++]=255*clamp(wor(w8,8,a,b,c)*.55+wor(w14,14,a,b,c)*.45)}
  const t=new T.Data3DTexture(out,n,n,n);t.format=T.RGFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t}
const NOI=noise3(56);

const col=c=>({value:new T.Color(c)});
const U={N:{value:NOI},time:{value:0},sunD:{value:SUN},storm:{value:V(0,0,260)},flash:{value:0},camP:{value:cam.position},haze:{value:HAZE},zen:col('#1f6fc4'),hor:{value:HAZE},lit:col('#fffdf4'),sha:col('#9fb9d8'),cov:{value:.3},life:{value:1},meP:{value:V()},spout:{value:1}};
const SKYFN=`
uniform sampler3D N;uniform float time,flash,cov,spout;uniform vec3 sunD,storm,camP,haze,zen,hor,lit,sha;
float nz(vec2 p,float z){return texture(N,vec3(p,z)).r;}
float step3(float x){return mix(x,smoothstep(.2,.34,x)*.5+smoothstep(.58,.7,x)*.5,.8);}
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(hor,zen,pow(smoothstep(-.02,.62,h),.72));
 float br=nz(vec2(d.x*1.4+d.z*.5,d.y*3.2),.2)-.5;c*=1.+br*.09;return c+vec3(1.,.95,.75)*pow(max(dot(d,sunD),0.),24.)*.16;}
`;
const sky=new T.Mesh(new T.SphereGeometry(4500,32,20),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`precision highp sampler3D;varying vec3 w;`+SKYFN+`
 // 地平に立つ入道雲（遠景の一枚絵）
 float tower(vec2 q,float k,float s){float t=nz(vec2(q.x*.11*s,.17+k),k);float H=pow(smoothstep(.36,.74,t),1.35)*(.2+.5*cov+.18*k);
  float b=(nz(q*vec2(.62,.95)*s+k,.4+k+time*.0006)-.5)*.2+(texture(N,vec3(q*vec2(1.7,2.3)*s,.6+k+time*.001)).g-.5)*.085;return H-q.y+b*smoothstep(-.02,.1,H);}
 float tow(vec2 q,float o,float k,float s){vec2 p=q+vec2(o,0.);float e=tower(p,k,s),a=q.x>3.14159?q.x-6.28319:q.x<-3.14159?q.x+6.28319:q.x,f=smoothstep(2.5,3.14159,abs(a));if(f>0.)e=mix(e,.5*(e+tower(p-vec2(sign(a)*6.28319,0.),k,s)),f);return e;}
 void main(){vec3 d=normalize(w);vec3 c=skyBase(d);c=mix(c,vec3(1.,.98,.9),smoothstep(.99935,.9996,dot(d,sunD)));
  vec2 q=vec2(atan(d.x,d.z),d.y);
  // 高い筋雲
  if(d.y>.2){vec2 p=d.xz/d.y;float f=nz(p*vec2(.16,.5)+time*.0012,.77);c=mix(c,lit,smoothstep(.6,.82,f)*.45*smoothstep(.2,.5,d.y));}
  for(int i=0;i<3;i++){float k=float(i)*.23+.05,s=1.+float(i)*.35;float o=float(i)*2.1;float e=tow(q,o,k,s);float a=smoothstep(-.004,.012,e);
   if(a>0.){vec2 l=vec2(sin(atan(sunD.x,sunD.z)-q.x)*.05,.06);float g=e-tow(vec2(clamp(q.x+l.x,-3.14159,3.14159),q.y+l.y),o,k,s);float L=clamp(.52+g*5.2+q.y*.5,0.,1.);vec3 cc=mix(sha,lit,step3(L));cc=mix(cc,hor,(.52-float(i)*.2)+.25*exp(-q.y*14.));c=mix(c,cc,a);}}
  // 嵐が濃いほど、竜巻の上に暗い渦の天井
  if(d.y>.02&&cov>.5&&spout>.5){vec3 p=camP+d*((620.-camP.y)/d.y);vec2 z=p.xz-storm.xz;float r=length(z),tw=3.4*exp(-r/900.)+time*.02,cs=cos(tw),sn=sin(tw);z=mat2(cs,-sn,sn,cs)*z;float n=nz(z*.0005,.1)*.6+nz(z*.0017,.5)*.4,n2=nz((z+60.)*.0017,.5);
   float a=smoothstep(.62-(cov-.5)*.7,.8,n+.25*exp(-r/700.))*smoothstep(.02,.16,d.y);c=mix(c,mix(sha*.62,mix(sha,lit,.35),step3(clamp(.4+(n-n2)*2.,0.,1.))),a*.95);c+=vec3(.5,.8,.8)*flash*exp(-r/500.)*a*.5;}
  gl_FragColor=vec4(c,1.);}`}));
sky.frustumCulled=false;sky.renderOrder=-9;scene.add(sky);

/* 大地：川、田んぼ、森、山。life が 0 で日照り、1 で水と緑 */
const GFN=`uniform sampler3D N;float rivX(float z){return 150.*sin(z*.0031)+60.*sin(z*.0083+1.);}
float rdx(vec2 w){float q=w.x-rivX(w.y);return abs(q-1500.*floor(q/1500.+.5));}
float hgt(vec2 w){float dr=rdx(w);float n=texture(N,vec3(w*.00062,.35)).r,m=texture(N,vec3(w*.0027,.62)).r;float k=smoothstep(230.,640.,dr+n*120.);return k*(smoothstep(.2,.85,n)*150.+m*46.)-2.*smoothstep(15.,8.,dr);}`;
const gnd=new T.Mesh(new T.PlaneGeometry(5200,5200,150,150).rotateX(-PI/2),new T.ShaderMaterial({uniforms:U,vertexShader:'precision highp sampler3D;varying vec3 w;'+GFN+`void main(){vec4 p=modelMatrix*vec4(position,1.);vec2 o=p.xz;p.y=hgt(o);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:'precision highp sampler3D;varying vec3 w;uniform float time,life,flash,cov;uniform vec3 sunD,camP,hor,zen,lit,meP,storm;'+GFN+`
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 void main(){vec2 p=w.xz;float dist=length(w-camP);float br=texture(N,vec3(p*.021,.15)).r-.5,bb=texture(N,vec3(p.x*.09,p.y*.035,.5)).g-.5;vec2 q=p+br*7.;
  float dr=rdx(q),h=w.y;vec2 e=vec2(9.,0.);vec3 n=normalize(vec3(hgt(p-e.xy)-hgt(p+e.xy),18.,hgt(p-e.yx)-hgt(p+e.yx)));
  // 田んぼ
  float rg=floor(p.y/260.);float an=(h1(vec2(rg,3.))-.5)*.7;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));vec2 c=R*p/vec2(42.,25.);c.x+=.5*mod(floor(c.y),2.);vec2 id=floor(c),f=fract(c);float rn=h1(id+rg*7.);
  vec3 g=mix(vec3(.2,.42,.08),vec3(.42,.6,.13),rn);g=mix(g,vec3(.62,.66,.2),step(.86,rn));float rows=sin((R*p).y*2.1)*.5+.5;g*=.93+.1*rows*smoothstep(400.,60.,dist);
  vec3 wat=mix(hor,zen,.45)*(.82+.25*br);float iw=step(rn,.34);g=mix(g,mix(wat,g,.25+.2*rows),iw);
  vec3 dry=mix(vec3(.5,.36,.2),vec3(.68,.53,.3),rn);dry*=.86+.4*smoothstep(.35,.75,texture(N,vec3(p*.05,.9)).g);g=mix(dry,g,smoothstep(.0,.8,life*1.6-rn*.6));
  float ed=min(min(f.x,1.-f.x)*42.,min(f.y,1.-f.y)*25.);g=mix(mix(vec3(.62,.54,.34),vec3(.36,.5,.16),life*.7),g,smoothstep(.9,1.7,ed));
  // 森
  float cn=texture(N,vec3(p*.017,.33)).g,cn2=texture(N,vec3((p+sunD.xz*7.)*.017,.33)).g;float L=step(.5,clamp(.5+(cn-cn2)*3.+(cn-.5)*.6,0.,1.));vec3 fo=mix(vec3(.07,.2,.1),vec3(.2,.4,.12),clamp(.5+(cn-cn2)*3.4+(cn-.45)*1.1,0.,1.));fo=mix(fo,vec3(.36,.27,.12)*(.55+fo.g*2.1),(1.-life)*.8);
  float fz=smoothstep(3.,9.,h+br*8.);float wood=smoothstep(.66,.72,texture(N,vec3(p*.004,.8)).r)*smoothstep(60.,90.,dr);g=mix(g,fo,max(fz,wood));
  // 川と土手
  g=mix(mix(vec3(.6,.55,.38),vec3(.34,.55,.17),.25+.75*life),g,smoothstep(22.,27.,dr));vec3 rv=mix(vec3(.72,.67,.55)*(.85+.4*cn),mix(vec3(.1,.38,.46),hor,.32+.5*step(.62,texture(N,vec3(p*vec2(.03,.008)+vec2(0.,time*.012),.2)).g)),smoothstep(.15,.6,life));g=mix(rv,g,smoothstep(12.,14.,dr));
  float nl=clamp(dot(n,sunD),0.,1.);g*=mix(.5,1.12,smoothstep(.35,.6,nl))*(1.+bb*.18);
  // 雲と鯉の影
  float cs=smoothstep(.5-cov*.22,.6,texture(N,vec3((p-sunD.xz/sunD.y*160.)*.0011+vec2(time*.0033,0.),.31)).r);g*=mix(vec3(1.),vec3(.52,.62,.8),cs*.75);
  vec2 sp=p-(meP.xz-sunD.xz/sunD.y*meP.y);g*=1.-.42*smoothstep(9.,5.,length(sp));g*=mix(1.,.72,smoothstep(.55,.95,cov));g+=vec3(.2,.3,.3)*flash*exp(-length(p-storm.xz)/400.);
  float fg=1.-exp(-dist*.00092-max(0.,dist-900.)*.0011);g=mix(g,mix(hor,vec3(.42,.6,.78),.35*exp(-dist*.0004)),fg);gl_FragColor=vec4(g,1.);}`}));
gnd.frustumCulled=false;scene.add(gnd);

/* 全画面パス */
const quadS=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2)),quadC=new T.Camera();quad.frustumCulled=false;quadS.add(quad);
const VS=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(u,f,o={})=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'precision highp sampler3D;varying vec2 uv0;'+f,depthTest:false,depthWrite:false,...o});
const RTO={type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false};
const rtA=new T.WebGLRenderTarget(4,4,{...RTO,depthBuffer:true});rtA.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
const rtC=new T.WebGLRenderTarget(4,4,RTO),rtB=new T.WebGLRenderTarget(4,4,RTO),b1=new T.WebGLRenderTarget(4,4,RTO),b2=new T.WebGLRenderTarget(4,4,RTO),b3=new T.WebGLRenderTarget(4,4,RTO),b4=new T.WebGLRenderTarget(4,4,RTO);
const DEP={dep:{value:rtA.depthTexture},ndc:{value:new T.Vector2()}};
const DEPFN=`uniform sampler2D dep;uniform vec2 ndc;float lin(float d){return ndc.x*ndc.y/(ndc.y-d*(ndc.y-ndc.x));}`;
const mCloud=pass({...U,...DEP,iv:{value:cam.matrixWorld},tan:{value:new T.Vector2()},fr:{value:0}},SKYFN+DEPFN+`
uniform mat4 iv;uniform vec2 tan;uniform float fr;
// 近くを流れる積雲
float cumD(vec3 p,float lod){vec2 w=p.xz+vec2(time*3.,0.);float b=texture(N,vec3(w*.0011,.31)).r;float C=smoothstep(.62-cov*.3,.95-cov*.2,b);if(C<=0.)return -1.;
 float base=138.,h=(p.y-base)/(24.+C*120.);float m=texture(N,vec3(w.x,p.y*1.2,w.y)*.0072).r;float d=C*1.35-abs(h-.3)*1.25*(h<.3?2.2:1.)+(m-.5)*1.7-.35;if(lod<700.)d-=(1.-texture(N,vec3(w.x,p.y,w.y)*.026).g)*.42;return d*2.4;}
float funR(float y){float k=clamp((y+60.)/560.,0.,1.);return 15.+k*k*165.+16.*exp(-(y+30.)*.03);}
vec2 funC(float y){return storm.xz+vec2(sin(y*.0085+time*.5),cos(y*.0075+time*.42))*min(max(y,0.)*.11,26.);}
float funD(vec3 p,out float rr){vec2 q=p.xz-funC(p.y);float r=length(q),R=funR(p.y);rr=r/R;if(rr>1.8)return 0.;float a=atan(q.y,q.x)+time*2.4*(18./(12.+R))*1.6+p.y*.016;
 vec3 s=vec3(cos(a)*.3,p.y*.0022-time*.13,sin(a)*.3);float n=texture(N,s).r*.6+texture(N,s*vec3(2.4,2.,2.4)+.3).g*.55;n=smoothstep(.25,.8,n);
 return clamp((1.-smoothstep(.6,1.05,rr+(.5-n)*.55))*(.15+n*1.1),0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec3 v=vec3((uv0*2.-1.)*tan,-1.);vec3 d=mat3(iv)*v;float L=length(d);d/=L;float z=texture(dep,uv0).r;float tM=z>=1.?1e5:lin(z)*L;float j=ign(gl_FragCoord.xy+fr*5.588);
 // 空へのぼる滝（盗まれた雨）
 vec3 tc=vec3(0.);float ta=0.,tT=1e9;
 if(spout>.01){vec2 o=camP.xz-storm.xz,e=d.xz;float A=dot(e,e),B=dot(o,e),C=dot(o,o)-230.*230.,D=B*B-A*C;
  if(D>0.){D=sqrt(D);float t0=max((-B-D)/A,0.),t1=(-B+D)/A;if(abs(d.y)>1e-4){float a=(-4.-camP.y)/d.y,b=(560.-camP.y)/d.y;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}t1=min(t1,tM);
   if(t1>t0){float dt=(t1-t0)/38.,t=t0+dt*j,tr=1.,w=0.;for(int i=0;i<38;i++){vec3 p=camP+d*t;float rr;float k=funD(p,rr);
     if(k>.01){float R=funR(p.y);vec2 q=(p.xz-funC(p.y))/R;float face=clamp(dot(q/max(rr,.05),normalize(sunD.xz))*.5+.5,0.,1.);float a=(1.-exp(-k*dt*(4.6/(10.+R*.55)+.03)))*spout*smoothstep(25.,190.,t);
      float g=step3(clamp(face*.75+k*.45-.12,0.,1.));vec3 c=mix(vec3(.05,.3,.4),vec3(.86,1.,.98),g);c+=vec3(.35,.7,.7)*flash*exp(-rr*rr*3.);tc+=c*a*tr;w+=t*a*tr;tr*=1.-a;if(tr<.02)break;}t+=dt;}
    ta=1.-tr;tT=ta>.001?w/ta:1e9;tc=mix(tc,hor*ta,(1.-exp(-tT*.0005))*.7);}}}
 vec3 cl=vec3(0.);float tr=1.;bool did=ta<.001;float lo=96.,hi=330.;float t0=0.,t1=tM;
 if(abs(d.y)>1e-4){float a=(lo-camP.y)/d.y,b=(hi-camP.y)/d.y;t0=max(0.,min(a,b));t1=min(t1,max(a,b));}else if(camP.y<lo||camP.y>hi)t1=-1.;t1=min(t1,2600.);
 if(t0<t1){float t=t0+j*max(5.,t0*.04);for(int i=0;i<46;i++){if(t>t1||tr<.03)break;if(!did&&t>tT){cl+=tc*tr;tr*=1.-ta;did=true;}float dt=max(5.,t*.05);vec3 p=camP+d*t;float k=clamp(cumD(p,t),0.,1.);
   if(k>.01){float k2=max(cumD(p+sunD*15.,t),0.)+max(cumD(p+sunD*42.,950.),0.)*.7;float l=step3(clamp(exp(-k2*.55)*.85+(p.y-138.)*.0026,0.,1.));float a=1.-exp(-k*dt*.085);a*=smoothstep(10.,110.,t);
    vec3 c=mix(sha,lit,l);c+=vec3(.4,.6,.6)*flash*exp(-length(p.xz-storm.xz)/200.);c=mix(c,hor,1.-exp(-t*.0008));cl+=c*a*tr;tr*=1.-a;}t+=dt;}}
 if(!did){cl+=tc*tr;tr*=1.-ta;}gl_FragColor=vec4(cl,tr);}`);
const mComp=pass({A:{value:rtA.texture},C:{value:rtC.texture},cs:{value:new T.Vector2()},...DEP},DEPFN+`uniform sampler2D A,C;uniform vec2 cs;
void main(){vec4 a=texture(A,uv0);float z=lin(texture(dep,uv0).r);vec2 p=uv0*cs-.5,f=fract(p),b=floor(p)+.5;vec4 s=vec4(0.);float w=0.;
 for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){vec2 u=(b+vec2(i,j))/cs;float q=lin(texture(dep,u).r);vec2 e=abs(vec2(i,j)-f);
  float k=max(0.,1.-e.x*.5)*max(0.,1.-e.y*.5)*(1e-3+exp(-abs(q-z)/(z*.06)));s+=texture(C,u)*k;w+=k;}
 s/=w;gl_FragColor=vec4(a.rgb*s.a+s.rgb,1.);}`);
const mBlur=pass({A:{value:null},d:{value:new T.Vector2()},th:{value:0}},`uniform sampler2D A;uniform vec2 d;uniform float th;
void main(){vec3 c=vec3(0.);float w=0.;for(int i=-4;i<5;i++){float k=exp(-float(i*i)*.12);vec3 s=min(texture(A,uv0+d*float(i)).rgb,vec3(14.));if(th>0.){float l=max(s.r,max(s.g,s.b));s*=smoothstep(th,th+1.2,l);}c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`);
const mOut=pass({A:{value:rtB.texture},B:{value:b2.texture},D:{value:b4.texture},hurt:{value:0},boost:{value:0},time:U.time,asp:{value:1},white:{value:0},px:{value:new T.Vector2()},pq:{value:1},memo:{value:0}},`uniform sampler2D A,B,D;uniform float hurt,boost,time,asp,white,pq,memo;uniform vec2 px;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
vec3 S(vec2 u){return min(texture(A,u).rgb,vec3(3.));}
// 桑原フィルタ：絵筆で置いたような色面にする
vec3 paint(vec2 u){vec3 m[4];float s[4];for(int k=0;k<4;k++){vec2 g=vec2(k%2==0?-1.:1.,k<2?-1.:1.);vec3 a=vec3(0.),b=vec3(0.);for(int j=0;j<3;j++)for(int i=0;i<3;i++){vec3 c=S(u+g*vec2(float(i),float(j))*px);a+=c;b+=c*c;}a/=9.;b=abs(b/9.-a*a);m[k]=a;s[k]=dot(b,vec3(1.));}
 vec3 r=vec3(0.);float w=0.;for(int k=0;k<4;k++){float q=1./(1e-4+s[k]*s[k]*400.+s[k]);r+=m[k]*q;w+=q;}return r/w;}
void main(){vec2 c=uv0-.5;float r=length(c*vec2(asp,1.)/max(asp,1.));vec3 a=pq>.5?paint(uv0):S(uv0);
 if(boost>.02){vec3 b=vec3(0.);for(int i=1;i<6;i++)b+=S(.5+c*(1.-float(i)*.013*boost));a=mix(a,b/5.,smoothstep(.12,.5,r)*.8);
  float an=atan(c.y,c.x);float l=step(.93,h2(vec2(floor(an*70.),floor(time*14.))))*smoothstep(.3,.55,r+h2(vec2(floor(an*70.),3.))*.12);a=mix(a,vec3(1.),l*boost*.55);}
 a+=texture(B,uv0).rgb*.16+texture(D,uv0).rgb*.1;a=a/(1.+max(vec3(0.),a-.75)*.62);a=mix(vec3(dot(a,vec3(.3,.59,.11))),a,1.1);
 a*=1.-r*r*.28;a=mix(a,vec3(.85,.16,.08),hurt*smoothstep(.2,.75,r)*.75);a=mix(a,vec3(1.,.99,.94),white);a=pow(clamp(a,0.,1.),vec3(1./2.2));
 a=mix(a,dot(a,vec3(.35,.5,.15))*vec3(1.04,.95,.78)+.03,memo);a*=.975+.05*h2(floor(uv0/px*.5));gl_FragColor=vec4(a,1.);}`);
const run=(m,rt)=>{quad.material=m;R.setRenderTarget(rt);R.render(quadS,quadC)};
let W=0,H=0,Q=1,hud=$('hud'),g=hud.getContext('2d'),dpr=1;
function size(){W=innerWidth;H=innerHeight;dpr=min(devicePixelRatio||1,2);
  const s=min(dpr,1.6)*mix(.62,1,Q),w=max(2,floor(W*s)),h=max(2,floor(H*s));R.setPixelRatio(1);R.setSize(w,h,false);
  hud.width=W*dpr;hud.height=H*dpr;rtA.setSize(w,h);rtB.setSize(w,h);mOut.uniforms.px.value.set(1.15/w,1.15/h);mOut.uniforms.pq.value=Q>.3?1:0;
  const k=mix(.36,.62,Q)*sqrt(min(1,420*900/(W*H)));const cw=max(2,floor(W*k)),ch=max(2,floor(H*k));rtC.setSize(cw,ch);mComp.uniforms.cs.value.set(cw,ch);
  b1.setSize(w>>2,h>>2);b2.setSize(w>>2,h>>2);b3.setSize(w>>4,h>>4);b4.setSize(w>>4,h>>4);
  cam.aspect=W/H;cam.fov=W<H?66:50;cam.updateProjectionMatrix();DEP.ndc.value.set(cam.near,cam.far)}
addEventListener('resize',size);
function draw(){
  sky.position.copy(cam.position);cam.updateMatrixWorld();const t=Math.tan(cam.fov*PI/360);mCloud.uniforms.tan.value.set(t*cam.aspect,t);
  R.setRenderTarget(rtA);R.clear();R.render(scene,cam);
  run(mCloud,rtC);run(mComp,rtB);R.render(fx,cam);
  const u=mBlur.uniforms,bl=(s,d,x,y,th)=>{u.A.value=s.texture;u.d.value.set(x,y);u.th.value=th;run(mBlur,d)};
  bl(rtB,b1,1/b1.width,0,1.25);bl(b1,b2,0,1/b1.height,0);bl(b2,b3,1/b3.width,0,0);bl(b3,b4,0,1/b3.height,0);
  mOut.uniforms.asp.value=cam.aspect;run(mOut,null)}

/* ───────── 粒子（火・煙・火花・曳光弾） ───────── */
const PN=2600,pg=new T.InstancedBufferGeometry();pg.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));pg.setIndex([0,1,2,0,2,3]);
const at=(n,k)=>{const a=new T.InstancedBufferAttribute(new Float32Array(PN*k),k);a.setUsage(T.DynamicDrawUsage);pg.setAttribute(n,a);return a.array};
const aP=at('ip',4),aC=at('ic',4),aX=at('ix',4);
const pm=new T.Mesh(pg,new T.ShaderMaterial({uniforms:{...U,...DEP,res:{value:new T.Vector2()}},transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
 vertexShader:`attribute vec4 ip,ic,ix;varying vec4 c;varying vec2 q;varying float k,vz,sd;varying vec3 r;
 void main(){c=ic;q=position.xy;k=ix.w;sd=fract(ip.x*.013+ip.w*.37);vec4 v=viewMatrix*vec4(ip.xyz,1.);
 if(dot(ix.xyz,ix.xyz)>.0){vec3 a=(viewMatrix*vec4(ix.xyz,0.)).xyz;vec3 s=normalize(cross(a,v.xyz)+1e-5);v.xyz+=a*position.y+s*position.x*ip.w;}
 else{float an=k*6.28;v.xy+=mat2(cos(an),-sin(an),sin(an),cos(an))*position.xy*ip.w;}
 r=(vec4(ip.xyz,1.)).xyz;vz=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`precision highp sampler3D;uniform sampler3D N;uniform float time;uniform vec2 res;`+DEPFN+`varying vec4 c;varying vec2 q;varying float k,vz,sd;varying vec3 r;
 void main(){float z=lin(texture(dep,gl_FragCoord.xy/res).r);float s=clamp((z-vz)/3.,0.,1.);if(s<=0.)discard;float l=dot(q,q);if(l>1.)discard;
 float a;vec3 col=c.rgb;
 if(k<-1.5){float q1=sqrt(l);a=smoothstep(.62,.9,q1)*smoothstep(1.,.93,q1);}
 else if(k<0.){a=(1.-l)*(1.-l);col*=1.+3.*exp(-l*9.);}
 else{float n=texture(N,vec3(q*.21+sd*7.,k*.9+sd)).r;a=smoothstep(1.,.15,l+(n-.45)*1.3)*(.4+n*.8);col*=.55+n*.75+q.y*.18;}
 float o=c.a;float seaF=1.;a*=s*seaF;if(k>=0.)a*=clamp((vz-6.)/34.,0.,1.);
 if(o<0.)gl_FragColor=vec4(col*a*-o,k<0.?0.:min(1.,a*-o*1.1));else gl_FragColor=vec4(col*a*o,a*o);}`}));
pm.frustumCulled=false;fx.add(pm);
let P=[];
const puff=(p,v,o)=>{if(P.length<PN-450||o.vip)P.push({x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,t:0,L:1,s:1,g:0,c:[1,1,1],a:1,dr:.98,rot:random(),st:0,...o})};
const rv=s=>V(rnd(-s,s),rnd(-s,s),rnd(-s,s));
function smoke(p,v,s,L,d=.13,a=.6){puff(p,v,{s,g:s*1.5,L,c:[d*1.25,d,d*1.15],a})}
function fire(p,v,s,L){puff(p,v,{s,g:s*.5,L,c:[5.5,1.65,.3],a:-1,hot:1})}
function spark(p,v,L,c=[7,3.4,1]){puff(p,v,{s:.22,g:-.1,L,c,a:-1,st:.05,gr:22,dr:.985})}
function boom(p,k=1){for(let i=0;i<9*k;i++)fire(p.clone().add(rv(2.4*k)),rv(7*k),rnd(2,4.4)*k**.6,rnd(.35,.9));
  for(let i=0;i<8*k;i++)smoke(p.clone().add(rv(3*k)),rv(6*k),rnd(2.6,5)*k**.6,rnd(1.4,3.4),.1,.62);
  for(let i=0;i<14*k;i++)spark(p,rv(34*k**.5),rnd(.5,1.3));
  if(k>.7)puff(p,V(),{s:4*k,g:95*k**.5,L:.42,c:[3,1.7,.9],a:-.8,ring:1,vip:1});
  puff(p,V(),{s:9*k**.7,g:26*k**.5,L:.16,c:[4,2.3,1.1],a:-1,flat:1,vip:1})}
function stepP(dt){let n=0;for(const p of P){p.t+=dt;if(p.t>=p.L)continue;const d=p.dr**(dt*60);p.vx*=d;p.vy=p.vy*d-(p.gr||0)*dt;p.vz*=d;
    if(p.a>0&&!p.gr&&!p.fix){const q=windAt(p.x,p.z);p.x+=q.x*dt*.8;p.z+=q.z*dt*.8;p.y+=dt*2.2}
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s=max(.05,p.s+p.g*dt*(1-p.t/p.L*.5));P[n++]=p}P.length=n}
function fillP(){let i=0;const add=(x,y,z,s,r,g2,b,a,ax,ay,az,k)=>{if(i>=PN)return;const o=i*4;aP[o]=x;aP[o+1]=y;aP[o+2]=z;aP[o+3]=s;aC[o]=r;aC[o+1]=g2;aC[o+2]=b;aC[o+3]=a;aX[o]=ax;aX[o+1]=ay;aX[o+2]=az;aX[o+3]=k;i++};
  P.sort((a,b)=>(b.a>0)-(a.a>0));
  for(const p of P){const u=p.t/p.L,f=p.a>0?p.a*min(1,u*8)*(1-u)**1.2:p.a*(1-u);const h=p.hot?1-u*.6:1;
    add(p.x,p.y,p.z,p.s,p.c[0]*h,p.c[1]*h*(p.hot?1-u*.4:1),p.c[2]*h,f||-.001,p.vx*p.st,p.vy*p.st,p.vz*p.st,p.ring?-2:p.st||p.flat?-1:p.rot+u*.12)}
  for(const b of shots){const e=b.k==='gold'?[12,8,1.6]:b.k==='kid'?[2,6,8]:[9,5.2,1.5],k=.017;add(b.p.x-b.v.x*k,b.p.y-b.v.y*k,b.p.z-b.v.z*k,b.w,...e,-1,b.v.x*k,b.v.y*k,b.v.z*k,-1)}
  for(const b of eb){add(b.p.x,b.p.y,b.p.z,b.r*1.9,7,.7,.5,-1,0,0,0,-1);add(b.p.x,b.p.y,b.p.z,b.r*.8,9,7,5,-1,0,0,0,-1)}
  for(const q of threads){const x=(q.b.x-q.a.x)/2,y=(q.b.y-q.a.y)/2,z=(q.b.z-q.a.z)/2;add(q.a.x+x,q.a.y+y,q.a.z+z,.75,3.2,.25,.2,-(1-q.t/1.1),x*1.2,y*1.2,z*1.2,-1)}
  for(const b of bolts){const a=b.t/b.L;for(let j=0;j<b.pts.length-1;j++){const p=b.pts[j],q=b.pts[j+1],x=(q.x-p.x)/2,y=(q.y-p.y)/2,z=(q.z-p.z)/2;
    add(p.x+x,p.y+y,p.z+z,b.w,4,9,13,-(1-a),x*1.25,y*1.25,z*1.25,-1)}}
  pg.instanceCount=i;for(const n of['ip','ic','ix'])pg.attributes[n].needsUpdate=true;pm.material.uniforms.res.value.set(rtB.width,rtB.height)}

/* ───────── 飛行船の造形 ───────── */
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t};
const clothT=o=>cv(1024,1024,(c,w,h)=>{c.fillStyle=o.base;c.fillRect(0,0,w,h);
  for(let i=0;i<150;i++){c.fillStyle=random()<.5?'rgba(255,240,210,.05)':'rgba(40,15,20,.06)';c.fillRect(rnd(w),rnd(h),rnd(30,140),rnd(20,130))}
  c.fillStyle=o.band;for(const y of o.bands)c.fillRect(0,y[0]*h,w,y[1]*h);
  for(let i=0;i<60;i++){const x=rnd(w),y=rnd(h),q=c.createLinearGradient(0,y,0,y+190);q.addColorStop(0,'rgba(30,12,18,.24)');q.addColorStop(1,'rgba(30,12,18,0)');c.fillStyle=q;c.fillRect(x,y,rnd(2,9),190)}
  c.fillStyle='rgba(25,10,15,.42)';for(let i=0;i<16;i++)c.fillRect(i*w/16,0,2.5,h);for(let i=0;i<14;i++)c.fillRect(0,i*h/14,w,4);
  c.fillStyle='rgba(255,235,205,.2)';for(let i=0;i<14;i++)c.fillRect(0,i*h/14+4,w,2);
  for(let i=0;i<14;i++){const x=rnd(w),y=rnd(h),a=rnd(24,60),b=rnd(24,60);c.fillStyle='rgba(60,30,30,.3)';c.fillRect(x,y,a,b);c.strokeStyle='rgba(255,230,200,.4)';c.setLineDash([5,4]);c.lineWidth=1.5;c.strokeRect(x+3,y+3,a-6,b-6)}c.setLineDash([]);
  c.fillStyle=o.mark;c.font='900 150px "Hiragino Mincho ProN","Noto Serif CJK JP",serif';c.textAlign='center';c.textBaseline='middle';
  for(const x of[0,.5,1]){c.save();c.translate(x*w,h*.5);c.rotate(PI/2*(x===.5?-1:1));c.scale(1.35,1);c.fillText(o.sig,0,0);c.restore()}});
const woodT=(a,b)=>cv(512,256,(c,w,h)=>{c.fillStyle=a;c.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){c.fillStyle=`rgba(${random()<.5?'255,210,160':'0,0,0'},${rnd(.02,.13)})`;c.fillRect(0,y,w,16);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(0,y,w,1.6);for(let i=0;i<4;i++)c.fillRect(rnd(w),y,2,16)}
  c.fillStyle=b;c.fillRect(0,64,w,14);c.fillStyle='rgba(255,215,150,.4)';c.fillRect(0,64,w,1.5);c.fillRect(0,77,w,1.5)});
function merge(gs){let n=0;gs=gs.map(q=>{const r=q.g.index?q.g.toNonIndexed():q.g;if(q.m)r.applyMatrix4(q.m);n+=r.attributes.position.count;return[r,q.c]});
  const p=new Float32Array(n*3),nn=new Float32Array(n*3),u=new Float32Array(n*2),c=new Float32Array(n*3);let o=0;
  for(const[r,k]of gs){p.set(r.attributes.position.array,o*3);nn.set(r.attributes.normal.array,o*3);if(r.attributes.uv)u.set(r.attributes.uv.array,o*2);const q=new T.Color(k??0xffffff);for(let i=0;i<r.attributes.position.count;i++){c[(o+i)*3]=q.r;c[(o+i)*3+1]=q.g;c[(o+i)*3+2]=q.b}o+=r.attributes.position.count}
  const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(p,3));b.setAttribute('normal',new T.BufferAttribute(nn,3));b.setAttribute('uv',new T.BufferAttribute(u,2));b.setAttribute('color',new T.BufferAttribute(c,3));return b}
const M4=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz));
const box=(w,h,d)=>new T.BoxGeometry(w,h,d),cyl=(a,b,h,s=10)=>new T.CylinderGeometry(a,b,h,s);
const rod=(a,b,r=.09)=>{const d=b.clone().sub(a),l=d.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize());return{g:cyl(r,r,l,4),m:new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(1,1,1))}};
function model(o){const{L,R:r,guns}=o,G=[],WD=[],GL=[],h=L/2;
  const prof=t=>r*Math.pow(max(0,sin(PI*Math.pow(t,.86))),.56);
  const seg=48,rings=44,pts=[];for(let i=0;i<=rings;i++)pts.push(new T.Vector2(max(.02,prof(i/rings)),(.5-i/rings)*L));pts.reverse();
  const env=new T.LatheGeometry(pts,seg);{const a=env.attributes.position;for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),t=atan2(z,x),k=1-.028*Math.pow(abs(cos(t*8)),6);a.setX(i,x*k);a.setZ(i,z*k)}env.computeVertexNormals()}
  env.rotateX(PI/2);env.rotateZ(PI/2);
  const col=o.metal,brass=0xb8864a;
  for(const t of[.1,.3,.5,.7,.86])G.push({g:new T.TorusGeometry(prof(t)+.12,.2,5,40),m:M4(0,0,(.5-t)*L),c:col});
  G.push({g:new T.SphereGeometry(r*.3,16,8),m:M4(0,0,h*.985,0,0,0,1,1,.8),c:brass},{g:cyl(.05,.3,r*.6,8),m:M4(0,0,h+r*.35,PI/2),c:brass});
  // 尾翼
  const fs=new T.Shape();fs.moveTo(0,0);fs.lineTo(r*1.9,0);fs.lineTo(r*.7,r*1.15);fs.lineTo(-r*.55,r*1.3);fs.lineTo(-r*.35,0);
  for(let i=0;i<4;i++){const e=new T.ExtrudeGeometry(fs,{depth:.35,bevelEnabled:false});e.translate(0,r*.42,-.17);e.rotateY(-PI/2);e.rotateZ(i*PI/2+(o.big?PI/4:0));e.translate(0,0,-h*.8);G.push({g:e,c:o.fin});
    const an=i*PI/2+(o.big?PI/4:0);for(let k=0;k<3;k++){const a=V(0,r*.5,-h*.8+k*r*.45-r*.3),b=V(0,r*(1.55-k*.13),-h*.8+k*r*.32-r*.4);a.applyAxisAngle(V(0,0,1),an);b.applyAxisAngle(V(0,0,1),an);G.push({...rod(a,b,.2),c:col})}}
  // 船体
  const hl=L*.56,hw=r*.62,hh=r*.62,hy=-r*1.0-hh*1.05;const hb=new T.BoxGeometry(1,1,1,4,5,22);{const a=hb.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i)*2,y=a.getY(i)*2,z=a.getZ(i)*2;const f=z>0?1-.96*z**3.2:1-.32*z**4,k=1-.42*(1-y)/2-.16*((1-y)/2)**3;
      const up=(z>0?z**3*.55:z*z*.42);a.setXYZ(i,x*hw*f*k,hy+(y*hh*(y>0?1:1))+up*hh*(y+1.4)/2,z*hl/2)}hb.computeVertexNormals()}
  WD.push({g:hb});
  WD.push({g:box(hw*1.5,hh*1,hl*.2),m:M4(0,hy+hh*1.7,-hl*.36)},{g:box(hw*1.05,hh*.8,hl*.13),m:M4(0,hy+hh*1.45,hl*.12)});
  G.push({g:box(hw*1.66,.3,hl*.225),m:M4(0,hy+hh*2.24,-hl*.36),c:col},{g:box(hw*1.2,.25,hl*.15),m:M4(0,hy+hh*1.88,hl*.12),c:col},{g:box(.5,hh*.5,hl*.86),m:M4(0,hy-hh*1.03,-hl*.03),c:col});
  for(const s of[-1,1]){for(let i=0;i<13;i++){const z=mix(-hl*.24,hl*.33,i/12);G.push({g:cyl(.07,.07,1.3,4),m:M4(s*hw*.94*(z>0?1-.96*(z*2/hl)**3.2:1),hy+hh+.6,z),c:col})}
    G.push({g:box(.14,.14,hl*.52),m:M4(s*hw*.93,hy+hh+1.25,-hl*.01),c:brass});
    for(let i=0;i<4;i++)GL.push({g:box(.12,hh*.36,hl*.026),m:M4(s*hw*.76,hy+hh*1.75,-hl*.43+i*hl*.046),c:0xffb35a});
    for(let i=0;i<5;i++){const z=mix(-hl*.4,hl*.3,i/4);G.push({...rod(V(s*hw*.85,hy+hh,z),V(s*r*.72,-r*.62,z*1.18+1.4),.1),c:col},{...rod(V(s*hw*.85,hy+hh,z),V(s*r*.72,-r*.62,z*1.18-1.4),.1),c:col})}
    for(let i=0;i<guns;i++){const z=mix(-hl*.33,hl*.26,guns>1?i/(guns-1):.5);G.push({g:cyl(.24*o.gs,.36*o.gs,3.2*o.gs,10),m:M4(s*(hw*.86+.9*o.gs),hy+hh*.12,z,0,0,PI/2),c:0x2c2830},{g:box(.3,1.5*o.gs,1.7*o.gs),m:M4(s*hw*.86,hy+hh*.12,z),c:brass},{g:new T.TorusGeometry(.32*o.gs,.09,5,10),m:M4(s*(hw*.86+2.4*o.gs),hy+hh*.12,z,0,PI/2),c:brass})}
    G.push({g:cyl(r*.17,r*.21,r*.95,12),m:M4(s*r*1.18,-r*.72,-L*.2,PI/2),c:col},{g:new T.TorusGeometry(r*.2,.12,5,16),m:M4(s*r*1.18,-r*.72,-L*.2+r*.45),c:brass},{...rod(V(s*hw,hy+hh*.8,-L*.2),V(s*r*1.18,-r*.72,-L*.2),.22),c:col},{...rod(V(s*r*.86,-r*.35,-L*.2),V(s*r*1.18,-r*.72,-L*.2),.22),c:col});}
  if(o.bow){for(const s of[-1,1]){G.push({g:cyl(.62,.7,3,10),m:M4(s*hw*.95,hy+hh*.55,hl*.2,PI/2),c:brass});for(let i=0;i<5;i++){const a=i*PI*.4;G.push({g:cyl(.13,.13,5,6),m:M4(s*hw*.95+cos(a)*.34,hy+hh*.55+sin(a)*.34,hl*.2+3.6,PI/2),c:0x2c2830})}}
    G.push({g:cyl(.55,.85,9,12),m:M4(0,hy+hh*1.35,hl*.42,PI/2),c:0x2c2830},{g:new T.TorusGeometry(.66,.2,6,14),m:M4(0,hy+hh*1.35,hl*.42+4.3),c:brass})}
  GL.push({g:new T.SphereGeometry(.55*o.gs,8,6),m:M4(0,hy+hh*1.9,hl*.44),c:0xffc873},{g:new T.SphereGeometry(.45,8,6),m:M4(0,0,-h*1.02),c:0xff5a3a});
  G.push({g:cyl(.1,.14,hh*1.4,5),m:M4(0,hy+hh*3,-hl*.44),c:col});
  const mk=(geo,mat)=>{const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m};
  const cloth=new T.MeshStandardMaterial({map:o.cloth,roughness:.78,metalness:.04}),solid=o.solid||=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.45}),wood=new T.MeshStandardMaterial({map:o.wood,roughness:.72});
  const glow=new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(3.2,3.2,3.2)});
  o.geo||={env,solid:merge(G),wood:merge(WD),glow:merge(GL),prop:merge([0,1,2].map(i=>({g:box(r*.09,r*.92,.12),m:M4(0,0,0,0,.3,i*PI/3*1),c:0x6b4a34})))};
  const grp=new T.Group();grp.add(mk(o.geo.env,cloth),mk(o.geo.solid,solid),mk(o.geo.wood,wood),new T.Mesh(o.geo.glow,glow));
  const props=[-1,1].map(s=>{const m=new T.Mesh(o.geo.prop,solid);m.position.set(s*r*1.18,-r*.72,-L*.2-r*.55);grp.add(m);return m});
  return{grp,props,cloth,wood,glow,hy,hw,hh,hl}}
const KIND={
 light:{name:'軽巡 ハヤブサ級',L:46,R:7,guns:4,gs:.85,metal:0x5a5e58,fin:0xe07a3a,hp:430,spd:48,turn:.6,rl:2.7,dmg:21,pt:300},
 heavy:{name:'重巡 イワオ級',L:74,R:11.5,guns:7,gs:1.15,metal:0x5e5148,fin:0x4a7a8c,hp:1350,spd:32,turn:.34,rl:3,dmg:24,pt:700,arm:.45,big:1},
 fire:{name:'火船',L:27,R:6.5,guns:0,gs:.7,metal:0x3a2c33,fin:0xc4581f,hp:110,spd:82,turn:1,pt:200},
 boss:{name:'旗艦 ナルカミ',L:124,R:18,guns:11,gs:1.6,metal:0x4a4448,fin:0xe8b84a,hp:7000,spd:28,turn:.24,rl:2,dmg:25,pt:3000,arm:.35,big:1}};
const tex=()=>{const w1=woodT('#7a4a2c','#1f6a6c'),w2=woodT('#9a6a42','#f2e6c4'),w3=woodT('#7a5a3e','#d8443a');
 KIND.light.cloth=clothT({base:'#7fae98',band:'#f2e6c4',bands:[[.12,.06],[.8,.06]],mark:'rgba(40,70,60,.85)',sig:'盗'});KIND.light.wood=w2;
 KIND.heavy.cloth=clothT({base:'#d8a63c',band:'#7a4a22',bands:[[.28,.03],[.7,.03]],mark:'rgba(90,50,20,.85)',sig:'水'});KIND.heavy.wood=w3;
 KIND.fire.cloth=clothT({base:'#d07a2a',band:'#2a1a1e',bands:[[.3,.1],[.55,.1]],mark:'rgba(40,16,20,0)',sig:''});KIND.fire.wood=w2;
 KIND.boss.cloth=clothT({base:'#b8443a',band:'#f2dfb0',bands:[[.16,.025],[.22,.012],[.76,.03]],mark:'rgba(226,182,92,.92)',sig:'鳴神'});KIND.boss.wood=w3};

// 体が画面をふさがないよう、カメラに近い部分は点描で透かす
const NEAR={value:20},fadeM=m=>{m.onBeforeCompile=q=>{q.uniforms.nr=NEAR;q.fragmentShader='uniform float nr;\n'+q.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float z=1./gl_FragCoord.w,h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float k=nr<1.?1.:max(smoothstep(.76,.9,z/nr),.45*smoothstep(.5,.72,z/nr));if(k<=h)discard;}')};return m};
const mm=new T.Matrix4(),mq=new T.Quaternion(),mv=V(),ms=V(),me3=new T.Euler(0,0,0,'YXZ'),cc=new T.Color();
/* ───────── 物語 ───────── */
const PRO=['五月五日。\nハルの家に、今年も\n鯉のぼりが上がった。','ばあちゃんの手縫いで、\n破れるたびに\n古着で継ぎを当ててきた。','ところがその日、\n急な嵐が吹いて、\n鯉は空へ飛ばされた。','空には、雷さまがいた。\n村の雨を、一滴残らず\n吸い上げている。','田んぼが枯れていく。\nそれを見て、鯉は思った。\n\n……おなかすいた。'];
const MEM=[['ふと、思い出した。\n\nしっぽの黄色い布は、\nハルが赤ん坊のころの\n産着だ。','泣いてばかりのハルも、\n鯉のぼりを見ると\n泣きやんだ。'],['また、思い出した。\n\n背中の青い布は、\nじいちゃんのシャツだ。','じいちゃんが亡くなった年、\nばあちゃんは二日かけて、\nその布を縫いつけた。'],['最後に、思い出した。\n\nおなかの縫い目だけ、\nひどく曲がっている。','ばあちゃんの目は、もう\n針の穴が見えない。\n\n今年縫ったのは、\nハルだった。']];
const GATE=['竜巻の中を、\n盗まれた雨が\n空へのぼっていく。\n\nまるで、さかさの滝だ。','滝をのぼりきった鯉は、\n竜になるという。'];
const FIN=['雷さまは、\n竜のおなかにおさまった。\n\n雨が、村へ帰っていく。','田んぼに水が戻った。\nその夜は、カエルの声で\n誰も眠れなかった。','竜はもう、ぼろぼろだった。\n\nそれでも、帰る道は\nわかっていた。','「おかえり。\nよう食べたねえ」\n\nばあちゃんが、\nまるいおなかをなでた。','……げふっ。','雷さまが出てきた。\n\nいまは毎朝、うちの\n田んぼを手伝っている。','次の年の五月五日。\n\nばあちゃんが糸を選び、\nハルが縫った。','「ばあちゃん、この鯉\n角が出たままだよ」\n\n「ええんよ。\nよう似合うとる」'];
// 章ごとの空と、村にもどった水の量
const SKY=[['#1f74c8','#bfe8f7','#fffdf4','#9dbbdc',.3,.12],['#2a7dbe','#cfeae6','#fffaea','#93a9c8',.42,.1],['#3d86b4','#f6e6b4','#fff3d4','#b3a0b0',.5,.07],['#2c6076','#b4d0bd','#eaf1e2','#5e7686',.72,.04],['#21414f','#86aca2','#d3e2d2','#3e5563',.9,.03],['#1c7ad2','#d2f3ff','#ffffff','#a6c6e4',.26,1]].map(a=>[...a.slice(0,4).map(c=>new T.Color(c)),a[4],a[5]]);
function skyTo(i,dt){const p=SKY[i],k=dt>=9?1:1-exp(-dt*.7);['zen','hor','lit','sha'].forEach((n,j)=>U[n].value.lerp(p[j],k));U.cov.value+=((st?.rain>0?max(.85,p[4]):p[4])-U.cov.value)*min(1,k*(st?.rain>0?3:1));const l=me.wet??p[5]+(st?.green||0);U.life.value+=(l-U.life.value)*(dt>=9?1:1-exp(-dt*(l>.5?.55:1.6)));U.spout.value+=((me.clear||me.home?0:1)-U.spout.value)*(dt>=9?1:1-exp(-dt*1.5));sun.intensity=mix(3.1,1.5,clamp((U.cov.value-.4)*2))}
const CH=[
 {n:'第一章',t:'飛ばされた鯉',d:54,cap:[16,60],mix:{bird:1},bal:2,talk:[[.8,'チリン','目が覚めた？ ぼくは風鈴のチリン。きみと同じ竿にいたんだ'],[5.2,'チリン','おなか空っぽでしょ。てるてる坊主の群れに、口から突っ込んで！'],[10,'チリン','画面を軽くたたくと、近くの敵に飛びかかるよ'],[18,'チリン','おなかいっぱいになったら「大げっぷ」！ まわりの敵が全部ごちそうになるよ'],[25,'チリン','焼けた敵は経験が 3倍。げっぷの後は体が軽くて、もっと飛べる！'],[45,'チリン','黒いのが来たら、横にはじいて！ 飛んでる間は当たらないよ']],el:[[32,'light']]},
 {n:'第二章',t:'雨どろぼう',d:60,cap:[60,130],mix:{bird:3,kite:1},bal:2,talk:[[1,'雷さま','なんじゃ、あの布きれは。わしのおやつを食うとるぞ'],[5.5,'チリン','さっきのお団子、おやつだったんだ……'],[18,'チリン','赤い玉は、口で受ければ食べられるよ。ちょっとすっぱい'],[27,'チリン','黄色い輪は、雷が落ちる合図！ すぐに曲がってよけて']],el:[[16,'light'],[38,'light'],[40,'light']]},
 {n:'第三章',t:'さかさの滝',d:62,cap:[110,190],mix:{bird:5,kite:2,fugu:1},bal:3,talk:[[1,'チリン','ばあちゃんが言ってた。滝をのぼった鯉は、竜になるんだって'],[6,'チリン','見て、あの竜巻。盗まれた雨が、滝みたいに空へのぼってる'],[34,'雷さま','田んぼなど知らん。それより、わしの晩めしは残っとるか']],el:[[12,'heavy'],[32,'light'],[34,'light'],[44,'heavy']]},
 {n:'第四章',t:'帰っておいで',d:70,cap:[180,300],mix:{bird:6,kite:2,fugu:2},bal:3,talk:[[1,'？？？','おーい！ 帰っておいでー！'],[5.2,'チリン','ハルの声だ！ まだ竿の下で待ってるよ'],[20,'チリン','「雨ごい」をすると、村に雨が戻るんだ。どんどん降らせて！']],el:[[10,'heavy'],[28,'light'],[29,'light'],[30,'light'],[46,'heavy'],[47,'heavy']]},
 {n:'終章',t:'雷さま',d:1e9,cap:[180,280],mix:{bird:6,kite:2,fugu:2},bal:1,talk:[[1,'雷さま','竜になったじゃと？ もとは、ただの布きれじゃろうが！'],[5.5,'チリン','ただの布じゃない。ばあちゃんとハルが縫ったんだ！'],[16,'チリン','雷さまも、焼けば食べられる……よね？'],[34,'ハル','いけーーーっ！']],el:[[2,'boss'],[40,'light'],[41,'light'],[75,'heavy'],[76,'heavy']]}];

/* ───────── 鯉から竜へ：からだ ───────── */
const tap=(a,b,r1,r2,s=8)=>{const d=b.clone().sub(a),l=d.length();return{g:new T.CylinderGeometry(r2,r1,l,s),m:new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))}};
const FORM=[
 {name:'布の鯉',L:17,R:2,B:35,top:'#1f63b4',mid:'#4aa6e0',bel:'#f4ead8',edge:'#f7f3e6',fin:0x2f6fc0,rid:0x2f6fc0,wave:1.1,sp:78},
 {name:'緋鯉',lv:5,L:25,R:2.9,B:46,top:'#b81f24',mid:'#ee5a35',bel:'#ffeacb',edge:'#ffd9a0',fin:0xe0442c,rid:0xe0442c,wave:1,sp:82},
 {name:'黒鉄の大鯉',lv:10,L:36,R:4,B:60,top:'#23233a',mid:'#4c5078',bel:'#e2b65c',edge:'#e9bd5e',fin:0xd9a441,rid:0xd9a441,wave:1.2,sp:86,metal:.45},
 {name:'角の生えた鯉',lv:18,L:60,R:4.4,B:74,top:'#a86a10',mid:'#f0b32e',bel:'#fff2c4',edge:'#fff0b0',fin:0xd8402c,rid:0xd8402c,wave:2.2,sp:90,metal:.4,horn:1},
 {name:'竜',L:112,R:5.2,B:98,top:'#0b6f6a',mid:'#27b59a',bel:'#f3cf7a',edge:'#8ff5d2',fin:0xf0b32e,rid:0xffc23e,wave:4.5,sp:98,metal:.35,dragon:1}];
FORM.push({...FORM[0],name:'角のある布の鯉',horn:1});
FORM.push({...FORM[4],name:'縫い目の竜',L:124,R:5.6,top:'#e9b93c',mid:'#fff1c4',bel:'#fffaf0',edge:'#e0a830',fin:0xe23b32,rid:0xe23b32,metal:.2,thread:1,sp:100});
const stage=i=>i===6?5:i;
const scaleT=o=>cv(512,1024,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);q.addColorStop(0,o.top);q.addColorStop(.2,o.mid);q.addColorStop(.36,o.mid);q.addColorStop(.46,o.bel);q.addColorStop(.54,o.bel);q.addColorStop(.64,o.mid);q.addColorStop(.8,o.mid);q.addColorStop(1,o.top);c.fillStyle=q;c.fillRect(0,0,w,h);
  const n=o.dragon?20:12,sx=w/n,sy=o.dragon?17:sx*.78,y0=o.dragon?0:h*.17;for(let y=h+sy,k=0;y>y0;y-=sy,k++)for(let i=-1;i<=n;i++){const x=(i+(k%2)/2+.5)*sx;c.beginPath();c.arc(x,y-sy,sx*.56,0,PI);const g2=c.createLinearGradient(0,y-sy,0,y);g2.addColorStop(0,'rgba(0,0,0,.36)');g2.addColorStop(.75,'rgba(255,255,255,.12)');c.fillStyle=g2;c.fill();c.strokeStyle=o.edge;c.globalAlpha=.75;c.lineWidth=2.4;c.stroke();c.globalAlpha=1}
  if(o.thread){c.strokeStyle='#e02a2a';c.lineWidth=9;c.lineJoin='round';for(const x0 of[70,442]){c.beginPath();for(let k=0;k<=46;k++)c.lineTo(x0+(k%2?26:-26)*rnd(.6,1.3),k*h/46);c.stroke()}}
  if(!o.dragon){c.fillStyle=q;c.fillRect(0,0,w,y0);c.strokeStyle=o.edge;c.lineWidth=9;c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,y0+sin(x/w*4*PI)*16);c.stroke();c.fillStyle='rgba(255,255,255,.75)';c.fillRect(0,0,w,14);
    if(o.L===17){const pt=(x,y,a,b,f)=>{c.fillStyle=f;c.fillRect(x,y,a,b);c.strokeStyle='rgba(255,252,240,.95)';c.setLineDash([13,9]);c.lineWidth=4;c.strokeRect(x+7,y+7,a-14,b-14);c.setLineDash([])};pt(330,690,120,150,'#f0c23c');pt(60,700,110,140,'#f0c23c');pt(20,380,105,150,'#2b4f9c');pt(390,380,105,150,'#7fb0e6');pt(120,480,74,90,'#d8574a');
      c.strokeStyle='#c22f2f';c.lineWidth=6;c.beginPath();for(let k=0;k<17;k++)c.lineTo(256+(k%2?20:-20)*rnd(.5,1.5),420+k*22+rnd(-6,6));c.stroke()}}});
const SEG=60,RAD=16,body=(()=>{const n=(SEG+1)*(RAD+1),g=new T.BufferGeometry(),u=new Float32Array(n*2),ix=[];for(let i=0;i<=SEG;i++)for(let j=0;j<=RAD;j++){const k=i*(RAD+1)+j;u[k*2]=j/RAD;u[k*2+1]=1-i/SEG;if(i<SEG&&j<RAD)ix.push(k,k+RAD+1,k+1,k+1,k+RAD+1,k+RAD+2)}
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(ix);
  const m=new T.Mesh(g,fadeM(new T.MeshStandardMaterial({side:T.FrontSide,roughness:.5})));m.frustumCulled=false;m.castShadow=m.receiveShadow=true;scene.add(m);return m})();
const ridge=(()=>{const n=(SEG+1)*2,g=new T.BufferGeometry(),ix=[];for(let i=0;i<SEG;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.setIndex(ix);const m=new T.Mesh(g,fadeM(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6})));m.frustumCulled=false;m.castShadow=true;scene.add(m);return m})();
/* Blenderで作った部品（models.js）。領域番号ごとに姿の色を塗り、焼き込んだ陰影を掛ける */
const b64=(t,A)=>{const q=atob(t),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return new A(u.buffer)};
function blend(name,pal,sc=1){const m=MODELS[name],p=b64(m.p,Int16Array),n=b64(m.n,Int8Array),g=b64(m.g,Uint8Array),a=b64(m.a,Uint8Array),N=g.length,P=new Float32Array(N*3),K=new Float32Array(N*3),C=pal.map(c=>Array.isArray(c)?c.map(q=>new T.Color(q)):new T.Color(c)),c=new T.Color(),k=m.s*sc/32767;
  for(let i=0;i<N;i++){for(let j=0;j<3;j++){P[i*3+j]=p[i*3+j]*k;K[i*3+j]=n[i*3+j]/127}const q=C[g[i]];if(Array.isArray(q)){const h=K[i*3+1]*.55+clamp(P[i*3+1]/sc,-1,1)*.45;h>0?c.lerpColors(q[1],q[0],h**1.3):c.lerpColors(q[1],q[2],min(1,-h*1.7))}else c.copy(q);const s=.16+.84*(a[i]/255)**1.15;c.multiplyScalar(s).toArray(P.C||=new Float32Array(N*3),i*3)}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));G.setAttribute('normal',new T.BufferAttribute(K,3));G.setAttribute('color',new T.BufferAttribute(P.C,3));G.setAttribute('uv',new T.BufferAttribute(new Float32Array(N*2),2));G.setIndex(new T.BufferAttribute(b64(m.i,Uint16Array),1));return G}
const palOf=o=>[[o.top,o.mid,o.bel],0xfff3dc,0x120c16,o.dragon||o.horn?0xf2b63a:0xd9a03a,o.fin,0xa3262a,0xffd84a,o.thread?0xffd23e:o.dragon||o.horn?0xff7a2a:0xffe0a0,o.bel];
const headM=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.12,side:T.DoubleSide});
function headOf(o){const g=new T.Group(),r=o.R,pal=palOf(o),add=(n,p=g)=>{const m=new T.Mesh(blend(n,pal,r),headM);m.castShadow=true;p.add(m);return m};
  if(o.dragon){add('dragon');const jw=new T.Group();jw.position.set(0,-r*.34,r*.25);add('jaw',jw);g.add(jw);g.userData.jaw=jw;for(const s of[-1,1]){const e=new T.Mesh(new T.SphereGeometry(r*.13,10,8),new T.MeshBasicMaterial({color:new T.Color(7,4.6,1)}));e.scale.set(.5,1,1);e.position.set(s*r*.9,r*.56,r*1.0);g.add(e);const q=new T.Mesh(new T.SphereGeometry(r*.075,8,6),new T.MeshBasicMaterial({color:0x080408}));q.scale.set(.5,1.6,.6);q.position.set(s*r*.96,r*.56,r*1.03);g.add(q)}}
  else add(o.horn?'horn':'carp');return g}
const legG=r=>blend('leg',palOf(FORM[4]),r*.8);
let legs=[];
function setForm(i){const o=FORM[i];me.f=i;me.o=o;o.tex||=scaleT(o);o.head||=headOf(o);body.material.map=o.tex;body.material.metalness=o.metal||0;body.material.roughness=o.metal?.38:.8;ridge.material.color.set(o.rid);
  if(me.head)scene.remove(me.head);me.head=o.head;scene.add(me.head);for(const l of legs)scene.remove(l);legs=[];
  if(o.dragon){o.leg||=blend('leg',palOf(o),o.R*.8);for(const[v,s]of[[.17,1],[.17,-1],[.5,1],[.5,-1]]){const m=new T.Mesh(o.leg,headM);m.scale.x=s;m.userData.v=v;m.matrixAutoUpdate=false;m.castShadow=true;scene.add(m);legs.push(m)}}}
const prof=(o,v)=>o.dragon?(v<.06?.8+v*3.3:v<.45?1:1-((v-.45)/.55)**1.5*.9):(v<.24?.8+.2*sin(v/.24*PI/2):1-((v-.24)/.76)**1.25*.64);
const t1=V(),t2=V(),t3=V(),t4=V(),UP=V(0,1,0);
function skin(){const o=me.o,tr=me.tr,pa=body.geometry.attributes.position.array,na=body.geometry.attributes.normal.array,ra=ridge.geometry.attributes.position.array,rn=ridge.geometry.attributes.normal.array;
  let k=0,acc=0,prev=me.p;const P0=[];for(let i=0;i<=SEG;i++){const s=o.L*i/SEG;while(k<tr.length&&acc+prev.distanceTo(tr[k])<s){acc+=prev.distanceTo(tr[k]);prev=tr[k++]}
    const nx=tr[k];const p=nx?prev.clone().lerp(nx,(s-acc)/(prev.distanceTo(nx)||1)):prev.clone().addScaledVector(fwd(),-(s-acc));P0.push(p)}
  const rt=V(-cos(me.h),0,sin(me.h));for(let i=0;i<=SEG;i++){const s=o.L*i/SEG,v=i/SEG,a=o.wave*min(1,s/(o.R*5))*(.35+v*.9);const w=o.dragon?.085:.42,q=time*(o.dragon?5:11);P0[i].addScaledVector(rt,sin(q-s*w)*a);P0[i].y+=cos(q*.8-s*w*.8)*a*.45}
  for(let i=0;i<=SEG;i++){const v=i/SEG;t1.copy(P0[max(0,i-1)]).sub(P0[min(SEG,i+1)]).normalize();t2.crossVectors(t1,UP).normalize();t3.crossVectors(t2,t1);const rl=me.roll*(1-v)*.9;t4.copy(t2).multiplyScalar(cos(rl)).addScaledVector(t3,sin(rl));t3.multiplyScalar(cos(rl)).addScaledVector(t2,-sin(rl));t2.copy(t4);
    let r=o.R*prof(o,v);{const bl=(st?.bl0||0)*(o.dragon?.4:.5);r*=1+bl*exp(-(((v-.36)/.2)**2));for(const q of me.gu)r*=1+q.s*exp(-(((v-q.t)/.055)**2))}let rx=r,ry=r;if(!o.dragon&&v>.8){const u=(v-.8)/.2;rx=r*(1-u*.88);ry=r*(1+u*2.1)}if(o.dragon&&v>.93){const u=(v-.93)/.07;rx=o.R*.1;ry=o.R*(.2+sin(u*PI)*1.1)}
    for(let j=0;j<=RAD;j++){const a=j/RAD*2*PI,c=cos(a),s=sin(a),q=(i*(RAD+1)+j)*3,p=P0[i];const notch=!o.dragon&&i===SEG?1-abs(c)*0+(1-abs(c))*o.R*1.4:0;
      pa[q]=p.x+t3.x*c*ry+t2.x*s*rx+t1.x*notch;pa[q+1]=p.y+t3.y*c*ry+t2.y*s*rx+t1.y*notch;pa[q+2]=p.z+t3.z*c*ry+t2.z*s*rx+t1.z*notch;
      let nx=t3.x*c/ry+t2.x*s/rx,ny=t3.y*c/ry+t2.y*s/rx,nz=t3.z*c/ry+t2.z*s/rx;const l=hypot(nx,ny,nz)||1;na[q]=nx/l;na[q+1]=ny/l;na[q+2]=nz/l}
    const h=o.dragon?(v>.94?0:o.R*(.75+(i%2)*.75)*(1-v*.5)):v>.22&&v<.68?o.R*.8*sin((v-.22)/.46*PI)**.7*(1+.12*(i%2)):0,q=i*6;
    ra[q]=P0[i].x+t3.x*ry*.9;ra[q+1]=P0[i].y+t3.y*ry*.9;ra[q+2]=P0[i].z+t3.z*ry*.9;const b=ry*.9+h,bk=-h*.55;ra[q+3]=P0[i].x+t3.x*b+t1.x*bk;ra[q+4]=P0[i].y+t3.y*b+t1.y*bk;ra[q+5]=P0[i].z+t3.z*b+t1.z*bk;for(const z of[0,3]){rn[q+z]=t2.x;rn[q+z+1]=t2.y;rn[q+z+2]=t2.z}
    for(const l of legs)if(floor(l.userData.v*SEG)===i){l.matrix.makeBasis(t2.clone().multiplyScalar(l.scale.x),t3,t1.clone());l.matrix.setPosition(P0[i].x+t2.x*l.scale.x*rx*.7,P0[i].y+t2.y*l.scale.x*rx*.7-ry*.3,P0[i].z+t2.z*l.scale.x*rx*.7);l.matrixWorldNeedsUpdate=true}}
  me.sp0=P0;for(const m of[body,ridge])for(const n of['position','normal'])m.geometry.attributes[n].needsUpdate=true;
  me.head.position.copy(P0[0]);me.head.rotation.set(-me.pa,me.h,me.roll,'YXZ');const mo=me.mo||0,jw=me.head.userData.jaw;if(jw){jw.rotation.x=.1+mo*.75;me.head.scale.setScalar(1+mo*.1)}else me.head.scale.set(1+mo*.3,1+mo*.36,1+mo*.1)}

/* ───────── 状態 ───────── */
let mode='load',me={},ships=[],sw=[],shots=[],eb=[],gems=[],bolts=[],nums=[],later=[],chunks=[],time=0,stop=0,slow=0,kick=0,shake=0,hurt=0,boost=0,white=0,camYaw=0,hintT=0,snapS=null,lines=null,lineI=0,lineCb=null;
const shells=[];let threads=[];let st,waves=[],pins=[],rock=[];const camF=V(0,0,1),camP=V(),camL=V(0,0,1),storm=U.storm.value;
const store={get:k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let best=store.get('arashi-koi')||null;
function windAt(x,z){const dx=storm.x-x,dz=storm.z-z,r=hypot(dx,dz)||1;if(r>290)return{x:0,z:0,r};const k=(1-r/290)**1.4;return{x:(dx*25+dz*30)*k/r,z:(dz*25-dx*30)*k/r,r}}
const fwd=()=>V(sin(me.h)*cos(me.pa),sin(me.pa),cos(me.h)*cos(me.pa));
const side=()=>V(-cos(me.h),0,sin(me.h));

/* 攻撃と守りの札 */
const WP={
 obire:{k:'波',n:'青海波',w:'急に曲がる・飛びかかると',d:'藍色の波が走り、のまれた敵が焼ける',l:['波 1つ','波が 1.4倍 大きくなる','波 1つ → 3つ','威力 1.7倍','波 3つ → 5つ'],e:['大波','波が四方八方へ広がる'],p:'hire'},
 kami:{k:'雷',n:'雷太鼓',w:'7体食べるごとに',d:'太鼓がドンと鳴り、敵に雷が落ちる',l:['太鼓 2つ','太鼓 2つ → 3つ','威力 1.6倍','太鼓 3つ → 5つ','落ちた場所のまわりも焼ける'],e:['連れ太鼓','雷が敵から敵へ飛び移る。4体ごとに鳴る'],p:'taiko'},
 yaiba:{k:'扇',n:'舞い扇',w:'いつも',d:'扇が体のまわりを舞い、触れた敵が焼ける',l:['扇 2枚','扇 2枚 → 4枚','舞う輪が広がる','扇 4枚 → 5枚','威力 1.5倍'],e:['扇の乱舞','二重の輪になって舞い、敵を引き寄せる'],p:'fukuro'},
 hi:{k:'狐',n:'狐火',w:'食べるたびに',d:'青い狐火が飛び出し、敵を追いかけて焼く',l:['狐火 1つ','狐火 1つ → 2つ','威力 1.6倍','狐火 2つ → 3つ','当たると、まわりに燃え広がる'],e:['九尾の火','九つの狐火が、絶えず敵を追う'],p:'kuchi'},
 kaza:{k:'車',n:'風車',w:'飛びかかるたびに',d:'風車が飛んでいき、敵を焼いて戻ってくる',l:['風車 1つ','風車 1つ → 2つ','風車が大きくなる','風車 2つ → 3つ','威力 1.5倍'],e:['大風車','特大の風車 2つが、まとめて焼く'],p:'chikara'},
 hana:{k:'花',n:'打ち上げ花火',w:'9体食べるごとに',d:'花火が敵を追いかけて爆発する',l:['花火 1発','花火 1発 → 2発','爆発が 1.4倍 広がる','花火 2発 → 3発','威力 1.5倍'],e:['三尺玉','空いっぱいの花火が 3発。7体ごとに出る'],p:'nui'},
 ko:{k:'子',n:'子鯉',w:'いつも',d:'子鯉がついてきて、自分で敵を食べる',l:['子鯉 1匹','子鯉 1匹 → 2匹','泳ぎが速くなる','子鯉 2匹 → 3匹','子鯉 3匹 → 4匹'],e:['鯉の大家族','子鯉が 8匹 に増える'],p:'kuchi'}};
const PS={chikara:{k:'力',n:'力こぶ',d:'すべての技の威力が 18% 上がる'},taiko:{k:'鉢',n:'ねじりはちまき',d:'雷太鼓と花火が、少ない数で出るようになる'},fukuro:{k:'袋',n:'風袋',d:'すべての技の範囲が 14% 広がる'},kuchi:{k:'口',n:'大きな口',d:'敵を吸い寄せる範囲が 22% 広がる'},hire:{k:'鰭',n:'速いひれ',d:'泳ぐ速さと、飛びかかる距離が 9% 伸びる'},nui:{k:'縫',n:'ばあちゃんの刺し子',d:'体力が 25 増え、受ける傷が 8% 減る'}};
const lvW=k=>st.w[k]||0,lvP=k=>st.p[k]||0,D=()=>1+.18*lvP('chikara'),C=()=>.91**lvP('taiko'),A=()=>1+.14*lvP('fukuro');
function fresh(){return{lv:1,xp:0,need:6,hp:100,w:{obire:1},p:{},kills:0,eat:0,evo:0,ch:0,ct:0,pow:0,bal:0,cd:{},combo:0,cbt:0,mc:0,t:0,queue:0,score:0,inv:0,dash:0,dcd:0,hm:0,ul:0,el:0,tk:0,form:0,bl:0,bl0:0,ec:0,eh:0,fire:0,spit:0,sw:0,ch0:0,tl:0}}
const maxHp=()=>100+25*lvP('nui')+stage(me.f)*12;
function clearAll(){for(const s of ships)kill(s);ships=[];sw=[];schools=[];waves=[];marks=[];threads=[];shots=[];eb=[];gems=[];bolts=[];pins=[];rock=[];drums=[];kf=[];stamps=[];me.bl=[];P.length=0;later=[];nums=[];chunks=[];$('talk').style.opacity=0;talkQ=[]}
function initMe(){Object.assign(me,{p:V(0,70,0),h:.2,pa:0,vh:0,sp:70,roll:0,vel:V(0,0,70),die:0,coil:0,chain:0,tr:[],gu:[],mo:0});for(let i=1;i<180;i++)me.tr.push(V(-sin(.2)*i,70,-cos(.2)*i));camF.copy(fwd());camYaw=me.h;me.cp=0;slow=stop=hurt=0}
function kill(s){scene.remove(s.grp);s.cloth.dispose();s.wood.dispose();s.glow.dispose()}

Object.assign(KIND.light,{name:'空飛ぶやかん',L:30,R:12,guns:4,big:0,arm:1,hp:420,rl:3.2,dmg:11,xp:14,q:8.6,m:'yakan',pal:[['#ffd98a','#e8a03c','#b86a2a'],0xfffaf0,0x2a1c1c,0xffe6a8,0xffffff,0xff6a2a,0xffd84a,0xffffff,0xffffff],done:'お湯が沸いた！'});
Object.assign(KIND.heavy,{name:'大釜',L:42,R:19,guns:7,hp:1900,rl:2.8,dmg:13,xp:30,q:12,m:'kama',pal:[['#6a6478','#4a4658','#2f2b3a'],0xffffff,0x120c16,0xd8a868,0xffffff,0xff5a2a,0xffd84a,0xffffff,0xffffff],done:'ごはんが炊けた！'});
Object.assign(KIND.boss,{name:'雷さま',L:78,R:36,guns:9,hp:72000,rl:2,dmg:15,xp:0,q:9.5,m:'raijin',pal:[['#f0705a','#dc4a3c','#a8302c'],0xfffaf0,0x24161a,0xf2b83a,0x6c7290,0xc8342c,0xffd84a,0xf4e8d0,0xf6b8a0],done:'雷おこし、完成！'});
/* ───────── 村 ───────── */
const rivX=z=>150*sin(z*.0031)+60*sin(z*.0083+1),hs=(a,b)=>{const q=sin(a*127.1+b*311.7)*43758.5;return q-floor(q)};
const prism=(w,h,d,e=0)=>{const f=new T.Shape();f.moveTo(-w/2,0);f.quadraticCurveTo(-w*.18,h*.35,-e*w/2,h);f.lineTo(e*w/2,h);f.quadraticCurveTo(w*.18,h*.35,w/2,0);const g=new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:false,curveSegments:5});g.translate(0,0,-d/2);g.rotateY(PI/2);return g};
const houseG=(roof)=>merge([{g:box(17,6,11),m:M4(0,3.4,0),c:0xf3e8cf},{g:box(17.3,1.2,11.3),m:M4(0,1,0),c:0x7a5236},{g:prism(17,7,22,.12),m:M4(0,6,0),c:roof},{g:box(22.4,.9,1.5),m:M4(0,13,0),c:0x55606a},{g:box(18,.5,4),m:M4(0,1.5,7),c:0xb98a58},{g:box(9,4,.4),m:M4(-2,3.8,5.6),c:0xfff6de},...[-5,-2,1].map(x=>({g:box(.3,4,.5),m:M4(x,3.8,5.7),c:0x6b4630})),{g:box(4,3.2,.4),m:M4(5.8,3.6,5.6),c:0x6d4a34},...[-8,8].map(x=>({g:box(.5,5,.5),m:M4(x,3.6,8.6),c:0x7a5236})),{g:prism(6,2.4,18,0),m:M4(0,5.2,7.6),c:roof}]);
const treeG=merge([{g:cyl(.5,.9,6,6),m:M4(0,3,0),c:0x6b4a34},...[[0,9,0,4.4],[2.8,7.6,1.2,3.1],[-2.6,7.8,-1,3.2],[.4,11.6,-.6,3.2],[-.8,7.4,2.6,2.8]].map(([x,y,z,q],i)=>({g:new T.IcosahedronGeometry(q,2),m:M4(x,y,z,i,i*2,0,1,.86,1),c:[0x3f7d33,0x4d8f38,0x376f33,0x67a840,0x458538][i]}))]);
const poleG=merge([{g:cyl(.22,.32,19,6),m:M4(0,9.5,0),c:0x8a7460},{g:box(5.5,.35,.35),m:M4(0,17.5,0),c:0x6a5a4c},{g:box(4,.3,.3),m:M4(0,15.8,0),c:0x6a5a4c},{g:cyl(.5,.5,1.5,8),m:M4(1.1,14.6,0),c:0x9aa4a8}]);
const vm=()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.9});const VI=[inst(houseG(0x5d7488),vm(),46),inst(houseG(0xb0603c),vm(),46),inst(treeG,vm(),330),inst(poleG,vm(),70)];VI.forEach(q=>{q.castShadow=false;q.receiveShadow=false});
const HZ=2300,HX=()=>rivX(HZ)+58;let vz=1e9,vx=1e9;
function village(){if(abs(me.p.z-vz)<120&&abs(me.p.x-vx)<200)return;vz=me.p.z;vx=me.p.x;const c=[0,0,0,0],RX=z=>rivX(z)+1500*Math.round((me.p.x-rivX(z))/1500),put=(k,x,z,h,q)=>{const i=VI[k];if(c[k]>=i.instanceMatrix.count||hypot(x-HX(),z-HZ)<46)return;mm.compose(mv.set(x,0,z),mq.setFromEuler(me3.set(0,h,0)),ms.set(q,q*(k===2?1+.2*sin(x):1),q));i.setMatrixAt(c[k]++,mm)};
  const z0=floor((vz-1100)/40);for(let n=0;n<55;n++){const z=(z0+n)*40,X=RX(z);for(const sd of[-1,1]){const a=hs(z,sd);if(a<.42){const d=46+hs(z,sd+7)*58;put(hs(z,sd+3)<.7?0:1,X+sd*d,z,hs(z,sd+2)*.8-(sd>0?PI/2:-PI/2),1)}for(let t=0;t<3;t++){const b=hs(z+t*13,sd*5+t);if(b<.95)put(2,X+sd*(32+hs(z+t,sd*9)*95),z+b*36,b*6,.75+b*.7)}}put(3,X+30,z+9,atan2(rivX(z+40)-X,40),1)}
  VI.forEach((i,k)=>{i.count=c[k];i.instanceMatrix.needsUpdate=true})}
// ハルの家の庭
const home=new T.Group();{const h=new T.Mesh(houseG(0x5d7488),vm());h.position.set(20,0,4);h.rotation.y=-.5;h.castShadow=h.receiveShadow=true;const t=new T.Mesh(treeG,vm());t.position.set(36,0,-15);t.scale.setScalar(1.3);const p=new T.Mesh(merge([{g:cyl(.28,.42,34,8),m:M4(0,17,0),c:0xc9a877},{g:new T.SphereGeometry(.8,12,10),m:M4(0,34.4,0),c:0xf2b63a}]),vm());p.castShadow=true;home.add(h,t,p);
  const mk=(n,pal,x,z,q,ry)=>{const m=new T.Mesh(blend(n,pal,q),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}));m.position.set(x,0,z);m.rotation.y=ry;m.castShadow=true;home.add(m);return m};
  home.userData.a=mk('raijin',KIND.boss.pal,-8.5,9,.85,.6);home.userData.a.position.y=3.9;home.userData.g=mk('granny',[0x6b6fa8,0xfffaf0,0x3a2a2a,0xf0c39c,0xd9d6d0,0xe58a78,0xf0c23c,0x8a3f4a,0xffffff],5.4,7,2.5,.35);home.userData.h=mk('haru',[0x3f6fae,0xfffaf0,0x2a1c1c,0xf2c49e,0x3b2a24,0xd8483a,0xf2c53c,0x8a3f4a,0xffffff],10.6,8,2.4,-.1);
  const w=new T.Mesh(merge([0,1,2,3,4,5].map(i=>({g:box(.25,2.4,.9),m:M4(sin(i*PI/3)*1.6,cos(i*PI/3)*1.6,0,0,0,-i*PI/3),c:i%2?0xe04a3a:0xf6d04a}))),vm());w.position.set(0,33.4,.9);home.add(w);home.userData.w=w}
home.position.set(HX(),0,HZ);scene.add(home);
function homeStep(){const d=home.userData;d.a.visible=!!me.adm;d.a.rotation.x=.25+.3*sin(time*3);d.w.rotation.z=time*5;d.h.rotation.z=sin(time*7)*.09;d.h.position.y=abs(sin(time*3.5))*.7;d.g.rotation.z=sin(time*1.2)*.03}
// 竿につながれている間の鯉
function moor(dt){const o=me.o;me.h=PI*.5+.35+sin(time*.4)*.12;me.pa=.05;me.roll=sin(time*1.1)*.08;me.p.set(home.position.x-1,31.5-(o.L===17?0:0),home.position.z+.6);me.vel.set(0,0,0);me.sp=40;me.tr=[];const f=fwd();for(let i=1;i<60;i++){const q=me.p.clone().addScaledVector(f,-i);q.y-=i*i*.007;me.tr.push(q)}st.bl0+=((me.full||0)-st.bl0)*(1-exp(-dt*3))}

/* ───────── 群れ ───────── */
const kiteT=cv(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#f7ecd2';c.beginPath();c.moveTo(70,8);c.lineTo(186,8);c.lineTo(190,86);c.lineTo(252,78);c.lineTo(250,166);c.lineTo(186,160);c.lineTo(176,248);c.lineTo(80,248);c.lineTo(70,160);c.lineTo(6,166);c.lineTo(4,78);c.lineTo(66,86);c.closePath();c.fill();c.save();c.clip();c.fillStyle='#1f3f8f';c.fillRect(0,92,w,160);c.fillStyle='#c4262b';c.fillRect(0,176,w,80);c.fillStyle='#f7ecd2';c.beginPath();c.moveTo(96,92);c.lineTo(128,150);c.lineTo(160,92);c.fill();for(const x of[34,222]){c.beginPath();c.arc(x,122,20,0,7);c.fill()}c.restore();
  c.strokeStyle='#15101c';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(84,34);c.lineTo(118,46);c.moveTo(172,34);c.lineTo(138,46);c.moveTo(104,78);c.quadraticCurveTo(128,66,152,78);c.stroke();c.fillStyle='#15101c';for(const x of[104,152]){c.beginPath();c.arc(x,58,6.5,0,7);c.fill()}c.fillRect(70,4,116,13)});
const wing0=(s)=>{const f=new T.Shape();f.moveTo(0,.9);f.lineTo(3.6,.5);f.lineTo(5.6,-1);f.lineTo(3.9,-.7);f.lineTo(3.2,-1.7);f.lineTo(2.1,-.9);f.lineTo(1.2,-1.8);f.lineTo(0,-1);const g=new T.ShapeGeometry(f);g.rotateX(PI/2);if(s<0)g.scale(-1,1,1);return{g,c:0x33262f}};
const flap=(m,amp)=>{m.onBeforeCompile=s=>{s.uniforms.tm=U.time;s.vertexShader='uniform float tm;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(tm*15.+instanceMatrix[3].y*.7+instanceMatrix[3].x*.02)*'+amp+';')};return m};
const TY={
 bird:{ed:0,hp:9,r:5.2,dmg:7,xp:1,a:.5,s:26,n:320,ck:[2,.95,.26],geo:blend('teru',[['#ffffff','#fbf6e8','#cfc6c4'],0xffffff,0x2a1c1c,0xd9a03a,0xffffff,0xe03a34,0xffd84a,0xe03a34,0xffffff],2.5),mat:fadeM(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,emissive:0x1c1a18}))},
 kite:{ed:1,hp:26,r:6,dmg:9,xp:2,a:.93,s:9,n:110,ck:[2.4,1.2,.35],geo:blend('kasa',[0xffffff,0xfffaf0,0x1c1216,0x8a5a34,0xffffff,0x7a3a9a,0xffd84a,0xf0c24a,0xf0c39c],2.6),mat:fadeM(new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide,emissive:0x140c10}))},
 fugu:{ed:2,hp:120,r:8,dmg:16,xp:7,a:.72,s:14,n:50,ck:[2.4,1.15,.3],geo:blend('kooni',[['#6fb6e8','#4a94d6','#3a78b8'],0xfffaf0,0x2a1a1a,0xf2c53c,0x6a6f8c,0xe03a34,0xffd84a,0xf08a2a,0x9ad4f4],2.9),mat:fadeM(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,emissive:0x101018}))},
 bal:{ed:0,hp:6,r:6,dmg:12,xp:2,a:0,s:0,n:60,geo:mineG0(),mat:new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.15,emissive:0x0a2038})}};
function mineG0(){return merge([{g:new T.SphereGeometry(3.6,16,12),m:M4(0,0,0,0,0,0,1,1.12,1),c:0x4aa8e4},{g:new T.TorusGeometry(3.2,.3,5,24),m:M4(0,1.6,0,PI/2),c:0xffffff},{g:new T.TorusGeometry(3.2,.3,5,24),m:M4(0,-1.6,0,PI/2),c:0xf2d23c},{g:cyl(.3,1.1,1.5,8),m:M4(0,-4.5,0),c:0x2f86c4},{g:cyl(.08,.08,6,4),m:M4(0,-7.6,0),c:0xffffff}])}
function inst(g,m,n){const i=new T.InstancedMesh(g,m,n);i.frustumCulled=false;i.count=0;scene.add(i);return i}
for(const k in TY){const t=TY[k];t.i=inst(t.geo,t.mat,t.n);t.i.setColorAt(0,new T.Color(1,1,1))}
const gemI=inst(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffffff}),420);gemI.setColorAt(0,new T.Color());
const mochiI=inst(merge([{g:new T.SphereGeometry(1.7,14,10),m:M4(0,0,0,0,0,0,1.2,.7,1),c:0xfff6ea},{g:new T.SphereGeometry(1.85,14,8,0,PI),m:M4(0,0,-.15,0,0,0,1.25,.75,1),c:0x4e8a3a}]),new T.MeshStandardMaterial({vertexColors:true,emissive:0x333322}),12);
const chI=inst(box(1,1,1),new T.MeshStandardMaterial({color:0x5a3a30,roughness:.7,emissive:0x501804}),200);
const fanG=(()=>{const n=18,m=5,P=[],K=[],I=[],c=new T.Color(),A0=1.12;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=-A0+i/n*2*A0,q=j/m,rr=.5+q*4.3;P.push(cos(a)*rr-1.4,(i%2?.16:-.16)*q,sin(a)*rr);const x=cos(a)*rr,z=sin(a)*rr,sun=hypot(x-3.1,z)<1.15;c.set(j<2?0x6b3f22:sun?0xd92b22:j===m?0xfff6dc:0xf4c23a);if(j>=2&&i%2&&!sun)c.multiplyScalar(.86);K.push(c.r,c.g,c.b);if(i<n&&j<m){const k=i*(m+1)+j;I.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);return g})();
const bladeI=inst(fanG,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(1.15,1.15,1.15)}),40);
// 青海波の文様を描いた、せり上がる波
const waveT=cv(256,192,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#174a86';c.beginPath();c.moveTo(0,h);c.lineTo(0,58);for(let i=0;i<8;i++){const x=i*32;c.quadraticCurveTo(x+6,14+(i%2)*14,x+20,30+(i%2)*10);c.quadraticCurveTo(x+30,42,x+32,58-(i%2)*8)}c.lineTo(w,h);c.fill();c.save();c.clip();for(let y=0,k=0;y<h+30;y+=15,k++)for(let i=-1;i<9;i++){const x=i*32+(k%2)*16;for(const[q,f]of[[17,'#eaf6ff'],[14.5,'#1c5fa8'],[11,'#eaf6ff'],[8.5,'#3a8fd0'],[5,'#eaf6ff']]){c.fillStyle=f;c.beginPath();c.arc(x,y+62,q,PI,0);c.fill()}}c.restore();
  c.strokeStyle='#fff';c.lineWidth=11;c.lineCap='round';for(let i=0;i<8;i++){const x=i*32;c.beginPath();c.arc(x+17,40+(i%2)*9,12,PI*.95,PI*2.25);c.stroke();c.fillStyle='#fff';for(let j=0;j<3;j++){c.beginPath();c.arc(x+8+j*10,12+((i*7+j*5)%13),3.6-j*.6,0,7);c.fill()}}});
const waveI=inst((()=>{const n=16,m=5,P=[],Q=[],I=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=-1.15+i/n*2.3,v=j/m,y=v*5.4-2.2;P.push(cos(a)*4.4-3+v*v*1.9,y,sin(a)*5.6);Q.push(i/n,v);if(i<n&&j<m){const k=i*(m+1)+j;I.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setIndex(I);return g})(),new T.MeshBasicMaterial({map:waveT,alphaTest:.45,side:T.DoubleSide}),40);
const drumI=inst(merge([{g:cyl(3.4,3.4,4.2,22),m:M4(0,0,0,PI/2),c:0xc8342c},{g:new T.SphereGeometry(3.4,22,8),m:M4(0,0,0,0,0,0,1.09,1.09,.5),c:0xb02a26},...[2.15,-2.15].flatMap(z=>[{g:cyl(3.1,3.1,.2,22),m:M4(0,0,z,PI/2),c:0xf8ecd0},{g:new T.TorusGeometry(3.2,.3,6,22),m:M4(0,0,z),c:0xf2b83a},...[0,1,2].map(i=>({g:cyl(.75,.75,.1,12),m:M4(cos(i*2.09)*1.15,sin(i*2.09)*1.15,z+(z>0?.14:-.14),PI/2),c:0x24161a}))])]),new T.MeshBasicMaterial({vertexColors:true}),12);
const pinI=inst(merge([0,1,2,3,4,5].map(i=>{const f=new T.Shape();f.moveTo(0,0);f.quadraticCurveTo(.2,1.6,1.7,2.6);f.quadraticCurveTo(1.9,1,0,0);const g=new T.ShapeGeometry(f,6);g.rotateZ(i*PI/3);return{g,c:[0xff4a3a,0xffd23e,0x3ad0e8][i%3]}}).concat([{g:new T.SphereGeometry(.4,8,6),c:0xffffff}])),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color(1.6,1.6,1.6)}),12);
const kidG=(()=>{const pts=[];for(let i=0;i<=16;i++){const v=i/16;pts.push(new T.Vector2(1.05*prof(FORM[0],v),-v*8))}const b=new T.LatheGeometry(pts,14);b.rotateX(PI/2);const f=new T.Shape();f.moveTo(0,0);f.lineTo(2,1.9);f.lineTo(1.4,0);f.lineTo(2,-1.9);const tl=new T.ShapeGeometry(f);tl.rotateY(PI/2);
  return c=>merge([{g:b.clone(),c},{g:tl.clone(),m:M4(0,0,-7.4),c},{g:new T.TorusGeometry(.88,.16,6,18),c:0xfff6e2},...[-1,1].flatMap(s=>[{g:new T.SphereGeometry(.42,10,8),m:M4(s*.9,.35,-1.2),c:0xfff6e2},{g:new T.SphereGeometry(.25,8,6),m:M4(s*1.2,.38,-1.1),c:0x15101c}])])})();
const kids=[0xff6a9a,0x46c06a,0x9a6ae0,0xffa02e,0x3ab8e8,0xe8d23e,0xf0f0f0,0xe0402c].map(c=>{const m=new T.Mesh(kidG(c),flap2(new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide})));m.visible=false;m.userData.p=V();scene.add(m);return m});
function flap2(m){m.onBeforeCompile=s=>{s.uniforms.tm=U.time;s.vertexShader='uniform float tm;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(tm*13.+position.z*.8)*position.z*-.07;')};return m}
function spawn(k,p,x={}){const t=TY[k];if(sw.length>=340||sw.reduce((n,e)=>n+(e.k===k),0)>=t.n)return;const h=t.hp*(1+st.ch*1.9+st.lv*.12);sw.push({k,t,p,v:me.vel.clone().multiplyScalar(t.a),hp:h,mx:h,ph:rnd(9),fl:0,off:rv(1),cd:rnd(1,3),life:0,bh:0,...x})}
const cap0=()=>30+stage(me.f)*24;
let schools=[];
function group(){const c=CH[st.ch],ks=Object.keys(c.mix);let r=rnd(ks.reduce((a,k)=>a+c.mix[k],0)),k=ks[0];for(const q of ks){r-=c.mix[q];if(r<=0){k=q;break}}
  let n1=0;const n=k==='fugu'?floor(rnd(1,4)):k==='kite'?floor(rnd(4,8)+st.ch):floor(rnd(14,24)+st.ch*7),a=me.h+(random()<.6?rnd(-.8,.8):rnd(-PI,PI)),d=rnd(170,300),o=me.p.clone().add(V(sin(a)*d,0,cos(a)*d));o.y=clamp(me.p.y+rnd(-26,40),30,160);
  const g={c:o,v:V(),r:k==='bird'?9+n*.42:k==='kite'?26:22,t:rnd(4),ty:floor(rnd(3)),sp:rnd(.8,1.5)*(random()<.5?-1:1),ax:rnd(PI),n,off:rv(1),go:rnd(3,7),bad:k==='bird'&&schools.filter(q=>q.bad).length<[1,1,2,2,2][st.ch]&&(st.ch===0?st.ct>30:random()<.3)};if(g.bad){g.n=n1=min(n,10+st.ch*2);g.r=9+n1*.3}schools.push(g);
  for(let i=0;i<(n1||n);i++)spawn(k,o.clone().add(rv(g.r)),{g,u:i/(n1||n),lat:rnd(-1,1),bad:g.bad})}
function badStep(g,dt,l){g.bt=(g.bt??rnd(1.5,2.5))-dt;g.st??=0;g.sd??=random()<.5?-1:1;
  if(g.st===0){if(g.bt<=0&&l<210&&!schools.some(q=>q.st===1||q.st===2)){g.st=1;g.bt=1.15;snd.warn();return me.vel.clone()}const w=me.p.clone().addScaledVector(fwd(),130).addScaledVector(side(),g.sd*48).add(V(0,14,0)).sub(g.c),m=w.length()||1;return w.divideScalar(m).multiplyScalar(min(120,m*1.6)).add(me.vel)}
  if(g.st===1){if(g.bt<=0){g.st=2;g.bt=1.5;g.dir=lead(me.p,me.vel,g.c,185).sub(g.c).normalize();snd.whip()}return me.vel.clone()}
  if(g.bt<=0){g.st=0;g.bt=rnd(3.5,5.5);g.sd*=-1}return g.dir.clone().multiplyScalar(185)}
function schoolStep(dt){for(const g of schools){g.t+=dt;const d=me.p.clone().sub(g.c),l=d.length()||1;g.go-=dt;let v;
    if(g.bad)v=badStep(g,dt,l);else if(g.go<0){v=d.divideScalar(l).multiplyScalar(g.bad?74+st.ch*7:62+st.ch*5).addScaledVector(me.vel,g.bad?.5:.35);if(g.go<-2.6-(g.bad?1.2:0)){g.go=g.bad?rnd(1.5,3.5):rnd(4,8);g.off=rv(1)}}
    else{const w=me.p.clone().addScaledVector(fwd(),70).add(g.off.clone().multiplyScalar(105));w.y=me.p.y+g.off.y*42;const q=w.sub(g.c),m=q.length()||1;v=q.divideScalar(m).multiplyScalar(min(m,85)).addScaledVector(me.vel,.3)}
    g.v.lerp(v,1-exp(-dt*(g.bad?6:1.3)));g.c.addScaledVector(g.v,dt);g.c.y=clamp(g.c.y,26+(g.hh=random()<.1||!g.hh?hgt(g.c.x,g.c.z):g.hh),215)}schools=schools.filter(g=>g.n>0&&g.c.distanceTo(me.p)<560)}
function balloons(){const f=fwd(),s=side(),o=me.p.clone().addScaledVector(f,rnd(260,380)).addScaledVector(s,rnd(-70,70));let h=me.h+rnd(-.5,.5);const c=rnd(-.13,.13),dy=rnd(-3,3);for(let i=0;i<8;i++){spawn('bal',o.clone());h+=c;o.x+=sin(h)*24;o.z+=cos(h)*24;o.y=clamp(o.y+dy,50,150)}}

/* 当たりと撃破 */
const xpk=()=>1+.15*lvP('kuchi');
function chunk(p,n,v){for(let i=0;i<n;i++){if(chunks.length>=200)chunks.shift();chunks.push({p:p.clone(),v:rv(v).addScaledVector(me.vel,.4),r:rv(4),w:rv(8),s:V(rnd(.3,1.6),rnd(.12,.4),rnd(.3,2.2)),L:rnd(1,2.2)})}}
function num(p,t,c,s=17){if(nums.length<26||s>19)nums.push({p:p.clone(),t,c,s,a:0,dx:rnd(-14,14)})}
function gem(p,x,m){if(gems.length<400)gems.push({p:p.clone(),v:rv(16).addScaledVector(me.vel,.7),x,m,t:0})}
let SRC='',stamps=[];const TL={},KJ={obire:'波',kami:'雷',yaiba:'扇',hi:'狐',kaza:'車',hana:'花',ge:'噴',rain:'雨',horn:'角',coil:'巻',body:'竜',ito:'縫'};
const by=(k,fn)=>{const o=SRC;SRC=k;try{fn()}finally{SRC=o}};
function mark(e,p,done){if(!SRC)return;const t=TL[SRC]||=(TL[SRC]={n:0,t:-9});if(time-t.t>1.1)t.n=0;t.t=time;if(done)t.n++;
  if(e.lm&&time-e.lm<(done?0:.45))return;e.lm=time;if(stamps.length>=(done?18:11))return;stamps.push({e,p:p.clone(),k:SRC,t:0,done,r:rnd(-.22,.22)})}
function hitE(e,d,p,o={}){if(e.dead||e.ck||e.eat)return;d*=D()*(FORM[me.f].dragon?1.5:1+me.f*.1);e.hp-=d;e.fl=.09;if(o.kb&&e.t)e.v.addScaledVector(o.kb,1);
  if(e.K){e.flash=.07;if(random()<(d>60?.3:.16))num(p||e.p,Math.round(d),o.c||'#fff3e2',d>60?23:15);for(let i=0;i<2;i++)spark(p||e.p,rv(24).addScaledVector(me.vel,.5),.35);mark(e,p||e.p,e.hp<=0);if(e.hp<=0)sink(e);return}
  mark(e,e.p,e.hp<=0);if(e.hp<=0){cook(e);e.pp=time;if(SRC)snd.ki()}else e.pp=time-.05}
function cook(e){e.ck=7;e.fl=.2;e.v.multiplyScalar(.3);st.cooked=(st.cooked||0)+1;fire(e.p,e.v,2.6,.35);smoke(e.p,V(0,4,0),1.6,.8,.5,.35);for(let i=0;i<3;i++)spark(e.p,rv(20),.4);snd.pip()}
const edible=e=>e.ck||(!e.bad&&e.t.ed<=me.f);
function die(e){if(e.dead)return;e.dead=1;if(e.g)e.g.n--;st.kills++;fire(e.p,e.v,3,.3);for(let i=0;i<4;i++)spark(e.p,rv(30),.45)}
function gulp(sz){if(me.gu.length<9)me.gu.push({t:.03,s:sz});me.mo=1}
function eatE(e,by0){if(e.dead)return;e.dead=1;if(e.g)e.g.n--;st.kills++;st.eat++;const v=e.t.xp*(e.ck?3:1);addXp(v);st.score+=v*10*(1+min(4,st.combo/50));
  st.combo++;st.cbt=2.4;st.mc=max(st.mc,st.combo);{const h=min(st.hc??4,e.ck?.6:.25);st.hc=(st.hc??4)-h;st.hp=min(maxHp(),st.hp+h)}if(random()<.004&&st.hp<maxHp()*.7)gem(e.p,0,1);
  if(!by0){st.bl=min(cap0(),st.bl+(e.k==='fugu'?5:e.k==='bird'?1:2));gulp(e.k==='fugu'?1:.55);kick=max(kick,.35);if(st.dash>0){st.dn++;shake=max(shake,.35)}}
  if(e.ck&&random()<.3)num(e.p,'ごちそう ×3','#ffd23e',17);else if(st.combo%8===0||e.k==='fugu')num(e.p,e.ck?pickOne(e.k==='bird'?['焼きもち！','もちもち','しょうゆ味','こうばしい']:e.k==='kite'?['ぱりぱり','焼きいか味','おいしい']:['おにぎり！','具は梅だった','塩がきいてる']):pickOne(['ぱくっ','ごくん','もぐもぐ','綿あめ味','おかわり','ふわふわ']),'#ffd27a',20);for(let i=0;i<5;i++)spark(e.p,rv(26).addScaledVector(me.vel,.7),.35,e.ck?[8,5,1.4]:[3,6,8]);snd.gem();snd.bite();
  if(e.k==='bal'){for(let i=0;i<16;i++)spark(e.p,rv(34).add(me.vel),.6,[1.4,4,7]);puff(e.p,me.vel,{s:4,g:70,L:.3,c:[1,2.4,3.6],a:-.6,ring:1,vip:1});st.rg=min(rNeed(),(st.rg||0)+3);snd.pop(5);st.bl=min(cap0(),st.bl+4);st.fire=max(st.fire,.8);near(e.p,34,q=>q!==e&&hitE(q,60))}
  st.ec++;st.eh++;st.rg=min(rNeed(),(st.rg||0)+1);if(lvW('hi')&&!by0)foxGo();
  const nd=q=>max(2,Math.round(q*.88**lvP('taiko')));if(lvW('kami')&&st.ec>=nd(lvW('kami')>5?4:7)){st.ec=0;FL.kami=time;later.push([.05,kamiGo])}if(lvW('hana')&&st.eh>=nd(lvW('hana')>5?7:9)){st.eh=0;FL.hana=time;hanaGo()}}
function near(p,r,fn){for(const e of sw)if(!e.dead&&e.p.distanceToSquared(p)<(r+e.t.r)**2)fn(e);for(const s of ships)if(!s.die&&s.p.distanceToSquared(p)<(r+s.K.L*.42)**2)fn(s)}
function pickT(cone,range,jit=.3,from=me.p){const f=fwd();let b=null,bs=1e9;const tr=(e,rr)=>{const x=e.p.x-from.x,y=e.p.y-from.y,z=e.p.z-from.z,l=hypot(x,y,z);if(l>range||l<3)return;const c=(x*f.x+y*f.y+z*f.z)/l;const a=Math.acos(clamp(c,-1,1));if(a>cone+rr/l)return;const s=(a+.12)*(l+60)*rnd(1-jit,1+jit)*(e.K?.75:e.ck?9:1);if(s<bs){bs=s;b=e}};for(const e of sw)if(!e.dead)tr(e,e.t.r);for(const s of ships)if(!s.die)tr(s,s.K.R*1.5);return b}
const lead=(p,v,from,sp)=>{let t=p.distanceTo(from)/sp;const q=V();for(let i=0;i<3;i++){q.copy(p).addScaledVector(v,t);t=q.distanceTo(from)/sp}return q};
function addXp(x){st.xp+=x*xpk();while(st.xp>=st.need){st.xp-=st.need;st.lv++;st.need=Math.round(5+st.lv*4+st.lv**2.17);st.queue++;snd.lvup()}}
function hurtMe(d,force){if(mode!=='play'||me.die||st.inv>0||(!force&&(st.dash>0||st.ul>0)))return;d*=.92**lvP('nui')*(me.f>1?.66:1)*[1.15,1.7,2.05,2.4,2.6][st.ch];st.hp-=d;st.dm=(st.dm||0)+d;st.nh=(st.nh||0)+1;st.inv=.4;hurt=min(1,hurt+.55);shake=max(shake,1.2);snd.hit();for(let i=0;i<5;i++)chunk(me.p,1,16);if(st.hp<=0&&st.ch===4&&!st.last){st.last=1;st.hp=maxHp()*.7;st.bl=cap0();st.inv=3;slow=1.6;white=.7;stop=.1;later.push([0,()=>{eb=[]}]);msg('ほどけない','ハルの縫い目が、しっかり留まっている',4.5);snd.chime();snd.evo();talk('ハル','ぼくが縫ったんだ。ほどけるもんか！');for(let i=0;i<2;i++)puff(me.p,me.vel,{s:6,g:260-i*90,L:.8,c:[4,1.2,1],a:-.7,ring:1,vip:1});near(me.p,170,e=>hitE(e,200,e.p));return}
  if(st.hp<=0){st.hp=0;me.die=.001;boom(me.p,1.4);snd.boom(1.5);slow=1.4;later.push([2.1,()=>finish(false)])}}

/* ───────── 攻撃 ───────── */
const mouth=()=>me.p.clone().addScaledVector(fwd(),me.o.R*(me.o.dragon?2.6:.6));
const cdw=(k,dt,t,fn)=>{st.cd[k]=(st.cd[k]||0)-dt;let n=0;while(st.cd[k]<=0&&n++<4){st.cd[k]+=t;fn()}};
// 尾びれ：曲がった外側へ風の波を払う
function tailGo(dirs,front){const l=lvW('obire');if(!l||st.tl>0)return;st.tl=.42;FL.obire=time;const ev=l>5,n=ev?12:l>4?5:l>2?3:1,base=dirs,p=front?me.p.clone().addScaledVector(dirs,me.o.R*2):(me.sp0?me.sp0[floor(SEG*.3)]:me.p).clone(),s=(ev?3.4:l>1?2.5:1.8)*A();
  for(let i=0;i<n;i++){const u=ev?i/n*2*PI:(i-(n-1)/2)*.55;waves.push({p:p.clone(),d:base.clone().applyAxisAngle(UP,u),t:0,s,h:0,dm:(l>3?26:15)*(ev?1.5:1)})}snd.whip();shake=max(shake,.5)}
let drums=[],kf=[];
function kamiGo(){const l=lvW('kami'),ev=l>5,a=A(),n=ev?5:l>3?5:l>1?3:2;for(let i=0;i<n;i++)later.push([i*.09,()=>{const t0=pickT(1.7,210,.9);if(!t0)return;const D0={e:t0,p:t0.p.clone().add(V(0,t0.K?t0.K.R+20:24,0)),t:0};drums.push(D0);later.push([.2,()=>by('kami',()=>{let t=t0,from=D0.p.clone();if(t.dead)return;snd.don();D0.hit=1;puff(from,me.vel,{s:4,g:60,L:.25,c:[4,3,1],a:-.7,ring:1,vip:1});
  for(let j=0;j<(ev?7:1);j++){bolt(from,t.p,ev?1.2:1.7);hitE(t,l>2?70:44,t.p,{c:'#fff27a'});near(t.p,(l>4?20:11)*a,e=>hitE(e,30,e.p,{c:'#fff27a'}));puff(t.p,V(),{s:3,g:26,L:.2,c:[4,3.4,1],a:-.6,flat:1});from=t.p.clone();let b=null,bd=95*95;for(const e of sw)if(!e.dead&&!e.ck&&e!==t){const d=e.p.distanceToSquared(from);if(d<bd&&d>60&&random()<.6){bd=d;b=e}}if(!b)break;t=b}boltL.position.copy(from);boltL.intensity=7000;shake=max(shake,.6)})])}])}
// 狐火：食べるたびに飛び出し、敵を追う
function foxGo(){const l=lvW('hi');if(!l||kf.length>=(l>5?9:7))return;const n=l>3?3:l>1?2:1;FL.hi=time;for(let i=0;i<n&&kf.length<9;i++)kf.push({p:mouth().add(rv(3)),v:me.vel.clone().add(rv(60)).add(V(0,26,0)),t:0,ph:rnd(6),tg:null})}
function foxStep(dt){const l=lvW('hi'),ev=l>5;if(ev&&(st.fx=(st.fx||0)-dt)<=0){st.fx=.16;if(kf.length<9)foxGo()}
  for(const q of kf){q.t+=dt;if(!q.tg||q.tg.dead||q.tg.ck||q.tg.die||q.tg.eat){q.tg=null;let b=null,bd=200*200;for(const e of sw)if(!e.dead&&!e.ck){const d=e.p.distanceToSquared(q.p)*rnd(.5,1.6);if(d<bd){bd=d;b=e}}for(const e of ships)if(!e.die&&!e.ck&&!e.eat){const d=e.p.distanceToSquared(q.p)*.8;if(d<bd){bd=d;b=e}}q.tg=b}
    if(q.tg&&q.t>.18){const d=q.tg.p.clone().sub(q.p),L0=d.length()||1;q.v.lerp(d.divideScalar(L0).multiplyScalar(235).addScaledVector(me.vel,.45),1-exp(-dt*8));if(L0<(q.tg.K?q.tg.K.R:7)){q.x=1;by('hi',()=>{hitE(q.tg,(l>2?36:22)*(ev?1.4:1),q.p,{c:'#a8e4ff'});if(l>4)near(q.p,13*A(),e=>hitE(e,20,e.p,{c:'#a8e4ff'}))});for(let i=0;i<7;i++)puff(q.p,rv(16).add(V(0,14,0)),{s:rnd(1.4,2.6),g:2,L:.45,c:[.7,2.6,6],a:-.9,hot:1});snd.fl()}}
    q.p.addScaledVector(q.v,dt).add(V(0,sin(time*9+q.ph)*dt*9,0));puff(q.p,q.v.clone().multiplyScalar(.25).add(V(0,9,0)),{s:1.7,g:-1.4,L:.32,c:[.6,2.3,6],a:-.95,hot:1});puff(q.p,q.v,{s:1,L:.05,c:[4,6,8],a:-1,flat:1})}kf=kf.filter(q=>!q.x&&q.t<3.2)}
function hanaGo(){const l=lvW('hana'),ev=l>5,n=ev?3:l>3?3:l>1?2:1;for(let i=0;i<n;i++)later.push([i*.1,()=>{rock.push({p:me.p.clone().add(V(0,me.o.R,0)),v:me.vel.clone().add(V(0,60,0)).addScaledVector(side(),rnd(-70,70)),t:0,tg:pickT(1.1,240,.95),big:ev,hue:pickOne([[8,2,1.2],[1.5,6,3],[1.6,3.4,9],[8,5.4,1.4],[7,2,6]])});snd.whis()}])}
function kazaGo(){const l=lvW('kaza'),ev=l>5,n=ev?2:l>3?3:l>1?2:1;if(pins.length>8)return;FL.kaza=time;for(let i=0;i<n;i++)pins.push({p:mouth(),d:fwd().applyAxisAngle(UP,(i-(n-1)/2)*.5+(n===1?rnd(-.3,.3):0)),t:0,s:(ev?5.2:l>2?2.9:2.1)*A(),dm:(l>4?34:22)*(ev?1.7:1),h:0});snd.whip()}
let spin=0;
function weapons(dt){const a=A(),c=C();let l;
  st.tl-=dt;if(abs(me.vh)>2.1&&st.tl<=0&&st.sw>.16){st.sw=0;tailGo(side().multiplyScalar(sign(me.vh)).multiplyScalar(-1).addScaledVector(fwd(),-.25).normalize())}st.sw=abs(me.vh)>2.1?st.sw+dt:0;
  for(const q of waves){q.t+=dt;q.p.addScaledVector(q.d,dt*(250-q.t*150)).addScaledVector(me.vel,dt*.4);q.h-=dt;if(q.h<=0){q.h=.07;by('obire',()=>near(q.p,4.6*q.s,e=>hitE(e,q.dm,e.p,{c:'#bfe8ff',kb:e.t?q.d.clone().multiplyScalar(30):0})))}if(random()<dt*60)puff(q.p.clone().add(rv(3.4*q.s)),q.d.clone().multiplyScalar(70).add(V(0,18,0)),{s:rnd(.5,1.1),L:.5,c:[1,1,1],a:.9,fix:1})}waves=waves.filter(q=>q.t<.8);
  if(l=lvW('yaiba')){const ev=l>5;spin+=dt*(ev?5.2:4.2);const n=(ev?7:l>3?5:l>1?4:2),R0=(l>2?19:14)*a+me.o.R*1.5;me.bl=[];for(let ring=0;ring<(ev?2:1);ring++)for(let i=0;i<n;i++){const an=spin*(ring?-1.2:1)+i/n*2*PI,r=R0*(ring?1.75:1),s=side();me.bl.push({p:me.p.clone().addScaledVector(s,cos(an)*r).add(V(0,sin(an)*r*.62,0)).addScaledVector(fwd(),4),an,s:(ev?1.7:1.15)*a})}
    cdw('yaiba',dt,.13,()=>by('yaiba',()=>{for(const b of me.bl)near(b.p,5.8*b.s,e=>hitE(e,(l>4?20:13)*(ev?1.3:1),b.p,{c:'#ffd9a0',kb:e.t?e.p.clone().sub(me.p).normalize().multiplyScalar(12):0}))}));if(ev)for(const e of sw)if(e.p.distanceToSquared(me.p)<110*110)e.v.addScaledVector(me.p.clone().sub(e.p).normalize(),dt*70)}else me.bl=[];
  foxStep(dt);for(const q of drums)q.t+=dt;drums=drums.filter(q=>q.t<.62);
    for(const q of pins){q.t+=dt;const rel=mix(210,-260,clamp(q.t/1.25));if(q.t<.62)q.p.addScaledVector(q.d,rel*dt).addScaledVector(me.vel,dt);else{const b=me.p.clone().sub(q.p);const L0=b.length();q.p.addScaledVector(b.normalize(),min(L0,(-rel+90)*dt)).addScaledVector(me.vel,dt);if(L0<9)q.t=9}q.h-=dt;if(q.h<=0){q.h=.09;by('kaza',()=>near(q.p,2.7*q.s,e=>hitE(e,q.dm,q.p,{c:'#ffe27a'})))}}pins=pins.filter(q=>q.t<3);
  for(const q of rock){q.t+=dt;if(!q.tg||q.tg.dead||q.tg.die)q.tg=pickT(.9,320,.9);const g=q.tg?q.tg.p.clone():q.p.clone().addScaledVector(fwd(),200),d=g.sub(q.p),L0=d.length();if(q.t>.22)q.v.lerp(d.normalize().multiplyScalar(270).addScaledVector(me.vel,.5),1-exp(-dt*7));q.p.addScaledVector(q.v,dt);fire(q.p,q.v.clone().multiplyScalar(.2),1.1,.22);
    if((L0<12&&q.t>.2)||q.t>1.9){q.x=1;const R0=(q.big?46:lvW('hana')>2?26:18)*a,n=q.big?90:42;for(let i=0;i<n;i++){const u=rv(1).normalize().multiplyScalar(R0*rnd(2.2,2.7));puff(q.p,u.addScaledVector(me.vel,.35),{s:q.big?.5:.34,g:-.2,L:rnd(.7,1.15),c:i%4?q.hue:[8,7,5],a:-1,st:.035,gr:10,dr:.94})}puff(q.p,me.vel.clone().multiplyScalar(.3),{s:R0*.5,g:R0,L:.2,c:q.hue.map(z=>z*.4),a:-1,flat:1,vip:1});by('hana',()=>near(q.p,R0,e=>hitE(e,(lvW('hana')>4?52:34)*(q.big?1.7:1),e.p,{c:'#ffb0e0'})));snd.hanabi(q.big);shake=max(shake,q.big?.9:.3)}}rock=rock.filter(q=>!q.x);
  l=lvW('ko');const nk=l>5?8:l>4?4:l>3?3:l>1?2:l?1:0;kids.forEach((m,i)=>{m.visible=i<nk;if(i>=nk)return;const w=i%2?-1:1,row=floor(i/2),q=me.p.clone().addScaledVector(side(),w*(me.o.R*2.4+7+row*6)).addScaledVector(fwd(),-3-row*7);const u=m.userData;u.v||=V();if(u.p.distanceTo(q)>220)u.p.copy(q);
    if(!u.t||u.t.dead||!edible(u.t)||u.t.p.distanceTo(me.p)>150){u.w=(u.w||0)-dt;u.t=null;if(u.w<=0){u.w=.12;let b=null,bd=130*130;for(const e of sw)if(!e.dead&&edible(e)&&e.k!=='bal'){const d=e.p.distanceToSquared(u.p)*rnd(.6,1.4);if(d<bd){bd=d;b=e}}u.t=b}}
    const g0=u.t?u.t.p:q,d=g0.clone().sub(u.p),L0=d.length()||1,sp=u.t?(l>2?215:165):min(230,L0*5);u.v.lerp(d.divideScalar(L0).multiplyScalar(sp).addScaledVector(me.vel,u.t?.2:.95),1-exp(-dt*8));u.p.addScaledVector(u.v,dt);if(u.t&&L0<7){eatE(u.t,1);u.t=null}
    m.position.copy(u.p);m.rotation.set(-Math.asin(clamp(u.v.y/(u.v.length()||1),-1,1)),atan2(u.v.x,u.v.z),0,'YXZ')})}
function bolt(a,b,w){for(let k=0;k<2;k++){const n=9,pts=[],l=a.distanceTo(b);for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);if(i&&i<n)p.add(rv(l*.05*(k?1.6:1)));pts.push(p)}if(bolts.length<26)bolts.push({pts,t:0,L:rnd(.16,.3),w:w*(k?.35:1)})}}
function dash(fx0,fy0){if(mode!=='play'||me.die||st.dcd>0)return;
  // 向き：はじいた方向。トンなら一番近い獲物
  const free=fx0===undefined;let yaw=me.h;if(!free)yaw=me.h-atan2(fx0,-fy0);const rg=(105+me.f*16)*(1+.09*lvP('hire'))*(light0()?1.5:1);let b=null,bs=1e9;const cone=free?PI*.8:.75;
  const tr=(e,w)=>{const d=e.p.clone().sub(me.p),l=d.length();if(l>rg+(e.K?40:0)||l<4)return;const a=abs(wrap(atan2(d.x,d.z)-yaw));if(a>cone)return;const s0=l*(1+a*.7)*w;if(s0<bs){bs=s0;b=e}};
  for(const e of sw)if(!e.dead&&edible(e))tr(e,e.ck?.75:1);for(const s of ships)if(!s.die&&!s.eat)tr(s,s.ck?.3:1.5);
  me.dt=b;if(b){const d=b.p.clone().addScaledVector(b.K?b.vel:b.v,.2).sub(me.p),l=d.length();me.dy=atan2(d.x,d.z);me.dp=Math.asin(clamp(d.y/l,-.95,.95));st.dash=clamp(l/(light0()?350:270)+.1,.2,.55)}else{me.dy=yaw;me.dp=me.pa*.5;st.dash=.3}
  me.chain=0;if(!free&&me.f>3&&abs(wrap(yaw-me.h))>2.2){coilGo();return}if(me.f>=3)hornGo();
  st.dash0=st.dash;st.dn=0;st.ch0++;kick=-1;shake=max(shake,.5);snd.dash();const back=side().multiplyScalar(-sign(wrap(me.dy-me.h)||1));tailGo(V(sin(me.dy)*cos(me.dp),sin(me.dp),cos(me.dy)*cos(me.dp)),1);if(lvW('kaza'))kazaGo();
  puff(me.p,V(),{s:3,g:70,L:.28,c:[1.4,2.8,3.4],a:-.45,ring:1})}
const FL={},rNeed=()=>me.f===6?30:45;
function hornGo(){for(let i=0;i<2;i++)later.push([.05+i*.08,()=>{const t=pickT(1.9,150,.7);if(!t)return;bolt(me.p.clone().add(V(0,me.o.R*2,0)),t.p,1.1);by('horn',()=>{hitE(t,60,t.p,{c:'#fff0a0'});near(t.p,10,e=>hitE(e,30,e.p))});snd.zap()}])}
// とぐろ：手前にはじくと、体を巻いて吸い寄せ、まとめて焼く
function coilGo(){me.coil=.95;me.ch=wrap(me.h+PI);me.cc=me.p.clone();st.dash=.95;st.dn=0;me.dt=null;num(me.p,'とぐろ！','#8ff5d2',32);snd.suck();snd.whip()}
function coilStep(dt){me.coil-=dt;const c=me.p.clone();for(const e of sw){if(e.dead)continue;const d=c.clone().sub(e.p),l=d.length();if(l<170&&l>10){e.v.lerp(d.multiplyScalar(170/l).add(V(-(e.p.z-c.z),0,e.p.x-c.x).multiplyScalar(1.6)),1-exp(-dt*8));e.sk=.12}}
  for(let i=0;i<4;i++){const a=rnd(2*PI),q=rnd(24,80);puff(c.clone().add(V(cos(a)*q,rnd(-14,14),sin(a)*q)),V(sin(a)*110-cos(a)*60,10,-cos(a)*110-sin(a)*60),{s:rnd(.2,.5),L:.5,c:me.f===6?[6,4,1.4]:[1.2,4,3.4],a:-1,st:.06,dr:1})}
  if(me.coil<=0){me.coil=0;me.h=me.ch;me.vh=0;me.pa=0;st.dash=0;st.dcd=.6;st.inv=.5;by('coil',()=>near(me.p,105,e=>hitE(e,170+st.lv*5,e.p,{c:'#8ff5d2'})));for(let i=0;i<2;i++)puff(me.p,V(),{s:8,g:260-i*90,L:.45,c:me.f===6?[5,3.4,1.2]:[1.4,4,3.4],a:-.6,ring:1,vip:1});shake=2;stop=.06;snd.boom(1);snd.evo()}}
// 雨ごい：雷雨を呼ぶ。村に少しずつ緑が戻る
function rainGo(){if(mode!=='play'||me.die||me.f<4)return;if((st.rg||0)<rNeed()){hint('敵を食べると、雨ごいがたまる',1.4);snd.click(0);return}st.rg=0;st.rain=4.6;st.green=min(.75,(st.green||0)+.17);white=.2;msg('雨ごい','村に、雨が戻っていく',2);snd.thunder();snd.rain();shake=1.6}
function rainStep(dt){st.rain-=dt;rainFx();st.hp=min(maxHp(),st.hp+dt*2);cdw('rn',dt,.075,()=>{const a=sw.filter(e=>!e.dead&&!e.ck&&e.p.distanceToSquared(me.p)<320*320),b=ships.filter(q=>!q.die&&!q.ck&&!q.eat);const t=b.length&&random()<.3?pickOne(b):a.length?pickOne(a):null;if(!t)return;bolt(t.p.clone().add(V(rnd(-14,14),130,rnd(-14,14))),t.p,1.3);by('rain',()=>{hitE(t,95+st.lv*3,t.p,{c:'#8ff0ff'});near(t.p,15,e=>hitE(e,45,e.p))});if(random()<.4)snd.zap();U.flash.value=max(U.flash.value,.5)})}
const light0=()=>(st.lt0||0)>0;
function ult(){if(mode!=='play'||me.die||st.ul>0)return;if(st.bl<cap0()*.25){hint('まだ出ない。もっと食べよう',1.2);snd.click(0);return}st.pw=st.bl/cap0();const full=st.pw>.98;st.ul=.5+st.pw*.7;st.ul0=st.ul;st.b0=st.bl;st.lt0=full?7:2.5*st.pw;st.dcd=0;num(me.p,full?(me.f>3?'竜の大げっぷ！！':'大げっぷ！！'):'げっぷ','#e8ffb0',me.f>3?27:34);snd.burp(st.pw);shake=1;kick=.7;
  if(full){const R0=(165+stage(me.f)*14)*A();eb=[];marks=[];stop=.07;shake=2.4;white=.18;snd.don();for(let k=0;k<3;k++)puff(me.p,me.vel,{s:8+k*5,g:R0*2.6-k*80,L:.5,c:[2.6,3,1.2],a:-.6,ring:1,vip:1});
    for(let i=0;i<70;i++){const a=rnd(2*PI),u=rnd(-.6,.6),d=V(cos(a)*cos(u),sin(u),sin(a)*cos(u));smoke(me.p.clone().addScaledVector(d,8),d.multiplyScalar(R0*rnd(1,2.2)).add(me.vel),rnd(3,6),.75,.95,.55)}
    by('ge',()=>near(me.p,R0,e=>{const d=e.p.distanceTo(me.p),o={c:'#e8ffb0'};later.push([d/900,()=>by('ge',()=>hitE(e,e.K?150+st.lv*26:120+st.lv*14,e.p,o))])}))}}

/* 艦（中ボス・ボス） */
const nul={dispose(){}};
function modelE(K){K.g0||=blend(K.m,K.pal,K.q);const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.08,side:T.DoubleSide}),m=new T.Mesh(K.g0,cloth),grp=new T.Group();m.castShadow=true;grp.add(m);return{grp,props:[],cloth,wood:nul,glow:nul,hy:0,hw:K.R*.5,hh:K.R*.4,hl:K.L*.5}}
function ship(k){const K=KIND[k],m=modelE(K),sd=random()<.5?-1:1,p=me.p.clone().addScaledVector(fwd(),k==='boss'?700:560).addScaledVector(side(),sd*160);p.y=clamp(me.p.y+30,70,150);const hp=K.hp*(k==='boss'?1:1+st.ch*1.5);
  ships.push({k,K,...m,p,h:me.h+PI,vel:me.vel.clone(),roll:0,pit:0,hp,mx:hp,cd:rnd(2,3),warn:0,ph:rnd(9),die:0,vy:0,sd,fires:[],flash:0,strip:0,slot:V(sd*rnd(40,95),rnd(-6,26),k==="boss"?rnd(150,190):rnd(90,140))});scene.add(m.grp);if(k==='boss'){msg('雷さま','村の雨を盗んだ張本人',2.4);snd.horn()}}
function sink(s){if(s.die||s.ck)return;s.ck=s.k==='boss'?1e9:11;s.hp=0;num(s.p,'こんがり！','#ffd23e',30);boom(s.p,s.K.R/5);chunk(s.p,20,36);shake=2.4;stop=.08;slow=.4;snd.boom(1.2);snd.lvup();num(s.p.clone().add(V(0,-9,0)),s.K.done,'#fff3e2',20);if(s.k==='boss'){msg('いただきます','雷さまが、こんがり焼けた',3);eb=[]}}
function eatShip(s){s.eat=.001;s.es=s.p.clone();snd.suck();slow=s.k==='boss'?1.2:.3;shake=2}
function shipGone(s){s.gone=1;const n=s.k==='boss'?6:3;for(let i=0;i<n;i++)later.push([i*.1,()=>gulp(1.7)]);st.kills++;st.eat++;st.score+=s.K.pt*4;st.bl=cap0();st.hp=min(maxHp(),st.hp+(s.k==='heavy'?24:12));addXp(s.K.xp*1.6);num(me.p,s.k==='boss'?'ごちそうさま':'丸のみ！','#ffd23e',36);white=.25;shake=3;stop=.1;snd.boom(1.4);snd.bite();puff(me.p,me.vel,{s:8,g:240,L:.5,c:[5,3.2,1.2],a:-.5,ring:1,vip:1});
  if(s.k==='boss'){for(const e of sw)later.push([rnd(.2,2),()=>die(e)]);eb=[];later.push([3,ending])}}
const local=(s,x,y,z)=>V(x,y,z).applyMatrix4(s.grp.matrixWorld);
function pose(s){s.grp.position.copy(s.p);s.grp.position.y+=sin(time*.9+s.ph)*1.2;s.grp.rotation.set(s.pit,s.h,s.roll+sin(time*.7+s.ph)*.03,'YXZ');s.grp.updateMatrixWorld();const f=s.flash>0?1:0;s.flash-=.016;const k=mix(.45,1,clamp(s.hp/s.mx+.2));if(s.ck){const q=.45+.25*sin(time*9);s.cloth.color.setRGB(1,.72,.3);s.cloth.emissive.setRGB(q,q*.55,q*.1)}else{s.cloth.color.setRGB(k,k*.95,k*.92);s.cloth.emissive.setRGB(f*.4,f*.18,f*.07)}}
function shipStep(s,dt){const K=s.K;if(s.eat){s.eat+=dt*(s.k==='boss'?.75:1.7);const u=min(1,s.eat),m=mouth();s.p.lerpVectors(s.es.addScaledVector(me.vel,dt),m,u*u);s.roll+=dt*9;s.h+=dt*4;pose(s);s.grp.scale.setScalar(max(.02,1-u**1.5));me.mo=1;for(let i=0;i<3;i++)puff(s.p.clone().add(rv(K.R)),m.clone().sub(s.p).multiplyScalar(2),{s:.4,L:.3,c:[6,4,1.4],a:-1,st:.05});if(u>=1&&!s.gone)shipGone(s);return}
  if(s.ck){s.ck-=dt;if(s.ck<=0){s.ck=0;s.die=.001;s.vy=0;return}const m=mouth(),d=s.p.distanceTo(m);const q=me.p.clone().addScaledVector(fwd(),120).addScaledVector(side(),s.slot.x*.5);q.y=clamp(me.p.y+6,max(58,hgt(s.p.x,s.p.z)+K.R*2.6+8),230);if(d<170)s.vel.lerp(me.vel.clone().multiplyScalar(.5),1-exp(-dt*1.5));else s.vel.lerp(q.sub(s.p).normalize().multiplyScalar(min(320,60+d*.6)).addScaledVector(me.vel,.8),1-exp(-dt*3));s.p.addScaledVector(s.vel,dt);s.p.y=max(s.p.y,hgt(s.p.x,s.p.z)+K.R*.7+6);s.roll=sin(time*1.3+s.ph)*.25;s.pit=.12;pose(s);if(random()<dt*14)smoke(s.p.clone().add(rv(K.R)),V(0,10,0),2.4,1.6,.6,.3);if(d<K.R*1.4+me.o.R*2+(st.dash>0?22:9)&&!me.die&&mode==='play')eatShip(s);return}
  if(s.die){s.die+=dt;s.vy=max(s.vy-dt*(s.die>.8?11:3),-50);s.p.addScaledVector(me.vel,dt*max(0,.7-s.die*.12));s.p.y+=s.vy*dt;s.pit+=dt*.16;s.roll+=dt*.15;s.hp=0;pose(s);if(random()<dt*40)fire(local(s,rnd(-.6,.6)*K.R,rnd(-1.2,.8)*K.R,rnd(-.45,.45)*K.L),V(0,10,0),K.R*.42,.8);if(random()<dt*22)smoke(local(s,0,0,rnd(-.45,.45)*K.L),V(0,8,0),K.R*.45,3,.07,.7);return}
  const f=fwd(),q=me.p.clone().addScaledVector(side(),s.slot.x*sin(time*.23+s.ph)*(s.k==='boss'?1.1:1)).addScaledVector(f,s.slot.z*(s.k==='boss'?1.15:1)+sin(time*.4+s.ph)*24);q.y=clamp(me.p.y+s.slot.y+sin(time*.5+s.ph)*14,max(58,hgt(s.p.x,s.p.z)+K.R*2.6+8),230);
  const d=q.sub(s.p),l=d.length()||1,v=me.vel.clone().addScaledVector(d.divideScalar(l),min(120,l*1.1));s.vel.lerp(v,1-exp(-dt*1.8));s.p.addScaledVector(s.vel,dt);const wh=atan2(me.p.x-s.p.x,me.p.z-s.p.z)+sin(time*.8+s.ph)*.25;const dh=clamp(wrap(wh-s.h),-1,1)*dt*1.2;s.h=wrap(s.h+dh);s.roll+=(-dh/dt*.2-s.roll)*dt*2;pose(s);for(const p of s.props)p.rotation.z+=dt*30;
  if(s.hp<s.mx*.6&&random()<dt*14){const p=local(s,rnd(-.5,.5)*K.R,rnd(-1,.6)*K.R,rnd(-.4,.4)*K.L);fire(p,s.vel.clone().multiplyScalar(.6),2.4,.5);smoke(p,s.vel.clone().multiplyScalar(.4),3,1.8,.08,.5)}
  s.cd-=dt;const dist=s.p.distanceTo(me.p);if(s.warn>0){s.warn-=dt;if(s.warn<=0){s.cd=K.rl*rnd(.85,1.2)*(s.k==='boss'&&s.hp<s.mx*.5?.7:1);for(let i=0;i<K.guns;i++)later.push([i*.07,()=>{if(s.die||me.die)return;const p=local(s,(i/(K.guns-1)-.5)*K.R*1.2,K.R*.3,K.L*.52),q=lead(me.p,me.vel,p,215).add(rv(6)).addScaledVector(side(),(i/(K.guns-1)-.5)*46);foeShot(p,q,215,K.dmg,2);fire(p,s.vel,2.4,.15);snd.gun(i)}])}}else if(s.k==='boss'&&(s.fan=(s.fan??4)-dt)<=0){s.fan=s.hp<s.mx*.5?2.1:3;const p=s.p.clone();p.y-=K.R;const n=s.hp<s.mx*.5?22:15;s.gap=rnd(-.5,.5);for(let j=0;j<2;j++)for(let i=0;i<n;i++){const u=(i/(n-1)-.5)*1.9;if(abs(u-s.gap)<.13)continue;const q=lead(me.p,me.vel,p,150).sub(p).normalize().applyAxisAngle(UP,u*.62);q.y+=(j-.5)*.16;later.push([j*.35,()=>foeShot(s.p,s.p.clone().add(q),150,K.dmg,2.2)])}snd.horn()}
  else if(s.cd<=0&&dist<330){s.warn=.7;snd.warn()}
  if(s.k==='boss'&&!s.rage&&s.hp<s.mx*.5){s.rage=1;msg('雷さま、激怒','太鼓が鳴りやまない',2.4);white=.4;shake=3;snd.thunder();snd.horn();eb=eb.slice(0,0);for(let i=0;i<10;i++){const a=i/10*2*PI;marks.push({p:me.p.clone().addScaledVector(me.vel,1.3).add(V(cos(a)*52,0,sin(a)*52)),t:0,L:1.3+i*.06,d:44})}}
  if(s.k==='boss'&&s.rage&&(s.sp3=(s.sp3??3)-dt)<=0){s.sp3=4.2;const o0=rnd(6);for(let j=0;j<26;j++)later.push([j*.055,()=>{if(s.die||s.ck||s.eat)return;const d=lead(me.p,me.vel,s.p,130).sub(s.p).normalize().applyAxisAngle(UP,sin(o0+j*.5)*.75);foeShot(s.p,s.p.clone().add(d),130,K.dmg,2)}])}
  if(s.k==='boss'&&(s.mk=(s.mk??6)-dt)<=0){s.mk=s.hp<s.mx*.5?1.5:2.4;const n=s.hp<s.mx*.5?3:2;for(let i=0;i<n;i++){const p=me.p.clone().addScaledVector(me.vel,.95+i*.22).addScaledVector(side(),i?rnd(-38,38):0);marks.push({p,t:0,L:.95+i*.22})}snd.warn()}
  if(dist<K.R*1.5+me.o.R+4){if(st.dash<=0)hurtMe(14);if(st.dash>0&&!(s.bit>time)){s.bit=time+.35;st.dn++;st.bl=min(cap0(),st.bl+4);gulp(1);if(s.k!=='boss'&&s.hp<s.mx*.5&&me.f>=(s.k==='light'?3:4)){sink(s);eatShip(s);return}hitE(s,(26+st.lv*3)*(me.f>1?2:1),me.p,{c:'#ffc27a'});snd.boom(.9);stop=.05;shake=2;num(me.p,s.hp>s.mx*.5?'かたい！':'がぶっ','#ffc27a',22);if(!st.kt){st.kt=1;hint('大きい敵は硬い。げっぷで焼こう',3)}}}}
let marks=[];
function markStep(dt){for(const m of marks){m.t+=dt;if(random()<dt*40)puff(m.p.clone().add(V(rnd(-3,3),rnd(-40,60),rnd(-3,3))),V(0,-60,0),{s:.35,L:.3,c:[8,6,1],a:-1,st:.08});if(m.t>=m.L){bolt(m.p.clone().add(V(0,150,0)),m.p.clone().add(V(0,-40,0)),2.6);boom(m.p,.8);snd.zap();U.flash.value=1;shake=max(shake,1);if(hypot(me.p.x-m.p.x,me.p.z-m.p.z)<17&&abs(me.p.y-m.p.y)<70)hurtMe(m.d||24,1)}}marks=marks.filter(m=>m.t<m.L)}
function foeShot(p,q,sp,d,r){if(eb.length<170)eb.push({p:p.clone(),v:q.sub(p).normalize().multiplyScalar(sp),L:3.2,d,r})}

/* ───────── 1コマ ───────── */
function step(dt){time+=dt;U.time.value=time;const play=mode==='play';
  if(me.clear)storm.x+=(4e4-storm.x)*dt*.02;else if(mode!=='climb'){const q=me.p.clone().addScaledVector(fwd(),500).addScaledVector(side(),-230),d=hypot(storm.x-me.p.x,storm.z-me.p.z);if(d>620||d<270){storm.x+=(q.x-storm.x)*dt*.5;storm.z+=(q.z-storm.z)*dt*.5}}
  {const due=[];for(let i=later.length;i--;){later[i][0]-=dt;if(later[i][0]<=0)due.push(later.splice(i,1)[0][1])}const m0=mode;for(const f of due)if(mode===m0)f()}
  U.flash.value*=exp(-dt*6);if(!me.clear&&random()<dt*.28){U.flash.value=rnd(.5,1.1);if(play&&random()<.5)snd.rumble()}
  U.meP.value.copy(me.p);skyTo(me.home||me.clear?5:st.ch,dt);village();if(me.home)homeStep();if(me.rain)rainFx();if(mode==='climb')climb(dt);else if(me.home)moor(dt);else fly(dt,play);
  if(play&&!me.die){st.t+=dt;chapter(dt);weapons(dt);if(!st.tip&&st.dash<=0&&st.ul<=0&&slow<=0&&schools.some(g=>{if(!g.bad||g.c.distanceTo(me.p)>175)return false;const p=proj(g.c);return!p.off}))tip()}
  swarm(dt,play);for(const s of ships)shipStep(s,dt);ships=ships.filter(s=>{if((s.die&&s.p.y<-20)||s.gone){kill(s);return false}return true});
  bullets(dt);markStep(dt);
  // かけら
  for(const q of gems){q.t+=dt;const d=me.p.clone().sub(q.p),l=d.length();if(q.t>.32){const k=min(420,120+q.t*260);q.v.lerp(d.normalize().multiplyScalar(k).add(me.vel),1-exp(-dt*9))}q.p.addScaledVector(q.v,dt);if(l<me.o.R+7&&q.t>.2){q.x0=1;if(q.m){st.hp=min(maxHp(),st.hp+18);num(me.p,'柏餅 +18','#9ae07a',20);snd.click(1)}else{addXp(q.x);snd.gem()}}}gems=gems.filter(q=>!q.x0&&!me.die);
  for(const q of threads)q.t+=dt;threads=threads.filter(q=>q.t<1.1);for(const b of bolts)b.t+=dt;bolts=bolts.filter(b=>b.t<b.L);stepP(dt);for(const q of stamps){q.t+=dt;if(!q.e.dead)q.p.copy(q.e.p)}stamps=stamps.filter(q=>q.t<.62);for(const q of nums)q.a+=dt;nums=nums.filter(q=>q.a<.9);
  boltL.intensity*=exp(-dt*9);gunL.intensity*=exp(-dt*16);shake*=exp(-dt*5);hurt*=exp(-dt*1.8);kick*=exp(-dt*9);white*=exp(-dt*5);
  if(hintT>0&&(hintT-=dt)<=0)$('hint').style.opacity=0;talkStep(dt);
  if(mode==='play'&&!me.die&&st.queue>0&&st.ul<=0&&slow<=0&&st.dash<=0){evolveForm()||offer()}}
function fly(dt,play){if(me.die){me.die+=dt;me.vel.y-=dt*20;me.vel.multiplyScalar(1-dt*.6);me.p.addScaledVector(me.vel,dt);me.roll+=dt*3;trail();return}
  let ix=0,iy=0;if(play){ix=clamp(inp.x+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),-1,1);iy=clamp(inp.y+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),-1,1)}
  const hf=1+.09*lvP('hire');let wh=-ix*abs(ix)**.35*3.3*hf,wp=iy*1.12;if(mode==='title'||mode==='story'||mode==='end'){wh=sin(time*.3)*.12;wp=(70-me.p.y)*.01;}
  const gy=max(hgt(me.p.x,me.p.z),hgt(me.p.x+sin(me.h)*70,me.p.z+cos(me.h)*70),hgt(me.p.x+sin(me.h)*140,me.p.z+cos(me.h)*140)-14)+20;me.gy=gy;if(me.p.y<gy)wp=max(wp,min(1.15,(gy-me.p.y)*.07));if(me.p.y>185)wp=min(wp,(185-me.p.y)*.05);
  // 獲物が正面近くにいれば、口が自然に寄る
  if(play&&st.dash<=0&&abs(ix)<.75){let b=null,bs=1e9;for(const e of sw)if(!e.dead&&edible(e)){const d=e.p.distanceTo(me.p);if(d<75&&d>6){const a=abs(wrap(atan2(e.p.x-me.p.x,e.p.z-me.p.z)-me.h));if(a<.55&&d*(1+a)<bs){bs=d*(1+a);b=e}}}if(b){const d=b.p.clone().sub(me.p),l=d.length();wh+=clamp(wrap(atan2(d.x,d.z)-me.h)*3,-1,1);wp=mix(wp,Math.asin(clamp(d.y/l,-.9,.9)),.6)}}
  const was=st.dash;st.dash=max(0,st.dash-dt);
  if(me.coil>0){me.vh=13;me.h=wrap(me.h+13*dt);me.pa+=(.18-me.pa)*dt*6;st.dash=max(st.dash,.02);coilStep(dt)}
  else if(was>0){if(me.dt&&!me.dt.dead&&!me.dt.gone){const d=me.dt.p.clone().sub(me.p),l=d.length()||1;if(l>9){me.dy=atan2(d.x,d.z);me.dp=Math.asin(clamp(d.y/l,-.95,.95))}}const o=me.h,k=1-exp(-dt*17);me.h=wrap(me.h+wrap(me.dy-me.h)*k);me.pa+=(me.dp-me.pa)*k;me.vh=clamp(wrap(me.h-o)/dt,-9,9);if(st.dash<=0){st.dcd=st.dn>0||light0()?0:.32;if(st.dn>0)st.inv=max(st.inv,.12);me.vh*=.25;if(me.f===6&&st.dn>0&&play&&(me.chain||0)<5){const c=(me.chain||0)+1;dash();me.chain=c;if(!me.dt){st.dash=0;st.dcd=.2}}}}
  else{me.vh+=(wh-me.vh)*(1-exp(-dt*13));me.pa+=(wp-me.pa)*(1-exp(-dt*9));me.h=wrap(me.h+me.vh*dt)}
  const sp=(play?me.o.sp*hf*(1-abs(ix)*.12):46);const tg=me.coil>0?150:st.dash>0?(light0()?365:275)*hf:sp*(light0()?1.18:1);me.sp+=(tg-me.sp)*(1-exp(-dt*(st.dash>0?22:me.sp>sp+40?7:3.4)));
  me.roll+=(clamp(-me.vh*.36,-1.15,1.15)-me.roll)*(1-exp(-dt*9));me.vel.copy(fwd()).multiplyScalar(me.sp);me.p.addScaledVector(me.vel,dt);trail();
  if((st.lt0||0)>0){st.lt0-=dt;if(st.lt0<=0)st.lt0=0;else if(random()<dt*60&&me.sp0)puff(pickOne(me.sp0),me.vel.clone().multiplyScalar(.5).add(rv(5)),{s:rnd(.5,1.2),L:.5,c:pickOne([[6,5,1.6],[2.4,6,3],[1.6,5,6]]),a:-.8,flat:1})}
  if(st.dash<=0)st.dcd=max(0,st.dcd-dt);st.inv=max(0,st.inv-dt);st.hc=min(4,(st.hc??4)+dt*.45);st.hm=max(0,st.hm-dt);boost+=((st.dash>0?1:0)-boost)*(1-exp(-dt*11));me.mo=max(0,me.mo-dt*5);for(const q of me.gu)q.t+=dt*1.5;me.gu=me.gu.filter(q=>q.t<.92);if(!play)return;
  if(st.dash>0)me.mo=max(me.mo,.8);st.bl0+=(st.bl/cap0()-st.bl0)*(1-exp(-dt*6));
  if(st.cbt>0&&(st.cbt-=dt)<=0)st.combo=0;
  const f=fwd(),rt=side();let n=dt*(50+boost*170);while(random()<n--){const a=rnd(2*PI),q=rnd(12,54),p=me.p.clone().addScaledVector(f,rnd(60,200)).addScaledVector(rt,cos(a)*q);p.y+=sin(a)*q;puff(p,f,{s:rnd(.07,.17),L:rnd(.9,1.5),c:[1,1,1],a:-(.16+boost*.4),st:4+me.sp*.045,dr:1})}
  if(random()<dt*(7+boost*8)){const p=me.p.clone().addScaledVector(f,330).addScaledVector(rt,rnd(-120,120));p.y+=rnd(-46,34);puff(p,V(),{s:rnd(9,24),g:2,L:4.4,c:[1,1,.98],a:.3,fix:1})}
  if(me.f>1&&me.sp0&&random()<dt*(me.f*9)){const p=pickOne(me.sp0);spark(p,me.vel.clone().multiplyScalar(.7).add(rv(6)),.6,me.f>3?[1,6,4]:[6,3.6,1])}
  if(st.rain>0)rainStep(dt);
  if(me.f>3&&me.sp0)cdw('bd',dt,.11,()=>{for(let i=5;i<=SEG;i+=5)by('body',()=>near(me.sp0[i],me.o.R*1.5,e=>{if(!e.ck)hitE(e,e.K?16:34,e.K?me.sp0[i]:e.p,{c:'#8ff5d2'})}))});
  if(me.f===6&&(st.dash>0)&&me.coil<=0){const q=threads[threads.length-1],a=q&&q.t<.12?q.b:me.p.clone();if(a.distanceTo(me.p)>5||!q||q.t>=.12){threads.push({a:a.clone(),b:me.p.clone(),t:0});by('ito',()=>near(me.p,14,e=>{if(!e.ck)hitE(e,55,e.p,{c:'#ff9a8a'})}))}}
  // 喰う：口はいつも開いている
  const m=mouth(),f2=fwd(),sr=(9+me.o.R*2.6+(st.dash>0?13:0))*(1+.22*lvP('kuchi')),er=me.o.R*1.15+3.2+(st.dash>0?(light0()?9:3.5):0);
  for(const e of sw){if(e.dead||!edible(e))continue;const dx=e.p.x-m.x,dy=e.p.y-m.y,dz=e.p.z-m.z,l=hypot(dx,dy,dz);if(l>sr*2.2)continue;const c=(dx*f2.x+dy*f2.y+dz*f2.z)/(l||1);if(l<er+e.t.r*.8&&(c>-.35||st.dash>0||e.ck)){eatE(e);continue}if(l<sr*(e.ck?2.2:1.25)&&(c>.25||e.ck)){const w=1-exp(-dt*(e.ck?9:12));e.v.lerp(V(-dx,-dy,-dz).multiplyScalar(1/l*(e.ck?150:120)).add(me.vel),w);e.sk=.1}}
  // 吐く：腹にためた嵐をぶちまける
  if(st.ul>0){st.ul-=dt;st.bl=max(0,st.b0*st.ul/st.ul0);me.mo=1;const dg=me.f>3,pw=(.55+st.pw*.75)*(dg?1.5:1),R0=(dg?360:150+me.f*22)*A(),w=dg?.21:.42+st.pw*.16;
    for(let i=0;i<6;i++){const a=time*22+i*1.05+rnd(.4),q=rnd(.05,w*.8),d=f.clone().addScaledVector(rt,cos(a)*q);d.y+=sin(a)*q;puff(m,d.normalize().multiplyScalar(R0*rnd(1.5,2.3)),{s:rnd(1,2.6)*(1+me.f*.15),g:rnd(16,30),L:.5,c:pickOne([[.86,.95,.5],[.95,.93,.62],[.62,.86,.66],[1,1,.9]]),a:.62,dr:.985,fix:1});}
    if(dg){for(let i=0;i<7;i++){const a=time*30+i*.9,q=.05+i*.022,d=f.clone().addScaledVector(rt,cos(a)*q);d.y+=sin(a)*q;puff(m,d.multiplyScalar(R0*2.6),{s:rnd(1.6,3),g:rnd(18,30),L:.38,c:me.f===6?[4,2.6,.8]:[.9,3,3.6],a:-.8,hot:1,dr:1})}for(let i=0;i<2;i++)puff(m,f.clone().multiplyScalar(R0*3),{s:2.6,g:14,L:.33,c:[3,3.4,3],a:-.8,hot:1,dr:1})}
    if(random()<dt*26){const d=f.clone().add(rv(w*.6)).normalize();bolt(m,m.clone().addScaledVector(d,R0*rnd(.5,1)),1.1)}if(random()<dt*40)chunk(m,1,30);
    cdw('ul',dt,.06,()=>by('ge',()=>{const go=(e,rr)=>{const d=e.p.clone().sub(m),q=d.length();if(q<R0+rr&&(d.dot(f)/q>cos(min(1.4,w+rr/q))||q<16)){hitE(e,(9+st.lv*1.15)*pw*(e.K?2.6:1),e.K?e.p.clone().add(rv(e.K.R*.7)):e.p,{c:'#8ff0ff',kb:e.t?d.multiplyScalar(14/q):0})}};for(const e of sw)if(!e.dead)go(e,e.t.r);for(const q of ships)if(!q.die)go(q,q.K.R*1.4);eb=eb.filter(b=>{const d=b.p.clone().sub(m),q=d.length();return!(q<R0&&d.dot(f)/q>cos(w))})}));shake=max(shake,.35);if(random()<dt*14)snd.fl()}}
// 地形の高さ（シェーダーと同じ式）。山にもぐらないために使う
const nR=(x,y,z)=>{const d=NOI.image.data,n=56;x=x*n-.5;y=y*n-.5;z=z*n-.5;const X=floor(x),Y=floor(y),Z=floor(z),a=x-X,b=y-Y,c=z-Z,m=v=>((v%n)+n)%n,g=(i,j,k)=>d[(m(X+i)+m(Y+j)*n+m(Z+k)*n*n)*2]/255;return mix(mix(mix(g(0,0,0),g(1,0,0),a),mix(g(0,1,0),g(1,1,0),a),b),mix(mix(g(0,0,1),g(1,0,1),a),mix(g(0,1,1),g(1,1,1),a),b),c)},ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
function hgt(x,z){let q=x-rivX(z);const dr=abs(q-1500*floor(q/1500+.5));if(dr<100)return 0;const n=nR(x*.00062,z*.00062,.35);const k=ss(230,640,dr+n*120);return k>0?k*(ss(.2,.85,n)*150+nR(x*.0027,z*.0027,.62)*46):0}
function rainFx(){for(let i=0;i<9;i++){const p=cam.position.clone().add(V(rnd(-70,70),rnd(20,50),rnd(-70,70)));puff(p,V(0,-95,0),{s:.08,L:.7,c:[.9,1.3,1.5],a:-.7,st:.05,dr:1})}}
function trail(){if(!me.tr.length||me.p.distanceTo(me.tr[0])>1){me.tr.unshift(me.p.clone());if(me.tr.length>180)me.tr.pop()}}
function swarm(dt,play){schoolStep(dt);const f=fwd(),s=side();for(const e of sw){e.life+=dt;e.fl-=dt;const t=e.t,d=me.p.clone().sub(e.p),l=d.length()||1;let v;e.sk=(e.sk||0)-dt;
    if(e.ck){e.ck-=dt;if(e.ck<=0){e.ck=0;e.dead=2;if(e.g)e.g.n--;continue}if(e.sk<=0){e.v.lerp(me.vel.clone().multiplyScalar(.42).add(V(0,sin(time*3+e.ph)*4,0)),1-exp(-dt*2.2))}if(random()<dt*1.6)smoke(e.p,V(0,7,0),.9,.8,.6,.3)}
    else if(e.sk<=0){if(e.k==='bal')v=V();
      else if(e.k==='bird'&&e.g){const g=e.g,a=e.u*2*PI*(g.ty===2?2:1)+g.t*g.sp*2.2,r=g.r*(.55+.45*abs(e.lat));let q;if(g.ty===0)q=V(cos(a)*r,e.lat*g.r*.8,sin(a)*r);else if(g.ty===1)q=V(cos(a)*r,sin(a)*r*.9,e.lat*g.r).applyAxisAngle(UP,g.ax+g.t*.5);else q=V(sin(a)*r*1.5,sin(a*2+g.ax)*r*.45,cos(a)*r*1.5).add(V(0,e.lat*4,0));q.add(g.c).sub(e.p);v=q.multiplyScalar(3.2);const m=v.length();if(m>95)v.multiplyScalar(95/m);v.add(g.v);if(edible(e)&&l<34&&st.dash<=0)v.addScaledVector(d,-1.1/l*34)}
      else if(e.k==='kite'&&e.g){const q=e.g.c.clone().add(V(cos(e.u*6.28+time*.5)*e.g.r,sin(e.u*12+time)*10,sin(e.u*6.28+time*.5)*e.g.r)).sub(e.p);v=q.multiplyScalar(2);const m=v.length();if(m>80)v.multiplyScalar(80/m);v.add(e.g.v);e.cd-=dt;if(e.cd<=0&&play&&l<230&&l>40){e.cd=rnd(2.6,4.4);if(eb.length<44+st.ch*18){const q=lead(me.p,me.vel,e.p,150),w=st.ch>1?3:1;for(let i=0;i<w;i++)foeShot(e.p,e.p.clone().add(q.clone().sub(e.p).applyAxisAngle(UP,(i-(w-1)/2)*.17)),150,t.dmg,1.8)}}}
      else{v=d.clone().divideScalar(l).multiplyScalar(52+st.ch*6).addScaledVector(me.vel,.25)}
      e.v.lerp(v,1-exp(-dt*(e.k==='fugu'?1.6:4.5)))}
    e.p.addScaledVector(e.v,dt);if(e.p.y<150){const h=(e.hy=random()<.08||e.hy===undefined?hgt(e.p.x,e.p.z):e.hy)+13;if(e.p.y<h)e.p.y=h}
    if(play&&!me.die&&!e.ck&&!e.dead&&l<t.r*.8+me.o.R*.6+1&&st.dash<=0&&st.ul<=0){const c=-(d.x*f.x+d.y*f.y+d.z*f.z)/l;if(!edible(e)){if(e.bad){num(me.p,'おなか痛い！','#d9a0ff',24);die(e)}hurtMe(t.dmg*(1.4+st.ch*.55)*(e.bad?1.6:1));if(e.bad)st.inv=max(st.inv,1.2);e.v.addScaledVector(d,-90/l)}else if(c<-.35){hurtMe(t.dmg*.7*(1.15+st.ch*.42));e.v.addScaledVector(d,-80/l)}}
    if(l>430){e.dead=e.dead||2;if(e.g)e.g.n--}}
  sw=sw.filter(e=>!e.dead)}
function bullets(dt){let n=0;const seg=(a,v,p)=>{const x=p.x-a.x,y=p.y-a.y,z=p.z-a.z,vv=v.lengthSq(),t=clamp((x*v.x+y*v.y+z*v.z)/vv,0,dt);return(x-v.x*t)**2+(y-v.y*t)**2+(z-v.z*t)**2};
  for(const b of shots){b.L-=dt;let dead=b.L<0;for(const e of sw){if(dead)break;if(e.dead||b.hit?.includes(e))continue;if(seg(b.p,b.v,e.p)<(b.r+e.t.r)**2){hitE(e,b.d,e.p);if(b.pc-->0)(b.hit||=[]).push(e);else dead=true}}
    if(!dead)for(const s of ships)if(!s.die&&b.p.distanceToSquared(s.p)<(s.K.L*.8)**2){for(let k=1;k<=3;k++){const p=b.p.clone().addScaledVector(b.v,dt*k/3);if(inside(s,p)){hitE(s,b.d,p);snd.tick2();dead=true;break}}if(dead)break}
    b.p.addScaledVector(b.v,dt);if(!dead)shots[n++]=b}shots.length=n;n=0;
  for(const b of eb){b.L-=dt;let dead=b.L<0;if(!dead&&!me.die){const mx=b.p.x-me.p.x,my=b.p.y-me.p.y,mz=b.p.z-me.p.z,ml=hypot(mx,my,mz),fw=fwd();if(me.f>0&&ml<me.o.R*2+9&&(mx*fw.x+my*fw.y+mz*fw.z)/ml>-.1){st.bl=min(cap0(),st.bl+1);gulp(.4);num(b.p,'すっぱい！','#ffb0a0',18);for(let i=0;i<5;i++)spark(b.p,rv(20).add(me.vel),.3,[8,1.4,1]);snd.bite();continue}const r=b.r+me.o.R*.55+.9,x=me.p.x-b.p.x,y=me.p.y-b.p.y,z=me.p.z-b.p.z,rv0=b.v.clone().sub(me.vel);if(seg(b.p,rv0,me.p)<r*r){dead=true;if(st.ul>0||(me.f<1&&st.dash>0)){snd.bite()}else hurtMe(b.d*(1.25+st.ch*.5),1)}}b.p.addScaledVector(b.v,dt);if(!dead)eb[n++]=b}eb.length=n}
const iv=new T.Matrix4();
function inside(s,p){iv.copy(s.grp.matrixWorld).invert();const q=p.clone().applyMatrix4(iv),r=s.K.R*1.06;return(q.x/r)**2+(q.y/r)**2+(q.z/(s.K.L*.51))**2<1||(abs(q.x)<s.hw*1.1&&abs(q.y-s.hy)<s.hh*1.5&&abs(q.z)<s.hl*.5)}

/* 章の進行 */
function chapter(dt){const c=CH[st.ch];st.ct+=dt;const u=clamp(st.ct/min(c.d,70)),cap=mix(...c.cap,u);
  while(st.tk<c.talk.length&&st.ct>c.talk[st.tk][0])talk(...c.talk[st.tk++].slice(1));
  if(st.ch===4&&st.el>0&&!ships.some(q=>q.k==='boss')){if((st.eg=(st.eg||0)+dt)>5){st.eg=-1e9;ending();return}}else st.eg=0;
  while(st.el<c.el.length&&st.ct>c.el[st.el][0])ship(c.el[st.el++][1]);
  if(st.ch>0&&!st.done&&(st.ch>1||st.ct>25)){st.lt=(st.lt??2)-dt;if(st.lt<=0){st.lt=[0,3.8,3.1,2.4,2.5][st.ch]*rnd(.8,1.2);const n=[0,2,3,4,3][st.ch];for(let i=0;i<n;i++){const T0=1.05+i*.3;marks.push({p:me.p.clone().addScaledVector(me.vel.clone().normalize(),me.o.sp*T0).addScaledVector(side(),i%2?rnd(-45,45):0),t:0,L:T0,d:[0,24,32,42,48][st.ch]})}snd.warn()}}
  if(st.ct<c.d){st.sp=(st.sp||0)-dt;if(st.sp<=0&&sw.length<cap){st.sp=sw.length<cap*.6?.3:.9;group()}st.bs=(st.bs??3)-dt;if(st.bs<=0){st.bs=15/c.bal;balloons()}}
  else if(!st.done&&(!ships.some(s=>!s.die&&!s.gone)||st.ct>c.d+25)){st.done=1;for(const e of sw)later.push([rnd(.1,.9),()=>die(e)]);later.push([1.9,nextCh])}}
function startCh(i,restore){st.ch=i;Object.assign(st,{ct:0,tk:0,el:0,sp:1,bs:3,done:0});if(!restore){st.hp=min(maxHp(),st.hp+maxHp()*.25);snapS=JSON.stringify(st)}msg(CH[i].t,CH[i].n,2.6);snd.horn();mode='play';$('ctl').hidden=false;$('bR').hidden=me.f<4}
function nextCh(){if(me.die)return;if(st.queue>0||mode!=='play'){later.push([.5,nextCh]);return}if(st.ch===2)story(GATE,()=>{mode='climb';me.cl=0;me.ca=atan2(me.p.x-storm.x,me.p.z-storm.z);me.cr=hypot(me.p.x-storm.x,me.p.z-storm.z);clearAll();$('ctl').hidden=true;snd.climb()});else{const n=st.ch;me.memo=1;story(MEM[n===3?2:n],()=>{me.memo=0;if(n===3)formUp(6);startCh(n+1);if(n===3)evoShow(6)})}}
function climb(dt){me.cl+=dt;const u=me.cl/8,cy=mix(70,265,clamp(u)**1.2),fr=y=>{const k=clamp((y+60)/560);return 15+k*k*165+16*exp(-(y+30)*.03)},r=mix(me.cr,fr(cy)+24,min(1,u*3)),old=me.p.clone();me.ca+=dt*mix(.7,2.5,min(1,u*1.6));me.p.set(storm.x+sin(me.ca)*r,cy,storm.z+cos(me.ca)*r);const d=me.p.clone().sub(old);me.rr=r+84;me.h=atan2(d.x,d.z);me.pa=Math.asin(clamp(d.y/(d.length()||1),-1,1));me.sp=d.length()/dt;me.vel.copy(d).divideScalar(dt);me.roll=.5;boost=.35;trail();
  if(random()<dt*(3+u*9)){U.flash.value=1;const p=pickOne(me.sp0||[me.p]);bolt(V(storm.x,me.p.y+60,storm.z),p,1.4);shake=1.3;snd.zap()}for(let i=0;i<4;i++){const a=rnd(2*PI);puff(V(storm.x+sin(a)*r,me.p.y-rnd(-30,60),storm.z+cos(a)*r),V(cos(a)*60,90,-sin(a)*60),{s:rnd(.2,.5),L:.7,c:[1.2,3,4.4],a:-1,st:.06,dr:1})}
  if(me.cl>5.2&&me.f<4){formUp(4)}if(me.cl>8.6){white=1;const p=V(storm.x+260,110,storm.z-300);me.h=atan2(storm.x-p.x,storm.z-p.z)+.4;me.pa=0;me.p.copy(p);me.tr=[];for(let i=1;i<180;i++)me.tr.push(p.clone().addScaledVector(fwd(),-i));camF.copy(fwd());camYaw=me.h;me.cp=0;boost=0;st.hp=maxHp();startCh(3);evoShow(4)}}
function formUp(i){setForm(i);st.form=i;white=.5;slow=.7;shake=2.4;kick=2;if(i===4)msg('竜','鯉は、竜になった',2);snd.evo();for(let k=0;k<3;k++)puff(me.p,me.vel,{s:4+k*4,g:150-k*30,L:.7,c:i>3?[1.2,5,3.6]:[5,3,1],a:-.35,ring:1,vip:1});for(let k=0;k<70;k++)spark(me.p,rv(60).add(me.vel),rnd(.6,1.2),i>3?[1.5,8,6]:[8,5,1.6]);near(me.p,120,e=>hitE(e,90,e.p))}
const EV={1:['体が赤く染まった',[['食べられる敵','唐傘おばけ'],['新しい力','赤い玉を、口で受けて食べられる'],['からだ','ひとまわり大きく、速くなった']]],
 2:['うろこが鉄になった',[['食べられる敵','雲に乗った子鬼'],['新しい力','受ける傷が 4割 減る'],['新しい力','大物への噛みつきが 2倍 効く']]],
 3:['角が生えた',[['食べられる敵','弱ったやかん（焼かなくてもいい）'],['新しい力','飛びかかるたび、角から雷が 2本 出る'],['からだ','長くなり、飛びかかる距離が伸びた']]],
 4:['滝をのぼり、竜になった',[['雨ごい','新しいボタン。雷雨で敵を焼き、村に緑を戻す'],['とぐろ','手前にはじくと、敵を吸い寄せてまとめて焼く'],['長い体','体に触れた敵は、それだけで焼ける'],['竜のげっぷ','はるか遠くまで届く']]],
 6:['家族の縫い目が光りだした',[['縫い飛び','一度飛びかかると、赤い糸で 6体まで縫って進む'],['赤い糸','糸に触れた敵も焼ける'],['雨ごい','たまるのが 1.5倍 速くなる']]]};
let evT=0;
function evoShow(i){mode='evo';evT=0;stick=null;inp.x=inp.y=0;$('ctl').hidden=true;$('msg').style.opacity=$('hint').style.opacity=0;$('talk').style.opacity=0;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
  $('en').textContent=FORM[i].name;$('es').textContent=EV[i][0];$('ed').replaceChildren(...[0,1,2,3,4,6].map(k=>el('i',k<=i?'on':'')));$('el').replaceChildren(...EV[i][1].flatMap(q=>[el('b','',q[0]),el('span','',q[1])]));$('evo').hidden=false}
$('evo').addEventListener('click',()=>{if(mode!=='evo'||evT<.6)return;$('evo').hidden=true;$('ctl').hidden=false;$('bR').hidden=me.f<4;mode='play';st.inv=1.2;camYaw=me.h;snd.click(1)});
function evolveForm(){for(let i=3;i>me.f;i--)if(st.lv>=FORM[i].lv||i>1&&st.ch>=i-1){formUp(i);st.hp=min(maxHp(),st.hp+30);evoShow(i);return true}return false}

/* 札を選ぶ */
function options(){const o=[];const nw=Object.keys(st.w).length,np=Object.keys(st.p).length;
  for(const k in WP){const l=lvW(k),w=WP[k];if(l>=4&&l<6&&lvP(w.p))o.push({ev:1,id:k,k:w.k,n:w.e[0],w:w.n+'が進化する',d:w.e[1],tag:'進化',f:()=>{st.w[k]=6;st.evo++;white=.35;msg(w.e[0],w.n+'が進化した',1.8);snd.evo()},wt:99});
    else if(l&&l<5)o.push({id:k,k:w.k,n:w.n,w:w.w,d:w.d,c:w.l[l],x:l>1?(lvP(w.p)?'Lv4になると進化できる':'進化には「'+PS[w.p].n+'」が必要'):'',tag:'Lv'+l+' → '+(l+1),f:()=>st.w[k]++,wt:l>1?4.5:3});
    else if(!l&&nw<5)o.push({id:k,k:w.k,n:w.n,w:w.w,d:w.d,tag:'新しい技',f:()=>st.w[k]=1,wt:nw<3?4:1.2})}
  for(const k in PS){const l=lvP(k),p=PS[k],pair=Object.keys(WP).filter(q=>WP[q].p===k&&st.w[q]&&st.w[q]<6);if((l&&l<5)||(!l&&np<5))o.push({pas:1,k:p.k,n:p.n,d:p.d,x:!l&&pair.length?'「'+WP[pair[0]].n+'」の進化に必要':'',tag:l?'Lv'+l+' → '+(l+1):'お守り',f:()=>{st.p[k]=l+1;if(k==='nui')st.hp+=25},wt:!l&&pair.some(q=>st.w[q]>2)?6:pair.length?2.6:1.2})}
  const r=[];while(r.length<3&&o.length){let t=rnd(o.reduce((a,q)=>a+q.wt,0));const i=max(0,o.findIndex(q=>(t-=q.wt)<=0));r.push(o.splice(i,1)[0])}if(!r.length)r.push({k:'餅',n:'柏餅',d:'体力が 50 回復する',tag:'',f:()=>st.hp=min(maxHp(),st.hp+50)});return r}
// 札の中の動く見本
const DM={fish(c,x,y,a=0,s=1,col='#2f7fd0'){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle=col;c.beginPath();c.moveTo(13,0);c.quadraticCurveTo(4,-8,-9,-2);c.lineTo(-17,-7);c.lineTo(-14,0);c.lineTo(-17,7);c.lineTo(-9,2);c.quadraticCurveTo(4,8,13,0);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(7,-2,2.6,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(7.6,-2,1.3,0,7);c.fill();c.restore()},
 foe(c,x,y,hot,gone){if(gone)return;c.fillStyle=hot?'#ff9a2e':'#fff';c.beginPath();c.arc(x,y-3,4.4,0,7);c.fill();c.beginPath();c.moveTo(x-1.5,y);c.lineTo(x-5.5,y+7);c.lineTo(x+5.5,y+7);c.lineTo(x+1.5,y);c.fill();c.fillStyle='#222';c.fillRect(x-2.4,y-4,1.5,1.8);c.fillRect(x+.9,y-4,1.5,1.8)},
 wave(c,x,y,a,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);for(const[q,f]of[[12,'#fff'],[10,'#1c5fa8'],[7,'#eaf6ff'],[5,'#3a8fd0']]){c.fillStyle=f;c.beginPath();c.arc(-3,0,q,-1.3,1.3);c.fill()}c.restore()},
 fan(c,x,y,a,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle='#f4c23a';c.beginPath();c.moveTo(-5,0);c.arc(-5,0,15,-1,1);c.fill();c.fillStyle='#d92b22';c.beginPath();c.arc(4,0,3.4,0,7);c.fill();c.strokeStyle='#6b3f22';c.lineWidth=1.2;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(-5,0);c.lineTo(-5+cos(i*.45)*15,sin(i*.45)*15);c.stroke()}c.restore()},
 drum(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#c8342c';c.beginPath();c.arc(0,0,8,0,7);c.fill();c.fillStyle='#f8ecd0';c.beginPath();c.arc(0,0,6,0,7);c.fill();c.fillStyle='#24161a';for(let i=0;i<3;i++){c.beginPath();c.arc(cos(i*2.09)*2.6,sin(i*2.09)*2.6,1.6,0,7);c.fill()}c.restore()},
 moon(c,x,y,a,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle='#d8fffa';c.beginPath();c.arc(0,0,9,-1.2,1.2);c.arc(-5,0,10,.95,-.95,true);c.fill();c.restore()},
 zig(c,x,y0,y1){c.strokeStyle='#fff27a';c.lineWidth=2.6;c.beginPath();c.moveTo(x+4,y0);c.lineTo(x-3,mix(y0,y1,.4));c.lineTo(x+3,mix(y0,y1,.5));c.lineTo(x,y1);c.stroke()}};
function demo(c,k,ev,T0){const T=T0%2.4,u=T/2.4,F2=DM;c.setTransform(2,0,0,2,0,0);const q=c.createLinearGradient(0,0,0,72);q.addColorStop(0,ev?'#c8641e':'#2f7fc4');q.addColorStop(1,ev?'#ffd27a':'#a8dcf0');c.fillStyle=q;c.fillRect(0,0,72,72);
  if(k==='obire'){const t=clamp(T/.6),a=mix(0,-2.4,t);const n=ev?6:1;for(const[x,y]of[[60,30],[58,46],[50,60]])F2.foe(c,x,y,T>1.05);if(T>.55)for(let i=0;i<n;i++){const b=.55+i*2*PI/n,d=(T-.55)*46;if(d<60)F2.wave(c,28+cos(b)*d,38+sin(b)*d,b,.9+(T-.55)*.5)}F2.fish(c,26,36,a)}
  else if(k==='kami'){const n=min(3,floor(T/.35));for(let i=0;i<3;i++)F2.foe(c,34+i*11,46,0,i<n);F2.fish(c,16+n*10,46);for(const x of[16,36,57]){F2.foe(c,x,30,T>1.35);if(T>1)F2.drum(c,x,9,min(1,(T-1)*6)*(T>1.2&&T<1.4?1.25:1));if(T>1.2&&T<1.6)F2.zig(c,x,15,29)}}
  else if(k==='yaiba'){for(let i=0;i<(ev?6:3);i++){const a=T0*4+i*2*PI/(ev?6:3);F2.fan(c,36+cos(a)*(ev&&i%2?28:20),37+sin(a)*(ev&&i%2?28:20),a,.72)}F2.fish(c,36,37);F2.foe(c,62,16,T>1);F2.foe(c,10,58,T>1.3)}
  else if(k==='hi'){const F3=[[54,16],[62,36],[52,56]];F3.forEach(([x,y],i)=>F2.foe(c,x,y,T>1+i*.12));F2.foe(c,30,38,0,T>.4);for(let i=0;i<(ev?6:3);i++){const[x,y]=F3[i%3],z=clamp((T-.4-(i%3)*.12-(i>2?.5:0))/.55);if(z>0&&z<1){const X=mix(22,x,z),Y=mix(38,y,z)-sin(z*PI)*9;c.fillStyle='#3aa0ff';c.beginPath();c.moveTo(X,Y-9);c.quadraticCurveTo(X+6,Y,X,Y+4);c.quadraticCurveTo(X-6,Y,X,Y-9);c.fill();c.fillStyle='#e8fbff';c.beginPath();c.arc(X,Y,2,0,7);c.fill()}}F2.fish(c,17,38)}
  else if(k==='dodge'){const z=T<1?0:clamp((T-1)/.7),j=clamp((T-1.05)/.22),X=36+j*22;for(let i=0;i<5;i++){const x=36+[0,-9,9,-5,5][i],y=12+[0,3,3,-7,-7][i]+z*z*76;c.fillStyle=T>.45&&T<1&&sin(T*40)>0?'#ff4a3a':'#3a2350';c.beginPath();c.arc(x,y-3,4.4,0,7);c.fill();c.beginPath();c.moveTo(x-1.5,y);c.lineTo(x-5.5,y+7);c.lineTo(x+5.5,y+7);c.lineTo(x+1.5,y);c.fill()}F2.fish(c,X,54,-PI/2+j*.6);if(T>.9&&T<1.6){c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(20+j*26,66,5,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(20,66);c.lineTo(20+j*26,66);c.stroke()}}
  else if(k==='burn'){const hot=T>1,eat=clamp((T-1.4)/.7);if(T>.5&&T<1.3)for(let i=0;i<9;i++){const z=(i/9+T*1.7)%1;c.globalAlpha=(1-z)*.9;c.fillStyle=i%2?'#e8ffb0':'#fff';c.beginPath();c.arc(24+z*42,38+sin(i*7)*z*13,3+z*7,0,7);c.fill()}c.globalAlpha=1;for(let i=0;i<4;i++){const x=48+(i%2)*11,y=26+floor(i/2)*17;if(eat*50>i*12+4)continue;c.fillStyle=hot?'#ffb02e':'#3a2350';c.beginPath();c.arc(x,y-3,4.4,0,7);c.fill();c.beginPath();c.moveTo(x-1.5,y);c.lineTo(x-5.5,y+7);c.lineTo(x+5.5,y+7);c.lineTo(x+1.5,y);c.fill()}F2.fish(c,17+eat*30,38)}
  else if(k==='kaza'){const z=sin(clamp(T/2)*PI),x=18+z*44;F2.foe(c,44,24,T>.6);F2.foe(c,60,32,T>.8);F2.fish(c,14+clamp(T/.3)*6,44);c.save();c.translate(x,44-z*14);c.rotate(T0*14);c.scale(ev?1.6:1,ev?1.6:1);for(let i=0;i<6;i++){c.rotate(PI/3);c.fillStyle=['#ff4a3a','#ffd23e','#3ad0e8'][i%3];c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(2,-6,8,-9);c.quadraticCurveTo(8,-2,0,0);c.fill()}c.restore()}
  else if(k==='hana'){const b=T>1;for(const[x,y]of[[44,16],[58,24],[50,34]])F2.foe(c,x,y,b);F2.fish(c,17,56);if(!b){const z=T;c.fillStyle='#ffe27a';c.beginPath();c.arc(20+z*31,50-z*27,2.6,0,7);c.fill()}else{const z=clamp((T-1)/.8);c.globalAlpha=1-z;for(let i=0;i<18;i++){const a=i/18*2*PI;c.fillStyle=['#ff5a7a','#ffe27a','#7af0c0'][i%3];c.beginPath();c.arc(51+cos(a)*z*(ev?34:23),23+sin(a)*z*(ev?34:23),2.2,0,7);c.fill()}c.globalAlpha=1}}
  else if(k==='ko'){F2.fish(c,20,42,0,1.1);const n=ev?5:2;for(let i=0;i<n;i++){const z=sin(clamp(T/1.8)*PI);F2.foe(c,52+(i%3)*7,12+i*12,0,T>.95);F2.fish(c,mix(16,50+(i%3)*7,z),mix(26+i*8,13+i*12,z),T>.9?PI:0,.5,['#ff6a9a','#46c06a','#ffa02e','#9a6ae0','#e8d23e'][i])}}}
function demos(){const t=performance.now()/1000;for(const e of $('cards').querySelectorAll('canvas'))demo(e.getContext('2d'),e.dataset.k,e.dataset.ev,t)}
function tip(){st.tip=1;mode='pick';stick=null;inp.x=inp.y=0;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};$('plv').textContent='黒いのは食べちゃだめ';
  const go=()=>{if(mode!=='pick')return;$('pick').hidden=true;$('ctl').hidden=false;mode='play';st.inv=1.5;snd.click(1)};
  const card=(k,a,b)=>{const q=el('button','card'),c=el('canvas'),x=el('div');c.width=c.height=144;c.dataset.k=k;x.append(el('b','',a),el('span','',b));q.append(c,x);q.onclick=go;return q},ok=el('button','go','わかった');ok.onclick=go;
  $('cards').replaceChildren(card('dodge','横にはじいて、よける','赤く光ったら突っ込んでくる合図。飛んでいる間は、当たっても平気'),card('burn','げっぷで焼く','技でもいい。焼けて金色になれば、食べられる'),ok);$('pick').hidden=false;$('ctl').hidden=true}
function offer(){st.queue--;mode='pick';stick=null;inp.x=inp.y=0;const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
  $('plv').textContent=`Lv ${st.lv}　どれを覚える？`;$('cards').replaceChildren(...options().map(o=>{const b=el('button','card'+(o.ev?' ev':o.pas?' pas':''));const x=el('div');x.append(el('b','',o.n));if(o.w)x.append(el('u','',o.w));x.append(el('span','',o.d));if(o.c)x.append(el('strong','',o.c));if(o.x)x.append(el('small','',o.x));let ic;if(o.id){ic=el('canvas');ic.width=ic.height=144;ic.dataset.k=o.id;if(o.ev)ic.dataset.ev=1}else ic=el('i','',o.k);b.append(ic,x,el('em','',o.tag));b.onclick=()=>{if(mode!=='pick'||performance.now()-b.t0<220&&!window.__stop)return;o.f();snd.click(1);$('pick').hidden=true;$('ctl').hidden=false;mode='play';st.inv=max(st.inv,.8)};b.t0=performance.now();return b}));$('pick').hidden=false;$('ctl').hidden=true}

/* 会話・幕間・結果 */
let msgT,talkQ=[],talkT=0;
function msg(a,b='',t=2){const e=$('msg');e.replaceChildren(a);if(b){const s=document.createElement('small');s.textContent=b;e.append(s)}e.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>e.style.opacity=0,t*1000)}
function hint(t,s=3){$('hint').textContent=t;$('hint').style.opacity=1;hintT=s}
function talk(w,t){talkQ.push([w,t])}
function talkStep(dt){if(talkT>0){talkT-=dt;if(talkT<=0)$('talk').style.opacity=0;return}if(talkQ.length&&mode==='play'){const[w,t]=talkQ.shift();$('tw').textContent=w;$('tt').textContent=t;$('talk').className=w==='チリン'?'':'foe';if(w==='ハル'||w==='？？？')$('talk').className='haru';$('talk').style.opacity=1;talkT=4.1;if(w==='チリン')snd.chime()}}
function story(a,cb){lines=a;lineI=0;lineCb=cb;mode='story';stick=null;inp.x=inp.y=0;$('ctl').hidden=true;$('talk').style.opacity=0;$('msg').style.opacity=0;$('hint').style.opacity=0;$('story').hidden=false;showL()}
function showL(){
  if(lines===PRO){if(lineI===2){me.home=0;me.pa=.4;white=.5;snd.dash();snd.rumble();initMe();me.p.set(home.position.x-30,60,home.position.z-30);me.h=PI*1.1;me.tr=[];for(let i=1;i<60;i++)me.tr.push(me.p.clone().addScaledVector(fwd(),-i));camYaw=me.h}if(lineI===3)me.wet=undefined}
  if(lines===FIN){if(lineI===0){me.rain=1;me.wet=1;snd.rain()}if(lineI===2)me.rain=0;if(lineI===3){setForm(5);me.home=1;me.full=1.25;white=.9;snd.chime()}if(lineI===4){later.push([.15,()=>{me.full=0;me.mo=1;snd.burp(1.3);for(let i=0;i<34;i++)smoke(me.p.clone(),fwd().multiplyScalar(rnd(10,34)).add(rv(7)),1.6,1.6,.95,.6);chunk(me.p,26,18);shake=1.2}])}if(lineI>4)me.full=0;me.adm=lineI>4}const e=$('line');e.textContent=lines[lineI];e.classList.remove('in');void e.offsetWidth;e.classList.add('in')}
$('story').addEventListener('click',e=>{if(e.target.id==='skip')lineI=lines.length;else lineI++;if(lineI>=lines.length){$('story').hidden=true;const f=lineCb;f()}else showL()});
function ending(){if(me.die)return;clearAll();st.queue=0;me.clear=1;white=1;me.wet=0;story(FIN,()=>finish(true))}
let resT='';
function finish(win){if(mode==='end')return;mode='end';$('msg').style.opacity=$('hint').style.opacity=$('talk').style.opacity=0;const sc=Math.round(st.score+st.lv*200+(win?20000+max(0,900-st.t)*20:0));if(!best||sc>best)best=sc,store.set('arashi-koi',best);
  $('eh').textContent=win?'おかえり':'ほどけた';$('rank').textContent=win?'竜':['布','緋','鉄','角','竜','布','縫'][me.f];const t=floor(st.t/60)+'分'+String(floor(st.t%60)).padStart(2,'0')+'秒';
  const rows=[['得点',sc.toLocaleString()],['自己最高',best.toLocaleString()],['姿',win?'縫い目の竜':me.o.name],['レベル',st.lv],['食べた数',st.eat.toLocaleString()+'体'],['最大連続',st.mc],['時間',t]];$('sum').replaceChildren(...rows.flatMap(q=>q.map((x,i)=>{const e=document.createElement(i?'b':'span');e.textContent=x;return e})));
  resT=win?`嵐喰い　飛ばされた鯉のぼりが、竜になって帰ってきた\n${st.eat}体食べて、おなかいっぱい。${t}`:`嵐喰い　${CH[st.ch].n}「${CH[st.ch].t}」でほどけた\n${me.o.name}になって、${st.eat}体食べた`;$('again').textContent=win?'もう一度':'この章からやり直す';$('again').onclick=win?begin:retry;$('top').hidden=win;$('end').hidden=false;$('ctl').hidden=true;$('copy').textContent='結果をコピー'}
$('copy').onclick=async()=>{$('copy').textContent=await copy(resT+'\nhttps://shoujiki-panman.github.io/baka-games/arashi/')?'コピーした':'コピーできなかった'};
function begin(){snd.on();clearAll();st=fresh();initMe();me.clear=0;me.rain=0;me.full=0;me.memo=0;me.adm=0;setForm(0);me.home=1;me.wet=1;skyTo(5,9);storm.set(120,0,430);$('title').hidden=$('end').hidden=true;story(PRO,()=>{me.home=0;me.wet=undefined;if(lineI>5||me.p.y<40){initMe()}initMe();skyTo(0,1.5);startCh(0)})}
function retry(){snd.on();const s=JSON.parse(snapS);clearAll();st=s;me.home=0;me.wet=undefined;initMe();setForm(st.form);st.hp=maxHp();storm.set(120,0,430);$('end').hidden=true;startCh(st.ch,1)}
$('start').onclick=$('top').onclick=begin;

/* ───────── 入力 ───────── */
const inp={x:0,y:0},keys={};let stick=null;
const grab=(e,btn)=>{const t=performance.now();stick={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,t,h:[[t,e.clientX,e.clientY]],fl:0,btn}};
document.addEventListener('pointerdown',e=>{if(mode!=='play')return;const b=e.target.closest('button');if(b&&b.id==='mute')return;if(b){if(!stick)grab(e,1);return}if(stick)return void dash();grab(e)});
document.addEventListener('pointermove',e=>{if(!stick&&mode==='play'&&(e.pointerType==='touch'||e.buttons))grab(e,1);if(!stick||e.pointerId!==stick.id)return;const t=performance.now(),X=e.clientX,Y=e.clientY,q=stick;q.h.push([t,X,Y]);while(q.h.length>2&&t-q.h[0][0]>85)q.h.shift();const[a,b,c]=q.h[0],vx=X-b,vy=Y-c,sp=hypot(vx,vy)/max(16,t-a);if(sp<.5)q.fl=0;else if(sp>1.25&&hypot(vx,vy)>46&&!q.fl){q.fl=1;dash(vx,vy)}
  let dx=X-q.x,dy=Y-q.y,l=hypot(dx,dy);q.m=max(q.m,l);if(l>46){q.x+=dx*(1-46/l);q.y+=dy*(1-46/l);dx*=46/l;dy*=46/l}inp.x=dx/46;inp.y=-dy/46});
const endS=e=>{const q=stick;if(!q||e.pointerId!==q.id)return;if(e.type==='pointerup'&&!q.btn&&q.m<12&&performance.now()-q.t<260)dash();stick=null;inp.x=inp.y=0};document.addEventListener('pointerup',endS);document.addEventListener('pointercancel',endS);
const hold=(id,a)=>{const e=$(id);e.addEventListener('pointerdown',v=>{v.preventDefault();e.classList.add('on');a()});for(const n of['pointerup','pointercancel','pointerleave'])e.addEventListener(n,()=>e.classList.remove('on'))};hold('bZ',ult);hold('bR',rainGo);
addEventListener('keydown',e=>{if(/^(Space|Arrow)/.test(e.code)&&mode==='play')e.preventDefault();if(e.repeat)return;keys[e.code]=1;if(e.code==='Space'||e.code==='ShiftLeft'){const x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),y=(keys.KeyS||keys.ArrowDown?1:0);x||y?dash(x,y||-.2):dash()}if(e.code==='KeyE'||e.code==='KeyF')ult();if(e.code==='KeyR')rainGo();if(mode==='evo'&&(e.code==='Space'||e.code==='Enter'))$('evo').click();if(mode==='pick'&&/^Digit[123]$/.test(e.code))$('cards').children[e.code.slice(5)-1]?.click()});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('contextmenu',e=>e.preventDefault());

const snd=(()=>{let c,o,nb,ma,mu,mute=false,wind,lp,beat=0;const ok=()=>c&&!mute&&c.state==='running';
  const nz=(t,f0,f1,v,q=1,type='lowpass',dl=0)=>{if(!ok())return;const s=c.createBufferSource();s.buffer=nb;s.loop=true;const f=c.createBiquadFilter();f.type=type;f.Q.value=q;const a=c.createGain(),n=c.currentTime+dl;f.frequency.setValueAtTime(f0,n);f.frequency.exponentialRampToValueAtTime(f1,n+t);a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.0008,n+t);s.connect(f).connect(a).connect(o);s.start(n,random());s.stop(n+t)};
  const tn=(t,f0,f1,v,type='sine',dl=0)=>{if(!ok())return;const s=c.createOscillator(),a=c.createGain(),n=c.currentTime+dl;s.type=type;s.frequency.setValueAtTime(f0,n);s.frequency.exponentialRampToValueAtTime(f1,n+t);a.gain.setValueAtTime(v,n);a.gain.exponentialRampToValueAtTime(.0008,n+t);s.connect(a).connect(o);s.start(n);s.stop(n+t)};
  return{on(x){if(!c||x){try{c=x||new(window.AudioContext||window.webkitAudioContext)()}catch{return}o=c.createDynamicsCompressor();ma=c.createGain();o.connect(ma).connect(c.destination);mu=null;nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1;
      const s=c.createBufferSource();s.buffer=nb;s.loop=true;lp=c.createBiquadFilter();lp.type='bandpass';lp.frequency.value=260;lp.Q.value=.7;wind=c.createGain();wind.gain.value=0;s.connect(lp).connect(wind).connect(o);s.start()}c.resume?.()},
    tick(dt){if(!c)return;const r=me.p?hypot(me.p.x-storm.x,me.p.z-storm.z):400,k=clamp(1-r/330);wind.gain.value=mute||mode==='title'?0:.1+k*.28+boost*.34;lp.frequency.value=300+k*380+boost*900+sin(time*1.7)*60;
      this.music(c.currentTime+.18)},
    /* 曲：姿が進むほど楽器が増え、祭り囃子から神楽、大合唱へ */
    music(until,force){const n0=c.currentTime;if(!mu){mu={t:n0+.05,i:0};const len=4.2,ir=c.createBuffer(2,c.sampleRate*len,c.sampleRate);for(let k=0;k<2;k++){const d=ir.getChannelData(k);for(let i=0;i<d.length;i++)d[i]=(random()*2-1)*(1-i/d.length)**2.6}
        const cv0=c.createConvolver();cv0.buffer=ir;mu.dry=c.createGain();mu.wet=c.createGain();mu.dry.gain.value=.8;mu.wet.gain.value=.2;mu.bus=c.createGain();mu.bus.gain.value=.95;mu.bus.connect(mu.dry).connect(o);mu.bus.connect(cv0).connect(mu.wet).connect(o);
        mu.ch=c.createGain();mu.ch.gain.value=1;for(const[f,q,v]of[[620,4,1],[1080,6,.55],[2700,7,.16]]){const b=c.createBiquadFilter(),a=c.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;a.gain.value=v*1.6;mu.ch.connect(b).connect(a).connect(mu.bus)}}
      if(mu.t<n0-.5)mu.t=n0+.05;
      const hz=m=>440*2**((m-69)/12),osc=(t,ty,f,v,at0,len,out=mu.bus,det=0)=>{const s=c.createOscillator(),a=c.createGain();s.type=ty;s.frequency.value=f;s.detune.value=det;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+at0);a.gain.setValueAtTime(v,t+max(at0,len*.7));a.gain.linearRampToValueAtTime(0,t+len);s.connect(a).connect(out);s.start(t);s.stop(t+len+.02);return s},
        plk=(t,ty,f,v,len)=>{const s=c.createOscillator(),a=c.createGain();s.type=ty;s.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0006,t+len);s.connect(a).connect(mu.bus);s.start(t);s.stop(t+len)},
        fue=(t,m,len,v)=>{const s=osc(t,'triangle',hz(m),v,.05,len),l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(hz(m)*.012,t+len*.6);l.connect(lg).connect(s.frequency);l.start(t);l.stop(t+len);s.frequency.setValueAtTime(hz(m)*.965,t);s.frequency.linearRampToValueAtTime(hz(m),t+.06);osc(t,'sine',hz(m+12),v*.22,.05,len)},
        koto=(t,m,v)=>{plk(t,'triangle',hz(m),v,1.1);plk(t,'sawtooth',hz(m),v*.16,.22);plk(t,'sine',hz(m)*2,v*.3,.5)},
        bell=(t,f,v,len)=>[1,2.01,2.98,4.17,5.43].forEach((k,i)=>plk(t,'sine',f*k,v/(1+i*.9),len/(1+i*.5))),
        voice=(t,m,len,v)=>{for(const d of[-9,8])osc(t,'sawtooth',hz(m),v,.45,len*1.12,mu.ch,d)},
        drum=(t,v,f=84)=>{const s=c.createOscillator(),a=c.createGain();s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(40,t+.2);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+.26);s.connect(a).connect(mu.bus);s.start(t);s.stop(t+.28)},
        suzu=(t,v)=>{for(let k=0;k<4;k++)plk(t+k*.028,'sine',5200+k*730,v,.28)};
      const MEL=[74,0,77,79,81,0,79,77, 74,0,0,72,69,0,72,0, 74,0,77,79,84,0,81,79, 81,0,0,0,79,77,74,0, 86,0,84,81,79,0,81,0, 77,0,79,81,74,0,0,72, 69,0,72,74,77,0,79,77, 74,0,0,0,0,0,0,0],
        CHD=[[50,57,62,65],[46,58,62,65],[53,57,60,65],[48,55,64,67],[46,58,62,65],[55,58,62,70],[45,57,62,64],[50,57,62,66]];
      while(mu.t<until){const calm=force?.calm??(mode==='story'||mode==='end'),cl=mode==='climb',S=force?.S??(me.clear?5:min(4,me.f)),t=mu.t,i=mu.i++,e=.232,bar=(i>>3)%8,b=i%8,len=e*8,hot=mode==='play'||!!force&&!calm;mu.t+=calm?.3:e;
        if(b===0)mu.wet.gain.setTargetAtTime([.16,.22,.3,.42,.6,.5][S],t,1);const L=(calm?.3:e)*8,m=MEL[i%64],Cd=CHD[bar];
        // 笛：最初から最後まで同じ旋律
        if(m&&(!calm||S===5||bar%2===0)){let q=1;while(q<5&&!MEL[(i+q)%64])q++;fue(t,m,(calm?.3:e)*q*.98,S>3&&!calm?.075:.1);if(S===4&&!calm)osc(t,'triangle',hz(m-12),.05,.08,e*q)}
        // 太鼓
        if(hot){if([0,3,6].includes(b)||(S>1&&b===4))drum(t,(b?.2:.36)+S*.02);if(S>0&&(b===5||b===7))drum(t,.1,190);if(S>3&&b===0&&bar%2===0)drum(t,.6,62)}
        // 琴
        if(S>0&&!calm&&(S<4||b%2===0)){const n=Cd[[0,2,1,3,2,1,3,2][b]]+12;if(b!==1||S>1)koto(t,n,.075)}
        // 弦
        if(S>1&&b===0)for(const n of[Cd[0],Cd[1]])for(const d of[-6,6])osc(t,'sawtooth',hz(n-(n>52?12:0)),.022,.25,L*1.05,mu.bus,d);
        // 神楽鈴
        if(S>2&&!calm&&(b===2||b===6))suzu(t,.013);
        // 合唱
        if((S>2||cl||calm&&S===5)&&b===0){const v=cl?.07:S===3?.05:S===4?.085:.06;for(const n of Cd.slice(1))voice(t,n,L,v);if(S>3){voice(t,Cd[0]-(Cd[0]>52?12:0),L,v);voice(t,Cd[3]+12,L,v*.62)}}
        // 笙と梵鐘
        if(S===4&&b===0){for(const n of[Cd[1]+24,Cd[2]+24,Cd[2]+26,Cd[3]+24])osc(t,'triangle',hz(n),.011,.5,L*1.1);if(bar%4===0){bell(t,73.4,.24,5);bell(t,587,.04,3.5)}}
        if(S===5&&b===0)bell(t,hz(Cd[2]+12),.05,3)}},
    gun(i=0,v=1){nz(.4,2600,90,.42*v);tn(.28,150-i*6,38,.42*v)},gat(e){nz(.06,e?5200:4200,420,.2);tn(.06,e?300:230,62,.2,'triangle')},pip(){if(this.lp>time-.03)return;this.lp=time;nz(.14,2600,200,.24);tn(.12,240,60,.22)},gem(){if(this.lg>time-.035)return;this.gi=time-this.lg<.4?min(15,(this.gi|0)+1):0;this.lg=time;const f=660*1.0595**[0,2,4,7,9,12,14,16,19,21,24,24,24,24,24,24][this.gi];tn(.09,f,f,.07,'triangle')},lvup(){[523,659,784,1047].forEach((f,i)=>tn(.22,f,f,.13,'triangle',i*.06))},evo(){[196,294,392,587,784,1175].forEach((f,i)=>tn(1.1-i*.08,f,f*1.003,.13,'sawtooth',i*.09));nz(1.2,400,6000,.3,1,'bandpass')},zap(){nz(.16,8000,1400,.24,1,'highpass');tn(.16,1400,90,.1,'sawtooth')},fl(){nz(.3,900,300,.16,1,'bandpass')},whip(){nz(.2,700,2600,.14,2,'bandpass')},whis(){tn(.4,700,2100,.045)},ki(){if(this.lk>time-.045)return;this.lk=time;tn(.07,1950,1500,.13,'square');nz(.03,5000,2600,.16,1,'bandpass')},don(){tn(.5,128,44,.75);nz(.16,900,90,.5);tn(.09,300,120,.2,'triangle')},hanabi(b){nz(b?1.3:.6,b?1500:2400,60,b?.6:.32);tn(.4,110,34,b?.5:.25);nz(.7,6000,3000,.07,1,'highpass',.12)},bite(){if(this.lb>time-.05)return;this.lb=time;nz(.07,1500,500,.32);tn(.09,330,110,.3,'square')},suck(){nz(2,200,3800,.6,1.4,'bandpass')},climb(){nz(8,200,2600,.5,1,'bandpass');[98,147,196,247,294,392].forEach((f,i)=>tn(8-i*1.2,f,f*1.5,.06,'sawtooth',i*1.2))},chime(){[2637,3520].forEach((f,i)=>tn(.7,f,f,.05,'sine',i*.09))},tick2(a){tn(.045,a?2100:900,a?1500:420,a?.05:.11,'square')},pop(i){nz(.3,2400,120,.42);tn(.3,170,40,.42);tn(.12,520*1.059**min(i,19),540*1.059**min(i,19),.13,'triangle')},main(g){nz(.7,5200,60,.85);tn(.55,170,24,.85);tn(.16,g?620:380,60,.3,'square')},
    hit(v=1){nz(.18,1500,200,.24*v);tn(.1,240,80,.15*v,'square')},boom(k=1){nz(1.1*k,1100,45,.6);tn(.7*k,95,26,.55)},
    thunder(){nz(.22,7000,900,.75,1,'highpass');nz(2.6,1900,38,.95);tn(1.6,70,24,.6)},rumble(){nz(2.4,240,40,.32,1,'lowpass',.4)},horn(){for(const f of[98,147,196])tn(1.5,f,f*.99,.09,'sawtooth')},warn(){tn(.12,880,860,.09,'square');tn(.12,880,860,.09,'square',.17)},click(g){tn(.09,g?1250:190,g?1800:120,.16,'triangle')},dash(){nz(.8,500,3200,.4,1,'bandpass')},
    burp(k){if(!ok())return;const n=c.currentTime,L=.5+k*.7,s=c.createOscillator(),l=c.createOscillator(),lg=c.createGain(),f=c.createBiquadFilter(),a=c.createGain();s.type="sawtooth";s.frequency.setValueAtTime(120,n);s.frequency.linearRampToValueAtTime(70,n+L*.3);s.frequency.linearRampToValueAtTime(96,n+L*.6);s.frequency.linearRampToValueAtTime(48,n+L);l.frequency.value=27;lg.gain.value=26;l.connect(lg).connect(s.frequency);f.type="lowpass";f.frequency.setValueAtTime(300,n);f.frequency.linearRampToValueAtTime(1100,n+L*.35);f.frequency.linearRampToValueAtTime(240,n+L);f.Q.value=5;a.gain.setValueAtTime(0,n);a.gain.linearRampToValueAtTime(.62,n+.04);a.gain.setValueAtTime(.62,n+L*.75);a.gain.linearRampToValueAtTime(0,n+L);s.connect(f).connect(a).connect(o);s.start(n);l.start(n);s.stop(n+L);l.stop(n+L);nz(L*.8,700,160,.3)},rain(){for(let i=0;i<4;i++)nz(5,3800,2600,.1,.6,"bandpass",i*4)},flip(){mute=!mute;if(ma)ma.gain.value=mute?0:1;$('mute').textContent=mute?'音 切':'音 入'}}})();
$('mute').onclick=()=>snd.flip();



/* ───────── 描画の更新 ───────── */

function instances(dt){for(const k in TY)TY[k].c=0;for(const e of sw){const t=e.t;if(t.c>=t.n)continue;let h,p=0,r=0,s=min(1,.1+e.life*2.5)*(e.pp?1+.75*exp(-(time-e.pp)*8):1);if(e.k==='bird'){h=atan2(me.p.x-e.p.x,me.p.z-e.p.z);r=sin(time*3+e.ph)*.35}else if(e.k==='bal'){h=e.ph}else{h=atan2(me.p.x-e.p.x,me.p.z-e.p.z);r=sin(time*1.7+e.ph)*.22;if(e.k==='kite'&&e.cd<.8)h+=time*14}
    mm.compose(e.p,mq.setFromEuler(me3.set(p,h,r)),ms.set(s,s,s));t.i.setMatrixAt(t.c,mm);if(e.fl>0)cc.setRGB(2.4,2.4,2.4);else if(e.ck){const q=(e.ck<2&&sin(time*22)>0?.6:1)+.18*sin(time*8+e.ph),z=t.ck||[2,1,.3];cc.setRGB(z[0]*q,z[1]*q,z[2]*q)}else if(e.bad){const w=e.g&&e.g.st===1&&sin(time*26)>0;w?cc.setRGB(2,.35,.3):cc.setRGB(.26,.14,.36)}else if(!edible(e))cc.setRGB(1.2,.62,.68);else cc.setRGB(1.15,1.15,1.15);t.i.setColorAt(t.c++,cc)}
  for(const k in TY){const i=TY[k].i;i.count=TY[k].c;i.instanceMatrix.needsUpdate=true;i.instanceColor.needsUpdate=true}
  let n=0,m=0;for(const q of gems){const s=q.m?1.5:.75+min(1.3,q.x*.13);mm.compose(q.p,mq.setFromEuler(me3.set(time*3,time*4+q.x,0)),ms.set(s,s*(q.m?1:1.5),s));if(q.m){if(m<12)mochiI.setMatrixAt(m++,mm)}else if(n<420){gemI.setMatrixAt(n,mm);q.x>5?cc.setRGB(6,4,1):q.x>1.5?cc.setRGB(1.6,5,2.2):cc.setRGB(1,3.6,5);gemI.setColorAt(n++,cc)}}gemI.count=n;mochiI.count=m;gemI.instanceMatrix.needsUpdate=mochiI.instanceMatrix.needsUpdate=true;gemI.instanceColor.needsUpdate=true;
  n=0;for(let i=chunks.length;i--;){const c=chunks[i];c.L-=dt;if(c.L<0){chunks.splice(i,1);continue}c.v.y-=26*dt;c.p.addScaledVector(c.v,dt);c.r.addScaledVector(c.w,dt);mm.compose(c.p,mq.setFromEuler(me3.set(c.r.x,c.r.y,c.r.z)),c.s);if(n<200)chI.setMatrixAt(n++,mm)}chI.count=n;chI.instanceMatrix.needsUpdate=true;
  n=0;if(mode!=='title')for(const b of me.bl||[]){mm.makeBasis(t1.copy(side()).multiplyScalar(cos(b.an)).add(t4.set(0,sin(b.an),0)),fwd(),t2.copy(side()).multiplyScalar(-sin(b.an)).add(t3.set(0,cos(b.an),0)));mm.scale(ms.set(b.s,b.s,b.s));mm.setPosition(b.p);if(n<24)bladeI.setMatrixAt(n++,mm)}let w0=0;for(const q of waves)if(w0<40){t1.copy(q.d);t2.crossVectors(t1,UP).normalize();mm.makeBasis(t1,t4.crossVectors(t2,t1),t2);const z=q.s*(.6+q.t*1.9)*(1-max(0,q.t-.6)*4.5);mm.scale(ms.set(z,z,z));mm.setPosition(q.p);waveI.setMatrixAt(w0++,mm)}bladeI.count=n;waveI.count=w0;waveI.instanceMatrix.needsUpdate=true;
  w0=0;for(const q of drums)if(w0<12){const z=min(1,q.t*9)*(q.hit?1+.45*exp(-(q.t-.2)*12):1)*(q.t>.45?(.62-q.t)/.17:1);if(!q.e.dead)q.p.set(q.e.p.x,q.e.p.y+(q.e.K?q.e.K.R+20:24),q.e.p.z);mm.compose(q.p,mq.setFromEuler(me3.set(.25,atan2(me.p.x-q.p.x,me.p.z-q.p.z),0)),ms.set(z,z,z));drumI.setMatrixAt(w0++,mm)}drumI.count=w0;drumI.instanceMatrix.needsUpdate=true;bladeI.instanceMatrix.needsUpdate=true;
  n=0;for(const q of pins)if(n<12){mm.compose(q.p,mq.setFromEuler(me3.set(-1.15,me.h,time*16)),ms.set(q.s,q.s,q.s));pinI.setMatrixAt(n++,mm)}pinI.count=n;pinI.instanceMatrix.needsUpdate=true;if(!['play','pick'].includes(mode))for(const k of kids)k.visible=false}
function camera(dt){const pt=W<H,o=me.o;if(mode==='evo'){const a=me.h+.75+sin(evT*.5)*.5,z=o.dragon?1.35:1,d=o.R*(o.dragon?9.5:8.5)*z+5,L=me.p.clone().addScaledVector(fwd(),-o.R*(o.dragon?1:2.4));cam.position.set(L.x+sin(a)*d,L.y+o.R*(1.3+.6*sin(evT*.4)),L.z+cos(a)*d);cam.position.y=max(cam.position.y,hgt(cam.position.x,cam.position.z)+4);cam.lookAt(L.x+(pt?0:cos(a)*d*.28),L.y-(pt?d*.3:0),L.z-(pt?0:sin(a)*d*.28));cam.fov=pt?64:46;cam.updateProjectionMatrix();return}if(me.home){const a=.62+sin(time*.1)*.09,L=home.position,d=pt?50:44;cam.position.set(L.x+5+sin(a)*d,6.5,L.z+4+cos(a)*d);cam.lookAt(L.x+(pt?-1.5:9),pt?(mode==='title'?11.5:10):19,L.z);cam.fov=pt?74:52;cam.updateProjectionMatrix();me.B=o.B;return}if(mode==='title'||mode==='story'||mode==='end'){const a=me.h+PI-.95+sin(time*.13)*.25,d=o.dragon?130:pt?30:26;const q=me.p.clone().addScaledVector(fwd(),-o.L*.42);cam.position.set(q.x+sin(a)*d,q.y+(o.dragon?26:5),q.z+cos(a)*d);cam.lookAt(q.x,q.y+(pt?(mode==='title'?-1:o.dragon?-34:-9):0),q.z);cam.position.y=max(cam.position.y,hgt(cam.position.x,cam.position.z)+8);cam.fov=pt?70:50;cam.updateProjectionMatrix();me.B=o.B;return}
  if(mode==='climb'){const a=atan2(me.p.x-storm.x,me.p.z-storm.z)+.55;const q=V(storm.x+sin(a)*me.rr,me.p.y-20,storm.z+cos(a)*me.rr);cam.position.lerp(q,1-exp(-dt*5)).add(rv(shake*.4));cam.lookAt(storm.x+(me.p.x-storm.x)*.75,me.p.y-6,storm.z+(me.p.z-storm.z)*.75);cam.fov=pt?74:54;cam.updateProjectionMatrix();return}
  me.B=mix(me.B||o.B,o.B*(1+.12*(st.bl0||0)),1-exp(-dt*3));const f=fwd(),B=me.B*(pt?1:.84)+boost*17-kick*2,k=1-exp(-dt*(st.dash>0?4.2:6));camYaw=wrap(camYaw+(me.coil>0?0:wrap(me.h-camYaw)*k));me.cp=(me.cp||0)+((me.pa*.72)-(me.cp||0))*k;
  camF.set(sin(camYaw)*cos(me.cp),sin(me.cp),cos(camYaw)*cos(me.cp));const hh=B*(me.f>3?(pt?.46:.38):pt?.36:.3);camP.copy(me.p).addScaledVector(camF,-B);camP.y+=hh;
  const ly=camYaw+(me.coil>0?0:wrap(me.h-camYaw)*.32),lp=me.cp-(pt?.05:.07)-(me.f>3?.07:0);cam.position.copy(camP).add(V(sin(time*71),sin(time*83),sin(time*67)).multiplyScalar(shake*.45+boost*.15));cam.position.y=max(cam.position.y,hgt(cam.position.x,cam.position.z)+9);camL.set(sin(ly)*cos(lp),sin(lp),cos(ly)*cos(lp));cam.lookAt(cam.position.clone().add(camL));cam.rotateZ(-me.roll*(me.coil>0?0:.38)+sin(time*61)*shake*.01);cam.fov=(pt?80:62)+boost*20+kick*2.5;cam.updateProjectionMatrix()}
const pj=V();function proj(p){pj.copy(p).project(cam);const b=pj.z>1;return{x:(pj.x*.5+.5)*W*(b?-1:1)+(b?W:0),y:(.5-pj.y*.5)*H,b,off:b||abs(pj.x)>.96||abs(pj.y)>.96}}
const F='"Zen Kaku Gothic New","Hiragino Sans",sans-serif';
function txt(t,x,y,s,c='#fff3e2',al='left',w=700){g.font=`${w} ${s}px ${F}`;g.textAlign=al;g.lineWidth=3.5;g.strokeStyle='rgba(14,42,68,.75)';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)}
const bar=(x,y,w,h,k,c)=>{g.fillStyle='rgba(14,42,68,.68)';g.fillRect(x-1.5,y-1.5,w+3,h+3);g.fillStyle=c;g.fillRect(x,y,w*clamp(k),h)};
function hudDraw(){g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(mode!=='play'&&mode!=='pick')return;const land=W>H,c=CH[st.ch];
  bar(0,0,W,7,st.xp/st.need,'#8ff0ff');txt('Lv '+st.lv,14,31,19,'#fff3e2','left',900);txt(me.o.name,72,31,15,'#ffd27a');txt('体力',14,53,13);bar(48,43,min(150,W*.36),10,st.hp/maxHp(),st.hp<maxHp()*.35?'#ff4b3e':'#8fd6b0');
  txt(st.eat.toLocaleString()+' 体',W-64,34,20,'#fff3e2','right',900);if(c.d<1e8&&!st.done){const r=max(0,c.d-st.ct);txt(r>0?`${c.n}　あと${Math.ceil(r)}`:'大きい敵を食べろ',W-64,54,13,'#e6d2dc','right')}
  let x=14;const chip=(id,P,l,col,pr)=>{const lt=max(FL[id]??-9,TL[id]?.n?TL[id].t:-9),q=clamp(1-(time-(FL[id]??-9))/.7),y=78;if(pr!==undefined){g.strokeStyle='rgba(14,42,68,.7)';g.lineWidth=4;g.beginPath();g.arc(x+12,y,14.5,0,7);g.stroke();g.strokeStyle='#ffe27a';g.beginPath();g.arc(x+12,y,14.5,-PI/2,-PI/2+pr*2*PI);g.stroke()}g.fillStyle=q>0?'#fff':l>5?'#ffd23e':col;g.beginPath();g.arc(x+12,y,12.5+q*7,0,7);g.fill();g.font=`900 ${14+q*7}px ${F}`;g.textAlign='center';g.fillStyle=q>0||l>5?'#8a2a10':'#fff3e2';g.fillText(P[id].k,x+12,y+5+q*2);txt(l>5?'極':l,x+24,y+17,11,'#fff3e2','center');if(time-lt<1.1&&(!NL||(TL[id]?.n||0)>(TL[NL.id]?.n||0)))NL={id,x,t:l>5?WP[id].e[0]:P[id].n};x+=33};let NL=null;
  const nd=q=>max(2,Math.round(q*.88**lvP('taiko')));for(const k in st.w)chip(k,WP,st.w[k],'#a8302a',k==='kami'?st.ec/nd(st.w[k]>5?4:7):k==='hana'?st.eh/nd(st.w[k]>5?7:9):undefined);
  {const n=me.f<3?FORM[me.f+1]:null,t=n?`あと ${max(1,n.lv-st.lv)}レベルで${n.name}`:me.f===3?'滝をのぼると竜になる':'';if(NL){const k=TL[NL.id],n=k&&time-k.t<1.1?k.n:0;txt(NL.t+'！'+(n?` ${n}体 焼いた`:''),14,118,n?18:15,'#ffe27a','left',900)}else if(t&&talkT<=0)txt(t,14,116,13,'#fff3e2')}
  const b=ships.find(s=>s.k==='boss'&&!s.die&&!s.eat);if(b){const w=min(W-28,420),bx=(W-w)/2,y=land?22:116;txt('雷さま',bx,y,15,'#ffb0a0','left',900);b.lh=max(b.hp,(b.lh??b.hp)-b.mx*.0025);bar(bx,y+6,w,10,b.lh/b.mx,'#fff');g.fillStyle='#ff5a4c';g.fillRect(bx,y+6,w*clamp(b.hp/b.mx),10)}
  for(const s of ships){if(s.die)continue;const q=proj(s.p),d=s.p.distanceTo(me.p);if(!q.off&&s!==b&&!s.ck){const Y=q.y-s.K.R*950/max(60,d)*(H/844)-12;s.lh=max(s.hp,(s.lh??s.hp)-s.mx*.006);bar(q.x-36,Y,72,8,s.lh/s.mx,'#fff');g.fillStyle='#ff5a4c';g.fillRect(q.x-36,Y,72*clamp(s.hp/s.mx),8)};if(s.warn>0&&!s.ck&&!s.eat){const X=q.off?W/2:q.x,Y=q.off?H*.24:q.y;if(!q.off){g.strokeStyle='#ff4b3e';g.lineWidth=4;g.beginPath();g.arc(X,Y,20+s.warn*46,0,7);g.stroke()}txt('来る！',X,Y-(q.off?0:34+s.warn*20),16,'#ff6a5a','center',900)}}
  if(!me.die&&st.dash<=0){let b=null,bs=1e9;for(const e of sw)if(!e.dead&&edible(e)){const d=e.p.distanceTo(me.p);if(d<105+me.f*16&&d>12){const q=d*(e.ck?.75:1);if(q<bs){const p=proj(e.p);if(!p.off){bs=q;b=p}}}}for(const s of ships)if(s.ck&&!s.eat){const p=proj(s.p);if(!p.off)b=p,b.z=1}if(b){const z=b.z?34+sin(time*8)*5:15;g.strokeStyle=b.z?'#ffd23e':'rgba(255,226,122,.85)';g.lineWidth=b.z?4:2.5;g.beginPath();for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(b.x+u*z,b.y+v*z*.4);g.lineTo(b.x+u*z,b.y+v*z);g.lineTo(b.x+u*z*.4,b.y+v*z)}g.stroke();if(b.z)txt('食べて！',b.x,b.y-z-8,20,'#ffd23e','center',900)}}
  const wy=$('msg').style.opacity==='1'?.5:.34;for(const q of schools){if(!q.bad||!sw.some(e=>e.g===q&&!e.ck&&!e.dead))continue;const p=proj(q.c),d=q.c.distanceTo(me.p);if(d>270||p.b)continue;const z=clamp(q.r*1.25*H*.55/max(d,40),26,150),hot=q.st===1,X=clamp(p.x,34,W-34),Y=clamp(p.y,130,H*.7);
    g.lineWidth=hot?6:3;g.strokeStyle=hot?'#ff3a2a':'#c98aff';g.beginPath();g.arc(X,Y,z*(hot?1+.5*clamp(q.bt/1.15):1),0,7);g.stroke();
    if(!hot){g.lineWidth=5;const k=9;g.beginPath();g.moveTo(X-k,Y-z-16-k);g.lineTo(X+k,Y-z-16+k);g.moveTo(X+k,Y-z-16-k);g.lineTo(X-k,Y-z-16+k);g.stroke()}
    else{const c=X>W/2?-1:1,u=(time*2)%1;txt('横にはじけ！',W/2,H*wy,26,'#ff5a4a','center',900);g.fillStyle='#fff';for(let i=0;i<3;i++){g.globalAlpha=clamp(1-abs(u*3-i)*.7,.25,1);const x=W/2+c*(20+i*26),y=H*wy+30;g.beginPath();g.moveTo(x+c*13,y);g.lineTo(x-c*7,y-12);g.lineTo(x-c*7,y+12);g.fill()}g.globalAlpha=1}}
  for(const m of marks){const p=proj(m.p),z=1-m.t/m.L;if(p.b)continue;g.strokeStyle='#ffe23e';g.lineWidth=5;g.beginPath();g.ellipse(p.x,p.y,34+z*60,20+z*36,0,0,7);g.stroke();txt('雷！',p.x,p.y-30-z*30,20,'#ffe23e','center',900);if(m===marks[0])txt('輪から離れろ',W/2,H*(wy-.04),20,'#ffe23e','center',900)}
  for(const q of stamps){const p=proj(q.p);if(p.b||p.x<-10||p.x>W+10||p.y<100)continue;const a=q.t,z=(q.done?34:23)*(1+1.1*exp(-a*17))*(a>.45?(.62-a)/.17:1);g.save();g.translate(p.x,p.y-(q.done?16:8)-a*16);g.rotate(q.r);g.globalAlpha=q.done?1:.86;g.fillStyle=q.done?'#d2281e':'#fff6e2';g.fillRect(-z/2,-z/2,z,z);g.strokeStyle=q.done?'#fff6e2':'#d2281e';g.lineWidth=2;g.strokeRect(-z/2+3,-z/2+3,z-6,z-6);g.font=`900 ${z*.62}px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=q.done?'#fff6e2':'#d2281e';g.fillText(KJ[q.k],0,z*.03);g.textBaseline='alphabetic';g.restore()}
  for(const q of nums){const p=proj(q.p);if(p.b||p.x<-20||p.x>W+20||p.y>H*.86||p.y<110)continue;g.globalAlpha=clamp((.9-q.a)*3);txt(q.t,clamp(p.x+q.dx,40,W-40),p.y-q.a*40,q.s*(1+.5*exp(-q.a*14)),q.c,'center',900);g.globalAlpha=1}
  if(st.combo>9&&st.cbt>0&&talkT<=0){g.globalAlpha=min(1,st.cbt);txt(st.combo+' 連続',W-14,land?104:(b?158:122),20+min(14,st.combo*.08),'#ff8a4c','right',900);g.globalAlpha=1}
  if(stick&&stick.m>9){g.strokeStyle='rgba(255,243,226,.45)';g.lineWidth=2;g.beginPath();g.arc(stick.x,stick.y,46,0,7);g.stroke();g.fillStyle='rgba(255,243,226,.55)';g.beginPath();g.arc(stick.x+inp.x*46,stick.y-inp.y*46,18,0,7);g.fill()}
  const rp=(st.rg||0)/rNeed();$('bR').classList.toggle('full',rp>=1);$('bR').style.setProperty('--p',rp*100+'%');const bp=st.bl/cap0();$('bZ').classList.toggle('full',bp>=1);$('bZ').style.setProperty('--p',bp*100+'%');$('bZ').style.opacity=bp<.25&&st.ul<=0?.55:1;$('bZ').textContent=bp>=1?'大げっぷ':'げっぷ';if(light0()&&!me.die){const p=proj(me.p),z=clamp(st.lt0/7);txt('すっきり！',p.x,p.y+58,17,'#c8ffd8','center',900);bar(p.x-32,p.y+65,64,5,z,'#9af0b8')}}

/* ───────── ループ ───────── */
let last=0,fa=0,fn=0;
function render(){skin();const hv=mode!=='evo';for(const k in TY)TY[k].i.visible=hv;for(const q of ships)q.grp.visible=hv;gemI.visible=bladeI.visible=waveI.visible=drumI.visible=pinI.visible=chI.visible=hv;if(!hv)for(const k of kids)k.visible=false;if(mode==='pick')demos();home.visible=hypot(me.p.x-HX(),me.p.z-HZ)<1500;gnd.position.set(Math.round(cam.position.x/35)*35,0,Math.round(cam.position.z/35)*35);mOut.uniforms.memo.value+=((me.memo&&mode==='story'?.8:0)-mOut.uniforms.memo.value)*.08;NEAR.value=mode==='play'||mode==='pick'?cam.position.distanceTo(me.p):.3;sun.position.copy(me.p).addScaledVector(SUN,200);sun.target.position.copy(me.p).addScaledVector(fwd(),-20);sun.target.updateMatrixWorld();U.camP.value=cam.position;const o=mOut.uniforms;o.hurt.value=hurt;o.boost.value=boost*.6+(0);o.white.value=white;mCloud.uniforms.fr.value=(mCloud.uniforms.fr.value+1)%8;fillP();draw();hudDraw()}
function advance(dt){if(mode==='evo'){evT+=dt;time+=dt;U.time.value=time;stepP(dt);white*=exp(-dt*3);shake*=exp(-dt*5);kick=boost=0;me.mo=max(0,sin(evT*2.2))*.5;me.roll*=1-dt*3;me.pa*=1-dt*3;if(random()<dt*26&&me.sp0)spark(pickOne(me.sp0).clone(),rv(7),1,me.f===4?[1.5,7,6]:[8,5,1.6]);camera(dt);return}if(mode==='pick'){camera(0);return}if(stop>0){stop-=dt;camera(dt);return}if(slow>0){slow-=dt;dt*=.35}for(let r=dt;r>1e-5;r-=1/60)step(min(r,1/60));camera(dt);instances(dt)}
function loop(t){requestAnimationFrame(loop);if(document.hidden||window.__stop){last=t;return}const real=(t-last)/1000,dt=min(real,.05);last=t;advance(dt);snd.tick(dt);render();if(real<.2){fa+=real;if(++fn>=45){const f=fa/fn;if(f>.026&&Q>0){Q=max(0,Q-.25);size()}fa=fn=0}}}
document.addEventListener('visibilitychange',()=>{last=performance.now()});
size();st=fresh();initMe();setForm(0);me.home=1;me.wet=1;skyTo(5,9);storm.set(120,0,430);mode='title';$('best').textContent=best?`自己最高 ${best.toLocaleString()}点`:'';
if(location.hash==='#test')window.__g={step,advance,render,begin,retry,inp,dash,ult,rainGo,evoShow,size,pickT,formUp,startCh,cam,snd,setForm,U,x:{schools:()=>schools,waves:()=>waves,stamps:()=>stamps,drums:()=>drums,kf:()=>kf},get s(){return{mode,me,st,sw,ships,eb,storm,shots,kf,drums,TL,marks,parts:P.length,time}}};
advance(.02);render();$('start').disabled=false;$('start').textContent='空へ';last=performance.now();requestAnimationFrame(loop);
