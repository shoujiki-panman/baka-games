// 机上作戦: カメラに映った本物の机を戦場にする
import * as T from 'three';
import{Tracker,startPose,camPos,toGray,tr3}from'./kijo/track.js';
import{build,cast,hitRay,heightAt,cellAt,CELL,X0,Z0,NX,NZ}from'./kijo/field.js';
import{War,S,U}from'./kijo/war.js';import{FX}from'./kijo/fx.js';import*as A from'./kijo/sound.js';import{loadSoldier}from'./kijo/soldier.js';
import {sharer,cover} from './share.js';
const $=i=>document.getElementById(i),stage=$('stage'),cam=$('cam'),DBG=location.hash.includes('debug'),R=(a=1,b=0)=>b+Math.random()*(a-b),pick=a=>a[Math.random()*a.length|0];
const base=new URL('.',document.baseURI).href,FK=.745; // 焦点距離/長辺（スマホの標準レンズの平均）
let mode='title',live=false,W=0,H=0,vw=1080,vh=1920,f=1,F=null,war=null,trk=null,pose=null,now=0,snd=true,paused=false;
// ---- 描画
const gl=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.toneMapping=T.NoToneMapping;gl.autoClear=true;
const sc=new T.Scene,c3=new T.PerspectiveCamera(50,1,.02,30);c3.matrixAutoUpdate=false;sc.matrixWorldAutoUpdate=true;
const hemi=new T.HemisphereLight(0xffffff,0x9c8468,1.55),sun=new T.DirectionalLight(0xfff4e2,2.5);sun.position.set(-1.1,2.4,.3);sun.target.position.set(0,0,-.9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5,near:.3,far:5});sun.shadow.bias=-.0006;sun.shadow.normalBias=.002;sun.shadow.radius=3;sc.add(hemi,sun,sun.target);
const bgM=new T.ShaderMaterial({uniforms:{t:{value:null},k:{value:new T.Vector2(1,1)},d:{value:0}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;uniform vec2 k;void main(){u=vec2(.5)+position.xy*.5*k;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float d;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(c*(1.-d),1.);}'});
const bg=new T.Mesh(new T.PlaneGeometry(2,2),bgM);bg.frustumCulled=false;bg.renderOrder=-100;sc.add(bg);
const shM=new T.ShadowMaterial({opacity:.40,color:0x120a04,depthWrite:false}),floor=new T.Mesh(new T.PlaneGeometry(6,6),shM);floor.rotation.x=-Math.PI/2;floor.position.z=-1;floor.receiveShadow=true;floor.renderOrder=2;sc.add(floor);
let occ=null,occ2=null,occ3=null,gridM=null;const fx=new FX(sc,c3);fx.quiet=true;
const ov=$('ov'),g=ov.getContext('2d');let dpr=1;
function size(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(devicePixelRatio||1,2);gl.setPixelRatio(Math.min(dpr,window.__pr||2));gl.setSize(W,H,false);ov.width=W*dpr;ov.height=H*dpr;proj()}
function proj(){const k=Math.max(W/vw,H/vh);f=(window.__fk||(live?FK:.72))*Math.max(vw,vh)*k;bgM.uniforms.k.value.set(W/(vw*k),H/(vh*k));const n=.03,r=20;c3.projectionMatrix.set(2*f/W,0,0,0,0,2*f/H,0,0,0,0,-(r+n)/(r-n),-2*r*n/(r-n),0,0,-1,0);c3.projectionMatrixInverse.copy(c3.projectionMatrix).invert()}
addEventListener('resize',size);
function setPose(p){pose=p;const r=p.R,t=p.t;c3.matrixWorldInverse.set(r[0],r[1],r[2],t[0],-r[3],-r[4],-r[5],-t[1],-r[6],-r[7],-r[8],-t[2],0,0,0,1);c3.matrix.copy(c3.matrixWorldInverse).invert();c3.matrixWorld.copy(c3.matrix);c3.position.setFromMatrixPosition(c3.matrix);c3.matrixWorldNeedsUpdate=false}
const scr=(x,y,z)=>{const r=pose.R,t=pose.t,a=r[0]*x+r[1]*y+r[2]*z+t[0],b=r[3]*x+r[4]*y+r[5]*z+t[1],c=r[6]*x+r[7]*y+r[8]*z+t[2];return c<.03?null:[f*a/c+W/2,f*b/c+H/2,c]};
const rayAt=(px,py)=>{const q=tr3(pose.R),a=(px-W/2)/f,b=(py-H/2)/f;return{o:camPos(pose),d:[q[0]*a+q[1]*b+q[2],q[3]*a+q[4]*b+q[5],q[6]*a+q[7]*b+q[8]]}};
const ground=(px,py)=>{const r=rayAt(px,py);return cast(F,r.o,r.d)};
// ---- 高さの地図から、見えない「かくし板」と走査の網を作る
function terrain(fl){for(const m of[occ,occ2,occ3,gridM])if(m){sc.remove(m);m.geometry.dispose()}
  const w=fl.w,h=fl.h,ix=[],P=fl.X,y=fl.yy,iz=fl.iz;const ok=(a,b)=>Math.abs(fl.D[a]-fl.D[b])/fl.S<.05*Math.max(.3,iz[a])+.03;for(let v=1;v<h-2;v++)for(let u=1;u<w-2;u++){const a=v*w+u,b=a+1,c=a+w,d=c+1;if(iz[a]<.2||Math.max(y[a],y[b],y[c],y[d])<.026)continue;if(ok(a,b)&&ok(a,c)&&ok(b,c))ix.push(a,c,b);if(ok(b,c)&&ok(b,d)&&ok(c,d))ix.push(b,c,d)}
  const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(P,3));ge.setIndex(ix);ge.computeVertexNormals();occ=new T.Mesh(ge,new T.ShadowMaterial({opacity:.34,color:0x120a04,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));occ.receiveShadow=true;occ.renderOrder=1;occ.frustumCulled=false;sc.add(occ);occ3=new T.Mesh(ge,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}));occ3.renderOrder=-20;occ3.frustumCulled=false;sc.add(occ3);
  // 横や後ろから見たとき用: 升目を押し出した塊（ひと回り小さく）
  const vp=[],vi=[],HH=(c,r)=>{const k=r*NX+c;return fl.lab[k]&&fl.lab[k-1]&&fl.lab[k+1]&&fl.lab[k-NX]&&fl.lab[k+NX]?fl.H[k]:0};const quad=(...q)=>{const n=vp.length/3;vp.push(...q);vi.push(n,n+1,n+2,n,n+2,n+3)};
  for(let r=1;r<NZ-1;r++)for(let c=1;c<NX-1;c++){let q=HH(c,r);if(!q)continue;const e=[HH(c-1,r),HH(c+1,r),HH(c,r-1),HH(c,r+1)];const x=X0+c*CELL,z=Z0+r*CELL,X=x+CELL,Z=z+CELL;q-=.012;const t=e.map(v=>Math.max(0,v-.012));quad(x,q,z,x,q,Z,X,q,Z,X,q,z);if(t[0]<q)quad(x,t[0],z,x,t[0],Z,x,q,Z,x,q,z);if(t[1]<q)quad(X,t[1],Z,X,t[1],z,X,q,z,X,q,Z);if(t[2]<q)quad(X,t[2],z,x,t[2],z,x,q,z,X,q,z);if(t[3]<q)quad(x,t[3],Z,X,t[3],Z,X,q,Z,x,q,Z)}
  const g2=new T.BufferGeometry();g2.setAttribute('position',new T.Float32BufferAttribute(vp,3));g2.setIndex(vi);occ2=new T.Mesh(g2,new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}));occ2.renderOrder=-20;occ2.frustumCulled=false;sc.add(occ2);
  // 走査の網
  const lp=[],st=7;for(let v=2;v<h-2;v+=st)for(let u=2;u<w-3;u++){const a=v*w+u;if(iz[a]>.25&&ok(a,a+1))lp.push(a,a+1)}for(let u=2;u<w-2;u+=st)for(let v=2;v<h-3;v++){const a=v*w+u;if(iz[a]>.25&&ok(a,a+w))lp.push(a,a+w)}
  const g3=new T.BufferGeometry();g3.setAttribute('position',new T.BufferAttribute(P,3));g3.setIndex(lp);gridM=new T.LineSegments(g3,new T.ShaderMaterial({uniforms:{s:{value:0},a:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 p;void main(){p=position;vec4 m=viewMatrix*vec4(position,1.);m.z+=.004;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float s,a;varying vec3 p;void main(){float d=s+p.z;float e=step(0.,d)*exp(-d*2.2);float l=smoothstep(.06,0.,abs(d));vec3 c=mix(vec3(.12,.5,.75),vec3(1.,.42,.12),smoothstep(.03,.10,p.y));gl_FragColor=vec4(c*(e*.9+l*1.6+step(0.,d)*.10*smoothstep(.03,.06,p.y)*3.)*a,1.);}'}));gridM.frustumCulled=false;gridM.renderOrder=8;sc.add(gridM)}
const KIND=o=>o.h>.27?'塔':o.h>.10&&o.long>.42?'城壁':o.h>.10?'とりで':o.h>.058?'丘':'塀';
const MARGIN=.045;let aP=null; // 最初に撮った範囲だけを戦場にする
const inView=(x,z)=>{const r=aP.R,t=aP.t,c=r[6]*x+r[8]*z+t[2];if(c<.2||c>2.0)return false;const L=Math.max(vw,vh),k=(live?window.__fk||FK:.72)*L,k2=Math.max(W/vw,H/vh);const u=(r[0]*x+r[2]*z+t[0])/c*k*k2/W+.5,v=(r[3]*x+r[5]*z+t[1])/c*k*k2/H+.5;return u>MARGIN&&u<1-MARGIN&&v>.12&&v<.87};
function setField(D,w,h,p){const fl=build(D,w,h,(live?window.__fk||FK:.72)*Math.max(w,h),p);if(!fl)return null;F=fl;aP={R:p.R.slice(),t:p.t.slice()};terrain(fl);return fl}
// ---- 見本の机
let sampleTex=null,sampleD=null;
async function sample(){if(!sampleTex){const[t,b]=await Promise.all([new T.TextureLoader().loadAsync(base+'desk.jpg'),fetch(base+'desk.bin').then(r=>r.arrayBuffer())]);t.generateMipmaps=false;t.minFilter=T.LinearFilter;sampleTex=t;const q=new Uint16Array(b,8),m=new Float32Array(b,0,2);sampleD=Float32Array.from(q,v=>m[0]+v/65535*(m[1]-m[0]))}
  live=false;stage.classList.add('still');vw=1080;vh=1920;bgM.uniforms.t.value=sampleTex;size();const a=Math.atan2(1,.9);setPose(startPose([0,-Math.cos(a),-Math.sin(a)]));setField(sampleD,224,392,pose);tint(null)}
function tint(d){let r=.9,gg=.88,b=.84;if(d){r=gg=b=0;const n=d.length/4;for(let i=0;i<d.length;i+=64){r+=d[i];gg+=d[i+1];b+=d[i+2]}const k=16/n/255;r*=k;gg*=k;b*=k}const l=(r+gg+b)/3,q=d?Math.max(.45,Math.min(1.25,l*1.9)):1;hemi.color.setRGB(r/l*.6+.4,gg/l*.6+.4,b/l*.6+.4);hemi.intensity=1.55*q;sun.intensity=2.5*q;sun.color.setRGB(.5+r/l*.55,.5+gg/l*.48,.5+b/l*.42)}
// ---- カメラと傾き
let up=null,upN=0,vtex=null,lastT=-1;const small=document.createElement('canvas'),sx=small.getContext('2d',{willReadFrequently:true});let gw=0,gh=0,gray=null;
const cv=document.createElement('canvas'),cx=cv.getContext('2d');
function onOri(e){if(e.beta==null)return;const b=e.beta*Math.PI/180,q=e.gamma*Math.PI/180;const x=-Math.cos(b)*Math.sin(q),y=Math.sin(b),z=Math.cos(b)*Math.cos(q);const a=((screen.orientation&&screen.orientation.angle)??window.orientation??0)*Math.PI/180;const X=x*Math.cos(a)-y*Math.sin(a),Y=x*Math.sin(a)+y*Math.cos(a);const n=[X,-Y,-z];up=up?up.map((v,i)=>v*.7+n[i]*.3):n;upN++}
async function openCam(){if(window.__fake){await window.__fake();return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw Error('none');cam.srcObject=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}}});await cam.play();for(let i=0;i<60&&!cam.videoWidth;i++)await new Promise(r=>setTimeout(r,50))}
function closeCam(){if(cam.srcObject){cam.srcObject.getTracks().forEach(t=>t.stop());cam.srcObject=null}}
const src=()=>window.__frame?window.__frame():cam.readyState>=2?{el:cam,w:cam.videoWidth,h:cam.videoHeight,t:cam.currentTime}:null;
let fr=null;
function grab(){const s=src();if(!s||!s.w||s.t===lastT)return false;lastT=s.t;fr=s;if(s.w!=vw||s.h!=vh||!gw){vw=s.w;vh=s.h;const k=384/Math.max(vw,vh);gw=Math.round(vw*k/8)*8;gh=Math.round(vh*k/8)*8;small.width=gw;small.height=gh;gray=new Float32Array(gw*gh);cv.width=vw;cv.height=vh;if(vtex)vtex.dispose();vtex=new T.CanvasTexture(cv);vtex.generateMipmaps=false;vtex.minFilter=T.LinearFilter;bgM.uniforms.t.value=vtex;size();if(trk&&mode!='aim')toAim('画面の向きが変わったので、撮り直してください')}
  cx.drawImage(s.el,0,0,vw,vh);vtex.needsUpdate=true;return true}
// ---- 奥行きAI
let wk=null,wkP=0,wkOK=false,wkErr=null,wkR=null;
function startAI(){if(wk&&!wkErr)return;wkErr=null;wkP=0;try{wk=window.__worker?window.__worker():new Worker(base+'depth-worker.js');wk.onmessage=e=>{const m=e.data;if(m.p!=null)wkP=m.p;if(m.ready)wkOK=true;if(m.err){wkErr=m.err;console.warn('depth',m.err);if(wkR){wkR(null);wkR=null}}if(m.d&&wkR){wkR(m);wkR=null}aimUI()};wk.onerror=e=>{wkErr=e.message||'worker';aimUI()};wk.postMessage({init:1,base})}catch(e){wkErr=String(e)}}
const depth=()=>new Promise(ok=>{const L=392,s=Math.round(L*Math.min(vw,vh)/Math.max(vw,vh)/14)*14,w=vw>vh?L:s,h=vw>vh?s:L,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(cv,0,0,w,h);const d=x.getImageData(0,0,w,h);tint(d.data);wkR=ok;wk.postMessage({w,h,px:d.data})});
// ---- 画面
const show=i=>{for(const k of['title','aim','brief','hud','end'])$(k).hidden=k!=i};
function say(t,s=2.6,c=''){if(tut)return;const e=document.createElement('span');e.textContent=t;e.className=c;$('say').append(e);while($('say').children.length>1)$('say').firstChild.remove();setTimeout(()=>e.remove(),s*1000);if(c!='warn')A.radio()}
fx.say=(t,s,c)=>{if(mode=='play')say(t,s,c)};
let tipK='';const tip=t=>{if(tipK===t)return;tipK=t;$('tip').hidden=!t;$('tip').textContent=t||''};
function aimUI(){if(mode!='aim')return;const b=$('bShot');let t='机をななめ上から映す。\n物は3〜6個あると面白い';if(wkErr){b.disabled=false;b.textContent='もう一度読み込む';t='読み込みに失敗しました。通信を確認してください\n（'+wkErr.slice(0,80)+'）'}else if(!wkOK){b.disabled=true;b.textContent=wkP<1?`机を読むAIを準備中 ${Math.round(wkP*100)}%`:'あと少しで準備完了'}else{b.disabled=false;b.textContent='この机を戦場にする'}
  if(up&&wkOK){const n=Math.hypot(...up),p=Math.asin(Math.max(-1,Math.min(1,-up[2]/n)))*180/Math.PI;if(p<24){t='もう少し、机を見下ろして';b.disabled=true}else if(p>78){t='真上すぎます。ななめから映して';b.disabled=true}}
  if(aimMsg)t=aimMsg;$('aimT').textContent=t;$('aimT').style.whiteSpace='pre-line'}
let aimMsg='';
function toAim(msg=''){mode='aim';aimMsg=msg;if(msg)setTimeout(()=>{aimMsg='';aimUI()},7000);trk=null;tip('');endWar();for(const m of[occ,occ2,occ3,gridM])if(m)m.visible=false;$('lost').hidden=true;show('aim');aimUI()}
function endWar(){if(war){for(const u of war.u)fx.drop(u);for(const q of war.gr)fx.gone(q);war=null}fx.clear();fx.em=[];sel=null;drag=null;arm=null;aim=null;nade=null;plan=null;pid=null}
$('bCam').onclick=async()=>{const b=$('bCam'),L=b.textContent;b.disabled=true;b.textContent='カメラを準備中';A.audio();
  try{const ori=typeof DeviceOrientationEvent!='undefined'&&DeviceOrientationEvent.requestPermission?DeviceOrientationEvent.requestPermission().catch(()=>{}):null;await Promise.race([ori,new Promise(r=>setTimeout(r,20000))]);
    if(window.claude&&claude.use){const wait=(p,t)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(null),t))]);try{const q=await wait(claude.use('permissions'),4000);if(q&&q.request)await wait(q.request(['camera','motion']),60000)}catch(e){}}
    addEventListener('deviceorientation',onOri);startAI();await openCam();live=true;stage.classList.remove('still');lastT=-1;gw=0;run=null;grab();size();toAim()}
  catch(e){console.warn('camera',e);const n=document.querySelector('.note');n.textContent=e.name=='NotAllowedError'?'カメラが許可されていません。ブラウザの設定で許可するか、見本の机で遊んでください。':'この画面ではカメラを使えません。SafariかChromeで開くか、見本の机で遊んでください。（'+(e.name||'')+'）';n.style.color='#ffc39e'}
  b.disabled=false;b.textContent=L};
