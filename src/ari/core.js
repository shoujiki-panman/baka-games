// 共通部品：描画・ノイズ・音・画面表示・入力
import * as THREE from 'three';
export {THREE};
export const $=id=>document.getElementById(id);
export const R=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- ノイズ ----
const h2=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
export const hash3=(x,y,z)=>h2(x+z*7919|0,y+z*104729|0);
export function noise(x,y,w){const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y,u=f*f*(3-2*f),v=g*g*(3-2*g),m=w?(n=>((n%w)+w)%w):(n=>n);
 return lerp(lerp(h2(m(X),m(Y)),h2(m(X+1),m(Y)),u),lerp(h2(m(X),m(Y+1)),h2(m(X+1),m(Y+1)),u),v)}
export function fbm(x,y,o=4,w){let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*noise(x,y,w);t+=a;x*=2;y*=2;if(w)w*=2;a*=.5}return s/t}

// 色と凹凸のテクスチャを式から作る。f(u,v)→[高さ0-1, 色の混ぜ具合0-1]
export function tex(size,f,c0,c1,bump=3,rep=1){
 const H=new Float32Array(size*size),A=new Uint8Array(size*size*4),N=new Uint8Array(size*size*4),a=new THREE.Color(c0).convertLinearToSRGB(),b=new THREE.Color(c1).convertLinearToSRGB();
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){const[h,m]=f(x/size,y/size);H[i]=h;const k=.72+.45*h;
  A[i*4]=clamp(lerp(a.r,b.r,m)*k*255,0,255);A[i*4+1]=clamp(lerp(a.g,b.g,m)*k*255,0,255);A[i*4+2]=clamp(lerp(a.b,b.b,m)*k*255,0,255);A[i*4+3]=255}
 for(let y=0,i=0;y<size;y++)for(let x=0;x<size;x++,i++){const g=(X,Y)=>H[((Y+size)%size)*size+(X+size)%size];
  let nx=(g(x-1,y)-g(x+1,y))*bump,ny=(g(x,y-1)-g(x,y+1))*bump,l=1/Math.hypot(nx,ny,1);
  N[i*4]=(nx*l*.5+.5)*255;N[i*4+1]=(ny*l*.5+.5)*255;N[i*4+2]=(l*.5+.5)*255;N[i*4+3]=255}
 const mk=(d,s)=>{const t=new THREE.DataTexture(d,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(rep);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(s)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return{map:mk(A,1),normalMap:mk(N)}}
export const std=(o)=>new THREE.MeshStandardMaterial(o);
export const mesh=(g,m,p,parent,sh=true)=>{const o=new THREE.Mesh(g,m);if(p)o.position.set(...p);o.castShadow=o.receiveShadow=sh;parent?.add(o);return o};
export function lump(det=2,amp=.3,sc=1.6,seed=0){const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,v=V();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const n=fbm(v.x*sc+seed+9,v.y*sc+v.z*sc*1.7+31,3);v.multiplyScalar(1+(n-.5)*2*amp);p.setXYZ(i,v.x,v.y,v.z)}
 // 同じ位置の頂点の法線をならす
 g.computeVertexNormals();const n=g.attributes.normal,m={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>q.toFixed(3)).join();(m[k]??=[V(),[]])[0].add(v.fromBufferAttribute(n,i));m[k][1].push(i)}
 for(const k in m){m[k][0].normalize();for(const i of m[k][1])n.setXYZ(i,m[k][0].x,m[k][0].y,m[k][0].z)}return g}
// 形をまとめて1つに（色は頂点色、extraは脚の動き用）
export function merge(list){let n=0;const L=list.map(([g,mtx,col,leg])=>{g=(g.index?g.toNonIndexed():g.clone());if(mtx)g.applyMatrix4(mtx);n+=g.attributes.position.count;return[g,new THREE.Color(col??'#fff'),leg||0]});
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),G=new Float32Array(n);let o=0;
 for(const[g,c,leg]of L){const k=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);for(let i=0;i<k;i++){C[(o+i)*3]=c.r;C[(o+i)*3+1]=c.g;C[(o+i)*3+2]=c.b;G[o+i]=leg}o+=k}
 const g=new THREE.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3],['leg',G,1]])g.setAttribute(k,new THREE.BufferAttribute(a,s));return g}
