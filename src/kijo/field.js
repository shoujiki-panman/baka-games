// 奥行きAIの結果から「机の面」と「その上の物の高さ」を起こす
import{tr3,mv,camPos}from'./track.js';
export const CELL=.016,X0=-1.28,Z0=-2.5,NX=160,NZ=160; // 上から見た升目
export function build(D,w,h,f,pose){ // D: w×h の「近さ」。f は同じ画素単位
  const n=w*h,Rt=tr3(pose.R),C=camPos(pose),cx=w/2,cy=h/2,iz=new Float32Array(n),yy=new Float32Array(n),X=new Float32Array(n*3);
  const dn=mv(pose.R,0,-1,0); // カメラから見た真下
  for(let v=0,i=0;v<h;v++)for(let u=0;u<w;u++,i++)iz[i]=dn[0]*(u+.5-cx)/f+dn[1]*(v+.5-cy)/f+dn[2]; // 机だったときの 1/z
  // 机の面は、画像の中で「近さ」が直線的に変わる広がり。傾きセンサーやレンズの誤差に左右されないよう、まず画像だけで探す
  const I=[],ux=new Float32Array(n),vy=new Float32Array(n);for(let i=0;i<n;i++){ux[i]=((i%w)+.5)/w*2-1;vy[i]=((i/w|0)+.5)/h*2-1}
  const m=6;for(let v=m;v<h-m;v+=3)for(let u=m;u<w-m;u+=3){const i=v*w+u;if(iz[i]>.12)I.push(i)}if(I.length<60)return null;
  const so=Float32Array.from(I,i=>D[i]).sort(),span=so[so.length*.96|0]-so[so.length*.04|0],wt0=i=>.12+1.7*Math.exp(-(ux[i]*ux[i]*.9+(vy[i]-.3)**2*2)*1.5),I0=I,cw0=I.map(wt0);
  const gx=dn[0]*w,gy=dn[1]*h,gl=Math.hypot(gx,gy)||1;let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const find=(th,I=I0,cw=cw0,gm=0)=>{let bs=-1e9,B=null;for(let k=0;k<1400;k++){const a=I[rnd()*I.length|0],b=I[rnd()*I.length|0],c=I[rnd()*I.length|0],x1=ux[b]-ux[a],y1=vy[b]-vy[a],x2=ux[c]-ux[a],y2=vy[c]-vy[a],d=x1*y2-x2*y1;if(Math.abs(d)<.12)continue;const p=((D[b]-D[a])*y2-(D[c]-D[a])*y1)/d,q=((D[c]-D[a])*x1-(D[b]-D[a])*x2)/d,r=D[a]-p*ux[a]-q*vy[a];
      const l=Math.hypot(p,q),cs=(p*gx+q*gy)/(l*gl+1e-9);if(l<Math.max(span*.12,gm)||cs<.80)continue;let t=0,q0=0;for(let j=k&3;j<I.length;j+=4){const i=I[j],e=D[i]-p*ux[i]-q*vy[i]-r,z=Math.abs(e);if(z<th)t+=cw[j]*(1-.5*(e/th)**2);else if(e<0&&e>-th*7)q0+=cw[j]*.5}
      const S=(t-q0)*(.75+.25*cs);if(S>bs){bs=S;B=[p,q,r,t]}}return B};
  let th=span*.030,pl=find(th);if(!pl||pl[3]*4<I.length*.12){const q=find(span*.05);if(q){pl=q;th=span*.045}}if(!pl)return null;
  // 床を机と取り違えていないか: 画面の中央を、もっと広く占める平らな面がその上にあれば、そちらが机
  {const mid=I.filter(i=>ux[i]*ux[i]+vy[i]*vy[i]<.36),cov=q=>{let c=0;for(const i of mid)if(Math.abs(D[i]-q[0]*ux[i]-q[1]*vy[i]-q[2])<th*1.3)c++;return c/(mid.length||1)},J=I.filter(i=>D[i]-pl[0]*ux[i]-pl[1]*vy[i]-pl[2]>th*2);if(J.length>I.length*.12){const q=find(th,J,J.map(wt0),Math.hypot(pl[0],pl[1])*.6);if(q&&cov(q)>.3&&cov(q)>cov(pl)*1.5)pl=q}}
  // 画素だけで面を合わせ直す（ゆるい曲がりも含める）
  let P=[pl[0],pl[1],pl[2],0,0,0];const res=i=>P[0]*ux[i]+P[1]*vy[i]+P[2]+P[3]*ux[i]*ux[i]+P[4]*ux[i]*vy[i]+P[5]*vy[i]*vy[i];
  const fit=(t,cq)=>{const K=6,A=Array.from({length:K},()=>new Float64Array(K+1));let N=0;for(const i of I){const u=ux[i],v=vy[i],e=D[i]-res(i);if(Math.abs(e)>t*2.5)continue;const wt=1/(1+(e/t)**2)**2*(e>0?.7:1),r=[u,v,1,u*u,u*v,v*v];N+=wt;for(let a=0;a<K;a++){for(let b=0;b<K;b++)A[a][b]+=wt*r[a]*r[b];A[a][K]+=wt*r[a]*D[i]}}
    for(let a=0;a<K;a++)A[a][a]+=(a<3?1e-5:cq)*N+1e-9;for(let a=0;a<K;a++){let p=a;for(let r=a+1;r<K;r++)if(Math.abs(A[r][a])>Math.abs(A[p][a]))p=r;[A[a],A[p]]=[A[p],A[a]];for(let r=0;r<K;r++)if(r!=a){const m=A[r][a]/A[a][a];for(let c=a;c<=K;c++)A[r][c]-=m*A[a][c]}}return A.map((r,a)=>r[K]/r[a])};
  for(let k=0;k<5;k++)P=fit(th*(k<3?1:.7),.12);
  // 傾きの分かっている机の 1/z と比べて、近さの目盛りを決める
  let su=0,sv=0,s0=0,xx=0,xy=0;{for(const i of I){const e=D[i]-res(i);if(Math.abs(e)<th*1.5){su+=iz[i];sv+=res(i);s0++}}su/=s0||1;sv/=s0||1;for(const i of I){const e=D[i]-res(i);if(Math.abs(e)<th*1.5){xx+=(iz[i]-su)**2;xy+=(iz[i]-su)*(res(i)-sv)}}}
  const S=xy/(xx||1);if(!(S>0))return null;
  let inl=0;for(const i of I)if(Math.abs(D[i]-res(i))<th)inl++;
  for(let v=0,i=0;v<h;v++)for(let u=0;u<w;u++,i++){const e=(D[i]-res(i))/S,q=Math.max(.12,iz[i]+e),z=1/q,p=mv(Rt,(u+.5-cx)/f*z,(v+.5-cy)/f*z,z);X[i*3]=p[0]+C[0];X[i*3+1]=yy[i]=p[1]+C[1];X[i*3+2]=p[2]+C[2]}
  // 上から見た高さ
  const N=NX*NZ,H=new Float32Array(N).fill(-9),cnt=new Uint16Array(N),out=new Int16Array(N),floor=new Uint8Array(N);
  for(let v=2;v<h-2;v++)for(let u=2;u<w-2;u++){const i=v*w+u;if(iz[i]<.2&&yy[i]<.03)continue;const z=-1/0,a=D[i],j=Math.max(Math.abs(D[i+1]-D[i-1]),Math.abs(D[i+w]-D[i-w]));const jump=j/S/Math.max(.2,iz[i]);{const y=yy[i];if((y<-.045||y>.8)&&iz[i]>.2){const z=1/iz[i],p=mv(Rt,(u+.5-cx)/f*z,(v+.5-cy)/f*z,z),k=cellAt(p[0]+C[0],p[2]+C[2]);if(k>=0)out[k]++}else if(y<.022&&iz[i]>.2){const k=cellAt(X[i*3],X[i*3+2]);if(k>=0)out[k]--}}const y=yy[i];if(y>.8)continue;
    const c=((X[i*3]-X0)/CELL|0),r=((X[i*3+2]-Z0)/CELL|0);if(c<0||r<0||c>=NX||r>=NZ)continue;const k=r*NX+c;if(jump>.085&&y>.02)continue;cnt[k]++;if(y>H[k])H[k]=y;if(y<.022)floor[k]=1}
  const raw=H.slice();
  // 小さな穴をうめ、点の抜けをならす
  for(let r=1;r<NZ-1;r++)for(let c=1;c<NX-1;c++){const k=r*NX+c;const a=[];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const v=raw[k+j*NX+i];if(v>-8)a.push(v)}if(a.length>=4){a.sort((p,q)=>p-q);const md=a[a.length>>1];H[k]=raw[k]<-8?md:Math.max(md,Math.min(raw[k],md+.02))}else if(raw[k]>-8&&a.length<3)H[k]=0}
  // かたまりを「遮蔽物」としてまとめる
  const TH=.034,lab=new Int16Array(N),obs=[];const st=new Int32Array(N);
  for(let k=0;k<N;k++){if(lab[k]||H[k]<TH)continue;let sp=0,id=obs.length+1,L=[];st[sp++]=k;lab[k]=id;while(sp){const q=st[--sp];L.push(q);const c=q%NX;for(const d of[1,-1,NX,-NX]){const e=q+d;if(e<0||e>=N||lab[e]||H[e]<TH)continue;if((d==1&&c==NX-1)||(d==-1&&c==0))continue;lab[e]=id;st[sp++]=e}}
    let x=0,z=0,hs=[];for(const q of L){x+=q%NX;z+=q/NX|0;hs.push(H[q])}hs.sort((a,b)=>a-b);x=X0+(x/L.length+.5)*CELL;z=Z0+(z/L.length+.5)*CELL;let sxx=0,sxz=0,szz=0;for(const q of L){const a=X0+(q%NX+.5)*CELL-x,b=Z0+((q/NX|0)+.5)*CELL-z;sxx+=a*a;sxz+=a*b;szz+=b*b}const m=L.length,tr=(sxx+szz)/m/2,df=Math.sqrt(((sxx-szz)/m/2)**2+(sxz/m)**2);
    obs.push({id,n:L.length,cells:L,x,z,h:hs[Math.min(hs.length-1,hs.length*.9|0)],long:Math.sqrt((tr+df)*12),wide:Math.sqrt(Math.max(0,tr-df)*12),ang:.5*Math.atan2(2*sxz,sxx-szz)})}
  for(const o of obs)if(o.n<14||o.h<.04){for(const q of o.cells){H[q]=0;lab[q]=0}o.n=0}
  const list=obs.filter(o=>o.n);
  for(let k=0;k<N;k++)if(H[k]<-8)H[k]=0;else if(H[k]<TH)H[k]=Math.max(0,H[k]);
  return{w,h,f,X,yy,iz,H,lab,seen:cnt,out,obs:list,inl:inl/I.length,D,S}}
