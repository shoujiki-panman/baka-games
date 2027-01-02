// 徒歩5分（広告による）: 指を左右に振ると、そのまま腰が振れて歩く。速く振りすぎると「走り」になる。
import {T,V,clamp,lerp,ss,R1,pick,calm,lite,studio,points,debris,S as Snd,audio,now,osc,hiss,pluck,taiko,drone,$,show,call,tex,mat,mesh,group,sph,cyl,caps,lathe,fonts} from './kit.js';
import {people} from './people.js';
import {town,pos,head,slope,LEN,HW,SIG,TRK,kitbash,car,truck,bike,cone,cat,train} from './toho-town.js';
import {VERDICT} from './toho-verdict.js';
import {sharer,shot} from './share.js';
const K=studio($('c'),70,52),{scene,cam,fin}=K,hp=Math.PI/2,F='"Dela Gothic One","Noto Sans CJK JP",sans-serif';cam.far=1400;fin.ex.value=1.16;fin.vg.value=.26;
await fonts('Dela Gothic One');
/* ---------- a clear winter afternoon ---------- */
const SUN=V(.62,.62,.5).normalize(),SKY={top:'#2f74c0',mid:'#8cc0e8',hor:'#e6e4dc',sun:'#ffe6b8',dir:SUN,cl:.75,st:0};
scene.environment=K.env({...SKY,dk:.6});K.setSky(SKY);scene.environmentIntensity=.62;scene.fog=new T.Fog('#cdd8dc',60,330);
const sun=new T.DirectionalLight('#ffe9c6',3.3);sun.castShadow=true;sun.shadow.mapSize.setScalar(lite?1536:2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:34,bottom:-16,near:1,far:120});sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;sun.shadow.radius=3;scene.add(sun,sun.target,new T.HemisphereLight('#cfe4ff','#a8937a',.75));
const TW=town(scene,F),vc=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.12}),vcp=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2});
/* ---------- people ---------- */
const N=lite?30:36,C=people(scene,N),Pz={...C.Ps,
 toho:(s,c,f,k)=>[.1+k*.1,s*.42,s*.13,-.08-k*.08,-s*.34,-2.75+Math.abs(c)*.12,.12,-.12+s*.06,.95+k*.45,.16-k*.1,-.1,-s*(.5+k*.42),Math.max(0,c)*(.75+k*.5),s*(.5+k*.42),Math.max(0,-c)*(.75+k*.5),.05-f*.05-Math.abs(c)*.015,0],
 hipp:(t,p)=>{const s=Math.sin(t*14),c=Math.cos(t*14);return[.35,s*.12,0,-.3,0,-1.5,.1,-.2,-1.4,.0,-.1,-s*.8,.3+Math.max(0,c)*1.1,s*.8,.3+Math.max(0,-c)*1.1,.06,0]},
 tako:(t,p,k)=>{const a=Math.sin(t*17+p),b=Math.sin(t*21+1);return[.06+a*.08,b*.1,a*.1,-.55+b*.12,b*.1,-2.95,.06,-.05,-2.95,.06,-.05,a*.3,.2+b*.2,-a*.3,.2-b*.2,0,0]},
 yoro:t=>[-.35,.5,.25,-.2,.4,-1.4,.8,-.5,-1.2,.9,-.4,-.4,.5,.3,.2,.05,0],
 talk:(t,p)=>[.03,Math.sin(t*1.3+p)*.1,0,Math.sin(t*3+p)*.07,0,-.5+Math.sin(t*4+p)*.25,.2,-1.3,-.3,.15,-1.5,0,0,0,0,0,0],
 cane:(t,p)=>{const s=Math.sin(t*3+p);return[.42,0,0,.1,0,.3,.1,-.6,-.75,.05,-.35+s*.1,s*.2,.25,-s*.2,.25,.06,0]},
 ride:(t,p)=>{const s=Math.sin(t*9+p),c=Math.cos(t*9+p);return[.18,0,0,0,0,-1.05,.12,-.35,-1.05,.12,-.35,-1.0-s*.32,1.15+c*.35,-1.0+s*.32,1.15-c*.35,-.12,0]},
 hose:t=>[.05,.2,0,.1,0,.1,.12,-.3,-1.2,-.1,-.25,0,0,0,0,0,0],
 stop:t=>[0,0,0,0,0,-1.6+Math.sin(t*5)*.15,.2,-.1,-2.4+Math.sin(t*5)*.3,.3,-.2,0,0,0,0,0,0],
 douzo:t=>[.22,-.1,0,.05,0,.1,.12,-.2,-1.15,1.0,-.1,0,0,0,0,0,0],
 dizzy:t=>[.12+Math.sin(t*2)*.08,Math.sin(t*1.6)*.12,Math.sin(t*2.3)*.09,.12,Math.sin(t*1.9)*.2,.05,.25,-.3,.05,.25,-.3,.05,.1,-.05,.1,.02,0],
 ude:t=>[-.04,0,0,.02,Math.sin(t*.8)*.04,-.62,-.32,-1.7,-.55,-.36,-1.75,0,0,0,0,0,0],
 ojigi:t=>[1.15,0,0,.35,0,-.1,.05,0,-.1,.05,0,0,0,0,0,0,0]};
