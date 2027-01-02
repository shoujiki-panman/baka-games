// 布団から出社：本体
import {T,Z,END,shape,lerp,clamp,sm,gy,fr,wp,halfW,rng} from './futon-kit.js';
import {mats,makeMats,sleeve,buildWorld,I,itemMesh} from './futon-world.js';
import * as S from './futon-snd.js';
import {judge,TITLES} from './futon-result.js';
import {sharer,shot} from './share.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const TOTAL=60,H=3.5,CR=17,CAP=52;
let store={};try{store=JSON.parse(localStorage.getItem('futon')||'{}')}catch(e){}
const save=()=>{try{localStorage.setItem('futon',JSON.stringify(store))}catch(e){}};

const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.08;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
let dpr=Math.min(devicePixelRatio||1,2);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(75,1,.06,1500);scene.add(cam);
scene.fog=new T.Fog('#e8c9ad',60,520);
const sun=new T.DirectionalLight('#ffdcae',3.6),hemi=new T.HemisphereLight('#bcd4f2','#8b7a68',1.25),SD=V(-.40,.50,-.80).normalize();
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;Object.assign(sun.shadow.camera,{left:-20,right:20,top:24,bottom:-16,near:1,far:120});scene.add(sun,sun.target,hemi);
const lamp=new T.PointLight('#ffcf94',0,9,1.6);scene.add(lamp);
// 空
const sky=new T.Mesh(new T.SphereGeometry(1200,32,20),new T.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:{sd:{value:SD}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 sd;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.93,.66,.46),vec3(.50,.66,.86),smoothstep(0.,.26,y));c=mix(c,vec3(.13,.29,.58),smoothstep(.2,.9,y));float s=max(dot(v,sd),0.);c+=vec3(1.,.55,.25)*pow(s,9.)*.5+vec3(1.,.85,.6)*pow(s,700.)*6.;
 vec2 p=v.xz/(y+.16);float q=n(p*1.3)*.5+n(p*2.9)*.28+n(p*6.3)*.15+n(p*13.)*.07;q=smoothstep(.50,.78,q)*smoothstep(.03,.2,y);c=mix(c,mix(vec3(1.,.80,.64),vec3(1.,.96,.92),q),q*.8);
 float a=atan(v.x,-v.z)-.42;float m=.150-pow(abs(a)+.004,.82)*.42;m=min(m,.125+.004*sin(a*160.));if(v.y<m){float sn=smoothstep(.052,.075,v.y+.014*sin(a*90.)+.008*sin(a*210.));c=mix(vec3(.45,.47,.62),vec3(1.,.90,.86),sn);c=mix(vec3(.93,.68,.50),c,smoothstep(-.01,.085,v.y));}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));sky.frustumCulled=false;sky.renderOrder=-1;

// ---- 手 ----
const hand=new T.Group(),palm=new T.Group();hand.add(palm);let bones=[],W;
function makeHand(){const g=shape('hand'),u=g.userData;bones=u.bones.map((p,i)=>{const b=new T.Bone(),q=u.par[i]<0?[0,0,0]:u.bones[u.par[i]];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);return b});u.par.forEach((p,i)=>p>=0&&bones[p].add(bones[i]));
  const m=new T.SkinnedMesh(g,new T.MeshPhysicalMaterial({vertexColors:true,roughness:.52,sheen:.6,sheenColor:new T.Color('#ff8f70'),sheenRoughness:.5}));m.add(bones[0]);m.bind(new T.Skeleton(bones));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;palm.add(m);palm.scale.setScalar(H);
  // 袖口
  const pr=[];for(let i=0;i<=26;i++){const t=i/26;pr.push(new T.Vector2(.0375+.006*Math.sin(t*Math.PI)+(t<.25?.002*Math.sin(t*50):0)-(t<.02?.006:0)+.004*Math.sin(t*19),.022+t*.075))}
  const c=new T.LatheGeometry(pr,28);c.rotateX(Math.PI/2);const cu=new T.Mesh(c,new T.MeshStandardMaterial({color:'#fff3da',roughness:.95,side:2}));cu.castShadow=true;palm.add(cu);
  for(const z of[.034,.041]){const r=new T.Mesh(new T.TorusGeometry(.0425,.0016,6,28),new T.MeshStandardMaterial({color:'#2f6fd0'}));r.position.z=z;palm.add(r)}
  scene.add(hand)}
const pose={};
function setPose(t,dt){ // 指の形をなめらかに変える
  const k=1-Math.exp(-dt*(pose.f||22));for(let f=0;f<5;f++)for(let j=0;j<3;j++){const b=bones[1+f*3+j],tx=t.c[f][j],ty=j?0:(t.s||0)*(f-2.2)*-.10;b.rotation.x+=(-tx-b.rotation.x)*k;b.rotation.y+=(ty-b.rotation.y)*k}}
