// 物語の進行。step(dt) が1コマ、story() が台本
import{THREE,$,R,V,W,H,clamp,lerp,renderer,draw,inp,stick,post,audioOn,snd,hit,tone,bed,buzz,mesh,inst,std,proj,dust,blink,lowerQuality,calm}from'./ari/core.js';
import{A,load,geo,pbr,Ants}from'./ari/assets.js';import{makeOutside,gh,PA,DA}from'./ari/outside.js';import{makeNest}from'./ari/nest.js';import{violet}from'./ari/flower.js';
const cam=new THREE.PerspectiveCamera(84,1,.1,240),G={mode:'load',t:0,black:1,blackTo:1,bs:1.2};let O,N,co;
const UP=V(0,1,0),clk={value:0};
// ---- 自分の体 ----
let me,jaws=[],feel=[],legs=[],seed,elai,drop;
function body(){me=new THREE.Group();const mm=pbr('ant',{envMapIntensity:1.1}),E=[0,1.62,-1.02];const part=(f,arr)=>{const g=geo('ant',f),i=g.index.array[0],l=g.attributes.leg,p=[l.getX(i),l.getY(i),l.getZ(i)],m=mesh(g,mm,p.map(v=>-v),null,false),h=new THREE.Group();m.receiveShadow=true;h.add(m);h.position.set(p[0]-E[0],p[1]-E[1],p[2]-E[2]);me.add(h);arr.push(h)};
 for(const q of[-1,1]){part((x,y,z,w)=>w===4&&x*q>0,jaws);part((x,y,z,w)=>w===3&&x*q>0,feel);part((x,y,z,w)=>(w===1||w===2)&&x*q>0&&z<-.2,legs)}
 me.scale.setScalar(.62);me.position.set(0,.1,-.12);for(const f of feel){f.position.y-=.62;f.position.z-=.25;f.position.x*=1.5}for(const j of jaws){j.position.y-=.30;j.position.z-=.05}
 const bm=pbr('brood',{envMapIntensity:1.2});seed=new THREE.Group();mesh(geo('brood',1),bm,null,seed);elai=new THREE.Group();const e=mesh(geo('brood',2),pbr('brood',{emissive:'#ffe2b0',emissiveIntensity:.07}),[.95,-.1,0],elai);elai.position.set(-.95,.1,0);seed.add(elai);
 drop=mesh(new THREE.SphereGeometry(.16,18,14),new THREE.MeshPhysicalMaterial({color:'#ffe9b8',roughness:.05,clearcoat:1,emissive:'#d99a3a',emissiveIntensity:.25,transparent:true,opacity:.9}),null,null,false);drop.visible=false;cam.add(me,drop)}
