// 道具箱：形の読み込み、まとめ描き、テクスチャ、道の曲線
import * as T from 'three';
import RAW from './futon-meshes.js';
export {T};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function lerp(a,b,t){return a+(b-a)*t}
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const lin=new Float32Array(256).map((_,i)=>{const c=i/255;return c<.04045?c/12.92:((c+.055)/1.055)**2.4});
const cache={};
export function shape(n){
  if(cache[n])return cache[n];
  const r=RAW[n],p=new Int16Array(un(r.p).buffer),c=un(r.c),g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,v=>v*r.s),3));
  g.setAttribute('color',new T.BufferAttribute(Float32Array.from(c,v=>lin[v]),3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(un(r.i).buffer),1));
  if(r.si){g.setAttribute('skinIndex',new T.BufferAttribute(un(r.si),4));g.setAttribute('skinWeight',new T.BufferAttribute(un(r.sw),4,true));g.userData={bones:r.bones,par:r.par}}
  g.computeVertexNormals();return cache[n]=g;
}
// ---- 道 ----
export const Z={room:[-3.2,5.4],hall:[5.4,46],gen:[46,54],res:[54,410],shop:[410,745],sta:[745,840],train:[840,1040],off:[1040,1470],lob:[1470,1500],cor:[1500,1652]};
export const END=1646;
const S0=-20,N=1760,PX=new Float32Array(N),PZ=new Float32Array(N),TH=new Float32Array(N);
{let x=0,z=0,h=0;for(let i=0;i<N;i++){const s=i+S0;PX[i]=x;PZ[i]=z;TH[i]=h;
  let k=0;if(s>60&&s<405)k=.0105*Math.sin((s-60)/345*Math.PI*4)*sm(60,80,s)*sm(405,385,s);
  if(s>=415&&s<740)k=.0052*Math.sin((s-415)/325*Math.PI*2);
  if(s>=850&&s<1030)k=.0042*Math.sin((s-850)/180*Math.PI*2);
  if(s>=1060&&s<1450)k=.0062*Math.sin((s-1060)/390*Math.PI*4);
  h+=k;x+=Math.sin(h);z-=Math.cos(h)}for(let i=0;i<N;i++)PZ[i]+=-S0}
export function gy(s){ // 地面の高さ
  if(s>140&&s<280)return 2.6*Math.sin((s-140)/140*Math.PI)**2;
  if(s>=775&&s<810)return (s-775)/35*5.2;
  if(s>=810&&s<1046)return 5.2;
  if(s>=1046&&s<1050)return 5.2*(1-(s-1046)/4);
  return 0}
export function fr(s,o={}){const f=clamp(s-S0,0,N-2),i=f|0,t=f-i;o.x=lerp(PX[i],PX[i+1],t);o.z=lerp(PZ[i],PZ[i+1],t);o.h=lerp(TH[i],TH[i+1],t);return o}
const _f={};
export function wp(s,x,y,v=new T.Vector3()){fr(s,_f);return v.set(_f.x+Math.cos(_f.h)*x,y,_f.z+Math.sin(_f.h)*x)}
export function halfW(s){return s<5?2.3:s<54?.85:s<410?2.7:s<745?2.9:s<812?3.4:s<838?lerp(3.4,.95,sm(812,836,s)):s<1046?.95:s<1052?1.6:s<1465?4.1:s<1500?3:2.1}
// ---- まとめ描き ----
const m4=new T.Matrix4(),n3=new T.Matrix3(),q=new T.Quaternion(),eu=new T.Euler(),v3=new T.Vector3(),sc=new T.Vector3(),col=new T.Color();
const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,14),cy8:new T.CylinderGeometry(1,1,1,7),cone:new T.ConeGeometry(1,1,14),sph:new T.SphereGeometry(1,16,11),pl:new T.PlaneGeometry(1,1),tor:new T.TorusGeometry(1,.09,8,26),half:new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI/2)};
{const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();G.gab=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});G.gab.translate(0,0,-.5);
 const r=.12,b=new T.Shape();b.moveTo(-.5+r,-.5);b.lineTo(.5-r,-.5);b.quadraticCurveTo(.5,-.5,.5,-.5+r);b.lineTo(.5,.5-r);b.quadraticCurveTo(.5,.5,.5-r,.5);b.lineTo(-.5+r,.5);b.quadraticCurveTo(-.5,.5,-.5,.5-r);b.lineTo(-.5,-.5+r);b.quadraticCurveTo(-.5,-.5,-.5+r,-.5);
 G.rbox=new T.ExtrudeGeometry(b,{depth:.9,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:4});G.rbox.translate(0,0,-.45);G.rbox.scale(1/1.1,1/1.1,1)}