const W=Array.from({length:N},()=>({x:0,y:0,z:0,ry:0,s:1,a:Pz.idle(0,0),hm:new T.Matrix4(),rh:new T.Matrix4(),lh:new T.Matrix4(),pose:'idle',gone:1,ph:R1(6.28)})),me=W[0],cu=W[1];
C.col(0,{suit:'#1d2f58',pants:'#1d2f58',skin:'#f0b890',hair:'#17100d',tie:'#e8161c'});C.col(1,{suit:'#c9a06a',pants:'#3a4258',skin:'#f6caa8',hair:'#3a2418',tie:'#c9a06a'});
const OUT=[['#d86a7a','#4a4e60'],['#5a8a6a','#d8d0c0'],['#e0c070','#3a4a70'],['#7a6aa0','#3a3a40'],['#e8e4da','#5a6a8a'],['#4a7ab0','#c8bca8'],['#b8503a','#2a2e3a']];
for(let i=2;i<N;i++){const o=pick(OUT);W[i].o={suit:o[0],pants:o[1],skin:pick(C.SKIN),hair:pick(C.HAIR),tie:o[0]}}C.colors();const SL=[],crowd=()=>{let j=2,ch=false;for(let i=2;i<N;i++){const w=W[i];if(w.gone)continue;if(SL[j]!==w){SL[j]=w;C.col(j,w.o);ch=true}C.draw(j++,w)}for(const k in C.Pt)C.Pt[k].count=j;if(ch)C.colors();C.flush()};
/* what the agent holds up, and what the client wears */
const sgM=TW.MT.sign,placard=group(scene);{mesh(placard,cyl(.014,.014,.95,8),mat('#e8e8e4',.4),0,.28,0);const t=tex(512,340,(x,w,h)=>{x.fillStyle='#e8161c';x.beginPath();x.roundRect(0,0,w,h,44);x.fill();x.strokeStyle='#fff';x.lineWidth=12;x.beginPath();x.roundRect(16,16,w-32,h-32,32);x.stroke();x.fillStyle='#fff';x.textAlign='center';x.font=`82px ${F}`;x.fillText('徒歩',w/2,122);x.font=`176px ${F}`;x.fillText('5分',w/2,290)});const m=new T.MeshStandardMaterial({map:t,roughness:.45,transparent:true,emissive:'#fff',emissiveMap:t,emissiveIntensity:.18});for(const r of [0,Math.PI])mesh(placard,new T.PlaneGeometry(.78,.52),m,0,.92,r?-.012:.012,{ry:r})}
const coat=group(scene),bun=group(scene),bagG=group(scene),lapel=group(scene);coat.matrixAutoUpdate=bun.matrixAutoUpdate=lapel.matrixAutoUpdate=false;
{const cm=mat('#c9a06a',.85,{sheen:.4});cm.side=T.DoubleSide;mesh(coat,lathe([[.205,.1],[.235,-.02],[.27,-.22],[.32,-.46]],26),cm);const h=mat('#3a2418',.45);mesh(bun,sph(.09,16),h,0,.36,-.15);mesh(bun,sph(.205,22),h,0,.2,-.055,{s:[1,1.12,.95]});const b=mat('#8a2a3a',.35,{clearcoat:.5});mesh(bagG,new T.CapsuleGeometry(.1,.16,6,14),b,0,-.3,0,{rz:hp,s:[1,1,.55]});mesh(bagG,new T.TorusGeometry(.12,.012,8,20),b,0,-.13,0);mesh(lapel,new T.BoxGeometry(.05,.07,.012),mat('#f4d23a',.3,{metalness:.6}),.13,.5,.25)}
/* ---------- things in the way ---------- */
const inst=(g,n,m=vc)=>{const I=new T.InstancedMesh(g,m,n);I.frustumCulled=false;I.castShadow=I.receiveShadow=true;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++){I.setMatrixAt(i,z);I.setColorAt(i,new T.Color('#fff'))}scene.add(I);return I};
const NB=26,NC=14,IB=inst(bike(),NB),IC=inst(cone(),NC),TR=[0,1,2].map(()=>mesh(scene,truck(),vcp)),CT=mesh(scene,cat(),vc),CARS=['#d8dcdc','#c83a30','#3a6ab0','#e8d8a0'].map(c=>mesh(scene,car(c),vcp)),TN=mesh(scene,train(),vcp),WS=[0,1].map(()=>{const g=group(scene);mesh(g,new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map:TW.signs,roughness:.5}),0,.75,0);TW.cell(g.children[0].geometry,12,4,4);mesh(g,new T.BoxGeometry(1.04,1.04,.04),mat('#d8dadc',.4),0,.75,-.03);for(const s of [-1,1])mesh(g,cyl(.02,.02,.9,6),mat('#888'),s*.4,.3,-.12,{rx:.25});return g}),CN=mesh(scene,cyl(.014,.014,.95,8),mat('#5a3a20',.5));
const BC=['#d8dce0','#c03a34','#2a5a9a','#3a6a4a','#e8c040','#2a2a2e','#e8a0b8'];const BK=Array.from({length:NB},()=>new T.Color(pick(BC))),BS=[];let nb=0;const putB=(i,m)=>{if(BS[nb]!==i){BS[nb]=i;IB.setColorAt(nb,BK[i]);IB.instanceColor.needsUpdate=true}IB.setMatrixAt(nb++,m)};
/* parked cars and bikes that are only scenery */
for(const [s,x,c] of [[60,4.4,'#5a7a9a'],[438,-4.6,'#e0e0dc'],[600,4.6,'#8a2a2a']]){const m=mesh(scene,car(c),vcp);m.position.copy(pos(s,x,.05));m.rotation.y=-head(s)+hp}
// traffic light
const LT={};{const F0=TW.along(SIG+6.2),g=group(scene);g.matrixAutoUpdate=false;g.matrix.copy(F0);const gr=mat('#9aa0a2',.4,{metalness:.5}),dk=mat('#23282a',.5);mesh(g,cyl(.09,.12,5.4,12),gr,3.0,2.7,0);mesh(g,cyl(.05,.05,3.2,8),gr,1.5,5.1,0,{rz:hp});mesh(g,new T.BoxGeometry(1.5,.5,.22),mat('#d8dcda',.4),.3,5.0,.05);['g','y','r'].forEach((k,i)=>{mesh(g,cyl(.19,.19,.1,22),dk,-.18+i*.48,5.0,.2,{rx:hp});LT[k]=mesh(g,new T.CircleGeometry(.17,24),new T.MeshBasicMaterial(),-.18+i*.48,5.0,.262,{c:0,r:0})});
 for(const s of [-1,1]){const h=mesh(g,new T.BoxGeometry(.36,.78,.22),dk,s*2.85,2.5,.16);LT['pr'+s]=mesh(g,new T.PlaneGeometry(.27,.3),new T.MeshBasicMaterial(),s*2.85,2.69,.275,{c:0,r:0});LT['pg'+s]=mesh(g,new T.PlaneGeometry(.27,.3),new T.MeshBasicMaterial(),s*2.85,2.32,.275,{c:0,r:0});if(s<0)mesh(g,cyl(.05,.05,2.9,8),gr,-2.85,1.4,0)}}
