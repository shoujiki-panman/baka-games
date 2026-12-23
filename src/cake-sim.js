// 夜の峠: コース・ドリフト・先を行く軽トラ・ケーキ。描画なし(tools/cake-bot.mjs からも使う)
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),G=9.8,EDGE=4.55,HALF=.80;
/* 長さ, 半径(+右), 勾配% : つづら折りの下り */
const SEG=[[90,0,-3],[44,60,-5],[30,0,-6],[50,-32,-6],[16,0,-6],[50,32,-7],[46,0,-7],
 [44,-24,-7],[14,0,-7],[46,24,-7],[14,0,-7],[44,-26,-7],[60,0,-7],[60,30,-6],[44,0,-6],
 [54,-20,-7],[18,0,-7],[46,26,-7],[40,0,-8],[36,-22,-7],[12,0,-7],[38,22,-7],[12,0,-7],[38,-22,-7],[12,0,-7],[36,24,-7],[70,0,-8],
 [66,-19,-7],[24,0,-7],[64,19,-7],[56,0,-7],[42,-26,-7],[14,0,-7],[44,26,-7],[14,0,-7],[44,-24,-7],[14,0,-7],[42,24,-7],[90,0,-6],
 [48,-28,-7],[16,0,-7],[66,20,-7],[18,0,-7],[42,-26,-6],[110,0,-4],[120,0,-2],[60,0,0]];
export const N=SEG.reduce((a,s)=>a+s[0],0),GOAL=N-128,TRUCK0=16;
const M=N+260,K=new Float64Array(M),SL=new Float64Array(M);{let i=0;for(const [l,r,g] of SEG)for(let j=0;j<l;j++,i++){K[i]=r?1/r:0;SL[i]=g/100}
 const sm=(A,w)=>{const B=A.slice();for(let i=0;i<M;i++){let s=0,n=0;for(let j=-w;j<=w;j++){const k=i+j;if(k>=0&&k<M){s+=B[k];n++}}A[i]=s/n}};sm(K,5);sm(K,4);sm(SL,20);sm(SL,14)}
