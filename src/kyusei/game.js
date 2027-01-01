import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import * as D from './data.js';
import {makeBoard,POS,R0,R1,R2,R3} from './board.js';
import {Sound} from './sound.js';
import {scroll,ready} from './maki.js';
const $=i=>document.getElementById(i),{min,max,abs,sin,cos,PI,exp,random,hypot,round}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clamp(t),t*t*(3-2*t)),damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt)),out=t=>1-(1-clamp(t))**3;
const store={get(){try{return JSON.parse(localStorage.getItem('kyushi-asa'))||{}}catch{return{}}},set(v){try{localStorage.setItem('kyushi-asa',JSON.stringify(v))}catch{}}},rec=store.get();
const snd=new Sound();
// ---- 準備: 文字と絵がそろってから始める。欠けても待ちつづけない
const LT=JSON.stringify([D.ST,D.R,D.MP])+'子丑寅卯辰巳午未申酉戌亥南西北東離坤兌乾坎艮震巽中一二三四五六七八九十';
const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
const img=(u,n=3)=>new Promise((ok,ng)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>n>1?setTimeout(()=>img(u,n-1).then(ok,ng),700):ng(Error(u));i.src=u});
const fl=$('fl');if(!fl.sheet||fl.media==='print')await wait(new Promise(r=>{fl.addEventListener('load',r);fl.addEventListener('error',r)}),3500);
await wait(Promise.all(['400 40px "Zen Antique"','500 16px "Shippori Mincho B1"','700 16px "Shippori Mincho B1"'].map(f=>document.fonts.load(f,LT))).catch(()=>{}),6000);
const sky=await img('a/sky.webp').catch(()=>{$('fail').classList.remove('off');throw Error('sky')});
// ---- 画面
const cv=$('c'),rd=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=1;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,80),comp=new EffectComposer(rd,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4})),bloom=new UnrealBloomPass(new T.Vector2(4,4),.26,.55,.92);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
// 映りこみ: 朝焼けの空から作る
const env=(()=>{const w=256,h=128,d=new Float32Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const el=(.5-(j+.5)/h)*PI,az=((i+.5)/w-.25)*TAU,f=cos(az)*.5+.5,e=sin(el);let c;if(e>0){const q=e**.6,a=[1.10,.72,.50],b=[.40,.22,.40],z=[.10,.045,.20];c=a.map((v,k)=>q<.45?mix(v*(.35+.65*f*f),b[k],q/.45):mix(b[k],z[k],(q-.45)/.55))}else c=[.20,.10,.20].map((v,k)=>v*(1+e*.6)*(.6+.6*f));
  const s=exp(-((el-.10)**2/.006+(az)**2/.02))*26,t=exp(-((el-1.02)**2/.045+(az-.9)**2/.35))*3.4,u=exp(-((el-.62)**2/.02+(abs(az)-2.2)**2/.10))*1.5,o=(j*w+i)*4;d[o]=c[0]+s+t*.95+u;d[o+1]=c[1]+s*.74+t*.84+u*.80;d[o+2]=c[2]+s*.48+t*.92+u*1.15;d[o+3]=1}
 const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.FloatType);t.mapping=T.EquirectangularReflectionMapping;t.magFilter=T.LinearFilter;t.flipY=true;t.needsUpdate=true;const p=new T.PMREMGenerator(rd),r=p.fromEquirectangular(t).texture;p.dispose();return r})();
