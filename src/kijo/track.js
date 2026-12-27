// カメラの位置を毎フレーム求める。机の面を y=0、最初のカメラの高さを 1 とする。
// 最初に撮った景色（キーフレーム）の小さな模様を、いまの画像の中から探し、6自由度の姿勢を最小二乗で解く
export const mul3=(A,B)=>{const C=new Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)C[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[c+3]+A[r*3+2]*B[c+6];return C};
export const tr3=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]];
export const mv=(A,x,y,z)=>[A[0]*x+A[1]*y+A[2]*z,A[3]*x+A[4]*y+A[5]*z,A[6]*x+A[7]*y+A[8]*z];
const expm=(x,y,z)=>{const t=Math.hypot(x,y,z);if(t<1e-9)return[1,-z,y,z,1,-x,-y,x,1];const s=Math.sin(t)/t,c=(1-Math.cos(t))/t/t;return[1-c*(y*y+z*z),c*x*y-s*z,c*x*z+s*y,c*x*y+s*z,1-c*(x*x+z*z),c*y*z-s*x,c*x*z-s*y,c*y*z+s*x,1-c*(x*x+y*y)]};
const ortho=R=>{let[a,b,c,d,e,f]=R;let n=Math.hypot(a,b,c);a/=n;b/=n;c/=n;const k=a*d+b*e+c*f;d-=k*a;e-=k*b;f-=k*c;n=Math.hypot(d,e,f);d/=n;e/=n;f/=n;return[a,b,c,d,e,f,b*f-c*e,c*d-a*f,a*e-b*d]};
// 重力の向き（カメラ座標で上向き）から最初の姿勢を作る。奥が -z
export function startPose(up){const n=Math.hypot(...up),u=up.map(v=>v/n);let f=[-u[2]*u[0],-u[2]*u[1],1-u[2]*u[2]];const k=Math.hypot(...f)||1;f=f.map(v=>v/k); // 前方の水平成分
  const zc=f.map(v=>-v),xc=[u[1]*zc[2]-u[2]*zc[1],u[2]*zc[0]-u[0]*zc[2],u[0]*zc[1]-u[1]*zc[0]];
  const R=[xc[0],u[0],zc[0],xc[1],u[1],zc[1],xc[2],u[2],zc[2]];return{R,t:mv(R,0,-1,0)}}