let step_=0,sweep=0,carry=0,lift=0;
// ---- 位置と視線 ----
const pos=V(),fw=V(0,0,-1),look={x:0,y:0},w={path:null,s:0,lim:0,sp:4.5,on:false,vel:0,eye:1.35};let yaw=0,pit=0,focusP=null,free=null;
const line=P=>{const L=[0];for(let i=1;i<P.length;i++)L[i]=L[i-1]+P[i].distanceTo(P[i-1]);return{len:L.at(-1),at(s,o=V()){s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&L[i]<s)i++;return o.lerpVectors(P[i-1],P[i],(s-L[i-1])/(L[i]-L[i-1]||1))}}};
const ray=(a,r0,r1,amp=1.2)=>{const P=[],n=Math.ceil(Math.abs(r1-r0));for(let i=0;i<=n;i++){const r=lerp(r0,r1,i/n),o=Math.sin(r*.19)*amp*Math.min(1,r/9),x=Math.cos(a)*r-Math.sin(a)*o,z=Math.sin(a)*r+Math.cos(a)*o;P.push(V(x,gh(x,z),z))}return line(P)};
// ---- 文字と操作 ----
let lt=0;const say=(t,d=3.6,mid=false)=>{const e=$('line');e.textContent=t;e.className=mid?'mid':'';e.style.opacity=1;lt=d},act=t=>{const e=$('act');if(t)e.textContent=t;e.style.opacity=t?1:0},ring=(x,y,p)=>{const r=$('ring');if(x==null){r.style.opacity=0;return}r.style.opacity=1;r.style.left=x+'px';r.style.top=y+'px';r.querySelector('.p').style.strokeDashoffset=283*(1-p)};
const wait=function*(t){while(t>0)t-=yield};
const speak=function*(t,d=3.4,mid){say(t,d,mid);yield*wait(d+.8)};
const fade=function*(to,d=1.2){G.blackTo=to;G.bs=1/d;yield*wait(d)};
const walk=function*(lim,hint){w.on=true;w.lim=lim;if(hint)act(hint);let m=0;while(w.s<w.lim-.05){const o=w.s;yield;m+=w.s-o;if(m>3.5&&hint){act();hint=null}}w.on=false;act()};
const hold=function*(label,d,f){act(label);let p=0,held=0,armed=!inp.down;while(p<1){const dt=yield;if(!inp.down)armed=true;const on=inp.down&&armed||inp.key[' '];held=inp.down&&!armed?held+dt:0;if(held>.9)armed=true;p=clamp(p+(on?dt/d:-dt*.8),0,1);if(on&&Math.random()<dt*9)buzz(6);ring(W/2,H*.62,p);f?.(p,on)}ring();act();buzz(30)};
const stroke=function*(label,need,f){act(label);let p=0,lx=inp.x,wd=false;while(p<1){const dt=yield;if(inp.down){if(wd){const d=Math.abs(inp.x-lx);p=Math.min(1,p+d/need);sweep=clamp((inp.x/W-.5)*2.4,-1,1);if(d>5&&Math.random()<.35)hit(R(2600,4200),.03,.09,3)}lx=inp.x}wd=inp.down;const k=stick();if(k.on&&!inp.down){p=Math.min(1,p+dt*.4);sweep=Math.sin(G.t*7)}ring(W/2,H*.62,p);f?.(p)}ring();act();sweep=0;buzz(30)};
const tap=function*(label,get){act(label);let was=true;for(;;){yield;const q=proj(get(),cam),d=inp.down;ring(q.x,q.y,.5+.5*Math.sin(G.t*4));if(d&&!was&&Math.hypot(inp.x-q.x,inp.y-q.y)<95||inp.key[' ']&&!was)break;was=d||!!inp.key[' ']}ring();buzz(20)};
const note=(n,v=.09,d=2.2)=>{tone(220*2**(n/12),d,v,'sine');tone(440*2**(n/12),d*.7,v*.3,'triangle')},chord=(L,v)=>L.forEach((n,i)=>setTimeout(()=>note(n,v),i*170));
// ---- 地上の登場人物 ----
let sisO,trail,scent,herb,seedO,scentK=0,stream=[],guard=null,blooms=[],flow=0,nestDust,dustO,mid;
function buildOutside(){O=makeOutside();const S=O.scene;sisO=new Ants(S,'ant_lo',40,O.clk=clk);
 const a=PA,P=(r,o)=>{const x=Math.cos(a)*r-Math.sin(a)*o,z=Math.sin(a)*r+Math.cos(a)*o;return[x,gh(x,z),z]};
 herb=violet({flowers:0,leaves:8,h:34,pod:true});herb.position.set(...P(43,8.5));S.add(herb);
 seedO=new THREE.Group();const bm=pbr('brood',{envMapIntensity:1.1});mesh(geo('brood',1),bm,null,seedO);mesh(geo('brood',2),pbr('brood',{emissive:'#ffe2b0',emissiveIntensity:.06}),null,seedO);S.add(seedO);
 for(const[r,o]of[[47,4],[39.5,5.6],[45,-3.6],[36,7.5]]){const s=seedO.clone();s.position.set(...P(r,o));s.position.y+=.75;s.rotation.set(R(6),R(6),R(6));s.scale.setScalar(1.05);S.add(s)}
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.3,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);
 scent=inst(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({map:t,color:'#ffd9f2',transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),60,S,false);scent.count=60;
 // ごみ捨て場：食べかすと、先に捨てられた種
 mid=V(Math.cos(DA)*10.5,0,Math.sin(DA)*10.5);mid.y=gh(mid.x,mid.z);for(let i=0;i<20;i++){const sd=i%4===1,q=sd?seedO.children[0].clone():mesh(geo('rocks',4+i%3),pbr('rocks'),null,null),an=DA+(sd?(i/20-.45)*2.6:R(-1.45,1.45)),r=sd?2.6+R(1.8):1.5+R(2.8);q.position.set(mid.x+Math.cos(an)*r,0,mid.z+Math.sin(an)*r);q.position.y=gh(q.position.x,q.position.z)+.35;q.rotation.set(R(6),R(6),R(6));q.scale.setScalar(sd?R(.8,.95):R(.22,.5));S.add(q)}
 for(let i=0;i<9;i++){const an=i*2.4,r=i?7+i*1.9:0,v=violet({flowers:i%3+1+(i?0:1),leaves:6,h:i?R(17,25):26});v.position.set(mid.x+Math.cos(an)*r,0,mid.z+Math.sin(an)*r);v.position.y=gh(v.position.x,v.position.z)-.4;v.rotation.y=Math.PI/2-(DA+.95)+R(-.45,.45);v.visible=false;S.add(v);blooms.push(v)}
 dustO=dust(S,120,'#fff3c4',.3,18)}