// level crossing
const GT=[];{for(const d of [-1,1]){const g=group(scene);g.matrixAutoUpdate=false;g.matrix.copy(TW.along(TRK+d*5));const yb=tex(64,256,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#16130c':'#f6c514';x.fillRect(0,i*32,w,32)}}),ym=new T.MeshStandardMaterial({map:yb,roughness:.5});for(const s of [-1,1]){mesh(g,cyl(.08,.08,3.1,12),ym,s*3.0,1.55,0);for(const r of [-.6,.6])mesh(g,new T.BoxGeometry(1.1,.16,.04),ym,s*3.0,2.95,.02*r,{rz:r});}
 const arm=[-1,1].map(s=>{const a=group(g,s*2.9,.95,0);mesh(a,cyl(.035,.045,2.75,10),ym,-s*1.38,0,0,{rz:hp});mesh(a,new T.BoxGeometry(.3,.5,.3),mat('#e8c820',.5),0,-.1,0);return{a,s}}),lp=[-1,1].flatMap(s=>[-1,1].map(q=>{const m=mesh(g,cyl(.13,.13,.08,20),new T.MeshBasicMaterial(),s*3.0+q*.24,2.3,.06,{rx:hp,c:0});mesh(g,cyl(.17,.17,.04,20),mat('#141414',.6),s*3.0+q*.24,2.3,.02,{rx:hp});return{m,q}}));GT.push({arm,lp})}}
const dust=points(scene,150,{soft:1,g:-.3,drag:2.4,grow:1.1,op:.34,max:46}),drop=points(scene,260,{soft:0,g:9,drag:.2}),bits=debris(scene,40,new T.BoxGeometry(1,1,1),mat('#fff',.6)),wind=points(scene,60,{soft:1,g:0,drag:0,op:.35});
/* ---------- the run ---------- */
const G={mode:'home',t:0};let hum,beat=0,cp=V(),lp=V(),snap=true,saved={best:0,seen:[]};try{saved={...saved,...JSON.parse(localStorage.getItem('baka-toho')||'{}')}}catch{}
const SAY=$('say'),say=(t,who='me',d=1.9)=>{SAY.textContent=t;SAY.className='on '+who;G.sayT=d};
const LINES={talk:['ご近所づきあいも、盛んです','情報通の多い街です'],bike:['駐輪場は、こちらです','自転車に、優しい街です'],cone:['来月には、終わります','街が、進化しています'],truck:['配送に、便利な立地です'],walk:['人通りが多くて、安心です','活気があります'],ride:['風を感じる街です'],cane:['ご長寿の街です'],hose:['水道、通ってます','マイナスイオンです'],kyaku:['お客様、ガードレールではありません','今のは、内見に含みます']};
const BAG=['talk','bike','cone','truck','walk','ride','cane','hose','cat','walk','ride','talk','bike','cone','walk','ride'];
let E=[];
function lay(){E=[];for(let i=2;i<N;i++){W[i].gone=1;W[i].M=null;W[i].tum=0}let pi=2,bi=0,ci=0,ti=0,wi=0,used={};const bag=[...BAG].sort(()=>Math.random()-.5);let s=48,last=0,n=0;const per=()=>pi<N?W[pi++]:null;
 while(s<LEN-28){if(Math.abs(s-SIG)<17||Math.abs(s-TRK)<18){s+=5;continue}
  let k=bag[n++%bag.length],d=Math.random()<.72?-last||pick([-1,1]):pick([-1,1]);if(n<3)k=pick(['walk','bike']);if((k==='hose'||k==='cat'||k==='cane')&&used[k])k='walk';if(k==='truck'&&ti>2||k==='cone'&&wi>1||k==='bike'&&bi>NB-8)k='walk';if(['talk','hose','cane','walk','ride'].includes(k)&&pi>N-4)k=bi<NB-8?'bike':'none';used[k]=1;
  const e={k,s,d,x:0,w:.4,done:false,p:[]};
  if(k==='talk'){e.x=d*1.35;e.w=1.0;e.l=.8;[[-.75,.35],[.7,.45],[0,-.6]].forEach(([a,b],i)=>{const w=per();if(!w)return;w.gone=0;w.e=e;w.ox=e.x+a;w.os=b;w.pose='talk';w.face=Math.atan2(-a,b)+Math.PI;w.s=.94;e.p.push(w)})}
  if(k==='bike'){e.x=d*1.75;e.w=.72;e.l=3.2;e.b=[];for(let i=0;i<8;i++)e.b.push({i:bi++,o:-3+i*.84,f:0,v:0})}
  if(k==='cone'){e.x=d*1.25;e.w=1.05;e.l=1.6;e.c=[];for(let i=0;i<6;i++)e.c.push({i:ci++%NC,x:d*(2.4-i*.42),o:-1.6+i*.25});e.ws=WS[wi++];const w=per();if(w){w.gone=0;w.e=e;w.ox=d*1.7;w.os=2.0;w.pose='stop';w.face=0;w.s=1;e.p.push(w)}}
  if(k==='truck'){e.x=d*1.72;e.w=.78;e.l=1.9;e.m=TR[ti++]}
  if(k==='walk'){const w=per();e.x=R1(-1.7,1.7);e.v=-R1(1.1,1.7);e.w=.32;e.l=.35;w.gone=0;w.e=e;w.ox=e.x;w.os=0;w.pose=Math.random()<.35?'sumaho':'walk';w.face=0;w.s=R1(.93,1.04);e.p.push(w)}
  if(k==='ride'){const w=per();e.x=R1(-1.5,1.5);e.v=-6.2;e.w=.34;e.l=.8;e.bi=bi<NB?bi++:-1;w.gone=0;w.e=e;w.ox=e.x;w.os=0;w.pose='ride';w.face=0;w.y0=.36;w.s=.97;e.p.push(w);e.s+=26}
  if(k==='cane'){const w=per();e.x=d*.7;e.v=.7;e.w=.36;e.l=.4;w.gone=0;w.e=e;w.ox=e.x;w.os=0;w.pose='cane';w.face=Math.PI;w.s=.9;e.p.push(w)}
  if(k==='hose'){const w=per();e.x=d*1.0;e.w=1.3;e.l=.9;w.gone=0;w.e=e;w.ox=d*2.55;w.os=.4;w.pose='hose';w.face=d>0?-hp:hp;w.s=.98;e.p.push(w)}
  if(k==='cat'){e.x=d*2.7;e.w=.9;e.l=.8;e.go=0}
  if(k!=='none')E.push(e);last=d;s+=R1(16.5,22)*(k==='bike'?1.15:1)}
 for(const m of TR)m.visible=false;for(const m of WS)m.visible=false;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<NB;i++)IB.setMatrixAt(i,z);for(let i=0;i<NC;i++)IC.setMatrixAt(i,z);IB.instanceMatrix.needsUpdate=IC.instanceMatrix.needsUpdate=true;CT.visible=E.some(e=>e.k==='cat');CN.visible=E.some(e=>e.k==='cane')}