export const M4=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(sx,sy,sz));
export function limb(a,b,r0,r1=r0,seg=6){const d=b.clone().sub(a),g=new THREE.CylinderGeometry(r1,r0,d.length(),seg);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()));const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return g}
export function inst(g,m,n,scene,sh=true){const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=o.receiveShadow=sh;o.count=0;scene?.add(o);return o}

// ---- 描画（ピントのぼけ付き） ----
const cv=$('c');
export const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
export const post={focus:6,range:5,blur:1,vig:.5,tint:new THREE.Color(1,1,1),fish:.16,cat:0,lid:0,exp:1,agx:false,gain:1,sat:1};
const pm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:rt.texture},d:{value:rt.depthTexture},px:{value:new THREE.Vector2()},n:{value:.1},f:{value:100},fo:{value:6},ra:{value:5},bl:{value:1},vi:{value:.5},tm:{value:0},ti:{value:post.tint},fk:{value:0},cb:{value:0},ld:{value:0},ex:{value:1},sa:{value:1}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 vUv;uniform sampler2D t,d;uniform vec2 px;uniform float n,f,fo,ra,bl,vi,tm,fk,cb,ld,ex,sa;uniform vec3 ti;
 float z(vec2 p){float q=texture2D(d,p).x*2.-1.;return 2.*n*f/(f+n-q*(f-n));}
 float coc(float q){return clamp((abs(q-fo)-ra*.35)/(q<fo?fo*1.1:ra*2.2+q*.55),0.,1.);}
 void main(){vec2 pp=vUv*2.-1.;vec2 u=(pp*(1.+fk*dot(pp,pp))/(1.+2.*fk))*.5+.5;float z0=z(u),c0=coc(z0);vec3 s=texture2D(t,u).rgb;float w=1.;
 float R=bl*11.;
 for(int i=1;i<20;i++){float k=float(i);float r=sqrt(k/20.)*R,a=k*2.39996;vec2 q=u+vec2(cos(a),sin(a))*r*px;float zz=z(q),c=coc(zz);if(zz>z0)c=min(c,c0);float m=smoothstep(r-1.5,r+1.5,c*R);vec3 g=min(texture2D(t,q).rgb,vec3(6.));s+=g*m;w+=m;}
 s/=w;vec2 e=u-.5;s*=(1.-vi*dot(e,e)*2.)*ti*ex;s=max(vec3(0.),mix(vec3(dot(s,vec3(.3,.59,.11))),s,sa));{float yy=.35*s.r+.65*s.g,gg=.3*s.r+.59*s.g+.11*s.b;vec3 cc=mix(vec3(yy*1.03,yy*.97,s.b*.99),vec3(gg),.34);s=mix(s,cc,cb);}float lid=abs(pp.y)+pp.x*pp.x*.25;s*=1.-smoothstep(1.3-ld*1.6,1.42-ld*1.42,lid)*step(.001,ld);s*=1.+(fract(sin(dot(u*917.+tm,vec2(12.99,78.23)))*43758.5)-.5)*.04;
 gl_FragColor=vec4(s,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
const ps=new THREE.Scene(),pc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),pm));ps.children[0].frustumCulled=false;
export let W=1,H=1;let q=1;
export function resize(){W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio||1,1.6)*q;renderer.setPixelRatio(d);renderer.setSize(W,H,false);rt.setSize(W*d|0,H*d|0);pm.uniforms.px.value.set(1/W,1/H)}
export const lowerQuality=()=>{if(q>.6){q-=.15;resize()}};
addEventListener('resize',resize);resize();
export function draw(scene,cam){cam.aspect=W/H;cam.updateProjectionMatrix();const u=pm.uniforms;u.n.value=cam.near;u.f.value=cam.far;u.fo.value=post.focus;u.ra.value=post.range;u.bl.value=post.blur;u.vi.value=post.vig;u.fk.value=post.fish;u.cb.value=post.cat;u.ld.value=post.lid;u.sa.value=post.sat;u.ex.value=post.exp*post.gain;renderer.toneMapping=post.agx?THREE.AgXToneMapping:THREE.ACESFilmicToneMapping;u.tm.value=performance.now()%977/977;
 renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(ps,pc)}