$('bBack').onclick=()=>home();
$('bShot').onclick=async()=>{if(wkErr){startAI();aimUI();return}if(!wkOK||!grab()&&!fr)return;A.audio();A.ui(1);const u=up&&upN>3?up.slice():[0,-Math.cos(.87),-Math.sin(.87)];
  mode='scan';show('');tip('机を読み取っています。ゆっくり構えたまま');const p=startPose(u);trk=new Tracker(gw,gh,(window.__fk||FK)*Math.max(gw,gh));F=null;sx.drawImage(cv,0,0,gw,gh);toGray(sx.getImageData(0,0,gw,gh).data,gw*gh,gray);
  trk.start(gray,p,(r)=>{const q=cast(F&&F.H0?{H:F.H0,lab:F.lab0}:F,r.o,r.d);return q&&q.z>-3.2?{X:[q.x,q.y,q.z],N:[0,1,0],flat:q.y<.02}:null});setPose(p);const gc=document.createElement('canvas');gc.width=vw>>1;gc.height=vh>>1;gc.getContext('2d').drawImage(cv,0,0,gc.width,gc.height);$('ghost').src=gc.toDataURL('image/jpeg',.7);
  const m=await depth();if(mode!='scan')return;const fl=m&&setField(m.d,m.w,m.h,p);
  if(!m){toAim('AIが途中で止まりました。もう一度押してください\n（'+(wkErr||'不明').slice(0,80)+'）');return}if(!fl||fl.inl<.10){toAim('机の面を見つけられませんでした。\n机の何もない所も画面の中央に入れて、もう一度');return}
  // 特徴点に、読み取った高さを付け直す
  const kx=fl.w/gw,ky=fl.h/gh;for(const q of trk.pts){if(q.kf.i)continue;const i=Math.min(fl.h-1,q.v*ky|0)*fl.w+Math.min(fl.w-1,q.u*kx|0),y=fl.yy[i];if(y>.022){const X=[fl.X[i*3],y,fl.X[i*3+2]];q.X=X;q.X0=X.slice();const c=q.kf.c,d=[X[0]-c[0],y-c[1],X[2]-c[2]],l=Math.hypot(...d);q.r0=l;q.dir=d.map(v=>v/l)}else q.flat=true}
  scanT=0;A.scan();brief()};
