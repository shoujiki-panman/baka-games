import './inapp.js';
import {sharer,shot} from './share.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {at,mk,lie,inT,yaw,pitch,ground,END,LAST,LOOP,TUN,WY,RR} from './somen-course.js';
import {build,U,DAY,NOISE,lacquer,ice,water} from './somen-world.js';
const $=i=>document.getElementById(i),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k,ss=(a,b,t)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,lite=matchMedia('(pointer:coarse)').matches;
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NoToneMapping;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.1,700),W=build(R,scene,lite);

/* ---------- picture: bloom, speed blur, filmic grade ---------- */
const comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:lite?2:4}));comp.addPass(new RenderPass(scene,cam));
const bloom=new UnrealBloomPass(new T.Vector2(4,4),.42,.55,1.05);comp.addPass(bloom);
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},sp:{value:0},ex:{value:1},fl:{value:0},fc:{value:new T.Color('#fff')},t:{value:0},asp:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float sp,ex,fl,t,asp;uniform vec3 fc;
 vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 c=u-vec2(.5,.52);float d=length(c*vec2(min(asp,1.)*1.0+.2,1.));float b=sp*smoothstep(.16,.75,d);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);
 vec3 s=vec3(0.);for(int i=0;i<7;i++){float k=1.-b*.16*(float(i)+j)/7.;s+=texture2D(tDiffuse,vec2(.5,.52)+c*k).rgb;}s/=7.;
 float ca=.0016+.004*b;s.r=mix(s.r,texture2D(tDiffuse,vec2(.5,.52)+c*(1.+ca*2.)).r,.6);s.b=mix(s.b,texture2D(tDiffuse,vec2(.5,.52)+c*(1.-ca*2.)).b,.6);
 s*=ex*(1.-.42*smoothstep(.3,.95,d));s=aces(s);float l=dot(s,vec3(.3,.6,.1));s=mix(vec3(l),s,1.18);s=mix(s,s*s*(3.-2.*s),.35);s=pow(s,vec3(1./2.2));s+=(j-.5)*.018;s=mix(s,fc,fl);gl_FragColor=vec4(s,1.);}`});comp.addPass(fin);
let Wd=1,Ht=1,dpr=Math.min(devicePixelRatio||1,lite?1.5:1.75);
const size=()=>{Wd=innerWidth;Ht=innerHeight;R.setPixelRatio(dpr);R.setSize(Wd,Ht,false);comp.setPixelRatio(dpr);comp.setSize(Wd,Ht);bloom.setSize(Wd*dpr*.5,Ht*dpr*.5);cam.aspect=Wd/Ht;fin.uniforms.asp.value=cam.aspect};addEventListener('resize',size);

/* ---------- the noodles: one mesh, bent on the GPU along 40 guide points ---------- */
const NP=40,SEG=74,SIDE=5,MAXS=46;
const noodleGeo=(()=>{const a=[],b=[],ix=[];let n=0;const h=i=>{const x=Math.sin(i*127.1)*43758.5;return x-Math.floor(x)};for(let k=0;k<MAXS;k++){const r=Math.sqrt((k%23+.5)/23)*(.8+.3*h(k)),an=k*2.4;for(let i=0;i<=SEG;i++)for(let j=0;j<SIDE;j++){a.push(i/SEG,j/SIDE*6.2832,r);b.push(an,h(k+3),k)}for(let i=0;i<SEG;i++)for(let j=0;j<SIDE;j++){const p=n+i*SIDE+j,q=n+i*SIDE+(j+1)%SIDE;ix.push(p,p+SIDE,q,p+SIDE,q+SIDE,q)}n+=(SEG+1)*SIDE}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('aS',new T.Float32BufferAttribute(b,3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(a.length),3));g.setIndex(ix);return g})();
const NV=`attribute vec3 aS;uniform vec3 uC[${NP}],uN[${NP}];uniform float uT,uL,uFat,uTint;varying vec3 vCol;
 void path(float t,out vec3 p,out vec3 n){float f=clamp(t,0.,.9999)*float(${NP-1});int i=int(f);float k=f-float(i);vec3 a=uC[max(i-1,0)],b=uC[i],c=uC[i+1],d=uC[min(i+2,${NP-1})];p=.5*(2.*b+(c-a)*k+(2.*a-5.*b+4.*c-d)*k*k+(3.*b-a-3.*c+d)*k*k*k);n=mix(uN[i],uN[i+1],k);}
 vec3 strand(float t,out vec3 U,out vec3 B){vec3 c,n,c2,n2;path(t,c,n);path(t+.012,c2,n2);vec3 F=normalize(c2-c+vec3(1e-5));B=normalize(cross(F,n));U=cross(B,F);
  float l=t*uL;float an=aS.x+l*(.32+.25*aS.y)+sin(l*.8+aS.y*20.)*.7;float sp=position.z*uFat*(.55+.45*smoothstep(0.,1.6,l))*(1.+t*.5);
  float w=sin(l*1.5+aS.y*40.-uT*9.)*.05*smoothstep(0.,3.,l);
  return c+B*(cos(an)*sp*1.25+w)+U*(max(sin(an)*sp*.62,-.06)+w*.35);}
 void noodle(out vec3 P,out vec3 N){float t=position.x*(.80+.2*aS.y)+aS.y*.018;vec3 U,B,U2,B2;vec3 a=strand(t,U,B),b=strand(t+.01,U2,B2);vec3 F=normalize(b-a+vec3(1e-5));vec3 X=normalize(cross(F,U)),Y=cross(X,F);N=X*cos(position.y)+Y*sin(position.y);
  float r=.031*(1.-.6*smoothstep(.94,1.,position.x)-.6*smoothstep(.02,0.,position.x));P=a+N*r;
  float k=aS.z;vCol=mod(k,9.)==4.&&uTint>k?vec3(.98,.36,.42):mod(k,9.)==7.&&uTint>k?vec3(.45,.80,.36):vec3(1.,.955,.86);}`;
function makeNoodle(){const u={uC:{value:Array.from({length:NP},()=>V())},uN:{value:Array.from({length:NP},()=>V(0,1,0))},uL:{value:6},uFat:{value:.2},uTint:{value:99},uT:U.uT};
 const hook=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+NV).replace('#include <beginnormal_vertex>','vec3 nP,objectNormal;noodle(nP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=nP;')};
 const m=new T.MeshPhysicalMaterial({color:'#fff',roughness:.3,clearcoat:.8,clearcoatRoughness:.15,envMapIntensity:.8});m.onBeforeCompile=s=>{hook(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCol;').replace('#include <color_fragment>','diffuseColor.rgb*=vCol;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vCol*vec3(.16,.14,.10);')};
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});d.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+NV).replace('#include <begin_vertex>','vec3 nP,nN;noodle(nP,nN);vec3 transformed=nP;')};
 const M=new T.Mesh(noodleGeo.clone(),m);M.customDepthMaterial=d;M.castShadow=true;M.receiveShadow=true;M.frustumCulled=false;M.u=u;M.strands=n=>M.geometry.setDrawRange(0,Math.round(n)*SEG*SIDE*6);scene.add(M);return M}
const me=makeNoodle(),lost=[makeNoodle(),makeNoodle()];lost.forEach(l=>{l.visible=false;l.life=9});

/* ---------- drops of water ---------- */
const DN=lite?700:1100,dp=new Float32Array(DN*3),dl=new Float32Array(DN),dv=new Float32Array(DN*3),ds=new Float32Array(DN);let di=0;
const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));dg.setAttribute('l',new T.BufferAttribute(dl,1));dg.setAttribute('z',new T.BufferAttribute(ds,1));
const drops=new T.Points(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{px:{value:1},c:{value:new T.Color('#fff')}},vertexShader:'attribute float l,z;uniform float px;varying float a;void main(){a=clamp(l*3.,0.,1.);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=l>0.?clamp(z*px/-m.z,1.,60.):0.;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;uniform vec3 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5)discard;float r=smoothstep(.5,.36,d);float s=smoothstep(.16,.0,length(p+vec2(.13,.15)));gl_FragColor=vec4(c*(.45+.55*smoothstep(.1,.5,d))+s*1.6,a*r*(.35+.5*smoothstep(.2,.48,d)+s));}'}));drops.frustumCulled=false;drops.renderOrder=5;scene.add(drops);
const drop=(p,v,l,z)=>{const i=di++%DN;dp[i*3]=p.x;dp[i*3+1]=p.y;dp[i*3+2]=p.z;dv[i*3]=v.x;dv[i*3+1]=v.y;dv[i*3+2]=v.z;dl[i]=l;ds[i]=z};
const rv=k=>V((Math.random()-.5)*k,(Math.random()-.5)*k,(Math.random()-.5)*k);
const splash=(p,u,f,n,k)=>{for(let i=0;i<n;i++){const v=rv(k*1.1).addScaledVector(u,k*(.35+Math.random()*.9)).addScaledVector(f,k*.35);drop(p.clone().add(rv(.3)),v,.5+Math.random()*.6,.05+Math.random()*.16)}};

/* ---------- chopsticks, ice, bamboo gates, stray noodles ---------- */
const stickGeo=(()=>{const g=new T.CylinderGeometry(.27,.085,24,18,24);g.translate(0,12,0);return g})();
const stickMat=lacquer('#b01217');{stickMat.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>','#include <begin_vertex>\noP=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 oP;').replace('#include <color_fragment>','{float y=oP.y;vec3 c=diffuseColor.rgb;c=mix(vec3(.02,.012,.012),c,smoothstep(3.2,3.25,y));c=mix(c,vec3(.95,.62,.18),step(3.25,y)*step(y,3.5)+step(3.75,y)*step(y,3.85));c*=y<2.2?.75+.25*step(.5,fract(y*3.)):1.;diffuseColor.rgb=c;}')}}
const ringGeo=new T.RingGeometry(.30,.40,40),ringMat=new T.MeshBasicMaterial({color:'#ff2a1a',transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,fog:false});
const chops=Array.from({length:6},()=>{const g=new T.Group(),p=[0,1].map(()=>{const o=new T.Mesh(stickGeo,stickMat);o.castShadow=true;g.add(o);return o});const ring=new T.Mesh(ringGeo,ringMat.clone());ring.renderOrder=6;scene.add(g,ring);g.visible=ring.visible=false;return{g,p,ring,on:false}});
const iceGeo=new RoundedBoxGeometry(1.02,1.5,1.0,5,.16),iceMat=ice();
const gateGeo=(()=>{const s=new T.Shape();const y=-.02;s.moveTo(-1,y);s.lineTo(1,y);s.absarc(0,0,1,0,-Math.PI,true);const g=new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false,curveSegments:20});g.translate(0,0,-.08);return g})();
const gateMat=new T.MeshStandardMaterial({color:'#d6c67a',roughness:.45}),ropeMat=lacquer('#d8201c'),wispMats=['#fff3dc','#ff6a78','#7fce5c'].map(c=>new T.MeshPhysicalMaterial({color:c,roughness:.3,clearcoat:.8,emissive:c,emissiveIntensity:.38}));
const wispGeo=(()=>{const L=[];for(let k=0;k<3;k++){const c=new T.CatmullRomCurve3(Array.from({length:6},(_,i)=>V(Math.sin(i*1.7+k*2)*.11+(k-1)*.07,.02*Math.sin(i*2+k),(i-2.5)*.2)));L.push(new T.TubeGeometry(c,26,.032,6))}const g=new T.BufferGeometry(),p=[],n=[],ix=[];let o=0;for(const t of L){p.push(...t.attributes.position.array);n.push(...t.attributes.normal.array);ix.push(...Array.from(t.index.array,i=>i+o));o+=t.attributes.position.count}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g})();
let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
let evs=[];const objs=new T.Group();scene.add(objs);
{const f=mk(),o={};const put=(e,m,x,y)=>{at(e.s,f);m.quaternion.copy(f.q);m.position.copy(f.p).addScaledVector(f.r,x).addScaledVector(f.u,y);m.visible=false;objs.add(m);e.m=m;evs.push(e)};
 const wisps=(s,n,a,b)=>{for(let i=0;i<n;i++){const k=i/(n-1||1),ph=lerp(a,b,k);lie(ph,.02,o);const e={k:'w',s:s+i*3.4,a:ph,c:rnd()<.72?0:rnd()<.5?1:2};put(e,new T.Mesh(wispGeo,wispMats[e.c]),o.x,o.y)}};
 let s=62,n=0;while(s<END-34){const lvl=s/END,quiet=inT(s)||(s>LOOP[0]-14&&s<LOOP[1]+8);
  if(quiet){wisps(s,5,-.7*Math.sin(s),.7*Math.sin(s));s+=24;continue}
  const r=n<1?0:n<2?.3:n<3?.72:rnd();n++;
  if(r<.24){const a=(rnd()-.5)*1.7;wisps(s,6,a,-a*.8);s+=20}
  else if(r<.62){evs.push({k:'c',s,aim:null,late:r>.5});if(lvl>.35&&rnd()<.5)evs.push({k:'c',s:s+15,aim:null,late:false});wisps(s+6,3,(rnd()-.5)*1.4,(rnd()-.5)*1.4);s+=lvl>.35?17:4}
  else if(r<.82){const g=new T.Group();const d=new T.Mesh(gateGeo,gateMat);d.castShadow=d.receiveShadow=true;g.add(d);const b=new T.Mesh(new T.CylinderGeometry(.075,.075,2.5,14),ropeMat);b.rotation.z=Math.PI/2;b.castShadow=true;g.add(b);put({k:'g',s},g,0,0);wisps(s+3,3,0,0)}
  else{const sdn=rnd()<.5?-1:1;const m=new T.Mesh(iceGeo,iceMat);m.castShadow=true;m.renderOrder=2;put({k:'i',s,a:sdn*.62,sd:sdn},m,sdn*.47,.12);if(lvl>.45&&rnd()<.6){const m2=new T.Mesh(iceGeo,iceMat);m2.castShadow=true;m2.renderOrder=2;put({k:'i',s:s+14,a:-sdn*.62,sd:-sdn},m2,-sdn*.47,.12);s+=12}wisps(s+2,3,-sdn*.6,-sdn*.6)}
  s+=lerp(30,25,lvl)+rnd()*7}
 evs.sort((a,b)=>a.s-b.s)}

/* ---------- sound: everything synthesised ---------- */
let A,mas,rush,rushG,cic,beatAt=0,beat=0;const buf={};
function audio(){try{A??=new(window.AudioContext||window.webkitAudioContext)();A.resume();if(mas)return;mas=A.createDynamicsCompressor();const mg=A.createGain();mg.gain.value=.8;mas.connect(mg).connect(A.destination);
 const n=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;buf.n=n;const loop=(f,q,g,ty)=>{const s=A.createBufferSource();s.buffer=n;s.loop=true;const b=A.createBiquadFilter();b.type=ty;b.frequency.value=f;b.Q.value=q;const a=A.createGain();a.gain.value=g;s.connect(b).connect(a).connect(mas);s.start();return[b,a]};
 [rush,rushG]=loop(700,.6,0,'bandpass');const c=loop(5200,9,.0,'bandpass');cic=c[1];const lf=A.createOscillator(),lg=A.createGain();lf.frequency.value=17;lg.gain.value=.018;lf.connect(lg).connect(cic.gain);lf.start();buf.lg=lg;
 const pl=f=>{const N=A.sampleRate*.9|0,b=A.createBuffer(1,N,A.sampleRate),x=b.getChannelData(0),p=Math.round(A.sampleRate/f);for(let i=0;i<p;i++)x[i]=Math.random()*2-1;for(let i=p;i<N;i++)x[i]=(x[i-p]+x[i-p+1])*.4965;return b};buf.p=[220,261.6,293.7,349.2,392,440,523.3,587.3].map(pl);beatAt=A.currentTime+.1}catch{}}
const osc=(f,t,d,v,ty='sine',f2)=>{if(!mas)return;const o=A.createOscillator(),g=A.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(mas);o.start(t);o.stop(t+d)};
const hiss=(t,d,v,f,f2)=>{if(!mas)return;const s=A.createBufferSource(),b=A.createBiquadFilter(),g=A.createGain();s.buffer=buf.n;b.type='bandpass';b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(mas);s.start(t,Math.random());s.stop(t+d)};
const pluck=(i,t,v)=>{const s=A.createBufferSource(),g=A.createGain();s.buffer=buf.p[i];g.gain.value=v;s.connect(g).connect(mas);s.start(t)};
const taiko=(t,v)=>{osc(120,t,.32,v,'sine',48);hiss(t,.05,v*.5,900)};
const sfx={slam(){const t=A?.currentTime;taiko(t,1);hiss(t,.35,.6,1800,300)},whoosh(){hiss(A?.currentTime,.45,.35,400,2600)},get(i){if(mas)pluck(3+i%5,A.currentTime,.5)},jump(){osc(240,A?.currentTime,.18,.18,'triangle',620)},hit(){const t=A?.currentTime;osc(90,t,.3,.7,'square',40);hiss(t,.3,.7,3000,500)},slurp(){const t=A?.currentTime;hiss(t,.9,.8,350,3400);osc(180,t,.9,.12,'sawtooth',900)},near(){const t=A?.currentTime;osc(1400,t,.5,.12);osc(2100,t+.04,.5,.08)},boom(){const t=A?.currentTime;osc(70,t,.7,.5,'sine',30);hiss(t+.05,.8,.18,2600,900)}};
const RIFF=[0,-1,3,-1,2,-1,3,4,-1,4,-1,3,2,-1,1,-1,0,-1,3,-1,4,-1,5,6,-1,5,-1,4,3,-1,2,1];
function music(){if(!mas||A.state!=='running')return;const st=60/(138+S.s/END*22)/4;if(beatAt<A.currentTime-.5)beatAt=A.currentTime;while(beatAt<A.currentTime+.12){const b=beat%32;if(S.mode==='run'){if([0,6,10,16,22,24,27,30].includes(b))taiko(beatAt,b%16?.42:.75);if(b%4===2)hiss(beatAt,.04,.16,6500);if(RIFF[b]>=0&&S.s>60)pluck(RIFF[b],beatAt,.42);if(S.s>1000&&b%2)hiss(beatAt,.025,.09,8500)}else if(b%16===0)taiko(beatAt,.22);beat++;beatAt+=st}}

/* ---------- state ---------- */
const S={mode:'home',s:8,v:20,a:0,tg:0,h:0,vh:0,L:7,st:16,near:0,slow:1,shake:0,time:0,over:0,best:0,done:false,boost:0,air:0};
const TR=(LAST+80)*4,tx=new Float32Array(TR),th=new Float32Array(TR);
const f=mk(),f2=mk(),f3=mk(),o={},camP=V(),camL=V(),camU=V(0,1,0);let snapCam=true,auto=true,evI=0;
function reset(){Object.assign(S,{s:8,v:18,a:0,tg:0,h:0,vh:0,L:9,st:18,near:0,slow:1,shake:0,time:0,over:0,done:false,boost:0,air:0,cut:false,soft:0,caught:null});tx.fill(0);th.fill(0);evs.forEach(e=>{e.done=e.hit=false;e.aim=null;if(e.m)e.m.visible=false});chops.forEach(c=>{c.on=false;c.g.visible=c.ring.visible=false});lost.forEach(l=>{l.visible=false;l.life=9});dl.fill(0);snapCam=true;W.day(0);me.visible=true;U.uGlow.value=0;W.shells.forEach(p=>p.visible=false);fireT=0;finT=0}
let fireT=0,finT=0,hintId=0;
const call=t=>{const e=$('call');e.textContent=t;e.classList.remove('a');void e.offsetWidth;e.classList.add('a')};
const hint=t=>{$('hint').textContent=t;$('hint').classList.toggle('on',!!t)};
const show=id=>['home','hud','over'].forEach(i=>$(i).classList.toggle('on',i===id));
const worldAt=(s,a,h,out)=>{at(s,f3);lie(a,h,o);return out.copy(f3.p).addScaledVector(f3.r,o.x).addScaledVector(f3.u,o.y)};
const trail=s=>{const i=clamp(s*4,0,TR-2),k=i|0,q=i-k;return[lerp(tx[k],tx[k+1],q),lerp(th[k],th[k+1],q)]};
function takeAway(chop,s0,len,strands){const l=lost.reduce((a,b)=>a.life>b.life?a:b);l.visible=true;l.life=0;l.chop=chop;l.len=Math.max(3.4,Math.min(len,13));l.strands(strands);l.u.uL.value=l.len;l.u.uFat.value=me.u.uFat.value*.8;return l}
function hurt(k,flash){S.L*=k;S.st=Math.max(9,S.st*Math.sqrt(k));S.v*=.72;S.shake=.5;fin.uniforms.fc.value.set('#fff');fin.uniforms.fl.value=flash;if(navigator.vibrate)navigator.vibrate(40);if(S.L<3.2)end('ちぎれた','細切れになって流れていった。')}
function end(t,why){if(S.mode!=='run'||S.over)return;S.over=.001;S.why=[t,why];}
function results(){S.mode='over';const cm=Math.round(S.L*10),pc=Math.round(S.s/LAST*100);$('ot').textContent=S.why[0];$('big').textContent=S.done?`${cm}cm`:`${pc}%`;$('os').textContent=S.why[1]+(S.near?` 間一髪${S.near}回。`:'');const i=S.done?0:S.s>1375?2:S.s>700?1:0;from=CP[i];$('ck').hidden=!i;$('ck').textContent=['','夕焼けから続ける','花火から続ける'][i];show('over');mkShare();hint('')}
function jump(){if(S.mode==='run'&&S.h<=.02&&!S.over){S.vh=9.2;sfx.jump();worldAt(S.s,S.a,0,f2.p);at(S.s,f);splash(f2.p,f.u,f.f,16,4)}}

/* ---------- one tick ---------- */
function robot(){let t=null,g=null;for(const e of evs){if(e.s<S.s+1||e.done)continue;if(e.s>S.s+20)break;const d=e.s-S.s;if(e.k==='c'&&e.aim!==null){t??=e.aim>0?e.aim-.95:e.aim+.95}if(e.k==='i')t??=-e.sd*.75;if(e.k==='g'&&d<S.v*.3)jump();if(e.k==='w'&&t===null)g??=e.a}S.tg=clamp(t??g??S.tg*.98,-1.25,1.25)}
function tick(dt){
 S.time+=dt;const prev=S.s,run=S.mode==='run'||S.mode==='home';
 if(auto)robot();
 const ph=pitch(S.s),lv=S.s/END;const want=20+9*lv+Math.max(0,-ph-.12)*20+S.boost;S.v=lerp(S.v,S.over?S.v*.0+3:want,1-Math.exp(-dt*(S.over?2.4:1.5)));S.boost*=Math.exp(-dt*.9);
 if(!S.caught)S.s=Math.min(LAST,S.s+S.v*dt);
 S.a=lerp(S.a,S.tg,1-Math.exp(-dt*13));if(S.h>0||S.vh>0){S.vh-=27*dt;S.h=S.h+S.vh*dt;if(S.h<=0){S.h=0;S.vh=0;worldAt(S.s,S.a,0,f2.p);at(S.s,f);splash(f2.p,f.u,f.f,34,5);S.shake=Math.max(S.shake,.13)}}
 for(let i=Math.floor(prev*4)+1;i<=Math.ceil(S.s*4)+1&&i<TR;i++){tx[i]=S.a;th[i]=S.h}
 // course events
 for(const e of evs){if(e.s<S.s-34){if(e.m)e.m.visible=false;continue}if(e.s>S.s+(150))break;if(e.m&&!e.done)e.m.visible=true;
  if(e.k==='c'){const d=e.s-S.s;if(e.aim===null&&d<S.v*1.45&&d>0&&S.mode!=='over'){const c=chops.find(c=>!c.on);if(c){e.aim=clamp(S.a*.8+(Math.random()-.5)*.35,-.95,.95);Object.assign(c,{on:true,e,t:0,dt:e.late?1.02:.78,state:0,tilt:(Math.random()-.5)*.5,lean:.25+Math.random()*.2});e.c=c;sfx.whoosh()}}}
  if(e.done||S.over)continue;const cross=prev<e.s&&S.s>=e.s;
  if(e.k==='w'){if(Math.abs(e.s-S.s)<1.6&&Math.abs(e.a-S.a)<.36&&S.h<.8){e.done=true;e.m.visible=false;S.L=Math.min(30,S.L+.3);S.st=Math.min(MAXS,S.st+.7);sfx.get(e.c*2+(S.time*3|0));if(S.mode==='run'&&e.c){S.L=Math.min(30,S.L+.6);S.boost=5}splash(e.m.position,f.u,f.f,5,2.5)}}
  if(cross&&e.k==='g'){e.done=true;if(S.h<.42){if(S.mode==='run'){hurt(.68,.55);sfx.hit();call('ぐしゃ');splash(e.m.position,f.u,f.f,60,8)}}}
  if(cross&&e.k==='i'){e.done=true;const x=Math.sin(S.a)*RR*e.sd;if(x>-.12&&S.h<1.25){if(S.mode==='run'){hurt(.72,.5);sfx.hit();call('冷たっ');e.m.visible=false;splash(e.m.position,f.u,f.f,90,9)}}else if(x>-.4&&S.mode==='run'){S.near++;}}
 }
 // chopsticks
 for(const c of chops){if(!c.on)continue;c.t+=dt;const e=c.e,T0=c.dt;at(e.s,f2);const x=Math.sin(e.aim)*RR*.92;lie(e.aim,-.06,o);const base=f2.p.clone().addScaledVector(f2.r,o.x).addScaledVector(f2.u,o.y);c.base=base;
  const dn=clamp((c.t-T0+.2)/.2),dd=dn*dn*dn;const nip=ss(T0+.16,T0+.34,c.t);const upk=c.grab?ss(0,1.1,c.t-c.grab):ss(T0+1.15,T0+1.9,c.t);const lift=(1-dd)*26+upk*upk*30;
  c.g.visible=c.t>T0-.32;c.g.position.copy(base).addScaledVector(f2.u,lift);c.g.quaternion.copy(f2.q);const gp=lerp(.34,.10,nip);c.p.forEach((p,i)=>{const k=i?1:-1;p.position.set(k*gp,-.1,0);p.rotation.set(c.lean,0,-k*.05*(1-nip)+c.tilt*.6-k*.018)});
  c.ring.visible=c.t<T0+.05;c.ring.position.copy(base).addScaledVector(f2.u,.12);c.ring.quaternion.copy(f2.q).multiply(rx);const k=c.t/T0;c.ring.scale.setScalar(lerp(2.6,1,clamp(k)));c.ring.material.opacity=.35+.65*Math.abs(Math.sin(c.t*18));
  if(c.state===0&&c.t>=T0){c.state=1;splash(base,f2.u,f2.f,lite?46:80,8);if(S.mode==='run'){S.shake=Math.max(S.shake,.36);sfx.slam()}}
  if(c.state===1&&!S.over&&S.mode!=='over'){const wd=.27+S.st*.0022,hx=Math.sin(S.a)*RR,open=c.t<T0+1.15;
   if(open&&Math.abs(S.s-e.s)<.7+S.v*dt&&Math.abs(hx-x)<wd&&S.h<2.2){const rem=S.L*.45;if(S.mode==='run'&&rem>=3.2){c.state=2;c.grab=c.t;takeAway(c,e.s,S.L-rem,S.st*.8);S.s-=S.L-rem;S.L=rem;S.st=Math.max(10,S.st*.72);S.soft=.7;S.slow=.35;S.shake=.6;S.v*=.8;sfx.slurp();call('持ってかれた');if(navigator.vibrate)navigator.vibrate(60)}else if(S.mode==='run'){c.state=2;c.grab=c.t;S.caught=c;takeAway(c,e.s,S.L,S.st);me.visible=false;U.uHead.value.w=0;sfx.slurp();S.shake=.6;end('食べられた','箸のほうが、一枚うわてだった。')}else c.state=3}
   else if(open&&S.s>e.s+.7&&S.s-S.L*.92<e.s){const [ta,hh]=trail(e.s);if(Math.abs(Math.sin(ta)*RR-x)<wd-.05&&hh<2){const cut=S.L-(S.s-e.s);c.state=2;c.grab=c.t;takeAway(c,e.s,cut,S.st*.8);if(S.mode==='run'){S.L=S.s-e.s;S.st=Math.max(9,S.st*.85);sfx.slurp();call('ちぎれた');S.shake=.4;if(S.L<3)end('食べられた','しっぽから、いかれた。')}else S.L=7}
    else if(!c.nm&&S.mode==='run'&&Math.abs(Math.sin(ta)*RR-x)<wd+.30){c.nm=1;S.near++;S.slow=.28;sfx.near();call('間一髪');S.boost=6;S.L=Math.min(30,S.L+.8)}}}
  if(c.t>T0+2.2||(c.grab&&c.t>c.grab+1.5)){c.on=false;c.g.visible=c.ring.visible=false;c.grab=0;c.nm=0}}
 S.slow=lerp(S.slow,1,1-Math.exp(-dt*7));
 // the body follows exactly where the head has been
 at(S.s,f);const head=worldAt(S.s,S.a,S.h,V());me.position.copy(head);const cu=(yaw(S.s+2)-yaw(S.s-2))*-7;
 for(let i=0;i<NP;i++){const t=i/(NP-1),s=S.s-t*S.L,[a,h]=trail(s);const w=S.home?0:0;worldAt(Math.max(0,s),clamp(a+cu*t*t*S.L*.10+Math.sin(s*.7-S.time*5)*.045*t,-1.45,1.45),h,me.u.uC.value[i]);me.u.uC.value[i].sub(head);me.u.uN.value[i].copy(f3.u)}
 if(finT){me.position.copy(W.bowl.position);for(let i=0;i<NP;i++){const t=i/(NP-1),a=t*(7+S.L*.35)-S.time*1.1,r=(1.1+t*2.2)*ss(0,.8,finT);me.u.uC.value[i].set(Math.cos(a)*r,.22+.12*Math.sin(a*2.3+t*9)+.25*(1-t),Math.sin(a)*r);me.u.uN.value[i].set(0,1,0)}}
 me.u.uL.value=S.L;me.u.uFat.value=(.085+S.st*.0042)*(finT?1.7:1);me.u.uTint.value=S.st;me.strands(S.st);
 U.uHead.value.set(S.s,Math.sin(S.a)*RR,0,me.visible?Math.exp(-S.h*5):0);
 // noodles carried off by chopsticks
 for(const l of lost){if(!l.visible)continue;l.life+=dt;if(l.life>1.6){l.visible=false;continue}const g=l.chop.g;l.position.copy(g.position);const up=V(0,1,0).applyQuaternion(g.quaternion),r=V(1,0,0).applyQuaternion(g.quaternion),fw=V(0,0,-1).applyQuaternion(g.quaternion);for(let i=0;i<NP;i++){const t=i/(NP-1),k=(t-.42)*l.len,d=Math.abs(k),z=Math.tanh(k*1.6)*.42,dr=Math.max(0,d-.4)*ss(0,.5,l.life),fl=k*(1-ss(0,.5,l.life));l.u.uC.value[i].set(0,0,0).addScaledVector(up,-dr+.18*Math.exp(-d*d*3)).addScaledVector(fw,z*ss(0,.5,l.life)-fl).addScaledVector(r,Math.sin(d*.9+l.life*9)*.09*d*.5);l.u.uN.value[i].copy(r)}if(Math.random()<.8)drop(l.position.clone().add(rv(.5)).addScaledVector(up,-Math.random()*l.len*.4),V(0,-2,0),.7,.07)}
 // spray from the head
 if(me.visible&&S.h<.1&&S.s<END)for(let i=0;i<(lite?2:4);i++){const k=Math.random()<.5?-1:1;drop(head.clone().addScaledVector(f.r,k*.16).addScaledVector(f.f,.2),V().addScaledVector(f.f,S.v*(.62+Math.random()*.25)).addScaledVector(f.r,k*(1+Math.random()*2.6)).addScaledVector(f.u,1+Math.random()*2.8),.35+Math.random()*.3,.03+Math.random()*.07)}
 at(S.s,f);for(let i=0;i<DN;i++)if(dl[i]>0){dl[i]-=dt;const j=i*3;dv[j]-=f.u.x*17*dt;dv[j+1]-=f.u.y*17*dt;dv[j+2]-=f.u.z*17*dt;dp[j]+=dv[j]*dt;dp[j+1]+=dv[j+1]*dt;dp[j+2]+=dv[j+2]*dt}
 dg.attributes.position.needsUpdate=dg.attributes.l.needsUpdate=dg.attributes.z.needsUpdate=true;
 // finish: over the lip and into the bowl
 if(S.s>=LAST-.5&&!S.done){if(S.mode==='run'){S.done=true;finT=.001;sfx.hit();splash(head,V(0,1,0),V(),lite?420:700,12);S.shake=.8;U.uGlow.value=1;for(let i=0;i<4;i++)setTimeout(()=>firework(1),i*330);S.why=['完走',S.L>18?'たっぷり一人前、つゆまで逃げ切った。':'つゆまで、逃げ切った。']}else reset()}
 if(finT){finT+=dt;U.uGlow.value*=Math.exp(-dt*.8);if(finT>2.6&&S.mode==='run')results()}
 if(S.over){S.over+=dt;if(S.over>1.55&&S.mode==='run')results()}
 if(S.mode==='home'&&S.s>560)reset();
}
const rx=new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI/2);
const FC=[['#ff5a3a','#ffd070'],['#5ab0ff','#ffffff'],['#ffb030','#ff4a6a'],['#8aff9a','#ffe060'],['#ff70c0','#90d0ff']];
function firework(big){at(Math.min(LAST-30,S.s+90),f2);const c=FC[Math.random()*FC.length|0],p=f2.p.clone().addScaledVector(V(1,0,0),(Math.random()-.5)*(big?70:110));p.y=cam.position.y+34+Math.random()*30;p.z=cam.position.z-(big?95:125);W.shoot(p,30+Math.random()*20,c[0],c[1]);if(S.mode!=='home')sfx.boom()}

function look(dt,rdt){
 const s=S.s;at(s-6.1,f);const x=Math.sin(S.a)*RR,por=cam.aspect<1;let p=f.p.clone().addScaledVector(f.r,x*.62).addScaledVector(f.u,2.05+S.h*.35);const u=f.u.clone();at(s+7.5,f2);let l=f2.p.clone().addScaledVector(f2.r,x*.32).addScaledVector(f2.u,-.12+S.h*.2);
 let k=1-Math.exp(-dt*16);
 if(inT(s)&&TUN.some(t=>s-5>t[0]-4&&s-5<t[1]+2)){p=f.p.clone().addScaledVector(f.r,x*.3).addScaledVector(f.u,.42)}
 if(S.caught){const c=S.caught;at(c.e.s-7,f);p=f.p.clone().addScaledVector(f.r,1.8).addScaledVector(f.u,2.3);l=c.g.position.clone();k=1-Math.exp(-dt*5);if(l.distanceTo(c.base)>20)l.copy(c.base).addScaledVector(f.u,20)}
 if(finT||S.done){const a=.9+finT*.22;p=W.bowl.position.clone().add(V(Math.sin(a)*11.5,6.6-Math.min(finT,3)*.6,Math.cos(a)*11.5));l=W.bowl.position.clone().add(V(0,.6+Math.min(finT,3)*.5,0));u.set(0,1,0);k=1-Math.exp(-rdt*2.6)}
 else if(s>END+20){if(!S.cut)snapCam=S.cut=true;p=W.bowl.position.clone().add(V(9,4.5,11));l=head0().clone().lerp(W.bowl.position,.25);u.set(0,1,0)}
 if(snapCam){camP.copy(p);camL.copy(l);camU.copy(u);snapCam=false}else{S.soft=Math.max(0,S.soft-rdt);const sk=1-Math.exp(-rdt*9);camP.lerp(p,finT||S.caught?k:S.soft>0?sk:1);camL.lerp(l,S.soft>0?sk:k);camU.lerp(u,k)}
 cam.position.copy(camP);cam.up.copy(camU).normalize();if(S.shake>.002&&!calm)cam.position.add(rv(S.shake*.42));S.shake*=Math.exp(-rdt*7);
 cam.lookAt(camL);const sp=clamp((S.v-19)/22);cam.fov=lerp(cam.fov,(por?76:58)+(calm?0:sp*15)-(finT?14:0),1-Math.exp(-rdt*4));cam.updateProjectionMatrix();
 drops.material.uniforms.px.value=Ht*dpr/Math.tan(cam.fov*Math.PI/360)*.5;
 fin.uniforms.sp.value=calm?0:lerp(fin.uniforms.sp.value,finT||S.caught?.05:.28+sp*.75,.1)}
const head0=()=>me.position;
function dress(dt){
 const s=S.s;W.day(s<650?0:s<1325?1:2);let dark=0;for(const [a,b] of TUN)dark=Math.max(dark,ss(a-2,a+9,s-4)*(1-ss(b-9,b+2,s-4)));
 W.sun.intensity=W.li*(1-dark*.96);W.hemi.intensity=lerp(W.hi,.62,dark);scene.environmentIntensity=W.ei*(1-dark*.7);water.envMapIntensity=W.we*(1-dark*.75);scene.fog.density=W.den*(1+dark*1.5);fin.uniforms.ex.value=lerp(fin.uniforms.ex.value,W.exp*(1+dark*.5)*(finT?1.7:1),.12);
 W.sky.position.copy(cam.position);const d=DAY[W.phase].dir;W.sun.target.position.copy(me.position);W.sun.position.copy(me.position).addScaledVector(d,45);
 if(W.phase===1){for(const m of W.sil){m.position.y=m.userData.y+Math.sin(S.time*.9+m.userData.p)*1.6;m.rotation.z=m.userData.sd*-(.05+.05*Math.sin(S.time*.7+m.userData.p));m.quaternion.setFromEuler(new T.Euler(0,Math.atan2(cam.position.x-m.position.x,cam.position.z-m.position.z)*.6,m.rotation.z))}W.chimes.forEach((c,i)=>{c.rotation.z=Math.sin(S.time*1.6+i)*.12;c.rotation.x=Math.sin(S.time*1.2+i*2)*.08})}
 if(W.phase===2){fireT-=dt;if(fireT<0&&s>1345){firework();fireT=.55+Math.random()*.7}for(const p of W.shells)if(p.visible){const a=p.material.uniforms.age;a.value+=dt;if(a.value>3)p.visible=false}U.uFire.value.multiplyScalar(Math.exp(-dt*1.5));if(W.fpos)U.uFdir.value.copy(W.fpos).sub(cam.position).normalize();W.ices.forEach((m,i)=>m.position.y=.4+Math.sin(S.time*2+i)*(.15+U.uGlow.value*1.2))}else U.uFire.value.setRGB(0,0,0);
 drops.material.uniforms.c.value.set(['#e6f4d6','#ffdcb8','#a8b8f0'][W.phase]);fin.uniforms.fl.value*=Math.exp(-dt*7);
 if(rushG){rushG.gain.value=S.mode==='over'?.03:.05+clamp((S.v-15)/30)*.16;rush.frequency.value=(500+S.v*22)*(1-dark*.5);buf.lg.gain.value=W.phase===0?.02*(1-dark):0}}
function frame(rdt){const dt=rdt*S.slow*(S.caught&&S.over<1?.55:1);U.uT.value+=dt;if(S.mode!=='over'||!S.done){if(S.mode!=='over'||S.caught)tick(dt)}else if(finT){finT+=rdt;S.time+=rdt}look(dt,rdt);dress(rdt);
 if(S.mode==='run'){const cm=String(Math.round(S.L*10));if($('len').firstChild.data!==cm)$('len').firstChild.data=cm;$('prog').firstChild.style.width=S.s/LAST*100+'%';if(!S.over){const e=evs.find(e=>e.s>S.s&&!e.done&&(e.k==='g'||e.k==='c'));let h='';if(S.s<230&&e&&e.s-S.s<34)h=e.k==='g'?'上にはじいて跳ぶ':e.aim!==null?'左右になぞって避ける':'';if(h!==$('hint').textContent)hint(h)}}
 fin.uniforms.t.value=S.time;music()}

/* ---------- hands on ---------- */
let from=0;const CP=[0,700,1375];function start(at0=0){audio();reset();auto=false;if(at0){S.s=at0;S.L=11;S.st=22;for(const e of evs)if(e.s<at0+14)e.done=true}S.mode='run';show('hud');hint('');beat=0}
$('go').onclick=()=>start();$('re').onclick=()=>start();$('ck').onclick=()=>start(from);
const mkShare=sharer({path:'somen',title:'逃げそうめん',font:'"Reggae One"',col:'#b3141a',bg:()=>shot({R,cam,comp,fin:fin.uniforms,size:()=>{size();cam.updateProjectionMatrix()}},{}),
 card:()=>({head:S.done?`完走 ${$('big').textContent}`:`${$('big').textContent}で終了`,sub:S.done?S.why[1]:`${S.why[0]}。${S.why[1]}`,st:[['麺の長さ',`${Math.round(S.L*10)}cm`],['間一髪',`${S.near}回`]]}),
 text:()=>`逃げそうめん\n${S.done?`完走。${Math.round(S.L*10)}cmのまま器に着いた`:`${Math.round(S.s/LAST*100)}%地点で${S.why[0]}`}\n間一髪 ${S.near}回`});
let pid=null,px=0,py=0,pt=0,fired=false;
cv.addEventListener('pointerdown',e=>{pid=e.pointerId;cv.setPointerCapture(pid);px=e.clientX;py=e.clientY;pt=performance.now();fired=false});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid||S.mode!=='run')return;const dx=e.clientX-px;px=e.clientX;S.tg=clamp(S.tg+dx/Math.min(Wd,520)*4.3,-1.25,1.25);const now=performance.now();if(now-pt>140){py=e.clientY;pt=now}if(!fired&&py-e.clientY>34){fired=true;jump()}if(e.clientY-py>8)fired=false});
const rel=e=>{if(e.pointerId===pid)pid=null};cv.addEventListener('pointerup',rel);cv.addEventListener('pointercancel',rel);
const keys={};addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key)&&S.mode==='run'){e.preventDefault();keys[e.key]=1;if(!e.repeat&&(e.key===' '||e.key==='ArrowUp'))jump()}});addEventListener('keyup',e=>keys[e.key]=0);
document.addEventListener('visibilitychange',()=>{if(A)document.hidden?A.suspend():A.resume()});

let last=0,go=true,slowN=0,fr=0;const loop=n=>{if(!go)return;const d=(n-last)/1000||0;last=n;if(S.mode==='run'){if(keys.ArrowLeft)S.tg=clamp(S.tg-d*4,-1.25,1.25);if(keys.ArrowRight)S.tg=clamp(S.tg+d*4,-1.25,1.25)}
 frame(Math.min(.04,d));comp.render();
 // drop resolution on phones that cannot keep up
 if(d<.2){fr++;if(d>.0235)slowN++;if(fr===90){if(slowN>50&&dpr>.8){dpr=Math.max(.75,dpr*.8);size()}fr=slowN=0}}requestAnimationFrame(loop)};
size();cam.fov=cam.aspect<1?76:58;reset();for(const i of [2,1,0]){W.day(i);if(i===2){firework();W.shells.forEach(p=>p.visible=true)}chops[0].g.visible=chops[0].ring.visible=lost[0].visible=true;evs.forEach(e=>{if(e.m)e.m.visible=true});await R.compileAsync(scene,cam)}reset();document.body.classList.add('ready');$('go').disabled=false;$('go').textContent='流れる';requestAnimationFrame(loop);
window.claude?.hot?.ready?.(()=>{});
window.somen={C:chops,evs,S,stop:()=>go=false,start:()=>{start();auto=true},manual:()=>auto=false,f:frame,run:(n,d=1/30)=>{for(let i=0;i<n;i++)frame(d);comp.render()},warp:s=>{for(const e of evs)if(e.s<s)e.done=true;S.s=s;S.h=0;snapCam=true;for(let i=0;i<s*4+8;i++){tx[i]=S.a;th[i]=0}},R,setSize:(d)=>{dpr=d;size()}};
