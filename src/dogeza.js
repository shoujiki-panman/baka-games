import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {T,V,clamp,lerp,ss,R1,pick,rv,calm,lite,NOISE,inject,studio,points,debris,S as Snd,audio,now,osc,hiss,pluck,taiko,drone,$,show,call,tex,mat,mesh,group,sph,cyl,caps,lathe,limb,fonts} from './kit.js';
import {shot,wrap,shareButtons} from './share.js';
const K=studio($('c'),70,52),{scene,cam,fin}=K,rb=(w,h,d,r=.05)=>new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.1,h/2.1,d/2.1)),hp=Math.PI/2;
await fonts('Dela Gothic One');
const F='"Dela Gothic One","Noto Sans CJK JP",sans-serif';
const DAY={top:'#1668c8',mid:'#5fb0ee',hor:'#d8ecf6',sun:'#fff0d2',dir:V(.45,.62,-.5),cl:1,st:0};scene.environment=K.env(DAY);scene.environmentIntensity=.55;scene.fog=new T.Fog('#c4def0',160,900);
const sun=new T.DirectionalLight('#fff0d8',4.2),hemi=new T.HemisphereLight('#bfe0ff','#7a7468',.9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:26,bottom:-26,near:1,far:140});sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;scene.add(sun,sun.target,hemi);

/* ---------- the route, in metres ---------- */
const OFF=170,RA=560,RB=630,GAP=790,HALL=1010,END=1960,HW=7;
const floorY=s=>s<RA?0:s<RB?Math.pow((s-RA)/(RB-RA),1.6)*13:s<GAP?-1e3:0;
const at=(x,y,s)=>V(x,y,-s);

/* city floor and towers */
{const g=mesh(scene,new T.PlaneGeometry(2600,3200),inject(new T.MeshStandardMaterial({roughness:.9}),{},[['#include <common>','#include <common>\nvarying vec3 wP;'],['#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;']],[['#include <common>','#include <common>\nvarying vec3 wP;'+NOISE],['#include <color_fragment>','{vec2 b=abs(fract(wP.xz/62.)-.5);float rd=step(.40,max(b.x,b.y));float n=fb(wP.xz*.05);vec3 c=mix(mix(vec3(.30,.31,.30),vec3(.16,.30,.12),step(.55,n)),vec3(.09),rd);c=mix(c,vec3(.8),rd*step(.492,max(b.x,b.y))*step(.5,fract((wP.x+wP.z)*.12)));diffuseColor.rgb=c;}']]),0,-75,-900,{rx:-hp,c:0});
 const bm=inject(new T.MeshPhysicalMaterial({roughness:.2,metalness:.3,envMapIntensity:1}),{},[['#include <common>','#include <common>\nvarying vec3 wP,wN;varying float sd;'],['#include <begin_vertex>','#include <begin_vertex>\n{vec4 w=instanceMatrix*vec4(position,1.);wP=w.xyz;wN=normalize(mat3(instanceMatrix)*normal);sd=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);}']],
  [['#include <common>','#include <common>\nvarying vec3 wP,wN;varying float sd;float gl;'+NOISE],['#include <color_fragment>',`{float u=abs(wN.x)>.5?wP.z:wP.x;vec2 cell=vec2(u/(2.2+sd*2.),(wP.y+75.)/3.4);vec2 f=fract(cell);float fr=.08+.16*fract(sd*7.);gl=step(fr,f.x)*step(f.x,1.-fr*.3)*step(.22,f.y)*step(abs(wN.y),.5);float r=h12(floor(cell)+sd*90.);float aa=smoothstep(.22,.75,max(fwidth(cell.x),fwidth(cell.y)));gl=mix(gl,.62*step(abs(wN.y),.5),aa);r=mix(r,.5,aa);
   vec3 wall=mix(vec3(.72,.70,.66),mix(vec3(.40,.47,.55),vec3(.62,.42,.32),step(.8,fract(sd*13.))),step(.5,fract(sd*5.)));wall*=.88+.2*vn(wP.xz*.3+wP.y*.2);vec3 gls=mix(vec3(.03,.07,.11),vec3(.10,.17,.22),r);diffuseColor.rgb=mix(wall,gls,gl);}`],['#include <roughnessmap_fragment>','float roughnessFactor=mix(.75,.06,gl);'],['#include <metalnessmap_fragment>','float metalnessFactor=gl*.75;']]);
 const n=lite?300:420,I=new T.InstancedMesh(new T.BoxGeometry(1,1,1),bm,n),m=new T.Matrix4();let sd=5;const r=()=>(sd=sd*16807%2147483647)/2147483647;for(let i=0;i<n;i++){const s=-60+r()*1750,k=r()<.5?-1:1,w=22+r()*26,d=22+r()*26,h=60+Math.pow(r(),2)*190,x=k*(20+w/2+Math.pow(r(),1.5)*260);if(s>HALL-90&&Math.abs(x)<150){m.makeScale(0,0,0)}else if(s<190&&Math.abs(x)<60)m.makeScale(0,0,0);else m.compose(V(x,h/2-75,-s),new T.Quaternion(),V(w,h,d));I.setMatrixAt(i,m)}I.frustumCulled=false;I.receiveShadow=true;scene.add(I)}
