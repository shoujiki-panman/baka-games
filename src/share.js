// 結果を1枚の絵にして、端末の共有・Xの投稿画面・保存に渡す。どのゲームからも使える
import {copy} from './copy.js';
/* いまの3D画面を、投稿向きの縦長（4:5）で描き直して写し取る。up は絵を上へずらす割合、wide は引きの強さ */
export function shot(K,{w=1080,h=1350,up=0,wide=0}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const {R,cam,comp,fin}=K;
 R.setPixelRatio(1);R.setSize(w,h,false);comp.setPixelRatio(1);comp.setSize(w,h);cam.aspect=w/h;fin.asp.value=w/h;const f=cam.fov;cam.fov=f+wide;if(up)cam.setViewOffset(w,h,0,up*h,w,h);cam.updateProjectionMatrix();comp.render();
 c.getContext('2d').drawImage(R.domElement,0,0,w,h);cam.fov=f;cam.clearViewOffset();K.size();comp.render();return c}
/* 長い文を、幅に収まるように折る */
export function wrap(x,t,w,max=2){const L=[''];for(const ch of t){if(x.measureText(L.at(-1)+ch).width>w&&!/[、。」』！？]/.test(ch)){if(L.length===max){L[max-1]=L[max-1].slice(0,-1)+'…';break}L.push('')}L[L.length-1]+=ch}return L}
const touch=matchMedia('(pointer:coarse)').matches;
/* send: 絵つきで見せるボタン、post: Xのボタン。get() は {canvas,text,url,name} を返す */
export function shareButtons(send,post,get,L=['画像を用意しています','画像つきで見せる']){let file=null,busy=false;const can=()=>touch&&!!file&&!!navigator.canShare?.({files:[file]});
 const label=()=>{send.textContent=(L[2]?.()||'')+(can()?L[1]:'画像を保存')};
 const save=()=>{const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4);send.textContent='保存しました'};
 send.onclick=async()=>{if(!file||busy)return;const d=get();if(!can())return save();busy=true;try{await navigator.share({files:[file],text:`${d.text}\n${d.url}`})}catch(e){if(e.name!=='AbortError')save()}busy=false};
 post.onclick=()=>{const d=get(),t=`${d.text}\n${d.url}`;if(!open('https://x.com/intent/post?text='+encodeURIComponent(t),'_blank'))copy(t).then(k=>post.textContent=k?'文をコピーしました':'開けませんでした')};
 /* 共有は押した瞬間にしか開けないので、絵は結果が出た時に作っておく */
 return()=>{file=null;send.disabled=true;send.textContent=L[0];post.textContent='Xに投稿';const d=get();d.canvas.toBlob(b=>{file=new File([b],d.name+'.jpg',{type:'image/jpeg'});send.disabled=false;label()},'image/jpeg',.92)}}

/* ---- どのゲームでも使う、結果の1枚 ---- */
const $=i=>document.getElementById(i),SYS='"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",sans-serif',SITE='https://shoujiki-panman.github.io/baka-games/';
/* 結果画面に並んでいる数字を、そのまま読む */
export const nums=()=>{const d=[...document.querySelectorAll('#over dl>*')];return d.filter(e=>e.tagName==='DT').map((e,i)=>[e.textContent,d.filter(e=>e.tagName==='DD')[i].textContent])};
/* 写し取った絵 c に、上はゲームの名前、下は結果を書く。col は札の色、ink は札の字の色 */
export function poster(c,{title,font,col='#d3201e',ink='#fff',head,sub='',st=[],path,wt=400}){const x=c.getContext('2d'),W=c.width,H=c.height,F=z=>`${wt} ${z}px ${font},${SYS}`,S=z=>`900 ${z}px ${SYS}`;
 const g=(a,b,k)=>{const q=x.createLinearGradient(0,a,0,b);q.addColorStop(0,`rgba(8,6,10,${k})`);q.addColorStop(.45,`rgba(8,6,10,${k*.72})`);q.addColorStop(1,'rgba(8,6,10,0)');x.fillStyle=q;x.fillRect(0,Math.min(a,b),W,Math.abs(b-a))};
 const fit=(t,w,z,f,lo=24)=>{do x.font=f(z);while(x.measureText(t).width>w&&(z-=2)>lo);return z};
 x.textBaseline='alphabetic';x.textAlign='left';x.lineJoin='round';
 g(0,260,.5);{const z=fit(title,W-200,60,F),w=x.measureText(title).width;x.fillStyle=col;x.fillRect(48,48,w+56,z*1.55);x.fillStyle=ink;x.fillText(title,76,48+z*1.14)}
 x.font=S(37);const L=wrap(x,sub,W-112,2),n=L.length-1,up=n*52;g(H,H-660-up,.95);
 fit(head,W-116,190,F);x.strokeStyle=ink==='#fff'?col:ink;x.lineWidth=26;x.strokeText(head,56,H-300-up);x.fillStyle=ink==='#fff'?'#fff':col;x.fillText(head,56,H-300-up);
 x.fillStyle='#fff';x.font=S(37);L.forEach((l,i)=>x.fillText(l,58,H-226-up+i*52));
 let v=46;const ws=()=>st.map(([a,b])=>{x.font=S(25);const q=x.measureText(a).width;x.font=F(v);return Math.max(q,x.measureText(b).width)}),sum=()=>ws().reduce((a,b)=>a+b+44,-44);while(st.length&&sum()>W-116&&v>24)v-=2;
 let px=58;ws().forEach((w,i)=>{x.font=S(25);x.fillStyle='#ffd24a';x.fillText(st[i][0],px,H-156);x.font=F(v);x.fillStyle='#fff';x.fillText(st[i][1],px,H-104);px+=w+44});
 x.textAlign='right';x.font=`700 25px ${SYS}`;x.fillStyle='#ffffffcc';x.fillText(SITE.slice(8)+path,W-56,H-40);return c}
/* いま画面に出ている絵（重ねた絵は順に）を、縦長（4:5）に切り取る。oy は上下のどこを使うか */
export function cover(S,oy=.5){const c=document.createElement('canvas'),W=c.width=1080,H=c.height=1350,x=c.getContext('2d');for(const s of S){const k=Math.max(W/s.width,H/s.height),w=W/k,h=H/k;x.drawImage(s,(s.width-w)/2,(s.height-h)*oy,w,h,0,0,W,H)}return c}
/* #sh と #xp のボタンを、そのゲームの結果につなぐ。返り値を、結果の画面を出したあとに呼ぶ。
   o: path,title,font,col,ink / bg() 絵のもと / card() {head,sub,st} / text() 投稿の文 */
export function sharer(o){let c=null,t=0;const base=()=>({head:$('ot')?.textContent,sub:$('os')?.textContent,st:nums()});
 const ready=shareButtons($('sh'),$('xp'),()=>({canvas:c,text:o.text(),url:SITE+o.path+'/',name:o.path}),['画像を準備中','画像で見せる',o.pre]);
 const box=$(o.over||'over'),on=o.on||(()=>box.classList.contains('p')?box.classList.contains('on'):!box.hidden);
 return()=>{$('sh').disabled=true;$('sh').textContent='画像を準備中';$('xp').textContent='Xに投稿';clearTimeout(t);/* 先に結果の画面を見せてから作る */t=setTimeout(()=>{if(!on())return;try{c=poster(o.bg(),{...o,...base(),...o.card?.()})}catch(e){console.warn(e);$('sh').textContent='画像なし';return}ready()},o.wait??350)}}