function resetOut(){for(const b of blooms){b.visible=false;b.scale.setScalar(.001)}herb.visible=true;O.sun.color.set('#ffe3bd');O.sun.intensity=5.2;O.scene.environmentIntensity=1.35;O.scene.backgroundIntensity=.95;stream=[];guard=null;flow=0;scentK=0;elai.scale.setScalar(1);cam.remove(seed);carry=0;w.vel=0;free=null;focusP=null;look.x=look.y=0;N.qegg.visible=false;N.guest=null;for(const b of N.B){b.want=false;b.fed=false}}
const place=(k)=>{G.place=k;post.agx=true;post.fish=.15;if(k==='out'){post.gain=1.35;post.sat=1.28;post.focus=7;post.range=6;post.vig=.65;post.tint.set('#fffaf2');O.scene.add(cam)}else{post.gain=1.55;post.sat=.98;post.focus=5.5;post.range=6;post.vig=.95;post.tint.set('#fff8f0');N.scene.add(cam)}};
const outAnt=(p,f,mv)=>{const y=gh(p.x,p.z)+O.sh(p.x,p.z)*.5+.1;sisO.put(V(p.x,y,p.z),f,UP,.76,mv)};
let sense=1,senseTo=1;
// ---- 台本 ----
function*story(){
 resetOut();place('out');const seedS=30;w.path=ray(PA,68,3.2);w.s=0;w.sp=5;const sp=w.path.at(seedS+2.6);seedO.position.set(sp.x,sp.y+.72,sp.z);seedO.rotation.set(0,PA+Math.PI+.35,.1);seedO.visible=true;scentK=0;sense=senseTo=1;pit=0;const f0=w.path.at(4).sub(w.path.at(0));yaw=Math.atan2(-f0.x,-f0.z);
 yield*wait(.6);yield*speak('あなたは、一匹のアリ。',2.8,true);yield*speak('体の長さは、3ミリ。',2.4,true);
 yield*fade(0,2.6);yield*wait(.6);
 scentK=.35;const go=walk(seedS,'押しているあいだ、歩く');let r=go.next(),said=0;while(!r.done){const dt=yield;r=go.next(dt);scentK=lerp(.35,1,w.s/seedS);if(!said&&w.s>7){said=1;say('いい匂いがする。',3)}if(said==1&&w.s>19){said=2;say('この匂いは、がまんできない。',3.2)}}
 focusP=seedO.position.clone();note(7);yield*speak('スミレの種だ。',2.6);yield*speak('あなたの体の、半分以上もある。',3);
 yield*hold('長押しで、くわえる',1.9,(p,on)=>{carry=p*.35;seedO.position.y=sp.y+.72+p*.5+(on?R(-.03,.03):0);seedO.rotation.z=.1+p*.35;if(on&&Math.random()<.2)hit(R(300,700),.06,.12,1)});
 seedO.visible=false;cam.add(seed);lift=0;carry=1;hit(420,.12,.4,1);chord([0,7,12],.07);focusP=null;scentK=0;yield*speak('重い。でも、持てる。',2.6);
 w.sp=4.2;{const q=walk(w.path.len-9,'巣へ帰る');let r=q.next(),k=0;const a=w.s;while(!r.done){const dt=yield;r=q.next(dt);flow=clamp((w.s-a)/20,0,1);if(!k&&w.s>a+5){k=1;say('歩きながら、おなかの先で\n地面に匂いを付けていく。',4)}if(k==1&&w.s>a+17){k=2;say('匂いをたどって、妹たちが出てきた。',3.8);note(4)}}}
 yield*speak('働きアリは、みんなメス。\nこの巣の全員が、あなたの家族。',4);
 // 門番
 guard={s:w.path.len-.5,t:0};yield*walk(w.path.len-4.9);focusP=V().copy(w.path.at(guard.s)).add(V(0,1,0));yield*speak('入口で、止められた。',2.6);
 yield*stroke('指を左右に動かして、触角でふれあう',W*2.6);chord([0,4,7],.07);yield*speak('同じ家の匂い。\n通っていい。',3);guard.t=.01;yield*wait(1.1);focusP=null;w.lim=w.path.len;w.auto=true;yield*wait(.9);yield*fade(1,1.1);w.auto=false;guard=null;flow=0;
 // 地中
 place('nest');w.path=N;w.s=9;w.sp=4.6;look.x=look.y=0;{const f=N.at(13).sub(N.at(9));yaw=Math.atan2(-f.x,-f.z)}sense=.12;senseTo=.12;yield*wait(.3);yield*fade(0,1.6);
 yield*speak('ここから先は、光が届かない。',3);{const q=walk(24,'奥へ進む');let r=q.next();let k=0;while(!r.done){const dt=yield;r=q.next(dt);if(!k&&w.s>14){k=1;senseTo=1;say('目は、もう使わない。\n触角と匂いで、世界が見えてくる。',4.4);chord([0,3,7,10],.05)}}}
 // 口移し
 {const g=N.at(29.2),b=N.at(26);N.guest={p:g,f:b.clone().sub(g).normalize(),u:V(0,1,0),mv:0};focusP=g.clone().add(V(0,.9,0));yield*walk(24.4);yield*speak('妹が、あなたの口元をたたく。\n「おなかがすいた」',3.8);seed.visible=false;
  yield*hold('長押しで、口移しで分ける',2.6,(p,on)=>{drop.visible=p>.02;drop.position.set(0,-.12-.02*Math.sin(G.t*9),-.62-p*.75);drop.scale.setScalar(.5+Math.sin(p*3.14)*.8);if(on&&Math.random()<.06)tone(R(300,420),.12,.06,'sine',R(480,640))});drop.visible=false;note(9);yield*speak('アリのおなかには、自分の胃のほかに\nみんなで分けるための胃がある。',4.4);seed.visible=true;const side=V().crossVectors(N.guest.f,UP).normalize();let t=0;N.guest.mv=1;focusP=null;while(t<1.5){const dt=yield;t+=dt;N.guest.p.addScaledVector(side,dt*1.9).addScaledVector(UP,dt*1.1);N.guest.u.addScaledVector(side,-dt*1.1)}}
 // 幼虫の部屋
 N.room.position.set(-24,-17.2,-25);{const q=walk(N.sN);let r=q.next(),k=0;while(!r.done){const dt=yield;r=q.next(dt);if(N.guest&&w.s>36)N.guest=null;N.room.intensity=clamp((w.s-(N.sN-16))/12,0,1)*30;if(!k&&w.s>N.sN-8){k=1;say('子ども部屋。',2.8);chord([0,4,7,11,14],.06)}}}
 for(let i=0;i<4;i++)N.B[i].want=true;focusP=N.B[0].p.clone().add(V(-.6,.9,.9));yield*speak('幼虫は、歩けない。\n体をのばして「おなかがすいた」と伝える。',4.4);
 for(let i=0;i<4;i++){const b=N.B[i],hd=()=>b.p.clone().add(V(0,1.35*b.s,0)).lerp(cam.position,.10);focusP=b.p.clone().add(V(0,.7,0));yield*tap(i?'次の子へ':'のびあがった幼虫にふれて、白い所を分ける',hd);act();const s0=elai.scale.x,s1=1-(i+1)/4;hit(900,.09,.25,2,'bandpass',500);let t=0;drop.visible=true;const a=V(0,-.30,-.75);while(t<1){const dt=yield;t+=dt*1.5;const h=cam.worldToLocal(hd());drop.position.lerpVectors(a,h,Math.min(1,t));drop.scale.setScalar(.8);elai.scale.setScalar(Math.max(.001,lerp(s0,s1,Math.min(1,t))))}drop.visible=false;b.want=false;b.fed=true;note([0,4,7,12][i],.08)}
 focusP=null;yield*wait(.5);yield*speak('食べるのは、白い所だけ。',3);yield*speak('かたい種は、だれも食べない。',3.2);yield*speak('スミレは、アリに運んでもらうために\nこのごちそうを付けていた。',5);
 // 女王
 N.room2??=(()=>{const l=new THREE.PointLight('#ffdcb8',0,30,1.5);N.scene.add(l);return l})();N.room2.position.copy(N.QP).add(V(1,6.2,1));{const q=walk(N.sQ,'もっと奥へ');let r=q.next(),k=0;while(!r.done){const dt=yield;r=q.next(dt);N.room.intensity=30*clamp(1-(w.s-N.sN-6)/10,0,1);N.room2.intensity=clamp((w.s-(N.sQ-17))/13,0,1)*60;if(!k&&w.s>N.sQ-13){k=1;say('巣の、いちばん奥。',3);chord([-5,2,7,11,14],.07)}}}
 focusP=N.QP.clone().addScaledVector(N.qf,2.6).add(V(0,2.1,0));yield*wait(1.2);yield*speak('女王。\nあなたの、母さん。',3.8);yield*stroke('触角で、母さんにふれる',W*2.2);chord([0,4,7,12,16],.07);
 w.path=line(N.tour);w.s=0;w.sp=3.4;focusP=null;G.follow=()=>N.tip.clone().lerp(N.QP.clone().add(V(0,2,0)),clamp(1-w.s/w.path.len*1.25,0,1));yield*walk(w.path.len,'そっと、後ろへまわる');
 N.qegg.visible=true;{let t=0;note(12);while(t<1){const dt=yield;t+=dt*.42;const e=Math.min(1,t);N.qegg.position.copy(N.tip).addScaledVector(N.qf,-e*.85).add(V(0,-e*e*.55,0));N.qegg.quaternion.setFromUnitVectors(V(0,0,1),N.qf);N.qegg.scale.setScalar(.4+.6*e)}}
 yield*speak('卵が、生まれた。',3);yield*speak('あなたも、はじめは白い卵だった。',3.8);yield*speak('若いころは、ここで子守りをした。',3.8);yield*speak('外へ出るのは、\n年をとってからの仕事。',4.6);yield*wait(.6);yield*fade(1,1.8);G.follow=null;
 yield*speak('あなたは、もう年をとったアリ。',4.2,true);yield*wait(.4);
 // 種を捨てに
 place('out');N.room2.intensity=0;w.path=ray(DA,3.6,7.6,.2);w.s=0;w.sp=2.6;w.eye=1.35;look.x=look.y=0;O.sun.color.set('#ffb067');O.sun.intensity=5.6;O.scene.environmentIntensity=1.05;O.scene.backgroundIntensity=.8;{const f=w.path.at(4).sub(w.path.at(0));yaw=Math.atan2(-f.x,-f.z)}post.exp=2.4;yield*fade(0,2.2);yield*speak('残った種を、外へ。',2.8);yield*walk(w.path.len,'ごみ捨て場へ');focusP=mid.clone().add(V(0,.4,0));yield*speak('食べかすや土が、つもった場所。',3);
 yield*hold('長押しで、種を置く',1.5,p=>{carry=1-p*.8});cam.remove(seed);carry=0;seedO.visible=true;seedO.children[1].visible=false;seedO.position.copy(mid).add(V(0,.62,0));seedO.rotation.set(.1,1,.2);hit(300,.12,.3,1);yield*wait(.8);yield*speak('今日の仕事は、おしまい。',3.2);
 {let t=0;while(t<1){const dt=yield;t+=dt/7;O.sun.intensity=lerp(5.6,.3,t);O.sun.color.lerpColors(new THREE.Color('#ffb067'),new THREE.Color('#ff6a3a'),t);O.scene.environmentIntensity=lerp(1.05,.16,t);O.scene.backgroundIntensity=lerp(.8,.07,t);w.eye=lerp(1.35,.75,t);if(t>.35&&!lt)say('',.1)}}
 yield*fade(1,2.4);yield*wait(.8);yield*speak('冬がきて、',2.6,true);yield*speak('春がきた。',2.8,true);
 // 春
 seedO.children[1].visible=true;seedO.visible=false;herb.visible=false;O.sun.color.set('#fff0d6');O.sun.intensity=5.4;O.scene.environmentIntensity=1.5;O.scene.backgroundIntensity=1;for(const b of blooms){b.visible=true;b.scale.setScalar(.12)}me.visible=false;w.path=null;const a0=DA+.25;free={t:0};post.focus=26;post.range=30;yield*fade(0,3);chord([0,4,7,11,14,19],.08);
 {let t=0,k=0;while(t<1){const dt=yield;t+=dt/17;free.t=t;blooms.forEach((b,i)=>{const e=clamp(t*3.4-i*.16,0,1),q=1-(1-e)**3;b.scale.setScalar(.12+.88*q);b.fl.forEach((f,j)=>{const o=clamp(t*3.2-.65-i*.15-j*.12,0,1);f.scale.setScalar(.15+.85*o*o*(3-2*o))})});if(!k&&t>.2){k=1;say('あなたは、もういない。',4)}if(k==1&&t>.52){k=2;say('でも、ここにスミレが咲いた。',5);chord([7,11,14,19,23],.08)}}}
 yield*wait(2.6);G.mode='end';$('play').hidden=true;$('end').hidden=false;$('end').scrollTop=0}