/* road deck */
{const road=tex(256,512,(x,w,h)=>{x.fillStyle='#55585c';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},${Math.random()<.5?0:255},.06)`;x.fillRect(R1(w),R1(h),2,2)}x.fillStyle='#f4f4ee';x.fillRect(12,0,6,h);x.fillRect(w-18,0,6,h);for(const u of [.345,.655])x.fillRect(w*u-3,0,6,h*.5)},[1,1]);
 const strip=(a,b,w,m,step=4,y=0,uvl=22)=>{const p=[],u=[],ix=[];let r=0;for(let s=a;s<=b+.01;s+=step,r++){const h=Math.max(-900,floorY(Math.min(s,b-.01)))+y;p.push(-w,h,-s,w,h,-s);u.push(0,s/uvl,1,s/uvl);if(r){const k=r*2;ix.push(k-2,k-1,k,k-1,k+1,k)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return mesh(scene,g,m,0,0,0,{c:0})};
 const rm=mat('#fff',.75,{map:road,side:T.DoubleSide});strip(OFF,RB,HW,rm);strip(GAP,HALL,HW,rm);
 const cm=mat('#b9bcbc',.8);for(const [a,b] of [[OFF,RA],[GAP,HALL]]){for(const k of [-1,1]){mesh(scene,rb(.35,1,b-a,.05),cm,k*(HW+.2),.45,-(a+b)/2);mesh(scene,cyl(.06,.06,b-a,8),mat('#e8ecee',.3,{metalness:.8}),k*(HW+.2),1.15,-(a+b)/2,{rx:hp})}mesh(scene,new T.BoxGeometry(HW*2+1,1.6,b-a),cm,0,-.85,-(a+b)/2);for(let s=a+30;s<b;s+=62)mesh(scene,cyl(1.6,1.9,74,16),cm,0,-38,-s)}
 for(let i=0;i<5;i++){const t=(i+.5)/5,s=lerp(RA,RB,t);mesh(scene,new T.BoxGeometry(.3,80,.3),mat('#c8201c',.5),HW*(i%2?1:-1),floorY(s)-40,-s)}
 // chevrons on the ramp
 const ch=tex(128,128,x=>{x.fillStyle='#ffcf1a';x.fillRect(0,0,128,128);x.fillStyle='#16130c';for(const y of [-64,0,64,128]){x.beginPath();x.moveTo(0,y+40);x.lineTo(64,y);x.lineTo(128,y+40);x.lineTo(128,y+72);x.lineTo(64,y+32);x.lineTo(0,y+72);x.fill()}},[2,1]);const rs=strip(RA+4,RB,HW-.6,mat('#fff',.6,{map:ch,side:T.DoubleSide}),2,.03,7)}
/* office */
const office=group(scene);{const car=tex(256,256,(x,w)=>{x.fillStyle='#5b6470';x.fillRect(0,0,w,w);for(let i=0;i<16000;i++){x.fillStyle=pick(['#4d5560','#6b7583','#59616d','#707a88']);x.fillRect(R1(w),R1(w),2,2)}x.strokeStyle='#4a525c';x.strokeRect(0,0,w,w)},[9,85]);
 const L=OFF+20,c=-(OFF-20)/2;mesh(office,new T.PlaneGeometry(18,L),mat('#fff',.95,{map:car}),0,0,c,{rx:-hp,c:0});mesh(office,new T.BoxGeometry(18,.3,L),mat('#eef0ee',.9),0,4.6,c,{c:0});
 const red=mesh(office,new T.PlaneGeometry(3.2,L),mat('#c01820',.9,{sheen:1}),0,.012,c,{rx:-hp,c:0});
 const glow=new T.MeshBasicMaterial({color:new T.Color(2.2,2.25,2.3)});for(let s=-16;s<OFF;s+=9)for(const x of [-5,0,5])mesh(office,new T.BoxGeometry(1.1,.05,4.5),glow,x,4.43,-s,{c:0,r:0});
 for(const k of [-1,1]){for(let s=-20;s<OFF;s+=10){mesh(office,new T.BoxGeometry(.4,4.6,.5),mat('#dfe2e0',.8),k*9,2.3,-s);mesh(office,new T.PlaneGeometry(9.5,3.4),mat('#bfe0f0',.05,{transparent:true,opacity:.22,side:T.DoubleSide,metalness:.2}),k*9,2.7,-s-5,{ry:hp,c:0});mesh(office,new T.BoxGeometry(.3,1,10),mat('#cfd2d0',.8),k*9,.5,-s-5)}}
 mesh(office,new T.BoxGeometry(18,4.6,.3),mat('#e6e2da',.9),0,2.3,20);
 const sg=tex(1024,256,(x,w,h)=>{x.fillStyle='#f6f3ec';x.fillRect(0,0,w,h);x.fillStyle='#16130f';x.font=`150px ${F}`;x.textAlign='center';x.fillText('誠意 第一',w/2,180)});mesh(office,new T.PlaneGeometry(9,2.25),mat('#fff',.8,{map:sg}),0,2.7,19.8,{ry:Math.PI,c:0})}

/* ---------- things to crash into ---------- */
const props=[];const addP=(g,x,s,o)=>{g.position.set(x,(o.y||0)+Math.max(0,floorY(s)),-s);scene.add(g);props.push({g,x,s,y0:g.position.y,ry:g.rotation.y,hw:1,cost:1000,hit:false,...o});return g};
{const w=mat('#d8b487',.7),mt=mat('#c8ccd0',.4,{metalness:.6}),bk=mat('#15171a',.35),wh=mat('#f4f2ec',.6),bx=mat('#b98a55',.9),scr=new T.MeshBasicMaterial({color:new T.Color(.7,1.1,1.5)});
 const desk=()=>{const g=group();mesh(g,rb(2.4,.07,1.1,.02),w,0,1.1,0);for(const k of [-1,1])mesh(g,rb(.07,1.1,1,.02),mt,k*1.12,.55,0);mesh(g,rb(1,.62,.05,.02),bk,.2,1.62,.1);mesh(g,new T.PlaneGeometry(.93,.55),scr,.2,1.62,.13,{c:0});mesh(g,rb(.5,.4,.36,.02),wh,-.75,1.34,0);return g};
 const boxes=()=>{const g=group();for(const [x,y,z,r] of [[0,.4,0,.1],[.75,.4,.1,-.2],[.35,1.15,0,.3],[-.7,.4,.1,.4]]){mesh(g,rb(.78,.76,.78,.02),bx,x,y,z,{ry:r});mesh(g,rb(.8,.77,.12,.01),mat('#d9b98a',.5),x,y,z,{ry:r})}return g};
 const cooler=()=>{const g=group();mesh(g,rb(.6,1.4,.6,.06),wh,0,.7,0);mesh(g,cyl(.26,.24,.62),mat('#5fb8f0',.05,{transparent:true,opacity:.6,clearcoat:1}),0,1.72,0);return g};
 for(const s of [38,54,70,86,102,118,134,150])for(const k of [-1,1])addP(desk(),k*5.6,s,{hw:1.4,cost:128000}).rotation.y=k*.06;
 addP(boxes(),-1.6,62,{hw:1.2,cost:8000});addP(cooler(),2.4,82,{hw:.6,cost:45000});addP(boxes(),1.4,112,{hw:1.2,cost:8000});addP(cooler(),-2.6,140,{hw:.6,cost:45000});
 // cars
 const wheel=cyl(.36,.36,.26,20),gls=mat('#0c141a',.05,{metalness:.4,clearcoat:1}),tl=new T.MeshBasicMaterial({color:new T.Color(2.4,.15,.1)});
 const car=(c,k)=>{const g=group(),p=mat(c,.25,{metalness:.35,clearcoat:1,clearcoatRoughness:.05});if(k===2){mesh(g,rb(2.3,2.7,5.2,.08),wh,0,2.0,.8);mesh(g,rb(2.2,2,1.7,.25),p,0,1.55,-2.8);mesh(g,rb(2.0,.8,.1,.1),gls,0,2,-3.64);mesh(g,rb(2.3,.3,7,.05),bk,0,.55,0);const t=tex(256,256,(x)=>{x.fillStyle='#f4f2ec';x.fillRect(0,0,256,256);x.fillStyle='#d8201c';x.font=`92px ${F}`;x.textAlign='center';x.fillText('至急',128,165)});mesh(g,new T.PlaneGeometry(2.1,2.1),mat('#fff',.6,{map:t}),0,2,3.42,{c:0})}
  else{mesh(g,rb(1.9,.62,4.4,.24),p,0,.68,0);const cb=mesh(g,rb(1.62,.62,2.3,.28),gls,0,1.2,.15);mesh(g,rb(1.5,.1,1.7,.05),p,0,1.5,.2);}
  const z=k===2?3.4:2.2;for(const a of [-1,1]){mesh(g,rb(.36,.14,.05,.02),tl,a*.68,.82,z,{c:0});for(const b of [-1,1])mesh(g,wheel,bk,a*.88,.36,b*(k===2?2.3:1.35),{rz:hp})}return g};
 const cs=['#e8e8ea','#c01c22','#1c3f8c','#111418','#f0b81e','#7c8a92'];[[235,-4.4],[262,4.4],[300,0],[338,-4.4,2],[352,4.4],[405,0],[428,4.4],[468,-4.4],[486,4.4,2],[520,0],[828,4.4],[850,-4.4,2],[890,0],[925,4.4],[955,-4.4]].forEach(([s,x,k],i)=>addP(car(cs[i%6],k||0),x,s,{hw:1.35,cost:k?9800000:pick([2400000,3200000,18000000]),car:1}));
 // hanging gates: hit the words to speed up
 [['申し訳',-2.6,205],['ござい',2.8,285],['ません',-2.4,375],['でした',2.2,450],['すべて',0,810],['私の',-2.8,870],['責任です',2.4,940]].forEach(([t,x,s])=>{const g=group();const tx=tex(512,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.font=`${t.length>3?118:148}px ${F}`;c.textAlign='center';c.lineWidth=20;c.lineJoin='round';c.strokeStyle='#b80d14';c.strokeText(t,w/2,176);c.fillStyle='#fff';c.fillText(t,w/2,176)});
  mesh(g,new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:tx,transparent:true,side:T.DoubleSide,fog:false}),0,4.1,0,{c:0,r:0});const rm=new T.MeshBasicMaterial({color:new T.Color(2.6,.5,.2),transparent:true,opacity:.95});for(const k of [-1,1])mesh(g,rb(.16,3.4,.16,.05),rm,k*1.8,1.6,0,{c:0});mesh(g,rb(3.76,.16,.16,.05),rm,0,3.3,0,{c:0});mesh(g,new T.PlaneGeometry(3.5,3.2),new T.MeshBasicMaterial({color:'#ff7a3a',transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}),0,1.6,0,{c:0,r:0});addP(g,x,s,{hw:1.9,gate:1})})}

/* ---------- the great hall ---------- */
const doors=[];{const H=group(scene),L=END-HALL+60,cz=-(HALL+L/2);
 const tat=tex(512,512,(x,w)=>{x.fillStyle='#b9ae62';x.fillRect(0,0,w,w);for(let i=0;i<w;i+=2){x.fillStyle=i%4?'#c6bb70':'#a89d55';x.globalAlpha=.6;x.fillRect(0,i,w,1)}x.globalAlpha=1;for(let i=0;i<4000;i++){x.fillStyle=pick(['#8f8848','#d6cc86']);x.globalAlpha=.25;x.fillRect(R1(w),R1(w),R1(4,18),1)}x.globalAlpha=1;x.fillStyle='#1d3a26';x.fillRect(0,0,22,w);x.fillRect(w-22,0,22,w);x.fillStyle='#c9a63a';for(let i=0;i<w;i+=32){x.fillRect(8,i+8,6,10);x.fillRect(w-14,i+8,6,10)}x.fillStyle='#0004';x.fillRect(0,0,w,3)},[8,L/3.4]);
 mesh(H,new T.PlaneGeometry(24,L),mat('#fff',.7,{map:tat}),0,.004,cz,{rx:-hp,c:0});
 const gold=tex(1024,512,(x,w,h)=>{x.fillStyle='#d8a62c';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<4;j++){x.fillStyle=pick(['#dcae38','#cf9c24','#e3b846','#d4a42c']);x.fillRect(i*128,j*128,126,126)}
   x.strokeStyle='#2c2014';x.lineCap='round';const br=(a,b,l,an,k)=>{if(k<1)return;const c=a+Math.cos(an)*l,d=b+Math.sin(an)*l;x.lineWidth=k*3.4;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo((a+c)/2+R1(-20,20),(b+d)/2+R1(-20,20),c,d);x.stroke();for(const q of [-.5,.45])br(c,d,l*.76,an+q+R1(-.2,.2),k-1.4)};br(180,512,130,-1.2,9);
   for(let i=0;i<26;i++){const a=R1(120,980),b=R1(60,330),r=R1(30,64);x.fillStyle=pick(['#1f5a34','#2c6e40','#17472a']);x.beginPath();x.ellipse(a,b,r,r*.42,0,0,7);x.fill();x.strokeStyle='#e8c860';x.lineWidth=1.5;x.stroke()}
   x.fillStyle='#fff8ee';x.beginPath();x.arc(820,110,46,0,7);x.fill();x.fillStyle='#120d0a';for(const u of [0,256,512,768,1016])x.fillRect(u,0,8,h);x.fillRect(0,0,w,12);x.fillRect(0,h-12,w,12)},[L/18,1]);
 for(const k of [-1,1]){mesh(H,new T.PlaneGeometry(L,8.2),mat('#fff',.36,{map:gold,metalness:.45,emissive:'#5a3a08',emissiveIntensity:.35}),k*12,4.1,cz,{ry:-k*hp,c:0});mesh(H,rb(.5,.5,L,.05),mat('#1c120c',.4,{clearcoat:.6}),k*11.8,8.3,cz)}
 const ceil=tex(256,256,x=>{x.fillStyle='#6d4522';x.fillRect(0,0,256,256);x.fillStyle='#8a5a2e';x.fillRect(14,14,228,228);x.fillStyle='#2a170b';x.fillRect(0,0,256,10);x.fillRect(0,0,10,256)},[8,L/3]);mesh(H,new T.PlaneGeometry(24,L),mat('#fff',.6,{map:ceil}),0,8.8,cz,{rx:hp,c:0});
 const lan=new T.MeshBasicMaterial({color:new T.Color(2.1,1.55,.85)});for(let s=HALL+20;s<END+20;s+=34)for(const k of [-1,1]){mesh(H,rb(1.1,1.5,1.1,.05),lan,k*8.4,6.4,-s,{c:0});for(const y of [-.8,.8])mesh(H,rb(1.25,.12,1.25,.03),mat('#1c120c',.4),k*8.4,6.4+y,-s,{c:0})}
 // roof seen from outside, and the gate wall
 const rf=mat('#3c454c',.55);mesh(H,new T.BoxGeometry(32,1,L+16),rf,0,11,cz);const rs=new T.Shape();rs.moveTo(-26,0);rs.quadraticCurveTo(-9,2.5,0,14);rs.quadraticCurveTo(9,2.5,26,0);rs.lineTo(26,-1);rs.lineTo(-26,-1);mesh(H,new T.ExtrudeGeometry(rs,{depth:16,bevelEnabled:false}),rf,0,9.6,-(HALL+12));const wl=mat('#f3ecdc',.9);for(const k of [-1,1])mesh(H,new T.BoxGeometry(14,10,.6),wl,k*16,5,-HALL+1);mesh(H,rb(19,1.2,1,.1),mat('#4a2a16',.5),0,8.9,-HALL+1);
 const pl=tex(1024,256,(x,w,h)=>{x.fillStyle='#2a170b';x.fillRect(0,0,w,h);x.fillStyle='#f0c850';x.font=`150px ${F}`;x.textAlign='center';x.fillText('謝罪会場',w/2,182)});mesh(H,new T.PlaneGeometry(9,2.25),mat('#fff',.4,{map:pl}),0,11.6,-HALL+5,{c:0});
 // paper doors, one after another
 const sh=tex(512,512,(x,w)=>{x.fillStyle='#fffaf0';x.fillRect(0,0,w,w);x.fillStyle='#5a3418';for(let i=0;i<=8;i++){x.fillRect(i*64-(i?i===8?10:4:0),0,i%4?7:14,w);x.fillRect(0,i*64-4,w,7)}x.fillRect(0,430,w,82);x.fillStyle='#7a4a24';x.fillRect(10,440,236,64);x.fillRect(266,440,236,64)});
 const dm=mat('#fff',.8,{map:sh,side:T.DoubleSide,emissive:'#ffeccc',emissiveMap:sh,emissiveIntensity:.55});for(let s=HALL+4;s<END-420;s+=76){const g=group(scene);for(const k of [-1,1])mesh(g,new T.PlaneGeometry(6,8.2),dm,k*3,4.1,0);for(const k of [-1,1])mesh(g,new T.PlaneGeometry(6,8.2),dm,k*9,4.1,-.1);g.position.z=-s;doors.push({g,s,done:false})}
 // rows of bowing employees
 const parts=[];const suit=mat('#181b24',.8),hair=mat('#0c0a0a',.5),skin=mat('#e0a880',.6);const ws=[];for(let s=HALL+60;s<END+6;s+=5.2)for(const k of [-1,1])ws.push([k*(7.4),s,k]);const m=new T.Matrix4(),q=new T.Quaternion(),mk=(g,mt,f)=>{const I=new T.InstancedMesh(g,mt,ws.length);ws.forEach((w,i)=>{const [x,y,z,a,b,c]=f(w,i);m.compose(V(w[0]+x*w[2],y,-w[1]+z),q.identity(),V(a,b,c));I.setMatrixAt(i,m)});I.computeBoundingSphere();I.castShadow=true;scene.add(I)};
 mk(sph(1),suit,()=>[.25,.62,0,.55,.42,.5]);mk(sph(1),suit,()=>[.75,.3,0,.6,.3,.5]);mk(sph(1),hair,()=>[-.42,.42,0,.27,.27,.27]);mk(sph(1),skin,()=>[-.5,.34,0,.25,.24,.24]);mk(sph(1),mat('#fff',.6),()=>[-.18,.62,0,.22,.16,.24])}

/* ---------- the man himself: forehead at the origin, sliding along -z ---------- */
const suitM=mat('#1d2c52',.62,{sheen:.6,sheenColor:new T.Color('#6a86c8')}),skinM=mat('#e6ab82',.5,{sheen:.3}),shoeM=mat('#120d0b',.18,{clearcoat:1}),whiteM=mat('#fbfaf6',.6),hairM=mat('#0d0b0c',.35,{clearcoat:.4});
const me=group(scene),man=group(me);let tie;{
 mesh(man,sph(.17),skinM,0,.19,.04,{s:[1,1.08,1]});const h=mesh(man,new T.SphereGeometry(.183,30,20,0,6.3,0,1.75),hairM,0,.215,.055,{rx:.55,s:[1.02,1.02,1.04]});for(let i=0;i<9;i++)mesh(man,caps(.02,.1),hairM,-.12+i*.03,.35-Math.abs(i-4)*.012,.02,{rx:1.3});for(const k of [-1,1])mesh(man,sph(.045,14),skinM,k*.17,.2,.06,{s:[.5,1,.8]});
 mesh(man,cyl(.085,.1,.16),skinM,0,.27,.2,{rx:1.1});mesh(man,new T.TorusGeometry(.108,.03,10,28),whiteM,0,.3,.255,{rx:.25});
 mesh(man,sph(.3,36),suitM,0,.36,.52,{s:[1.02,.72,1.05],rx:-.28});mesh(man,sph(.3,36),suitM,0,.46,.88,{s:[.94,.8,1.0]});limb(man,suitM,V(0,.38,.42),V(0,.48,.86),.235);
 mesh(man,rb(.014,.02,.42,.005),mat('#142040',.8),0,.695,.88,{rx:-.1});
 for(const k of [-1,1]){limb(man,suitM,V(k*.2,.36,.34),V(k*.36,.11,.12),.088);limb(man,suitM,V(k*.36,.1,.12),V(k*.17,.06,-.1),.07);mesh(man,cyl(.062,.062,.05),whiteM,k*.175,.06,-.1,{rx:hp,rz:0});mesh(man,sph(.07,18),skinM,k*.13,.04,-.19,{s:[1,.5,1.35]});for(let i=0;i<4;i++)mesh(man,caps(.016,.07),skinM,k*(.09+i*.028),.03,-.28,{rx:hp});
  limb(man,suitM,V(k*.17,.38,.95),V(k*.2,.14,.48),.13);limb(man,suitM,V(k*.2,.1,.48),V(k*.17,.1,1.12),.1);mesh(man,sph(.09,20),shoeM,k*.17,.1,1.24,{s:[.95,.95,1.1]});mesh(man,rb(.15,.27,.05,.05),mat('#2a211c',.7),k*.17,.15,1.33,{rx:-.25});mesh(man,rb(.13,.08,.07,.02),shoeM,k*.17,.26,1.34,{rx:-.25})}
 const g=new T.PlaneGeometry(.13,1,1,14);g.translate(0,.5,0);tie=mesh(man,g,mat('#e01a20',.5,{side:T.DoubleSide,sheen:1}),0,.36,.3);man.scale.setScalar(1.75)}
/* the president */
const boss=group(scene,0,0,-END-.05);{const B=boss,bl=mat('#0c0d11',.55,{sheen:.5}),ln=mat('#8e1218',.35,{clearcoat:.7}),gd=mat('#e0b040',.2,{metalness:1});
 mesh(B,rb(2.3,.5,1.9,.18),ln,0,.95,-1.75);mesh(B,rb(2.4,3.4,.5,.24),ln,0,2.5,-2.7);for(const k of [-1,1]){mesh(B,rb(.42,.9,1.9,.18),ln,k*1.25,1.35,-1.75);mesh(B,sph(.24),gd,k*1.0,4.25,-2.65);mesh(B,cyl(.09,.07,.8),gd,k*1,.35,-1.1)}for(let i=0;i<9;i++)mesh(B,sph(.05,12),gd,-.8+(i%3)*.8,2.2+(i/3|0)*.7,-2.44);
 for(const k of [-1,1]){limb(B,bl,V(k*.36,1.4,-1.9),V(k*.42,1.42,-.75),.27);limb(B,bl,V(k*.42,1.4,-.75),V(k*.42,.3,-.55),.2);mesh(B,rb(.34,.26,.95,.13),shoeM,k*.42,.14,-.48);mesh(B,sph(.17),shoeM,k*.42,.14,-.17,{s:[1,.75,1]});limb(B,bl,V(k*.68,2.75,-1.95),V(k*1.18,2.0,-1.75),.19);limb(B,bl,V(k*1.18,2,-1.75),V(k*1.2,1.95,-1.0),.16);mesh(B,sph(.17),skinM,k*1.2,1.98,-.82)}
 mesh(B,sph(.8,36),bl,0,2.25,-1.95,{s:[1,1.18,.75]});mesh(B,rb(.5,.95,.1,.05),whiteM,0,2.6,-1.38,{rx:-.2});mesh(B,rb(.16,.9,.08,.04),mat('#c9a227',.4,{metalness:.5}),0,2.5,-1.31,{rx:-.16});
 const H=B.H=group(B,0,3.55,-1.85);mesh(H,sph(.46,36),skinM,0,0,0,{s:[1,1.12,.98]});mesh(H,sph(.13),skinM,0,-.05,.45);for(const k of [-1,1]){mesh(H,rb(.36,.2,.08,.07),mat('#08080a',.05,{clearcoat:1}),k*.21,.08,.42);mesh(H,sph(.1),skinM,k*.46,-.02,0,{s:[.5,1,.8]});mesh(H,sph(.19),mat('#e8e8e8',.9),k*.38,.2,-.1);mesh(H,caps(.035,.2),mat('#e8e8e8',.9),k*.2,.27,.42,{rz:hp-k*.35});limb(H,mat('#e8e8e8',.9),V(0,-.17,.47),V(k*.24,-.24,.38),.045)}mesh(H,rb(.24,.035,.05,.01),mat('#5c1f18',.7),0,-.3,.4);
 // three people's worth of framed calligraphy behind him
 const t=tex(512,1024,(x,w,h)=>{x.fillStyle='#f6efdc';x.fillRect(0,0,w,h);x.fillStyle='#120d0a';x.font=`330px ${F}`;x.textAlign='center';x.fillText('誠',w/2,420);x.fillText('意',w/2,830)});mesh(scene,new T.PlaneGeometry(24,8.8),mat('#5a3418',.7),0,4.4,-END-9);mesh(scene,new T.PlaneGeometry(3.9,7.8),mat('#fff',.9,{map:t}),0,4.5,-END-8.9,{c:0})}
const cone=mesh(scene,new T.ConeGeometry(2.6,3.4,48,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{a:{value:0},t:K.uT},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:NOISE+'varying vec2 u;varying vec3 n,v;uniform float a,t;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.4);gl_FragColor=vec4(vec3(1.),a*(.12+f*.7)*smoothstep(1.,.55,u.y)*smoothstep(0.,.3,u.y)*(.6+.6*vn(vec2(u.x*30.,u.y*6.-t*14.))));}'}),0,0,0,{c:0,r:0});

/* ---------- effects ---------- */
const sparks=points(scene,900,{add:1,g:16}),smoke=points(scene,360,{soft:1,g:-1.2,drag:1.6,grow:2.6,op:.34}),bits=debris(scene,520,new T.BoxGeometry(1,1,1),mat('#fff',.7)),shards=debris(scene,260,(()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.4,0,.5,-.3,0,.05,.6,0],3));g.computeVertexNormals();return g})(),new T.MeshPhysicalMaterial({roughness:.03,metalness:.3,transparent:true,opacity:.5,side:T.DoubleSide}));
const fl=p=>{const s=-p.z,f=floorY(s);return f<-500?-74:Math.abs(p.x)>HW+.6&&s>OFF&&s<HALL?-74:f+.05};
let wind,screech;const RE=[['見積書のゼロを、三つ多く打った。',1],['社長の肖像画に、ヒゲを描いた。',1],['会議で寝言を言った。「この会社もう無理」',1],['取引先を、ずっと違う社名で呼んでいた。',1],['全社メールに、恋人あての文面を送った。',1],['社長の車を、フリマに出した。',1],['謝罪の菓子折りを、来る途中で食べた。',1],['社長のカツラを、忘れ物として届けた。',1]];
const G={mode:'home',s:0,v:0,x:0,tx:0,y:0,vy:0,air:0,top:0,yen:0,t:0,shake:0,slow:1,brake:0,held:false,mach:false,heat:0,why:0};let auto=true,cp=V(),cl=V(),snap=true,beat=0,bt=0;
function reset(){Object.assign(G,{s:0,v:0,x:0,tx:0,y:0,vy:0,air:0,top:0,yen:0,t:0,shake:0,slow:1,brake:0,held:false,mach:false,heat:0,stop:0,ko:null,ga:0,smash:false,res:null,hc:0});for(const p of props){p.hit=false;p.v=null;p.g.visible=true;p.g.position.set(p.x,p.y0,-p.s);p.g.rotation.set(0,p.ry,0);p.g.scale.setScalar(1)}for(const d of doors){d.done=false;d.g.visible=true}glass.visible=true;boss.position.set(0,0,-END-.05);boss.rotation.set(0,0,0);bits.clear();shards.clear();sparks.clear();smoke.clear();snap=true;man.rotation.set(0,0,0)}
const glass=mesh(scene,new T.PlaneGeometry(18,4.6),mat('#d8f0fa',.03,{transparent:true,opacity:.28,side:T.DoubleSide}),0,2.3,-OFF,{c:0});
/* やらかしは自分で書ける。空なら例のまま謝る。?y= で来た人は、友だちのやらかしを代わりに謝る */
const MAX=24,clean=t=>[...String(t||'').replace(/[\s\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g,' ').trim()].slice(0,MAX).join('');
let mine='',proxy='';try{proxy=mine=clean(new URLSearchParams(location.search).get('y'))}catch{}
const why=()=>mine||RE[G.why][0],bare=()=>why().replace(/。$/,'');
const newWhy=()=>{G.why=Math.random()*RE.length|0;$('wi').placeholder=RE[G.why][0]};
/* 記録は靴までのcm。?b= で来た人は、友だちの記録と勝負する */
const len=c=>c<100?`${c}cm`:c<1000?`${(c/100).toFixed(2)}m`:`${(c/100).toFixed(1)}m`,num=v=>/^\d{1,6}$/.test(v??'')&&+v<=END*100?+v:null;
let best=null,rival=null;try{rival=num(new URLSearchParams(location.search).get('b'))}catch{}try{best=num(localStorage.getItem('dogeza-best'))}catch{}
if(rival!==null){$('gl').textContent=`友だちは靴まで${len(rival)}。もっと近くで止まれ。`;$('gl').className='rv'}else if(best!==null)$('gl').textContent=`自己ベスト ${len(best)}。社長の靴の直前で止まれ。`;
$('wi').value=mine;if(proxy)$('wl').textContent='友だちのやらかしを、代わりに謝る';
$('wi').addEventListener('input',()=>{mine=clean($('wi').value);$('wl').textContent='やらかしたこと'});$('wi').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)$('wi').blur()});
const hint=t=>{if($('hint').textContent!==t)$('hint').textContent=t;$('hint').classList.toggle('on',!!t)};
const boom=(p,n,k,cs,sz)=>{for(let i=0;i<n;i++)bits.add(p.clone().add(V(R1(-1,1),R1(0,1.6),R1(-1,1))),V(R1(-9,9),R1(3,14),-k*R1(.5,1.15)),V(R1(.05,sz),R1(.05,sz),R1(.03,sz*.5)),pick(cs))};
function cards(n){for(let i=0;i<n;i++)bits.add(V(G.x+R1(-.4,.4),G.y+.6,-G.s+1.2),V(R1(-5,5),R1(2,8),-G.v*R1(.25,.7)),V(.22,.012,.13),'#fffdf6',2.4,7)}
function tick(dt){G.t+=dt;const prev=G.s;
 if(auto){let t=0;for(const p of props)if(!p.hit&&p.s>G.s+3&&p.s<G.s+60){if(p.gate){t=p.x;break}if(Math.abs(p.x-G.tx)<2.4)t=p.x>0?p.x-3.6:p.x+3.6}G.tx=clamp(t,-5.4,5.4);G.held=G.s>END-G.v*G.v/2/50-4}
 if(!G.stop){
  const hall=G.s>HALL+20;G.brake=lerp(G.brake,(G.held&&hall&&!G.air)?1:0,1-Math.exp(-dt*14));
  const cruise=G.s<60?46:70;if(!hall&&G.v<cruise)G.v+=dt*(G.t<.2?0:42);G.v-=dt*(hall?2.2:G.v>cruise?5:0)+G.brake*48*dt;
  if(G.v<=.05&&G.s>30){G.v=0;G.stop=.001}
  G.s+=G.v*dt;G.top=Math.max(G.top,G.v);
  if(hall)G.tx*=Math.exp(-dt*2.5);G.x=lerp(G.x,G.tx,1-Math.exp(-dt*9));
  // the big jump: gravity is chosen so that he always reaches the far side
  if(prev<RB&&G.s>=RB){const T0=(GAP+14-RB)/G.v;G.grav=2*(13+24*1)/(T0*T0)*1.0;G.vy=(-13+.5*G.grav*T0*T0)/T0;G.air=1;G.slow=.4;G.y=13;call('とんだ');hiss(now(),1.2,.5,500,2400)}
  if(G.air){G.vy-=G.grav*dt;G.y+=G.vy*dt;if(G.s>GAP&&G.y<=0){G.y=0;G.air=0;G.shake=.9;boom(V(G.x,0,-G.s),40,G.v*.8,['#8a8d90','#6d7073','#b9bcbc'],.5);for(let i=0;i<30;i++)smoke.add(V(G.x,.3,-G.s).add(rv(1)),V(R1(-8,8),R1(0,4),-G.v*.4),1.3,1.6,.8,.8,.78);taiko(now(),1.2);hiss(now(),.6,.7,300,120)}}else G.y=Math.max(0,floorY(G.s));
  for(const p of props){if(p.hit||p.s<prev-1||p.s>G.s+1.4)continue;if(p.s>=prev&&Math.abs(p.x-G.x)<p.hw+.55&&!G.air){p.hit=true;if(p.gate){G.v=Math.min(118,G.v+14);G.shake=.3;p.g.visible=false;G.slow=.55;osc(330,now(),.4,.25,'square',1320);hiss(now(),.6,.5,600,4000);cards(24);fin.fc.value.set('#fff');fin.fl.value=.35}
    else{G.yen+=p.cost;G.v*=p.car?.93:.985;G.shake=p.car?.7:.35;p.v=V((p.x-G.x)*4+R1(-4,4),R1(12,20)*(p.car?1.2:.8),-G.v*R1(.75,1.1));p.w=rv(6);const q=V(p.x,.8,-p.s);boom(q,p.car?26:18,G.v,p.car?['#dfe6ea','#1a1c20','#c8ccd0','#e8e8ea']:['#f4f2ec','#fff','#d8b487','#b98a55'],p.car?.45:.4);for(let i=0;i<26;i++)sparks.add(q,V(R1(-9,9),R1(2,12),-G.v*R1(.4,1)),R1(.3,.9),.14,2.6,1.5,.5);if(p.car){for(let i=0;i<16;i++)shards.add(q,V(R1(-8,8),R1(4,14),-G.v*R1(.5,1)),V(.4,.4,.4).multiplyScalar(R1(.4,1.2)),'#cfe8f4');G.slow=.5;call(pick(['すみません','失礼します','申し訳ない','通ります']))}taiko(now(),1);hiss(now(),.35,.8,p.car?900:1800,200)}}}
  if(!G.smash&&G.s>OFF){G.smash=true;glass.visible=false;G.yen+=3400000;G.shake=.8;G.slow=.3;for(let i=0;i<220;i++)shards.add(V(R1(-8,8),R1(.2,4.4),-OFF),V(R1(-6,6),R1(-1,8),-G.v*R1(.35,1.2)),V(1,1,1).multiplyScalar(R1(.25,1.1)),'#d8f0fa',3.2,16);hiss(now(),.9,1,6500,2200);osc(3100,now(),.5,.1,'triangle',1500);call('外回り')}
  for(const d of doors)if(!d.done&&G.s>d.s){d.done=true;d.g.visible=false;G.yen+=280000;G.shake=.42;for(let i=0;i<34;i++){const wd=Math.random()<.45;bits.add(V(G.x*.3+R1(-5,5),R1(.2,7),-d.s),V(R1(-7,7),R1(0,9),-G.v*R1(.3,1.1)),wd?V(.09,R1(.4,1.7),.07):V(R1(.3,.9),R1(.3,.9),.012),wd?'#6a3f1f':'#fffaf0',2.4,14)}hiss(now(),.16,.8,2600,700);taiko(now(),.8)}
  if(G.v>82&&!G.mach&&!hall){G.mach=true;call('音速突破');G.shake=1;fin.rp.value.set(.5,.42,0,.05);G.rip=0;taiko(now(),1.4);osc(60,now(),1.2,.6,'sine',28)}
  if(G.brake>.2&&G.v>2){const P=V(G.x,.12,-G.s);for(let i=0;i<(lite?7:12);i++){const k=R1(-1,1);sparks.add(P,V(k*G.v*.16,R1(1,8),-G.v*R1(.35,.95)),R1(.2,.7),R1(.06,.15),3.2,1.5+Math.random(),.35)}if(Math.random()<.8)smoke.add(P.clone().add(V(0,.2,.8)),V(R1(-2,2),R1(1,3),-G.v*.2),1.4,R1(.6,1.2),.72,.7,.66);G.shake=Math.max(G.shake,.12*G.brake*clamp(G.v/60))}
  if(!G.ko&&G.s>END+.05&&G.v>.4){G.kv=G.v;G.ko={v:V(R1(-3,3),18+G.v*.5,-G.v*1.1),t:0};G.shake=1.2;G.slow=.22;fin.fl.value=.8;fin.fc.value.set('#fff');boom(V(0,1.5,-END),50,G.v,['#8e1218','#e0b040','#0c0d11','#5a3418'],.7);G.yen+=50000000;call('あっ');taiko(now(),1.6);osc(300,now(),1.4,.3,'triangle',1800);G.stop=.001;G.v*=.25}
  if(G.s>END+7){G.s=END+7;G.v=0}}
 else{G.stop+=dt;G.brake*=Math.exp(-dt*5);if(G.v>0){G.v*=Math.exp(-dt*5);G.s=Math.min(END+7,G.s+G.v*dt)}if(G.stop>(G.ko?2.6:1.9)&&G.mode==='run')results()}
 if(G.ko){const k=G.ko;k.t+=dt;boss.position.addScaledVector(k.v,dt);boss.position.y=Math.min(boss.position.y,400);boss.rotation.x-=dt*9;boss.rotation.z+=dt*4;if(k.h&&k.t<4)for(let i=0;i<2;i++)smoke.add(boss.position.clone().add(rv(1)),rv(2),2.2,1.8,.95,.95,.95);if(boss.position.y>8.4&&!k.h){k.h=1;for(let i=0;i<60;i++)bits.add(V(R1(-2,2),8.6,boss.position.z),V(R1(-9,9),R1(-6,4),R1(-20,4)),V(R1(.2,1.4),.12,R1(.2,1)),pick(['#6d4522','#8a5a2e','#3c454c']),3);taiko(now(),1.3)}}
 for(const p of props)if(p.v){p.v.y-=20*dt;p.g.position.addScaledVector(p.v,dt);p.g.rotation.x+=p.w.x*dt;p.g.rotation.y+=p.w.y*dt;p.g.rotation.z+=p.w.z*dt;const f=fl(p.g.position);if(p.g.position.y<f&&p.v.y<0){p.g.position.y=f;p.v.y*=-.45;p.v.multiplyScalar(.75);p.w.multiplyScalar(.7)}if(p.g.position.z>-G.s+30)p.g.visible=false}
 if(G.v>40&&Math.random()<.35&&G.mode!=='home')cards(1);
 bits.step(dt,fl);shards.step(dt,fl);G.slow=lerp(G.slow,1,1-Math.exp(-dt*5));if(G.mode==='home'&&G.s>545)reset()}
/* 投稿用の1枚。上にやらかし、下に判定 */
const SYS='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",sans-serif';
function poster(){const c=shot(K,G.ko?{up:.06,wide:4}:{up:.17,wide:15}),x=c.getContext('2d'),W=c.width,H=c.height,g=(a,b,k)=>{const q=x.createLinearGradient(0,a,0,b);q.addColorStop(0,`rgba(8,6,10,${k})`);q.addColorStop(1,'rgba(8,6,10,0)');x.fillStyle=q;x.fillRect(0,Math.min(a,b),W,Math.abs(b-a))};
 g(0,400,.78);g(H,H-640,.93);x.textBaseline='alphabetic';x.textAlign='left';
 x.fillStyle='#e8161c';x.fillRect(56,58,212,58);x.fillStyle='#fff';x.font=`900 34px ${SYS}`;x.fillText('やらかし',94,99);
 const q=`「${bare()}」`;let z=64;do x.font=`900 ${z}px ${SYS}`;while(x.measureText(q).width>W-100&&--z>45);if(z<46)x.font=`900 62px ${SYS}`;wrap(x,q,W-100).forEach((l,i)=>x.fillText(l,i?60:38,196+i*80));
 const r=G.res,fit=(t,w,z)=>{do x.font=`${z}px ${F}`;while(x.measureText(t).width>w&&(z-=6)>40);return z};
 fit(r.t,W-112,214);x.lineJoin='round';x.strokeStyle='#e8161c';x.lineWidth=30;x.strokeText(r.t,52,H-306);x.fillStyle='#fff';x.fillText(r.t,52,H-306);
 x.font=`900 38px ${SYS}`;x.fillText(r.s,58,H-226);
 const st=[['靴まで',r.g],['最高時速',r.v],['弁償額',r.y]];let px=58;for(const [a,b] of st){x.font=`900 25px ${SYS}`;x.fillStyle='#ffd24a';x.fillText(a,px,H-160);x.font=`44px ${F}`;x.fillStyle='#fff';x.fillText(b,px,H-110);px+=Math.max(x.measureText(b).width,110)+52}
 x.font=`30px ${F}`;x.fillStyle='#fff';x.fillText('超音速土下座',58,H-44);x.textAlign='right';x.font=`700 25px ${SYS}`;x.fillStyle='#ffffffcc';x.fillText('shoujiki-panman.github.io/baka-games/dogeza',W-56,H-44);return c}
const said=()=>{const r=G.res;return `「${bare()}」を、時速${r.v.replace('km/h','')}kmの土下座で謝りました。\n${G.ko?'社長の靴を越えて':`社長の靴まで${r.g}で`}、判定は「${r.t}」。${r.win?`\n友だちの${len(rival)}に勝ちました。`:''}${G.ko?'':'\nもっと近づけますか？'}\n#超音速土下座`};
const ready=shareButtons($('sh'),$('xp'),()=>({canvas:G.card,text:said(),url:'https://shoujiki-panman.github.io/baka-games/dogeza/'+(q=>q?'?'+q:'')([mine&&'y='+encodeURIComponent(mine),!G.ko&&'b='+G.res.cm].filter(Boolean).join('&')),name:'dogeza'}));
function results(){G.mode='over';const gap=END-G.s,cm=Math.round(gap*100);let t,s;if(G.ko&&G.kv<16){t='惜しい出禁';s='あと少しで、許されていた。'}else if(G.ko){t='出禁';s='社長は、今も上昇している。'}else if(gap<.06){t='昇進';s='近すぎる土下座に、社長が泣いた。'}else if(gap<2&&G.yen>=3.5e7){t='許すが払え';s='土下座は満点。請求書は別。'}else if(gap<.35){t='許された';s='靴の艶に、自分の顔が映った。'}else if(gap<2){t='契約継続';s='近い。近すぎて、少し引かれた。'}else if(gap<8){t='保留';s='誠意は届いた。声は届かなかった。'}else if(gap<40){t='却下';s='社長「誰か、あそこで倒れてるぞ」'}else{t='気づかれない';s='遠すぎて、誰も見ていなかった。'}
 G.res={t,g:G.ko?'越えた':len(cm),cm,win:rival!==null&&!G.ko&&cm<rival,v:`${Math.round(G.top*12.6)}km/h`,y:G.yen.toLocaleString('ja-JP')+'円',s};G.card=poster();ready();$('ow').textContent=`「${bare()}」の件`;$('ot').textContent=t;$('os').textContent=s;$('o1').textContent=G.res.g;$('o2').textContent=G.res.v;$('o3').textContent=G.res.y;
 const old=best,up=!G.ko&&(old===null||cm<old);if(up){best=cm;try{localStorage.setItem('dogeza-best',cm)}catch{}}
 $('rec').textContent=rival!==null?(G.res.win?`友だちの${len(rival)}に勝った`:!G.ko&&cm===rival?`友だちと同じ${len(rival)}`:`友だちの${len(rival)}に負けた`):up?(old===null?'最初の記録':`自己ベスト更新（前は${len(old)}）`):best!==null?`自己ベストは${len(best)}`:'';
 show('over');hint('');if(!G.ko&&gap<2){[5,7,9].forEach((n,i)=>pluck(n,now()+i*.12,.6))}else osc(200,now(),.7,.2,'sawtooth',90)}
function frame(rdt){const dt=rdt*G.slow;K.uT.value+=rdt;tick(dt);
 me.position.set(G.x,G.y,-G.s);const slope=G.air?clamp(G.vy/60,-.35,.35):G.s>RA&&G.s<RB?.24:0;man.rotation.x=lerp(man.rotation.x,slope+(G.air?Math.sin(G.t*2)*.05:0),.2);man.rotation.y=lerp(man.rotation.y,-(G.tx-G.x)*.09+(G.air?G.t*0:0),.2);man.rotation.z=(G.tx-G.x)*-.06+(G.v>5&&!G.air?Math.sin(G.t*60)*.008:0);me.position.y+=G.v>5&&!G.air?Math.abs(Math.sin(G.t*47))*.015:0;
 {const p=tie.geometry.attributes.position,k=clamp(G.v/50);for(let i=0;i<p.count;i++){const j=i>>1,t=j/14,sd=i%2?1:-1;p.setXYZ(i,sd*.05*(1+.5*t)*(t>.93?.3:1)+Math.sin(t*7-G.t*26)*.08*t*k,.06+t*.42*k+Math.sin(t*9-G.t*30)*.06*t*k,-.06+t*(.25+.95*k))}p.needsUpdate=true;tie.geometry.computeVertexNormals()}
 cone.position.set(G.x,G.y+.7,-G.s-.1);cone.rotation.x=hp*-1+Math.PI;cone.rotation.set(-hp,0,0);cone.material.uniforms.a.value=lerp(cone.material.uniforms.a.value,G.v>82&&G.s<HALL?.8:0,.08);cone.visible=cone.material.uniforms.a.value>.01;
 // camera
 const hall=G.s>HALL,sp=clamp((G.v-20)/80);let p=V(G.x*.55,G.y+2.35+(G.air?1.4:0),-G.s+7.2-sp*.9),l=V(G.x*.45,G.y+1.25-(G.air?1.6:0),-G.s-9);
 if(G.mode==='home'){p=V(3.4,1.5,-G.s-3.6);l=V(0,.9,-G.s+.9)}
 if(hall&&G.v<34&&!G.ko&&G.mode!=='home'){const k=ss(34,6,G.v);p.lerp(V(2.6,.95,-G.s+3.6),k);l.lerp(V(0,1.3,-G.s-3.5),k)}
 if(G.stop&&!G.ko){const g=END-G.s;if(g<9){p=V(3.1+g*.35,.75,-(G.s+g*.5)+1.2);l=V(0,.8,-(G.s+g*.5)-.3)}}
 if(G.ko){if(G.ko.h){if(!G.ko.c)snap=G.ko.c=true;p=V(16,19,-END+30);l=boss.position.clone();l.y=Math.min(l.y,70)*.8+6;l.z=Math.max(l.z,-END-60)}else{p=V(4.5,2,-END+8);l=boss.position.clone().add(V(0,2,0))}}
 const kk=G.stop?1-Math.exp(-rdt*4):1-Math.exp(-dt*22);if(snap){cp.copy(p);cl.copy(l);snap=false}else{const dz=-(G.s-(G.ps??G.s));cp.z+=G.stop?0:dz;cl.z+=G.stop?0:dz;cp.lerp(p,kk);cl.lerp(l,kk)}G.ps=G.s;
 cam.position.copy(cp);if(G.shake>.003&&!calm)cam.position.add(rv(G.shake*.2));G.shake*=Math.exp(-rdt*6);cam.up.set(calm?0:(G.tx-G.x)*.03,1,0);cam.lookAt(cl);cam.fov=lerp(cam.fov,(G.mode==='home'?K.fov-14:K.fov)+(calm?0:sp*24)*(G.stop?0:1)-(G.stop?16:0),1-Math.exp(-rdt*5));cam.updateProjectionMatrix();
 fin.sp.value=lerp(fin.sp.value,calm||G.stop?0:.1+sp*1.15,.12);fin.fl.value*=Math.exp(-rdt*7);if(G.rip!==undefined){G.rip+=rdt*1.6;fin.rp.value.z=G.rip;fin.rp.value.w=.05*Math.exp(-G.rip*1.6)}
 const inn=G.ko?.h?0:G.s<OFF?1:G.s>HALL+8?1:0;sun.intensity=lerp(sun.intensity,inn?(G.s>HALL?1.3:1.0):4.2,.12);hemi.intensity=lerp(hemi.intensity,inn?(G.s>HALL?1.7:1.6):.9,.12);hemi.color.set(G.s>HALL?'#ffe2b0':'#cfe6ff');fin.ex.value=lerp(fin.ex.value,inn?1.0:.82,.08);sun.castShadow=true;
 sun.target.position.set(0,0,-G.s-8);sun.position.copy(sun.target.position).addScaledVector(inn?V(.3,.9,.35):DAY.dir.clone().normalize(),70);if(inn){sun.position.y=G.s>HALL?8:4.2;sun.position.x=2;sun.position.z=-G.s+4}K.dome.position.copy(cam.position);
 sparks.step(dt,cam,K.H*K.dpr);smoke.step(dt,cam,K.H*K.dpr);
 if(wind){const t=now();wind.g.setTargetAtTime(G.mode==='run'?clamp(G.v/110)*.42:.02,t,.05);wind.f.setTargetAtTime(300+G.v*16,t,.05);screech.g.setTargetAtTime(G.brake*clamp(G.v/30)*.32,t,.03);screech.f.setTargetAtTime(900+G.v*22,t,.03)}
 if(G.mode==='run'){const a=String(Math.round(G.v*12.6));if($('v').firstChild.data!==a)$('v').firstChild.data=a;const g=Math.max(0,END-G.s);$('d').firstChild.data=g<100?g.toFixed(1):String(Math.round(g));$('y').textContent='弁償 '+G.yen.toLocaleString('ja-JP')+'円';
  hint(G.stop?'':G.s<130?'左右になぞって曲がる':G.s<OFF+110&&G.s>OFF?'赤い言葉をくぐると加速':G.s>HALL+20&&!G.held&&G.s>END-330?'長押しで、おでこブレーキ':'');
  if(Snd.m&&Snd.A.state==='running'&&!G.stop){const st=60/(150+sp*40)/4;if(bt<now()-.5)bt=now();while(bt<now()+.12){const b=beat%16;if(b%4===0)taiko(bt,.5);if(b%4===2)hiss(bt,.04,.2,7000);const R=[0,-1,0,3,-1,5,-1,3,0,-1,0,3,5,-1,6,7][b];if(R>=0)pluck(R+(beat%64>31?2:0),bt,.38);beat++;bt+=st}}}}
function start(){audio();wind??=drone(600,.7);screech??=drone(1800,7);reset();auto=false;G.mode='run';beat=0;show('hud');hint('');call('誠に');hiss(now(),.5,.4,300,1800)}
$('go').onclick=start;$('re').onclick=()=>{newWhy();start()};
const cv=$('c');let id=null,px=0;cv.addEventListener('pointerdown',e=>{id=e.pointerId;cv.setPointerCapture(id);px=e.clientX;G.held=true});cv.addEventListener('pointermove',e=>{if(e.pointerId!==id||G.mode!=='run'||G.s>HALL+20)return;G.tx=clamp(G.tx+(e.clientX-px)/Math.min(K.W,520)*15,-5.6,5.6);px=e.clientX});const rel=e=>{if(e.pointerId===id){id=null;G.held=false}};cv.addEventListener('pointerup',rel);cv.addEventListener('pointercancel',rel);
const key={};addEventListener('keydown',e=>{if(G.mode!=='run'||!['ArrowLeft','ArrowRight',' ','ArrowDown'].includes(e.key))return;e.preventDefault();key[e.key]=1;if(e.key===' '||e.key==='ArrowDown')G.held=true});addEventListener('keyup',e=>{key[e.key]=0;if(e.key===' '||e.key==='ArrowDown')G.held=false});
newWhy();reset();await K.warm();document.body.classList.add('ready');$('go').disabled=false;$('go').textContent='謝りに行く';
K.loop(d=>{if(G.mode==='run'){if(key.ArrowLeft)G.tx=clamp(G.tx-d*16,-5.6,5.6);if(key.ArrowRight)G.tx=clamp(G.tx+d*16,-5.6,5.6)}frame(d)});
window.game={G,K,f:frame,stop:()=>K.go=false,start:()=>{start();auto=true},auto:b=>auto=b,run:(n,d=1/60)=>{for(let i=0;i<n;i++)frame(d);K.comp.render()},warp:(s,v)=>{G.s=s;G.ps=s;G.v=v;G.t=9;snap=true;G.smash=s>OFF;for(const p of props)if(p.s<s)p.hit=true,p.g.visible=false;for(const d of doors)if(d.s<s){d.done=true;d.g.visible=false}if(G.smash)glass.visible=false}};