// 背景: 雲海。ゆっくり流れ、占うと日が強まる
const skT=new T.Texture(sky);skT.colorSpace=T.SRGBColorSpace;skT.needsUpdate=true;
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{m:{value:skT},a:{value:1},t:{value:0},p:{value:new T.Vector2()},k:{value:0},d:{value:1},sy:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float a,t,k,d,sy;uniform vec2 p;
 float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){float A=4./3.;vec2 q=u-.5;if(a<A)q.x*=a/A;else q.y*=A/a;q=q*.94+.5+p;q.y+=sy;
  float low=smoothstep(.56,.30,q.y),hi=smoothstep(.60,.74,q.y);vec2 w=vec2(n(q*7.+t*.05)-.5,n(q*7.+9.-t*.04)-.5)*.010*low+vec2(n(vec2(q.x*2.-t*.02,q.y*9.))-.5,0.)*.03*hi;
  vec3 c=texture2D(m,clamp(q+w,.001,.999)).rgb;vec2 s=vec2(.518,.60);float r=length((q-s)*vec2(A,1.));c+=vec3(1.,.55,.26)*exp(-r*r*26.)*(.05+.02*sin(t*.7)+k*.55);c*=d;c*=mix(1.,.62,smoothstep(.34,-.02,u.y));gl_FragColor=vec4(c,1.);}`}));bg.renderOrder=-10;bg.frustumCulled=false;sc.add(bg);
// ---- 盤
const bd=makeBoard(env);sc.add(bd.G);const key=new T.DirectionalLight('#ffd2a0',1.5);key.position.set(.5,3.2,-7);const fil=new T.DirectionalLight('#b79cff',.8);fil.position.set(-3,6,6);sc.add(key,fil);
const glowT=(()=>{const k=document.createElement('canvas');k.width=k.height=128;const x=k.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);for(const[o,a]of[[0,1],[.16,.62],[.36,.24],[.65,.06],[1,0]])g.addColorStop(o,`rgba(255,255,255,${a})`);x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(k)})();
const add=(c,o=1)=>new T.SpriteMaterial({map:glowT,color:c,opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
// 火: 八つの角と、まんなか
const FV='varying vec2 u;uniform float s;void main(){u=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}',FF=`varying vec2 u;uniform float t,o;uniform vec3 a,b;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 q=u*2.-1.;q.y=u.y;float w=(n(vec2(q.x*2.2,q.y*2.4-t*2.1))-.5)*.62+(n(vec2(q.x*5.,q.y*5.-t*3.7))-.5)*.26;q.x+=w*q.y*1.1;float y=q.y,wd=.46*pow(clamp(y*4.5,0.,1.),.6)*pow(max(1.-y*1.03,0.),.92);float d=abs(q.x)/max(wd,.001),f=smoothstep(1.,.15,d)*smoothstep(0.,.05,y)*smoothstep(1.,.7,y);float c=smoothstep(.75,0.,d)*smoothstep(.72,.10,y);vec3 k=mix(a,b,c);float blue=smoothstep(.16,.02,y)*.5;gl_FragColor=vec4((k*(f*.9+c*1.15)+vec3(.25,.2,1.)*blue*f)*o,1.);}`;
const fire=[];for(let i=0;i<9;i++){const g=new T.PlaneGeometry(1,1.55);g.translate(0,.72,0);const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:random()*50},o:{value:0},s:{value:.5},a:{value:new T.Color(i<8?'#ff7a1c':'#b03cff')},b:{value:new T.Color(i<8?'#ffe6a4':'#ffe2ff')}},vertexShader:FV,fragmentShader:FF}));const a=PI/8+i*PI/4;i<8?m.position.set(cos(a)*(R0-.16),.10,sin(a)*(R0-.16)):m.position.set(0,.12,0);m.renderOrder=3;const l=new T.Sprite(add(i<8?'#ff8a30':'#a850ff',.5));l.position.copy(m.position);l.position.y+=.18;m.glow=l;m.lit=i<8?.72:0;m.to=m.lit;bd.G.add(m,l);
 if(i<8){const s=new T.Mesh(new T.CylinderGeometry(.085,.055,.07,24),new T.MeshStandardMaterial({color:'#d9a04a',metalness:1,roughness:.3,envMap:env}));s.position.copy(m.position);s.position.y=.035;bd.G.add(s)}fire.push(m)}
// ---- 九つの星
const swirl=(()=>{const k=document.createElement('canvas');k.width=256;k.height=128;const x=k.getContext('2d');x.fillStyle='#555';x.fillRect(0,0,256,128);for(let i=0;i<260;i++){const u=random()*256,v=random()*128,r=6+random()*26,g=x.createRadialGradient(u,v,0,u,v,r),b=random()<.5;g.addColorStop(0,b?'rgba(255,255,255,.22)':'rgba(0,0,0,.26)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;for(const s of[-256,0,256]){x.setTransform(1,0,0,.45,s,v*.55);x.fillRect(0,0,256,290)}x.setTransform(1,0,0,1,0,0)}const t=new T.CanvasTexture(k);t.wrapS=T.RepeatWrapping;return t})();
const numT=(t,dark)=>{const k=document.createElement('canvas');k.width=k.height=160;const x=k.getContext('2d');x.font='400 104px "Zen Antique",serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=9;x.lineJoin='round';x.strokeStyle=dark?'rgba(255,248,232,.55)':'rgba(20,4,34,.62)';x.strokeText(t,80,86);x.fillStyle=dark?'#3a1650':'#fff3d4';x.fillText(t,80,86);const c=new T.CanvasTexture(k);c.colorSpace=T.SRGBColorSpace;return c};
const GL=['','#cfe0ff','#8a6ac0','#3fe0d6','#58e07c','#ffc83a','#e6ecff','#ff5a48','#ffe2b0','#b468ff'],orb=new T.SphereGeometry(.36,48,32),stars=[];
for(let s=1;s<=9;s++){const g=new T.Group(),c=D.ST[s][3],m=new T.Mesh(orb,new T.MeshPhysicalMaterial({color:c,roughness:s===6?.18:.12,metalness:s===6?.85:0,envMap:env,envMapIntensity:1.15,clearcoat:1,clearcoatRoughness:.04,emissive:new T.Color(GL[s]),emissiveMap:swirl,emissiveIntensity:.34}));
 m.material.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);totalEmissiveRadiance+=emissive*fr*1.25;')};
 const h=new T.Sprite(add(GL[s],.5));h.scale.setScalar(1.9);h.renderOrder=1;const t=new T.Sprite(new T.SpriteMaterial({map:numT(D.NUM[s],s===1||s===6||s===8||s===5),transparent:true,depthWrite:false}));t.scale.setScalar(.56);t.renderOrder=4;
 const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glowT,color:'#000',transparent:true,opacity:.6,depthWrite:false,blending:T.NormalBlending}));sh.material.alphaMap=glowT;sh.rotation.x=-PI/2;bd.G.add(sh);
 const mk=new T.Mesh(new T.RingGeometry(.40,.46,64),new T.MeshBasicMaterial({color:GL[s],transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));mk.rotation.x=-PI/2;bd.G.add(mk);
 g.add(m,h,t);bd.G.add(g);stars.push({s,g,m,h,t,sh,mk,p:V(),k:1,g1:.5,land:0,hist:[]})}
// 尾: 回る星の光の筋
const TN=22,tp=new Float32Array(9*TN*3),tc=new Float32Array(9*TN*3),ts=new Float32Array(9*TN),tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(tp,3));tg.setAttribute('color',new T.BufferAttribute(tc,3));tg.setAttribute('s',new T.BufferAttribute(ts,1));
const PV='attribute float s;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=max(s*h/-p.z,.0);}',PF='varying vec3 c;uniform sampler2D m;void main(){gl_FragColor=vec4(c*texture2D(m,gl_PointCoord).a,1.);}',pm=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{m:{value:glowT},h:{value:1}},vertexShader:PV,fragmentShader:PF});
const trail=new T.Points(tg,pm());trail.frustumCulled=false;bd.G.add(trail);
// 舞い上がる火の粉
const EN=110,ep=new Float32Array(EN*3),ec=new Float32Array(EN*3),es=new Float32Array(EN),eg=new T.BufferGeometry(),em=[];eg.setAttribute('position',new T.BufferAttribute(ep,3));eg.setAttribute('color',new T.BufferAttribute(ec,3));eg.setAttribute('s',new T.BufferAttribute(es,1));for(let i=0;i<EN;i++)em.push({x:(random()-.5)*9,y:random()*6-1,z:(random()-.5)*7,v:.12+random()*.3,f:random()*9,r:.02+random()*.045});const emb=new T.Points(eg,pm());emb.frustumCulled=false;sc.add(emb);
// 光る宮と、柱、波紋
const sect=(()=>{const sh=new T.Shape();sh.absarc(0,0,R2-.1,-PI/8,PI/8);sh.absarc(0,0,R3+.03,PI/8,-PI/8,true);return new T.Mesh(new T.ShapeGeometry(sh,24),new T.MeshBasicMaterial({color:'#ffb24a',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}))})();sect.rotation.x=-PI/2;const sg=new T.Group();sg.add(sect);sg.position.y=bd.top+.012;bd.G.add(sg);
const core=new T.Mesh(new T.CircleGeometry(R3-.02,64),sect.material.clone());core.rotation.x=-PI/2;core.position.y=bd.top+.012;bd.G.add(core);
const beam=new T.Mesh(new T.CylinderGeometry(.30,.42,7,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color()},o:{value:0},t:{value:0}},vertexShader:'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec2 u;varying float f;uniform vec3 c;uniform float o,t;void main(){float y=u.y;gl_FragColor=vec4(c*pow(1.-y,1.7)*pow(f,1.6)*(.85+.15*sin(y*40.-t*9.+u.x*12.))*o,1.);}'}));beam.visible=false;bd.G.add(beam);
const rip=Array.from({length:10},()=>{const m=new T.Mesh(new T.RingGeometry(.93,1,96),new T.MeshBasicMaterial({color:'#ffc56a',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));m.rotation.x=-PI/2;m.visible=false;m.a=1;bd.G.add(m);return m});const ripple=(p,c,z=1)=>{const m=rip.find(q=>q.a>=1);if(!m)return;m.a=0;m.z=z;m.position.set(p.x,bd.top+.02,p.z);m.material.color.set(c);m.visible=true};
// ---- 状態
const S={st:'pick',t:0,clk:0,A:0,v:0,sel:9,drag:null,tick:0,spin:0,ra:0,rv:0,cam:0,dim:1,sun:0,n:0,idle:0,par:[0,0]};
const front=s=>PI/2-(s-1)*TAU/9;S.A=front(rec.s||1);S.sel=rec.s||1;            // 手前に来た星が、選ばれている星
const ang=s=>S.A+(s-1)*TAU/9,norm=a=>((a+PI)%TAU+TAU)%TAU-PI;
const set=s=>{S.st=s;S.t=0},near=()=>{let b=1,d=9;for(let s=1;s<=9;s++){const q=abs(norm(ang(s)-PI/2));if(q<d){d=q;b=s}}return b};
function label(s){const q=D.ST[s];$('nm').textContent=q[0];$('kn').textContent=q[1];$('yr').textContent=D.years(s).filter(y=>y>=1945).join('　');document.documentElement.style.setProperty('--st',GL[s])}
function go(s){S.goal=S.A+norm(front(s)-S.A)}
$('pv').onclick=()=>{snd.start();touch();go(S.sel%9+1)};$('nx').onclick=()=>{snd.start();touch();go((S.sel+7)%9+1)};
const touch=()=>{S.idle=0;S.hand=1;$('hand').classList.add('off')};
const pt=new T.Vector2(),ray=new T.Raycaster();
cv.addEventListener('pointerdown',e=>{if(S.st!=='pick'||S.drag)return;snd.start();touch();S.drag={id:e.pointerId,x:e.clientX,A:S.A,lx:e.clientX,lt:performance.now(),m:0,y:e.clientY};S.goal=null;S.v=0;try{cv.setPointerCapture(e.pointerId)}catch{}});
addEventListener('pointermove',e=>{S.par=[e.clientX/innerWidth-.5,e.clientY/innerHeight-.5];const d=S.drag;if(!d||d.id!==e.pointerId)return;const k=2.6/min(cv.clientWidth,620),n=performance.now(),dx=e.clientX-d.lx;S.A-=dx*k;d.m+=abs(dx);const dt=max(.008,(n-d.lt)/1000);S.v=mix(S.v,-dx*k/dt,.45);d.lx=e.clientX;d.lt=n});
const up=e=>{const d=S.drag;if(!d||d.id!==e.pointerId)return;S.drag=null;if(performance.now()-d.lt>90)S.v=0;if(d.m<8&&e.type==='pointerup'){const b=cv.getBoundingClientRect();pt.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(pt,cam);let q=null,w=9;for(const s of stars){const r=ray.ray.distanceToPoint(s.g.getWorldPosition(V()));if(r<.62&&r<w){w=r;q=s}}if(q){go(q.s);return}}S.v=clamp(S.v,-9,9)};addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(S.st!=='pick'||e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='ArrowRight')$('nx').click();else if(e.key==='ArrowLeft')$('pv').click()});
$('snd').onclick=()=>{snd.start();const m=snd.toggle();$('snd').classList.toggle('m',m);$('snd').setAttribute('aria-label',m?'音を出す':'音を消す')};
document.addEventListener('visibilitychange',()=>{if(snd.c)document.hidden?snd.c.suspend():snd.c.resume()});
$('go').onclick=()=>{if(S.st!=='pick')return;snd.start();touch();S.sel=near();S.drag=null;S.goal=null;rec.s=S.sel;store.set(rec);ready(S.sel);set('spin');S.fast=0;$('haya').classList.remove('off');S.n=0;S.v0=S.v;for(const k of['pick','ttl'])$(k).classList.add('off');snd.rise(1.7);snd.taiko(.45);for(const f of fire)f.to=f===fire[8]?.0:1.25;S.sun1=.5};
function back(){if(S.st!=='read')return;snd.paper();$('maki').classList.add('off');$('stage').classList.remove('yomu');set('back');for(const s of stars){s.land=0;s.from=s.g.position.clone()}for(const f of fire)f.to=f===fire[8]?0:.72;S.A=front(S.sel);S.v=0;S.goal=null;S.sun1=0;label(S.sel)}
let Q=0;
const ORDER=[9,1,2,3,4,5,6,7,8].map(k=>(k-9+D.C+8)%9+1),T0=1.55,GAP=.30,SC=[62,64,67,69,71,74,76,79,81];
const home=s=>{const k=D.at(s,D.C),p=POS[k];return V(p[0]*1.28,bd.top+.36,p[1]*1.28)};
function step(dt){S.clk+=dt;S.t+=dt;const t=S.clk,w=cv.clientWidth,h=cv.clientHeight;
 if(S.st==='pick'){if(!S.drag){if(S.goal!=null){S.v=0;const d=S.goal-S.A;S.A+=d*(1-exp(-9*dt));if(abs(d)<.002){S.A=S.goal;S.goal=null}}else{S.A+=S.v*dt;S.v*=exp(-1.9*dt);if(abs(S.v)<1.1){const q=near(),d=norm(front(q)-S.A);S.v*=exp(-5*dt);S.A+=d*(1-exp(-7*dt))}}}
  const q=near();if(q!==S.sel){S.sel=q;label(q);snd.koto(.9);snd.rin(SC[q-1],.022,0,1.4);navigator.vibrate?.(4)}S.idle+=dt;if(S.idle>1.6&&!rec.s&&!S.hand){S.hand=1;$('hand').classList.remove('off')}}
 if(S.st==='spin'){const a=ease(S.t/1.3)*9.5*(1-ease((S.t-T0-.3)/2.2));S.A+=a*dt;S.rv=-a*1.15;while(S.n<9&&S.t>T0+S.n*GAP){const s=stars[ORDER[S.n]-1];s.land=S.t;s.from=s.g.position.clone();s.hit=0;S.n++}
  for(const s of stars)if(s.land&&!s.hit&&S.t-s.land>.52){s.hit=1;const i=ORDER.indexOf(s.s);snd.koto(1.5);snd.rin(SC[i],.075,0,3);ripple(s.g.position,GL[s.s],s.s===9?1.5:.9);if(s.s===D.C)fire[8].to=1.15;s.g1=1.4}
  if(S.t>T0+9*GAP+.55){set('show');const s=stars[S.sel-1];snd.taiko(.8);snd.rin(81,.11,.02,5);snd.rin(86,.07,.16,5);ripple(s.g.position,GL[S.sel],3.2);$('call').innerHTML='';const a=document.createElement('b'),b=document.createElement('span');a.textContent=D.ST[S.sel][0];b.textContent='今年は「'+D.MP[D.at(S.sel,D.C)][1]+'」場所へ';$('call').append(a,b);$('call').classList.remove('off');S.sun1=.9}}
 if(S.st==='show'&&S.t>2.5){set('read');S.fast=0;$('haya').classList.add('off');$('call').classList.add('off');scroll(S.sel);$('maki').classList.remove('off');$('stage').classList.add('yomu');snd.paper();S.sun1=.35}
 if(S.st==='back'&&S.t>1.1)set('pick'),$('pick').classList.remove('off'),$('ttl').classList.remove('off');
 const res=S.st==='show'||S.st==='read';S.ra+=(S.st==='pick'||S.st==='back'?0:S.rv)*dt;if(S.st!=='spin')S.rv=damp(S.rv,0,3,dt);bd.dial.rotation.y=-S.A*.5+S.ra;bd.disc.rotation.y=0;
 S.sun=damp(S.sun,S.sun1||0,1.6,dt);S.cam=damp(S.cam,S.st==='spin'?1:res?2:0,S.st==='spin'?1.6:2.1,dt);
 for(const s of stars){const a=ang(s.s),f=S.st==='pick'||S.st==='back'?max(0,1-abs(norm(a-PI/2))/(TAU/9))**1.3:0,bob=sin(t*1.3+s.s*1.7)*.035,sp=S.st==='spin'?ease(S.t/1.2):0,rr=2.42+sp*.25*sin(t*3+s.s);let p=V(cos(a)*rr,bd.top+.50+bob+f*.16+sp*(.5+.25*sin(t*2.2+s.s*2)),sin(a)*rr),k=mix(.80,1.42,f);
  if(s.land){const q=home(s.s),u=clamp((S.st==='spin'?S.t-s.land:9)/.52),e=ease(u);p=V().lerpVectors(s.from,q,e);p.y+=sin(u*PI)*.9;k=mix(.8,s.s===S.sel&&res?1.12:.80,e);if(u>=1)p.y+=sin(t*1.5+s.s)*.018}
  if(S.st==='back'){const u=ease(S.t/1.1);p.lerpVectors(s.from,p.clone(),u)}
  const me=s.s===S.sel,dm=res&&!me;s.g.position.copy(p);s.k=damp(s.k,k,9,dt);s.g.scale.setScalar(s.k);s.m.rotation.y=t*.25+s.s;s.g1=damp(s.g1,res?(me?1.25:.16):S.st==='spin'?.85:mix(.34,.95,f),S.st==='spin'?3:5,dt);s.h.material.opacity=s.g1*.62;s.h.scale.setScalar(1.55+s.g1*.9);s.m.material.emissiveIntensity=.16+s.g1*.42;s.m.material.envMapIntensity=damp(s.m.material.envMapIntensity,dm?.45:1.15,4,dt);
  const c=cam.position.clone().sub(bd.G.localToWorld(p.clone())).normalize().multiplyScalar(.40);s.t.position.copy(c);s.t.material.opacity=S.st==='spin'&&!s.hit?.35:dm?.55:1;const hgt=max(0,p.y-bd.top);s.sh.position.set(p.x,bd.top+.006,p.z);s.sh.scale.setScalar(s.k*(1.25+hgt*.5));s.sh.material.opacity=.62/(1+hgt*1.1);s.mk.position.set(p.x,bd.top+.014,p.z);s.mk.scale.setScalar(s.k*1.05);s.mk.material.opacity=damp(s.mk.material.opacity,f*.75+(res&&me?.9:0),8,dt);
  const o=(s.s-1)*TN;s.hist.unshift(p.clone());if(s.hist.length>TN)s.hist.pop();const fast=S.st==='spin'?1:0;s.tr=damp(s.tr||0,fast&&!s.hit?1:0,5,dt);const col=new T.Color(GL[s.s]);for(let i=0;i<TN;i++){const q=s.hist[i]||p,j=(o+i);tp[j*3]=q.x;tp[j*3+1]=q.y;tp[j*3+2]=q.z;const l=(1-i/TN)**1.6*s.tr*.5;tc[j*3]=col.r*l;tc[j*3+1]=col.g*l;tc[j*3+2]=col.b*l;ts[j]=.62*(1-i/TN*.7)}}
 tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=tg.attributes.s.needsUpdate=true;
 for(const f of fire){const u=f.material.uniforms,i=fire.indexOf(f);u.t.value+=dt*(.9+.2*(i%3));f.lit=damp(f.lit,f.to*(res&&i<8?.55:1),2.5,dt);u.o.value=f.lit*(.92+.08*sin(t*9+i*2));u.s.value=(i<8?.62:1.0)*(.78+.3*f.lit);f.glow.material.opacity=f.lit*.42*(.9+.1*sin(t*11+i));f.glow.scale.setScalar(i<8?1.25:2.0)}
 {const s=stars[S.sel-1],k=D.at(S.sel,D.C),on=res?1:0;const q=POS[k];sg.rotation.y=-Math.atan2(q[1],q[0]);sect.material.opacity=damp(sect.material.opacity,on&&k!=='中'?.30+.07*sin(t*2):0,4,dt);core.material.opacity=damp(core.material.opacity,on&&k==='中'?.34:0,4,dt);const o=beam.material.uniforms;o.t.value=t;o.c.value.set(GL[S.sel]);o.o.value=damp(o.o.value,S.st==='show'?.9:S.st==='read'?.45:0,4,dt);beam.visible=o.o.value>.01;beam.position.set(s.g.position.x,bd.top+3.5,s.g.position.z)}
 for(const m of rip)if(m.a<1){m.a+=dt/.95;const u=out(m.a);m.scale.setScalar(.25+u*1.25*m.z);m.material.opacity=(1-m.a)**1.5*.85;if(m.a>=1)m.visible=false}
 em.forEach((p,i)=>{p.y+=p.v*dt*(1+S.sun*2);if(p.y>5.5){p.y=-1.2;p.x=(random()-.5)*9}ep[i*3]=p.x+sin(t*.6+p.f)*.3;ep[i*3+1]=p.y;ep[i*3+2]=p.z;const l=(.35+.65*sin(t*2+p.f)**2)*clamp(p.y+1.2)*clamp((5.5-p.y)/2)*.75;ec[i*3]=l;ec[i*3+1]=l*.58;ec[i*3+2]=l*.24;es[i]=p.r*2.4});eg.attributes.position.needsUpdate=eg.attributes.color.needsUpdate=eg.attributes.s.needsUpdate=true;
 // カメラ
 const asp=w/h,pf=asp<1,el=mix(mix(.66,.98,clamp(S.cam)),.80,clamp(S.cam-1)),tv=Math.tan(cam.fov*PI/360),wid=mix(3.62,2.95,clamp(S.cam-1)),hig=mix(2.55,2.75,clamp(S.cam));const fy=S.fit||[.15,.66],c0=clamp(1-S.cam);let ds=max(wid/(tv*asp),hig/(tv*(pf?.52:.66)));ds=mix(ds,max(wid/(tv*asp),2.38/(tv*(fy[1]-fy[0]))),c0);ds=min(ds,40);
 const px=S.par[0],py=S.par[1];S.ax=damp(S.ax||0,px*.10,3,dt);S.ay=damp(S.ay||0,py*.05,3,dt);const e=el+S.ay;cam.position.set(sin(S.ax)*cos(e)*ds,sin(e)*ds,cos(S.ax)*cos(e)*ds);cam.lookAt(0,0,0);
 const yc=mix(mix(mix(fy[0],fy[1],.53),.47,clamp(S.cam)),pf?.27:.30,clamp(S.cam-1));cam.setViewOffset(w,h,-(S.cx||0)*w,(.5-yc)*h,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld();bd.G.position.y=sin(t*.55)*.05;bd.G.rotation.z=sin(t*.4)*.006;
 const u=bg.material.uniforms;u.t.value=t;u.a.value=asp;u.k.value=S.sun;u.p.value.set(S.ax*.10,-S.ay*.08);S.dim=damp(S.dim,res?.62:1,2,dt);u.d.value=S.dim;const ph=h*rd.getPixelRatio()/(2*tv);trail.material.uniforms.h.value=emb.material.uniforms.h.value=ph}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;const p=min(devicePixelRatio||1,w*h>700000?1.5:2,[2,1,.75,.5][Q]);rd.setPixelRatio(p);rd.setSize(w,h,false);comp.setPixelRatio(p);comp.setSize(w,h);bloom.setSize(w*p*.5,h*p*.5);cam.aspect=w/h;const a=$('ttl').getBoundingClientRect(),b=document.querySelector('#pick .hd').getBoundingClientRect();if(a.height&&b.height)S.fit=[(a.bottom+14)/h,(b.top-8)/h]}
addEventListener('pointerdown',()=>{if((S.st==='spin'&&S.t>.25)||S.st==='show')S.fast=1});addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&((S.st==='spin'&&S.t>.25)||S.st==='show'))S.fast=1});label(S.sel);new ResizeObserver(size).observe(cv);size();$('back').onclick=back;
let last=0,paused=false,ft=[],fn=0;
// 遅い機械では画質を下げる。1コマの時間を見て、段を上げていく（0=いちばんきれい）
function slow(ms){if(self.__kTest===2||ms>900||document.hidden||++fn<4||Q>2)return;ft.push(ms);if(ft.length<(ms>110?4:24))return;const m=ft.sort((x,y)=>x-y)[ft.length>>1];ft=[];if(m<42)return;Q=min(3,Q+(m>220?3:m>110?2:1));fn=0;bloom.enabled=Q<2;for(const t of[comp.renderTarget1,comp.renderTarget2]){t.samples=0;t.dispose()}size()}
// 時計は実際の時間で進める。コマ数が少なくても、演出の長さは変わらない
const frame=n=>{requestAnimationFrame(frame);if(paused)return;const ms=last?n-last:16;last=n;const dt=min(1,ms/1000)*(S.fast?5:1),k=max(1,Math.ceil(dt/.05));for(let i=0;i<k;i++)step(dt/k);if(Q&&S.st==='read'&&S.t>(Q>1?.3:1.5)){fn=0;ft=[];return}comp.render();slow(ms)};
for(let i=0;i<30;i++)step(.03);S.idle=0;comp.render();document.documentElement.dataset.ready='1';$('load').classList.add('off');requestAnimationFrame(frame);
if(self.__kTest)self.__k={q:()=>Q,S,stars,step,render:()=>comp.render(),pause:v=>paused=v,go:()=>$('go').click(),pick:s=>{S.A=front(s);S.sel=s;S.goal=null;S.v=0;label(s)},back,D,scr:n=>{const v=stars[n-1].g.getWorldPosition(V()).project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]}};