const P={};
function handPose(dt){
  const c=[];let s=0,pitch=0,roll=0,bob=0;const m=P.pose;pose.f=24;
  if(m==='run'){const a=P.ph;for(let f=0;f<5;f++){const o=[0,2.6,.5,3.4,1.4][f],w=Math.sin(a+o),u=Math.cos(a+o);c.push(f?[.42+w*.52,.50+Math.max(0,u)*.62,.30]:[.32+w*.22,.25,.15])}s=.8;pitch=.30+.06*Math.sin(a*2);bob=.05*Math.abs(Math.sin(a));roll=.07*Math.sin(a);pose.f=60}
  else if(m==='air'){for(let f=0;f<5;f++)c.push([-.20,.12,.10]);s=2.0;pitch=clamp(P.vy*.05,-.3,.4)}
  else if(m==='grip'){for(let f=0;f<5;f++)c.push(f?[1.05,1.25,.8]:[.75,.6,.5]);pitch=.05}
  else if(m==='slap'){for(let f=0;f<5;f++)c.push([-.12,.06,.04]);s=1.4;pitch=P.sp||0}
  else if(m==='peek'){for(let f=0;f<5;f++)c.push([.25+.18*Math.sin(P.ph+f),.35,.2]);pitch=.15}
  else{for(let f=0;f<5;f++)c.push(f?[.55+.12*Math.sin(P.ph+f*2),.7,.5]:[.3,.3,.2]);pitch=.1}
  setPose({c,s},dt);palm.rotation.set(pitch,0,roll);palm.position.y=bob}