const I0={on:false,x:0,ext:0,pre:0,dir:0,amp:.7,cx:0,t:0,rev:-9};
function reset(){Object.assign(G,{t:0,s:0,v:0,vT:0,x:0,tx:0,vx:0,cx:.35,cvx:0,cad:0,k:.7,sw:0,ps:0,sus:0,warn:0,fl:0,stun:0,inv:0,sh:0,steps:0,note:0,end:0,air:0,top:0,maxsus:0,h:{person:0,bike:0,cone:0,truck:0},ch:0,cw:0,red:0,sigW:0,trW:0,wet:0,cat:0,late:0,idle:0,qi:0,still:0,edge:0,kite:0,tR:1e9,tC:1e9,gr:0,sig:0,trn:0,line:0,frz:0,combo:0,maxc:0,hill:0,spin:0,sayT:0,fail:'',bump:0});Object.assign(I0,{on:false,dir:0,rev:-9});lay();snap=true;$('ga').className='';SAY.className=''}
const foot=(s,x)=>{const p=pos(s,x,.05);for(let i=0;i<2;i++)dust.add(p,V(R1(-.6,.6),R1(.3,.9),R1(-.6,.6)),R1(.18,.32),R1(.08,.16),.86,.83,.78)};
const TUNE=[2,4,5,4,2,1,0,1,2,2,4,5,6,5,4,-1,5,6,7,6,5,4,2,4,1,2,4,2,1,0,2,-1];
function step(amp){if(G.mode!=='run'||G.end)return;const t=G.t,dt=Math.max(.07,t-I0.rev);I0.rev=t;G.qi=clamp(dt*1.6,.2,.8);const k=clamp(amp/.2,.12,1);G.k=lerp(G.k,k,.6);G.cad=dt>.8?1.6:lerp(G.cad,Math.min(11,1/dt),.45);G.steps++;G.still=0;const n=now(),f=clamp(G.v/22);hiss(n,.05,.10+.12*f,G.steps%2?1500:1150,500,1.2);osc(G.steps%2?150:128,n,.07,.16+.14*f,'sine',60);const m=TUNE[G.note++%32];if(m>=0)pluck(m,n,.16+.12*f);if(G.v>15&&G.steps%4===0)taiko(n,.28);foot(G.s,G.x+(G.steps%2?.15:-.15));if(G.steps===5)$('hand').className=''}
/* the thumb: every turn-around is a footstep, the middle of the swing is where you walk */
const cv=$('c'),U=()=>Math.min(innerWidth,520);
const dn=x=>{I0.on=true;I0.x=I0.ext=I0.pre=I0.cx=x;I0.dir=0},mv=x=>{if(!I0.on)return;I0.x=x;const th=U()*.02;if(!I0.dir){if(Math.abs(x-I0.pre)>th){I0.dir=Math.sign(x-I0.pre);I0.ext=x}return}if((x-I0.ext)*I0.dir>0)I0.ext=x;else if((I0.ext-x)*I0.dir>th){const a=Math.abs(I0.ext-I0.pre);I0.amp=lerp(I0.amp,clamp(a/U(),.05,.6),.5);I0.cx=(I0.ext+I0.pre)/2;I0.pre=I0.ext;I0.ext=x;I0.dir*=-1;if(a>U()*.05)step(a/U())}},up=()=>{I0.on=false};
cv.addEventListener('pointerdown',e=>{if(e.isPrimary===false)return;try{cv.setPointerCapture(e.pointerId)}catch{}dn(e.clientX)});cv.addEventListener('pointermove',e=>{for(const q of (e.getCoalescedEvents?.()||[]).concat(e))if(e.isPrimary!==false)mv(q.clientX)});for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,up);
let key=0,ks=0;addEventListener('keydown',e=>{if(e.repeat)return;if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&G.mode==='run'){const d=e.key==='ArrowLeft'?-1:1;if(d!==key){key=d;I0.dir=d;I0.kb=d;I0.amp=.2;step(.19)}e.preventDefault()}if(e.key==='a')ks=-1;if(e.key==='d')ks=1});addEventListener('keyup',e=>{if(e.key==='a'&&ks<0||e.key==='d'&&ks>0)ks=0});
const line=(k)=>say(pick(LINES[k]));
function knock(w,d,v){w.kx=d*R1(2,3.5);w.kt=1.3;w.ks=v*.25;w.pose='yoro'}
function burst(p,n,cs,sz=.12,v=5){for(let i=0;i<n;i++)bits.add(p.clone().add(V(R1(-.4,.4),R1(.2,1),R1(-.4,.4))),V(R1(-v,v),R1(2,v+2),R1(-v,v)),V(R1(.4,1.2)*sz,R1(.4,1.2)*sz,R1(.2,1)*sz),pick(cs),1.6)}
function smash(e,who){const n=now(),d=Math.sign(e.x-G.x)||1,mine=who==='me';e.done=true;
 if(e.k==='bike'){e.fall=G.t;e.dir=1;for(let i=0;i<7;i++)hiss(n+i*.07,.12,.35,2600-i*150,900,2),osc(900+R1(500),n+i*.07,.1,.06,'square');if(mine)G.h.bike+=8}
 else if(e.k==='cone'){for(const c of e.c)c.v=V(R1(-3,3)+d*2,R1(3,7),0),c.fs=G.v*R1(.5,1.1);hiss(n,.2,.4,700,200);if(mine)G.h.cone+=6;if(e.p[0])knock(e.p[0],d,G.v)}
 else if(e.k==='truck'){taiko(n,.9);hiss(n,.3,.5,400,120);burst(pos(e.s-1.8,e.x,.8),7,['#c89858','#b8884a','#e8d0a0'],.3,4);e.shake=1;if(mine)G.h.truck++}
 else{osc(330,n,.12,.2,'triangle',180);hiss(n,.12,.3,900,300);for(const w of e.p)knock(w,Math.sign(w.ox-G.x)||d,G.v);if(e.k==='ride')hiss(n,.25,.3,2600,700,2),e.crash=1;if(mine)G.h.person+=e.p.length}
 if(mine){G.v*=e.k==='truck'?.05:e.k==='bike'||e.k==='talk'?.3:.42;G.cad*=.4;G.stun=e.k==='truck'?.7:.35;G.inv=.7;G.sh=e.k==='truck'?1:.6;G.combo=0;line(e.k);try{navigator.vibrate?.(35)}catch{}}
 else{G.ch++;G.sh=Math.max(G.sh,.35);G.cvx-=d*7;G.spin=7;osc(620,n,.18,.18,'sawtooth',300);if(G.cw<=0){line('kyaku');G.cw=4}}}
