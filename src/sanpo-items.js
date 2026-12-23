// Everything in the way. Only two of them are to be avoided.
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {T,R1,pick,tex} from './kit.js';
import {PROPS} from './sanpo-props.js';
import {Photo} from './sanpo-photo.js';
import {card,solid} from './sanpo-act.js';
const F='"Yusei Magic","Noto Sans CJK JP",sans-serif',hp=Math.PI/2;
const CARD=tex(512,256,(x,w,h)=>{for(const o of [0,256]){x.fillStyle='#a9835a';x.fillRect(o,0,256,256);for(let i=0;i<256;i+=3){x.fillStyle=`rgba(${Math.random()<.5?'80,54,30':'206,170,124'},.10)`;x.fillRect(o,i,256,2)}for(let i=0;i<110;i++){x.fillStyle=`rgba(60,40,22,${R1(.03,.12)})`;x.beginPath();x.ellipse(o+R1(256),R1(256),R1(4,34),R1(2,12),R1(3),0,7);x.fill()}x.strokeStyle='#6a4c2c';x.lineWidth=5;x.strokeRect(o+2,2,252,252);x.fillStyle='#cdb388cc';x.fillRect(o+104,0,48,o?256:70);x.fillStyle='#ffffff30';x.fillRect(o+108,0,6,o?256:70)}x.fillStyle='#4a2218';x.font=`44px ${F}`;x.textAlign='center';x.fillText('われもの',84,150);x.strokeStyle='#4a2218';x.lineWidth=3;x.strokeRect(8,108,152,58);x.font=`30px ${F}`;x.fillText('（たぶん）',84,204);for(const X of [196,226]){x.beginPath();x.moveTo(X,112);x.lineTo(X-12,130);x.lineTo(X-5,130);x.lineTo(X-5,168);x.lineTo(X+5,168);x.lineTo(X+5,130);x.lineTo(X+12,130);x.fill()}});
const white=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));return g};
const box=()=>{const s=.66,g=new RoundedBoxGeometry(s,s*.9,s,2,.018).toNonIndexed(),u=g.attributes.uv,n=g.attributes.normal,p=g.attributes.position;for(let i=0;i<u.count;i+=3){const a=[0,1,2].map(k=>n.array[i*3+k]+n.array[i*3+3+k]+n.array[i*3+6+k]),[X,Y,Z]=a.map(Math.abs);for(let j=i;j<i+3;j++){const x=p.getX(j)/s+.5,y=p.getY(j)/s/.9+.5,z=p.getZ(j)/s+.5,q=X>Z?(a[0]<0?z:1-z):a[2]>0?x:1-x;Y>X&&Y>Z?u.setXY(j,.5+x*.5,z):u.setXY(j,q*.5,y)}}g.translate(0,s*.45,0);return white(g)};
const face=g=>g.rotateY(-hp);
const lamp=k=>{const q=new Photo();q.lanternX(k,0,.42,0,.3,.42,[1.35,1.2,1.15]);return q.L.geo()};
const rope=()=>{const g=new T.CylinderGeometry(.018,.018,9,5);g.translate(0,4.5,0);const n=g.attributes.position.count;g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(n*3).fill(.09),3));for(let i=0;i<n;i++)g.attributes.uv.setXY(i,0,0);return g};
/* y: where it stands. hz: hazard. w: half width along the road */
export const items=scene=>{const C=(k,n,yen,a,h,s,o={})=>{const p=card(scene,a,o.key||k,h,s,o.cap||7);return[k,{k,n,yen,p,h,w:p.w/2*(o.sw||.86),snd:o.snd||'wood',c:o.c||'#8a6a48'}]},S=(k,n,yen,g,h,w,o={})=>[k,{k,n,yen,p:solid(scene,g,o.cap||10,o.map),h,w,snd:o.snd||'soft',c:o.c||'#c8a070',hz:o.hz}];
 return Object.fromEntries([
 S('box','段ボール',480,box(),.6,.33,{cap:26,map:CARD,c:'#b08a5c'}),S('cone','コーン',1980,face(PROPS.cone.g()),.78,.2,{cap:12,c:'#e8562a'}),S('bin','ポリバケツ',2480,face(PROPS.bin.g()),.85,.28,{cap:12,c:'#3a76a8'}),S('cafe','立て看板',8800,face(PROPS.cafe.g()),1.06,.3,{cap:8,snd:'wood',c:'#6a4c30'}),
 S('lan','提灯',6800,lamp('laB'),.84,.28,{cap:14,snd:'paper',c:'#e8402a'}),S('lan2','提灯',6800,lamp('laC'),.84,.28,{cap:14,snd:'paper',c:'#e8402a'}),
 C('bike','自転車',24800,'cast',1.12,13,{snd:'metal',c:'#b4b8ba',sw:.8}),C('keg','生ビール',12000,'cast',.78,7,{snd:'metal',c:'#b8a890'}),C('crate','ビールケース',3600,'cast',.72,8,{snd:'glass',c:'#c02020'}),C('bench','ベンチ',15000,'cast',.72,8,{c:'#5a3a26'}),
 C('hyd','あじさい',4200,'wall',1.1,10,{snd:'pot',c:'#7a80c8'}),C('bush','植木鉢',3800,'wall',1.45,11,{snd:'pot',c:'#5a7a34',sw:.6}),C('oak','高い植木',28000,'wall',1.6,11,{snd:'pot',c:'#4a6a9a',sw:.6}),
 C('shelf','古本の棚',46000,'wall',1.25,14,{c:'#8a6240'}),C('case','和菓子ケース',180000,'wall',1.42,22,{snd:'glass',c:'#d8a860',cap:5}),C('fruit','果物台',38000,'wall',1.32,18,{snd:'pot',c:'#e0662a',cap:5}),C('ac','室外機',76000,'wall',.82,9,{snd:'metal',c:'#c8c4bc'}),
 ...[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>C('sg'+i,'看板',98000,'wall',.86,14,{cap:2,snd:'wood',c:'#c89a60'})),...[0,1,2,3,4,5,6,7].map(i=>C('vb'+i,'電飾看板',64000,'wall',2.0,12,{cap:2,snd:'glass',c:['#b21e16','#183c78','#1c543c','#143a6e','#c48414','#6e1e5a','#147850','#78461e'][i]})),
 S('vend','自販機',680000,face(PROPS.vend.g()),1.86,.5,{hz:1,cap:6,snd:'metal',c:'#c81a1c'}),S('kei','軽トラ',1280000,PROPS.kei.g(),1.95,1.66,{hz:1,cap:5,snd:'metal',c:'#e6e2da'}),
 S('rope','',0,rope(),0,0,{cap:24})])};
