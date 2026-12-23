// A crowd: one skeleton, instanced limb by limb, posed by seventeen numbers. Optionally mirrored for a polished floor.
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {T,V,ss,pick,mat,sph,cyl,caps,lathe} from './kit.js';
export function people(scene,N,mirror){const rb=(w,h,d,r=.05)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),hp=Math.PI/2,c1=new T.Color();
/* ---------- people: one skeleton, instanced by limb, posed by numbers ---------- */
const merge=l=>{const p=[],n=[],ix=[];let o=0;for(const g of l){p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);const a=g.index?Array.from(g.index.array):[...Array(g.attributes.position.count).keys()];for(const i of a)ix.push(i+o);o+=g.attributes.position.count}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(ix);return g},tr=(g,x,y,z,s,rx=0)=>{if(s)g.scale(...s);if(rx)g.rotateX(rx);g.translate(x,y,z);return g};
const cg=(r,l,down=1)=>{const g=caps(r,l);g.translate(0,-l/2*down,0);return g};
const PG={torso:merge([lathe([[0,0],[.2,0],[.235,.08],[.225,.25],[.27,.5],[.25,.62],[.13,.7],[0,.71]],22)]),shirt:merge([(()=>{const s=new T.Shape();s.moveTo(-.1,.36);s.lineTo(.1,.36);s.lineTo(.015,0);s.lineTo(-.015,0);const g=new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false});g.deleteAttribute('uv');g.rotateX(-.1);g.translate(0,.32,.262);return g})()]),tie:merge([tr(rb(.055,.30,.02,.01),0,.50,.275,null,-.1)]),neck:tr(cyl(.075,.085,.14,14),0,.74,0),head:merge([tr(sph(.2,24),0,.18,0,[.93,1.1,.98]),tr(sph(.035,8),0,.15,.2),...[-1,1].map(k=>tr(sph(.045,8),k*.19,.17,-.01,[.5,1,.8]))]),hair:merge([(()=>{const g=new T.SphereGeometry(.215,22,14,0,6.3,0,1.62);g.rotateX(-.42);g.scale(.96,1.08,1.02);g.translate(0,.205,-.012);return g})()]),eye:merge([-1,1].flatMap(k=>[tr(sph(.021,8),k*.075,.185,.183,[1,1.4,.6]),tr(rb(.07,.014,.02,.004),k*.076,.245,.187)])),ua:cg(.07,.25),la:cg(.058,.22),hand:tr(sph(.062,12),0,-.29,.01,[.8,1.15,.6]),ul:cg(.098,.32),ll:cg(.075,.34),shoe:merge([tr(rb(.14,.1,.3,.045),0,-.42,.06)])};
const part=(g,m)=>{const I=new T.InstancedMesh(g,m,N);I.frustumCulled=false;I.castShadow=I.receiveShadow=true;I.instanceMatrix.setUsage(T.DynamicDrawUsage);for(let i=0;i<N;i++)I.setColorAt(i,c1.set('#fff'));scene.add(I);if(mirror){const J=new T.InstancedMesh(g,m,N);J.instanceMatrix=I.instanceMatrix;J.instanceColor=I.instanceColor;J.frustumCulled=false;J.castShadow=J.receiveShadow=false;mirror.add(J)}return I},su=()=>mat('#fff',.8,{sheen:.5}),sk=()=>mat('#fff',.55,{sheen:.3});
const Pt={torso:part(PG.torso,su()),shirt:part(PG.shirt,mat('#fff',.7)),tie:part(PG.tie,mat('#fff',.5)),neck:part(PG.neck,sk()),head:part(PG.head,sk()),hair:part(PG.hair,mat('#fff',.45)),eye:part(PG.eye,mat('#16100c',.4)),ual:part(PG.ua,su()),uar:part(PG.ua,su()),lal:part(PG.la,su()),lar:part(PG.la,su()),hl:part(PG.hand,sk()),hr:part(PG.hand,sk()),ull:part(PG.ul,su()),ulr:part(PG.ul,su()),lll:part(PG.ll,su()),llr:part(PG.ll,su()),sl:part(PG.shoe,mat('#fff',.25)),sr:part(PG.shoe,mat('#fff',.25))};
// angles: 0 torso pitch,1 torso yaw,2 torso roll,3 head pitch,4 head yaw, 5-7 left arm (pitch,out,elbow), 8-10 right arm, 11-12 left leg (hip,knee), 13-14 right leg, 15 drop, 16 lying
const Ps={
 idle:(t,p)=>[.02,Math.sin(t*.6+p)*.05,0,.03,Math.sin(t*.5+p*3)*.25,.05,.12,-.15,.05,.12,-.15,0,0,0,0,0,0],
 walk:(t,p)=>{const s=Math.sin(t*8.2+p),c=Math.cos(t*8.2+p);return[.06,s*.09,0,0,0,s*.55,.1,-.35-Math.max(0,-s)*.3,-s*.55,.1,-.35-Math.max(0,s)*.3,-s*.58,Math.max(0,c)*.85,s*.58,Math.max(0,-c)*.85,Math.abs(c)*.03,0]},
 type:(t,p)=>[.1,0,0,.12,Math.sin(t*.7+p)*.12,-.72+Math.sin(t*19+p)*.05,.1,-.95,-.72+Math.sin(t*23+p*2)*.05,.1,-.95,-1.5,1.5,-1.5,1.5,.36,0],
 copy:(t,p)=>[.16,0,0,.25,0,-.5,.15,-.7,-.95+Math.max(0,Math.sin(t*3+p))*.25,.1,-.3,0,0,0,0,0,0],
 water:(t,p)=>[-.05,0,0,-.18+Math.sin(t*2)*.1,0,.05,.1,-.2,-1.0,.15,-1.75,0,0,0,0,0,0],
 bow:(t)=>[.95,0,0,.3,0,0,.06,0,0,.06,0,0,0,0,0,0,0],
 sumaho:(t,p)=>[.1,0,.06,.5,0,.1,.1,-.2,-.72,.0,-1.55+Math.sin(t*9)*.05,0,0,.1,.12,0,0],
 neru:(t)=>[0,0,0,0,.5,2.7,.35,-.6,.2,.3,-.2,0,.05,-.5,1.0,0,1],
 ramen:(t)=>[.28,0,0,.42+Math.sin(t*7)*.14,0,-.85,.1,-1.05,-.95+Math.sin(t*7)*.28,.05,-1.35,-1.5,1.5,-1.5,1.5,.36,0],
 dance:(t)=>{const s=Math.sin(t*7),c=Math.cos(t*7);return[-.05,s*.5,s*.16,0,-s*.5,-2.5+s*.5,.35,-.6+c*.5,-2.5-s*.5,.35,-.6-c*.5,-Math.max(0,s)*.9,Math.max(0,s)*1.3,-Math.max(0,-s)*.9,Math.max(0,-s)*1.3,.02,0]},
 golf:(t)=>{const k=(t*.75)%1,a=k<.55?ss(0,.5,k):1-ss(.55,.68,k)*2;return[.38,-a*1.0,0,.25,a*.8,-.55-a*.9,-.25+a*.6,-.1,-.55-a*.9,-.25+a*.1,-.1-a*.8,-.12,.25,-.12,.25,.04,0]},
 point:(t)=>[-.02,.2,0,0,-.1,.1,.2,-.2,-1.55,-.05,0,0,0,0,0,0,0],
 shock:(t)=>[-.2,0,0,-.2,0,-2.6,.5,-.3+Math.sin(t*30)*.2,-2.6,.5,-.3-Math.sin(t*30)*.2,-.2,.3,.2,.3,0,0]};
