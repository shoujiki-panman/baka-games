// 自動運転でコースを走らせ、難しさを見る。 node tools/cake-bot.mjs
import {Sim,kap,N,CORNERS,RV,clamp} from '../src/cake-sim.js';
// lag:反応(秒) noise:指のぶれ inn:内側への寄せ early:切り始めの早さ max:切る深さの上限
export function pilot(o,seed=1){let H=[],r=seed*131+7,nz=0;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;return (s,dt=1/60)=>{nz+=(rnd()-.5)*o.noise*dt*60*.25-nz*dt*3;
  const la=s.s+s.v*(.22+o.lag),k=kap(la),tight=Math.abs(k)>1/45,g=s.tk.s-s.s,P=RV[s.tk.i];
  const go=!s.tk.gone&&!s.tk.fly&&g>-6&&g<20,side=s.tk.n>.3?-1:1;const inn=go?clamp(s.tk.n+side*(P.hw+1.6),-2.9,2.9):Math.sign(k)*(tight?o.inn:.5);
  const want=clamp((inn-s.n)*.11,-.22,.22),kv=kap(s.s+s.v*(.10+o.lag))*s.v*s.v,ax=(want-s.chi)*s.v*3;let t;
  if(s.drift){const D=s.drift,q=(kv+ax-.92*kap(s.s)*s.v*s.v+s.chi*s.v)/17*D+.40;t=(q-.06)/.8*D;if(kap(s.s+s.v*.18)*D<1/70)t=0}
  else{t=(kv+ax-.72*kap(s.s)*s.v*s.v+s.chi*s.v*.9)/8;if(tight&&Math.abs(kap(s.s+s.v*o.early))>1/60&&!o.grip&&!s.done)t=Math.sign(k)*.95;else t=clamp(t,-.49,.49)}
  H.push(clamp(clamp(t,-(o.max||1),o.max||1)+nz,-1,1));const L=Math.round(o.lag/dt),h=H[Math.max(0,H.length-1-L)];if(H.length>60)H.shift();return [h,true]}}
export const P={'流さない人':{lag:.12,noise:.1,inn:1.5,early:.2,grip:1,max:.5},'初めての人':{lag:.26,noise:.7,inn:.8,early:.10},'慣れた人':{lag:.17,noise:.35,inn:1.5,early:.2},'名人':{lag:.08,noise:.1,inn:1.7,early:.42}};
export function drive(o,seed){const s=new Sim(seed),f=pilot(o,seed);s.cnt={};let T=0;while(!s.done&&T<200){T+=1/60;s.step(1/60,...f(s));for(const [k,v] of s.ev){s.cnt[k]=(s.cnt[k]||0)+1;if(k==='pass')(s.pt??=[]).push(s.t|0)}s.ev.length=0}return s}
if(globalThis.process?.argv?.[1]?.endsWith('cake-bot.mjs')){console.log('コース',N,'m 勝負どころ',CORNERS.length,'か所');for(const [k,o] of Object.entries(P)){const R=[];for(let i=1;i<=16;i++)R.push(drive(o,i));const a=(f,d=1)=>(R.reduce((x,s)=>x+f(s),0)/R.length).toFixed(d);console.log(k.padEnd(6,'　'),'時間',a(s=>s.t),'抜いた',R.map(s=>s.passed).join(''),'ドリフト',a(s=>s.drifts),'連続',a(s=>s.best_ch),'加速',a(s=>s.cnt.boost||0),'寄せ',a(s=>s.best>8?200:s.best*100,0),'激突',a(s=>s.rails),'スピン',a(s=>s.spins),'ケーキ',a(s=>s.integ,0),'いちご落',a(s=>s.b.filter(b=>b.off).length),'最高',a(s=>s.vmax*3.6,0),'km/h',(R[0].pt||[]).join())}}