export {G};
export class Bag{
  constructor(){this.b={};this.base=new T.Matrix4()}
  at(s,x=0,y=0,rot=0){fr(s,_f);this.base.makeRotationY(-_f.h+rot).setPosition(_f.x+Math.cos(_f.h)*x,gy(s)+y,_f.z+Math.sin(_f.h)*x);return this}
  zero(){this.base.identity();return this}
  add(geo,mat,color,px=0,py=0,pz=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
    const g=typeof geo==='string'?G[geo]:geo;let B=this.b[mat];if(!B)B=this.b[mat]={p:[],n:[],u:[],c:[],i:[]};
    m4.compose(v3.set(px,py,pz),q.setFromEuler(eu.set(rx,ry,rz)),sc.set(sx,sy,sz)).premultiply(this.base);n3.getNormalMatrix(m4);
    const P=g.attributes.position,Nn=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color,o=B.p.length/3;
    if(color!=null)col.set(color);else col.setRGB(1,1,1);
    for(let i=0;i<P.count;i++){v3.fromBufferAttribute(P,i).applyMatrix4(m4);B.p.push(v3.x,v3.y,v3.z);v3.fromBufferAttribute(Nn,i).applyMatrix3(n3).normalize();B.n.push(v3.x,v3.y,v3.z);
      U?B.u.push(U.getX(i),U.getY(i)):B.u.push(0,0);C?B.c.push(C.getX(i)*col.r,C.getY(i)*col.g,C.getZ(i)*col.b):B.c.push(col.r,col.g,col.b)}
    if(g.index)for(let i=0;i<g.index.count;i++)B.i.push(g.index.getX(i)+o);else for(let i=0;i<P.count;i++)B.i.push(i+o);
    return this}
  bx(c,px,py,pz,sx,sy,sz,rx,ry,rz,mat='v'){return this.add('box',mat,c,px,py,pz,sx,sy,sz,rx,ry,rz)}
  // 断面を道に沿って押し出す
  sweep(mat,color,s0,s1,prof,o={}){
    const {step=2,su=1,sv=1,abs=false}=o;let B=this.b[mat];if(!B)B=this.b[mat]={p:[],n:[],u:[],c:[],i:[]};col.set(color??'#fff');
    const n=Math.max(1,Math.ceil((s1-s0)/step));
    for(let k=0;k<prof.length-1;k++){const [x0,y0]=prof[k],[x1,y1]=prof[k+1],L=Math.hypot(x1-x0,y1-y0);if(!L)continue;const o0=B.p.length/3;
      for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,g=abs?0:gy(s);fr(s,_f);const c=Math.cos(_f.h),d=Math.sin(_f.h),nx=-(y1-y0)/L,ny=(x1-x0)/L;
        for(let e=0;e<2;e++){const x=e?x1:x0,y=e?y1:y0;B.p.push(_f.x+c*x,g+y,_f.z+d*x);B.n.push(c*nx,ny,d*nx);B.u.push((o.swap?e*L/sv:s/su),(o.swap?s/su:e*L/sv+(o.v0||0)));B.c.push(col.r,col.g,col.b)}
        if(i<n){const a=o0+i*2;B.i.push(a,a+1,a+2,a+1,a+3,a+2)}}}
    return this}
  geo(k){const B=this.b[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(B.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(B.u,2));g.setAttribute('color',new T.Float32BufferAttribute(B.c,3));g.setIndex(B.i);return g}
  build(mats,shadow=true){const o=new T.Group();for(const k in this.b){const m=new T.Mesh(this.geo(k),mats[k]);if(!mats[k])console.error('材質なし',k);m.castShadow=shadow&&!mats[k].userData.ns;m.receiveShadow=true;m.matrixAutoUpdate=false;o.add(m)}this.b={};return o}
}
// ---- 絵 ----
export function tex(w,h,draw,rep=true){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
export function noise(g,w,h,a,n=5000,seed=1){const r=rng(seed);for(let i=0;i<n;i++){const v=r()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${r()*a})`;const s=1+r()*2.2;g.fillRect(r()*w,r()*h,s,s)}}
export const FT='"Zen Kaku Gothic New","Hiragino Sans","Noto Sans CJK JP",sans-serif',FM='"Shippori Mincho B1","Hiragino Mincho ProN","Noto Serif CJK JP",serif';
export function vtext(g,t,x,y,size,font=FT,w=900,gap=1.04){g.font=`${w} ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle';[...t].forEach((c,i)=>{const yy=y+i*size*gap;if(c==='ー'){g.save();g.translate(x,yy);g.rotate(Math.PI/2);g.fillText(c,0,0);g.restore()}else g.fillText(c,x,yy)})}