function warn(){G.warn++;G.sus=0;G.gr=1.5;const n=now();osc(2100,n,.28,.2,'square');osc(2100,n+.36,.4,.2,'square');G.sh=.4;if(G.warn>=3){G.fail='run';finish()}else{G.v*=.35;G.cad*=.3;G.stun=.55;say(G.warn===1?'いま、走りました？':'走ってますよね？','you',2.2);call(G.warn===1?'注意 1':'注意 2');$('ht').textContent='ゆっくり、大きく振る';$('hand').className='on sl';G.hh=G.t+2.4}}
function finish(){G.end=1e-3;G.et=G.t;G.time=Math.round(G.t*6);G.mode='end';const n=now();if(hum)hum.g.setTargetAtTime(0,n,.1);SAY.className='';$('hand').className='';if(!G.fail){[2,4,5,7,9].forEach((i,k)=>pluck(i,n+k*.09,.4));taiko(n,.8);call('着きました')}else{osc(180,n,.6,.3,'sawtooth',70);if(G.fail==='run')call('走りました')}setTimeout(over,G.fail?1700:2500)}
const mmss=s=>`${s/60|0}分${String(s%60).padStart(2,'0')}秒`;
function over(){const g=G,t=g.time,ok=!g.fail&&t<=300,all=VERDICT.filter(v=>v.if(g,t)).map(v=>[v,v.w+(v.w<16?R1(-2.4,2.4):0)+(saved.seen.includes(v.id)?0:3.2)]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]),m=all[0],rest=all.slice(1).filter(v=>v.w>1).slice(0,2);if(!saved.seen.includes(m.id)){saved.seen.push(m.id);$('new').hidden=false}else $('new').hidden=true;const best=!g.fail&&(!saved.best||t<saved.best);if(best)saved.best=t;try{localStorage.setItem('baka-toho',JSON.stringify(saved))}catch{}
 const tx=v=>typeof v.t==='function'?v.t(g,t):v.t;g.quote=tx(m);$('ol').textContent=g.fail?'判定':'実測';$('ot').textContent=g.fail==='bus'?'着きませんでした':g.fail?'徒歩ではない':mmss(t);$('oq').textContent='「'+g.quote+'」';$('os').replaceChildren(...rest.map(v=>{const p=document.createElement('p');p.textContent='「'+tx(v)+'」';return p}));g.deal=g.fail==='run'?'広告を取り下げました':g.fail?'お客様は帰りました':ok&&!g.ch&&!g.h.person&&!g.red&&!g.wet&&!g.warn?'その場で契約':ok?'持ち帰って検討':t<=360?'家賃を下げて、もう一度':'他社で決めました';$('od').textContent=g.deal;$('on').textContent=`お客様の声 ${saved.seen.length} / ${VERDICT.length}`;$('rec').textContent=best&&saved.best?'自己ベスト':saved.best?`自己ベスト ${mmss(saved.best)}`:'';G.mode='over';show('over');mkShare()}
/* ---------- each frame ---------- */
const q1=new T.Quaternion(),q2=new T.Quaternion(),m1=new T.Matrix4(),m2=new T.Matrix4(),v1=V(),v2=V(),v3=V(),v4=V(),one=V(1,1,1),eu=new T.Euler(0,0,0,'YXZ');
const face=(w,s,x,y,f=Math.PI)=>{pos(s,x,y,v1);w.x=v1.x;w.y=v1.y;w.z=v1.z;w.ry=f-head(s)+Math.PI*0};
function sim(dt){G.t+=dt;const t=G.t;G.inv-=dt;G.stun-=dt;G.cw-=dt;
 /* legs */
 const sl=slope(G.s),since=t-I0.rev,quiet=since>(G.qi||.2);if(quiet)G.cad=Math.max(0,G.cad-dt*(9+G.cad*2));const cad=G.cad,lim=5.8+clamp(sl*7,-.9,.9);
 G.vT=cad<.3||quiet?0:(1.05+2.72*G.k)*Math.min(cad,8)*(sl>0?1-1.75*sl:1-1.1*sl);if(G.stun>0)G.vT*=.25;G.v+= (G.vT-G.v)*(1-Math.exp(-dt*(G.vT>G.v?2.7:quiet?6.5:2.2)));if(G.v<.05)G.v=0;G.top=Math.max(G.top,G.v);
 G.fl=lerp(G.fl,clamp((cad-lim+.5)/1.6),1-Math.exp(-dt*8));G.sus=clamp(G.sus+(cad>lim&&G.v>3?Math.min(.75,(cad-lim)*.4)*(G.gr>0?0:1):-.42)*dt,0,1);G.maxsus=Math.max(G.maxsus,G.sus);if(G.sus>=1)return warn();
 if(sl>.06&&G.v>16)G.hill+=dt;if(G.v<.4)G.still+=dt;if(G.s<3)G.idle=t;if(G.hh&&t>G.hh){G.hh=0;$('hand').className=''}
 /* sideways */
 if(ks)G.tx=clamp(G.tx+ks*dt*5,-2.25,2.25);else if(I0.on)G.tx=clamp((I0.cx-innerWidth/2)/(U()/2)*1.45,-1,1)*2.25;if(I0.on&&quiet&&!I0.kb)I0.cx=lerp(I0.cx,I0.x,1-Math.exp(-dt*7));
 const ox=G.x;G.x+=(G.tx-G.x)*(1-Math.exp(-dt*(4.5+G.v*.16)));G.vx=(G.x-ox)/dt;if(Math.abs(G.x)>1.9)G.edge+=dt;
 /* red light and level crossing: they start counting when you come into view, and do not care how fast you are */
 if(G.tR>1e8&&G.s>SIG-96)G.tR=t+R1(3.9,8.2);if(G.tC>1e8&&G.s>TRK-122)G.tC=t+R1(4.6,8.6);G.gr-=dt;
 const rp=((t-G.tR)%14+14)%14,red=t>G.tR&&rp<4.4;G.sig=t<G.tR?-1:red?rp:-1;G.yel=!red&&(t<G.tR?G.tR-t<2:14-rp<2);const cph=((t-G.tC)%17+17)%17,cl=t>G.tC&&cph<5;G.trn=cl?cph:-1;G.bell=cl||(t<G.tC?G.tC-t<2.6:17-cph<2.6);
 if(!G.l3&&(red||G.yel)&&G.s>SIG-55&&G.s<SIG-8||!G.l3&&G.bell&&G.s>TRK-50&&G.s<TRK-8){G.l3=1;$('ht').textContent='指を止めると、止まる';$('hand').className='on st';G.hh=t+2.2}
 let ns=G.s+G.v*dt;if(red&&G.s<SIG-5.2&&G.s>SIG-16&&G.v<4)G.sigW+=dt;if(red&&rp>.3&&G.s<SIG-4.6&&ns>=SIG-4.6&&!G.red){G.red=1;const n=now();osc(420,n,.5,.22,'sawtooth');osc(530,n,.5,.22,'sawtooth');say('信号も、設備のひとつです')}
 if(G.red===1&&red&&G.s>SIG-4&&G.s<SIG+3.5&&CARS.some(c=>c.visible&&Math.abs(c.u-G.x)<4.2)){G.red=2;G.v=0;G.cad=0;G.stun=1.2;G.frz=1.3;G.sh=1;hiss(now(),.7,.5,1800,500,3);call('キキーッ')}
 const gs=TRK-5.6;if(G.trn>.35&&G.s<=gs+.01&&ns>gs){ns=gs;if(G.v>5){G.sh=.7;G.bump=1;osc(260,now(),.3,.3,'triangle',90)}G.v=0;G.cad=0}if(G.trn>=0&&G.s>TRK-16&&G.s<TRK-5)G.trW+=dt;
 G.s=ns;if(t>50&&!G.late){G.late=1;say('5分、過ぎましたけど','you',2.4);$('ck').classList.add('l')}
 /* the sales talk */
 const L=[[4,'物件まで、徒歩5分です'],[286,'坂ではなく、眺望です'],[398,'ほら、見晴らし最高'],[430,'帰りのことは、考えないでください'],[LEN-72,'見えてきました']];if(G.line<L.length&&G.s>L[G.line][0]){say(L[G.line][1]);G.line++}
 if(G.sigW>.7&&!G.l1){G.l1=1;say('信号ではなく、休憩です')}if(G.trW>.7&&!G.l2){G.l2=1;say('踏切ではなく、風情です')}if(G.trW<.1)G.l2=0;if(G.sigW<.1)G.l1=0;
 /* the client on the end of your arm */
 const f=G.kite;G.kite=lerp(G.kite,ss(6.5,15,G.v),1-Math.exp(-dt*3.2));if(G.v>20)G.air+=dt;G.cvx+=((G.x-G.cx)*(40-f*24)-G.cvx*(8.4-f*6.4))*dt;G.cx+=G.cvx*dt;G.cx=clamp(G.cx,-2.9,2.9);G.spin*=Math.exp(-dt*2);
 for(const p of TW.POLE)if(f>.4&&Math.abs(p.s-(G.s-1.9))<.3&&Math.abs(p.x-G.cx)<.75&&!p.h){p.h=1;G.ch++;G.sh=.5;G.cvx=-Math.sign(p.x)*8;G.spin=8;osc(210,now(),.35,.4,'triangle',95);osc(1300,now(),.25,.08);if(G.cw<=0){line('kyaku');G.cw=4}}
 /* everything else */
 for(const e of E){if(e.v&&!e.done&&Math.abs(e.s-G.s)<75)e.s+=e.v*dt;if(e.k==='ride'&&!e.done){e.wob=Math.sin(t*2.2+e.d*2)*.45}const ex=e.x+(e.wob||0),ds=e.s-G.s;if(e.k==='cat'){if(!e.go&&ds<30)e.go=t;if(e.go){e.x=e.d*lerp(2.7,-2.8,clamp((t-e.go)/2.3));if(Math.abs(ds)<1&&Math.abs(e.x-G.x)<1&&!G.cat){G.cat=1;osc(700,now(),.3,.12,'triangle',1100)}}continue}
  if(e.k==='hose'){if(Math.abs(ds)<18)for(let i=0;i<4;i++)drop.add(pos(e.s+.35+R1(-.05,.05),e.d*2.15,1.15),pos(e.s,0).sub(pos(e.s,e.d)).multiplyScalar(R1(2.6,3.6)).add(V(R1(-.3,.3),R1(1.6,2.6),R1(-.3,.3))),.8,R1(.03,.06),.8,.92,1);if(Math.abs(ds)<e.l&&Math.abs(ex-G.x)<e.w&&!e.done){e.done=true;G.wet++;line('hose');hiss(now(),.5,.3,3000,900)}continue}
  if(e.done||e.k==='none')continue;if(G.inv<=0&&Math.abs(ds)<e.l+.35&&Math.abs(ex-G.x)<e.w+.33){smash(e,'me');continue}if(f>.35&&Math.abs(e.s-(G.s-1.9))<e.l+.25&&Math.abs(ex-G.cx)<e.w+.42)smash(e,'you')}
 if(G.s>=LEN)finish();else if(t>105){G.fail='bus';finish()}}
