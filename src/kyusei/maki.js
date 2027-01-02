// 占いの結果。紫に染めた紙に、金の字。一画面ずつ切りかえて読む
import * as D from './data.js';
import {shareButtons,poster,cover} from '../share.js';
const SN=s=>D.ST[s][0].slice(0,2);
const $=i=>document.getElementById(i),KAN=['','一','二','三','四','五','六','七','八','九','十','十一','十二'];
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},lab=k=>D.MP[k][1],NM=s=>D.ST[s][0],ten=a=>a.join('、');
function ban(s){ // 今年の盤（上が南）
 const K=D.kata(s),P={離:[0,-1],坤:[.71,-.71],兌:[1,0],乾:[.71,.71],坎:[0,1],艮:[-.71,.71],震:[-1,0],巽:[-.71,-.71],中:[0,0]},oct=r=>Array.from({length:8},(_,i)=>{const a=Math.PI/8+i*Math.PI/4;return(Math.cos(a)*r).toFixed(1)+','+(Math.sin(a)*r).toFixed(1)}).join(' ');
 let g='';for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,c=Math.cos(a),n=Math.sin(a);g+=`<path d="M${c*33} ${n*33}L${c*100} ${n*100}"/>`}
 let o=`<svg viewBox="-130 -130 260 260" role="img" aria-label="2027年の九星の盤"><g fill="none" stroke="#d9a951" stroke-width="1.2"><polygon points="${oct(104)}" stroke-width="2.600"/><polygon points="${oct(99)}" stroke-width=".8"/><polygon points="${oct(34)}"/>${g}</g>`;
 for(const k in P){const q=D.inP(k,D.C),[x,y]=P[k],r=70,me=q===s,d=D.dir[k];if(me)o+=`<circle cx="${x*r}" cy="${y*r}" r="25" fill="var(--st)" opacity=".26"/><circle cx="${x*r}" cy="${y*r}" r="25" fill="none" stroke="#ffe3a0" stroke-width="1.800"/>`;
  o+=`<text x="${x*r}" y="${y*r+(me?10:9)}" font-size="${me?31:26}" fill="${me?'#fff3cf':'#cfa35c'}" text-anchor="middle">${D.NUM[q]}</text>`;
  if(d){const b=K.bad[k],ok=K.ok.includes(k);o+=`<text x="${x*117}" y="${y*117+6}" font-size="${d.length>1?13:16}" fill="${ok?'#ffe08a':b?'#d98aa0':'#bfa2d6'}" text-anchor="middle">${d}</text>`;if(ok)o+=`<text x="${x*117}" y="${y*117+(d.length>1?21:y>0?-9:22)}" font-size="13" fill="#ffe08a" text-anchor="middle">吉</text>`}}
 return o+'</svg>'}
const PX={};export const ready=s=>{(PX[s]??=new Image()).src=`a/k${s}.webp`}; // 選んだときに絵を先に取る
// 波の図。山が高いほど動きやすい。押すと、その年・その月の読みが出る
function nami(v,top,bot,now,pick,say){const n=v.length,W=n*30,H=104,y=a=>H-12-a*(H-30),x=i=>i*30+15,P=v.map((a,i)=>[x(i),y(a)]);let d=`M${P[0]}`;for(let i=0;i<n-1;i++){const c=(P[i][0]+P[i+1][0])/2;d+=`C${c} ${P[i][1]} ${c} ${P[i+1][1]} ${P[i+1]}`}
 const w=el('div','nami');w.style.setProperty('--n',n);w.innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c66e" stop-opacity=".46"/><stop offset="1" stop-color="#f0c66e" stop-opacity="0"/></linearGradient></defs><path d="${d}L${x(n-1)} ${H}L${x(0)} ${H}Z" fill="url(#ng)"/><path d="${d}" fill="none" stroke="#f3cf85" stroke-width="2.400" stroke-linecap="round"/>${P.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="${i===now?6.5:3.4}" fill="${i===now?'var(--st)':'#ffe7a8'}" stroke="#fff3cf" stroke-width="${i===now?2:0}"/>`).join('')}</svg>`;
 const g=el('div','kol'),out=el('p','say'),B=v.map((_,i)=>{const b=el('button',i===now?'now':'');b.append(el('span','tl',top[i]),el('span','bl',bot[i]));b.setAttribute('aria-label',bot[i]+' '+top[i]);b.onclick=()=>set(i);g.append(b);return b}),set=i=>{B.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));out.textContent=say(i)};out.setAttribute('aria-live','polite');w.append(g);set(pick);return[w,out]}
