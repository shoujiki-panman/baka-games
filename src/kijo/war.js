// 戦闘のしくみ。絵や音は fx に任せ、ここは位置と判断だけを持つ
import{CELL,X0,Z0,NX,NZ,cellAt,heightAt,hitRay}from'./field.js';
export const S=.14,U=S/1.85; // 兵士の背の高さ、1m
const RND=(a=1,b=0)=>b+Math.random()*(a-b),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const EYE={stand:1.41*U,kneel:1.03*U,prone:.34*U,duck:.6*U,run:1.3*U},TOP={stand:1.72*U,kneel:1.3*U,prone:.42*U,duck:.95*U,run:1.7*U};
export class War{
  constructor(F,inView,fx){this.F=F;this.fx=fx;this.u=[];this.gr=[];this.smoke=[];this.t=0;this.id=0;this.stat={kill:0,lost:0,spot:0,gren:0,shots:0};this.aiT=3;this.gT=9;this.freeze=false;this.iv=inView;F.H0||(F.H0=F.H.slice(),F.lab0=F.lab.slice());F.walls||(F.walls=[]);this.remap()}
  // ---- 土のうの壁。高さの地図に書き込むので、隠れる・弾を防ぐ・よけて歩くは机の物と同じに働く
  remap(){const F=this.F;F.H.set(F.H0);F.lab.set(F.lab0);for(const q of F.walls){q.rows=q.hp<=0?0:Math.ceil(q.hp/100*3-1e-6);const h=[0,.028,.052,.073][q.rows];if(h>.046)for(const k of q.cells){F.H[k]=Math.max(F.H[k],h);F.lab[k]=F.lab[k]||1000+q.id}}
    this.grid(this.iv);for(const u of this.u||[])if(!u.dead&&u.st!='move'&&!this.ok(u.x,u.z)){const p=this.near(u.x,u.z);if(p){u.home={...p};u.ph=0}}}
  line(a,b){const s=new Set,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,n=Math.ceil(l/CELL*2);for(let i=0;i<=n;i++)for(const o of[-.011,0,.011]){const k=cellAt(a.x+dx*i/n-dz/l*o,a.z+dz*i/n+dx/l*o);if(k>=0)s.add(k)}return[...s]}
  // 置けるなら壁を作り、近くの味方を向かわせる。置けなければ null
  build(a,b){const F=this.F,cells=this.line(a,b);if(cells.filter(k=>this.play[k]&&F.H0[k]<.046&&!F.walls.some(q=>q.cells.includes(k))).length<cells.length*.85)return null;
    const A0=this.area,q={id:(F.wid=(F.wid||0)+1),a,b,cells,hp:100,rows:0,x:(a.x+b.x)/2,z:(a.z+b.z)/2,len:Math.hypot(b.x-a.x,b.z-a.z)};F.walls.push(q);this.remap();const good=this.area>A0*.8;q.hp=1;this.remap();if(!good||!this.work(q)){F.walls.pop();this.remap();return null}return q}
  // 敵と反対の側から作業する
  work(q){const O=this.mates('o'),l=q.len||1;let nx=-(q.b.z-q.a.z)/l,nz=(q.b.x-q.a.x)/l,ex=0,ez=-3;if(O.length){ex=O.reduce((s,o)=>s+o.x,0)/O.length;ez=O.reduce((s,o)=>s+o.z,0)/O.length}if(nx*(ex-q.x)+nz*(ez-q.z)>0){nx=-nx;nz=-nz}
    const B=this.mates('b').filter(u=>u.st!='throw'&&!u.aim&&!u.job).sort((a,b)=>D2(a,q)-D2(b,q));for(const u of B)for(const r of[.045,.06,.08]){const p={x:q.x+nx*r,z:q.z+nz*r};if(!this.ok(p.x,p.z))continue;if(D2(u,p)<.03||this.move(u,p.x,p.z)){u.job=q;return u}}return null}
  worker(q){return this.u.some(u=>!u.dead&&u.job===q)}
  dmgWall(x,z,n){for(const q of this.F.walls){if(q.hp<=0)continue;const dx=q.b.x-q.a.x,dz=q.b.z-q.a.z,t=clamp(((x-q.a.x)*dx+(z-q.a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(q.a.x+dx*t-x,q.a.z+dz*t-z);if(d>(n>10?.15:.028))continue;const r=q.rows;q.hp-=n*(n>10?1-d/.3:1);if(q.hp<=0)q.hp=0;const nr=q.hp<=0?0:Math.ceil(q.hp/100*3-1e-6);if(nr!=r){this.fx.crumble(q,r-nr);if(!nr)this.F.walls.splice(this.F.walls.indexOf(q),1);this.remap()}if(n<=10)return}}
  grid(inView){const F=this.F,N=NX*NZ,play=this.play=new Uint8Array(N),W=this.walk=new Uint8Array(N);
    for(let k=0;k<N;k++){const x=X0+(k%NX+.5)*CELL,z=Z0+((k/NX|0)+.5)*CELL;play[k]=inView(x,z)&&!(F.out[k]>0)?1:0}
    for(let k=0;k<N;k++){if(!play[k])continue;let ok=1;const c=k%NX;for(let j=-1;j<=1&&ok;j++)for(let i=-1;i<=1;i++){const q=k+j*NX+i;if(q<0||q>=N||c+i<0||c+i>=NX||F.H[q]>.046||F.out[q]>0){ok=0;break}}W[k]=ok}
    // 一番広い続きの床だけを使う
    const lab=new Int32Array(N),st=new Int32Array(N);let best=0,bi=0,id=0;for(let k=0;k<N;k++)if(W[k]&&!lab[k]){let sp=0,n=0;id++;st[sp++]=k;lab[k]=id;while(sp){const q=st[--sp];n++;for(const d of[1,-1,NX,-NX]){const e=q+d;if(e>=0&&e<N&&W[e]&&!lab[e]){lab[e]=id;st[sp++]=e}}}if(n>best){best=n;bi=id}}
    for(let k=0;k<N;k++)if(lab[k]!=bi)W[k]=0;this.area=best;
    // 物のふちに沿って、隠れる場所を並べる
    this.spots=[];for(let r=2;r<NZ-2;r++)for(let c=2;c<NX-2;c++){const k=r*NX+c;if(!W[k])continue;let nx=0,nz=0,n=0,h=0,o=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const q=k+j*NX+i;if(F.lab[q]&&F.H[q]>.05){nx-=i;nz-=j;n++;h=Math.max(h,F.H[q]);o=F.lab[q]}}
      if(n<3)continue;const x=X0+(c+.5)*CELL,z=Z0+(r+.5)*CELL;if(this.spots.some(s=>Math.abs(s.x-x)<.055&&Math.abs(s.z-z)<.055&&Math.hypot(s.x-x,s.z-z)<.055))continue;const l=Math.hypot(nx,nz)||1;this.spots.push({x,z,nx:nx/l,nz:nz/l,h,o})}}
  ok(x,z){const k=cellAt(x,z);return k>=0&&this.walk[k]}
  near(x,z,R=.5){if(this.ok(x,z))return{x,z};for(let r=CELL;r<R;r+=CELL)for(let a=0;a<6.28;a+=.4){const p={x:x+Math.cos(a)*r,z:z+Math.sin(a)*r};if(this.ok(p.x,p.z))return p}return null}
  clear(a,b){const d=D2(a,b),n=Math.ceil(d/CELL*1.7);for(let i=1;i<n;i++)if(!this.ok(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
  path(a,b){const A=this.near(a.x,a.z),B=this.near(b.x,b.z);if(!A||!B)return null;if(this.clear(A,B))return[B];
    const s=cellAt(A.x,A.z),g=cellAt(B.x,B.z),N=NX*NZ,G=this.G||(this.G=new Float32Array(N)),P=this.Pv||(this.Pv=new Int32Array(N));G.fill(1e9);const hq=[],hk=[];const push=(k,f)=>{let i=hq.length;hq.push(f);hk.push(k);while(i){const p=i-1>>1;if(hq[p]<=f)break;hq[i]=hq[p];hk[i]=hk[p];i=p}hq[i]=f;hk[i]=k},pop=()=>{const r=hk[0],f=hq.pop(),k=hk.pop(),n=hq.length;if(n){let i=0;for(;;){let c=i*2+1;if(c>=n)break;if(c+1<n&&hq[c+1]<hq[c])c++;if(hq[c]>=f)break;hq[i]=hq[c];hk[i]=hk[c];i=c}hq[i]=f;hk[i]=k}return r};
    const gx=g%NX,gz=g/NX|0;G[s]=0;P[s]=-1;push(s,0);let f=false,it=0;while(hq.length&&it++<30000){const k=pop();if(k==g){f=true;break}const c=k%NX,r=k/NX|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const e=k+j*NX+i;if(c+i<0||c+i>=NX||e<0||e>=N||!this.walk[e])continue;if(i&&j&&(!this.walk[k+i]||!this.walk[k+j*NX]))continue;const v=G[k]+(i&&j?1.414:1);if(v<G[e]-1e-4){G[e]=v;P[e]=k;push(e,v+Math.hypot(c+i-gx,r+j-gz))}}}
    if(!f)return null;const L=[];for(let k=g;k>=0;k=P[k])L.unshift({x:X0+(k%NX+.5)*CELL,z:Z0+((k/NX|0)+.5)*CELL});const o=[];let i=0;while(i<L.length-1){let j=Math.min(L.length-1,i+60);while(j>i+1&&!this.clear(L[i],L[j]))j--;o.push(L[j]);i=j}return o}
  add(team,x,z,kind='rifle'){const p=this.near(x,z)||{x,z},u={id:++this.id,team,kind,x:p.x,z:p.z,y:0,yaw:team=='b'?Math.PI:0,hp:3,max:3,st:'hold',post:'kneel',path:null,sp:null,ph:0,pt:RND(1.4),sup:0,mark:0,still:0,look:null,shots:0,dead:0,role:'line',think:RND(2,.5),peek:null,home:{x:p.x,z:p.z},kills:0,noLos:0,skin:null};this.u.push(u);this.fx.spawn(u);return u}
  foes(t){return this.u.filter(u=>!u.dead&&u.team!=t)}
  mates(t){return this.u.filter(u=>!u.dead&&u.team==t)}
  gy(x,z){const h=heightAt(this.F,x,z);return h>.012&&h<=.05?h:0}
  smoked(a,b){for(const s of this.smoke){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/l,0,1),d=Math.hypot(a.x+dx*t-s.x,a.z+dz*t-s.z);if(d<s.r*.8)return true}return false}
  // (x,z) に posture で立って、相手がどれだけ見えるか 0〜1
  vis(x,z,post,b,bp=b.post){const y=this.gy(x,z)+EYE[post],by=b.y,T=TOP[bp];let n=0;for(const k of[.92,.62,.3])if(hitRay(this.F,x,y,z,b.x,by+T*k,b.z)>1)n++;return n/3}
  shield(x,z,e){return hitRay(this.F,e.x,e.y+EYE.stand,e.z,x,.055,z)<=1}
  move(u,x,z,sp=null){const p=this.path(u.peek?{x:u.x,z:u.z}:u,{x,z});if(!p)return false;u.path=p;u.st='move';u.peek=null;u.job=null;u.sp=sp;const e=p[p.length-1];u.home={x:e.x,z:e.z};u.still=0;u.noLos=0;return true}
  snap(x,z,R=.085){let b=null,bd=R;for(const s of this.spots){if(this.u.some(u=>!u.dead&&u.team=='b'&&Math.hypot(u.home.x-s.x,u.home.z-s.z)<.045))continue;const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;b=s}}return b}
  target(u){let b=null,bs=-1e9;for(const e of this.foes(u.team)){const d=D2(u,e),v=this.option(u,e);let s=-d*1.6+(v?1.6:0)+(e===u.focus?2.5:0)+(e.st=='move'?.4:0)+(3-e.hp)*.25+(e===u.tg?.35:0);if(this.smoked(u,e))s-=2;if(s>bs){bs=s;b=e;u.opt=v}}return b}
  // 撃てる姿勢・場所をさがす（その場→半歩横）
  option(u,e){const h=u.home;for(const p of['kneel','stand']){const v=this.vis(h.x,h.z,p,e);if(v>.3)return{x:h.x,z:h.z,p,v}}const dx=e.x-h.x,dz=e.z-h.z,l=Math.hypot(dx,dz)||1;let b=null;for(const r of[.045,-.045,.08,-.08]){const x=h.x-dz/l*r,z=h.z+dx/l*r;if(!this.ok(x,z))continue;const v=this.vis(x,z,'kneel',e);if(v>(b?b.v+.2:.3))b={x,z,p:'kneel',v}}return b}
  hurt(u,n,by,dx,dz){if(u.dead||u.hp<=0)return;if(u.team=='b'&&this.easy)n=Math.min(n,Math.max(0,u.hp-1));if(u.team=='o'&&this.easy&&n<2)n=0;if(!n)return;u.hp-=n;u.sup=Math.min(2.5,u.sup+.9);this.fx.hit(u,n);
    if(u.hp<=0){u.dead=.001;u.path=null;const f=Math.sin(u.yaw)*dx+Math.cos(u.yaw)*dz;u.die=f<0?'dieB':'dieF';{const cl=(y,s)=>[.05,.09,.13].every(r=>heightAt(this.F,u.x+Math.sin(y)*r*s,u.z+Math.cos(y)*r*s)<.03);let done=false;for(const o of[0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6]){for(const k of[u.die,u.die=='dieB'?'dieF':'dieB'])if(cl(u.yaw+o,k=='dieB'?-1:1)){u.die=k;u.yaw+=o;done=true;break}if(done)break}}if(u.team=='o'){this.stat.kill++;if(by)by.kills++}else this.stat.lost++;this.fx.die(u,by)}}
  fire(u,e){const y=u.y+EYE[u.post],d=D2(u,e),v=this.vis(u.x,u.z,u.post,e);const pm={stand:1,kneel:.8,prone:.45,duck:.6,run:.5}[e.post];let p=(u.team=='b'?.19:.27)*pm*clamp(1.2-d*.62,.22,1.1)*(u.team=='o'?this.skill||.7:1)*(u.sup>1?.6:1);p*=.25+.75*v;if(this.smoked(u,e))p*=.12;
    const tx=e.x,tz=e.z,ty=e.y+TOP[e.post]*.6;let a=1,hx,hy,hz,hit=Math.random()<p&&v>0;const j=hit?.006:.035;hx=tx+RND(j,-j);hz=tz+RND(j,-j);hy=hit?ty:Math.max(.004,ty+RND(.03,-.06));
    if(!hit){const k=1+RND(.5);hx=u.x+(hx-u.x)*k;hz=u.z+(hz-u.z)*k;hy=Math.max(0,y+(hy-y)*k)}
    const w=hit?2:hitRay(this.F,u.x,y,u.z,hx,hy,hz);if(w<=1){a=w;hx=u.x+(hx-u.x)*w;hy=y+(hy-y)*w;hz=u.z+(hz-u.z)*w;this.F.walls.length&&this.dmgWall(hx,hz,u.team=='o'?.8:.15)}
    u.shots++;if(u.team=='b')this.stat.shots++;this.fx.shot(u,{x:hx,y:hy,z:hz},hit?'body':w<=1?'wall':hy<.012?'floor':'air');if(!hit&&d>0)e.sup=Math.min(2.5,e.sup+.13);if(hit)this.hurt(e,1,u,tx-u.x,tz-u.z)}
  toss(u,x,z,kind){const d=Math.hypot(x-u.x,z-u.z);u.throwT=.62;u.tk={x,z,kind,by:u};u.st='throw';u.yaw=Math.atan2(x-u.x,z-u.z);u.peek=null;this.fx.anim(u,'throw');if(kind=='frag'&&u.team=='b')this.stat.gren++;const fl=clamp(.5+d*.45,.55,1);this.gr.push({x0:u.x,z0:u.z,y0:u.y+S*1.0,x,z,t:-.62,fl,fuse:u.team=='o'?1.5:kind=='frag'?.05:.3,kind,team:u.team,by:u,m:null});if(u.team=='o'&&kind=='frag')this.fx.say('手榴弾！ 逃げろ！',2,'warn')}
  // 敵 e を狙える味方を1人えらぶ（構えている人を優先）。撃てる人がいなければ null
  sniper(e,cur){let b=null,bs=-1e9;for(const u of this.mates('b')){if(u.st!='hold'||u.job||(u.snT||0)>0)continue;const o=this.option(u,e);if(!o||this.smoked(u,e))continue;const s=o.v*1.2-D2(u,e)*.6+(u===cur?1:0);if(s>bs){bs=s;b=u;u.so=o}}return b}
  release(){for(const u of this.u)if(u.aim){u.aim=null;u.ph=0;u.pt=.5}}
  // k: 狙いの締まり 0〜1、perf: 締まった瞬間に撃てたか
  snipe(u,e,k,perf){const y=u.y+EYE[u.post],v=this.vis(u.x,u.z,u.post,e),p=k>=1?1:k<.4?.25:.25+(k-.4)/.6*.6,hit=v>0&&Math.random()<p;u.snT=2.4;this.stat.shots++;let x=e.x,z=e.z,hy=e.y+TOP[e.post]*(perf?.86:.6),what='body';
    if(!hit){x+=RND(.03,-.03);z+=RND(.03,-.03);const a=1.3;x=u.x+(x-u.x)*a;z=u.z+(z-u.z)*a;hy=Math.max(0,y+(hy-y)*a);const w=hitRay(this.F,u.x,y,u.z,x,hy,z);if(w<=1){x=u.x+(x-u.x)*w;hy=y+(hy-y)*w;z=u.z+(z-u.z)*w;what='wall'}else what='floor'}
    this.fx.shot(u,{x,y:hy,z},what,true);e.sup=Math.min(2.5,e.sup+.5);if(hit){this.hurt(e,perf?3:2,u,e.x-u.x,e.z-u.z);if(e.dead)this.stat.spot++}return hit}
  boom(g){const R=.21;this.fx.boom(g);const late=()=>this.dmgWall(g.x,g.z,75);for(const u of this.u){if(u.dead)continue;const d=Math.hypot(u.x-g.x,u.z-g.z);if(d>R)continue;const w=hitRay(this.F,g.x,.05,g.z,u.x,.06,u.z)<=1;const n=d<.10?3:d<.16?2:1,m=w?n-2:n;if(m>0)this.hurt(u,m,g.by.team!=u.team?g.by:null,u.x-g.x,u.z-g.z);u.sup=2.4}late()}
  step(dt,eye){this.t+=dt;for(const s of this.smoke)s.t+=dt;this.smoke=this.smoke.filter(s=>s.t<7.5);
    for(const g of this.gr){g.t+=dt;if(g.t>g.fl+g.fuse&&!g.done){g.done=true;if(g.kind=='frag')this.boom(g);else{this.smoke.push({x:g.x,z:g.z,r:.17,t:0});this.fx.smoke(g)}}}this.gr=this.gr.filter(g=>{if(g.done)this.fx.gone(g);return!g.done});
    for(const u of this.u){if(u.dead){u.dead+=dt;continue}u.snT=Math.max(0,(u.snT||0)-dt);u.sup=Math.max(0,u.sup-dt*.75);this.unit(u,dt)}
    if(!this.freeze)this.ai(dt)}
  unit(u,dt){const turn=(yaw,r=9)=>{let d=yaw-u.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));u.yaw+=clamp(d,-r*dt,r*dt);return Math.abs(d)};
    if(u.st=='throw'){u.throwT-=dt;if(u.throwT<-.45){u.st='hold';u.ph=0;u.pt=.4}return}
    if(u.st=='move'){const sp=.30*(u.team=='o'?.86:1)*dt;let q=u.path[0];const d=D2(u,q);turn(Math.atan2(q.x-u.x,q.z-u.z),12);u.post='run';if(d<=sp){u.x=q.x;u.z=q.z;u.path.shift();if(!u.path.length){u.st='hold';u.path=null;u.ph=0;u.pt=.25;u.post='duck';this.fx.arrive(u)}}else{let nx=u.x+(q.x-u.x)/d*sp,nz=u.z+(q.z-u.z)/d*sp;for(const o of this.u){if(o===u||o.dead)continue;const e=D2(o,{x:nx,z:nz});if(e<.04&&e>1e-4){const k=(.04-e)*.12;const ax=nx+(nx-o.x)/e*k,az=nz+(nz-o.z)/e*k;if(this.ok(ax,az)){nx=ax;nz=az}}}u.x=nx;u.z=nz}
      u.y+=(this.gy(u.x,u.z)-u.y)*Math.min(1,dt*12);return}
    u.still+=dt;u.y+=(this.gy(u.x,u.z)-u.y)*Math.min(1,dt*12);
    if(this.freeze&&u.team=='o'){u.post='kneel';return}
    if(u.job){const q=u.job;if(!this.F.walls.includes(q)||q.hp>=100||Math.hypot(u.x-q.x,u.z-q.z)>.17){u.job=null;u.ph=0;u.pt=.3}else{u.post='duck';turn(Math.atan2(q.x-u.x,q.z-u.z));const r=q.rows;q.hp=Math.min(100,q.hp+dt*100);const nr=Math.ceil(q.hp/100*3-1e-6);this.fx.work(q,dt);if(nr!=r)this.remap();return}}
    if(u.aim){const e=u.aim,o=u.so,d=Math.hypot(o.x-u.x,o.z-u.z),s=Math.min(d,.38*dt);if(d>.003){u.x+=(o.x-u.x)/d*s;u.z+=(o.z-u.z)/d*s}u.post=o.p;u.rdy=turn(Math.atan2(e.x-u.x,e.z-u.z),14)<.3&&d<.02;u.still=Math.min(u.still,3);return}
    u.rt=(u.rt||0)-dt;if(u.rt<=0||!u.tg||u.tg.dead){u.rt=.35+RND(.2);u.tg=this.target(u)}const e=u.tg;
    if(!e){u.post='kneel';return}
    const cov=this.shield(u.home.x,u.home.z,e);u.cov=cov;
    if(!u.opt)u.noLos+=dt;else u.noLos=0;
    const go=p=>{const d=Math.hypot(p.x-u.x,p.z-u.z);if(d<.004)return true;const s=Math.min(d,.17*dt);u.x+=(p.x-u.x)/d*s;u.z+=(p.z-u.z)/d*s;return d-s<.004};
    u.pt-=dt;const face=turn(Math.atan2(e.x-u.x,e.z-u.z));
    if(u.ph==0){const b=go(u.home);u.post=cov?'duck':u.sup>.7?'prone':'kneel';if(b&&u.pt<=0&&u.opt&&u.sup<1.9&&!this.smoked(u,e)){u.ph=1;u.pk=u.opt;u.pt=.28+RND(.2)}}
    else if(u.ph==1){const b=go(u.pk);u.post=!cov&&u.sup>.7&&this.vis(u.x,u.z,'prone',e)>.3?'prone':u.pk.p;if(b&&u.pt<=0&&face<.25){u.ph=2;u.n=3+(Math.random()*3|0);u.pt=0}}
    else{if(u.pt<=0&&face<.4){if(u.n--<=0||u.sup>2){u.ph=0;u.pt=(cov?RND(1.3,.6):RND(.8,.35))+(u.team=='o'?.35:0)}else{this.fire(u,e);u.pt=.115}}}}
  ai(dt){const O=this.mates('o'),B=this.mates('b');this.aiT-=dt;this.gT-=dt;if(!B.length||!O.length)return;
    // 味方は、撃てない場所なら近くで位置を直す
    for(const u of B)if(u.st=='hold'&&!u.job&&u.noLos>3.2){u.noLos=0;let b=null,bs=-1e9;for(const s of this.spots){const d=D2(s,u.home);if(d>.24||this.taken(s,u))continue;const h=u.home;u.home=s;const o=this.option(u,u.tg);u.home=h;if(!o)continue;const c=B.length&&this.shield(s.x,s.z,u.tg)?1:0,v=c-d*2;if(v>bs){bs=v;b=s}}if(b)this.move(u,b.x,b.z,b)}
    if(this.gT<=0){const c=[];for(const b of B)if(b.still>4.5&&b.cov)for(const o of O)if(o.st=='hold'&&D2(o,b)<.95&&D2(o,b)>.24&&!this.gr.some(g=>g.by===o))c.push([o,b]);if(c.length&&(this.nades||0)>0){const[o,b]=c[Math.random()*c.length|0];let tx=b.x,tz=b.z;const q=this.F.walls.find(q=>q.hp>20&&Math.hypot(q.x-b.x,q.z-b.z)<.13);if(q&&Math.random()<.75){const l=D2(q,o)||1;tx=q.x+(o.x-q.x)/l*.045;tz=q.z+(o.z-q.z)/l*.045}this.toss(o,tx+RND(.02,-.02),tz+RND(.02,-.02),'frag');this.gT=this.gGap||8}else this.gT=1}
    for(const o of O){if(o.st!='hold')continue;// 足元の手榴弾から逃げる
      const g=this.gr.find(g=>g.kind=='frag'&&g.team=='b'&&g.t>-.2&&Math.hypot(g.x-o.x,g.z-o.z)<.17);if(g&&!o.dodge&&Math.random()<.22){o.dodge=1;const s=this.pickSpot(o,B,.2);if(s)this.move(o,s.x,s.z,s);continue}if(g)o.dodge=1;else o.dodge=0;
      o.think-=dt;if(o.think>0&&o.noLos<2.4)continue;if(O.filter(x=>x.st=='move').length>=Math.max(1,Math.ceil(O.length*.4))){o.think=.5;continue}o.think=RND(6,3)/(this.push||1);const s=this.pickSpot(o,B,0);if(s&&D2(s,o.home)>.05)this.move(o,s.x,s.z,s)}}
  taken(s,u){return this.u.some(o=>o!==u&&!o.dead&&Math.hypot(o.home.x-s.x,o.home.z-s.z)<.05)}
  pickSpot(o,B,min){let b=null,bs=-1e9;const want=o.role=='flank'?.34:clamp(.85-this.t*.012*(this.push||1),.36,.85);const near=B.reduce((a,x)=>D2(x,o)<D2(a,o)?x:a);
    for(const s of this.spots){if(this.taken(s,o)||o.team=='o'&&s.o>=1000)continue;const tr=D2(s,o.home);if(tr<min||tr>.8)continue;let c=0,f=0;for(const x of B){if(this.shield(s.x,s.z,x))c++;if(!this.shield(x.home.x,x.home.z,{x:s.x,y:0,z:s.z}))f++}c/=B.length;f/=B.length;const h=o.home;o.home=s;const v=this.option(o,near);o.home=h;const d=D2(s,near);const w=c*2.2+(v?1.3:-.6)+f*(o.role=='flank'?2.6:.8)-Math.abs(d-want)*2.2-tr*.5+RND(.7);if(w>bs){bs=w;b=s}}
    if(!b){const a=RND(6.28),p=this.near(near.x+Math.cos(a)*.5,near.z+Math.sin(a)*.5-.2);if(p)return{...p}}return b}
}