function draw(dt,t){const run=G.mode==='run',sNow=G.s,cad=G.cad;
 /* agent: the finger is the hips */
 let tg=0;if(I0.kb&&G.mode==='run')tg=I0.dir*clamp((G.t-I0.rev)*Math.max(cad,2)*2-1,-1,1);else if(I0.on&&I0.dir)tg=clamp((I0.x-I0.cx)/(I0.amp*U()/2),-1,1);G.ps=lerp(G.ps||0,tg,1-Math.exp(-dt*26));const s=G.ps,c=(I0.dir||1)*Math.sqrt(Math.max(0,1-s*s))*clamp(cad/3),k=clamp(G.v/22),sl=slope(sNow);
 me.M=cu.M=null;let ey=0;
 if(G.mode==='home'){face(me,1.2,-.62,0,Math.PI+.12);me.a=Pz.douzo(t);me.a[5]=-2.75;me.a[6]=.12;me.a[8]=-.2;me.a[9]=.3;me.a[0]=.03+Math.sin(t*2)*.02;face(cu,1.0,.72,0,Math.PI-.2);cu.a=Pz.idle(t,1)}
 else if(run){ey=G.fl*Math.abs(c)*.22+G.bump*0;face(me,sNow,G.x,ey);me.ry-=clamp(G.vx*.05,-.4,.4);me.a=Pz.toho(s,c,G.fl,k);if(G.stun>0&&G.inv>.2)me.a=Pz.yoro(t);me.a[0]+=sl*.9}
 else{const e=t-G.t0e,sf=G.fail?G.s:lerp(G.s,LEN+2.2,ss(0,.9,e)),xf=lerp(G.x,.1,ss(0,.9,e));G.sf=sf;if(G.fail){face(me,sf,G.x,0,hp*.0+Math.PI*lerp(1,0,ss(.2,.7,e)));me.a=G.fail==='run'?Pz.ojigi(t):Pz.idle(t,0);if(G.fail==='run'&&e<.7)me.a=Pz.yoro(t)}else{face(me,sf,xf,0,lerp(Math.PI,-hp*.72,ss(.5,1.0,e)));me.a=e<.6?Pz.toho(Math.sin(t*20),Math.cos(t*20),0,.6):Pz.douzo(t);if(e>=.6){me.a[5]=-2.75;me.a[6]=.12}}}
 me.gone=0;cu.gone=0;C.draw(0,me);
 /* client */
 if(run||G.mode==='end'&&t-G.t0e<.5){const f=run?G.kite:G.kite*(1-ss(0,.5,t-G.t0e)),ss0=run?sNow:G.sf;v4.set(0,-.29,.01).applyMatrix4(me.rh);const a=head(ss0),fw=v2.set(Math.sin(a),sl,-Math.cos(a)),rt=v3.set(Math.cos(a),0,Math.sin(a));
  /* on foot */
  pos(ss0-.85,G.cx*.6+G.x*.4+.28,Math.abs(Math.sin(t*14))*.05*clamp(G.v/3),v1);eu.set(0,Math.PI-a,0);q1.setFromEuler(eu);v1.y+=.80;
  /* airborne */
  const el=lerp(.55,-.02,f)+Math.sin(t*6.3)*.05*f,u=V().copy(fw).multiplyScalar(Math.cos(el)).addScaledVector(V(0,1,0),Math.sin(el)).addScaledVector(rt,clamp((G.x-G.cx)*.6,-1,1)).normalize(),zz=V(0,-1,0).applyAxisAngle(u,Math.sin(t*5)*.18*f+G.spin*Math.sin(t*9)*.25);zz.addScaledVector(u,-zz.dot(u)).normalize();const xx=u.clone().cross(zz);m2.makeBasis(xx,u,zz);q2.setFromRotationMatrix(m2);const pv=v4.clone().addScaledVector(u,-1.13),w=ss(.06,.5,f);pv.y=Math.max(pv.y,pos(ss0-2,0,.5).y);v1.lerp(pv,w);q1.slerp(q2,w);cu.M=m1.compose(v1,q1,one);const A=Pz.hipp(t,0),B=Pz.tako(t,0,f);cu.a=G.v<.6?Pz.idle(t,2):A.map((q,i)=>lerp(q,B[i],w))}
 else if(G.mode!=='home'){const e=t-G.t0e;if(G.fail){face(cu,G.s-1.5,G.x+.2,0,Math.PI);cu.a=Pz.ude(t)}else{face(cu,LEN+1.5,1.25,Math.max(0,Math.sin(clamp((e-.5)/.6)*Math.PI))*1.6,-hp*1.05);cu.tum=(1-ss(.5,1.1,e))*-6.28;cu.a=e<1.1?Pz.tako(t,0,1):G.time<=300&&!G.ch?Pz.dizzy(t):Pz.ude(t)}}
 if(G.mode!=='end'&&G.mode!=='over')cu.tum=0;C.draw(1,cu);
 const cA=cu.M||m1.compose(v1.set(cu.x,(cu.y||0)+.8-cu.a[15],cu.z),q1.setFromEuler(eu.set(cu.tum||0,cu.ry,(cu.tum||0)*.6)),one);coat.matrix.copy(cA);bun.matrix.copy(cu.hm);v1.setFromMatrixPosition(cA);bagG.position.copy(v1).add(V(Math.cos(head(G.s))*.34,.12,Math.sin(head(G.s))*.34));bagG.rotation.set((G.kite||0)*1.3*(run?1:0)+Math.sin(t*13)*.2*(run?k:0),-head(G.s),Math.sin(t*9)*.15*k);
 placard.position.set(0,-.29,.01).applyMatrix4(me.lh);const hd=head(run||G.mode==='home'?G.s:G.sf||G.s);placard.rotation.set(run?-.1+k*.32:0,G.mode==='home'?Math.PI-.0-hd:G.mode==='run'?-hd:-hd-hp,(run?-s*.16:Math.sin(t*2)*.04));if(G.mode==='home')placard.rotation.y=Math.PI;
 /* the rest of the street */
 nb=0;for(const e of E){const ds=e.s-sNow,near=ds>-11&&ds<(lite?105:140);
  for(const w of e.p){w.gone=near?0:1;if(!near)continue;if(w.kt>0){w.kt-=dt;w.ox=clamp(w.ox+w.kx*dt,-2.8,2.8);w.kx*=Math.exp(-dt*3);w.os+=(w.ks||0)*dt;w.ks*=Math.exp(-dt*3);w.face+=dt*7*w.kt;if(w.kt<=0)w.pose=e.k==='cane'?'cane':'idle'}face(w,e.s+w.os,w.ox+(e.wob||0),(w.y0||0)*(e.crash?0:1),w.face);w.a=(Pz[w.pose]||Pz.idle)(t,w.ph);if(w.pose==='sumaho'){const b=Pz.walk(t*.6,w.ph);for(const i of [11,12,13,14])w.a[i]=b[i]}}
  if(e.b)for(const b of e.b){if(near){if(e.fall){const d0=G.t-e.fall-Math.abs(b.o+3)*.075;if(d0>0){b.v+=dt*11;b.f=Math.min(1.42,b.f+b.v*dt)}}const a=head(e.s+b.o);m1.compose(pos(e.s+b.o,e.x,.02+b.f*.05,v1),q1.setFromEuler(eu.set(-b.f,-a+(e.d>0?Math.PI:0)*1,0,'YXZ')),one);if(e.d>0){eu.set(b.f,Math.PI-a,0,'YXZ');m1.compose(v1,q1.setFromEuler(eu),one)}putB(b.i,m1)}}
  if(e.bi>=0&&e.k==='ride'){if(near){const a=head(e.s);eu.set(e.crash?-1.35:-(Math.cos(t*2.2+e.d*2))*.1,-a-hp,0,'YXZ');m1.compose(pos(e.s,e.x+(e.wob||0),.02,v1),q1.setFromEuler(eu),one);putB(e.bi,m1)}}
  if(e.c)for(const c0 of e.c){if(c0.v){c0.v.y-=dt*18;c0.x+=c0.v.x*dt;c0.o+=(c0.fs||0)*dt;c0.fs*=Math.exp(-dt*1.5);c0.y=Math.max(0,(c0.y||0)+c0.v.y*dt);if(c0.y===0){c0.v.y*=-.35;c0.v.x*=.7}c0.r=(c0.r||0)+dt*(c0.y>0?9:0)}m1.compose(pos(e.s+c0.o,c0.x,c0.y||0,v1),q1.setFromEuler(eu.set(c0.v?c0.r+1.4:0,0,0)),one);IC.setMatrixAt(c0.i,near?m1:m2.makeScale(0,0,0))}
  if(e.ws){e.ws.visible=near;if(near){pos(e.s-1.9,e.x+e.d*.2,0,e.ws.position);e.ws.rotation.set(e.done?-1.3:0,-head(e.s),0)}}
  if(e.m){e.m.visible=near;if(near){e.shake=Math.max(0,(e.shake||0)-dt*1.6);pos(e.s,e.x,0,e.m.position);e.m.rotation.set(Math.sin(t*40)*.04*e.shake,-head(e.s)+hp,slope(e.s))}}
  if(e.k==='cat'){pos(e.s,e.x,0,CT.position);CT.rotation.y=-head(e.s)-e.d*hp;CT.position.y+=Math.abs(Math.sin(t*11))*.06*(e.go?1:0)}
  if(e.k==='cane'){const w=e.p[0];CN.visible=near;if(w){pos(e.s+.42,w.ox+.24,.46,CN.position);CN.rotation.set(.18,-head(e.s),0)}}}
 IB.instanceMatrix.needsUpdate=IC.instanceMatrix.needsUpdate=true;crowd();IB.count=nb;
 /* signals */
 const rd=G.sig>=0,on=(m,c,b)=>m.material.color.set(c).multiplyScalar(b?3.2:.16);on(LT.r,'#ff2a14',rd);on(LT.y,'#ffb81a',G.yel);on(LT.g,'#14e8a0',!rd&&!G.yel);for(const q of [-1,1]){on(LT['pr'+q],'#ff2a14',rd);on(LT['pg'+q],'#14e8a0',!rd)}
 G.frz=Math.max(0,(G.frz||0)-dt);const tau=rd?G.sig:-1;CARS.forEach((m,i)=>{const d=i%2?-1:1,w=[0,.25,1.5,1.9][i];if(G.frz<=0){let u=-d*(i<2?6.4:46);const q=tau-w;if(tau>=0&&q>0){const a=i<2?7:0,v0=i<2?0:15;u+=d*(v0*q+.5*a*q*q)}m.u=u*1;m.visible=Math.abs(u)<64&&(i<2||tau>=0)}const F0=TW.along(SIG);m.position.set(m.u,.03,d*1.6).applyMatrix4(F0);m.rotation.y=-head(SIG)+(d>0?0:Math.PI)});
 for(const g of GT){const o=G.trn>=0?ss(0,.7,G.trn)*(1-ss(4.5,5,G.trn)):0;for(const a of g.arm)a.a.rotation.z=-a.s*(1-o)*1.35;const bl=G.bell&&Math.floor(t*3)%2;for(const l of g.lp)l.m.material.color.set('#ff2010').multiplyScalar(G.bell&&(l.q>0)==!!bl?3.4:.1)}
 TN.visible=G.trn>.2&&G.trn<4.9;if(TN.visible){TN.position.set(-72+(G.trn-.2)*37,0,0).applyMatrix4(TW.along(TRK));TN.rotation.y=-head(TRK);if(run&&Math.abs(sNow-TRK)<40&&G.trn>1.2&&G.trn<3.9)G.sh=Math.max(G.sh,.16)}
 if(G.bell&&run&&Math.abs(sNow-TRK)<110){const b=Math.floor(t*3);if(b!==beat){beat=b;const v=.12*clamp(1-Math.abs(sNow-TRK)/110);osc(b%2?740:660,now(),.26,v,'triangle');osc(b%2?1480:1320,now(),.18,v*.4)}}
 dust.step(dt,cam,K.H*K.dpr);drop.step(dt,cam,K.H*K.dpr);bits.step(dt,p=>pos(sNow,0,.06).y);
 /* camera */
 G.sh=Math.max(0,(G.sh||0)-dt*2.1);let fv=K.fov;
 if(G.mode==='home'){const a=Math.sin(t*.3)*.14;v1.copy(pos(5.1+(K.por?.9:0),a*2.2+(K.por?0:.9),1.45));v2.copy(pos(0,K.por?0:2.0,K.por?1.62:1.35));fv=K.por?58:44}
 else if(run){const far=K.por?6.5:5.6;pos(sNow-far-k*.5,G.x*.55+G.cx*.08,2.75+k*.15-sl*1.0,v1);v1.y=Math.max(v1.y,pos(sNow-far,0,1.5).y);pos(sNow+7.5,G.x*.42,1.15+sl*1.2,v2);fv=K.fov+k*k*15}
 else{const e=t-G.t0e,q=ss(.2,1.2,e);if(G.fail){pos(G.s+3.4,G.x*.4-.5,1.55,v1);pos(G.s-1.2,G.x*.6,1.35,v2);fv=K.por?60:46}else{pos(LEN+2.1-(K.por?.1:.6),-4.1-(K.por?1.2:.3),1.75,v1);pos(LEN+2.1-(K.por?.1:-1.5),1.2,K.por?1.1:1.5,v2);fv=K.por?62:48}if(e<.05)snap=true}
 const e1=1-Math.exp(-dt*(run?11:5));if(snap){cp.copy(v1);lp.copy(v2);snap=false;cam.fov=fv}else{if(run){const d=pos(sNow,0).sub(G.lp0||pos(sNow,0));cp.add(d);lp.add(d)}cp.lerp(v1,e1);lp.lerp(v2,e1)}G.lp0=pos(sNow,0);cam.fov=lerp(cam.fov,fv,1-Math.exp(-dt*4));const q=(G.sh||0)*(calm?.2:1)*.16;cam.position.copy(cp).add(V(R1(-q,q),R1(-q,q),0));cam.lookAt(lp);if(run&&!calm)cam.rotateZ(s*.010*(.4+k)-G.vx*.004);cam.updateProjectionMatrix();
 fin.sp.value=lerp(fin.sp.value,run&&!calm?ss(.35,1,k)*.5:0,1-Math.exp(-dt*4));K.dome.position.copy(cam.position);TW.hills.position.set(cam.position.x,cam.position.y-6-pos(sNow,0).y*.0,cam.position.z);
 const c0=G.mode==='end'||G.mode==='over'?pos(G.sf||G.s,0):pos(sNow+9,0);sun.target.position.set(Math.round(c0.x*2)/2,c0.y,Math.round(c0.z*2)/2);sun.position.copy(sun.target.position).addScaledVector(SUN,55);K.uT.value=t;
 if(hum&&run){const n=now();hum.g.setTargetAtTime(.02+k*k*.34,n,.1);hum.f.setTargetAtTime(260+k*900,n,.1)}
 if(G.sayT>0&&(G.sayT-=dt)<=0)SAY.className='';
 if(run){const cs=Math.round(G.t*6);if(cs!==G.cs){G.cs=cs;$('ck').textContent=mmss(cs)}const di=Math.max(0,Math.ceil(LEN-G.s));if(di!==G.di){G.di=di;$('di').textContent=di+'m'}$('gf').style.width=clamp((cad/ (5.8+clamp(sl*7,-.9,.9)))*.74)*100+'%';$('ga').className=G.sus>.62?'w':G.sus>.12||cad>5.8?'d':'';$('gs').style.opacity=clamp(G.sus*1.3)}}