let scanT=-1;
function brief(){mode='brief';tip('');const n=F.obs.length,t=new War(F,inView,{spawn(){}});const a=t.area*CELL*CELL;$('bfT').textContent=n?`遮蔽物 ${n}個を確認`:'遮蔽物がありません';$('bfP').textContent=a<.18?'兵士の歩ける場所がせまいです。もう少し離れて撮り直すのがおすすめです。':n<2?'このままだと隠れる場所がありません。箱やコップを置いて撮り直すのがおすすめです。':'机の物が、そのまま壁になります。';$('bRe').hidden=!live;$('bRe').textContent=run&&run.w?'置き直して、撮り直す':'撮り直す';show('brief');$('bGo').disabled=a<.06}
$('bRe').onclick=()=>toAim();
// ---- 作戦の進行
const learned=()=>{try{return localStorage.getItem('kijo-learned')=='1'}catch(e){return false}},learn=v=>{try{localStorage.setItem('kijo-learned',v)}catch(e){}};
let aim=null,nade=null,plan=null;
let run=null,sel=null,drag=null,arm=null,tut=0,tutT=0,endT=0,slow=1,seenO=new Set,radT=0;
const WAVES=[{n:4,skill:.70,nades:0,push:.85},{n:7,skill:.64,nades:4,push:1.05,gap:10,fl:2},{n:9,skill:.60,nades:9,push:1.2,gap:8.5,fl:3}];
function spawnAt(v,n){ // 画面の縦位置 v のあたりに、横並びの場所を探す
  const c=[];for(let k=0;k<NX*NZ;k++){if(!war.walk[k])continue;const x=X0+(k%NX+.5)*CELL,z=Z0+((k/NX|0)+.5)*CELL;const r=aP.R,t=aP.t,q=r[6]*x+r[8]*z+t[2],kk=(live?window.__fk||FK:.72)*Math.max(vw,vh)*Math.max(W/vw,H/vh);c.push([(r[0]*x+r[2]*z+t[0])/q*kk/W+.5,(r[3]*x+r[5]*z+t[1])/q*kk/H+.5,x,z])}
  const o=[];for(let i=0;i<n;i++){const u=.14+.72*(n>1?i/(n-1):.5),V=v+(i%2)*.035;let b=null,bd=1e9;for(const p of c){let d=Math.hypot((p[0]-u)*.7,(p[1]-V)*1.6);for(const q of o)if(Math.hypot(q[0]-p[2],q[1]-p[3])<.075)d+=.6;if(d<bd){bd=d;b=p}}if(b)o.push([b[2],b[3]])}return o}