export function envFrom(top,mid,bot,sun,sunDir=[.5,.8,.3],lights=[]){const s=new THREE.Scene(),g=new THREE.SphereGeometry(50,32,16),p=g.attributes.position,c=new Float32Array(p.count*3),a=[top,mid,bot].map(x=>new THREE.Color(x)),k=new THREE.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i)/50;k.copy(a[1]).lerp(y>0?a[0]:a[2],Math.min(1,Math.abs(y)*1.6));c.set([k.r,k.g,k.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));
 s.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
 for(const[d,col,r,i]of[[sunDir,sun,5,18],...lights]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i)}));m.position.set(...d).normalize().multiplyScalar(40);s.add(m)}
 const P=new THREE.PMREMGenerator(renderer),t=P.fromScene(s,.02).texture;P.dispose();return t}

// ---- 粒 ----
export class Bits{constructor(scene,geo,mat,n){this.m=inst(geo,mat,n,scene,false);this.m.count=n;this.l=[];this.i=0;this.n=n;this.o=new THREE.Object3D();this.o.scale.setScalar(0);this.o.updateMatrix();for(let i=0;i<n;i++)this.m.setMatrixAt(i,this.o.matrix)}
 add(p,v,s,life=1,col,floor=-1e9,g=22){const i=this.i++%this.n;this.l[i]={p:p.clone(),v:v.clone(),s,t:life,life,r:V(R(6),R(6),R(6)),w:V(R(-9,9),R(-9,9),R(-9,9)),floor,g};if(col)this.m.setColorAt(i,col.isColor?col:new THREE.Color(col));if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true}
 up(dt){for(let i=0;i<this.l.length;i++){const b=this.l[i];if(!b||b.t<=0)continue;b.t-=dt;b.v.y-=b.g*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<b.floor){b.p.y=b.floor;b.v.y*=-.35;b.v.x*=.6;b.v.z*=.6;b.w.multiplyScalar(.5)}b.r.addScaledVector(b.w,dt);this.o.position.copy(b.p);this.o.rotation.set(b.r.x,b.r.y,b.r.z);this.o.scale.setScalar(b.t<=0?0:b.s*Math.min(1,b.t/b.life*3));this.o.updateMatrix();this.m.setMatrixAt(i,this.o.matrix)}this.m.instanceMatrix.needsUpdate=true}}

// ---- 音 ----
let ac,out,nb;export const snd={mute:false};
export function audioOn(){if(ac){ac.resume?.();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=.7;out.connect(g).connect(ac.destination);nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{ac=null}}
export function hit(f=800,dur=.1,vol=.3,q=1,type='bandpass',f2=f){if(!ac||snd.mute)return;const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(b).connect(g).connect(out);s.start(t,Math.random()*.5,dur+.02)}
export function tone(f=440,dur=.12,vol=.15,type='sine',f2=f,delay=0){if(!ac||snd.mute)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0006,t+dur);o.connect(g).connect(out);o.start(t);o.stop(t+dur+.02)}
export const buzz=ms=>{if(!navigator.userActivation?.hasBeenActive)return;try{navigator.vibrate?.(ms)}catch{}};