let T0=0;const tick=dt=>{T0+=dt;if(G.mode==='run'){sim(dt);if(G.mode!=='run')G.t0e=T0}draw(dt,T0)};
const start=()=>{audio();if(!hum)hum=drone(400,.5);for(const p of TW.POLE)p.h=0;reset();G.mode='run';G.l1=G.l2=0;G.l3=saved.seen.length>3?1:0;G.hh=0;$('ck').classList.remove('l');$('ht').textContent='指を左右に振って、歩く';$('hand').className='on';show('hud')};
$('go').onclick=start;$('re').onclick=start;const mkShare=sharer({path:'toho',title:'徒歩5分（広告による）',font:'"Dela Gothic One"',col:'#e8161c',ink:'#fff',bg:()=>shot(K,{}),card:()=>({head:G.fail?$('ot').textContent:`実測 ${$('ot').textContent}`,sub:`お客様の声「${G.quote}」`,st:[['結果',G.deal]]}),text:()=>`「徒歩5分」の物件まで案内したら、${G.fail==='run'?'走っているのがバレた':G.fail?'着かなかった':'実測 '+mmss(G.time)+' でした'}。\nお客様の声「${G.quote}」\n\n徒歩5分（広告による）`});
reset();G.mode='home';draw(.016,0);if(!window.__still){await K.warm().catch(()=>0)}K.comp.render();document.body.classList.add('ready');$('go').disabled=false;$('go').textContent='ご案内します';if(!window.__still)K.loop(tick);
window.game={G,K,I0,tick,start,dn,mv,up,E:()=>E,W,TW,over,render:()=>K.comp.render(),reset,VERDICT};
