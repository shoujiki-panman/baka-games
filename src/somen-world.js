import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {at,mk,ground,END,LAST,TUN,WY} from './somen-course.js';
export const NOISE=`
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
export const U={uT:{value:0},uHead:{value:new T.Vector4()},uDap:{value:1},uFire:{value:new T.Color(0,0,0)},uFdir:{value:new T.Vector3(0,.5,-1)},uGlow:{value:0}};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const inject=(m,vs,fs)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);for(const [a,b] of vs)s.vertexShader=s.vertexShader.replace(a,b);for(const [a,b] of fs)s.fragmentShader=s.fragmentShader.replace(a,b)};const key=JSON.stringify([vs,fs]);m.customProgramCacheKey=()=>key;return m};
const V=(x,y,z)=>new T.Vector3(x,y,z);

/* ---------- three times of day ---------- */
export const DAY=[
 {top:'#5f9f78',mid:'#a9cf9a',hor:'#e9f3c4',sun:'#fff0c0',dir:V(-.42,.72,-.62).normalize(),fog:'#9cc48c',den:.0062,li:4.2,hemi:['#d8f0c0','#3a5a26',.7],exp:.7,ei:.42,cloud:.15,star:0},
 {top:'#274a8c',mid:'#c0688f',hor:'#ffa85c',sun:'#ffb468',dir:V(.16,.17,-1).normalize(),fog:'#d98d78',den:.0052,li:5.6,hemi:['#93a4e6','#7a4038',1.0],exp:.8,ei:.5,cloud:1,star:0},
 {top:'#04061a',mid:'#101a48',hor:'#3a3f86',sun:'#a8bcff',dir:V(-.4,.62,-.7).normalize(),fog:'#151c48',den:.0068,li:1.7,hemi:['#6a7ad0','#1a1430',1.0],exp:1.1,ei:.8,cloud:.45,star:1}];
export const skyU={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},sun:{value:new T.Color()},dir:{value:V(0,1,0)},cl:{value:0},st:{value:0},uT:U.uT};
const skyMat=()=>new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
 fragmentShader:NOISE+`varying vec3 d;uniform vec3 top,mid,hor,sun,dir;uniform float cl,st,uT;
 void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,mid,smoothstep(-.02,.28,y));c=mix(c,top,smoothstep(.18,.85,y));c=mix(c,hor*.55,smoothstep(0.,-.5,y));
 float m=max(dot(v,dir),0.);
 if(y>.01){vec2 p=v.xz/(y+.12);float n=fb(p*1.3+uT*.012),n2=fb(p*3.1-uT*.01+n);float k=smoothstep(.42,.8,n*.65+n2*.4)*cl*smoothstep(.01,.2,y);
  vec3 lit=mix(mid*.75,sun*1.25,smoothstep(.0,.75,m)*.8+.15);c=mix(c,lit,k*.85);}
 c+=sun*(pow(m,900.)*22.*(1.-st*.75)+pow(m,40.)*.5+pow(m,7.)*.28);
 if(st>.5){vec2 g=v.xz/(abs(y)+.25)*95.;float r=h12(floor(g));c+=step(.985,r)*smoothstep(.45,.0,length(fract(g)-.5))*(.6+.6*sin(uT*3.+r*90.))*smoothstep(.02,.3,y);}
 gl_FragColor=vec4(c,1.);}`});

/* ---------- materials ---------- */
const bambooFS=(inner)=>`
 {float a=vC.x,s=vC.y;float seg=floor(s/26.),fs=mod(s,26.);float nd=min(fs,26.-fs);
 float fib=vn(vec2(a*70.,s*.35+seg*9.))*.6+vn(vec2(a*190.,s*.9))*.4;float bl=fb(vec2(a*2.+seg*3.,s*.23));
 ${inner?`vec3 c=mix(vec3(.70,.66,.34),vec3(.90,.85,.55),fib);c=mix(c,vec3(.55,.62,.25),bl*.45);c*=1.-.35*smoothstep(.55,.0,nd)*(.6+.4*fib);
 float dp=smoothstep(.38,.62,fb(vec2(a*1.3+3.,s*.42)+vec2(uT*.05)));c*=mix(1.,.42+dp*.9,uDap);`
 :`vec3 c=mix(vec3(.13,.30,.07),vec3(.34,.50,.13),bl);c*=.8+.35*fib;c=mix(c,vec3(.62,.60,.30),smoothstep(.62,.85,fb(vec2(a+5.,s*.11)))*.6);
 c=mix(c,vec3(.78,.84,.68),smoothstep(1.3,.25,nd)*.65);c*=1.-.75*smoothstep(.16,.03,nd);`}
 diffuseColor.rgb=c;rgh=${inner?'mix(.22,.5,fib)':'.32+.25*bl'};}`;
const bamboo=inner=>inject(new T.MeshStandardMaterial({side:T.DoubleSide,envMapIntensity:.8}),
 [['#include <common>','#include <common>\nattribute vec2 aC;varying vec2 vC;'],['#include <begin_vertex>','#include <begin_vertex>\nvC=aC;']],
 [['#include <common>','#include <common>\nvarying vec2 vC;uniform float uT,uDap;float rgh;'+NOISE],['#include <color_fragment>',bambooFS(inner)],['#include <roughnessmap_fragment>','float roughnessFactor=rgh;']]);
const water=inject(new T.MeshPhysicalMaterial({color:'#fff',roughness:.06,metalness:0,ior:1.33,envMapIntensity:1.5,side:T.DoubleSide,transparent:true,specularIntensity:1}),
 [['#include <common>','#include <common>\nattribute vec2 aC;attribute vec3 aR;varying vec2 vC;varying vec3 vR,vF;uniform float uT;uniform vec4 uHead;'+NOISE],
  ['#include <begin_vertex>',`#include <begin_vertex>
  vC=aC;vR=normalize(normalMatrix*aR);vF=normalize(normalMatrix*cross(normal,aR));
  float fl=aC.y-uT*26.;float w=(fb(vec2(aC.x*2.,fl*.55))-.5)*.16+(fb(vec2(aC.x*5.,fl*1.7))-.5)*.06;
  float ds=aC.y-uHead.x,dx=aC.x-uHead.y;w+=uHead.w*(.17*exp(-dx*dx*16.-pow(ds-.55,2.)*2.2)-.1*exp(-dx*dx*10.)*smoothstep(-9.,-.5,ds)*step(ds,.3));
  w+=.10*pow(abs(aC.x)/.87,4.);transformed+=normal*w;`]],
 [['#include <common>','#include <common>\nvarying vec2 vC;varying vec3 vR,vF;uniform float uT,uDap;uniform vec4 uHead;uniform vec3 uFire,uFdir;float foam;vec2 gn;'+NOISE],
  ['#include <color_fragment>',`
  {float x=vC.x,s=vC.y,fl=s-uT*26.;vec2 e=vec2(.05,0.);
  vec2 a=vec2(x*5.,fl*1.25),b=vec2(x*13.+uT,fl*3.1+uT*6.);
  float n0=fb(a),m0=fb(b);gn=vec2(fb(a+e.xy)-n0,fb(a+e.yx)-n0)*4.5+vec2(fb(b+e.xy)-m0,fb(b+e.yx)-m0)*2.;
  float ph=x+gn.x*.10,sh=s+gn.y*.2;float seg=floor(sh/26.),fs=mod(sh,26.),nd=min(fs,26.-fs);
  float fib=vn(vec2(ph*62.,sh*.35+seg*9.));vec3 c=mix(vec3(.50,.56,.26),vec3(.80,.80,.50),fib*.7+.15);c*=1.-.45*smoothstep(.5,.0,nd);
  float dp=smoothstep(.38,.62,fb(vec2(x*1.3+3.,s*.42)+vec2(uT*.05)));c*=mix(1.,.42+dp*.9,uDap);
  float ca=1.-abs(2.*fb(vec2(x*5.,fl*.8+n0*2.5))-1.);c*=.8+.55*pow(ca,7.);c=mix(c,vec3(.12,.50,.52)*(.55+c*.6),.68)*.8;
  float ed=smoothstep(.70,.87,abs(x)+(n0-.5)*.16);float st=smoothstep(.70,.9,fb(vec2(x*8.,fl*.42)))*.5;
  float ds=uHead.x-s,dx=abs(x-uHead.y);float wk=step(0.,ds)*exp(-ds*.13)*smoothstep(.16,.0,abs(dx-.1-ds*.045))*uHead.w;float bow=exp(-pow(dx,2.)*22.-pow(ds+.35,2.)*5.)*uHead.w;
  foam=clamp((ed*.8+st+wk*1.1+bow*1.1)*smoothstep(.22,.72,fb(vec2(x*19.,fl*4.6))+.12),0.,1.);foam=max(foam,smoothstep(${(END-8).toFixed(1)},${(END+25).toFixed(1)},s)*.75*smoothstep(.3,.6,m0));
  diffuseColor.rgb=mix(c,vec3(.96,1.,1.),foam);diffuseColor.a=1.;}`],
  ['#include <roughnessmap_fragment>','float roughnessFactor=mix(.09,.6,foam);'],
  ['#include <normal_fragment_maps>','normal=normalize(normal-vR*gn.x*.55-vF*gn.y*.38);'],
  ['#include <emissivemap_fragment>','{vec3 rr=reflect(-normalize(vViewPosition),normal);vec3 fd=normalize((viewMatrix*vec4(uFdir,0.)).xyz);totalEmissiveRadiance+=uFire*(pow(max(dot(rr,fd),0.),9.)*1.6+.05);}']]);
export {water};export const lacquer=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.28,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.2,...o});

export function build(R,scene,lite){
 const W={},f=mk(),g=V(0,0,0),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=V(0,0,0),sc=V(1,1,1),col=new T.Color();
 W.sky=new T.Mesh(new T.SphereGeometry(400,40,24),skyMat());W.sky.frustumCulled=false;W.sky.renderOrder=-5;scene.add(W.sky);
 const setSky=d=>{for(const k of ['top','mid','hor','sun'])skyU[k].value.set(d[k]);skyU.dir.value.copy(d.dir);skyU.cl.value=d.cloud;skyU.st.value=d.star};
 const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(50,40,24),W.sky.material));
 const envs=DAY.map(d=>{setSky(d);return pm.fromScene(es,.01).texture});
 const sun=W.sun=new T.DirectionalLight('#fff',4),hemi=W.hemi=new T.HemisphereLight('#fff','#444',1);
 sun.castShadow=true;sun.shadow.mapSize.set(lite?1024:2048,lite?1024:2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:90});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun,sun.target,hemi);
 scene.fog=new T.FogExp2('#fff',.01);
 W.phase=-1;W.groups=[0,1,2].map(()=>{const o=new T.Group();scene.add(o);return o});
 W.day=i=>{if(i===W.phase)return;W.phase=i;const d=DAY[i];setSky(d);scene.environment=envs[i];W.ei=scene.environmentIntensity=d.ei;water.envMap=envs[i];water.envMapIntensity=W.we=[1.25,1.5,1.7][i];water.needsUpdate=true;sun.color.set(d.sun);W.li=d.li;hemi.color.set(d.hemi[0]);hemi.groundColor.set(d.hemi[1]);W.hi=d.hemi[2];scene.fog.color.set(d.fog);W.den=d.den;W.exp=d.exp;U.uDap.value=i?0:1;W.groups.forEach((o,k)=>o.visible=k===i)};

 /* slide: inner skin, outer skin, rims, water */
 const sweep=(s0,s1,prof,mat,step=1)=>{const n=prof.length,pos=[],nor=[],ac=[],ar=[],ix=[];let r=0;
  for(let s=s0;s<=s1;s+=step,r++){at(s,f);for(const [x,y,nx,ny,a] of prof){pos.push(f.p.x+f.r.x*x+f.u.x*y,f.p.y+f.r.y*x+f.u.y*y,f.p.z+f.r.z*x+f.u.z*y);nor.push(f.r.x*nx+f.u.x*ny,f.r.y*nx+f.u.y*ny,f.r.z*nx+f.u.z*ny);ac.push(a,s);ar.push(f.r.x,f.r.y,f.r.z)}
   if(r)for(let i=0;i<n-1;i++){const a=(r-1)*n+i,b=r*n+i;ix.push(a,a+1,b,b,a+1,b+1)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('aC',new T.Float32BufferAttribute(ac,2));G.setAttribute('aR',new T.Float32BufferAttribute(ar,3));G.setIndex(ix);G.computeBoundingSphere();const M=new T.Mesh(G,mat);M.receiveShadow=true;scene.add(M);return M};
 const arc=(r,a0,a1,n,s)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[Math.sin(a)*r,-Math.cos(a)*r,-Math.sin(a)*s,Math.cos(a)*s,a]});
 const mi=bamboo(1),mo=bamboo(0),hp=Math.PI/2,CH=80;
 for(let s=0;s<END;s+=CH){const b=Math.min(END,s+CH);sweep(s,b,arc(1,-hp,hp,16,1),mi);sweep(s,b,arc(1.13,-hp,hp,14,-1),mo);
  sweep(s,b,[[-1.13,0,0,1,1.7],[-1,0,0,1,1.72]],mi);sweep(s,b,[[1,0,0,1,1.7],[1.13,0,0,1,1.72]],mi)}
 const wp=Array.from({length:15},(_,i)=>{const x=-.868+1.736*i/14;return[x,WY,0,1,x]});for(let s=0;s<LAST;s+=CH)sweep(s,Math.min(LAST,s+CH),wp,water,.5);
 for(const [a,b] of TUN){sweep(a,b,arc(1,hp,3*hp,16,1).concat(),mi).castShadow=true;sweep(a,b,arc(1.13,hp,3*hp,16,-1),mo)}
 /* props under the slide: crossed poles tied with rope */
 {const pole=new T.CylinderGeometry(.16,.2,1,8),pm=new T.MeshStandardMaterial({color:'#6f7a35',roughness:.6}),list=[];
  for(let s=30;s<END;s+=39){if((s>1015&&s<1130)||(s>1630&&s<1735))continue;at(s,f);ground(s,g);for(const k of [-1,1]){const a=f.p.clone().add(V(k*-1.0,.5,0).applyQuaternion(f.q)),b=V(f.p.x+k*4,g.y-3,f.p.z);list.push([a,b])}}
  const I=new T.InstancedMesh(pole,pm,list.length);list.forEach(([a,b],i)=>{const d=b.clone().sub(a),l=d.length();m4.compose(a.clone().addScaledVector(d,.5),q.setFromUnitVectors(V(0,-1,0),d.normalize()),sc.set(1,l,1));I.setMatrixAt(i,m4)});I.frustumCulled=false;scene.add(I)}

 /* ground that follows the slide */
 const gm=inject(new T.MeshStandardMaterial({roughness:1,envMapIntensity:.4}),[['#include <common>','#include <common>\nvarying vec3 wP;'],['#include <begin_vertex>','#include <begin_vertex>\nwP=position;']],
  [['#include <common>','#include <common>\nvarying vec3 wP;uniform float uDap;'+NOISE],['#include <color_fragment>','{float n=fb(wP.xz*.12),m=fb(wP.xz*.9);vec3 c=mix(vec3(.10,.17,.04),vec3(.30,.37,.10),n);c=mix(c,vec3(.24,.17,.09),smoothstep(.5,.75,fb(wP.xz*.05+9.)));c*=.55+.8*m;c*=mix(1.,.5+1.1*smoothstep(.42,.62,fb(wP.xz*.07)),uDap);diffuseColor.rgb=c;}']]);
 {const n=26,pos=[],ix=[];let r=0;for(let s=-60;s<LAST+58;s+=8,r++){ground(s,g);const gx=g.x,gy=g.y,gz=g.z-(s<0?-s*-1:0);for(let i=0;i<=n;i++){const x=(i/n-.5)*340;pos.push(gx+x,gy+Math.sin(x*.05+s*.02)*3+Math.sin(x*.13-s*.05)*1.5+Math.pow(Math.abs(x)/60,2)*3.5,g.z+(s<0?-s:0))}if(r)for(let i=0;i<n;i++){const a=(r-1)*(n+1)+i,b=a+n+1;ix.push(a,a+1,b,b,a+1,b+1)}}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setIndex(ix);G.computeVertexNormals();const M=new T.Mesh(G,gm);M.frustumCulled=false;scene.add(M)}
 // scatter helper: n copies between two points of the course, kept off the slide
 const scatter=(geo,mat,n,s0,s1,grp,fn)=>{const B=Math.max(1,Math.round((s1-s0)/170)),per=Math.ceil(n/B);for(let b=0;b<B;b++){const I=new T.InstancedMesh(geo,mat,per);for(let i=0;i<per;i++){const s=s0+(s1-s0)*(b+rnd())/B;ground(s,g);at(s,f);const o=fn(s,g,f);v.set(...o.p);e.set(...(o.r||[0,rnd()*6.3,0]));sc.set(...(o.s||[1,1,1]));m4.compose(v,q.setFromEuler(e),sc);I.setMatrixAt(i,m4);if(o.c)I.setColorAt(i,col.set(o.c))}I.computeBoundingSphere();I.castShadow=false;W.groups[grp].add(I)}};
 const side=(a,b)=>(rnd()<.5?-1:1)*(a+(b-a)*rnd()), pick=a=>a[rnd()*a.length|0];

 /* 1. bamboo grove */
 {const n=22,G=new T.CylinderGeometry(1,1.06,1,14,n,true),c=[];const p=G.attributes.position;for(let i=0;i<p.count;i++)c.push(Math.atan2(p.getX(i),p.getZ(i)),(p.getY(i)+.5)*190);G.setAttribute('aC',new T.Float32BufferAttribute(c,2));
  scatter(G,mo,lite?300:420,-40,690,0,(s,g,f)=>{const x=side(9,75),h=190;return{p:[f.p.x+x,g.y+h/2-8,f.p.z],s:[1.6+rnd()*1.7,h,0].map((a,i,l)=>i===2?l[0]:a),r:[(rnd()-.5)*.09,rnd()*6,(rnd()-.5)*.09]}});
  const lf=new T.PlaneGeometry(1,7,2,6);{const q=lf.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i)/7+.5,w=Math.sin(Math.pow(y,.65)*Math.PI)*1.0;q.setX(i,q.getX(i)*w);q.setZ(i,-Math.pow(y-.3,2)*2.4+Math.abs(q.getX(i))*.35)}lf.computeVertexNormals()}
  const lm=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.5,color:'#fff',emissive:'#5f8a1c',emissiveIntensity:.35});
  scatter(lf,lm,lite?1500:2600,-30,690,0,(s,g,f)=>({p:[f.p.x+side(5,42),f.p.y+(rnd()<.6?12+rnd()*30:-13+rnd()*9),f.p.z],r:[rnd()*2.6-1.3,rnd()*6.3,rnd()*2.6-1.3],s:[1,.8+rnd()*.8,1],c:pick(['#7ea832','#9cc444','#5c8a2a','#c2cc58'])}));
  const st=new T.IcosahedronGeometry(1,2);{const q=st.attributes.position;for(let i=0;i<q.count;i++){v.fromBufferAttribute(q,i);const k=1+.22*Math.sin(v.x*3+v.y*2)+.12*Math.sin(v.z*5);q.setXYZ(i,v.x*k,v.y*k*.7,v.z*k)}st.computeVertexNormals()}W.stone=st;
  scatter(st,new T.MeshStandardMaterial({roughness:.95}),90,0,690,0,(s,g,f)=>{const k=2+rnd()*6;return{p:[f.p.x+side(8,50),g.y+1,f.p.z],s:[k,k,k],c:pick(['#6d7a5a','#7f8a72','#59704a'])}});
  // shafts of light
  const ray=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uT:U.uT},vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:NOISE+'varying vec2 u;varying float z;uniform float uT;void main(){float a=sin(u.x*3.1416);a*=a*(.45+.75*vn(vec2(u.x*7.,uT*.15)))*smoothstep(0.,.25,u.y)*smoothstep(6.,26.,z)*exp(-z*.009);gl_FragColor=vec4(vec3(1.,.95,.66)*a*.17,1.);}'});
  scatter(new T.PlaneGeometry(1,1),ray,110,10,640,0,(s,g,f)=>({p:[f.p.x+side(1,26),f.p.y+14,f.p.z],s:[5+rnd()*8,80,1],r:[-.35,(rnd()-.5)*.5,-.42]}))}

 /* 2. sunset garden: the people waiting to eat, huge wind chimes, watermelon hills */
 {const mkSil=k=>{const c=document.createElement('canvas');c.width=512;c.height=768;const x=c.getContext('2d');
   const path=()=>{x.beginPath();
    if(k===0){x.ellipse(256,190,86,100,0,0,7);x.moveTo(330,90);x.arc(285,84,48,0,7);x.moveTo(214,270);x.lineTo(300,270);x.bezierCurveTo(330,320,430,330,450,440);x.lineTo(478,768);x.lineTo(40,768);x.lineTo(70,440);x.bezierCurveTo(86,330,190,320,214,270)}
    if(k===1){x.ellipse(256,205,78,92,0,0,7);x.moveTo(420,168);x.bezierCurveTo(400,128,330,132,322,88);x.bezierCurveTo(300,44,214,44,192,88);x.bezierCurveTo(182,132,112,128,92,168);x.closePath();x.moveTo(222,280);x.lineTo(290,280);x.bezierCurveTo(320,330,400,330,412,430);x.lineTo(440,768);x.lineTo(70,768);x.lineTo(100,430);x.bezierCurveTo(112,330,196,330,222,280)}
    if(k===2){x.ellipse(256,170,92,108,0,0,7);x.moveTo(196,250);x.lineTo(316,250);x.bezierCurveTo(340,320,478,316,496,450);x.lineTo(512,768);x.lineTo(0,768);x.lineTo(20,450);x.bezierCurveTo(40,316,174,320,196,250)}};
   const gr=x.createLinearGradient(0,60,0,768);gr.addColorStop(0,'#431a34');gr.addColorStop(1,'#7a3440');x.fillStyle=gr;x.strokeStyle='#ffd08a';x.lineWidth=7;path();x.stroke();path();x.fill('nonzero');
   // the arm raised with chopsticks
   x.globalCompositeOperation='source-over';x.strokeStyle='#4c1e35';x.lineCap='round';x.lineWidth=58;x.beginPath();x.moveTo(420,440);x.quadraticCurveTo(505,330,440,250);x.stroke();
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
  const tx=[0,1,2].map(mkSil);W.sil=[];for(let i=0;i<13;i++){const s=735+i*44;ground(s,g);at(s,f);const k=i%3,h=[112,88,126][k],M=new T.Mesh(new T.PlaneGeometry(h*.667,h),new T.MeshBasicMaterial({map:tx[k],transparent:true,fog:true,alphaTest:.04}));const sd=i%2?1:-1;M.position.set(f.p.x+sd*(84+rnd()*18),g.y+h/2-6,f.p.z);M.userData={y:M.position.y,p:rnd()*6,sd};M.scale.x=sd;W.sil.push(M);W.groups[1].add(M)}
  const gb=new T.PlaneGeometry(1,16,1,6);{const q=gb.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i)/16+.5;q.setX(i,q.getX(i)*(1-y*.95));q.setY(i,y*16-y*y*3);q.setZ(i,y*y*6)}gb.computeVertexNormals()}
  scatter(gb,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6,emissive:'#7a5a10',emissiveIntensity:.5}),lite?1500:2800,660,1380,1,(s,g,f)=>({p:[f.p.x+side(4,46),g.y-1,f.p.z],s:[.8+rnd()*.7,.55+rnd()*.7,1],r:[(rnd()-.5)*.5,rnd()*6.3,(rnd()-.5)*.5],c:pick(['#7f8a30','#a39a3a','#5e7428','#c09a44'])}));
  // watermelon
  const wm=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');const d=(r,l)=>{x.fillStyle=l;x.beginPath();x.arc(256,0,r,0,Math.PI);x.fill()};d(256,'#1f5a26');d(244,'#cfe3a0');d(226,'#f6a08c');d(214,'#e23a35');x.fillStyle='#2a0f0c';for(let i=0;i<34;i++){const a=.25+rnd()*2.6,r=70+rnd()*125;x.save();x.translate(256+Math.cos(a)*r,Math.sin(a)*r);x.rotate(a+1.57);x.beginPath();x.ellipse(0,0,4.5,9,0,0,7);x.fill();x.restore()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const face=new T.CircleGeometry(1,40,Math.PI,Math.PI);{const p=face.attributes.position,u=face.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.5+.5,1+p.getY(i))}
  for(const [s,sd] of [[770,1],[940,-1],[1185,1],[1245,-1]]){at(s,f);ground(s,g);const o=new T.Group();for(const z of [-1,1]){const M=new T.Mesh(face,new T.MeshPhysicalMaterial({map:wm,roughness:.25,clearcoat:.6,side:T.DoubleSide}));M.position.z=z*.17;o.add(M)}const rd=new T.Mesh(new T.CylinderGeometry(1,1,.34,40,1,true,-hp,Math.PI),new T.MeshPhysicalMaterial({color:'#1f5a26',roughness:.25,clearcoat:1,side:T.DoubleSide}));rd.rotation.x=hp;o.add(rd);o.scale.setScalar(23);o.position.set(f.p.x+sd*27,g.y+17,f.p.z);o.rotation.set(-.1,-sd*.5,Math.PI+sd*.12);W.groups[1].add(o)}
  // wind chimes hanging above the slide
  W.chimes=[];for(const [s,c] of [[800,'#6fd0e0'],[925,'#ff8a80'],[1160,'#8ae0b0'],[1235,'#ffd070']]){at(s,f);const o=new T.Group();const b=new T.Mesh(new T.SphereGeometry(5,40,24,0,6.3,0,2.35),new T.MeshPhysicalMaterial({color:c,roughness:.03,transparent:true,opacity:.42,side:T.DoubleSide,envMapIntensity:2.6,clearcoat:1,depthWrite:false}));b.position.y=-5;o.add(b);const rim=new T.Mesh(new T.TorusGeometry(3.56,.16,10,48),b.material.clone());rim.material.opacity=.8;rim.rotation.x=hp;rim.position.y=-8.5;o.add(rim);
   const line=new T.Mesh(new T.CylinderGeometry(.07,.07,60),new T.MeshStandardMaterial({color:'#7a2a20'}));line.position.y=16;o.add(line);const tag=new T.Mesh(new T.PlaneGeometry(2.6,8),new T.MeshStandardMaterial({color:'#fff4dc',side:T.DoubleSide,emissive:'#ff9a50',emissiveIntensity:.35}));tag.position.y=-14.5;o.add(tag);const l2=new T.Mesh(new T.CylinderGeometry(.05,.05,9),line.material);l2.position.y=-7;o.add(l2);o.position.copy(f.p).add(V((s%2?-1:1)*5.5,25,0));W.chimes.push(o);W.groups[1].add(o)}
 }

 /* 3. festival night */
 {const pos=[],lg=new T.SphereGeometry(1.7,18,14);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setY(i,y*1.22);const k=1+.035*Math.cos(y*13);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}}
  const lm=new T.MeshBasicMaterial({color:'#fff'}),cm=new T.MeshStandardMaterial({color:'#160d0a',roughness:.6});const list=[];for(let s=1340;s<2000;s+=11)for(const k of [-1,1])list.push([s,k]);
  const I=new T.InstancedMesh(lg,lm,list.length),C=new T.InstancedMesh(new T.CylinderGeometry(1,1,.35,16),cm,list.length*2);list.forEach(([s,k],i)=>{at(s,f);const sw=Math.sin(s*.142)*1.2;v.set(f.p.x+k*7.5,f.p.y+7+sw,f.p.z);m4.makeTranslation(v);I.setMatrixAt(i,m4);I.setColorAt(i,(i>>1)%3===1?col.setRGB(1.9,1.35,.7):col.setRGB(1.9,.34,.12));for(const j of [0,1]){m4.makeTranslation(v.x,v.y+(j?2:-2),v.z);C.setMatrixAt(i*2+j,m4)}});W.groups[2].add(I,C);I.computeBoundingSphere();C.computeBoundingSphere();
  scatter(W.stone,new T.MeshStandardMaterial({roughness:.8,color:'#3c4668'}),110,1330,LAST,2,(s,g,f)=>{const k=2+rnd()*7;return{p:[f.p.x+side(9,60),g.y+1,f.p.z],s:[k,k,k]}});
  // river of light: fireflies
  const n=700,p=new Float32Array(n*3);for(let i=0;i<n;i++){const s=1350+rnd()*660;at(s,f);p.set([f.p.x+side(1.6,30),f.p.y-9+rnd()*17,f.p.z],i*3)}const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(p,3));
  const M=new T.Points(G,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:U.uT},vertexShader:'uniform float uT;varying float a;void main(){vec3 p=position;float k=p.x*7.+p.z;p+=vec3(sin(uT*.9+k),sin(uT*.7+k*1.7),cos(uT*.8+k))*1.1;a=pow(.5+.5*sin(uT*2.+k*3.),2.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=min(26.,190./-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.8,1.5,.35)*smoothstep(.5,0.,d)*smoothstep(.5,0.,d)*a*1.6,1.);}'}));W.groups[2].add(M);
  // fireworks: every shell is one draw, moved entirely on the GPU
  const fn=lite?260:420,dir=new Float32Array(fn*3),rn=new Float32Array(fn);for(let i=0;i<fn;i++){const y=1-2*(i+.5)/fn,a=i*2.39996,r=Math.sqrt(1-y*y);dir.set([Math.cos(a)*r,y,Math.sin(a)*r],i*3);rn[i]=rnd()}
  W.shells=Array.from({length:7},()=>{const G=new T.BufferGeometry();const T3=8,pp=new Float32Array(fn*T3*3),rr=new Float32Array(fn*T3),tt=new Float32Array(fn*T3);for(let j=0;j<T3;j++)for(let i=0;i<fn;i++){const o=j*fn+i;pp.set(dir.subarray(i*3,i*3+3),o*3);rr[o]=rn[i];tt[o]=j/T3}G.setAttribute('position',new T.BufferAttribute(pp,3));G.setAttribute('r',new T.BufferAttribute(rr,1));G.setAttribute('tr',new T.BufferAttribute(tt,1));
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{age:{value:9},c1:{value:new T.Color()},c2:{value:new T.Color()},R:{value:40}},vertexShader:'attribute float r,tr;uniform float age,R;varying float a,k;void main(){float t=max(age-tr*.22,0.);float in2=step(.62,r);float e=(1.-exp(-t*2.6))*R*(in2>.5?.52:1.)*(.94+.12*fract(r*31.));vec3 p=position*e;p.y-=t*t*2.6;k=in2;a=(1.-tr)*(1.-tr)*smoothstep(2.6,.7,age+fract(r*17.)*.5)*(age>.9?.55+.45*sin(age*40.+r*200.):1.);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp((1.-tr*.6)*560./-m.z,1.5,9.);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a,k;uniform vec3 c1,c2;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(c1,c2,k)*smoothstep(.5,.05,d)*a*2.4,1.);}'});
   const P=new T.Points(G,m);P.frustumCulled=false;P.visible=false;W.groups[2].add(P);return P});
  W.shellN=0;W.shoot=(pos,R,c1,c2)=>{const P=W.shells[W.shellN++%7];P.position.copy(pos);P.material.uniforms.age.value=0;P.material.uniforms.R.value=R;P.material.uniforms.c1.value.set(c1);P.material.uniforms.c2.value.set(c2);P.visible=true;U.uFire.value.set(c1).multiplyScalar(1.3);W.fpos=P.position}}

 /* the bowl */
 {at(LAST,f);const o=W.bowl=new T.Group();o.position.copy(f.p);o.scale.setScalar(.42);const pr=[[0,-6],[7,-6],[8,-5.6],[12,-1],[14,5],[14.4,5.2],[14.5,4.8],[12.6,-1.4],[8.6,-6.4],[0,-6.8]].map(a=>new T.Vector2(...a));
  const gl=new T.MeshPhysicalMaterial({color:'#bfe8ff',roughness:.04,transparent:true,opacity:.34,side:T.DoubleSide,envMapIntensity:3,clearcoat:1,depthWrite:false});o.add(new T.Mesh(new T.LatheGeometry(pr,72),gl));
  const tm=new T.MeshPhysicalMaterial({color:'#2a0f05',roughness:.08,clearcoat:1,envMapIntensity:1.8,emissive:'#5a2208',emissiveIntensity:.7});inject(tm,[['#include <common>','#include <common>\nuniform float uT,uGlow;'],['#include <begin_vertex>','#include <begin_vertex>\n{float r=length(position.xy);transformed.z+=sin(r*1.7-uT*9.)*(.06+uGlow*.55)*exp(-r*.13);}']],[]);
  const l=new T.Mesh(new T.CircleGeometry(12.4,96),tm);const rg=new T.RingGeometry(.01,12.4,96,40);l.geometry=rg;l.rotation.x=-hp;o.add(l);l.receiveShadow=true;
  const ib=new RoundedBoxGeometry(3,3,3,4,.5),im=ice();W.ices=[];for(let i=0;i<7;i++){const a=i*.9+.3,M=new T.Mesh(ib,im);M.position.set(Math.cos(a)*(7.5+i%2*1.5),.4,Math.sin(a)*(7.5+i%2*1.5));M.rotation.set(rnd(),rnd()*3,rnd());o.add(M);W.ices.push(M)}
  const tb=new T.Mesh(new T.CylinderGeometry(46,46,2,64),new T.MeshPhysicalMaterial({color:'#7a1418',roughness:.25,clearcoat:1}));tb.position.y=-8;tb.receiveShadow=true;o.add(tb);W.groups[2].add(o)}
 return W}
export function ice(){return inject(new T.MeshPhysicalMaterial({color:'#d8f2ff',roughness:.08,transparent:true,opacity:.62,envMapIntensity:2.4,clearcoat:1,side:T.FrontSide}),[['#include <common>','#include <common>\nvarying vec3 oP;'],['#include <begin_vertex>','#include <begin_vertex>\noP=position;']],[['#include <common>','#include <common>\nvarying vec3 oP;'+NOISE],['#include <color_fragment>','{float n=fb(oP.xy*2.+oP.z),c=smoothstep(.06,.0,abs(fb(oP.yz*1.7+oP.x*1.3)-.5));diffuseColor.rgb=mix(vec3(.62,.86,.95),vec3(1.),n*.6+c*.7);diffuseColor.a=mix(.5,.95,clamp(c+n*.35+pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.)*.7,0.,1.));}']])}