// ---- 入力：指1本 ----
export const inp={down:false,x:0,y:0,sx:0,sy:0,jx:0,jy:0,key:{}};
cv.addEventListener('pointerdown',e=>{if(inp.down)return;inp.down=true;inp.id=e.pointerId;inp.x=inp.sx=e.clientX;inp.y=inp.sy=e.clientY;inp.jx=inp.jy=0;try{cv.setPointerCapture(e.pointerId)}catch{}});
cv.addEventListener('pointermove',e=>{if(!inp.down||e.pointerId!==inp.id)return;inp.x=e.clientX;inp.y=e.clientY;const L=64;let dx=inp.x-inp.sx;if(Math.abs(dx)>L){inp.sx=inp.x-Math.sign(dx)*L;dx=Math.sign(dx)*L}let dy=inp.y-inp.sy;if(Math.abs(dy)>L){inp.sy=inp.y-Math.sign(dy)*L;dy=Math.sign(dy)*L}inp.jx=dx/L;inp.jy=dy/L});
for(const k of['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(e.pointerId===inp.id){inp.down=false;inp.jx=inp.jy=0}});
addEventListener('blur',()=>{inp.down=false;inp.key={};inp.jx=inp.jy=0});
addEventListener('keydown',e=>{inp.key[e.key]=1;if(e.key.startsWith('Arrow'))e.preventDefault()});addEventListener('keyup',e=>{delete inp.key[e.key]});
export function stick(){const k=inp.key,x=(k.ArrowRight||k.d?1:0)-(k.ArrowLeft||k.a?1:0),y=(k.ArrowDown||k.s?1:0)-(k.ArrowUp||k.w?1:0);return x||y?{on:true,x,y}:{on:inp.down,x:inp.jx,y:inp.jy}}

// ---- 画面の文字 ----
let pt=-1e9,pk=0;export function pop(t,x=W/2,y=H*.4,cls=''){const e=document.createElement('div');e.className='pop '+cls;e.textContent=t;e.style.left=clamp(x,70,W-70)+'px';const nw=performance.now();if(cls==='l'){pk=nw-pt<700?(pk+1)%4:0;pt=nw;y-=pk*46}e.style.top=y+'px';const b=$('pops');b.append(e);while(b.children.length>9)b.firstChild.remove();setTimeout(()=>e.remove(),1000)}
export function flash(col,a=.6){const f=$('flash');f.style.background=col;f.animate([{opacity:a},{opacity:0}],{duration:420})}
let hintT;export function hint(t,ms=4500){const h=$('hint');h.textContent=t;h.style.opacity=1;clearTimeout(hintT);hintT=setTimeout(()=>h.style.opacity=0,ms)}
export function eye(x,y){const a=x/W*2-1,b=1-y/H*2,k=post.fish,m=(1+k*(a*a+b*b))/(1+2*k);return new THREE.Vector2(a*m,b*m)}
export function proj(v,cam){const p=v.clone().project(cam),k=post.fish;let a=p.x,b=p.y;for(let i=0;i<6;i++){const m=(1+2*k)/(1+k*(a*a+b*b));a=p.x*m;b=p.y*m}p.x=a;p.y=b;return{x:(p.x*.5+.5)*W,y:(-p.y*.5+.5)*H,ok:p.z<1}}
let bl=0,bn=3;export function blink(dt){bn-=dt;if(bn<0){bn=R(3,7);bl=1}if(bl>0){bl=Math.max(0,bl-dt*5);post.lid=Math.sin(bl*Math.PI)}else post.lid=0}
let shake=0;export const kick=a=>{if(!calm)shake=Math.max(shake,a)};
export function applyShake(cam,dt){if(shake>.002){cam.position.x+=R(-1,1)*shake;cam.position.y+=R(-1,1)*shake;cam.rotation.z+=R(-1,1)*shake*.06;shake*=Math.exp(-7*dt)}}

// 光の中に舞うほこり
export function dust(scene,n,col,size,box){const g=new THREE.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=R(-1,1)*box;g.setAttribute('position',new THREE.BufferAttribute(p,3));const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),gr=x.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');x.fillStyle=gr;x.fillRect(0,0,32,32);
 const m=new THREE.Points(g,new THREE.PointsMaterial({color:col,size,map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.55,blending:THREE.AdditiveBlending}));m.frustumCulled=false;scene.add(m);let t=0;
 return(dt,q)=>{t+=dt;for(let i=0;i<n;i++)for(let k=0;k<3;k++){let v=p[i*3+k]+Math.sin(t*.7+i*(k+1))*dt*.35;const o=q.getComponent(k);if(v-o>box)v-=box*2;if(v-o<-box)v+=box*2;p[i*3+k]=v}g.attributes.position.needsUpdate=true}}

// ---- 鳴り続ける音 ----
const beds={};export function bed(k,f,q,vol,type='lowpass'){if(!ac)return;let b=beds[k];if(!b){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;fl.type=type;g.gain.value=0;s.connect(fl).connect(g).connect(out);s.start();b=beds[k]={fl,g}}b.fl.frequency.setTargetAtTime(f,ac.currentTime,.8);b.fl.Q.value=q;b.g.gain.setTargetAtTime(snd.mute?0:vol,ac.currentTime,.9)}