// ---- 1コマ ----
function step(dt){G.t+=dt;clk.value+=dt;const s=stick();lt=Math.max(0,lt-dt);if(!lt)$('line').style.opacity=0;G.black+=clamp(G.blackTo-G.black,-dt*G.bs,dt*G.bs);$('black').style.opacity=G.black*G.black*(3-2*G.black);post.exp=lerp(post.exp,1,1-Math.exp(-1.4*dt));sense=lerp(sense,senseTo,1-Math.exp(-1.1*dt));
 if(G.mode==='title'){const t=G.t*.06;w.path=TP;w.s=20+Math.sin(t)*6;w.on=false;look.x=Math.sin(t*2.3)*.3}
 else if(co){const r=co.next(dt);if(r.done)co=null}
 // 歩く
 const go=w.auto||w.on&&s.on&&s.y<.8,tv=go&&w.path&&w.s<w.lim?w.sp:0;w.vel=lerp(w.vel,tv,1-Math.exp(-6*dt));if(w.path&&w.on||w.auto){w.s=Math.min(w.lim,w.s+w.vel*dt)}const o=step_;step_+=w.vel*dt*1.9;if(Math.floor(step_/1.57)!==Math.floor(o/1.57)&&w.vel>.6)hit(R(1800,3600),.03,G.place==='nest'?.055:.04,2);
 if(w.path&&!free){w.path.at(w.s,pos);const A1=w.path.at(Math.min(w.s+3.2,w.path.len)),A0=w.path.at(Math.max(0,w.s-.8));fw.copy(A1).sub(A0);let ty=Math.atan2(-fw.x,-fw.z),tp=Math.atan2(fw.y,Math.hypot(fw.x,fw.z))*.85-.05;const fp=G.follow?.()??focusP;if(fp){const d=fp.clone().sub(cam.position);ty=Math.atan2(-d.x,-d.z);tp=Math.atan2(d.y,Math.hypot(d.x,d.z))}
  const dy=Math.atan2(Math.sin(ty-yaw),Math.cos(ty-yaw)),k=1-Math.exp(-(fp?2.2:3.2)*dt);yaw+=dy*k;pit+=(tp-pit)*k;const lk=w.on||G.mode==='title'?1:0;if(G.mode!=='title'){look.x=lerp(look.x,s.on?-s.x*.75*lk:0,1-Math.exp(-3*dt));look.y=lerp(look.y,s.on&&lk?clamp(-s.y,-.6,.6)*.35:0,1-Math.exp(-3*dt))}
  const b=Math.sin(step_*2)*.05*Math.min(1,w.vel/4),cs=1-Math.exp(-11*dt);cam.position.lerp(V(pos.x,pos.y+w.eye+b,pos.z),G.snap?1:cs);G.snap=false;cam.rotation.set(pit+look.y,yaw+look.x,Math.sin(step_)*.014,'YXZ')}
 if(free){const t=free.t,e=t*t*(3-2*t),an=DA+.75+e*.4,r=lerp(19,40,e),x=mid.x+Math.cos(an)*r,z=mid.z+Math.sin(an)*r;cam.position.set(x,gh(x,z)+lerp(3,33,e),z);cam.lookAt(mid.x,mid.y+lerp(16,15,e),mid.z)}
 // 体
 me.visible=!free;carryPose(dt);
 if(G.place==='out')outside(dt);else{N.update(dt,cam,sense)}
 const out=G.place==='out';bed('wind',out?520:140,out?.4:1,G.mode==='load'?0:out?.045:.16);if(out&&Math.random()<dt*.35&&G.black<.5){const f=R(2600,4300);for(let i=0;i<(R(4)|0)+1;i++)tone(f*R(.94,1.06),.09,.012,'sine',f*R(.8,1.25),i*.13)}if(!out&&Math.random()<dt*.5)hit(R(600,1500),.05,.025,3)}