export const cellAt=(x,z)=>{const c=Math.floor((x-X0)/CELL),r=Math.floor((z-Z0)/CELL);return c<0||r<0||c>=NX||r>=NZ?-1:r*NX+c};
export const heightAt=(F,x,z)=>{const k=cellAt(x,z);return k<0?0:F.H[k]};
// a→b の弾道が物に当たる場所（0〜1）。当たらなければ 2
export function hitRay(F,ax,ay,az,bx,by,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.ceil(d/CELL*1.6));for(let i=1;i<=n;i++){const t=i/n,k=cellAt(ax+(bx-ax)*t,az+(bz-az)*t);if(k>=0&&F.H[k]>.034&&F.H[k]>ay+(by-ay)*t)return t}return 2}
// 画面の1点から伸ばした線が当たる面（机か物の上）
export function cast(F,o,d){if(d[1]>=-1e-3)return null;const T=-o[1]/d[1];if(F){const n=Math.min(700,Math.ceil(Math.hypot(d[0],d[2])*T/CELL*1.5));let s=Math.max(0,1-(.9/Math.max(.9,o[1])));for(let i=0;i<=n;i++){const t=T*(i/n),y=o[1]+d[1]*t;if(y>.8)continue;const k=cellAt(o[0]+d[0]*t,o[2]+d[2]*t);if(k>=0&&F.H[k]>.034&&y<F.H[k])return{x:o[0]+d[0]*t,y:Math.max(0,y),z:o[2]+d[2]*t,obj:F.lab[k],top:y>F.H[k]-.02}}}return{x:o[0]+d[0]*T,y:0,z:o[2]+d[2]*T,obj:0}}