export const CORNERS=(()=>{const o=[];let a=-1;for(let i=0;i<N;i++){const k=Math.abs(K[i])>1/34;if(k&&a<0)a=i;if(!k&&a>=0){o.push({a:a-6,b:i+8,d:Math.sign(K[(a+i)>>1])});a=-1}}return o})();
/* 抜く相手。hw:横幅の半分 len:長さの半分 A:曲がる速さ vs:直線の速さ w,cz:絵の大きさ tl:尾灯(横,高さ,後ろ) */
export const RV=[{k:'大根',hw:.75,len:1.6,A:9.5,vs:22,w:4.24,cz:1.0,tl:[.62,.60,1.55]},{k:'焼き芋',hw:.78,len:1.6,A:11.5,vs:22.5,w:5.0,cz:1.35,tl:[.62,.60,1.55]},{k:'終バス',hw:1.1,len:3.2,A:14,vs:24,w:8.6,cz:1.75,tl:[.90,1.0,3.3]},{k:'おでん',hw:.7,len:1.1,A:16,vs:24.5,w:4.4,cz:1.3,tl:[.62,1.80,1.3]},{k:'こたつ',hw:.9,len:1.1,A:17,vs:25.2,w:3.8,cz:.86,tl:[.48,.20,1.1]}];
export const TH=new Float64Array(M),PX=new Float64Array(M),PZ=new Float64Array(M),PY=new Float64Array(M);
{let t=0,x=0,z=0,y=0;for(let i=0;i<M;i++){TH[i]=t;PX[i]=x;PZ[i]=z;PY[i]=y;t+=K[i];x+=Math.sin(t);z-=Math.cos(t);y+=SL[i]}}
const at=(A,s)=>{s=clamp(s,0,M-2);const i=s|0,f=s-i;return A[i]+(A[i+1]-A[i])*f};
export const kap=s=>at(K,s),th=s=>at(TH,s),py=s=>at(PY,s),pos=(s,n,o)=>{const t=at(TH,s);if(s<0){o.x=PX[0]+Math.cos(TH[0])*n;o.z=PZ[0]-s;o.y=PY[0]}else{o.x=at(PX,s)+Math.cos(t)*n;o.z=at(PZ,s)+Math.sin(t)*n;o.y=at(PY,s)}return o};
export const NB=9;
/* 車体の角から崖(ガードレール)までのすきま[m]。ドリフト中は尻が外へ出る */
const clear=(n,b)=>{const L=2.1*Math.sin(Math.abs(b)),W=HALF*Math.cos(b),r=EDGE-(n+W+(b<0?L:L*.25)),l=EDGE+(n-W-(b>0?L:L*.25));return [l,r]};
export class Sim{
 constructor(seed=1){this.r=seed*9301+7;this.reset()}
 rnd(){this.r=(this.r*16807)%2147483647;return this.r/2147483647}
 reset(){Object.assign(this,{s:0,n:-1.2,chi:0,beta:0,db:0,v:0,t:0,st:0,acc:0,yr:0,drift:0,armed:0,lift:9,spin:0,spd:0,done:false,time:0,ev:[],jx:0,jz:0,gx:0,gz:0,ax:0,az:0,shake:0,scrape:0,maxG:0,vmax:0,
   ri:0,passed:0,boost:0,ch:0,chain:0,best_ch:0,lastD:0,sinceD:9,off_:0,wait:0,ci:-1,cm:9,best:9,cms:[],drifts:0,longest:0,dt_:0,rails:0,spins:0,off:0,ahead:false,passes:0,brk:0,slow:0,maxB:0,bump:0});
  this.tk={s:TRUCK0,n:-1.0,v:0,b:0,i:0};this.last=null;this.c={x:0,z:0,vx:0,vz:0,sx:0,sz:0,wx:0,wz:0,lx:0,lz:0,hop:0,vh:0,dent:new Float32Array(24),smash:0,slip:0};this.b=Array.from({length:NB},(_,i)=>({mu:12.6+this.rnd()*4+(i===NB-1?.8:0),loose:0,off:0}))}
 get integ(){const c=this.c;return clamp(100-this.b.filter(b=>b.off).length*5-Math.hypot(c.lx,c.lz)*900-c.smash,0,100)}
 get psi(){return this.chi+this.beta} get zb(){return 0} get ay(){return 0} get air(){return 0}
 emit(k,v){this.ev.push([k,v])}
 /* steer -1..1, gas 押している, */
 step(dt,steer,gas){const k=Math.ceil(dt/(1/240));dt/=k;for(let i=0;i<k;i++)this.sub(dt,steer,gas)}
 sub(dt,steer,gas){const c=this.c,k=kap(this.s);let v=this.v;this.t+=dt;if(this.done){gas=0;steer=clamp((-1.0-this.n)*.25-this.chi*3,-1,1)}
  this.st+=(steer-this.st)*(1-Math.exp(-dt*20));
  // はなしてもすぐには止まらない。流れている間と立ち上がりは、踏んだまま
  this.off_=gas?0:this.off_+dt;gas=!!this.done?false:gas||this.drift||this.boost>0||this.off_<.45;this.sinceD+=dt;
  const as=Math.abs(this.st);if(!this.drift&&!this.done&&!this.spin&&v>9.5&&as>.52){const D=Math.sign(this.st);this.chain=this.sinceD<1.7&&D!==this.lastD?this.chain+1:1;this.best_ch=Math.max(this.best_ch,this.chain);this.drift=D;this.lastD=D;this.db=D*2.6;this.dt_=0;this.ch=0;this.md=9;this.hd=0;this.boost=0;this.drifts++;this.emit('drift',this.chain)}
  let ay,a;const grip=10.2;
  if(this.spin){this.spin-=dt;this.beta+=this.spd*dt;this.spd*=Math.exp(-dt*1.4);a=-9;ay=0;if(this.spin<=0||v<1.2){this.spin=0;const w=Math.round(this.beta/(Math.PI*2))*Math.PI*2;this.beta=0;this.chi=0;this.n=clamp(this.n,-2,2);this.v=Math.max(3,this.v);this.emit('spun',0)}}
  else if(this.drift){const D=this.drift;this.dt_+=dt;this.longest=Math.max(this.longest,this.dt_);
   // 指の量=ドリフト角。角度が深いほど小さく曲がり、速さを失う
   const want=clamp(.06+.80*this.st*D,-.1,.86);this.db+=((want-this.beta*D)*D*52-this.db*10.5)*dt;this.beta+=this.db*dt;const q=this.beta*D;this.maxB=Math.max(this.maxB,Math.abs(this.beta));
   const q1=this.dt_<.45?Math.max(q,.55):q;ay=clamp(.92*k*v*v+D*(q1-.40)*17-this.chi*v*1.0,-28,28);a=4.6-Math.max(0,q-.3)*6;this.ch+=dt*(.35+q*.8+(this.near<.9?2:0));this.md=Math.min(this.md,Math.max(0,this.near??9));
   if(q>1.0){this.spin=1.5;this.spd=D*6;this.drift=0;this.spins++;this.emit('spin',0)}else if((q<.10&&this.dt_>.25)||v<5.5){const t=this.dt_;this.drift=0;this.sinceD=0;if(t>.55){this.boost=clamp(this.ch*.55+this.chain*.07,.25,1.8);this.emit('boost',{b:this.boost,c:this.chain,m:this.hd?9:this.md})}}}
  else{this.beta+=(-this.beta*7)*dt;this.db=0;const off=Math.max(0,v-9)/20;ay=clamp(this.st*Math.min(v/8,1)*8+.72*k*v*v-this.chi*v*.9,-grip,grip);a=gas?5.6*(1-(v/31)**2):-9.2*(1-.35*as);}
  if(this.boost>0){this.boost-=dt;a+=9.5*(1-(v/38)**2)}
  // 曲がれる速さまでは、車が自分で落とす
  if(!this.done){let vl=99;for(let d=0;d<56;d+=4)vl=Math.min(vl,Math.sqrt((this.drift?20.5+Math.min(8,this.chain)*.8:this.sinceD<1.7?19+Math.min(8,this.chain)*.7:14.5)/Math.max(Math.abs(kap(this.s+d)),1e-4)+2*9*d));this.lim=vl;if(v>vl)a=Math.min(a,-Math.min(11,2+(v-vl)*5))}
a-=v*v*.0009;if(this.done)a=-Math.min(8,v*v/(2*Math.max(2,N-36-this.s))+.2);if(this.done&&v<.3){a=0;this.v=v=0;this.acc=0}
  this.acc+=(a-this.acc)*(1-Math.exp(-dt*12));this.brk=(!gas||v>(this.lim||99))&&v>2?1:0;this.v=v=Math.max(0,v+this.acc*dt);this.vmax=Math.max(this.vmax,v);
  const yr=v>1?ay/v:0;this.yr=yr;this.chi+=(yr-k*v*Math.cos(this.chi))*dt;this.chi=clamp(this.chi,-.7,.7);if(!this.drift)this.chi*=Math.exp(-dt*2.6);{const e=this.near??9,d=this.nearSide||1;if(e<.9&&this.chi*d>0)this.chi*=Math.exp(-dt*(1-e/.9)**1.3*(this.drift?6:9))}this.s+=v*Math.cos(this.chi)/(1-clamp(this.n*k,-.6,.6))*dt;this.n+=v*Math.sin(this.chi)*dt;
  // ガードレール
  const [cl,cr]=clear(this.n,this.beta),m=Math.min(cl,cr),sd=cl<cr?-1:1;this.near=m;this.nearSide=sd;this.scrape*=Math.exp(-dt*8);
  if(m<0){this.hd=1;this.n-=sd*(-m);const imp=Math.max(0,v*Math.sin(this.chi)*sd);if(imp>1.1){this.rails++;this.chi*=-.18;this.v*=clamp(1-imp*.055,.55,.95);this.jx+=-sd*Math.min(3,imp*.55);this.jz-=imp*.35;this.shake=1;if(this.drift&&imp>4){this.drift=0}this.emit('rail',imp)}else{if(this.chi*sd>0)this.chi*=.2;this.v-=v*.25*dt;if(this.scrape<.3){this.emit('scrape',0)}this.scrape=1;this.shake=Math.max(this.shake,.3)}}
  // コーナーごとに、ぶつからず一番寄せた距離
  if(this.ci<0){const i=CORNERS.findIndex(q=>this.s>=q.a&&this.s<q.b);if(i>=0){this.ci=i;this.cm=9;this.hitc=0;this.dr=0}}else{const q=CORNERS[this.ci];if(m<=0)this.hitc=1;if(this.drift){this.dr=1;this.cm=Math.min(this.cm,Math.max(0,m))}if(this.s>=q.b){const r={i:this.ci,cm:this.cm,hit:this.hitc,dr:this.dr};this.cms.push(r);if(!r.hit&&r.dr)this.best=Math.min(this.best,r.cm);this.emit('corner',r);this.ci=-1}}
  // 先を行く軽トラ
  const T=this.tk,P=RV[T.i],gap=T.s-this.s,side0=Math.sign(this.n-T.n)||1;if(T.fly&&T.fly<2&&gap>2){T.fly=2;this.emit('flew',0)}let vm=P.vs;for(let d=0;d<60;d+=3)vm=Math.min(vm,Math.sqrt(P.A/Math.max(Math.abs(kap(T.s+d)),1e-4)+2*7.5*d));if(this.t<.35)vm=0;if(T.s>GOAL-10)vm=Math.min(vm,Math.sqrt(2*6*Math.max(0,N-30-T.s)));const rb=T.gone?-.03:gap>70?-.22:gap>38?-.10:0;const tv=T.fly?this.v+(gap<9?7.5:gap<21?3.2:14):T.gone?Math.max(0,Math.min(this.v+(-gap<T.d?-3:3),40)):gap>60?Math.min(vm,Math.max(9,this.v*.8)):vm*(1+rb);T.v+=clamp(tv-T.v,-12*dt,6*dt);if(T.fly)T.v=Math.max(T.v,this.v+(gap<9?6:gap<21?2.6:11));const tk=kap(T.s+4);let tn=clamp(tk*46,-1.5,1.5)-(Math.abs(tk)<.004?1.5:.3);if(T.fly)tn=gap<7.5?T.sd*2.7:clamp(this.n*.4,-1.2,1.2);else if(Math.abs(gap)<11)tn=clamp(tn-side0*1.1,-3.1,3.1);T.n+=(tn-T.n)*(1-Math.exp(-dt*2.2));const tb=T.fly&&gap>4&&gap<30?Math.sin((T.a=(T.a||0)+dt)*2.4)*.8:clamp(kap(T.s+3)*T.v*T.v*.055,-.85,.85);T.b+=(tb-T.b)*(1-Math.exp(-dt*4.5));T.s+=T.v*dt;
  if(T.fly){if(Math.abs(gap)<4&&Math.abs(T.n-this.n)<P.hw+.82)this.n-=T.sd*dt*5;if(gap>85){this.tk={s:this.s+55,n:-1.2,v:20,b:0,i:2};this.bump=1;this.emit('next',2)}}
  else if(!T.gone){const L=P.len+2.3;if(gap<L+1.4&&gap>-L&&Math.abs(T.n-this.n)<P.hw+.82){if(gap>L-.8){this.v=Math.max(0,Math.min(this.v,T.v-.5));if(this.bump<=0&&!this.done){this.bump=2.5;this.emit('bump',T.i)}}else{this.n+=side0*dt*5;T.n-=side0*dt*4}}this.bump-=dt;
   if(gap<-(P.len+1.6)&&!this.done){T.gone=1;T.d=7+this.passed*2;this.passed++;this.ahead=this.passed>4;this.wait=T.i===1?.9:T.i===3?1.7:1.4;this.emit('pass',T.i)}}
  else if(!this.done&&T.i<RV.length-1){this.wait-=dt;if(this.wait<=0&&T.i===1&&this.s<GOAL-300){const sd=this.n>0?-1:1;this.tk={s:this.s-26,n:sd*2.6,v:this.v+7,b:0,i:4,fly:1,sd};this.emit('fly',0)}else if(this.wait<=0&&this.s<GOAL-160){this.last={i:T.i};this.tk={s:this.s+(T.i===3?38:50),n:-1.2,v:RV[T.i+1].vs*.8,b:0,i:T.i+1};this.bump=1;this.emit('next',T.i+1)}}
  if(!this.done&&v<3&&this.t>4)this.slow+=dt;
  // 車内の加速度
  const jd=Math.min(1,dt*22),b=this.beta,al=-ay*.62,az0=this.acc,ax=al*Math.cos(b)+az0*Math.sin(b)*-1+this.jx/dt*jd,az=az0*Math.cos(b)-al*Math.sin(b)*-1*-1+this.jz/dt*-jd*-1;this.jx*=1-jd;this.jz*=1-jd;this.ax=ax;this.az=az;const e=1-Math.exp(-dt*14);this.gx+=(ax-this.gx)*e;this.gz+=(az-this.gz)*e;const g=Math.hypot(this.gx,this.gz)/G;if(!this.done)this.maxG=Math.max(this.maxG,g);this.shake*=Math.exp(-dt*5);
  // ---- ケーキ(箱の中で滑る・ずれる・つぶれる)
  const mu=10.4,am=Math.hypot(ax,az),sp=Math.hypot(c.vx,c.vz);if(sp>.004||am>mu){let fx=ax,fz=az;if(sp>.004){fx-=c.vx/sp*mu*.92;fz-=c.vz/sp*mu*.92}else{fx-=ax/am*mu;fz-=az/am*mu}c.vx+=fx*dt;c.vz+=fz*dt;if(sp>.004&&am<mu*.85&&c.vx*(c.vx-fx*dt)+c.vz*(c.vz-fz*dt)<0)c.vx=c.vz=0}else c.vx=c.vz=0;c.x+=c.vx*dt;c.z+=c.vz*dt;
  const wall=(p,q,lim,ang)=>{const o=c[p];if(Math.abs(o)>lim){const g=Math.sign(o),vi=c[q]*g;c[p]=g*lim;if(vi>0){c[q]=0;const was=c['t'+p];c['t'+p]=1;if(vi>.10&&!was){c.smash+=(vi-.08)**1.5*6.5*(1-c.smash/90);const a0=ang(g);for(let i=0;i<24;i++){let e=Math.abs(i/24*Math.PI*2-a0);e=Math.min(e,Math.PI*2-e);c.dent[i]=Math.min(.013,c.dent[i]+Math.exp(-e*e*3)*Math.min(.005,vi*.008))}this.emit('hit',vi)}}}};if(Math.abs(c.x)<.012)c.tx=0;if(Math.abs(c.z)<.011)c.tz=0;wall('x','vx',.0165,g=>g>0?0:Math.PI);wall('z','vz',.0150,g=>g>0?Math.PI/2:Math.PI*1.5);
  const w2=230,dz=6.5;c.wx+=(ax*.40-w2*c.sx-dz*c.wx)*dt;c.wz+=(az*.40-w2*c.sz-dz*c.wz)*dt;c.sx+=c.wx*dt;c.sz+=c.wz*dt;const sh=Math.hypot(c.sx,c.sz);if(sh>.024){const e=(sh-.024)*Math.min(1,dt*.8);c.lx=clamp(c.lx+c.sx/sh*e,-.03,.03);c.lz=clamp(c.lz+c.sz/sh*e,-.03,.03)}
  const bx=ax+c.wx*3,bz=az+c.wz*3,ba=Math.hypot(bx,bz);for(let i=0;i<NB;i++){const b=this.b[i];if(!b.off){b.loose=clamp(b.loose+(ba>b.mu?(ba/b.mu-1)*dt*1.3:-dt*.12),0,1);if(b.loose>=1){b.off=1;this.emit('berry',i)}}}
  if(!this.done&&this.s>=GOAL){this.done=true;this.time=this.t;this.emit('goal',0)}}
}
