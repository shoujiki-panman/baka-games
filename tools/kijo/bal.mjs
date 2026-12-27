import fs from'fs';import{startPose}from'../baka-games/src/kijo/track.js';import*as Fd from'../baka-games/src/kijo/field.js';import{War,S}from'../baka-games/src/kijo/war.js';
const D=new Float32Array(new Uint8Array(fs.readFileSync('/home/claude/w/hi2.f32')).buffer),a=Math.atan2(1,.9),P=startPose([0,-Math.cos(a),-Math.sin(a)]),F=Fd.build(D,224,392,.72*392,P);
const pr=(x,z)=>{const r=P.R,t=P.t,c=r[6]*x+r[8]*z+t[2];const k=.72*1920*.4396;return[(r[0]*x+r[2]*z+t[0])/c*k/390+.5,(r[3]*x+r[5]*z+t[1])/c*k/844+.5,c]};
const inV=(x,z)=>{const[u,v,c]=pr(x,z);return c>.2&&c<2.0&&u>.045&&u<.955&&v>.12&&v<.87};
const src=fs.readFileSync('/home/claude/baka-games/src/kijo.js','utf8');const WAVES=eval(src.match(/const WAVES=(\[.*?\]);/s)[1]);
const fx=new Proxy({},{get:()=>()=>{}});
const spawn=(w,v,n)=>{const c=[];for(let k=0;k<Fd.NX*Fd.NZ;k++)if(w.walk[k]){const x=Fd.X0+(k%Fd.NX+.5)*Fd.CELL,z=Fd.Z0+((k/Fd.NX|0)+.5)*Fd.CELL;const q=pr(x,z);c.push([q[0],q[1],x,z])}const o=[];for(let i=0;i<n;i++){const u=.14+.72*(n>1?i/(n-1):.5),V=v+(i%2)*.035;let b,bd=1e9;for(const p of c){let d=Math.hypot((p[0]-u)*.7,(p[1]-V)*1.6);for(const q of o)if(Math.hypot(q[0]-p[2],q[1]-p[3])<.075)d+=.6;if(d<bd){bd=d;b=p}}o.push([b[2],b[3]])}return o};
function wave(i,n,mode){const c=WAVES[i],w=new War(F,inV,fx);Object.assign(w,{skill:c.skill,nades:c.nades,push:c.push,gGap:c.gap||9});spawn(w,.77,n).forEach(p=>w.add('b',...p));spawn(w,.16,c.n).forEach((p,j)=>{const u=w.add('o',...p);u.role=j<(c.fl||0)?'flank':'line';u.think=Math.random()*1.3+.3});
  let t=0,fr=3,ct=0,mk=0;while(t<240){w.step(1/30);t+=1/30;ct-=1/30;mk-=1/30;const B=w.mates('b'),O=w.mates('o');if(!B.length||!O.length)break;
    if(mode>0&&ct<=0){ct=mode==2?1.6:3;
      const g=w.gr.find(g=>g.team=='o'&&g.kind=='frag');let done=false;if(g)for(const u of B)if(Math.hypot(g.x-u.x,g.z-u.z)<.2&&u.st=='hold'&&Math.random()<(mode==2?.85:.4)){const s=w.pickSpot(u,O,.2);if(s){w.move(u,s.x,s.z,s);done=true}}
      if(!done){const u=B.filter(u=>u.st=='hold').sort((a,b)=>score(w,a,O)-score(w,b,O))[0];if(u&&score(w,u,O)<.6){const s=w.pickSpot(u,O,0);if(s)w.move(u,s.x,s.z,s)}}
      if(fr&&t>5){const e=O.find(o=>o.st=='hold'&&O.filter(q=>Math.hypot(q.x-o.x,q.z-o.z)<.15).length>=(mode==2?2:1));const b=e&&B.find(b=>Math.hypot(b.x-e.x,b.z-e.z)<1.1&&b.st=='hold');if(b){w.toss(b,e.x,e.z,'frag');fr--}}}
    if(mode==2&&mk<=0){mk=2.4;const o=O[Math.random()*O.length|0];o.mark=3.2}}
  return{al:w.mates('b').length,en:w.mates('o').length,t}}
const score=(w,u,O)=>O.filter(e=>w.shield(u.home.x,u.home.z,e)).length/O.length;
const N=+process.argv[2]||40;for(const mode of[0,1,2]){let r=['放置','ふつう','上手'][mode]+': ',n5=0;const clear=[0,0,0],T=[0,0,0],L=[0,0,0],C=[0,0,0];for(let k=0;k<N;k++){let n=5;for(let i=0;i<3;i++){C[i]++;const q=wave(i,n,mode);T[i]+=q.t;L[i]+=n-q.al;if(!q.al||q.en)break;clear[i]++;n=Math.min(5,q.al+1)}}console.log(r+clear.map((c,i)=>`波${i+1} ${c}/${C[i]} 平均${(T[i]/Math.max(1,C[i])).toFixed(0)}秒 損失${(L[i]/Math.max(1,C[i])).toFixed(1)}`).join('  '))}
