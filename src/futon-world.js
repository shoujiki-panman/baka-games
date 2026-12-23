// 寝室から会社までの1.6km
import {T,Bag,G,Z,END,shape,rng,lerp,clamp,sm,gy,fr,wp,halfW,tex,noise,vtext,FT,FM} from './futon-kit.js';
export const mats={},sleeveTex={};
export function makeMats(){
  const S=(o,ns)=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,...o});m.userData.ns=ns;return m};
  Object.assign(mats,{
    v:S({}),gloss:S({roughness:.28}),metal:S({roughness:.32,metalness:.85}),
    glass:S({roughness:.06,metalness:.9,envMapIntensity:1.5}),
    pane:S({roughness:.05,metalness:.2,transparent:true,opacity:.16,depthWrite:false},1),
    roof:S({roughness:.5,transparent:true,opacity:.42,side:2,depthWrite:false},1),
    glow:new T.MeshBasicMaterial({vertexColors:true}),
    cloth:S({roughness:.95,side:2})});
  mats.glow.userData.ns=1;
  const t=(k,tx,o={},ns)=>{mats[k]=S({map:tx,...o},ns)};
  t('asph',tex(512,512,(g,w,h)=>{g.fillStyle='#77787c';g.fillRect(0,0,w,h);noise(g,w,h,.09,26000,3);g.strokeStyle='#4a4b50';g.lineWidth=2;const r=rng(5);for(let i=0;i<7;i++){let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<9;j++){x+=(r()-.5)*60;y+=(r()-.3)*50;g.lineTo(x,y)}g.stroke()}g.fillStyle='#5f6065';g.fillRect(310,80,120,210)}),{roughness:.93});
  t('block',tex(512,256,(g,w,h)=>{g.fillStyle='#a9a59c';g.fillRect(0,0,w,h);const r=rng(8);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const v=150+r()*26|0;g.fillStyle=`rgb(${v},${v-3},${v-11})`;g.fillRect(x*128+(y%2)*64+3,y*64+3,122,58)}noise(g,w,h,.13,9000,4);const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,'#3b382e55');d.addColorStop(.25,'#0000');d.addColorStop(.8,'#0000');d.addColorStop(1,'#2f33226a');g.fillStyle=d;g.fillRect(0,0,w,h)}),{roughness:.95});
  t('tatami',tex(512,512,(g,w,h)=>{g.fillStyle='#b9b27c';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=4){g.fillStyle=y%8?'#aaa26b':'#c6bf8b';g.fillRect(0,y,w,2)}noise(g,w,h,.08,9000,2);g.fillStyle='#26412f';g.fillRect(0,0,20,h);g.fillRect(w-20,0,20,h);g.strokeStyle='#5d7a55';for(let y=0;y<h;y+=16){g.strokeRect(5,y+3,9,9);g.strokeRect(w-15,y+3,9,9)}}));
  t('wood',tex(512,512,(g,w,h)=>{const r=rng(9);for(let i=0;i<6;i++){const x=i*w/6,v=r()*22;g.fillStyle=`rgb(${168+v},${116+v},${70+v})`;g.fillRect(x,0,w/6-2,h);for(let j=0;j<26;j++){g.strokeStyle=`rgba(70,36,14,${r()*.2})`;const a=x+r()*w/6;g.beginPath();g.moveTo(a,0);g.bezierCurveTo(a+6,h*.3,a-6,h*.6,a+3,h);g.stroke()}g.fillStyle='#4a2a14';g.fillRect(x-2,0,3,h);g.fillRect(x,r()*h,w/6,3)}}),{roughness:.36});
  t('tile',tex(512,512,(g,w,h)=>{const r=rng(12),C=['#c9b7a2','#bfa58d','#d8ccba','#b58f78'];g.fillStyle='#8d8276';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=0;x<4;x++){g.fillStyle=C[(x+y*3+(r()*2|0))%4];g.fillRect(x*128+(y%2)*64+2,y*64+2,124,60);g.fillStyle=C[(x+y)%4];g.fillRect((x-1)*128+(y%2)*64+2+512*(x==0),y*64+2,124,60)}noise(g,w,h,.1,12000,5)}),{roughness:.55});
  t('stone',tex(512,512,(g,w,h)=>{g.fillStyle='#8d8a88';g.fillRect(0,0,w,h);const r=rng(14);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=176+r()*20|0;g.fillStyle=`rgb(${v},${v-3},${v-5})`;g.fillRect(x*128+1.5,y*128+1.5,125,125)}noise(g,w,h,.12,16000,6)}),{roughness:.5});
  t('carpet',tex(256,256,(g,w,h)=>{g.fillStyle='#46536a';g.fillRect(0,0,w,h);noise(g,w,h,.08,16000,7);g.fillStyle='#3a465c';g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);noise(g,w,h,.05,9000,8)}),{roughness:1});
  t('zebra',tex(64,64,(g,w,h)=>{g.fillStyle='#e9e8e2';g.fillRect(0,0,w,h);noise(g,w,h,.25,900,2)}));
  // ビルの外壁
  const fac=(a,b,cols,rows,seed)=>tex(512,512,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);const r=rng(seed),W=w/cols,H=h/rows;for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const k=r();g.fillStyle=k<.13?'#ffe6ad':k<.24?'#dcecf5':b[(r()*b.length)|0];g.fillRect(x*W+W*.09,y*H+H*.16,W*.82,H*.62);g.fillStyle='#ffffff2e';g.fillRect(x*W+W*.09,y*H+H*.16,W*.82,H*.08);if(r()<.3){g.fillStyle='#e8e6dc';g.fillRect(x*W+W*.09,y*H+H*.16,W*.82,H*.26*r()+4)}}});
  t('fa',fac('#8693a0',['#3c5870','#46647c','#345066'],8,8,1),{roughness:.2,metalness:.45});
  t('fb',fac('#cdc5b8',['#48586a','#3d4c5c'],6,8,2),{roughness:.6});
  t('fc',fac('#5b4a43',['#57707f','#415763'],10,8,3),{roughness:.35,metalness:.2});
  // 商店街の店構え
  const shops=[['八百屋','やおまさ','#2f7a3a','#fff'],['鮮魚','魚辰','#1d4f8f','#fff'],['お茶','山本園','#5d7f2a','#fff8dc'],['精肉','肉のたなか','#b3202a','#fff'],['クリーニング','白鳥','#2c8fb5','#fff'],['そば','長寿庵','#3a2a22','#f3e2bd'],['くすり','みどり薬局','#e06a1c','#fff'],['理容','バーバー武','#d8d4ca','#22324a']];
  shops.forEach(([k,n,c,f],i)=>t('shop'+i,tex(1024,512,(g,w,h)=>{
    const r=rng(30+i);g.fillStyle='#51463c';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,132);g.fillStyle='#0003';g.fillRect(0,122,w,12);
    g.fillStyle=f;g.font=`900 86px ${i%2?FM:FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(n,w*.56,68);g.font=`700 34px ${FT}`;g.fillText(k,w*.13,68);
    if(i%4==3||i==4){g.fillStyle='#8f9696';g.fillRect(20,140,w-40,h-140);for(let y=146;y<h;y+=15){g.fillStyle='#6f7777';g.fillRect(20,y,w-40,3);g.fillStyle='#b2b8b7';g.fillRect(20,y+4,w-40,2)}g.fillStyle='#f4f1e6';g.fillRect(430,250,170,110);g.fillStyle='#333';g.font=`700 25px ${FT}`;g.fillText('10時',515,285);g.fillText('開店',515,325)}
    else{const d=g.createLinearGradient(0,140,0,h);d.addColorStop(0,'#ffe9b8');d.addColorStop(1,'#c08a4a');g.fillStyle=d;g.fillRect(24,146,w-48,h-150);for(let y=0;y<3;y++){g.fillStyle='#6b4a2e';g.fillRect(40,236+y*86,w-80,10);for(let x=50;x<w-90;x+=34+r()*18){const q=24+r()*34;g.fillStyle=['#d9472e','#f0c23a','#5fa04a','#f5efe0','#c9762f','#8b3f6a'][r()*6|0];r()<.5?(g.beginPath(),g.arc(x+14,236+y*86-q/2,q/2,0,7),g.fill()):g.fillRect(x,236+y*86-q,q*.7,q)}}g.fillStyle='#4a3524';for(const x of[24,350,680,990])g.fillRect(x-6,140,12,h)}
    noise(g,w,h,.07,7000,i)}),{roughness:.6}));
  const tag=(k,w,h,d,o)=>t(k,tex(w,h,d,false),{side:2,roughness:.6,...o});
  tag('nobori',128,512,(g,w,h)=>{g.fillStyle='#d3202b';g.fillRect(0,0,w,h);g.fillStyle='#ffe14d';g.fillRect(0,0,w,26);g.fillRect(0,h-26,w,26);g.fillStyle='#fff';vtext(g,'歳末大売出',w/2,82,74)});
  tag('tomare',256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d0202c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`900 66px ${FT}`;g.textAlign='center';g.fillText('止まれ',w/2,104)});
  tag('choch',512,256,(g,w,h)=>{g.fillStyle='#d8321f';g.fillRect(0,0,w,h);g.fillStyle='#17100c';g.fillRect(0,0,w,20);g.fillRect(0,h-20,w,20);g.fillStyle='#1a0f0a';for(const x of[64,192,320,448])vtext(g,'おでん',x,72,56,FM,800);g.fillStyle='#0002';for(let y=20;y<h;y+=16)g.fillRect(0,y,w,3)},{emissive:'#ff5a2a',emissiveIntensity:.35});
  tag('gate',1024,160,(g,w,h)=>{g.fillStyle='#1c5aa6';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`900 100px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('二度寝坂 商店街',w/2,h/2+4)});
  tag('eki',1024,160,(g,w,h)=>{g.fillStyle='#f3f3ee';g.fillRect(0,0,w,h);g.fillStyle='#0d8a4f';g.fillRect(0,h-26,w,26);g.fillStyle='#1a1a1a';g.font=`900 84px ${FT}`;g.textAlign='center';g.textBaseline='middle';g.fillText('二度寝坂駅  改札口',w/2,h/2-10)},{emissive:'#fff',emissiveIntensity:.18});
  tag('kaisha',1024,200,(g,w,h)=>{g.fillStyle='#e8e6e0';g.fillRect(0,0,w,h);g.fillStyle='#22324a';g.font=`800 104px ${FM}`;g.textAlign='center';g.textBaseline='middle';g.fillText('株式会社 早起商事',w/2,h/2)});
  tag('ad0',512,300,(g,w,h)=>{g.fillStyle='#fce94f';g.fillRect(0,0,w,h);g.fillStyle='#c2102a';g.font=`900 74px ${FT}`;g.textAlign='center';g.fillText('起きなくて',w/2,130);g.fillText('いい枕。',w/2,220)});
  tag('ad1',512,300,(g,w,h)=>{g.fillStyle='#17324f';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 62px ${FM}`;g.textAlign='center';g.fillText('会社は、',w/2,120);g.fillText('遠い。',w/2,205)});
  tag('jikan',256,320,(g,w,h)=>{g.fillStyle='#22262c';g.fillRect(0,0,w,h);g.fillStyle='#b9f2c4';g.fillRect(24,30,w-48,84);g.fillStyle='#12301a';g.font=`900 62px ${FT}`;g.textAlign='center';g.fillText('8:59',w/2,94);g.fillStyle='#e5452f';g.fillRect(30,150,w-60,110);g.fillStyle='#fff';g.font=`900 58px ${FT}`;g.fillText('出勤',w/2,226)},{emissive:'#fff',emissiveIntensity:.15});
  tag('car',256,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h)});
  tag('noren',512,128,(g,w,h)=>{g.fillStyle='#23365c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`800 84px ${FM}`;g.textAlign='center';g.textBaseline='middle';['そ','ば','処'].forEach((c,i)=>g.fillText(c,86+i*170,66));g.fillStyle='#0b1220';g.fillRect(168,30,4,98);g.fillRect(340,30,4,98)});
}
// 袖の生地
export function sleeve(a,b,c){const t=tex(64,128,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=b;for(let y=0;y<4;y++)g.fillRect(0,y*32,w,14);g.fillStyle=c||b;for(let y=0;y<4;y++)g.fillRect(0,y*32+20,w,2);noise(g,w,h,.07,1600,3)});return new T.MeshStandardMaterial({map:t,roughness:.96})}

// ---- つかめる物 ----
export const I={
 alarm:['めざまし時計','家'],sma:['スマホ','家'],surip:['スリッパ','家'],robo:['ロボット掃除機','家'],kasa:['傘立て','家'],
 gomi:['ゴミ袋','町'],post:['ポスト','公共'],ueki:['植木鉢','町'],jiten:['自転車','乗り物'],cat:['ネコ','生き物'],tanuki:['たぬきの置物','町'],denchu:['電柱','公共'],tomare:['「止まれ」の標識','公共'],baa:['おばあちゃん','生き物'],
 daikon:['大根','食べ物'],nobori:['のぼり旗','商店街'],chochin:['おでんの提灯','食べ物'],pole:['床屋のくるくる','商店街'],gacha:['ガチャガチャ','商店街'],wagon:['特売ワゴン','商店街'],
 kaisatsu:['改札機','駅'],shoka:['消火器','駅'],tsuri:['つり革','電車'],
 taxi:['タクシー','乗り物'],shingo:['信号機','公共'],jihan:['自販機','町'],cone:['三角コーン','公共'],juku:['街路樹','公共'],
 kanyo:['観葉植物','会社'],chair:['オフィスチェア','会社'],copy:['コピー機','会社'],mizu:['ウォーターサーバー','会社'],bucho:['部長の手','会社']};
const itemGeo={};
export function itemMesh(k){
  if(!itemGeo[k]){const b=new Bag().zero();(ITEM[k])(b);itemGeo[k]=Object.keys(b.b).map(m=>[b.geo(m),m])}
  const o=new T.Group();for(const[g,m]of itemGeo[k]){const x=new T.Mesh(g,mats[m]);x.castShadow=!mats[m].userData.ns;x.receiveShadow=true;o.add(x)}return o}
const wheel=(b,x,y,z,r,c='#1a1a1c')=>{b.add('tor','v',c,x,y,z,r,r,r*1.0,0,Math.PI/2,0);b.add('cyl','metal','#b9bdc2',x,y,z,.02,.10,.02,0,0,Math.PI/2);for(let i=0;i<6;i++)b.bx('#c8ccd0',x,y,z,.006,r*1.9,.006,i*Math.PI/6,0,0,'metal')};
const tube=(b,c,a,e,r,m='metal')=>{const d=[e[0]-a[0],e[1]-a[1],e[2]-a[2]],L=Math.hypot(...d);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...d).divideScalar(L)),u=new T.Euler().setFromQuaternion(q);b.add('cy8',m,c,(a[0]+e[0])/2,(a[1]+e[1])/2,(a[2]+e[2])/2,r,L,r,u.x,u.y,u.z)};
export const ITEM={
 alarm(b){b.add('cyl','gloss','#d8392c',0,.30,0,.24,.15,.24,Math.PI/2);b.add('cyl','v','#fffaf0',0,.30,.076,.20,.01,.20,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;b.bx('#222',Math.sin(a)*.165,.30+Math.cos(a)*.165,.084,.012,.032,.004,0,0,-a)}b.bx('#111',.0,.36,.09,.016,.13,.006);b.bx('#111',-.03,.33,.09,.016,.10,.006,0,0,.6);for(const s of[-1,1]){b.add('half','metal','#e8c768',s*.15,.52,0,.105,.09,.105,0,0,-s*.5);tube(b,'#b89a45',[s*.14,.10,0],[s*.20,0,.02],.02)}tube(b,'#b89a45',[0,.52,0],[0,.66,0],.014);b.add('sph','metal','#e8c768',0,.66,0,.035,.035,.035)},
 sma(b){b.add('rbox','gloss','#17191d',0,.03,0,.30,.6,.04,-Math.PI/2);b.add('box','glow','#7fb6ff',0,.056,0,.26,.003,.54);b.add('box','glow','#ffffff',0,.059,-.12,.17,.003,.07)},
 surip(b){for(const s of[-1,1]){b.add('sph','v','#d76a86',s*.15,.03,0,.105,.035,.24);b.add('half','v','#f0a3b6',s*.15,.045,-.08,.105,.10,.13);b.add('sph','v','#fff',s*.15,.14,-.10,.035,.035,.035)}},
 robo(b){b.add('cyl','gloss','#26282c',0,.075,0,.34,.11,.34);b.add('cyl','metal','#767b82',0,.135,0,.30,.012,.30);b.add('cyl','v','#17181a',0,.155,.07,.09,.04,.09);b.add('cyl','glow','#5dff9a',0,.146,-.12,.03,.006,.03);for(let i=0;i<3;i++)b.bx('#f0f0f0',.29,.012,.22,.22,.008,.012,0,i*2.1,0)},
 kasa(b){b.add('cyl','v','#7a4a2a',0,.25,0,.17,.5,.17);[['#1d2a55',.05,.1],['#e9ecef',-.07,-.14],['#c22d3a',.0,.03]].forEach(([c,x,r],i)=>{b.add('cone','cloth',c,x*1.4,.62,(i-1)*.05,.055,-.62,.055,r,0,r);tube(b,'#5b3a22',[x*2,.9,(i-1)*.1],[x*2.6,1.12,(i-1)*.12],.014,'v')})},
 gomi(b){b.add(shape('gomi'),'gloss','#fff',-.18,0,0,1.15,1.1,1.15);b.add(shape('gomi'),'gloss','#f0f6ff',.38,0,.12,.95,.9,.95,0,1.3)},
 post(b){b.add('cyl','gloss','#cf2217',0,.68,0,.24,1.1,.24);b.add('cyl','gloss','#a81a12',0,.07,0,.30,.14,.30);b.add('cyl','gloss','#a81a12',0,1.24,0,.30,.06,.30);b.add('half','gloss','#cf2217',0,1.27,0,.27,.16,.27);b.bx('#1a0c0a',0,1.05,.235,.26,.035,.03);b.bx('#fff',0,.80,.236,.22,.20,.012);b.bx('#cf2217',0,.84,.244,.12,.016,.006);b.bx('#cf2217',0,.80,.244,.12,.016,.006);b.bx('#cf2217',0,.775,.244,.016,.05,.006)},
 ueki(b){b.add('cyl','v','#b5623c',0,.17,0,.21,.34,.21);b.add('cyl','v','#c8774e',0,.33,0,.245,.06,.245);b.add('cyl','v','#3b2a1e',0,.355,0,.2,.02,.2);const r=rng(4);for(let i=0;i<34;i++){const a=r()*6.28,e=r()*1.2,R=.12+r()*.17;b.add('sph','v',['#2f6b34','#3f8240','#27592d'][i%3],Math.cos(a)*R*Math.cos(e),.52+Math.sin(e)*R*1.3,Math.sin(a)*R*Math.cos(e),.085,.05,.05,r()*3,r()*3,r()*3)}for(let i=0;i<9;i++){const a=i*.72;b.add('sph','v','#d92f3f',Math.cos(a)*.24,.60+.12*Math.sin(i*3),Math.sin(a)*.24,.05,.05,.05)}},
 jiten(b){const c='#2c7fb8';wheel(b,0,.33,.52,.31);wheel(b,0,.33,-.52,.31);const f=[[0,.33,.52],[0,.88,.38],[0,.40,-.03],[0,.80,-.22],[0,.33,-.52]];tube(b,c,f[0],f[1],.02,'gloss');tube(b,c,f[1],f[2],.028,'gloss');tube(b,c,f[2],f[3],.022,'gloss');tube(b,c,f[2],f[4],.016,'gloss');tube(b,c,f[3],f[4],.014,'gloss');tube(b,'#c9ccd0',f[1],[0,1.02,.35],.016);tube(b,'#c9ccd0',[-.28,1.03,.24],[.28,1.03,.24],.014);tube(b,'#222',[.18,1.03,.24],[.3,1.03,.2],.022,'v');tube(b,'#222',[-.18,1.03,.24],[-.3,1.03,.2],.022,'v');b.add('sph','v','#2a1c16',0,.90,-.25,.11,.05,.16);b.bx('#b8bcc0',0,.84,.63,.34,.02,.26,0,0,0,'metal');for(const[x,z,w,d]of[[-.17,.63,.01,.26],[.17,.63,.01,.26],[0,.76,.34,.01],[0,.50,.34,.01]])b.bx('#aeb3b8',x,.95,z,w,.22,d,0,0,0,'metal');b.bx('#c9ccd0',0,.68,-.55,.14,.02,.36,0,0,0,'metal')},
 cat(b){b.add(shape('cat'),'v','#fff',0,0,0,1.5,1.5,1.5)},tanuki(b){b.add(shape('tanuki'),'gloss','#fff',0,0,0,1.15,1.15,1.15)},
 denchu(b){b.add('cyl','v','#9d9a94',0,3.6,0,.15,7.2,.15);for(let i=0;i<5;i++)b.add('cyl','v',i%2?'#1c1c1c':'#f2c200',0,.4+i*.2,0,.156,.2,.156);b.bx('#7d7f80',0,6.5,0,1.7,.09,.09);b.bx('#7d7f80',0,5.9,0,1.3,.09,.09);for(const x of[-.75,-.3,.3,.75])b.add('cyl','v','#e8e4da',x,6.62,0,.045,.16,.045);b.add('cyl','v','#868a8c',.36,5.2,0,.22,.7,.22);b.bx('#1f5fae',0,1.75,.156,.2,.55,.01)},
 tomare(b){b.add('cyl','metal','#e6e6e6',0,1.0,0,.035,2.0,.035);const s=new T.Shape();s.moveTo(-.44,.38);s.lineTo(.44,.38);s.lineTo(0,-.38);const g=new T.ShapeGeometry(s),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+.44)/.88,(p.getY(i)+.38)/.76);b.add(g,'tomare','#fff',0,1.95,.045);const e=g.clone();e.scale(1.1,1.12,1);b.add(e,'cloth','#fff',0,1.95,.035)},
 baa(b){b.add(shape('baa'),'v','#fff');const c='#a83a55';b.bx(c,0,.42,.78,.42,.5,.3,0,0,0,'cloth');b.bx('#7d2a40',0,.69,.78,.44,.05,.32);tube(b,'#c9ccd0',[-.19,.68,.72],[-.19,.86,.56],.014);tube(b,'#c9ccd0',[.19,.68,.72],[.19,.86,.56],.014);tube(b,'#c9ccd0',[-.19,.86,.56],[.19,.86,.56],.018);for(const x of[-.18,.18])for(const z of[.68,.9])b.add('cyl','v','#1a1a1a',x,.07,z,.07,.04,.07,0,0,Math.PI/2)},
 daikon(b){b.bx('#8a6238',0,.17,0,.8,.34,.55);b.bx('#a87c4b',0,.17,.28,.84,.10,.03);b.bx('#a87c4b',0,.31,.28,.84,.06,.03);for(let i=0;i<7;i++)b.add(shape('daikon'),'v','#fff',-.3+i*.1,.30+(i%2)*.05,-.05+.06*(i%3),1.35,1.35,1.35,.25-.12*(i%3),i,.24-i*.08)},
 nobori(b){b.add('cyl','metal','#d8dadd',0,1.15,0,.016,2.3,.016);b.bx('#6b6f74',0,.07,0,.4,.14,.4);b.add('pl','nobori','#fff',.24,1.45,0,.46,1.6,1);tube(b,'#d8dadd',[0,2.26,0],[.48,2.26,0],.01)},
 chochin(b){b.add('sph','choch','#fff',0,1.42,0,.27,.36,.27);b.add('cyl','v','#17110d',0,1.76,0,.13,.07,.13);b.add('cyl','v','#17110d',0,1.08,0,.13,.07,.13);tube(b,'#3a2a1e',[0,0,-.32],[0,2.0,-.32],.03,'v');tube(b,'#3a2a1e',[0,2.0,-.34],[0,2.0,.02],.022,'v');tube(b,'#222',[0,2,0],[0,1.78,0],.008,'v');b.bx('#4a4038',0,.05,-.32,.42,.10,.36)},
 pole(b){b.add('cyl','metal','#d6d9dc',0,.1,0,.18,.2,.18);b.add('cyl','v','#fff',0,.86,0,.13,1.3,.13);for(let i=0;i<20;i++){const y=.26+i*.062,a=i*.8;for(const[c,o]of[['#d3202b',0],['#1f55b5',Math.PI]])b.bx(c,Math.cos(a+o)*.127,y,Math.sin(a+o)*.127,.03,.10,.12,0,-a-o,0)}b.add('cyl','metal','#d6d9dc',0,1.56,0,.17,.12,.17);b.add('sph','glow','#fff7e0',0,1.75,0,.15,.15,.15)},
 gacha(b){for(let i=0;i<2;i++)for(let j=0;j<2;j++){const x=-.23+i*.46,y=.36+j*.66;b.add('rbox','gloss',(i+j)%2?'#e2452f':'#f0b51f',x,y-.13,0,.44,.36,.42);b.bx('#dfeaf0',x,y+.18,0,.42,.28,.40,0,0,0,'glass');const r=rng(i*3+j);for(let k=0;k<9;k++)b.add('sph','gloss',['#ff5c7a','#4ab8e8','#ffd23e','#6fd07a'][k%4],x-.15+r()*.3,y+.09+r()*.16,.19,.05,.05,.05);b.add('cyl','v','#fff',x,y-.1,.22,.075,.03,.075,Math.PI/2);b.bx('#444',x,y-.1,.24,.11,.026,.02)}},
 wagon(b){b.bx('#d9dde0',0,.62,0,1.0,.04,.6,0,0,0,'metal');for(const x of[-.48,.48])for(const z of[-.28,.28]){tube(b,'#c4c8cc',[x,0,z],[x,.86,z],.015);b.add('cyl','v','#222',x,.05,z,.05,.03,.05,0,0,Math.PI/2)}const r=rng(6);for(let i=0;i<16;i++)b.add('rbox','cloth',['#e2452f','#2f6fd0','#f0b51f','#f4f0e6','#4c9a5b','#8a55a8'][i%6],-.38+r()*.76,.68+r()*.16,-.2+r()*.4,.28,.10,.20,0,r()*3,r()*.5);b.bx('#ffe14d',0,.99,-.3,.9,.3,.02);b.bx('#d3202b',0,.99,-.285,.7,.10,.01)},
 kaisatsu(b){b.add('rbox','gloss','#dfe3e6',0,.5,0,.30,1.0,1.7);b.bx('#30353a',0,.97,.1,.24,.07,1.5);b.bx('#2a63c8',0,1.0,.55,.2,.05,.26,.3);b.add('box','glow','#54e08a',0,.8,.86,.14,.14,.01);b.bx('#d3a500',.17,.6,-.1,.05,.36,.22)},
 shoka(b){b.add('cyl','gloss','#d21f1f',0,.36,0,.13,.6,.13);b.add('half','gloss','#d21f1f',0,.66,0,.13,.10,.13);b.bx('#222',0,.80,.03,.05,.07,.2);tube(b,'#111',[.02,.76,.05],[.17,.34,.06],.018,'v');b.bx('#fff',0,.38,.128,.14,.2,.01)},
 tsuri(b){b.add('tor','v','#f6f3ea',0,1.52,0,.105,.105,.14,0,Math.PI/2);b.bx('#d9d4c4',0,1.80,0,.03,.36,.045);b.bx('#8a8f94',0,1.99,0,.05,.05,.06)},
 taxi(b){const c='#f0b400';b.add('rbox','gloss',c,0,.58,0,1.62,.62,4.1);b.add('rbox','glass','#2a3640',0,1.10,-.15,1.42,.62,2.1);b.add('rbox','gloss',c,0,1.40,-.15,1.36,.10,1.75);b.add('rbox','glow','#fff3c4',0,1.52,-.1,.46,.16,.2);for(const x of[-.74,.74])for(const z of[-1.3,1.3]){b.add('cyl','v','#17181a',x,.33,z,.33,.22,.33,0,0,Math.PI/2);b.add('cyl','metal','#c6cacf',x*1.03,.33,z,.19,.21,.19,0,0,Math.PI/2)}for(const x of[-.6,.6]){b.add('box','glow','#fffbe8',x,.66,2.05,.3,.14,.03);b.add('box','glow','#ff3a2a',x,.68,-2.05,.26,.14,.03)}b.bx('#23272b',0,.36,2.04,1.5,.16,.06);b.bx('#fff',0,.42,2.08,.36,.14,.02);b.bx('#1c1c1e',0,.62,0,1.66,.05,3.6)},
 shingo(b){b.add('cyl','metal','#8d9298',0,1.5,0,.07,3.0,.07);b.add('rbox','gloss','#3a3f45',0,2.5,.12,.36,.8,.22);b.add('box','glow','#5a1512',0,2.68,.24,.24,.26,.02);b.add('box','glow','#3dffae',0,2.34,.24,.24,.26,.02);b.bx('#eec400',0,1.15,.09,.16,.26,.1);b.add('cyl','v','#d3202b',0,1.12,.15,.035,.03,.035,Math.PI/2)},
 jihan(b){b.add('rbox','gloss','#e9ecef',0,.93,0,1.0,1.83,.7);b.add('box','glow','#f4faff',0,1.25,.352,.86,.86,.01);const r=rng(2);for(let y=0;y<3;y++)for(let x=0;x<8;x++){b.add('cyl','v',['#d3202b','#1f55b5','#2e8b46','#111','#f0b51f','#fff','#7a3f1d'][r()*7|0],-.36+x*.103,.98+y*.27,.37,.034,.17,.034);b.bx(y==2?'#d3202b':'#2f6fd0',-.36+x*.103,.86+y*.27,.365,.05,.03,.01)}b.bx('#2a2d31',0,.28,.355,.7,.22,.02);b.bx('#3a3f45',.36,.66,.36,.12,.2,.02)},
 cone(b){b.bx('#e2541c',0,.025,0,.42,.05,.42);b.add('cone','v','#ee5a1e',0,.36,0,.16,.68,.16);b.add('cyl','v','#fff',0,.36,0,.088,.13,.088)},
 juku(b){b.add('cyl','v','#6d5a48',0,1.4,0,.11,2.8,.11);const r=rng(7);for(let i=0;i<9;i++){const a=i*2.4,l=.7+r()*.7;tube(b,'#66543f',[0,1.8+i*.13,0],[Math.cos(a)*l,2.5+i*.2,Math.sin(a)*l],.03,'v')}for(let i=0;i<60;i++){const a=r()*6.28,R=.3+r()*.85;b.add('sph','v',['#c98a2e','#d9a441','#a8652a'][i%3],Math.cos(a)*R,2.6+r()*1.5,Math.sin(a)*R,.20,.13,.17,r()*3,r()*3,0)}for(let i=0;i<40;i++){const a=r()*6.28,R=.4+r()*.8;b.add('box','glow','#ffe9a8',Math.cos(a)*R,2.3+r()*1.6,Math.sin(a)*R,.03,.03,.03)}},
 kanyo(b){b.add('cyl','gloss','#f2f0ea',0,.2,0,.2,.4,.2);b.add('cyl','v','#3b2a1e',0,.40,0,.18,.02,.18);const r=rng(9);for(let i=0;i<18;i++){const a=i*2.4,h=.8+r()*.75,R=.18+r()*.3;tube(b,'#4a7a3a',[0,.4,0],[Math.cos(a)*R*.7,h,Math.sin(a)*R*.7],.011,'v');b.add('sph','gloss',i%2?'#2f7a3e':'#3f9150',Math.cos(a)*R,h+.04,Math.sin(a)*R,.20,.012,.09,0,-a,.4)}},
 chair(b){for(let i=0;i<5;i++){const a=i*1.257;tube(b,'#2a2c30',[0,.12,0],[Math.cos(a)*.3,.08,Math.sin(a)*.3],.025,'v');b.add('sph','v','#111',Math.cos(a)*.3,.04,Math.sin(a)*.3,.04,.04,.04)}b.add('cyl','metal','#999',0,.28,0,.03,.34,.03);b.add('rbox','cloth','#2f6fd0',0,.48,0,.5,.1,.48);b.add('rbox','cloth','#2f6fd0',0,.88,-.24,.46,.6,.08,-.1);for(const x of[-.28,.28]){tube(b,'#2a2c30',[x,.48,0],[x,.7,0],.02,'v');b.bx('#2a2c30',x,.71,0,.06,.03,.28)}},
 copy(b){b.add('rbox','gloss','#eceae4',0,.48,0,.78,.95,.66);b.add('rbox','gloss','#d5d3cc',0,1.03,-.02,.8,.12,.62);b.bx('#30353a',0,.84,.33,.6,.06,.02);for(let i=0;i<3;i++){b.bx('#bdbbb4',0,.18+i*.19,.335,.7,.012,.01);b.bx('#8a8a86',0,.25+i*.19,.34,.2,.025,.012)}b.add('box','glow','#79c6ff',.24,1.105,.2,.2,.01,.13);b.bx('#fff',-.06,.90,.30,.4,.02,.3)},
 mizu(b){b.add('rbox','gloss','#f4f5f6',0,.52,0,.36,1.04,.36);b.add('cyl','glass','#8fd0f5',0,1.28,0,.16,.42,.16);b.add('half','glass','#8fd0f5',0,1.49,0,.16,.07,.16);b.bx('#30353a',0,.72,.18,.24,.22,.02);b.bx('#d3202b',-.05,.78,.2,.03,.05,.03);b.bx('#2f6fd0',.05,.78,.2,.03,.05,.03)},
 bucho(b){const H=2.9;b.add(shape('handL'),'v','#fff',0,1.02,.0,H,H,H,Math.PI/2-.12,0,0);b.add('cyl','gloss','#d9a63a',0,.42,.02,.125,.9,.125);for(let i=0;i<6;i++)b.add('cyl','gloss','#a87516',0,.08+i*.14,.02,.127,.035,.127);b.add('cyl','v','#fff1cf',0,.86,.02,.145,.09,.145)}
};
// つかむ高さ
export const GH={alarm:.35,sma:.1,surip:.12,robo:.14,kasa:.6,gomi:.5,post:.8,ueki:.45,jiten:.75,cat:.35,tanuki:.6,denchu:1.1,tomare:1.4,baa:.9,daikon:.5,nobori:1.0,chochin:1.42,pole:.9,gacha:.6,wagon:.7,kaisatsu:.8,shoka:.5,tsuri:1.5,taxi:1.0,shingo:1.1,jihan:1.0,cone:.4,juku:1.2,kanyo:.6,chair:.7,copy:.8,mizu:.9,bucho:1.1};
const GR={denchu:.24,taxi:.95,jihan:.62,kaisatsu:.3,wagon:.6,jiten:.3,baa:.4,daikon:.5,copy:.5,gacha:.5};

export function buildWorld(scene){
  const items=[],obs=[],chunks=[],R=rng(20261224);
  let bag=new Bag();
  const flush=(s0,s1,sh=true)=>{const o=bag.build(mats,sh);o.userData={s0,s1};scene.add(o);chunks.push(o);bag=new Bag()};
  const item=(k,s,x,rot=0,y=0)=>{const m=itemMesh(k);fr(s,F);wp(s,x,gy(s)+y,m.position);m.rotation.y=-F.h+rot;scene.add(m);items.push({k,s,x,y:gy(s)+y+GH[k],m,r:GR[k]||.3,rot,got:false})};
  const F={};
  const O=(s,x,hw,h,type,d=.35)=>{const o={s,x,hw,h,type,d};obs.push(o);return o};
  const people=[];
  const person=(s,x,t,o={})=>{people.push({s,x,t,ph:R()*6,rot:o.rot??0,v:o.v??0,y:o.y,sit:o.sit,tint:.8+R()*.4});if(!o.deco)O(s,x,.3,9,'hito').p=people[people.length-1]};

  // ===== 寝室 =====
  const wall='#cfc8b8';
  bag.sweep('tatami','#fff',-3.4,5.4,[[-3,0],[3,0]],{su:1.8,sv:.95,step:1});
  bag.zero();
  for(const x of[-3.05,3.05])bag.bx(wall,x,1.35,-1,.1,2.7,8.9);
  bag.bx(wall,0,1.35,3.45,6.2,2.7,.1);
  bag.bx(wall,-1.98,1.35,-5.4,2.05,2.7,.1);bag.bx(wall,1.98,1.35,-5.4,2.05,2.7,.1);bag.bx(wall,0,2.45,-5.4,2,.5,.1);
  for(const x of[-.99,.99])bag.bx('#6b4a2e',x,1.1,-5.36,.08,2.2,.16);bag.bx('#6b4a2e',0,2.2,-5.36,2.06,.08,.16);
  for(const x of[-3,3])bag.bx('#7d5a3a',x*.995,.06,-1,.04,.12,8.8);
  // 窓とカーテン
  bag.add('box','glow','#a9c6ea',-2.985,1.45,-1.6,.02,1.3,1.9);bag.bx('#f4f2ec',-2.96,1.45,-1.6,.05,1.36,.05);bag.bx('#f4f2ec',-2.96,1.45,-1.6,.05,.05,1.9);
  for(const z of[-.45,-2.8])for(let i=0;i<7;i++)bag.add('cy8','cloth',i%2?'#c96f4f':'#b85f42',-2.88,1.25,z+(i-3)*.09,.06,1.9,.05);
  // たんす・本棚・机
  bag.bx('#7a5233',2.62,.6,-3.6,.7,1.2,1.5);for(let i=0;i<4;i++){bag.bx('#8d6340',2.26,.17+i*.29,-3.6,.03,.25,1.4);for(const z of[-3.95,-3.25])bag.bx('#2a1c12',2.235,.17+i*.29,z,.03,.03,.16)}
  bag.bx('#20242a',2.6,1.52,-3.6,.08,.6,1.0);
  bag.bx('#9b7148',2.75,1.0,.9,.42,2.0,1.3);{const r=rng(3);for(let j=0;j<4;j++)for(let z=.34;z<1.45;){const w=.04+r()*.05;bag.bx(['#c2402f','#2f6fd0','#e8dfc8','#3d7a4c','#e0a92e','#463a5e','#d98aa0'][r()*7|0],2.56,.36+j*.47,z+w/2,.1,.26+r()*.1,w);z+=w+.004}}
  bag.zero().bx('#e6e2d6',0,2.55,.2,.5,.05,.5);
  // 床の小物
  bag.bx('#f3efe4',1.55,.02,-.9,.42,.04,.3,0,.4);bag.bx('#c2402f',1.52,.06,-.9,.36,.04,.26,0,.2);
  bag.add('cyl','gloss','#f4f2ec',1.5,.1,-1.6,.07,.18,.07);bag.add('cyl','v','#3a2416',1.5,.185,-1.6,.06,.01,.06);
  flush(-6,8);
  { // 天井は別（最後の場面で外す）
    const c=new T.Mesh(G.box,new T.MeshStandardMaterial({color:'#d8d0be',roughness:.9}));c.scale.set(6.2,.1,8.9);c.position.set(0,2.75,-1);c.castShadow=true;scene.add(c);scene.userData.ceil=c}
  // ふとん
  const futon=(stripe,c1,c2)=>{const g=new T.Group(),geo=new T.PlaneGeometry(2.1,2.5,46,54),p=geo.attributes.position;geo.rotateX(-Math.PI/2);
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),b=Math.exp(-(x*x)/.16)*(.33+.05*Math.sin(z*5))*sm(1.25,.7,Math.abs(z+.1)+.0)+.34*Math.exp(-(x*x)/.12)*sm(-.55,-1.2,z);const e=Math.min(sm(1.05,.93,Math.abs(x)),sm(1.25,1.12,Math.abs(z)));p.setY(i,.02+Math.max(e,.9*Math.exp(-(x*x)/.12)*(z<0?1:0))*(.17+b+.022*Math.sin(x*9+z*4)+.018*Math.sin(z*11-x*6)+.012*Math.sin(x*23)*Math.sin(z*19)))}
    geo.computeVertexNormals();const t=tex(256,256,(q,w,h)=>{q.fillStyle=c1;q.fillRect(0,0,w,h);q.fillStyle=c2;for(let y=0;y<4;y++)for(let x=0;x<4;x++){q.save();q.translate(x*64+32+(y%2)*0,y*64+32);for(let k=0;k<5;k++){q.rotate(Math.PI*.4);q.beginPath();q.ellipse(0,-11,5.5,9,0,0,7);q.fill()}q.fillStyle=stripe;q.beginPath();q.arc(0,0,4,0,7);q.fill();q.restore();q.fillStyle=c2}});t.repeat.set(2,2.4);
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:t,roughness:.95,side:2}));m.castShadow=m.receiveShadow=true;g.add(m);
    const b=new Bag().zero();b.add('rbox','cloth','#f4f0e8',0,.07,.25,1.5,.13,2.9);b.add('sph','cloth','#fbf8f0',0,.2,1.42,.42,.12,.24);const q=b.build(mats);g.add(q);return g};
  const fu=futon('#ffe08a','#3f6ea8','#e8f0fa');fu.position.set(0,0,1.15);scene.add(fu);
  const head=new T.Mesh(shape('neru'),mats.v);head.position.set(0,.36,2.42);head.rotation.set(-1.15,0,0);head.castShadow=true;scene.add(head);
  scene.userData.head=head;scene.userData.futon=futon;
  item('alarm',1.9,-.75,.2);item('sma',3.3,.75,-.3);

  // ===== 廊下・玄関 =====
  bag.sweep('wood','#fff',5.4,46,[[-1.1,0],[1.1,0]],{su:3,sv:1.1,step:2,swap:true});
  const hw=[[-1.1,2.45],[-1.1,.0]],hw2=[[1.1,0],[1.1,2.45]];
  bag.sweep('v','#e0d9ca',5.4,54,hw,{step:3,abs:true});bag.sweep('v','#e0d9ca',5.4,54,hw2,{step:3,abs:true});bag.sweep('v','#ece7db',5.4,54,[[1.1,2.45],[-1.1,2.45]],{step:3,abs:true});
  for(const x of[-1.08,1.08])bag.sweep('v','#7d5a3a',5.4,54,x<0?[[x-.0,.14],[x+.02,0]]:[[x-.02,0],[x,.14]],{step:4,abs:true});
  for(let s=9;s<46;s+=7.4)for(const x of[-1,1]){bag.at(s+(x>0?3:0),x*1.08);bag.bx('#8a5f3b',0,1.02,0,.06,2.04,.86);bag.bx('#6b4628',-x*.02,1.02,0,.06,1.7,.62);bag.add('sph','metal','#d8c080',-x*.07,1.0,.32,.035,.035,.035)}
  for(let s=8;s<54;s+=7){bag.at(s);bag.add('cyl','glow','#ffe7b8',0,2.42,0,.17,.05,.17)}
  for(let s=12;s<44;s+=9){bag.at(s,-1.06);bag.bx('#5b4028',0,1.55,0,.03,.44,.6);bag.bx(['#8fb0c8','#d9b88a','#9ac09a'][s%3],.02,1.55,0,.02,.34,.5)}
  bag.sweep('stone','#c9c4bc',46,54,[[-1.1,0],[1.1,0]],{su:2.4,sv:2.4});
  bag.at(52.2,.82);bag.bx('#7a5233',0,.5,0,.5,1,1.4);for(let i=0;i<4;i++)bag.bx('#5b3a22',-.26,.15+i*.23,0,.02,.02,1.3);
  for(let i=0;i<5;i++){bag.at(48+i*.7,(i%2?-.7:.55)+R()*.1);for(const s of[-1,1]){bag.add('sph','v',['#1a1a1c','#7a4a2a','#e8e6e0','#c2402f','#2f4a7a'][i],s*.07,.05,0,.05,.05,.14,0,s*.1+R()*.5)}}
  bag.at(54);for(const x of[-1.35,1.35])bag.bx('#b9a68c',x,1.6,0,.9,3.2,.25);bag.bx('#b9a68c',0,2.85,0,3.4,.9,.25);bag.bx('#5a3b26',-.98,1.2,-.45,.07,2.3,.95,0,.12);
  flush(4,56);
  [['surip',10,.35],['robo',16.5,-.35],['kasa',47.5,-.5],['surip',29,-.4],['robo',36,.4],['cat',23,.3]].forEach(([k,s,x])=>item(k,s,x,R()*2-1));
  O(41.5,0,.0,0,'x');

  // ===== 住宅街 =====
  const [a0,a1]=Z.res;
  for(let s0=a0;s0<a1;s0+=60){const s1=Math.min(a1,s0+60),P=[[-3.05,.14],[-3.05,0],[3.05,0],[3.05,.14]];
    bag.sweep('asph','#fff',s0,s1,[[-3.05,.01],[3.05,.01]],{su:4,sv:4});
    for(const x of[-1,1]){bag.sweep('v','#b7b4ad',s0,s1,x<0?[[-3.5,.13],[-3.05,.13],[-3.05,0]]:[[3.05,0],[3.05,.13],[3.5,.13]],{step:3});bag.sweep('zebra','#fff',s0,s1,[[x*2.72-.06,.022],[x*2.72+.06,.022]],{step:2})}
    bag.sweep('v','#8c8f7c',s0,s1,[[-26,-.05],[-3.4,.05]],{step:6});bag.sweep('v','#8c8f7c',s0,s1,[[3.4,.05],[26,-.05]],{step:6});
    for(const sd of[-1,1])for(let s=s0;s<s1-1;s+=10){const h=1.15+R()*.55,t=R(),x=sd*3.52,e=Math.min(s1,s+8.2);
      const w=sd<0?[[x-.14,0],[x-.14,h],[x,h],[x,0]].reverse().map(q=>q):[[x,0],[x,h],[x+.14,h],[x+.14,0]];
      const prof=sd<0?[[x-.14,h],[x,h],[x,0]]:[[x,0],[x,h],[x+.14,h]];
      if(t<.62)bag.sweep('block',t<.2?'#d9cbb4':'#fff',s,e,prof,{su:1.6,sv:.8,step:2});
      else if(t<.86){bag.sweep('v','#a8a59d',s,e,sd<0?[[x-.14,.4],[x,.4],[x,0]]:[[x,0],[x,.4],[x+.14,.4]],{step:2});for(let q=s;q<e;q+=.42){bag.at(q,x+sd*.25,.2+R()*.1,R());bag.add('sph','v',['#2f5a34','#38683a','#294e2e'][R()*3|0],0,.62,0,.36,.55+R()*.15,.36)}}
      else{bag.sweep('v','#a8a59d',s,e,sd<0?[[x-.14,.5],[x,.5],[x,0]]:[[x,0],[x,.5],[x+.14,.5]],{step:2});for(let q=s;q<e;q+=.25){bag.at(q,x+sd*.07);bag.bx('#3a4a44',0,.95,0,.03,.9,.03)}bag.at((s+e)/2,x+sd*.07);bag.bx('#3a4a44',0,1.38,0,.04,.04,8.1)}
      // 家
      const W=7+R()*1.6,D=6,H=5.1+R()*.7,cx=sd*(4.7+D/2+R()*.8),c=['#e9e1d0','#d8cdb9','#c9d0d2','#f0ede6','#b89a80','#a9b7a8'][R()*6|0],rf=['#39424d','#6e3f33','#2f3338','#4a5a52'][R()*4|0];
      bag.at(s+4.5,cx,-.1);bag.bx(c,0,H/2,0,D,H,W);bag.bx(new T.Color(c).multiplyScalar(.72),0,H*.5,0,D+.05,.12,W+.05);bag.bx('#8f8b84',0,.25,0,D+.06,.5,W+.06);
      bag.add('gab','v',rf,0,H-.02,0,D+1.0,1.7+R()*.6,W+.8);
      const wx=-sd*(D/2+.02);
      for(const y of[1.45,H*.5+1.35])for(const z of[-W*.27,W*.22]){const lit=R()<.25;bag.bx('#f4f3ef',wx,y,z,.08,1.36,1.76);bag.add('box',lit?'glow':'glass',lit?'#ffdf9e':'#4a6076',wx-sd*.03,y,z,.05,1.22,1.62);bag.bx('#f4f3ef',wx-sd*.04,y,z,.05,1.24,.06)}
      if(R()<.6){bag.bx('#cfcac0',wx-sd*.45,H*.5+.45,W*.0,.9,.9,W*.7);for(let i=0;i<5;i++)if(R()<.8)bag.bx(['#fff','#e2452f','#7fb0d8','#f0c65a','#e7a5b5'][R()*5|0],wx-sd*.5,H*.5+1.55,-1.5+i*.6,.03,.7,.42,0,0,0,'cloth');tube(bag,'#ddd',[wx-sd*.5,H*.5+1.92,-W*.3],[wx-sd*.5,H*.5+1.92,W*.3],.02)}
      bag.bx('#e4e4e0',wx-sd*.25,.5,W*.42,.32,.6,.8);
      // 家と家の奥
      if(R()<.8){bag.at(s+R()*8,sd*(15+R()*6),-.2);const h2=5+R()*4;bag.bx(['#c9bfae','#b8c0c4','#d8d0c4'][R()*3|0],0,h2/2,0,7,h2,7);bag.add('gab','v','#454a52',0,h2,0,7.8,1.6,7.6)}}
    for(let s=s0+6;s<s1;s+=17){bag.at(s,R()*2-1);bag.add('cyl','metal','#6b6a68',0,.018,0,.32,.02,.32)}
    flush(s0,s1)}
  // 電線
  {const v=[],q=new T.Vector3(),w=new T.Vector3();for(let s=70;s<390;s+=36)for(const o of[-.75,-.3,.3,.75])for(let i=0;i<10;i++){const A=(t)=>wp(s+36*t,-3.15+o,gy(s+36*t)*0+lerp(gy(s),gy(s+36),t)+6.7-3.2*t*(1-t),q);A(i/10);v.push(q.x,q.y,q.z);A((i+1)/10);v.push(q.x,q.y,q.z)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:'#23262b'}));l.frustumCulled=false;scene.add(l);l.userData={s0:60,s1:420};chunks.push(l)}
  // 物の並び：つかむ物の拍を刻み、逆側に障害物
  const lay=(list,s,s1,g0,g1,w,ob)=>{let i=0,sd=R()<.5?-1:1,len=s1-s,a=s;while(s<s1){const u=(s-a)/len;let k=list[i%list.length];sd=R()<.72?-sd:sd;item(k,s,sd*(w*(.45+R()*.4)),(k==='nobori'?(sd<0?0:0):(R()-.5)*.7));if(R()<.42){const k2=list[(i+3)%list.length];if(k2!=='taxi'&&k!=='taxi')item(k2,s+2.5+R()*3,-sd*w*(.5+R()*.4),(R()-.5)*.7)}
    const g=lerp(g0,g1,u);if(i>0&&ob)ob(s+g*.55,sd,i,u);s+=g;i++}};
  lay(['gomi','ueki','jiten','post','cat','tomare','gomi','tanuki','baa','ueki','denchu','jihan'],64,404,12.5,16.5,2.3,(s,sd,i)=>{
    if(i%5===2){bar(s,'koji')}else if(i%3!==1)person(s,sd*(.3+R()*1.6),['gaku','sala','ol'][i%3],{v:-1.1})});
  function bar(s,t){ // 跳び越える横棒
    bag.at(s);if(t==='koji'){for(const x of[-2.1,-.7,.7,2.1]){bag.add('cone','v','#ee5a1e',x,.33,0,.15,.62,.15);bag.add('cyl','v','#fff',x,.35,0,.085,.12,.085)}for(let i=0;i<14;i++)bag.bx(i%2?'#17181a':'#f4c400',-2.28+i*.35,.5,0,.35,.07,.07)}
    else if(t==='kuruma'){bag.add('rbox','gloss','#c9ccd0',0,.3,0,1.6,.5,.6)}
    else{for(const x of[-2.4,2.4])bag.add('cyl','metal','#c9ccd0',x,.35,0,.05,.7,.05);tube(bag,'#d3202b',[-2.4,.55,0],[2.4,.55,0],.035,'gloss')}
    const q=O(s,0,9,.62,t,.3);flush(s-2,s+2)}

  // ===== 商店街 =====
  const [b0,b1]=Z.shop;
  for(let s0=b0;s0<b1;s0+=56){const s1=Math.min(b1,s0+56);
    bag.sweep('tile','#fff',s0,s1,[[-4.2,.012],[4.2,.012]],{su:3.2,sv:3.2});
    for(const sd of[-1,1])for(let s=s0+3.5;s<s1-2;s+=7){const i=R()*8|0;bag.at(s,sd*4.25);bag.add('pl','shop'+i,'#fff',0,1.72,0,7,3.45,1,0,-sd*Math.PI/2,0);
      bag.bx(['#d9cbb4','#c5b59d','#b8c0c4','#e4ddd0'][R()*4|0],sd*2,5.0,0,4,3.2,7);for(const z of[-1.7,1.7]){bag.bx('#f0efe9',-sd*.0,4.9,z,.12,1.3,1.8);bag.add('box','glass','#54697c',-sd*.05,4.9,z,.1,1.14,1.6)}
      const ac=['#c2402f','#2f7a3a','#1d4f8f','#e0a92e'][R()*4|0];for(let q=0;q<14;q++)bag.bx(q%2?'#f7f3e8':ac,-sd*.55,2.72,-3.25+q*.5,1.2,.035,.5,0,0,sd*.33,'cloth');
      if(R()<.7){const cc=['#d3202b','#1f55b5','#2e8b46','#f0b51f','#7a3f8a'][R()*5|0];bag.add('rbox','glow',cc,-sd*.75,3.75,2.6,.9,.62,.14);bag.bx('#fff',-sd*.75,3.75,2.69,.6,.1,.01);bag.bx('#fff',-sd*.75,3.60,2.69,.4,.06,.01)}
      if(i===5){bag.add('pl','noren','#fff',-sd*.12,2.35,0,2.4,.6,1,0,-sd*Math.PI/2,0)}
      if(R()<.6)for(let q=0;q<3;q++){bag.bx('#8a6238',-sd*.45,.22,-2+q*.85,.6,.42,.75);for(let e=0;e<9;e++)bag.add('sph','v',['#e2452f','#f08a24','#6aa84a','#f0c23a'][q],-sd*.45+(e%3-1)*.17,.47,-2+q*.85+((e/3|0)-1)*.2,.095,.09,.095)}}
    // アーケード
    const A=[];for(let i=0;i<=8;i++){const a=Math.PI*(i/8);A.push([Math.cos(a)*4.4,6.3+Math.sin(a)*1.7])}
    bag.sweep('roof','#cfe4f2',s0,s1,A,{step:4});
    for(let s=s0+1;s<s1;s+=7){bag.at(s);for(let i=0;i<8;i++)tube(bag,'#e9ecef',[A[i][0],A[i][1]-.05,0],[A[i+1][0],A[i+1][1]-.05,0],.055,'gloss');for(const x of[-4.1,4.1])bag.add('cyl','gloss','#e9ecef',x,3.1,0,.075,6.2,.075);
      bag.bx('#e9ecef',0,6.25,0,8.6,.07,.07);for(let i=0;i<7;i++){bag.add('sph','glow',['#ff7a5a','#ffd27a'][i%2],-2.7+i*.9,5.75-.12*Math.sin(i/6*Math.PI),0,.16,.2,.16)}}
    flush(s0,s1)}
  bag.at(b0+1);bag.add('pl','gate','#fff',0,5.0,.2,7.4,1.15,1);bag.bx('#1c5aa6',0,5.0,0,7.6,1.3,.3);for(const x of[-3.75,3.75])bag.add('cyl','gloss','#1c5aa6',x,2.6,0,.14,5.2,.14);
  flush(b0-3,b0+3);
  lay(['nobori','daikon','chochin','cat','gacha','pole','jiten','wagon','nobori','gomi','daikon','baa','tanuki'],420,738,14,18,2.4,(s,sd,i)=>{if(i%4===3)bar(s,'tape');else person(s,sd*(.2+R()*1.7),['ol','baaX','gaku','sala'][i%4]==='baaX'?'ol':['ol','ol','gaku','sala'][i%4],{v:i%2?-1:1.2,rot:i%2?0:Math.PI})});

  // ===== 駅 =====
  bag.sweep('stone','#fff',745,776,[[-6,.0],[6,.0]],{su:2.4,sv:2.4});
  bag.sweep('v','#dcdad3',745,776,[[-6,4.6],[-6,0]],{step:4});bag.sweep('v','#dcdad3',745,776,[[6,0],[6,4.6]],{step:4});bag.sweep('v','#efeee9',745,776,[[6,4.6],[-6,4.6]],{step:4});
  for(let s=748;s<776;s+=4){bag.at(s);for(const x of[-3,0,3])bag.add('box','glow','#f4faff',x,4.56,0,1.6,.04,.25)}
  bag.at(757);bag.add('pl','eki','#fff',0,3.6,0,7.4,1.1,1);bag.bx('#c8c6c0',0,3.6,-.1,7.6,1.2,.15);
  for(const x of[-5,5]){bag.at(752,x);bag.add('rbox','gloss','#2e7a4a',0,1.1,0,1.4,2.2,1);bag.add('box','glow','#cfeaff',0,1.4,.52,.8,.6,.02)}
  flush(743,777);
  for(const x of[-3.1,-1.05,1.05,3.1]){item('kaisatsu',761,x)}
  O(761,-3.1,.16,1.05,'kai',.8);O(761,-1.05,.16,1.05,'kai',.8);O(761,1.05,.16,1.05,'kai',.8);O(761,3.1,.16,1.05,'kai',.8);
  item('shoka',770,-2.2);item('jihan',749.5,2.9,-.5);person(766,.6,'sala',{v:1,rot:Math.PI});
  // 階段（見た目は段、走る面は坂）
  for(let s=775;s<810;s+=.7){bag.at(s+.35,0,0);bag.bx('#b5b2ac',0,-.32,0,7,.72,.71);bag.bx('#e0b400',0,.045,.33,7,.01,.05)}
  for(const x of[-3.55,3.55]){bag.sweep('v','#cfd6d8',775,840,x<0?[[x,3.4],[x,-.2]]:[[x,-.2],[x,3.4]],{step:2});bag.sweep('metal','#c9ccd0',775,811,x<0?[[x+.14,.95],[x+.05,.88]]:[[x-.05,.88],[x-.14,.95]],{step:2})}
  bag.sweep('roof','#dfe9ee',775,840,[[3.7,3.4],[-3.7,3.4]],{step:3});for(let s=777;s<840;s+=6){bag.at(s);bag.bx('#e6e8e8',0,3.36,0,7.2,.12,.12)}
  bag.sweep('stone','#e6e4de',810,841,[[-3.6,0],[3.6,0]],{su:2.4,sv:2.4});for(const x of[-1.7,1.7])bag.sweep('v','#f0c400',811,838,[[x-.15,.012],[x+.15,.012]],{step:2});
  flush(774,841);
  item('shoka',783,1.9);person(788,-1.1,'ol',{v:1.2,rot:Math.PI});person(797,1.2,'sala',{v:1,rot:Math.PI});item('tomare',803,-1.9);item('jihan',815,2.4,-.4);item('baa',823,-1.2,2.6);
  person(819,.2,'gaku',{v:0,rot:Math.PI});

  // ===== 電車の中 =====
  const [c0,c1]=[840,1046];
  bag.at(840);for(const x of[-2.25,2.25])bag.bx('#c9ced2',x*.76,1.5,0,1.0,3.1,.2,0,0,0,'metal');bag.bx('#c9ced2',0,2.62,0,3.4,.85,.2,0,0,0,'metal');bag.bx('#0d8a4f',0,2.5,.11,3.4,.1,.02);
  for(let s0=c0;s0<c1;s0+=41){const s1=Math.min(c1,s0+41);
    bag.sweep('v','#8f9496',s0,s1,[[-1.5,.0],[1.5,.0]],{step:2});bag.sweep('v','#7a8084',s0,s1,[[-.35,.006],[.35,.006]],{step:2});
    bag.sweep('v','#ecebe4',s0,s1,[[-1.5,.95],[-1.5,.4]],{step:2});bag.sweep('v','#ecebe4',s0,s1,[[1.5,.4],[1.5,.95]],{step:2});
    bag.sweep('v','#ecebe4',s0,s1,[[1.5,1.78],[1.42,2.2],[1.0,2.36],[-1.0,2.36],[-1.42,2.2],[-1.5,1.78]],{step:2});
    bag.sweep('cloth','#1f7a4c',s0,s1,[[-1.45,.92],[-1.32,.44],[-.98,.44],[-.96,.10]],{step:2});bag.sweep('cloth','#1f7a4c',s0,s1,[[.96,.10],[.98,.44],[1.32,.44],[1.45,.92]],{step:2});
    bag.sweep('pane','#bfe0f5',s0,s1,[[-1.5,1.78],[-1.5,.95]],{step:3});bag.sweep('pane','#bfe0f5',s0,s1,[[1.5,.95],[1.5,1.78]],{step:3});
    for(const x of[-.72,.72]){bag.sweep('metal','#d8dbde',s0,s1,[[x+.018,2.02],[x-.018,2.02]],{step:2});bag.sweep('glow','#fbfdff',s0,s1,[[x*1.0+.12,2.345],[x*1.0-.12,2.345]],{step:2})}
    for(let s=s0+1.5;s<s1;s+=3.4){for(const x of[-1.5,1.5]){bag.at(s,x);bag.bx('#e2e1da',0,1.37,0,.06,.86,.16)}}
    for(let s=s0+.6;s<s1;s+=.85)for(const x of[-.72,.72]){bag.at(s,x);bag.bx('#e8e2d0',0,1.92,0,.018,.2,.028);bag.add('tor','v','#f4f0e4',0,1.76,0,.055,.055,.10,0,0,0)}
    for(let s=s0+4;s<s1;s+=5.5){bag.at(s);bag.add('pl',(s|0)%2?'ad0':'ad1','#fff',0,2.12,0,.72,.42,1);for(const x of[-.98,.98])tube(bag,'#d8dbde',[x,.44,0],[x*.96,2.3,0],.016)}
    bag.at(s1);for(const x of[-1.35,1.35])bag.bx('#dfe2e2',x,1.2,0,.5,2.4,.14);bag.bx('#dfe2e2',0,2.28,0,2.4,.2,.14);
    flush(s0,s1)}
  for(let s=842;s<1040;s+=1.9)for(const sd of[-1,1])if(R()<.62&&(s%41>3))person(s,sd*1.18,['sala','ol','gaku'][R()*3|0],{deco:1,rot:-sd*Math.PI/2,sit:1});
  {let sd=1;for(let s=850,i=0;s<1036;s+=lerp(13,16,i/12),i++){sd=R()<.7?-sd:sd;item('tsuri',s,sd*.62);if(R()<.5)item('tsuri',s+4.5,-sd*.62);if(i%2)person(s+7.5,-sd*(.35+R()*.35),['sala','ol','gaku'][i%3],{rot:R()*6})}}
  // 先頭車両の出口の壁と線路の高架
  bag.sweep('v','#b9b6ae',770,1046,[[-4.4,-1.3],[-4.4,-.35],[-3.9,-.35],[-1.6,-.35]],{step:4});bag.sweep('v','#b9b6ae',770,1046,[[1.6,-.35],[3.9,-.35],[4.4,-.35],[4.4,-1.3]],{step:4});
  bag.at(1046.2);bag.bx('#a8a59d',0,-2.9,0,9,5.2,.5);
  flush(770,1047);

  // ===== オフィス街 =====
  const [d0,d1]=Z.off;
  for(let s0=1046.4;s0<d1;s0+=60){const s1=Math.min(d1,s0+60),ab={step:3,su:3,sv:3,abs:true};
    bag.sweep('stone','#fff',s0,s1,[[-4.6,.012],[4.6,.012]],{...ab,su:2.4,sv:2.4});
    bag.sweep('asph','#fff',s0,s1,[[-13,-.08],[-4.6,-.08]],ab);bag.sweep('asph','#fff',s0,s1,[[4.6,-.08],[13,-.08]],ab);
    for(const x of[-1,1]){bag.sweep('v','#a7a49d',s0,s1,x<0?[[-4.75,-.08],[-4.75,.05],[-4.55,.05],[-4.55,.0]]:[[4.55,0],[4.55,.05],[4.75,.05],[4.75,-.08]],{abs:true});bag.sweep('stone','#ddd',s0,s1,x<0?[[-17,.04],[-13,.04],[-13,-.08]]:[[13,-.08],[13,.04],[17,.04]],ab);
      for(let s=s0;s<s1;s+=8){bag.sweep('zebra','#fff',s,s+4,[[x*8.8-.07,-.066],[x*8.8+.07,-.066]],{step:2,abs:true})}
      for(let s=s0+4;s<s1;s+=15+R()*3){const h=26+R()*58,w=14,d=14,m=['fa','fb','fc'][R()*3|0];bag.at(s,x*(17+d/2),0);
        const g=new T.BoxGeometry(1,1,1),u=g.attributes.uv;for(let i=0;i<24;i++){const f=i/4|0;u.setXY(i,u.getX(i)*1.6,u.getY(i)*(h/26))}bag.add(g,m,'#fff',0,h/2+4,0,d,h,w);
        bag.bx('#4a4f56',0,2,0,d+.3,4,w+.2);bag.add('box','glow',['#ffe8b8','#dff0ff','#ffd9a0'][R()*3|0],-x*(d/2+.17),1.7,0,.04,2.6,w*.84);for(let q=-3;q<4;q++)bag.bx('#2a2d31',-x*(d/2+.2),2,q*1.9,.08,3.6,.12);
        bag.bx('#6b7076',0,h+4.4,0,d*.6,1.2,w*.6)}
      for(let s=s0+6;s<s1;s+=11){bag.at(s,x*5.0);bag.add('cyl','metal','#5a6066',0,.45,0,.045,.9,.045)}
      for(let s=s0+9;s<s1;s+=20){const c=['#f2f2f0','#2a2d33','#b3202a','#c9ced2','#1f3f7a'][R()*5|0];bag.at(s+R()*6,x*(6.9+(R()<.4?4:0)),-.08,x>0?Math.PI:0);bag.add('rbox','gloss',c,0,.62,0,1.7,.62,4.2);bag.add('rbox','glass','#26313b',0,1.13,-.15,1.5,.6,2.3);bag.add('rbox','gloss',c,0,1.43,-.15,1.4,.08,1.8);for(const X of[-.78,.78])for(const zz of[-1.3,1.3])bag.add('cyl','v','#17181a',X,.33,zz,.33,.2,.33,0,0,Math.PI/2);for(const X of[-.6,.6]){bag.add('box','glow','#fffbe8',X,.7,2.1,.3,.12,.03);bag.add('box','glow','#ff3a2a',X,.7,-2.1,.26,.12,.03)}}}
    flush(s0,s1)}
  // 交差点：車が横切る
  const cars=[];
  for(const s of[1130,1222,1318,1408]){bag.sweep('asph','#e8e8ea',s-4.4,s+4.4,[[-60,.016],[60,.016]],{abs:true,su:4,sv:4,step:2});for(const o of[-6,6])for(let x=-4.2;x<4.5;x+=1)bag.sweep('zebra','#fff',s+o-1.3,s+o+1.3,[[x-.26,.024],[x+.26,.024]],{abs:true,step:2});flush(s-8,s+8);
    for(let i=0;i<2;i++){const m=itemMesh('taxi');m.scale.setScalar(1);if(i){m.traverse(o=>{if(o.isMesh&&o.material===mats.gloss)o.material=mats.gloss.clone(),o.material.color.set('#7fb6e8')})}scene.add(m);const c={s:s+(i?2:-2),dir:i?1:-1,m,v:9+i*2,ph:R()*40,x:0};cars.push(c);const o=O(c.s,0,2.0,1.55,'kuruma',.9);o.car=c}}
  lay(['cone','juku','jihan','shingo','taxi','juku','jiten','post','cone','shingo','cat','taxi'],1062,1458,17.5,21,3.3,(s,sd,i)=>{for(const q of[1130,1222,1318,1408])if(Math.abs(s-q)<9)return;if(i%5===4)bar(s,'tape');else{person(s,sd*(.2+R()*2.4),['sala','ol','sala'][i%3],{v:1.4,rot:Math.PI});if(i%2)person(s+3,-sd*(1+R()*2),['ol','sala','gaku'][i%3],{v:-1.2})}});
  for(let s=1064;s<1460;s+=5)for(const sd of[-1,1])if(R()<.6)person(s+R()*4,sd*(14+R()*2),['sala','ol','gaku'][R()*3|0],{deco:1,v:sd*1.2,rot:sd>0?Math.PI:0});

  // ===== 会社 =====
  bag.sweep('stone','#fff',1470,1501,[[-7,.014],[7,.014]],{su:2.4,sv:2.4});
  bag.at(1470);for(const x of[-9.2,9.2])bag.bx('#39424d',x,4,0,10.4,8,.6);bag.bx('#39424d',0,6.4,0,9,4,.6);bag.add('pl','kaisha','#fff',0,5.2,.34,7.6,1.5,1);for(let i=0;i<4;i++)bag.add('box','fa','#fff',0,14+i*20,-12,28,20,24);
  for(const x of[-3.6,3.6])bag.bx('#cfe8f5',x,2.2,.1,1.5,4.4,.06,0,0,0,'pane');
  bag.sweep('v','#e6e2da',1470,1500,[[-7,5.2],[-7,0]],{step:5});bag.sweep('v','#e6e2da',1470,1500,[[7,0],[7,5.2]],{step:5});bag.sweep('v','#f2f0ea',1470,1500,[[7,5.2],[-7,5.2]],{step:5});
  for(let s=1474;s<1500;s+=5){bag.at(s);for(const x of[-4,0,4])bag.add('cyl','glow','#fff4dc',x,5.16,0,.6,.05,.6)}
  bag.at(1492,5);bag.add('rbox','gloss','#7a5233',0,.6,0,3,1.2,.9);
  bag.at(1500);for(const x of[-5.2,5.2])bag.bx('#d9d5cb',x,2.6,0,5.4,5.2,.3);bag.bx('#d9d5cb',0,3.95,0,6,2.6,.3);
  flush(1468,1502);
  bag.sweep('carpet','#fff',1500,1654,[[-6,.01],[6,.01]],{su:1.6,sv:1.6});
  bag.sweep('v','#e9e7e0',1500,1654,[[-6,2.75],[-6,0]],{step:6});bag.sweep('v','#e9e7e0',1500,1654,[[6,0],[6,2.75]],{step:6});bag.sweep('v','#f4f3ee',1500,1654,[[6,2.75],[-6,2.75]],{step:6});
  for(let s=1503;s<1652;s+=4){bag.at(s);for(const x of[-3.6,0,3.6])bag.add('box','glow','#f7fbff',x,2.73,0,1.3,.03,.3)}
  for(let s=1503;s<1650;s+=6)for(const x of[-1,1]){bag.at(s,x*5.96);bag.add('box','glow','#cfe4f7',0,1.6,0,.03,1.2,2.6);bag.bx('#f4f3ee',-x*.03,1.6,0,.04,1.2,.06)}
  const desks=[];
  for(let s=1508;s<1640;s+=3.3)for(const x of[-3.5,3.5]){bag.at(s,x);bag.bx('#d8c9ae',0,.72,0,1.5,.05,.85);for(const q of[-.7,.7])bag.bx('#8d9298',q,.36,0,.04,.72,.8);bag.bx('#c9ced2',0,.95,-.42,1.5,.5,.03);const r=x>0?-1:1;bag.bx('#1b1e22',0,1.06,-.2,.62,.38,.035);bag.add('box','glow',['#bfe0ff','#f4f7fa','#cdeccf'][R()*3|0],0,1.06,-.18,.57,.33,.005);bag.bx('#1b1e22',0,.82,-.2,.05,.2,.04);bag.bx('#e8e8e6',0,.755,.12,.5,.02,.17);bag.bx(['#fff','#f0c23a','#e2452f'][R()*3|0],.55,.79,.05,.1,.1,.1);desks.push([s,x])}
  // 打刻機
  bag.at(END+1.2);bag.bx('#7a5233',0,.42,0,2.0,.84,.7);bag.bx('#8d6340',0,.86,0,2.1,.05,.8);bag.add('rbox','gloss','#30353a',0,1.12,.05,.5,.52,.3,-.25);bag.add('pl','jikan','#fff',0,1.13,.225,.42,.46,1,-.25);
  bag.at(1653);bag.bx('#dfd9cc',0,1.4,0,12,2.8,.2);
  flush(1500,1656);
  [['kanyo',1476,-2],['copy',1484,1.9],['kanyo',1494,-1.6],['chair',1510,1.1],['mizu',1524,-1.5],['chair',1537,1.2],['copy',1552,-1.4],['kanyo',1566,1.5],['chair',1580,-1.1],['mizu',1595,1.5],['kanyo',1609,1.3],['bucho',1638,-.95]].forEach(([k,s,x])=>item(k,s,x,k==='bucho'?0:(R()-.5)));
  person(1489,-.5,'ol',{v:.8,rot:Math.PI});bar(1530,'tape');bar(1588,'tape');

  // 先に来ていた腕たち
  const sl=[['#f7d9e0','#d4587a'],['#dff0dc','#3f8f55'],['#fff0c8','#e08a24'],['#e4e0f4','#6a55b0'],['#d9e4ea','#40566a']].map(a=>sleeve(...a)),deskHands=[];
  const arm=(pts,m)=>{const c=new T.CatmullRomCurve3(pts),L=c.getLength(),g=new T.TubeGeometry(c,Math.min(240,Math.ceil(L*1.4)),.115,7),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i),u.getX(i)*L/1.1);const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  desks.forEach(([s,x],i)=>{if(R()<.18)return;const m=sl[i%5],sd=Math.sign(x),q=[];const e=Math.max(1503,s-14-R()*20);
    q.push(wp(s-.55,x,.86));q.push(wp(s-.95,x+sd*.1,.70));q.push(wp(s-1.3,x+sd*.25,.14));for(let t=s-4;t>e;t-=5)q.push(wp(t,sd*(5.0+.35*Math.sin(t+i)),.12));q.push(wp(e,sd*5.9,.12));
    const o=arm(q,m);o.userData={s0:e,s1:s};chunks.push(o);deskHands.push({s:s-.36,x,y:.86,ph:R()*6})});
  // 街でも並走している袖
  for(let i=0;i<5;i++){const q=[],sd=i%2?1:-1,st=1240+i*34;q.push(wp(st-4,sd*17,.12));for(let s=st;s<1500;s+=7)q.push(wp(s,sd*(4.15+.28*(i>>1)+.12*Math.sin(s*.4+i)),.13));q.push(wp(1503,sd*5.2,.12));const o=arm(q,sl[i]);o.userData={s0:st,s1:1503};chunks.push(o)}
  const hm=new T.InstancedMesh(shape('handL'),mats.v,deskHands.length);hm.frustumCulled=false;hm.castShadow=true;scene.add(hm);

  // 遠くの街
  {const n=420,g=new T.BoxGeometry(1,1,1),u=g.attributes.uv;for(let i=0;i<24;i++)u.setXY(i,u.getX(i)*2,u.getY(i)*2);const im=['fa','fb','fc'].map(k=>new T.InstancedMesh(g,mats[k],n/3)),M=new T.Matrix4(),q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3();
   for(let i=0;i<n;i++){const s=50+i/n*1500,sd=i%2?1:-1,near=s>740&&s<1060,x=sd*((near?12:s>1040?48:34)+R()*90),h=near?4+R()*(Math.abs(x)>30?26:7):s>1040?30+R()*80:7+R()*20;wp(s,x,h/2-.5,P);let bad=false;for(let t=40;t<1660;t+=12){wp(t,0,0,S);if(Math.hypot(S.x-P.x,S.z-P.z)<(t>1040?40:t>740?11:27)){bad=true;break}}if(bad)h&&P.setY(-200);fr(s,F);q.setFromAxisAngle(new T.Vector3(0,1,0),-F.h);S.set(9+R()*9,h,9+R()*9);if(near)S.multiply(new T.Vector3(.7,1,.7));M.compose(P,q,S);im[i%3].setMatrixAt(i/3|0,M)}
   im.forEach(m=>{m.frustumCulled=false;scene.add(m)})}
  {const g=new T.PlaneGeometry(6000,6000);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#83827a',roughness:1}));m.position.y=-.45;scene.add(m)}

  // ===== 人の描画 =====
  const types=['sala','ol','gaku'],ppl={};for(const t of types){const mk=(n,c)=>{const m=new T.InstancedMesh(shape(n),mats.v,c);m.frustumCulled=false;m.castShadow=true;m.count=0;scene.add(m);return m};ppl[t]={b:mk(t,70),l:mk(t+'L',300)};}
  const M=new T.Matrix4(),L=new T.Matrix4(),Q=new T.Matrix4(),P=new T.Vector3(),colr=new T.Color();
  function update(s,t,dt,back){
    for(const c of chunks){const u=c.userData;c.visible=u.s1>s-(back?60:30)&&u.s0<s+(back?60:190)}
    for(const i of items)if(!i.held)i.m.visible=!i.gone&&i.s>s-(back?60:8)&&i.s<s+(back?20:170);
    for(const k in ppl){ppl[k].b.count=0;ppl[k].l.count=0}
    for(const p of people){if(!p.t0&&p.s<s+120)p.t0=t;const ps=p.cur=p.s+(p.t0&&p.v?p.v*Math.min(7,t-p.t0):0);
      if(ps<s-(back?60:6)||ps>s+(back?12:120))continue;const B=ppl[p.t];if(B.b.count>=70)continue;
      const w=p.v?Math.sin(t*7+p.ph):0,sit=p.sit?-.42:0;let fall=0;if(p.hit!=null){fall=Math.min(1,(t-p.hit)*3.2)}
      fr(ps,F);wp(ps,p.x+(p.dx||0)*fall,gy(ps)+sit+Math.abs(w)*.03+(fall?Math.sin(Math.min(1,fall)*Math.PI)*.5:0),P);
      M.makeRotationY(-F.h+p.rot+fall*2.2);if(fall)M.multiply(Q.makeRotationZ((p.dx>0?-1:1)*fall*.5));M.setPosition(P);
      const n=B.b.count++;B.b.setMatrixAt(n,M);B.b.setColorAt(n,colr.setScalar(p.tint));
      if(p.sit){for(const e of[-1,1])for(const kn of[0,1]){L.makeRotationX(kn?-.12:-1.5).scale(P.set(1,.52,1)).setPosition(e*.10,kn?.94:.96,kn?.46:.04);L.premultiply(M);const j=B.l.count++;B.l.setMatrixAt(j,L);B.l.setColorAt(j,colr.setScalar(p.tint))}}else for(const e of[-1,1]){L.makeRotationX(p.sit?-1.45:e*w*.55).setPosition(e*.09,.90+(p.sit?.0:0),p.sit?.05:0);L.premultiply(M);const j=B.l.count++;B.l.setMatrixAt(j,L);B.l.setColorAt(j,colr.setScalar(p.tint))}}
    for(const k in ppl)for(const m of[ppl[k].b,ppl[k].l]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
    for(const c of cars){const vis=Math.abs(c.s-s)<150;c.m.visible=vis;c.x=c.dir*(((t*c.v+c.ph)%46)-23);if(vis){fr(c.s,F);wp(c.s,c.x,.0,c.m.position);c.m.rotation.y=-F.h+(c.dir>0?Math.PI/2:-Math.PI/2)}}
    hm.visible=s>1380;if(hm.visible){deskHands.forEach((d,i)=>{fr(d.s,F);wp(d.s,d.x,d.y+.02*Math.abs(Math.sin(t*9+d.ph)),P);M.makeRotationY(-F.h).multiply(Q.makeRotationX(-.12+.1*Math.sin(t*13+d.ph))).scale(P.clone().set(2,2,2)).setPosition(P);hm.setMatrixAt(i,M)});hm.instanceMatrix.needsUpdate=true}
  }
  items.sort((a,b)=>a.s-b.s);
  return{items,obs,people,cars,update,chunks,futon,sl};
}