// ---- 腕（袖）----
const MX=4200,SG=13;const arm={n:0,p:new Float32Array(MX*3),s:new Float32Array(MX),vy:new Float32Array(MX),fix:new Uint8Array(MX),L:new Float32Array(MX)};let armM;
function makeArm(){const g=new T.BufferGeometry(),ix=[];for(let i=0;i<MX-1;i++)for(let j=0;j<SG-1;j++){const a=i*SG+j;ix.push(a,a+SG,a+1,a+1,a+SG,a+SG+1)}
  for(const[k,n]of[['position',3],['normal',3],['uv',2]]){const a=new T.BufferAttribute(new Float32Array(MX*SG*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a)}g.setIndex(ix);
  armM=new T.Mesh(g,sleeve('#fff3da','#2f6fd0','#9cc0ee'));armM.material.side=2;armM.frustumCulled=false;armM.castShadow=armM.receiveShadow=true;scene.add(armM)}
function push(x,y,z,s,fix=0){if(arm.n>=MX-2)return;const i=arm.n++;arm.p[i*3]=x;arm.p[i*3+1]=y;arm.p[i*3+2]=z;arm.s[i]=s;arm.vy[i]=0;arm.fix[i]=fix;arm.L[i]=i?arm.L[i-1]+Math.hypot(x-arm.p[i*3-3],y-arm.p[i*3-2],z-arm.p[i*3-1]):0}
const _a=V(),_b=V(),_c=V(),_t=V(),_u=V(),_w=V();
function skin(from,to,wrist){ // from〜toの輪を作り直す。toは手首
  if(from<=1)from=0;
  const g=armM.geometry,A=g.attributes.position.array,Nn=g.attributes.normal.array,U=g.attributes.uv.array,get=(i,v)=>i>=to?v.copy(wrist):v.fromArray(arm.p,Math.max(0,i)*3);
  for(let i=from;i<=to;i++){get(i-1,_a);get(i+1,_b);get(i,_c);_t.subVectors(_b,_a);if(_t.lengthSq()<1e-8)_t.set(0,0,-1);_t.normalize();_u.set(0,1,0);if(Math.abs(_t.y)>.95)_u.set(1,0,0);_w.crossVectors(_t,_u).normalize();_u.crossVectors(_w,_t);
    const L=i>=to&&to?arm.L[to-1]+_c.distanceTo(_a):arm.L[i],r=.108+.006*Math.sin(L*5.1)+.004*Math.sin(L*13);
    for(let j=0;j<SG;j++){const a=j/(SG-1)*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=(i*SG+j),x=_w.x*c+_u.x*s,y=_w.y*c+_u.y*s,z=_w.z*c+_u.z*s;A[k*3]=_c.x+x*r;A[k*3+1]=_c.y+y*r;A[k*3+2]=_c.z+z*r;Nn[k*3]=x;Nn[k*3+1]=y;Nn[k*3+2]=z;U[k*2]=j/(SG-1);U[k*2+1]=L/1.1}}
  for(const k of['position','normal','uv']){const a=g.attributes[k];a.addUpdateRange(from*SG*a.itemSize,(to-from+1)*SG*a.itemSize);a.needsUpdate=true}
  g.setDrawRange(0,to*(SG-1)*6)}
const wrist=V();
function armStep(dt){const a=Math.max(1,arm.n-70);for(let i=a;i<arm.n;i++){if(arm.fix[i])continue;const g=gy(arm.s[i])+.115,y=arm.p[i*3+1];if(y>g){arm.vy[i]-=22*dt;arm.p[i*3+1]=Math.max(g,y+arm.vy[i]*dt)}else arm.p[i*3+1]=g}
  wrist.set(0,0,.075).applyEuler(palm.rotation).multiplyScalar(H).add(palm.position).applyQuaternion(hand.quaternion).add(hand.position);wrist.y=Math.max(wrist.y,gy(P.s-.3)+.11);
  const l=arm.n-1;if(l<0||Math.hypot(wrist.x-arm.p[l*3],wrist.y-arm.p[l*3+1],wrist.z-arm.p[l*3+2])>.55)push(wrist.x,wrist.y,wrist.z,P.s-.3);
  skin(a-1,arm.n,wrist)}
function loop(it){if(it.k==='tsuri')return; // つかんだ物に袖を巻く
  const r=it.r+.13,c=it.m.position,y0=gy(it.s)+Math.min(it.y-gy(it.s),1.1);fr(it.s,F);for(let i=0;i<20;i++){const a=i/20*Math.PI*3.4+Math.PI*.5-F.h;push(c.x+Math.cos(a)*r,y0-.12+i*.013,c.z+Math.sin(a)*r,it.s,1)}}

// ---- 状態 ----
const F={},G={mode:'load',t:0,clock:0,shake:0,slow:0,fov:75};
let down=false,px=0,keyL=0,keyR=0,best=null;
function reset(){
  Object.assign(P,{s:.05,x:0,tx:0,y:.4,vy:0,v:5,air:false,pose:'peek',ph:0,dive:null,stun:0,inv:0});
  Object.assign(G,{t:0,clock:0,got:[],hits:0,per:0,mx:0,ch:0,late:false,left:0,done:false,shake:0,bi:0,miss:0,go:0,taught:0,lastTick:99});
  arm.n=0;push(0,.32,.95,0,1);push(0,.33,.7,0,1);push(0,.34,.45,0,1);
  if(W)for(const i of W.items){if(!i.home)i.home=[i.m.position.clone(),i.m.rotation.clone()];i.got=i.gone=i.held=false;i.m.visible=true;i.m.position.copy(i.home[0]);i.m.rotation.copy(i.home[1]);i.m.scale.setScalar(1);i.wob=0}
  if(W)for(const p of W.people){p.hit=null;p.t0=0;p.cur=p.s}
  if(bossG)bossG.visible=false;cam.clearViewOffset();scene.userData.ceil.visible=true;down=false}
let bossG;
function say(t,sub){const m=$('msg');m.classList.remove('p');m.textContent=t;if(sub){const s=document.createElement('small');s.textContent=sub;m.append(s)}void m.offsetWidth;m.classList.add('p')}
const reach=()=>clamp(P.v*.42,7,19);
function find(k=1){const R=reach()*k;let b=null,bs=9;for(const i of W.items){if(i.got)continue;const d=i.s-P.s;if(d<.7)continue;if(d>R)break;const dx=Math.abs(i.x-P.x);if(dx>1.9)continue;const c=Math.abs(d/R-.42)*1.1+dx*.55;if(c<bs){bs=c;b=i}}return b}
function release(){
  if(G.mode!=='run'||P.dive||P.stun>0)return;const it=find();
  if(it){const r=(it.s-P.s)/reach(),q=r>.2&&r<.62;P.dive={it,q,t:0,d:clamp((it.s-P.s)/(P.v*1.7+9),.07,.26),s:P.s,x:P.x,y:P.y};P.pose='air';S.fx.jump();return}
  if(!P.air){P.air=true;P.vy=5.6;P.pose='air';S.fx.jump();if(find(1.7)){G.ch=0;G.miss++}}}
function grab(d){const it=d.it;it.got=true;it.wob=1;G.got.push(it);P.s=it.s;P.x=it.x;P.y=it.y;P.tx=clamp(it.x*.7,-halfW(P.s),halfW(P.s));if(P.s>54&&it.k!=='tsuri'&&it.k!=='bucho'){const sd=Math.sign(it.x)||1;it.m.position.copy(wp(it.s,it.x+sd*.75,it.m.position.y,tmp))}P.side=it.k==='tsuri'?0:-(Math.sign(it.x)||1)*.5;loop(it);
  if(d.q){G.per++;G.ch++;G.mx=Math.max(G.mx,G.ch)}else G.ch=0;
  P.v=Math.min(CAP,P.v+(d.q?4.4+Math.min(1.8,G.ch*.2):2));P.vy=4.4;P.air=true;P.dive=null;P.pose='grip';P.gt=.16;P.inv=.25;G.slow=d.q?.07:.03;G.shake=Math.max(G.shake,d.q?.16:.08);S.fx.grab(d.q);
  if(it.k==='alarm')S.fx.alarm();say(I[it.k][0],d.q?(G.ch>2?G.ch+'連続でわしづかみ':'わしづかみ'):'なんとかつかんだ');navigator.vibrate?.(d.q?18:8)}
const BIG={post:1,denchu:1,jihan:1,taxi:1,shingo:1,pole:1,juku:1,copy:1,kaisatsu:0,mizu:1};
const OW=['えっ','腕!?','うわっ','袖…?','なに今の'];
function hit(o,big){if(P.inv>0)return;G.hits++;G.ch=0;P.v=Math.max(7,P.v*(big?.42:.5));P.stun=.28;P.inv=.9;P.air=true;P.vy=3.2;P.pose='limp';G.shake=.4;S.fx.hit();navigator.vibrate?.(60);
  if(o.p){o.p.hit=G.wt;o.p.dx=(o.p.x>=P.x?1:-1)*1.3;say(OW[G.hits%5])}else say('ゴンッ')}
function run(dt){
  G.clock+=dt;P.ph+=dt*(9+P.v*.62);
  P.side=(P.side||0)*Math.exp(-dt*2.2);const w=halfW(P.s+P.v*.1);if(keyL||keyR)P.tx+=(keyR-keyL)*dt*9;P.tx=clamp(P.tx,-w,w);
  if(P.dive){const d=P.dive;d.t+=dt;const k=Math.min(1,d.t/d.d),e=k*k*(3-2*k)*.4+k*.6;P.s=lerp(d.s,d.it.s,e);P.x=lerp(d.x,d.it.x,e);P.y=lerp(d.y,d.it.y,Math.sin(e*Math.PI/2))+Math.sin(e*Math.PI)*.35;if(k>=1)grab(d);return}
  if(P.stun>0)P.stun-=dt;if(P.inv>0)P.inv-=dt;if(P.gt>0&&(P.gt-=dt)<=0)P.pose='air';
  P.v+=(CR-P.v)*(P.v>CR?.22:1.1)*dt;const s0=P.s;P.s+=P.v*dt*(P.stun>0?.5:1);
  const ox=P.x;P.x+=(P.tx-P.x)*(1-Math.exp(-dt*12));P.lean=lerp(P.lean||0,clamp((P.x-ox)/dt*.05,-.6,.6),.2);
  const g=gy(P.s);if(P.air){P.vy-=17*dt;P.y+=P.vy*dt;if(P.y<=g+.17&&P.vy<0){P.y=g+.17;P.air=false;P.vy=0;P.pose='run'}}else{if(P.y>g+.17+.5){P.air=true;P.vy=0;P.pose='air'}else P.y=g+.17}
  if(!P.air){G.st=(G.st||0)+dt*(9+P.v*.62);if(G.st>1.8){G.st=0;S.fx.step()}}
  // 当たり
  if(P.inv<=0){const h=P.y-g;for(const o of W.obs){const os=o.p?(o.p.cur??o.s):o.s;if(os<s0-o.d-.3)continue;if(o.s>P.s+20)break;if(o.p&&o.p.hit!=null)continue;const ox=o.car?o.car.x:o.x;if(os>s0-o.d&&os<=P.s+o.d&&Math.abs(ox-P.x)<o.hw+.2&&h<o.h){hit(o);break}}
    if(P.inv<=0)for(const i of W.items){if(i.got||!BIG[i.k]||i.s<s0-.2)continue;if(i.s>P.s+.2)break;if(Math.abs(i.x-P.x)<i.r+.1){hit(i,1);i.wob=.6;break}}}
  if(P.s>=END){P.s=END;return stamp()}
  if(G.clock>=TOTAL)return late();
  const l=TOTAL-G.clock;if(l<10&&Math.ceil(l)<G.lastTick){G.lastTick=Math.ceil(l);S.fx.tick()}
}
function stamp(){G.left=TOTAL-G.clock;G.mode='slap';G.t=0;P.pose='slap';S.fx.jump();P.y0=P.y;P.x0=P.x;$('ring').style.opacity=0}
function late(){G.late=true;G.left=0;G.mode='stop';G.t=0;P.pose='limp';S.fx.chime();say('9時です','間に合わなかった');$('ring').style.opacity=0}
function startBack(){G.mode='back';G.t=0;$('clk').textContent='帰宅中';G.s1=P.s;G.x1=P.x;G.T=clamp(2.6+P.s/300,3,8.2);P.pose='grip';S.fx.whip();G.bn=0;G.br=.3;G.rest=[...G.got].sort((a,b)=>b.s-a.s);G.armN=arm.n;say('帰る','シュルルルル')}
function back(dt){const k=Math.min(1,G.t/G.T),e=k<.12?k*k*3.2:lerp(.046,1,1-Math.pow(1-(k-.12)/.88,1.35)),s=lerp(G.s1,-.2,e);P.v=Math.abs(P.s-s)/Math.max(dt,.001);P.s=s;P.x=lerp(P.x,halfW(s)*.25*Math.sin(s*.03),.15);P.y=lerp(P.y,gy(s)+.95+.1*Math.sin(G.t*30),.3);P.ph+=dt*20;
  while(G.rest.length&&G.rest[0].s>s){const i=G.rest.shift();i.held=true;i.hi=G.bn++;i.ht=0;const a=i.hi*2.399,u=1-2*((i.hi*.618)%1),R=.35+Math.cbrt(i.hi+1)*.36;i.off=V(Math.cos(a)*Math.sqrt(1-u*u)*R,u*R*.75,-Math.sin(a)*Math.sqrt(1-u*u)*R*.6);i.from=i.m.position.clone();i.rot=[a,u*3,a*.7];i.m.visible=true;S.fx.yank(Math.min(i.hi,34));G.shake=Math.max(G.shake,.09);if(i.hi%2===0||i.k==='bucho'||i.k==='taxi')say(I[i.k][0],(i.hi+1)+'個目')}
  while(arm.n>3&&arm.s[arm.n-1]>s-.6)arm.n--;
  if(k>=1)crash()}
const SC={denchu:.42,taxi:.46,juku:.36,jihan:.8,shingo:.75,post:.85,kaisatsu:.75,copy:.85};
function crash(){G.mode='room';G.t=0;$('fl').style.transition='none';$('fl').style.opacity=1;requestAnimationFrame(()=>{$('fl').style.transition='opacity .6s';$('fl').style.opacity=0});S.fx.boom();G.shake=.7;scene.userData.ceil.visible=false;$('hud').hidden=true;
  P.s=.35;P.x=.3;P.y=.17;P.pose='limp';arm.n=3;place(0);G.busy=0;G.cp=0;
  const BS=G.bs=G.got.some(i=>i.k==='bucho'),r=rng(G.got.length*7+3),hm={};G.drops=[];const L=[...G.got].slice(-46).sort((a,b)=>(SC[b.k]?1:0)-(SC[a.k]?1:0));
  G.got.forEach(i=>{i.held=true;i.m.visible=false});L.forEach((i,n)=>{i.held=true;let x,z,b=9;for(let q=0;q<7;q++){const tall=/chochin|nobori|pole|tomare|denchu|juku|shingo|jihan|kasa|kanyo|taxi|post/.test(i.k),X=(tall&&BS?1:r()<.5?-1:1)*(tall||r()<.72?1.35+r()*1.2:r()*1.2),Z=Math.abs(X)<1.3||(BS&&X<0)?-2.1+r()*1.1:-1.9+r()*4.6;if(i.k==='bucho')break;const h=hm[(X*1.1|0)+','+(Z*1.1|0)]||0,c=h+(Math.abs(X)<1.1&&Z>-.6?.5:0);if(c<b){b=c;x=X;z=Z}}if(x==null){x=1.9;z=.5;b=0}const K=(x*1.1|0)+','+(z*1.1|0),sc=(SC[i.k]||.9);hm[K]=(hm[K]||0)+(SC[i.k]?.55:.34);
    i.m.scale.setScalar(sc);const tip=i.k==='denchu'||i.k==='tomare'||i.k==='nobori'||i.k==='juku';G.drops.push({i,x,z,y:b*.8-(i.k==='tsuri'?1.4*sc:0),t:.05+n*Math.min(.075,2/L.length),rx:tip?-.25-r()*.35:(b>.3?(r()-.5)*.9:0),rz:(r()-.5)*(tip?.8:b>.3?.8:.12),ry:r()*6.3,d:0})})}
function room(dt){for(const d of G.drops){const k=clamp((G.t-d.t)/.42,0,1);d.i.m.visible=k>0;if(d.i.k==='bucho'){d.i.m.visible=false;if(k>=1&&!d.d){d.d=1;bossG.visible=true;bossG.position.set(-1.98,0,.75);S.fx.boom()}continue}
    d.i.m.position.set(lerp(0,d.x,k),lerp(1.2,d.y,k)+Math.sin(k*Math.PI)*1.5,lerp(-5.2,d.z,k));d.i.m.rotation.set(d.rx+(1-k)*7,d.ry,d.rz+(1-k)*5);if(k>=1&&!d.d){d.d=1;if(Math.random()<.5)S.fx.drop();G.shake=Math.max(G.shake,.05)}}
  if(!G.done&&G.t>2.9+(G.drops.length>8?.6:0)){G.done=true;showEnd()}}
const fmt=l=>{const c=Math.max(0,Math.floor((TOTAL-l)*100)),s=Math.min(59,c/100|0);return`8:59:${String(s).padStart(2,'0')}.${String(c%100).padStart(2,'0')}`};
function showEnd(){const cnt={};G.got.forEach(i=>cnt[i.k]=(cnt[i.k]||0)+1);const g={cnt,n:G.got.length,hits:G.hits,per:G.per,mx:G.mx,late:G.late,left:G.left,s:G.s1,seen:(store.t||{})[2],have:store.t||{}},r=judge(g),L=Math.round(G.s1);
  store.t=store.t||{};const nw=!store.t[r.id];store.t[r.id]=1;if(!G.late&&(!store.b||G.left>store.b))store.b=G.left;if(L>(store.l||0))store.l=L;save();
  $('tm').textContent=G.late?`${L}m伸びたところで9時`:`${fmt(G.left)} 打刻`;$('st').textContent=G.late?'遅刻':'出勤';$('nm').textContent=r.n;$('why').textContent=r.w;
  $('say').replaceChildren(...r.say.map(([a,b])=>{const li=document.createElement('li'),e=document.createElement('b');e.textContent=a;li.append(e,b);return li}));
  const l=Object.entries(cnt).map(([k,n])=>I[k][0]+(n>1?'×'+n:'')).join('、');$('got').textContent=`持ち帰った物 ${G.got.length}個${l?'：'+l:''}。称号 ${Object.keys(store.t).length}/${TITLES.length}${nw?'（新しい称号）':''}`;
  G.txt=`【布団から出社】\n${G.late?`遅刻。腕は${L}mまで伸びた`:`${fmt(G.left)}に打刻`}\n称号「${r.n}」\n${r.w}\n布団に持ち帰った物：${G.got.length}個`;
  $('end').hidden=false;$('snd').hidden=true;$('end').scrollTop=0;G.mode='end';G.cp=0;mkShare();(G.late?S.fx.don:S.fx.stamp)()}

// ---- 配置とカメラ ----
const cp=V(),cl=V(),tmp=V();let first=true;
function place(){fr(P.s,F);wp(P.s,P.x,P.y,hand.position);hand.rotation.set(0,-F.h-(P.lean||0)*.7,-(P.lean||0)*.6,'YXZ')}
function light(s){let h=1.25,c=0;const b=(a,z)=>sm(a,z,s);
  const ind=s<52?1:s>1468?1:0,bed=1-sm(4,9,s);h=s<54?lerp(1.15,.42,bed):s<405?1.05:s<745?1.2:s<778?1.8:s<840?1.35:s<1046?1.5:s<1468?1.05:2.0;hemi.intensity+=(h-hemi.intensity)*.12;hemi.color.set(bed>.5?'#8fb0e6':'#bcd4f2').lerp(_col.set('#fff3e2'),ind&&bed<.5?.8:0);sun.intensity=ind?0.0:4.3;hemi.groundColor.set(ind?(bed>.5?'#5a6680':'#d8d2c8'):s>836&&s<1046?'#b9b4aa':'#8b7a68');
  lamp.intensity=0;ren.toneMappingExposure+=((bed>.5?1.25:1.08)-ren.toneMappingExposure)*.1;scene.environmentIntensity=ind?lerp(.55,.25,bed):.6;scene.fog.near=ind?25:60;scene.fog.far=ind?260:520}
const _col=new T.Color();
function camera(dt,rt){
  const pt=cam.aspect<.8,m=G.mode;let f=pt?76:62;
  if(m==='run'||m==='slap'||m==='stop'){const v=clamp((P.v-14)/46,0,1),dist=2.75-.3*v,s=P.s-dist,hw=halfW(Math.max(s,0)),cx=clamp(P.x*.6+(P.side||0),-hw-.1,hw+.1);let y=gy(Math.max(s,P.s>1046&&s<1052?1052:s))+1.5+(P.y-gy(P.s)-.17)*.5;if(P.s>1040&&P.s<1075)y=Math.max(y,P.y+.75);
    wp(s,cx,y,cp);wp(P.s+5.5,P.x*.55,Math.min(P.y,gy(P.s)+1.0)+.42,cl);if(P.s>1040&&P.s<1080)cl.y=P.y+.1;f+=v*22;
    if(s>836&&s<1046)cp.y=Math.min(cp.y,gy(s)+2.0);if(s<54)cp.y=Math.min(cp.y,2.1);if(first){cam.position.copy(cp);camL.copy(cl);first=false}const k=1-Math.exp(-dt*17);cam.position.lerp(cp,k);tmp.subVectors(cp,cam.position);if(tmp.length()>.8)cam.position.copy(cp).addScaledVector(tmp.normalize(),-.8);camL.lerp(cl,1-Math.exp(-dt*22));if(m==='slap'){f-=12*sm(0,.4,G.t)}}
  else if(m==='back'){const R=.8+Math.cbrt(G.bn)*.42;const s=P.s+3.0+R*1.9,hw=halfW(s);wp(s,clamp(P.x*.5+.35,-hw,hw),gy(s)+1.5+R*.45,cp);if(P.s<54||(P.s>845&&P.s<1040))cp.y=Math.min(cp.y,gy(s)+2.0);wp(P.s-7,0,gy(Math.max(0,P.s-7))+.7,cl);cam.position.copy(cp);camL.copy(cl);first=false;f+=18}
  else if(m==='room'||m==='end'){const a=.18*Math.sin(rt*.22);cp.set((G.bs?-1.15:-.7)+a*3,4.7,-4.9);cl.set(G.bs?-.95:.05,.2,.25);cam.position.copy(cp);camL.copy(cl);f=pt?72:52;const k=m==='end'?(G.cp=Math.min(1,(G.cp||0)+dt*2)):0,w=innerWidth,h=innerHeight;if(k){const e=sm(0,1,k);w>h&&h<=560?cam.setViewOffset(w,h,w*.27*e,0,w,h):cam.setViewOffset(w,h,0,h*.27*e,w,h)}}
  else{const t=rt;cp.set(1.35-.15*Math.sin(t*.25),1.12,-2.1);cl.set(.02,.50,.9);if(m==='film'){const k=sm(1.9,3.4,G.t);cp.lerp(tmp.set(.0,.95,2.2),0);cp.y+=.25*k}cam.position.copy(cp);camL.copy(cl);f=pt?62:44;first=true}
  if(G.shake>0){G.shake=Math.max(0,G.shake-dt*1.4);const a=G.shake*.22;cam.position.x+=(Math.random()-.5)*a;cam.position.y+=(Math.random()-.5)*a}
  G.fov+=(f-G.fov)*Math.min(1,dt*7);cam.fov=G.fov;cam.up.set(0,1,0);cam.lookAt(camL);if(m==='run')cam.rotateZ(-(P.lean||0)*.09);cam.updateProjectionMatrix()}
const camL=V();
// 速度線
const LN=64,lg=new T.BufferGeometry(),la=new Float32Array(LN*6),ls=[];lg.setAttribute('position',new T.BufferAttribute(la,3));const lines=new T.LineSegments(lg,new T.LineBasicMaterial({color:'#fff',transparent:true,opacity:0,fog:false,depthTest:false}));lines.frustumCulled=false;cam.add(lines);for(let i=0;i<LN;i++)ls.push([Math.random()*6.28,1.3+Math.random()*1.7,-Math.random()*22]);
function speed(dt){const v=G.mode==='run'||G.mode==='back'?clamp((P.v-26)/40,0,1):0;lines.material.opacity=v*.42;lines.visible=v>.02;if(!v)return;const d=G.mode==='back'?-1:1;ls.forEach((l,i)=>{l[2]+=d*dt*P.v*.9;if(l[2]>0)l[2]=-22;if(l[2]<-22)l[2]=0;const x=Math.cos(l[0])*l[1],y=Math.sin(l[0])*l[1];la.set([x,y,l[2],x,y,l[2]-1.2-v*2.2],i*6)});lg.attributes.position.needsUpdate=true}
function hud(){
  if(G.mode==='run'){const l=Math.max(0,TOTAL-G.clock);$('clk').textContent=fmt(l).slice(0,7);$('clk').classList.toggle('hot',l<10)}
  document.querySelector('#way i').style.width=clamp(P.s/END*100,0,100)+'%';$('len').textContent=Math.max(0,P.s|0)+'m';
  const r=$('ring');best=G.mode==='run'&&!P.dive?find(1.8):null;if(best){wp(best.s,best.x,best.y,tmp).project(cam);const k=(best.s-P.s)/reach(),ok=k>.2&&k<.62&&P.stun<=0,sc=clamp(.55+Math.max(0,k-.42)*1.5,.55,2.4)*(ok?1.15:1);r.style.opacity=k<1.8?(ok?1:.65):0;r.style.transform=`translate(${(tmp.x*.5+.5)*innerWidth}px,${(-tmp.y*.5+.5)*innerHeight}px) scale(${sc})`;r.classList.toggle('ok',ok)}else r.style.opacity=0;
  const h=$('hint');if(G.mode==='run'&&(store.p||0)<2&&P.s<120){let t='';if(G.got.length===0)t=best&&(best.s-P.s)/reach()<.62?'いま離す!':'なぞって輪に寄せる';else if(G.got.length<3)t='もう一度触れて、緑で離す';h.hidden=!t;h.textContent=t}else h.hidden=true}
// ---- 毎フレーム ----
G.wt=0;
function step(dt){G.wt+=dt;G.t+=dt;const m=G.mode;
  if(m==='title'||m==='film'){P.ph+=dt*3;if(m==='film')film()}
  if(m==='run'){if(G.slow>0){G.slow-=dt;dt*=.12}let n=Math.ceil(dt/.012);for(let i=0;i<n&&G.mode==='run';i++)run(dt/n)}
  else if(m==='slap'){const k=clamp(G.t/.34,0,1);P.s=END+k*.75;P.x=lerp(P.x0,0,k);P.y=lerp(P.y0,1.22,k)+Math.sin(k*Math.PI)*1.0;P.sp=lerp(.9,-.25,k);if(k>=1&&!G.done){G.done=true;S.fx.stamp();G.shake=.5;say('打刻',fmt(G.left));navigator.vibrate?.(80)}if(G.t>1.5){G.done=false;startBack()}}
  else if(m==='stop'){P.y=lerp(P.y,gy(P.s)+.17,.1);if(G.t>1.9)startBack()}
  else if(m==='back')back(dt);else if(m==='room')room(dt);
}
function film(){const f=$('film'),L=[[0,'午前8時58分'],[1.1,'外は、−2℃'],[2.3,'出たくない'],[3.4,'']];let t='';for(const[a,b]of L)if(G.t>=a)t=b;if(f.textContent!==t){f.textContent=t;if(t)S.fx.don()}if(G.t>3.5)begin()}
function begin(){$('film').hidden=true;reset();G.mode='run';P.pose='air';P.air=true;P.vy=3.2;P.y=.5;$('hud').hidden=false;first=true;S.fx.alarm();S.fx.grab(1);say('始業まで60秒')}
function bundle(dt){if(G.mode!=='back')return;fr(P.s,F);const c=Math.cos(-F.h),sn=Math.sin(-F.h);for(const i of G.got){if(!i.held)continue;i.ht=Math.min(1,i.ht+dt*7);const o=i.off,z=o.z-.75-Math.cbrt(G.bn)*.3;tmp.set(hand.position.x+o.x*c+z*sn,hand.position.y+o.y+.1,hand.position.z-o.x*sn+z*c);i.m.position.lerpVectors(i.from,tmp,i.ht);i.m.rotation.set(i.rot[0]+G.t*.7,i.rot[1],i.rot[2]);const s=SC[i.k]?SC[i.k]*.55:.72;i.m.scale.setScalar(lerp(1,s,i.ht));}}
function frame(dt){step(dt);const m=G.mode;place();handPose(dt);
  if(m==='title'||m==='film'){const k=m==='film'?sm(2.5,3.3,G.t):0;hand.position.set(0,.27,lerp(.50,.06,k)-.02*Math.sin(G.wt*1.5));}
  hand.updateMatrixWorld(true);
  if(m==='run'||m==='slap'||m==='stop')armStep(dt);else if(m==='back'){wrist.set(0,0,.075*H).applyQuaternion(hand.quaternion).add(hand.position);if(arm.n>2)skin(Math.max(1,arm.n-3),arm.n,wrist)}else{wrist.set(0,0,.075).applyEuler(palm.rotation).multiplyScalar(H).add(palm.position).applyQuaternion(hand.quaternion).add(hand.position);if(m==='room'||m==='end'){if(arm.n===3)skin(1,3,wrist)}else skin(1,1,wrist)}
  bundle(dt);const bk=m==='back';W.update(m==='room'||m==='end'?0:P.s,G.wt,dt,bk);
  for(const i of W.items)if(i.wob>0&&!i.held){i.wob=Math.max(0,i.wob-dt*1.6);i.m.rotation.z=i.home[1].z+Math.sin(i.wob*26)*i.wob*.22}
  camera(dt,G.wt);light(Math.max(0,P.s));speed(dt);sky.position.copy(cam.position);
  const q=m==='room'||m==='end'?tmp.set(0,0,-1):wp(P.s+(bk?-9:9),0,gy(P.s),tmp);sun.target.position.copy(q);sun.position.copy(q).addScaledVector(SD,60);
  if(m==='room'||m==='end'||m==='title'||m==='film'){sun.intensity=m==='room'||m==='end'?2.6:0;if(sun.intensity)hemi.intensity=1.15;}
  if(!$('hud').hidden)hud();S.windy(m==='run'||bk?clamp(P.v/60,0,1):0,P.s<54||P.s>1468);S.music(m==='run'||bk||m==='slap',bk?1:clamp(G.clock/TOTAL*.6+(P.v-18)/70,0,1))}
function size(){const w=innerWidth,h=innerHeight;ren.setPixelRatio(dpr);ren.setSize(w,h,false);cam.aspect=w/h;cam.clearViewOffset();cam.updateProjectionMatrix()}
addEventListener('resize',size);
// ---- 操作 ----
const cv=$('c');let pid=null;
cv.addEventListener('pointerdown',e=>{if(G.mode==='film'){begin()}pid=e.pointerId;down=true;px=e.clientX;try{cv.setPointerCapture(pid)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!down||e.pointerId!==pid)return;const w=halfW(P.s);P.tx=clamp(P.tx+(e.clientX-px)*(5.6/Math.min(innerWidth,520))*clamp(w/2.6,.55,1.35),-w,w);px=e.clientX});
const up=e=>{if(e.pointerId!==pid)return;pid=null;if(down){down=false;release()}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')keyL=1;if(e.key==='ArrowRight'||e.key==='d')keyR=1;if(e.key===' '&&!e.repeat){if(G.mode==='run'){e.preventDefault();release()}else if(G.mode==='film'){e.preventDefault();begin()}}});
addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')keyL=0;if(e.key==='ArrowRight'||e.key==='d')keyR=0});
$('go').onclick=()=>{S.start();$('ttl').hidden=true;$('go').blur();store.p=(store.p||0)+1;save();G.t=0;$('film').hidden=false;G.mode='film'};
$('re').onclick=()=>{S.start();$('end').hidden=true;$('snd').hidden=false;$('re').blur();store.p=(store.p||0)+1;save();begin()};
const flat={setPixelRatio(){},setSize(){},render:()=>ren.render(scene,cam)};
const mkShare=sharer({path:'futon',over:'end',title:'布団から出社',font:'"Shippori Mincho B1"',wt:800,col:'#c8201c',bg:()=>shot({R:ren,cam,comp:flat,fin:{asp:{}},size},{}),
 card:()=>({head:$('nm').textContent,sub:$('why').textContent,st:[[G.late?'遅刻':'打刻',G.late?'9時':$('tm').textContent.replace(/ .*/,'')],['腕の長さ',Math.round(G.s1)+'m'],['持ち帰った物',G.got.length+'個']]}),text:()=>G.txt});
$('snd').onclick=()=>{store.m=!store.m;save();S.start();S.mute(store.m);$('snd').textContent=store.m?'音 切':'音 入';$('snd').blur()};
document.addEventListener('visibilitychange',()=>S.pause(document.hidden));
// ---- 開始 ----
let last=0,slow=0,cnt=0;const API={G,P,S,release,begin,frame,step,find,reach,halfW,W:null,cam,scene,ren,store,showEnd,startBack,reset,auto:true,wp,gy,draw:()=>ren.render(scene,cam)};window.__f=API;
function tick(n){requestAnimationFrame(tick);if(!API.auto)return;const dt=Math.min(.05,(n-last)/1000||.016);const raw=n-last;last=n;frame(dt);ren.render(scene,cam);
  if(raw<200){slow=slow*.96+raw*.04;if(++cnt>110&&slow>21&&dpr>.9){dpr=Math.max(.9,dpr-.25);cnt=0;size()}}}
async function boot(){
  await Promise.race([Promise.all(['800 40px "Shippori Mincho B1"','900 40px "Zen Kaku Gothic New"'].map(f=>document.fonts.load(f,'布団止まれ出勤歳末大売出株式会社早起商事二度寝坂駅改札口'))).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
  makeMats();{const s=new T.Scene();const c=sky.clone();c.material=sky.material;s.add(c);const p=new T.PMREMGenerator(ren);scene.environment=p.fromScene(s,0,1,3000).texture;}
  scene.add(sky);makeHand();makeArm();W=API.W=buildWorld(scene);
  bossG=new T.Group();const bf=W.futon('#8a2a1c','#f0c35a','#b5782a');bossG.add(bf);const bm=new T.Mesh(shape('boss'),mats.v);bm.position.set(0,.24,.15);bm.rotation.y=Math.PI;bm.scale.setScalar(1.35);bm.castShadow=true;bossG.add(bm);bossG.visible=false;scene.add(bossG);
  reset();size();G.mode='title';if(store.m){S.mute(true);$('snd').textContent='音 切'}
  if(store.b||store.l)$('best').textContent=(store.b?`最速 ${fmt(store.b)}`:`最長 ${store.l}m`)+`　称号 ${Object.keys(store.t||{}).length}/${TITLES.length}`;
  ren.compile(scene,cam);frame(.016);ren.render(scene,cam);$('go').disabled=false;$('go').textContent='腕を伸ばす';API.ready=true;requestAnimationFrame(tick)}
boot().catch(e=>{console.error(e);$('go').textContent='起動できませんでした'});