const SLACK=['sumaho','neru','ramen','dance','golf'],SN={sumaho:'スマホ',neru:'床で寝る',ramen:'ラーメン',dance:'ダンス',golf:'素振り'};
const M=()=>new T.Matrix4(),A=M(),B=M(),C=M(),E=M(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),one=V(1,1,1),pv=V(),Z0=M().makeScale(0,0,0);const rot=(m,x,y,z,rx,ry,rz)=>m.compose(pv.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one);
const draw=(i,w)=>{const a=w.a,s=w.s;if(w.gone){for(const k in Pt)Pt[k].setMatrixAt(i,Z0);return}const L=a[16];
 if(w.M)A.copy(w.M);else A.compose(pv.set(w.x,(w.y||0)+(.80-a[15])*s*(1-L)+.17*L*s,w.z),q.setFromEuler(e.set(-hp*L+(w.tum||0),w.ry,(w.tum||0)*.6)),V(s,s,s));
 rot(C,0,0,0,a[0]*(1-L),a[1],a[2]);B.multiplyMatrices(A,C);for(const k of ['torso','shirt','tie','neck'])Pt[k].setMatrixAt(i,B);rot(C,0,.78,0,a[3],a[4],0);w.hm.multiplyMatrices(B,C);for(const k of ['head','eye'])Pt[k].setMatrixAt(i,w.hm);Pt.hair.setMatrixAt(i,w.bald?Z0:w.hm);
 for(const [k,x,o,u,l,h] of [[-1,-.29,5,'ual','lal','hl'],[1,.29,8,'uar','lar','hr']]){rot(C,x,.58,0,a[o],0,k*a[o+1]);E.multiplyMatrices(B,C);Pt[u].setMatrixAt(i,E);rot(C,0,-.27,0,a[o+2],0,0);E.multiply(C);Pt[l].setMatrixAt(i,E);Pt[h].setMatrixAt(i,E);if(k===1)w.rh.copy(E);else if(w.lh)w.lh.copy(E)}
 for(const [x,o,u,l,h] of [[-.115,11,'ull','lll','sl'],[.115,13,'ulr','llr','sr']]){rot(C,x,.02,0,a[o],0,0);E.multiplyMatrices(A,C);Pt[u].setMatrixAt(i,E);rot(C,0,-.36,0,a[o+1],0,0);E.multiply(C);Pt[l].setMatrixAt(i,E);Pt[h].setMatrixAt(i,E)}};
const SUIT=['#232a3a','#2c2c32','#343c4e','#3e3a38'],HAIR=['#17100d','#241712','#3a261a','#6a6460'],SKIN=['#f0b890','#e6a880','#f6caa8','#d89a70'],TIE=['#b8242a','#2a5a9a','#3a7a5a','#c89a2a','#6a3a7a'];
const col=(i,o)=>{for(const k of ['torso','ual','uar','lal','lar'])Pt[k].setColorAt(i,c1.set(o.suit));for(const k of ['ull','ulr','lll','llr'])Pt[k].setColorAt(i,c1.set(o.pants||o.suit));for(const k of ['neck','head','hl','hr'])Pt[k].setColorAt(i,c1.set(o.skin));Pt.hair.setColorAt(i,c1.set(o.hair));Pt.tie.setColorAt(i,c1.set(o.tie));Pt.shirt.setColorAt(i,c1.set('#f8f8f6'));for(const k of ['sl','sr'])Pt[k].setColorAt(i,c1.set('#15110f'))};

return{Ps,Pt,draw,col,SUIT,HAIR,SKIN,TIE,flush(){for(const k in Pt)Pt[k].instanceMatrix.needsUpdate=true},colors(){for(const k in Pt)Pt[k].instanceColor.needsUpdate=true}}}
