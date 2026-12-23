// Shared studio: renderer, sky, film grade, particles, flying debris and synthesised sound.
import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {copy} from './inapp.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
export {T};
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},R1=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],rv=k=>V(R1(-k,k),R1(-k,k),R1(-k,k));
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lite=matchMedia('(pointer:coarse)').matches;
export const NOISE=`
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}`;
export const inject=(m,U,vs,fs)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);for(const [a,b] of vs)s.vertexShader=s.vertexShader.replace(a,b);for(const [a,b] of fs)s.fragmentShader=s.fragmentShader.replace(a,b)};const key=JSON.stringify([vs,fs]);m.customProgramCacheKey=()=>key;return m};
export function studio(canvas,fovP,fovL){
 const R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.1,1600),comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:lite?2:4}));comp.addPass(new RenderPass(scene,cam));
 const bloom=new UnrealBloomPass(new T.Vector2(4,4),.4,.6,1.05);comp.addPass(bloom);
 const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},sp:{value:0},ex:{value:1},fl:{value:0},fc:{value:new T.Color('#fff')},asp:{value:1},rp:{value:new T.Vector4(.5,.5,9,0)},sat:{value:1.15},vg:{value:.4},px:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float sp,ex,fl,asp,sat,vg,px;uniform vec3 fc;uniform vec4 rp;float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
  vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 gd=vec2(floor(px*asp+.5),px),q=px>0.?(floor(u*gd)+.5)/gd:u;{vec2 d=(u-rp.xy)*vec2(asp,1.);float r=length(d);for(int i=0;i<3;i++){float w=r-rp.z+float(i)*.16;q-=normalize(d+1e-4)/vec2(asp,1.)*rp.w*exp(-w*w*260.)*(1.-float(i)*.3);}}
  vec2 c=q-vec2(.5,.52);float d=length(c*vec2(min(asp,1.)+.2,1.));float b=sp*smoothstep(.14,.75,d);float j=px>0.?.5:fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
  vec3 s=vec3(0.);for(int i=0;i<7;i++){float k=1.-b*.2*(float(i)+j)/7.;s+=texture2D(tDiffuse,vec2(.5,.52)+c*k).rgb;}s/=7.;
  float ca=.0014+.005*b+rp.w*.05;s.r=mix(s.r,texture2D(tDiffuse,vec2(.5,.52)+c*(1.+ca*2.)).r,.6);s.b=mix(s.b,texture2D(tDiffuse,vec2(.5,.52)+c*(1.-ca*2.)).b,.6);
  s*=ex*(1.-vg*smoothstep(.3,.95,d));s=aces(s);s=mix(vec3(dot(s,vec3(.3,.6,.1))),s,sat);s=mix(s,s*s*(3.-2.*s),.35);s=pow(max(s,0.),vec3(1./2.2));s+=(j-.5)*.016;s=mix(s,fc,fl);if(px>0.){vec2 k=floor(u*gd);s=pow(clamp(s,0.,1.),vec3(.80))*1.06;s=floor(clamp(s,0.,1.)*7.+b2(k*.5)*.25+b2(k)+.03)/7.;}gl_FragColor=vec4(s,1.);}`});comp.addPass(fin);
 const K={R,scene,cam,comp,fin:fin.uniforms,dpr:Math.min(devicePixelRatio||1,lite?1.5:1.75),W:1,H:1,fov:60};
 K.size=()=>{K.W=innerWidth;K.H=innerHeight;R.setPixelRatio(K.dpr);R.setSize(K.W,K.H,false);comp.setPixelRatio(K.dpr);comp.setSize(K.W,K.H);bloom.setSize(K.W*K.dpr*.5,K.H*K.dpr*.5);cam.aspect=K.W/K.H;K.fov=cam.aspect<1?fovP:fovL;K.por=cam.aspect<1;fin.uniforms.asp.value=cam.aspect;cam.updateProjectionMatrix()};addEventListener('resize',K.size);K.size();cam.fov=K.fov;
 /* compile for the buffer we really draw into, or every shader is built twice */
 K.warm=()=>{R.setRenderTarget(comp.readBuffer);const p=R.compileAsync(scene,cam);R.setRenderTarget(null);return p};
 let last=0,fr=0,sl=0;K.go=true;K.loop=f=>{const L=n=>{if(!K.go)return;const d=(n-last)/1000||0;last=n;f(Math.min(.04,d));comp.render();if(d<.2){fr++;if(d>.0235)sl++;if(fr===90){if(sl>50&&K.dpr>.8){K.dpr=Math.max(.75,K.dpr*.8);K.size()}fr=sl=0}}requestAnimationFrame(L)};requestAnimationFrame(L)};
 // sky dome doubles as the source of every reflection
 const su=K.sky={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},sun:{value:new T.Color()},dir:{value:V(0,1,0)},cl:{value:0},st:{value:0},dk:{value:1},gd:{value:1},uT:{value:0}};K.uT=su.uT;
 const sm=new T.ShaderMaterial({uniforms:su,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:NOISE+`varying vec3 d;uniform vec3 top,mid,hor,sun,dir;uniform float cl,st,uT,dk,gd;
 void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,mid,smoothstep(-.02,.25,y));c=mix(c,top,smoothstep(.15,.8,y));c=mix(c,mix(mid,hor,gd)*mix(.2,.6,gd),smoothstep(0.,mix(-.12,-.4,gd),y));float m=max(dot(v,dir),0.);
 if(y>.01){vec2 p=v.xz/(y+.12);float n=fb(p*1.1+uT*.01),n2=fb(p*2.9-uT*.008+n);float k=smoothstep(.46,.74,n*.65+n2*.4)*cl*smoothstep(.01,.18,y);vec3 lit=mix(mix(hor,vec3(dot(hor,vec3(.33))),.4)*.72,sun*.95,smoothstep(0.,.9,m)*.6+.25*n2+.1);c=mix(c,lit,k*.9);}
 c+=dk*sun*(pow(m,1100.)*24.+pow(m,40.)*.4+pow(m,7.)*.2);
 if(st>0.){vec2 g=v.xz/(abs(y)+.25)*95.;float r=h12(floor(g));c+=st*step(.984,r)*smoothstep(.45,0.,length(fract(g)-.5))*(.6+.6*sin(uT*3.+r*90.))*smoothstep(.02,.3,y);}gl_FragColor=vec4(c,1.);}`});
 K.dome=new T.Mesh(new T.SphereGeometry(900,40,24),sm);K.dome.frustumCulled=false;K.dome.renderOrder=-5;scene.add(K.dome);
 K.setSky=d=>{for(const k of ['top','mid','hor','sun'])su[k].value.set(d[k]);su.dir.value.copy(d.dir).normalize();su.cl.value=d.cl;su.st.value=d.st;su.dk.value=d.dk??1};
 const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(50,40,24),sm));K.env=d=>{K.setSky(d);return pm.fromScene(es,.01).texture};
 return K}
/* points that live on the CPU: sparks, snow, smoke */
export function points(scene,N,o={}){const mx=(o.max||160).toFixed(1);const p=new Float32Array(N*3),v=new Float32Array(N*3),l=new Float32Array(N),z=new Float32Array(N),c=new Float32Array(N*3),G=new T.BufferGeometry();let n=0;
 for(const [k,a,s] of [['position',p,3],['l',l,1],['z',z,1],['c',c,3]])G.setAttribute(k,new T.BufferAttribute(a,s));
 const M=new T.Points(G,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:o.add?T.AdditiveBlending:T.NormalBlending,uniforms:{px:{value:500}},vertexShader:'attribute float l,z;attribute vec3 c;uniform float px;varying float a;varying vec3 k;void main(){a=clamp(l*2.2,0.,1.);k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=l>0.?clamp(z*px/-m.z,1.,'+mx+'):0.;gl_Position=projectionMatrix*m;}',fragmentShader:`varying float a;varying vec3 k;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(k,a*${o.wisp?'max(0.,exp(-d*d*17.)-.0143)':`smoothstep(.5,${o.soft?'0.':'.25'},d)`}*${(o.op??1).toFixed(2)});}`}));M.frustumCulled=false;M.renderOrder=6;scene.add(M);
 return{M,add(P,W,life,size,r,g,b){const i=n++%N;p.set([P.x,P.y,P.z],i*3);v.set([W.x,W.y,W.z],i*3);l[i]=life;z[i]=size;c.set([r,g,b],i*3)},clear(){l.fill(0)},step(dt,cam,H,g=o.g??12,drag=o.drag??0,grow=o.grow??0){const e=Math.exp(-drag*dt);for(let i=0;i<N;i++)if(l[i]>0){l[i]-=dt;const j=i*3;v[j]*=e;v[j+1]=v[j+1]*e-g*dt;v[j+2]*=e;p[j]+=v[j]*dt;p[j+1]+=v[j+1]*dt;p[j+2]+=v[j+2]*dt;z[i]+=grow*dt;if(o.floor!==undefined&&p[j+1]<o.floor){p[j+1]=o.floor;v[j+1]*=-.35;v[j]*=.6;v[j+2]*=.6}}for(const k of ['position','l','z','c'])G.attributes[k].needsUpdate=true;M.material.uniforms.px.value=H/Math.tan(cam.fov*Math.PI/360)*.5}}}
/* solid pieces that tumble */
export function debris(scene,N,geo,mat){const I=new T.InstancedMesh(geo,mat,N),A=Array.from({length:N},()=>({l:0})),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),col=new T.Color(),z=new T.Matrix4().makeScale(0,0,0);let n=0;I.frustumCulled=false;I.castShadow=true;for(let i=0;i<N;i++){I.setMatrixAt(i,z);I.setColorAt(i,col.set('#fff'))}scene.add(I);
 return{I,add(p,v,s,c,l=3,g=22){const i=n++%N;A[i]={l,p:p.clone(),v:v.clone(),s,r:rv(3),w:rv(12),g};I.setColorAt(i,col.set(c));I.instanceColor.needsUpdate=true},clear(){A.forEach((a,i)=>{a.l=0;I.setMatrixAt(i,z)});I.instanceMatrix.needsUpdate=true},step(dt,floor){for(let i=0;i<N;i++){const a=A[i];if(a.l<=0)continue;a.l-=dt;if(a.l<=0){I.setMatrixAt(i,z);continue}a.v.y-=a.g*dt;a.p.addScaledVector(a.v,dt);a.r.addScaledVector(a.w,dt);const f=floor(a.p);if(a.p.y<f){a.p.y=f;a.v.y*=-.4;a.v.x*=.75;a.v.z*=.75;a.w.multiplyScalar(.7)}m.compose(a.p,q.setFromEuler(e.set(a.r.x,a.r.y,a.r.z)),a.s);I.setMatrixAt(i,m)}I.instanceMatrix.needsUpdate=true}}}
/* sound */
export const S={A:null};
export function audio(){try{S.A??=new(window.AudioContext||window.webkitAudioContext)();S.A.resume();if(S.m)return;const A=S.A;S.m=A.createDynamicsCompressor();const g=A.createGain();g.gain.value=.85;S.m.connect(g).connect(A.destination);const n=S.n=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const pl=f=>{const N=A.sampleRate*.8|0,b=A.createBuffer(1,N,A.sampleRate),x=b.getChannelData(0),p=Math.round(A.sampleRate/f);for(let i=0;i<p;i++)x[i]=Math.random()*2-1;for(let i=p;i<N;i++)x[i]=(x[i-p]+x[i-p+1])*.4965;return b};S.p=[220,246.9,293.7,329.6,370,440,493.9,587.3,659.3,740].map(pl)}catch{}}
document.addEventListener('visibilitychange',()=>{if(S.A)document.hidden?S.A.suspend():S.A.resume()});
export const now=()=>S.A?.currentTime??0;
export const osc=(f,t,d,v,ty='sine',f2)=>{if(!S.m)return;const A=S.A,o=A.createOscillator(),g=A.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(S.m);o.start(t);o.stop(t+d)};
export const hiss=(t,d,v,f,f2,q=1)=>{if(!S.m)return;const A=S.A,s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=S.n;s.loop=true;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b).connect(g).connect(S.m);s.start(t,Math.random());s.stop(t+d)};
export const pluck=(i,t,v)=>{if(!S.m)return;const s=S.A.createBufferSource(),g=S.A.createGain();s.buffer=S.p[i];g.gain.value=v;s.connect(g).connect(S.m);s.start(t)};
export const taiko=(t,v)=>{osc(120,t,.32,v,'sine',48);hiss(t,.05,v*.5,900)};
export const drone=(f,q,ty='bandpass')=>{if(!S.m)return null;const A=S.A,s=A.createBufferSource();s.buffer=S.n;s.loop=true;const b=A.createBiquadFilter();b.type=ty;b.frequency.value=f;b.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(b).connect(g).connect(S.m);s.start();return{f:b.frequency,g:g.gain}};
/* small helpers */
export const $=i=>document.getElementById(i);
export const show=id=>document.querySelectorAll('.p').forEach(e=>e.classList.toggle('on',e.id===id));
export const call=t=>{const e=$('call');e.textContent=t;e.classList.remove('a');void e.offsetWidth;e.classList.add('a')};
export const copyBtn=(b,f)=>b.onclick=async()=>{b.textContent=await copy(f())?'コピーしました':'コピーできませんでした'};
export const tex=(w,h,f,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
export const mat=(c,r=.6,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:r,...o});
export const mesh=(p,g,m,x=0,y=0,z=0,o={})=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);e.rotation.set(o.rx||0,o.ry||0,o.rz||0);if(o.s)e.scale.set(...o.s);e.castShadow=o.c!==0;e.receiveShadow=o.r!==0;p?.add(e);return e};
export const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g};
export const sph=(r,s=28)=>new T.SphereGeometry(r,s,Math.round(s*.7)),cyl=(a,b,h,s=24)=>new T.CylinderGeometry(a,b,h,s),caps=(r,l)=>new T.CapsuleGeometry(r,l,8,18),lathe=(p,s=40)=>new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),s);
export const limb=(p,m,a,b,r)=>{const d=b.clone().sub(a),l=d.length(),e=mesh(p,caps(r,Math.max(.001,l-r)),m);e.position.copy(a).addScaledVector(d,.5);e.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return e};
export const fonts=(...f)=>Promise.race([Promise.all(f.map(x=>document.fonts.load(`400 60px "${x}"`,'申訳煩悩').catch(()=>0))),new Promise(r=>setTimeout(r,2500))]);