function startWave(){const w=WAVES[run.w];endWar();if(!run.keep)F.walls=[];run.keep=0;war=new War(F,inView,fx);fx.quiet=false;Object.assign(war,{skill:w.skill,nades:w.nades,push:w.push,gGap:w.gap||9});seenO.clear();
  for(const m of[occ,occ2,occ3])m.visible=true;if(gridM)gridM.visible=false;scanT=-1;spawnAt(.71,run.n).forEach(p=>war.add('b',...p));
  let O=spawnAt(.16,w.n);O.forEach((p,i)=>{const u=war.add('o',...p);u.role=i<(w.fl||0)?'flank':'line';u.think=R(1.6,.3);u.yaw=0});
  run.fr=3;run.sm=2;run.wl=3;mode='play';endT=0;show('hud');A.horn(true);tut=run.w==0&&!run.tut&&!learned()?1:0;tutT=0;war.freeze=tut>0;war.easy=tut>0;hud();if(!tut&&run.w)say(['','敵の増援','最後の敵。手榴弾に注意'][run.w],2,'b')}
$('bGo').onclick=()=>{A.audio();A.ui(1);if(!run)run={w:0,n:5,kill:0,lost:0,shots:0,spot:0,t:0};startWave()};
$('bTry').onclick=async()=>{A.audio();run=null;endWar();const b=$('bTry');b.disabled=true;try{await sample();scanT=0;A.scan();brief()}catch(e){console.warn(e);b.textContent='読み込めませんでした。もう一度'}b.disabled=false};
function hud(){if(!war)return;$('wv').textContent=`第${run.w+1}波`;$('nb').textContent='青 '+war.mates('b').length;$('no').textContent='橙 '+war.mates('o').length;$('nN').textContent=run.fr;$('nS').textContent=run.sm;$('nW').textContent=run.wl;$('bW').classList.toggle('on',arm=='wall');$('bW').classList.toggle('no',!run.wl);$('bN').classList.toggle('on',arm=='frag');$('bS').classList.toggle('on',arm=='smoke');$('bN').classList.toggle('no',!run.fr);$('bS').classList.toggle('no',!run.sm)}
$('bN').onclick=()=>{if(!run.fr)return;if(aim){aim=null;war.release()}arm=arm=='frag'?null:'frag';A.ui();hud()};$('bW').onclick=()=>{if(!run.wl)return;if(aim){aim=null;war.release()}arm=arm=='wall'?null:'wall';A.ui();hud()};$('bS').onclick=()=>{if(!run.sm)return;if(aim){aim=null;war.release()}arm=arm=='smoke'?null:'smoke';A.ui();hud()};
$('bSnd').onclick=()=>{snd=!snd;A.mute(!snd);$('snw').style.display=snd?'':'none'};$('bQuit').onclick=()=>home();$('bHelp').onclick=()=>{if(!run)return;learn(0);run.tut=0;run.w=0;run.n=5;startWave()};
async function home(){closeCam();removeEventListener('deviceorientation',onOri);endWar();trk=null;run=null;tip('');$('lost').hidden=true;mode='title';show('title');fx.quiet=true;await sample().catch(e=>console.warn(e));demo()}
function demo(){if(!F||live)return;endWar();run={w:0,n:5};war=new War(F,inView,fx);war.skill=.5;war.nades=3;war.push=1;fx.quiet=true;for(const m of[occ,occ2,occ3])m.visible=true;gridM.visible=false;spawnAt(.60,5).forEach(p=>war.add('b',...p));spawnAt(.16,6).forEach(p=>{const u=war.add('o',...p);u.think=R(2,.2)});run=null}
let res=null;const mkShare=sharer({path:'kijo',over:'end',title:'机上作戦',font:'KT,KB',col:'#ff6a24',pre:()=>live?'机ごと':'',bg:()=>{gl.render(sc,c3);draw();return cover([gl.domElement,ov],.3)},
 card:()=>({head:$('eT').textContent,sub:res[1],st:[['倒した敵',run0.kill+'人'],['失った味方',run0.lost+'人'],['自分の狙撃で',run0.spot+'人'],['作戦時間',(res[2]/60|0)+'分'+res[2]%60+'秒']]}),
 text:()=>`机上作戦\n${$('eT').textContent}（${res[1]}）\n倒した敵 ${run0.kill}人 / 失った味方 ${run0.lost}人 / ${(res[2]/60|0)}分${res[2]%60}秒`});let run0=null;
function finish(win){mode='end';tip('');arm=null;run.kill+=war.stat.kill;run.lost+=war.stat.lost;run.shots+=war.stat.shots;run.spot+=war.stat.spot;const al=war.mates('b').length;A.horn(win);const last=run.w==WAVES.length-1;show('end');$('shr').hidden=win&&!last;
  const st=(a)=>$('eS').innerHTML=a.map(([k,v])=>`<span>${k}</span><b>${v}</b>`).join('');
  if(win&&!last){$('eT').textContent=`第${run.w+1}波を撃退`;$('eP').textContent=live?'次は敵が増えます。いまのうちに、本物の机の物を並べ直して、陣地を作れます。':'次は敵が増えます。';st([['残った味方',al+'人'],['倒した敵',war.stat.kill+'人']]);run.w++;run.keep=1;run.n=Math.min(5,al+1);run.tut=1;$('bNext').textContent=live?'物を並べ直して、撮る':'次の波へ';$('bAlt').hidden=!live;$('bAlt').textContent='このままの机で次の波へ';$('bNext').onclick=()=>{A.ui(1);live?toAim('物を動かして、壁を作る'):startWave()};$('bAlt').onclick=()=>{A.ui(1);startWave()}}
  else{const m=Math.round(run.t),r=!win?['','あと一歩でした','机は敵の手に落ちました'][run.w==2?1:2]:run.lost==0?'全員無傷の名将':run.lost<=2?'机上の名将':run.lost<=5?'机を守り切りました':'辛勝です';$('eT').textContent=win?'机、防衛成功':'机、陥落';$('eP').textContent=r;st([['倒した敵',run.kill+'人'],['失った味方',run.lost+'人'],['自分の狙撃で倒した敵',run.spot+'人'],['作戦時間',(m/60|0)+'分'+m%60+'秒']]);$('bNext').textContent=win?'もう一度':'この波からやり直す';const wv=win?0:run.w,keep=run;$('bNext').onclick=()=>{A.ui(1);run={w:wv,n:5,kill:0,lost:0,shots:0,spot:0,t:0,tut:1};startWave()};$('bAlt').hidden=false;$('bAlt').textContent=live?'机を並べ直して、撮る':'最初の画面へ';res=[win,r,m];run0=run;mkShare();$('bAlt').onclick=()=>{A.ui(1);if(live){run={w:wv,n:5,kill:0,lost:0,shots:0,spot:0,t:0,tut:1};toAim('物を動かして、壁を作る')}else home()}}}
