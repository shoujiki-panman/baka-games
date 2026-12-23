// 地中：Blenderで掘った巣。幼虫の部屋と女王の部屋
import{THREE,R,V,clamp,lerp,mesh,inst,Bits,dust}from'./core.js';
import{A,geo,pbr,Ants}from'./assets.js';
export function makeNest(){
 const S=new THREE.Scene();S.background=new THREE.Color('#020100');S.fog=new THREE.Fog('#050201',10,34);S.environment=A.env;S.environmentIntensity=.07;const clk={value:0};
 const m=new THREE.MeshStandardMaterial({roughness:.95});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{sc:{value:A.soil_c},sn:{value:A.soil_n}});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ao;varying float vA;varying vec3 wP,wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=ao;wP=position;wN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D sc,sn;varying float vA;varying vec3 wP,wN;').replace('#include <map_fragment>','vec3 bw=pow(abs(normalize(wN)),vec3(5.));bw/=bw.x+bw.y+bw.z;vec2 ux=wP.zy/9.,uy=wP.xz/9.,uz=wP.xy/9.;vec3 tc=texture2D(sc,ux).rgb*bw.x+texture2D(sc,uy).rgb*bw.y+texture2D(sc,uz).rgb*bw.z;diffuseColor.rgb=tc*vec3(1.12,1.0,.88)*mix(.25,1.,vA*vA);').replace('#include <normal_fragment_maps>','vec3 nx=texture2D(sn,ux).xyz*2.-1.,ny=texture2D(sn,uy).xyz*2.-1.,nz=texture2D(sn,uz).xyz*2.-1.;vec3 gn=normalize(wN);nx=vec3(nx.xy*1.5+gn.zy,abs(nx.z)*gn.x);ny=vec3(ny.xy*1.5+gn.xz,abs(ny.z)*gn.y);nz=vec3(nz.xy*1.5+gn.xy,abs(nz.z)*gn.z);vec3 wn=normalize(nx.zyx*bw.x+ny.xzy*bw.y+nz.xyz*bw.z);normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')};
 const wall=mesh(geo('nest'),m,null,S);wall.castShadow=false;wall.frustumCulled=false;
 const key=new THREE.SpotLight('#ffe2c4',120,30,1.15,.9,1.7);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.002;key.shadow.normalBias=.06;key.shadow.camera.near=.4;S.add(key,key.target);
 const fill=new THREE.PointLight('#ffc79a',9,16,1.9);S.add(fill);
 const hole=new THREE.SpotLight('#ffeccb',900,26,.6,.8,1.6);hole.position.set(0,9,7);hole.target.position.set(.3,-6,-4);S.add(hole,hole.target);
 const room=new THREE.PointLight('#ffd9b0',0,26,1.6);S.add(room);
 const P=A.nest.path.map(p=>V(...p)),L=[0];for(let i=1;i<P.length;i++)L[i]=L[i-1]+P[i].distanceTo(P[i-1]);
 const at=(s,o=V())=>{s=clamp(s,0,L.at(-1));let i=1;while(i<L.length-1&&L[i]<s)i++;return o.lerpVectors(P[i-1],P[i],(s-L[i-1])/(L[i]-L[i-1]))};
 const near=(x,z)=>{let b=1e9,k=0;P.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.z-z);if(d<b){b=d;k=i}});return L[k]};
 const fl=(n,x,z)=>{const r=A.nest.rooms[n],u=((x-r.c[0])/r.R+1)/2*(r.n-1),v=((z-r.c[2])/r.R+1)/2*(r.n-1),q=(i,j)=>r.h[clamp(j,0,r.n-1)*r.n+clamp(i,0,r.n-1)],i=Math.floor(u),j=Math.floor(v),a=[q(i,j),q(i+1,j),q(i,j+1),q(i+1,j+1)];if(a.some(t=>t==null))return a.find(t=>t!=null)??null;const f=u-i,g=v-j;return lerp(lerp(a[0],a[1],f),lerp(a[2],a[3],f),g)};
 // 幼虫・卵・まゆ
 const lm=pbr('brood',{color:'#cbbca2',emissive:'#c98a48',emissiveIntensity:.035,emissiveMap:A.brood_c}),beg=new THREE.InstancedBufferAttribute(new Float32Array(70),1),lg=geo('brood',0);lg.setAttribute('beg',beg);
 lm.onBeforeCompile=s=>{s.uniforms.ct=clk;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float ct;attribute float beg;').replace('#include <begin_vertex>','vec3 transformed=position;float hx=smoothstep(-.2,1.6,position.x),li=float(gl_InstanceID);float w=sin(ct*(1.3+beg*4.)+li*1.9);transformed.y+=hx*hx*(beg*(.5+.24*w)+.05*w);transformed.x-=hx*beg*.35;transformed.z+=hx*hx*(.10+beg*.28)*sin(ct*(.9+beg*2.6)+li*2.7);transformed*=1.+.012*sin(ct*2.+li);')};
 const larv=inst(lg,lm,70,S),egg=inst(new THREE.SphereGeometry(1,18,14).scale(.62,.36,.36),new THREE.MeshPhysicalMaterial({color:'#fff3dc',roughness:.22,emissive:'#c99a62',emissiveIntensity:.10,clearcoat:.6,clearcoatRoughness:.2}),110,S),coco=inst(geo('brood',3),pbr('brood'),40,S);
 const o=new THREE.Object3D(),set=(im,x,y,z,s,a,b,c)=>{o.position.set(x,y,z);o.rotation.set(a,b,c,'YXZ');o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(im.count++,o.matrix)};
 const sN=near(-19,-24.8),stopN=at(sN),B=[];
 const clear=(x,z)=>P.reduce((m,p)=>Math.min(m,Math.hypot(p.x-x,p.z-z)),99); // 通り道からの距離
 // 目の前の4匹は「おなかがすいた」と体をのばす
 const front=[[-22.4,-28.3,.95],[-21.9,-21.9,1.05],[-25.1,-29.3,.95],[-24.7,-21.7,1]];
 for(const[x,z,s]of front){const y=fl('nur',x,z);set(larv,x,y+.30*s,z,s,0,Math.atan2(-(stopN.z-z),stopN.x-x)+R(-.3,.3),0);B.push({p:V(x,y,z),s,beg:0,fed:false,i:larv.count-1})}
 for(let i=0;i<54;i++){let x,z,y,k=0;do{const a=R(2.2,4.9),r=2.2+Math.sqrt(R())*5.6;x=-26.4+Math.cos(a)*r*.9;z=-25+Math.sin(a)*r;y=fl('nur',x,z);k++}while((y==null||clear(x,z)<2.5||front.some(f=>Math.hypot(f[0]-x,f[1]-z)<1.7))&&k<60);if(y==null||clear(x,z)<2.5)continue;const s=R(.45,.95);set(larv,x,y+.3*s+(i%3===0?R(.2,.7):0),z,s,R(-.3,.3),R(6.28),R(-.25,.25));B.push({p:V(x,y,z),s,beg:0,i:larv.count-1,amb:R(9)})}
 for(let i=0;i<90;i++){const a=R(6.283),r=Math.sqrt(R())*1.9,x=-21.6+Math.cos(a)*r*.9,z=-31.4+Math.sin(a)*r*.7,y=fl('nur',x,z);if(y!=null)set(egg,x,y+.22+R()*Math.max(0,1.5-r*.7),z,R(.5,.62),R(-.5,.5),R(6.28),R(-.5,.5))}
 for(let i=0;i<32;i++){const x=-27+R(-2.6,2.6),z=-18.9+R(-1.2,1.4),y=fl('nur',x,z);if(y!=null&&clear(x,z)>2.6)set(coco,x,y+.45+(i%3)*.55,z,R(1.05,1.3),R(-.2,.2),R(-.6,.6)+(i%2?3.14:0),R(-.2,.2))}
 beg.array.fill(0);
 // 女王
 const QP=V(-59.5,0,-39.6);QP.y=fl('que',QP.x,QP.z);const sQ=near(-49.6,-36.7),Qs=1.72;const qf=at(sQ).clone().sub(QP).setY(0).normalize();
 const queen=new Ants(S,'queen',1,clk),sis=new Ants(S,'ant_lo',60,clk),UP=V(0,1,0);
 const side=V(-qf.z,0,qf.x),court=[];for(let i=0;i<13;i++){const a=.62+i/12*5.05,ex=5.6,ez=3.9,d=qf.clone().multiplyScalar(Math.cos(a)*ex-2.6).addScaledVector(side,Math.sin(a)*ez),p=QP.clone().add(d),y=fl('que',p.x,p.z);if(y==null)continue;p.y=y;if(Math.abs(a-3.14)<.62||a>1.7&&a<2.9&&i%2)continue;const c=QP.clone().addScaledVector(qf,Math.cos(a)*2.4-2.4).sub(p).setY(0).normalize();court.push({p,f:c,w:R(9)})}
 // 横へ回って腹の先まで見に行く道
 const tour=[at(sQ).clone()];for(let i=1;i<=16;i++){const a=i/16*2.35,p=QP.clone().addScaledVector(qf,Math.cos(a)*9.2-2.0).addScaledVector(side,Math.sin(a)*6.7),y=fl('que',p.x,p.z);p.y=y==null?tour.at(-1).y:y;tour.push(p)}
 const tip=QP.clone().addScaledVector(qf,-4.15*Qs);tip.y+=.95*Qs;
 const qegg=mesh(new THREE.SphereGeometry(1,24,18).scale(.40,.40,.70),egg.material,null,S);qegg.visible=false;
 // 部屋で働く妹たち
 const nurse=[[-20.6,-29.4],[-25,-27.6],[-28.6,-23],[-22.4,-19.8],[-29.8,-27.4],[-26.2,-32.2]].map(([x,z],i)=>({x,z,y:fl('nur',x,z),a:R(6.28),t:R(9),i})).filter(n=>n.y!=null);
 // すれちがう妹たち（天井や壁も歩く）
 const pass=[];for(let i=0;i<16;i++)pass.push({s:14+i*9.5+R(4),dir:i%3?-1:1,sp:R(3.2,5),an:[2.2,-2.0,3.0,1.6,-1.5,-2.7][i%6]+R(-.2,.2)});
 const t1=V(),t2=V(),t3=V(),t4=V(),motes=dust(S,70,'#ffcf9a',.055,8);
 const tubeR=(s,an)=>{at(s,t1);at(s+.8,t2);t2.sub(t1).normalize();t3.crossVectors(t2,UP).normalize();t4.crossVectors(t3,t2).normalize();const c=t1.addScaledVector(t4,2.45),n=t4.clone().multiplyScalar(-Math.cos(an)).addScaledVector(t3,Math.sin(an));return{p:c.clone().addScaledVector(n,2.35),n:n.negate(),f:t2.clone()}};
 return{scene:S,at,near,len:L.at(-1),sN,sQ,tour,B,beg,QP,qf,Qs,tip,qegg,key,fill,room,clk,guest:null,egg,
  update(dt,cam,sense){clk.value+=dt;const f=V(0,0,-1).applyQuaternion(cam.quaternion),r=V(1,0,0).applyQuaternion(cam.quaternion);
   key.position.copy(cam.position).addScaledVector(r,-1.3).addScaledVector(UP,1.0).addScaledVector(f,-.3);key.target.position.copy(cam.position).addScaledVector(f,9).addScaledVector(UP,-2.2);fill.position.copy(cam.position).addScaledVector(f,1.6).addScaledVector(UP,-.25);const b=.92+.08*Math.sin(clk.value*2.1);key.intensity=120*sense*b;fill.intensity=8*sense;motes(dt,cam.position);
   for(const l of B){const t=l.want?1:l.amb!==undefined?Math.max(0,Math.sin(clk.value*.5+l.amb*2)-.72)*2.2:0;l.beg+=(t-l.beg)*Math.min(1,dt*3);beg.array[l.i]=l.beg}beg.needsUpdate=true;
   sis.clear();const cs=this.camS??0;
   for(const a of pass){a.s+=a.dir*a.sp*dt;const lo=6,hi=sQ-6;if(a.s<lo){a.s=hi}if(a.s>hi)a.s=lo;const q=tubeR(a.s,a.an);if(Math.abs(a.s-sN)<11||q.p.distanceTo(cam.position)>24||q.p.distanceTo(cam.position)<2.6)continue;sis.put(q.p,q.f.multiplyScalar(a.dir),q.n,.7,1)}
   for(const n of nurse){n.t+=dt;const w=Math.sin(n.t*.4+n.i)>.5?1:0;n.a+=Math.sin(n.t*.7+n.i*2)*dt*(.25+w*.8);if(w){const x=n.x+Math.cos(n.a)*dt*.8,z=n.z-Math.sin(n.a)*dt*.8,y=fl('nur',x,z);if(y!=null&&Math.hypot(x-stopN.x,z-stopN.z)>4){n.x=x;n.z=z;n.y=lerp(n.y,y,.2)}else n.a+=dt*4}sis.put(t1.set(n.x,n.y+.05,n.z),t2.set(Math.cos(n.a),0,-Math.sin(n.a)),UP,.72,w)}
   for(const c of court){const k=Math.sin(clk.value*1.1+c.w);sis.put(t1.copy(c.p).addScaledVector(c.f,k*.12),t2.copy(c.f),UP,.72,k>.8?.5:0)}
   if(this.guest)sis.put(this.guest.p,this.guest.f,this.guest.u,.76,this.guest.mv);sis.done();
   queen.clear();queen.put(t1.copy(QP).setY(QP.y+.04+.03*Math.sin(clk.value*1.3)),qf,UP,Qs,0);queen.done()}}}