export const camPos=p=>{const q=mv(tr3(p.R),...p.t);return[-q[0],-q[1],-q[2]]};
const LV=4,R0=4,NP=81;
function pyr(gray,w,h){const L=[{w,h,g:gray.slice()}];for(let l=1;l<LV;l++){const a=L[l-1],W=a.w>>1,H=a.h>>1,o=new Float32Array(W*H),g=a.g,s=a.w;for(let y=0;y<H;y++)for(let x=0,k=y*2*s,j=y*W;x<W;x++,k+=2,j++)o[j]=(g[k]+g[k+1]+g[k+s]+g[k+s+1])*.25;L.push({w:W,h:H,g:o})}return L}
export function toGray(d,n,o=new Float32Array(n)){for(let i=0,j=0;i<n;i++,j+=4)o[i]=d[j]*.3+d[j+1]*.59+d[j+2]*.11;return o}
const smp=(L,x,y)=>{const i=x|0,j=y|0,f=x-i,e=y-j,k=j*L.w+i,g=L.g;return(g[k]*(1-f)+g[k+1]*f)*(1-e)+(g[k+L.w]*(1-f)+g[k+L.w+1]*f)*e};
const T=new Float32Array(NP),GX=new Float32Array(NP),GY=new Float32Array(NP),P11=new Float32Array(121);
export class Tracker{
  constructor(w,h,f){Object.assign(this,{w,h,f,cx:w/2,cy:h/2,kfs:[],pts:[],ok:false,lost:0,inl:0,vis:0,q:0})}
  proj(p,X){const[x,y,z]=mv(p.R,X[0],X[1],X[2]),a=x+p.t[0],b=y+p.t[1],c=z+p.t[2];return c<.02?null:[this.f*a/c+this.cx,this.f*b/c+this.cy,c]}
  ray(p,u,v){const Rt=tr3(p.R),d=mv(Rt,(u-this.cx)/this.f,(v-this.cy)/this.f,1);return{o:camPos(p),d}}
  // surf(ray,u,v) が、その画素に写っている面の点と法線を返す
  start(gray,pose,surf){this.pose=pose;this.vel=null;this.surf=surf;this.kfs=[];this.pts=[];this.ok=true;this.lost=0;this.hist=0;this.addKF(pyr(gray,this.w,this.h),pose,190)}
  addKF(P,pose,max){const kf={P,pose:{R:pose.R.slice(),t:pose.t.slice()},c:camPos(pose),i:this.kfs.length};
    const s=P[2],m=new Float32Array(s.w*s.h);let a=0;for(const v of s.g)a+=v;kf.tiny=s;this.kfs.push(kf);
    const{w,h,g}=P[0],C=Math.round(Math.min(w,h)/14),L=[];
    for(let cy=10;cy+C<h-10;cy+=C)for(let cx=10;cx+C<w-10;cx+=C){let best=0,bx=0,by=0;
      for(let y=cy;y<cy+C;y+=2)for(let x=cx;x<cx+C;x+=2){let xx=0,xy=0,yy=0;for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const k=(y+j)*w+x+i,p=g[k+1]-g[k-1],q=g[k+w]-g[k-w];xx+=p*p;xy+=p*q;yy+=q*q}
        const e=(xx+yy)/2-Math.sqrt(((xx-yy)/2)**2+xy*xy);if(e>best){best=e;bx=x;by=y}}
      if(best>260)L.push([best,bx,by])}
    L.sort((a,b)=>b[0]-a[0]);let n=0;
    for(const[e,x,y]of L){if(n>=max)break;const S=this.surf(this.ray(pose,x,y),x,y,kf.i==0);if(!S)continue;this.pts.push({kf,u:x,v:y,X:S.X,X0:S.X.slice(),N:S.N,dir:nrm(sub(S.X,kf.c)),r0:len(sub(S.X,kf.c)),A:0,B:0,good:0,bad:0,e});n++}}
  // 1点を探す。from→今の画像。lv は使う段
  find(P,pose,pt,q,lvs){const kf=pt.kf,Z=pt.N; // 面に沿った2方向で変形を求める
    const a=Math.abs(Z[1])>.8?[1,0,0]:[-Z[2],0,Z[0]],al=Math.hypot(...a)||1,t1=a.map(v=>v/al),t2=[Z[1]*t1[2]-Z[2]*t1[1],Z[2]*t1[0]-Z[0]*t1[2],Z[0]*t1[1]-Z[1]*t1[0]],e=.01*q[2];
    const k0=this.proj(kf.pose,pt.X),k1=this.proj(kf.pose,ad(pt.X,t1,e)),k2=this.proj(kf.pose,ad(pt.X,t2,e)),c1=this.proj(pose,ad(pt.X,t1,e)),c2=this.proj(pose,ad(pt.X,t2,e));if(!k0||!k1||!k2||!c1||!c2)return null;
    const c=[c1[0]-q[0],c2[0]-q[0],c1[1]-q[1],c2[1]-q[1]],D=c[0]*c[3]-c[1]*c[2];if(Math.abs(D)<1e-4)return null;const K=[k1[0]-k0[0],k2[0]-k0[0],k1[1]-k0[1],k2[1]-k0[1]];
    const M=[(K[0]*c[3]-K[1]*c[2])/D,(-K[0]*c[1]+K[1]*c[0])/D,(K[2]*c[3]-K[3]*c[2])/D,(-K[2]*c[1]+K[3]*c[0])/D],sc=Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]));if(sc>4||sc<.25)return null;
    let u=q[0],v=q[1],zn=0;
    for(const l of lvs){const B=P[l],s=1<<l,kl=Math.max(0,Math.min(LV-1,Math.round(l+Math.log2(sc)))),F=kf.P[kl],ks=1/(1<<kl),m0=M[0]*s*ks,m1=M[1]*s*ks,m2=M[2]*s*ks,m3=M[3]*s*ks,px=(pt.u+.5)*ks-.5,py=(pt.v+.5)*ks-.5;
      const ex=(Math.abs(m0)+Math.abs(m1))*5+1,ey=(Math.abs(m2)+Math.abs(m3))*5+1;if(px<ex||py<ey||px>F.w-ex-2||py>F.h-ey-2){if(l)continue;return null}
      let n=0;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++)P11[n++]=smp(F,px+m0*i+m1*j,py+m2*i+m3*j);
      let xx=0,xy=0,yy=0,mt=0,vt=0;n=0;for(let j=1;j<10;j++)for(let i=1;i<10;i++,n++){const k=j*11+i,gx=(P11[k+1]-P11[k-1])/2,gy=(P11[k+11]-P11[k-11])/2;T[n]=P11[k];GX[n]=gx;GY[n]=gy;mt+=P11[k]}
      mt/=NP;let sx=0,sy=0;for(let i=0;i<NP;i++){T[i]-=mt;vt+=T[i]*T[i];sx+=GX[i];sy+=GY[i]}sx/=NP;sy/=NP;for(let i=0;i<NP;i++){GX[i]-=sx;GY[i]-=sy;xx+=GX[i]*GX[i];xy+=GX[i]*GY[i];yy+=GY[i]*GY[i]}
      const D2=xx*yy-xy*xy;if(D2<60||vt<150){if(l)continue;return null}
      let x=(u+.5)/s-.5,y=(v+.5)/s-.5,ok=true;const x0=x,y0=y;
      for(let it=0;it<8;it++){if(x<R0+1||y<R0+1||x>B.w-R0-3||y>B.h-R0-3){ok=false;break}
        let mb=0,bx=0,by=0,vb=0,tb=0;const i0=x-R0|0,j0=y-R0|0,fx=x-R0-i0,fy=y-R0-j0,g=B.g,w=B.w,a0=(1-fx)*(1-fy),a1=fx*(1-fy),a2=(1-fx)*fy,a3=fx*fy;n=0;
        for(let j=0;j<9;j++)for(let i=0,k=(j0+j)*w+i0;i<9;i++,k++,n++){const z=g[k]*a0+g[k+1]*a1+g[k+w]*a2+g[k+w+1]*a3;mb+=z;vb+=z*z;tb+=z*T[n];bx-=z*GX[n];by-=z*GY[n]}
        mb/=NP;vb-=mb*mb*NP;zn=tb/Math.sqrt(vt*Math.max(vb,1));const G=Math.sqrt(vt/Math.max(vb,1)),gn=Math.max(.6,Math.min(1.6,G));
        let rx=0,ry=0;rx=bx*gn;ry=by*gn;for(let i=0;i<NP;i++){rx+=T[i]*GX[i];ry+=T[i]*GY[i]}
        const dx=(yy*rx-xy*ry)/D2,dy=(xx*ry-xy*rx)/D2;x+=dx;y+=dy;if(dx*dx+dy*dy<4e-4)break}
      if(!ok||Math.hypot(x-x0,y-y0)>(l>1?7:5)){if(l==lvs[lvs.length-1]&&l==0)return null;if(l>1)return null;continue}
      u=(x+.5)*s-.5;v=(y+.5)*s-.5}
    return zn>.72?{pt,x:u,y:v,zn}:null}
  solve(pose,obs,th,it=8){let R=pose.R,t=pose.t,lam=1e-4;
    for(let k=0;k<it;k++){const A=new Float64Array(42),s2=th*th;
      for(const o of obs){const X=o.pt.X,p=mv(R,X[0],X[1],X[2]),x=p[0]+t[0],y=p[1]+t[1],z=p[2]+t[2];if(z<.02)continue;const iz=1/z,f=this.f,ru=o.x-(f*x*iz+this.cx),rv=o.y-(f*y*iz+this.cy),e=(ru*ru+rv*rv)/s2;const w=(o.w||1)/((1+e)*(1+e));
        const a=[f*iz,0,-f*x*iz*iz],b=[0,f*iz,-f*y*iz*iz],J=[a[0],a[1],a[2],p[1]*a[2]-p[2]*a[1],p[2]*a[0]-p[0]*a[2],p[0]*a[1]-p[1]*a[0]],Q=[b[0],b[1],b[2],p[1]*b[2]-p[2]*b[1],p[2]*b[0]-p[0]*b[2],p[0]*b[1]-p[1]*b[0]];
        for(let i=0;i<6;i++){for(let j=i;j<6;j++)A[i*7+j]+=w*(J[i]*J[j]+Q[i]*Q[j]);A[i*7+6]+=w*(J[i]*ru+Q[i]*rv)}}
      for(let i=0;i<6;i++){for(let j=0;j<i;j++)A[i*7+j]=A[j*7+i];A[i*7+i]*=1+lam;A[i*7+i]+=1e-3}
      for(let i=0;i<6;i++){let q=i;for(let r=i+1;r<6;r++)if(Math.abs(A[r*7+i])>Math.abs(A[q*7+i]))q=r;if(q!=i)for(let c=0;c<7;c++){const v=A[i*7+c];A[i*7+c]=A[q*7+c];A[q*7+c]=v}const d=A[i*7+i];if(Math.abs(d)<1e-12)return null;for(let r=0;r<6;r++)if(r!=i){const m=A[r*7+i]/d;for(let c=i;c<7;c++)A[r*7+c]-=m*A[i*7+c]}}
      const d=[0,1,2,3,4,5].map(i=>A[i*7+6]/A[i*7+i]);if(!d.every(isFinite))return null;
      R=ortho(mul3(expm(d[3],d[4],d[5]),R));t=[t[0]+d[0],t[1]+d[1],t[2]+d[2]];if(Math.hypot(...d)<1e-6)break}
    return{R,t}}
  cand(pose,max,far){const c=camPos(pose),L=[];for(const p of this.pts){const q=this.proj(pose,p.X);if(!q||q[0]<6||q[1]<6||q[0]>this.w-7||q[1]>this.h-7)continue;const d=nrm(sub(p.X,c)),k=dot(d,p.dir);if(k<.6)continue;L.push({p,q,s:k*3+Math.min(p.good,8)*.05-Math.min(p.bad,10)*.25+Math.random()*.15})}
    L.sort((a,b)=>b.s-a.s);const C=this.w/9,seen=new Map,o=[];for(const l of L){const k=(l.q[0]/C|0)+(l.q[1]/C|0)*64,n=seen.get(k)||0;if(n>=(far?2:4))continue;seen.set(k,n+1);o.push(l);if(o.length>=max)break}return o}
  attempt(P,p0){let pose=p0;
    const co=[];for(const{p,q}of this.cand(pose,46,true)){const o=this.find(P,pose,p,q,[3,2]);if(o)co.push(o)}
    if(co.length>=7){const b=this.solve(pose,co,7);const c=b&&this.solve(b,co,3);if(c)pose=c}
    const L=this.cand(pose,110),fo=[];for(const{p,q}of L){const o=this.find(P,pose,p,q,[1,0]);if(o)fo.push(o);else p.bad++}
    if(fo.length<9)return{n:0,v:L.length};let b=this.solve(pose,fo,4);b=b&&this.solve(b,fo,1.6);if(!b)return{n:0,v:L.length};
    let n=0,se=0;for(const o of fo){const q=this.proj(b,o.pt.X);o.e=q?Math.hypot(q[0]-o.x,q[1]-o.y):99;if(o.e<2.6){n++;se+=o.e}}
    return{n,v:L.length,pose:b,fo,se:se/Math.max(1,n)}}
  step(gray){const P=pyr(gray,this.w,this.h);let r=null;
    if(this.lost<6){const g=this.vel?{R:ortho(mul3(this.vel.R,this.pose.R)),t:this.pose.t.map((v,i)=>v+this.vel.t[i])}:this.pose;r=this.attempt(P,g);if(!this.good(r)&&this.vel){const q=this.attempt(P,this.pose);if(q.n>r.n)r=q}}
    if(!this.good(r)){ // 見失ったら、撮ってある景色と小さな画像で見比べて戻る
      if(this.lost>1){const S=P[2];let L=this.kfs.map(k=>[ncc(k.tiny,S),k]).sort((a,b)=>b[0]-a[0]).slice(0,2);if(this.last)L.unshift([1,{pose:this.last}]);for(const[,k]of L){const q=this.attempt(P,k.pose);if(!r||q.n>(r.n||0))r=q;if(this.good(q))break}}}
    if(this.good(r)){const o=this.pose,p=r.pose,dR=mul3(p.R,tr3(o.R));this.vel=this.lost?null:{R:expm(...lg(dR).map(v=>v*.7)),t:p.t.map((v,i)=>(v-o.t[i])*.7)};this.pose=p;this.last=p;this.lost=0;this.ok=true;this.inl=r.n;this.vis=r.v;this.err=r.se;
      for(const x of r.fo){const q=x.pt;if(x.e<2.6){q.good++;q.bad=Math.max(0,q.bad-1)}else q.bad+=2;if(x.e<4)this.refine(q,x,p)}
      this.pts=this.pts.filter(q=>q.bad<14||q.bad<q.good*.5);
      const c=camPos(p),near=Math.min(...this.kfs.map(k=>len(sub(k.c,c))*1.2+(1-dot(k.pose.R.slice(6),p.R.slice(6)))*3));
      if(near>.26&&r.n>28&&r.se<1.1&&this.kfs.length<14&&(!this.vel||len(this.vel.t)<.02))this.addKF(P,p,Math.min(90,520-this.pts.length));
      return true}
    this.lost++;this.vel=null;if(this.lost>4)this.ok=false;return false}
  good(r){return r&&r.n>=12&&r.n>r.v*.24}
  refine(q,o,p){ // 奥行きの読み違いを、動きのずれから少しずつ直す
    const h=1e-3,a=this.proj(p,q.X),X2=ad(q.X,q.dir,h*q.r0),b=this.proj(p,X2);if(!a||!b)return;const jx=(b[0]-a[0])/h,jy=(b[1]-a[1])/h,j=jx*jx+jy*jy;if(j<400)return;const rx=o.x-a[0],ry=o.y-a[1];q.A=Math.min(q.A+j,6e5);const pr=(q.flat?9e4:2.2e4),g=(jx*rx+jy*ry)/(q.A+pr),off=dot(sub(q.X,q.X0),q.dir)/q.r0,nx=Math.max(-.14,Math.min(.14,off+g-off*pr/(q.A+pr)*.05));q.X=ad(q.X0,q.dir,nx*q.r0)}
}
const lg=R=>{const c=Math.max(-1,Math.min(1,(R[0]+R[4]+R[8]-1)/2)),w=Math.acos(c),s=w<1e-6?.5:w/(2*Math.sin(w));return[(R[7]-R[5])*s,(R[2]-R[6])*s,(R[3]-R[1])*s]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],ad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
function ncc(a,b){let ma=0,mb=0,n=0;const N=a.g.length;for(let i=0;i<N;i+=3){ma+=a.g[i];mb+=b.g[i];n++}ma/=n;mb/=n;let x=0,y=0,z=0;for(let i=0;i<N;i+=3){const p=a.g[i]-ma,q=b.g[i]-mb;x+=p*q;y+=p*p;z+=q*q}return x/Math.sqrt(y*z+1)}