function carryPose(dt){lift=lerp(lift,carry,1-Math.exp(-5*dt));seed.position.set(Math.sin(step_)*.012,-.55+.03*Math.abs(Math.sin(step_*2))*Math.min(1,w.vel/4)-(1-lift)*.35,-.98-(1-lift)*.35);seed.rotation.set(.12+Math.sin(step_)*.02,Math.PI/2+.10+Math.sin(step_*2)*.015,.12);seed.scale.setScalar(.29);
 jaws.forEach((j,i)=>j.rotation.y=(i?-1:1)*(carry>.3?.02:.22+.08*Math.sin(G.t*2.6)));feel.forEach((f,i)=>{f.rotation.x=.1*Math.sin(G.t*4.4+i*2)+(sweep?-.16:0);f.rotation.y=.15*Math.sin(G.t*3+i*3)+sweep*-.4});legs.forEach((l,i)=>{const s=Math.sin(step_*2+i*Math.PI);l.rotation.y=(i?1:-1)*(-.25+s*.3);l.rotation.z=(i?1:-1)*Math.max(0,Math.cos(step_*2+i*Math.PI))*.22})}
function outside(dt){O.wind.value+=dt;if(!free)O.follow(cam.position,yaw,false);if(free){const d=V(0,0,-1).applyQuaternion(cam.quaternion);{const ax=mid.x-cam.position.x,az=mid.z-cam.position.z,l=ax*ax+az*az;O.follow(cam.position,Math.atan2(-d.x,-d.z),true,q=>{if(q.r<6)return false;const u=clamp(((q.x-cam.position.x)*ax+(q.z-cam.position.z)*az)/l,-.2,1),e=Math.hypot(q.x-cam.position.x-ax*u,q.z-cam.position.z-az*u);return e<(q.r>14?15:9)})}}dustO(dt,cam.position);sisO.clear();
 // 種からただよう匂い
 {const o3=new THREE.Object3D(),sp=seedO.position;for(let i=0;i<60;i++){const t=(G.t*.09+i/60)%1,a=i*2.4;o3.position.set(sp.x+Math.cos(PA)*t*24+Math.sin(i*1.7+G.t*.5)*(.4+t*2.4),0,sp.z+Math.sin(PA)*t*24+Math.cos(i*2.3+G.t*.4)*(.4+t*2.4));o3.position.y=gh(o3.position.x,o3.position.z)+.8+Math.sin(i+G.t)*.4+t*1.1;o3.quaternion.copy(cam.quaternion);o3.scale.setScalar((.5+t*1.3)*(scentK>.01?1:0)*Math.sin(t*3.14)*(.5+scentK*.7)*clamp((o3.position.distanceTo(cam.position)-2.5)/7,0,1));o3.updateMatrix();scent.setMatrixAt(i,o3.matrix)}scent.instanceMatrix.needsUpdate=true;scent.material.opacity=.26*scentK}
 // 匂いをたどる妹たち
 if(flow>0&&w.path){if(stream.length<Math.floor(flow*11)&&Math.random()<dt*2.4)stream.push({s:w.path.len-1,o:(stream.length%2?1:-1)*R(1.7,2.5),sp:R(4.5,6)});for(const a of stream){a.s-=a.sp*dt;if(a.s<w.s-16)a.s=w.path.len-1;const p=w.path.at(a.s),q=w.path.at(a.s-.6),f=q.sub(p).normalize(),sd=V(-f.z,0,f.x);p.addScaledVector(sd,a.o+Math.sin(a.s*.4)*.3);if(p.distanceTo(cam.position)>1.7)outAnt(p,f,1)}}
 if(guard){if(guard.t){guard.t+=dt}const p=w.path.at(guard.s),d=cam.position.clone().sub(p).setY(0).normalize(),sd=V(-d.z,0,d.x),k=Math.min(1,guard.t*.8);p.addScaledVector(sd,k*3);outAnt(p,d.addScaledVector(sd,k*.9).normalize(),guard.t&&k<1?1:0)}
 if(!flow&&!free&&G.black<.99)for(let i=0;i<3;i++){const a=G.t*.12+i*2.1,p=V(Math.cos(a)*(4.6+i*.4),0,Math.sin(a)*(4.6+i*.4));if(p.distanceTo(cam.position)>2.4)outAnt(p,V(-Math.sin(a),0,Math.cos(a)),1)}
 sisO.done()}
