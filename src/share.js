// 結果を1枚の絵にして、端末の共有・Xの投稿画面・保存に渡す。どのゲームからも使える
import {copy} from './inapp.js';
/* いまの3D画面を、投稿向きの縦長（4:5）で描き直して写し取る。up は絵を上へずらす割合、wide は引きの強さ */
export function shot(K,{w=1080,h=1350,up=0,wide=0}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const {R,cam,comp,fin}=K;
 R.setPixelRatio(1);R.setSize(w,h,false);comp.setPixelRatio(1);comp.setSize(w,h);cam.aspect=w/h;fin.asp.value=w/h;const f=cam.fov;cam.fov=f+wide;if(up)cam.setViewOffset(w,h,0,up*h,w,h);cam.updateProjectionMatrix();comp.render();
 c.getContext('2d').drawImage(R.domElement,0,0,w,h);cam.fov=f;cam.clearViewOffset();K.size();comp.render();return c}
/* 長い文を、幅に収まるように折る */
export function wrap(x,t,w,max=2){const L=[''];for(const ch of t){if(x.measureText(L.at(-1)+ch).width>w&&!/[、。」』！？]/.test(ch)){if(L.length===max){L[max-1]=L[max-1].slice(0,-1)+'…';break}L.push('')}L[L.length-1]+=ch}return L}
const touch=matchMedia('(pointer:coarse)').matches;
/* send: 絵つきで見せるボタン、post: Xのボタン。get() は {canvas,text,url,name} を返す */
export function shareButtons(send,post,get){let file=null,busy=false;const can=()=>touch&&!!file&&!!navigator.canShare?.({files:[file]});
 const label=()=>{send.textContent=can()?'画像つきで見せる':'画像を保存'};
 const save=()=>{const a=document.createElement('a'),u=URL.createObjectURL(file);a.href=u;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2e4);send.textContent='保存しました'};
 send.onclick=async()=>{if(!file||busy)return;const d=get();if(!can())return save();busy=true;try{await navigator.share({files:[file],text:`${d.text}\n${d.url}`})}catch(e){if(e.name!=='AbortError')save()}busy=false};
 post.onclick=()=>{const d=get(),t=`${d.text}\n${d.url}`;if(!open('https://x.com/intent/post?text='+encodeURIComponent(t),'_blank'))copy(t).then(k=>post.textContent=k?'文をコピーしました':'開けませんでした')};
 /* 共有は押した瞬間にしか開けないので、絵は結果が出た時に作っておく */
 return()=>{file=null;send.disabled=true;send.textContent='画像を用意しています';post.textContent='Xに投稿';const d=get();d.canvas.toBlob(b=>{file=new File([b],d.name+'.jpg',{type:'image/jpeg'});send.disabled=false;label()},'image/jpeg',.92)}}