// ---- 指
const pt=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
const canSee=u=>{const c=camPos(pose);return hitRay(F,u.x,u.y+S*.6,u.z,c[0],c[1],c[2])>1};
const dest=(x,y)=>{const q=ground(x,y);if(!q)return null;const s=war.snap(q.x,q.z);if(s)return{...s,s};const n=war.near(q.x,q.z,.16);return n?{...n,s:null}:null};
// 指が触れた所から体（足元〜頭）までの距離。指先は見た目より少し下に当たるので、その分を上へ直す
const FY=7;
const dpx=(u,x,y)=>{const a=scr(u.x,u.y,u.z),b=scr(u.x,u.y+S*(u.post=='prone'?.3:u.post=='duck'?.6:.95),u.z);if(!a||!b)return 1e9;y-=FY;const X=b[0]-a[0],Y=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y||1)));return Math.hypot(a[0]+X*t-x,a[1]+Y*t-y)};
const near1=(team,x,y,r)=>{let b=null,bd=r;for(const u of war.mates(team)){let d=dpx(u,x,y);if(d>r)continue;if(team=='o')d+=!canSee(u)?22:war.sniper(u)?0:8;if(d<bd){bd=d;b=u}}return[b,bd]};
const REACHPX=88;let pid=null;
// 近いほうを選ぶ。どちらとも取れるときは敵を狙い始め、指がすぐ動いたら味方の移動に切り替える
function pickAt(x,y){const[b,db]=near1('b',x,y,REACHPX),[o,d]=near1('o',x,y,72);if(!b&&!o)return{};if(!o)return{b};if(!b)return{o};if(Math.abs(db-d)<20&&db<64)return{o,alt:b};return d<db?{o,alt:db<44?b:null}:{b}}
const grabU=(u,x,y)=>{sel=u;drag={u,x,y,x0:x,y0:y,m:false,d:null};A.ui()};
$('gl').addEventListener('pointerdown',e=>{if(mode!='play'||paused)return;e.preventDefault();const[x,y]=pt(e);A.audio();if(pid!==null&&(drag||nade||plan||aim&&!aim.stick))return;
  pid=e.pointerId;try{$('gl').setPointerCapture(pid)}catch(_){}
  if(arm=='wall'){const q=ground(x,y);if(q)plan={x,y,x0:x,y0:y,...wallAt(x,y,x,y)};return}
  if(arm){nade={x,y,p:blast(x,y)};return}
  {const q=broken().find(q=>q.s&&Math.hypot(q.s[0]-x,q.s[1]-y+FY)<27);if(q&&!(aim&&aim.stick)){pid=null;if(war.work(q.q))A.ui(1);else A.ui(2);return}}
  const p=pickAt(x,y);
  if(aim&&aim.stick){ // ポンと押して狙い中: 別の敵なら狙い直し、味方なら移動、それ以外はどこを押しても発射
    if(p.o&&p.o!==aim.o&&dpx(p.o,x,y)<34&&dpx(aim.o,x,y)>dpx(p.o,x,y)+12){startAim(p.o,x,y);return}
    if(p.b&&dpx(p.b,x,y)<24){war.release();aim=null;grabU(p.b,x,y);return}
    pid=null;shoot();return}
  if(p.o){startAim(p.o,x,y);aim.alt=p.alt||null;return}
  if(p.b)grabU(p.b,x,y);else pid=null});
$('gl').addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const[x,y]=pt(e);if(plan){Object.assign(plan,{x,y},wallAt(plan.x0,plan.y0,x,y));return}if(nade){nade={x,y,p:blast(x,y)};return}
  if(aim&&!aim.stick){const mv=Math.hypot(x-aim.x0,y-aim.y0);if(aim.alt&&aim.t<.4&&mv>13){const u=aim.alt,X=aim.x0,Y=aim.y0;war.release();aim=null;grabU(u,X,Y)}
    else{aim.x=x;aim.y=y;if(mv>12){const[o,d]=near1('o',x,y,REACHPX);if(o&&o!==aim.o&&d+8<dpx(aim.o,x,y)){startAim(o,x,y);aim.sw=1}}return}}
  if(!drag)return;drag.x=x;drag.y=y;if(Math.hypot(x-drag.x0,y-drag.y0)>12)drag.m=true;if(drag.m)drag.d=dest(x,y)});
// 土のう: 押した所から引いた線に積む。押すだけなら、敵のほうを向いた壁
function wallAt(x0,y0,x,y){const a=ground(x0,y0),e=ground(x,y);if(!a||!e)return{a:null};const l=Math.hypot(e.x-a.x,e.z-a.z);if(Math.hypot(x-x0,y-y0)<20||l<.03){const O=war.mates('o');let dx=0,dz=-1;if(O.length){dx=O.reduce((s,o)=>s+o.x,0)/O.length-a.x;dz=O.reduce((s,o)=>s+o.z,0)/O.length-a.z}const k=Math.hypot(dx,dz)||1,h=.085;return{a:{x:a.x+dz/k*h,z:a.z-dx/k*h},b:{x:a.x-dz/k*h,z:a.z+dx/k*h}}}const L=Math.max(.09,Math.min(.26,l));return{a:{x:a.x,z:a.z},b:{x:a.x+(e.x-a.x)/l*L,z:a.z+(e.z-a.z)/l*L}}}
const broken=()=>F.walls?F.walls.filter(q=>q.hp<76&&!war.worker(q)).map(q=>({q,s:scr(q.x,q.rows*.028+.045,q.z)})):[];
// 長押しで狙い、離して撃つ
function startAim(o,x,y){war.release();aim={o,x,y,x0:x,y0:y,k:0,full:0,t:0,sh:null,see:false};for(const b of war.mates('b'))b.focus=o;A.ui()}
function aimStep(dt){const a=aim,o=a.o;if(o.dead){war.release();aim=null;return}a.t+=dt;a.rt=(a.rt||0)-dt;if(a.rt<=0||!a.sh||a.sh.dead||a.sh.st!='hold'){a.rt=.3;const s=war.sniper(o,a.sh);if(s!==a.sh){war.release();a.sh=s}if(s)s.aim=o}
  const s=a.sh;a.see=!!s&&s.rdy&&war.vis(s.x,s.z,s.post,o)>0;
  if(a.see){const k=a.k;a.k=Math.min(1,a.k+dt/(o.st=='move'?1.0:.72));if(a.k>=1){if(k<1)A.lock();a.full+=dt}}else{a.k=Math.max(0,a.k-dt*(s?.5:2));a.full=0}}