let TP;
function title(){resetOut();place('out');TP=ray(PA,68,3.2);const sp=TP.at(31);seedO.position.set(sp.x,sp.y+.72,sp.z);seedO.rotation.set(0,PA+Math.PI+.35,.1);seedO.visible=true;seedO.children[1].visible=true;scentK=.3;G.mode='title';G.blackTo=0;G.bs=.6;w.eye=1.35;w.path=TP;w.s=20;const f=TP.at(24).sub(TP.at(20));yaw=Math.atan2(-f.x,-f.z);G.snap=true;$('title').hidden=false;$('end').hidden=true;$('play').hidden=true}
function start(){audioOn();tone(330,.5,.08);$('title').hidden=true;$('end').hidden=true;$('play').hidden=false;G.mode='play';G.black=1;G.blackTo=1;w.eye=1.35;w.auto=false;w.on=false;G.follow=null;inp.down=false;act();ring();co=story();co.next();G.snap=true}
$('go').onclick=$('again').onclick=start;$('mute').onclick=()=>{snd.mute=!snd.mute;$('mute').setAttribute('aria-pressed',snd.mute)};
const render=()=>draw(G.place==='nest'?N.scene:O.scene,cam);
let last=0,slow=0,n=0;function loop(t){if(!window.__stop){const raw=(t-last)/1000;last=t;if(raw<.5){step(Math.min(raw,.045));render();if(raw>.03)slow++;if(++n>90){if(slow>50)lowerQuality();slow=n=0}}}requestAnimationFrame(loop)}
// アプリ内ブラウザ：画面ごと動く操作を止める（最後の読み物はスクロールできる）
for(const t of['touchmove','gesturestart','dblclick'])document.addEventListener(t,e=>{if(!e.target.closest?.('#end'))e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>e.preventDefault());visualViewport?.addEventListener('resize',()=>dispatchEvent(new Event('resize')));
window.__g={G,step,draw:render,start,inp,w,cam,get N(){return N},get O(){return O},line:()=>$('line').style.opacity==='1'?$('line').textContent:'',act:()=>$('act').style.opacity==='1'?$('act').textContent:''};
load(p=>$('load').textContent=`${Math.round(p*100)}%`).then(()=>new Promise(r=>setTimeout(r,30))).then(()=>{body();O=null;buildOutside();N=makeNest();title();$('load').remove();G.ready=true;requestAnimationFrame(loop)}).catch(e=>{$('load').textContent='読み込めませんでした。開き直してください';console.error(e)});