const gyo=(L,c='')=>{const o=el('div','gyo '+c);for(const[a,...t]of L){const d=el('div');d.append(el('h4','',a));const q=el('div');t.forEach((x,i)=>q.append(el('p',i?'do':'',x)));d.append(q);o.append(d)}return o};
function kotoshi(s,r){ // 今年をひとことで
 const p=el('section','p1'),e=el('div','e'),i=el('img');i.alt='';i.decoding='async';i.onerror=()=>e.remove();i.src=`a/k${s}.webp`;e.append(i);const L=[D.YEAR-1,D.YEAR,D.YEAR+1].map(y=>lab(D.at(s,D.starOf(y)))),row=el('div','sr'),sh=el('button','bt k'),xp=el('button','bt k'),go=el('a','ot','ほかのゲーム');go.href='../';row.append(sh,xp);
 // 絵が届いたら、結果の1枚を作る
 let c=null;const mk=shareButtons(sh,xp,()=>({canvas:c,text:`${NM(s)}の2027年は「${r.t}」。\n去年は「${L[0]}」、今年は「${L[1]}」、来年は「${L[2]}」。`,url:'https://shoujiki-panman.github.io/baka-games/kyusei/',name:'kyusei'}),['画像を準備中','画像で見せる']);sh.disabled=true;sh.textContent='画像を準備中';xp.textContent='Xに投稿';
 i.onload=()=>document.fonts.ready.then(()=>{const q=document.createElement('canvas');q.width=i.naturalWidth;q.height=i.naturalHeight;q.getContext('2d').drawImage(i,0,0);c=poster(cover([q]),{title:'九星の朝',font:'"Zen Antique","Shippori Mincho B1"',col:'#5a2a86',head:r.t,sub:`${NM(s)}の2027年`,st:[['去年',L[0]],['今年',L[1]],['来年',L[2]]],path:'kyusei'});mk()});
 p.append(el('p','ov','二〇二七年は'),el('h2','',r.t),e,el('p','tx',r.s),row,go);return p}
function riyu(s,r){ // なぜそう言えるか
 const Y=D.YEAR,ys=Array.from({length:11},(_,i)=>Y-9+i),K=ys.map(y=>D.at(s,D.starOf(y))),p=el('section','p2');
 const[w,o]=nami(K.map(k=>D.MP[k][0]),K.map(lab),ys.map(y=>String(y).slice(2)+'年'),9,0,i=>{const y=ys[i],q=D.MP[K[i]];return i===9?`今年は「${q[1]}」。${q[2]}です。`:i===10?`来年は「${q[1]}」。${r.x}。`:i===0?`${y}年も「${q[1]}」年。${q[3]}。`:`${y}年は「${q[1]}」の年。${q[3]}。`});
 p.append(el('h3','','なぜ、そう言えるのか'),gyo([['去年',`「${lab(K[8])}」年。${r.u}`],['今年',`「${lab(K[9])}」年。${r.n}`],['だから',r.d]],'s3'),el('p','tx sm ue','星は九つの場所を一年に一つずつ動き、九年で一周します。年を押すと、ふり返れます。'),w,o);return p}