function shoot(){const a=aim;aim=null;if(!a)return;if(a.sh&&a.see&&a.t>.12){const p=a.k>=1&&a.full<.45,h=war.snipe(a.sh,a.o,a.k,p);if(h)hitm={o:a.o,t:0,p};if(tut==2&&h)next(3)}else A.ui(2);war.release()}
let hitm=null;
const blast=(x,y)=>{const q=ground(x,y);if(!q)return null;let c={x:q.x,z:q.z};if(arm=='frag'){const o=war.mates('o').filter(o=>Math.hypot(o.x-c.x,o.z-c.z)<.13);if(o.length){c={x:0,z:0};for(const u of o){c.x+=u.x/o.length;c.z+=u.z/o.length}}}c=war.near(c.x,c.z,.2)||c;const b=thrower(c);if(b){const d=Math.hypot(c.x-b.x,c.z-b.z);if(d>REACH)c={x:b.x+(c.x-b.x)/d*REACH,z:b.z+(c.z-b.z)/d*REACH}}return c};
const upE=e=>{if(e&&e.pointerId!==pid)return;pid=null;if(plan){const p=plan;plan=null;if(p.a&&war.build(p.a,p.b)){run.wl--;arm=null;A.ui(1);hud()}else A.ui(2);return}if(nade){const p=nade.p;nade=null;if(p)throwAt(p);return}if(aim){if(aim.stick)return;if(aim.t<.24&&!aim.sw){aim.stick=1;return}shoot();return}if(!drag)return;const d=drag;drag=null;if(!d.m||d.u.dead||mode!='play')return;if(d.d&&war.move(d.u,d.d.x,d.d.z,d.d.s)){A.ui(1);if(tut==1)tutG=d.u}else A.ui(2)};
$('gl').addEventListener('pointerup',upE);$('gl').addEventListener('pointercancel',e=>{if(e.pointerId!==pid)return;pid=null;drag=null;nade=null;plan=null;if(aim){aim=null;war&&war.release()}});$('gl').addEventListener('contextmenu',e=>e.preventDefault());
let fl=null,tutG=null;
const REACH=1.15;
function thrower(q){let b=null,bd=1e9;for(const u of war.mates('b')){if(u.st=='throw')continue;const d=Math.hypot(u.x-q.x,u.z-q.z)+(u.st=='move'?.3:0)-(u===sel?.2:0);if(d<bd){bd=d;b=u}}return b}
function throwAt(p){const b=thrower(p);if(!b)return;war.toss(b,p.x,p.z,arm);arm=='frag'?run.fr--:run.sm--;arm=null;hud()}
// ---- 練習は最初の1回だけ：引っぱって隠れる → 長押しで狙って撃つ
function next(k){tut=k;tutT=0;if(k==3){run.tut=1;learn(1);tip('');war.freeze=false;war.mates('o').forEach((o,i)=>o.think=2+i*.7);setTimeout(()=>{if(war)war.easy=false},2000);tut=0;hud()}}
function tutor(dt){tutT+=dt;if(tut==1){tip('青い兵士を、物の陰へ引っぱる');if(tutG&&tutG.st=='hold')next(2)}else if(tut==2)tip(aim?(aim.k>=1?(aim.stick?'もう一度押す！':'離す！'):'輪が閉じるまで待つ'):'敵を押して狙う')}
// ---- 毎フレーム
const nearObs=u=>{let b=null,bd=.16;for(const s of war.spots){const d=Math.hypot(s.x-u.x,s.z-u.z);if(d<bd){bd=d;b=s}}return b&&F.obs.find(o=>o.id==b.o)};
const rel=(u,o)=>{const c=camPos(pose),dx=o.x-c[0],dz=o.z-c[2],l=Math.hypot(dx,dz),a=((u.x-o.x)*dx+(u.z-o.z)*dz)/l,b=(-(u.x-o.x)*dz+(u.z-o.z)*dx)/l;return Math.abs(a)>Math.abs(b)?(a>0?'裏':'手前'):b>0?'右':'左'};
function report(dt){radT-=dt;if(radT>0||tut||!live)return;const h={};for(const u of war.mates('o'))if(!canSee(u)&&u.st=='hold'){const o=nearObs(u);if(o)h[o.id]=(h[o.id]||0)+1}const k=Object.keys(h).sort((a,b)=>h[b]-h[a])[0];if(k&&!seenO.has(k+h[k])){seenO.add(k+h[k]);radT=6;const o=F.obs.find(o=>o.id==k);say(`${KIND(o)}の裏に${h[k]}人`,2,'b')}}
let sm=null;
function track(){if(!grab())return;if(!trk)return;sx.drawImage(cv,0,0,gw,gh);toGray(sx.getImageData(0,0,gw,gh).data,gw*gh,gray);const ok=trk.step(gray);
  if(ok){const p=trk.pose;if(sm){const d=Math.hypot(p.t[0]-sm.t[0],p.t[1]-sm.t[1],p.t[2]-sm.t[2])+p.R.reduce((a,v,i)=>a+Math.abs(v-sm.R[i]),0)*.3,k=Math.min(1,.35+d*90);sm={R:sm.R.map((v,i)=>v+(p.R[i]-v)*k),t:sm.t.map((v,i)=>v+(p.t[i]-v)*k)}}else sm={R:p.R.slice(),t:p.t.slice()};setPose(sm)}
  const lost=!trk.ok;if(!ok&&trk.lost>4)sm=null;if($('lost').hidden==lost)$('lost').hidden=!lost;paused=lost}
export function frame(dt){now+=dt;if(live)track();if(mode=='aim'&&(now*4|0)!=((now-dt)*4|0))aimUI();
  if(gridM&&scanT>=0&&(mode=='brief'||mode=='scan')){scanT+=dt;gridM.visible=true;gridM.material.uniforms.s.value=.1+scanT*1.5;gridM.material.uniforms.a.value=1}
  slow+=((drag&&drag.m||arm?.28:aim&&aim.see?.5:1)-slow)*Math.min(1,dt*10);const sd=paused?0:dt*slow;
  if(war&&(mode=='play'||mode=='title'||mode=='end')){war.step(sd);if(mode=='play'){run.t+=dt;if(!paused){report(dt);if(aim)aimStep(dt)}if(tut)tutor(dt);if((now*5|0)!=((now-dt)*5|0))hud();const b=war.mates('b').length,o=war.mates('o').length;if(!b||!o){endT+=dt;if(endT>2.1)finish(!!b)}}
    if(mode=='title'){for(const u of war.mates('b')){u.think-=sd;if(u.st=='hold'&&u.think<0){u.think=R(9,4);const s=war.pickSpot(u,war.mates('o').length?war.mates('o'):[u],0);if(s)war.move(u,s.x,s.z,s)}}if(!war.mates('b').length||!war.mates('o').length){endT+=dt;if(endT>3){endT=0;demo()}}}
    fx.update(sd,war)}
  const k=fx.shake;if(k>0&&(mode=='play'||mode=='end')){stage.style.setProperty('--s',0);$('gl').style.transform=`translate(${R(5,-5)*k}px,${R(5,-5)*k}px) scale(1.03)`}else if($('gl').style.transform)$('gl').style.transform='';
  bgM.uniforms.d.value=mode=='title'?.12:0;if(bgM.uniforms.t.value){if(!window.__norender)gl.render(sc,c3);draw()}}
const shield=(x,y,r,a=1,fill='rgba(56,182,255,.9)')=>{g.save();g.globalAlpha*=a;g.translate(x,y);g.scale(r,r);g.beginPath();g.moveTo(0,-1);g.quadraticCurveTo(.5,-.75,.85,-.7);g.quadraticCurveTo(.9,.5,0,1.1);g.quadraticCurveTo(-.9,.5,-.85,-.7);g.quadraticCurveTo(-.5,-.75,0,-1);g.fillStyle=fill;g.fill();g.lineWidth=.16;g.strokeStyle='#fff';g.stroke();g.restore()};
const ringW=(x,y,z,r,c,w,a=1)=>{g.beginPath();let n=0;for(let i=0;i<=24;i++){const q=i/24*6.283,p=scr(x+Math.cos(q)*r,y,z+Math.sin(q)*r);if(!p)return;n++?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.stroke();g.globalAlpha=1};
// 狙いの拡大鏡。指で隠れないよう、指の横か上に出す
function scope(){const a=aim,o=a.o,p=scr(o.x,o.y+S*.5,o.z);if(!p)return;const R0=66,Z=Math.max(2,Math.min(4,R0*.95/(f*S/p[2]))),top=54;if(!a.lens||a.lo!==o){ // 敵と指に重ならない所を選んで、狙っている間は動かさない
    const E=war.mates('o').map(u=>scr(u.x,u.y+S*.5,u.z)).filter(Boolean);let bc=1e9;for(const X of[R0+8,W*.33,W/2,W*.67,W-R0-8])for(const Y of[top+R0+30,H*.36,H*.46,H*.56]){let c=Math.hypot(X-p[0],Y-p[1])*.006;for(const q of E)if(Math.hypot(q[0]-X,q[1]-Y)<R0+20)c+=2;if(Math.hypot(a.x-X,a.y-Y)<R0+42)c+=5;if(c<bc){bc=c;a.lens=[X,Y]}}a.lo=o}
  const[x,y]=a.lens;
  if(a.sh){const s=scr(a.sh.x,a.sh.y+S*.7,a.sh.z);ringW(a.sh.x,a.sh.y+.003,a.sh.z,.052,'#fff',3);if(s){g.strokeStyle=a.see?'rgba(255,255,255,.85)':'rgba(255,255,255,.35)';g.lineWidth=2;g.setLineDash([4,6]);g.beginPath();g.moveTo(s[0],s[1]);g.lineTo(p[0],p[1]);g.stroke();g.setLineDash([])}}
  const c=$('gl'),q=c.width/W,r=R0/Z;g.save();g.beginPath();g.arc(x,y,R0,0,7);g.fillStyle='#0c1013';g.fill();g.clip();g.imageSmoothingQuality='high';g.drawImage(c,(p[0]-r)*q,(p[1]-r)*q,2*r*q,2*r*q,x-R0,y-R0,R0*2,R0*2);if(!a.see){g.fillStyle='rgba(8,11,13,.45)';g.fillRect(x-R0,y-R0,R0*2,R0*2)}g.restore();
  const full=a.k>=1,hot=full&&a.full<.45,rr=R0*(1-a.k*.66);g.lineWidth=4;g.strokeStyle='#f3efe6';g.beginPath();g.arc(x,y,R0,0,7);g.stroke();g.strokeStyle=hot?'#ff5a1c':full?'#ffd060':'#fff';g.lineWidth=hot?6:3;if(a.see){g.beginPath();g.arc(x,y,rr,0,7);g.stroke();g.fillStyle=g.strokeStyle;g.beginPath();g.arc(x,y,3,0,7);g.fill()}
  else{const t=a.sh?'隠れている':'味方から見えない';g.font='700 13px KB,sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(t,x,y+5)}}
function draw(){g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(!pose)return;
  if((mode=='brief')&&F){g.textAlign='center';for(const o of F.obs){const a=Math.max(0,Math.min(1,(scanT*1.5+o.z-.1)*4));if(!a)continue;const p=scr(o.x,o.h+.015,o.z);if(!p)continue;const s=KIND(o);p[0]=Math.max(38,Math.min(W-38,p[0]));p[1]=Math.max(64,p[1]);g.globalAlpha=a;g.font='400 19px KT,KB,sans-serif';const w=g.measureText(s).width+20,y=p[1]-16-(1-a)*20;g.fillStyle='rgba(8,11,13,.82)';g.fillRect(p[0]-w/2,y-24,w,30);g.fillStyle='#ff8a4a';g.fillRect(p[0]-w/2,y+6,w,2);g.fillRect(p[0]-.75,y+8,1.500,p[1]-y-6);g.fillStyle='#f3efe6';g.fillText(s,p[0],y-2);g.globalAlpha=1}}
  if(!war||mode!='play')return;const B=war.mates('b'),O=war.mates('o');
  for(const u of B){const p=scr(u.x,u.y+S*(u.post=='duck'?.78:u.post=='prone'?.5:1.1),u.z);if(!p)continue;for(let i=0;i<3;i++){g.fillStyle=i<u.hp?(u.hp==1?'#ff5a3a':'#6fd0ff'):'rgba(0,0,0,.5)';g.fillRect(p[0]-13+i*9,p[1]-9,7.500,4)}if(!canSee(u)){const q=scr(u.x,u.y+S*.5,u.z),r=7;g.fillStyle='rgba(56,182,255,.9)';g.beginPath();g.moveTo(q[0],q[1]+r);g.lineTo(q[0]-r,q[1]-r*.6);g.lineTo(q[0]+r,q[1]-r*.6);g.fill();g.strokeStyle='#fff';g.lineWidth=1.500;g.stroke()}if(u===sel)ringW(u.x,u.y+.003,u.z,.052,'#fff',2.500,.95);if(u.path&&u.st=='move'){const e=u.path[u.path.length-1];ringW(e.x,.003,e.z,.026,'#6fd0ff',2,.8)}}
  if(tut==1&&!drag&&B.length){const u=B[(B.length/2)|0],a=scr(u.x,S*.4,u.z);let s=null,sd=1e9;for(const q of war.spots){if(q.nz<0&&q.h>.06)continue;const d=Math.abs(Math.hypot(q.x-u.x,q.z-u.z)-.22);const p=scr(q.x,0,q.z);if(p&&p[0]>40&&p[0]<W-40&&q.z<u.z-.06&&d<sd&&q.nz>.3){sd=d;s=q}}if(a&&s){const b=scr(s.x,0,s.z),t=(tutT%2.2)/2.2,k=Math.min(1,Math.max(0,(t-.15)/.6)),e=k*k*(3-2*k),x=a[0]+(b[0]-a[0])*e,y=a[1]+(b[1]-a[1])*e;g.setLineDash([7,7]);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();g.setLineDash([]);shield(b[0],b[1]-20,13);g.globalAlpha=t>.9?(1-t)*10:1;g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(x,y,26,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,13,0,7);g.fill();g.globalAlpha=1}}
  if(!drag&&!aim&&!nade&&!arm){for(const u of B)if(u!==sel)ringW(u.x,u.y+.003,u.z,.044,'#4fc0ff',2,.6);for(const o of O)if(canSee(o))ringW(o.x,o.y+.003,o.z,.044,'#ff7a3a',2,.6)}
  if(aim&&!aim.o.dead)ringW(aim.o.x,aim.o.y+.003,aim.o.z,.056,'#ff5a1c',4,1);
  if(tut==2&&!aim){const o=O.filter(o=>canSee(o)).sort((a,b)=>dpx(a,W/2,H/3)-dpx(b,W/2,H/3))[0],p=o&&scr(o.x,o.y+S*.5,o.z);if(p){const t=(tutT%1.6)/1.6;g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(p[0],p[1],20+(1-t)*26,0,7);g.stroke()}}
  if(F.walls)for(const{q,s}of broken())if(s&&!plan&&!arm&&!aim&&!drag){const[x,y]=s;g.fillStyle='rgba(8,11,13,.82)';g.beginPath();g.arc(x,y,15,0,7);g.fill();g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.3)';g.beginPath();g.arc(x,y,15,0,7);g.stroke();g.strokeStyle=q.hp<40?'#ff5a1c':'#ffd060';g.beginPath();g.arc(x,y,15,-1.571,-1.571+6.283*q.hp/100);g.stroke();g.save();g.translate(x,y);g.rotate(.785);g.fillStyle='#fff';g.fillRect(-2,-3,4,11);g.fillRect(-6,-8,12,6);g.restore()}
  if(plan&&plan.a){const{a,b}=plan,c=war.line(a,b),ok=c.filter(k=>war.play[k]&&F.H0[k]<.046&&!F.walls.some(q=>q.cells.includes(k))).length>=c.length*.85,col=ok?'#ffd9a0':'#ff4a1c',h=.085,P=[[a.x,0,a.z],[b.x,0,b.z],[b.x,h,b.z],[a.x,h,a.z]].map(q=>scr(...q));if(P.every(Boolean)){g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.globalAlpha=.38;g.fillStyle=col;g.fill();g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=3;g.stroke()}}
  if(aim)scope();
  if(hitm){hitm.t+=.016;const p=scr(hitm.o.x,hitm.o.y+S*.5,hitm.o.z),k=hitm.t/.4;if(k>=1||!p)hitm=null;else{g.strokeStyle=hitm.p?'#ff6a24':'#fff';g.lineWidth=hitm.p?4:3;g.globalAlpha=1-k;const a=8+k*10,b=a+(hitm.p?13:9);g.beginPath();for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){g.moveTo(p[0]+i*a,p[1]+j*a);g.lineTo(p[0]+i*b,p[1]+j*b)}g.stroke();g.globalAlpha=1}}
  if(nade&&nade.p){const q=nade.p,fr=arm=='frag',b=thrower(q);if(b){const a=scr(b.x,S,b.z);g.strokeStyle='#fff';g.lineWidth=3;g.setLineDash([8,6]);g.beginPath();g.moveTo(a[0],a[1]);for(let i=1;i<=14;i++){const k=i/14,p=scr(b.x+(q.x-b.x)*k,S*(1-k)+4*k*(1-k)*.3,b.z+(q.z-b.z)*k);if(p)g.lineTo(p[0],p[1])}g.stroke();g.setLineDash([])}ringW(q.x,.004,q.z,fr?.16:.17,fr?'#ffb02e':'#e8eef0',4);if(fr)for(const o of O)if(Math.hypot(o.x-q.x,o.z-q.z)<.16)ringW(o.x,.004,o.z,.05,'#ff4a1c',4)}
  else if(arm&&arm!='wall')for(const u of O){if(B.some(b=>Math.hypot(b.x-u.x,b.z-u.z)<REACH)&&canSee(u))ringW(u.x,.004,u.z,.07,arm=='frag'?'#ffd060':'#e8eef0',2.5,.55+.4*Math.sin(now*8))}
  if(drag&&drag.m&&!drag.u.dead){const u=drag.u;for(const s of war.spots){const p=scr(s.x,.01,s.z);if(!p||p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;const n=O.length?O.filter(e=>war.shield(s.x,s.z,e)).length/O.length:0;const d=Math.hypot(p[0]-drag.x,p[1]-drag.y);if(d>190)continue;const a=(1-d/190);g.globalAlpha=.35+a*.65;g.fillStyle=n>.66?'#38b6ff':n>.3?'#d8e6ee':'#ff8a5a';g.beginPath();g.arc(p[0],p[1],2.500+a*3.500,0,7);g.fill();g.globalAlpha=1}
    if(drag.d){const d=drag.d,p=scr(d.x,.004,d.z),a=scr(u.x,.01,u.z);let bl=0;for(const e of O){const q=scr(e.x,e.y+S*.5,e.z);if(!q)continue;const c=war.shield(d.x,d.z,e);if(c)bl++;g.strokeStyle=c?'rgba(230,240,245,.30)':'rgba(255,70,30,.95)';g.lineWidth=c?1.500:2.500;g.setLineDash(c?[3,6]:[]);g.beginPath();g.moveTo(q[0],q[1]);g.lineTo(p[0],p[1]);g.stroke();g.setLineDash([])}
      const P=war.path(u,d);if(P){g.strokeStyle='#fff';g.lineWidth=4;g.lineJoin='round';g.setLineDash([10,7]);g.beginPath();g.moveTo(a[0],a[1]);for(const q of P){const s=scr(q.x,.004,q.z);if(s)g.lineTo(s[0],s[1])}g.stroke();g.setLineDash([])}ringW(d.x,.004,d.z,.042,'#fff',3);if(d.s)shield(p[0],p[1]-60,23,1,bl/Math.max(1,O.length)>.66?'#1b9cf0':bl?'#7d8b92':'#e0491c');
      if(d.s&&O.length){g.font='400 13px KT,KB,sans-serif';g.textAlign='center';g.fillStyle='#fff';g.fillText(bl+'/'+O.length,p[0],p[1]-54)}}}
  if(DBG&&trk){g.fillStyle='#0f0';g.font='12px monospace';g.textAlign='left';g.fillText(`inl ${trk.inl}/${trk.vis} err ${(trk.err||0).toFixed(2)} kf ${trk.kfs.length} pts ${trk.pts.length} ${gw}x${gh} up ${up&&up.map(v=>v.toFixed(2))} fps ${fps|0}`,8,H-110);for(const p of trk.pts){const q=scr(...p.X);if(q)g.fillRect(q[0]-1,q[1]-1,3,3)}}}
let fps=0,pv=0,man=false;const loop=t=>{const d=Math.min(.05,(t-pv)/1000||0);pv=t;fps+=(1/Math.max(d,.001)-fps)*.05;if(!man)try{frame(d)}catch(e){console.error(e)}requestAnimationFrame(loop)};
window.__k={get s(){return{mode,war,trk,F,pose,run,tut,sel,arm,aim,nade,fx,up,mu:man,sm}},frame,scr,setUp:u=>{up=u;upN=99},manual:v=>man=v,ground,startWave,finish:v=>finish(v),KIND,canSee,pickAt,setRun:r=>run=r};
size();show('title');Promise.all([loadSoldier(base),sample()]).then(()=>{if(mode=='title')demo();requestAnimationFrame(loop);document.body.dataset.ready=1}).catch(e=>{console.error(e);document.querySelector('.note').textContent='読み込めませんでした。通信を確認して、開き直してください。'});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&live&&cam.srcObject)cam.play().catch(()=>{})});