const toshi=(h,ys,T)=>s=>{const p=el('section','p6'),o=gyo(ys.map((y,i)=>[String(y),...T[s][i]]),'s6');ys.forEach((y,i)=>o.children[i].firstChild.append(el('small','',lab(D.at(s,D.starOf(y))))));p.append(el('h3','',h),o);return p};
const kako=toshi('これまでがこうだから、今年は',[2026,2025,2024,2023,2018],D.JO),mirai=toshi('この先に備えて、今年のうちに',[2028,2029,2030,2031,2036],D.SAKI); // 2018と2036は、今年と同じ場所
function unsei(s,r){const p=el('section','p3');p.append(el('h3','','起きやすいことと、どうするか'),gyo(['仕事','お金','人','体'].map((a,i)=>[a,...r.r[i]])));return p}
function tsuki(s,r){ // 十二か月を一目で
 const K=Array.from({length:12},(_,i)=>D.at(s,D.monthC(i+1))),t=new Date(),c=t.getFullYear()===D.YEAR?t.getMonth():6,p=el('section','p4');
 const[w,o]=nami(K.map(k=>D.MP[k][0]),K.map(lab),K.map((_,i)=>i+1+'月'),6,c,i=>`${i+1}月は「${lab(K[i])}」。${D.MP[K[i]][4]}${i===6?'年と月の場所が重なり、今年の特徴がいちばん強く出ます。':''}`);
 p.append(el('h3','','いつ動いて、いつ休むか'),el('p','tx sm','月も同じ順番で回ります。高い月に動いて、低い月に休みます。'),w,o,el('h3','nx','この一年の使い方'),el('p','tx',r.m));return p}
function houi(s){ // 方位と相性
 const k=D.at(s,D.C),K=D.kata(s),q=D.gogyo(s),p=el('section','p5'),f=el('div','fig');f.innerHTML=ban(s);const W=(a,b)=>D.WAKE[a+b],ow=K.own.filter(a=>!['坎','離','艮'].includes(a)).map(a=>D.dir[a]);
 const yo=`${ten(K.ok.map(a=>`${D.dir[a]}（${SN(D.inP(a,D.C))}）`))}${K.ok.length>2?'。':'。相性のよい星がいます。'}`;
 const wa=`北、南、北東は全員。五黄がいる北と、その向かいの南、干支「未」の向かいの北東です。${ow.length?`あなたは${ow.join('と')}も。自分のいる所と、その向かいです。`:''}`;
 const ai=`助けてくれるのは${ten(q.tasuke.map(SN))}（${W(q.oya,q.e)}）。力を貸すのは${ten(q.kasu.map(SN))}（${W(q.e,q.ko)}）。${q.onaji.length?`話が早いのは、同じ「${q.e}」の${ten(q.onaji.map(SN))}。`:''}`;
 p.append(el('h3','','今年の方位と、相性'),f,gyo([['よい',yo],['避ける',wa],['相性',ai]],'s5'),el('p','fn','九星気学の2027年の盤による占いです。年は2月4日、月は毎月4日から8日ごろに切りかわり、1月は前の年の盤で見ています。山の高さは目安で、見方は流派でちがいます。'));return p}
const TAB=[['今年',kotoshi],['理由',riyu],['過去',kako],['未来',mirai],['運勢',unsei],['月',tsuki],['方位',houi]];
export function scroll(s){
 const r=D.R[s],m=$('kami');m.textContent='';const hd=el('header'),bk=el('button','mo','星を選ぶ');bk.onclick=()=>$('back').click();hd.append(bk,el('p','hs',NM(s)));
 const nav=el('nav','tab'),B=[],box=el('div','box');nav.setAttribute('role','tablist');const go=i=>{B.forEach((b,j)=>b.setAttribute('aria-selected',i===j));box.replaceChildren(TAB[i][1](s,r));box.scrollTop=0;box.dataset.i=i};
 TAB.forEach(([t],i)=>{const b=el('button','',t);b.setAttribute('role','tab');b.onclick=()=>{if(+box.dataset.i!==i)go(i)};B.push(b);nav.append(b)});
 let x0=null,y0=0;box.onpointerdown=e=>{x0=e.clientX;y0=e.clientY};box.onpointerup=e=>{if(x0===null)return;const dx=e.clientX-x0,dy=e.clientY-y0,i=+box.dataset.i+(dx<0?1:-1);x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2&&TAB[i])go(i)};box.onpointercancel=()=>x0=null;
 m.append(hd,box,nav);go(0)}
