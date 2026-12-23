// The water slide, as one long list of positions and orientations, one sample per unit.
import * as T from 'three';
export const END=1985, LAST=2046, TUN=[[610,690],[1285,1365]], LOOP=[1030,1112], ROLL=[1640,1725];
const N=LAST+60, P=new Float32Array(N*3), Q=new Float32Array(N*4), Gd=new Float32Array(N*3);
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const bump=(s,a,b,e)=>ss(a,a+e,s)*(1-ss(b-e,b,s));
export const yaw=s=>(.85*Math.sin(s/95)+.4*Math.sin(s/47+1))*(1-ss(1900,1980,s)*.6);
export const pitch=s=>-.09+.08*Math.sin(s/61)-.72*(bump(s,322,366,14)+bump(s,850,900,16)+bump(s,1530,1580,16))-1.3*ss(END-4,LAST-12,s);
{const p=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),f=new T.Vector3();
 for(let i=0;i<N;i++){const y=yaw(i),lp=ss(LOOP[0],LOOP[1],i)*Math.PI*2,inL=i>LOOP[0]&&i<LOOP[1];
  e.set(pitch(i)+lp,y,(yaw(i+1)-yaw(i-1))*14*(inL?0:1)+ss(ROLL[0],ROLL[1],i)*Math.PI*2);q.setFromEuler(e);
  P.set([p.x,p.y,p.z],i*3);Q.set([q.x,q.y,q.z,q.w],i*4);f.set(0,0,-1).applyQuaternion(q);if(inL){f.x+=Math.cos(y)*.1;f.z-=Math.sin(y)*.1}p.add(f)}
 const W=70;for(let i=0;i<N;i++)for(let k=0;k<3;k++){let a=0,n=0;for(let j=Math.max(0,i-W);j<=Math.min(N-1,i+W);j+=5){a+=P[j*3+k];n++}Gd[i*3+k]=a/n}
 for(let i=0;i<N;i++)Gd[i*3+1]-=20}
export const mk=()=>({p:new T.Vector3(),q:new T.Quaternion(),r:new T.Vector3(),u:new T.Vector3(),f:new T.Vector3()});
const q2=new T.Quaternion();
export function at(s,o){s=Math.min(N-2,Math.max(0,s));const i=s|0,k=s-i,a=i*3,b=i*4;
 o.p.set(P[a]+(P[a+3]-P[a])*k,P[a+1]+(P[a+4]-P[a+1])*k,P[a+2]+(P[a+5]-P[a+2])*k);
 o.q.set(Q[b],Q[b+1],Q[b+2],Q[b+3]);q2.set(Q[b+4],Q[b+5],Q[b+6],Q[b+7]);o.q.slerp(q2,k);
 o.r.set(1,0,0).applyQuaternion(o.q);o.u.set(0,1,0).applyQuaternion(o.q);o.f.set(0,0,-1).applyQuaternion(o.q);return o}
export const ground=(s,v)=>{const i=Math.min(N-1,Math.max(0,s|0))*3;return v.set(Gd[i],Gd[i+1],Gd[i+2])};
export const WY=-.5, RR=.86;
// where something of the noodle's size sits at angle a up the wall
export const lie=(a,h,o)=>{const y=-Math.cos(a)*RR,w=WY+.07,d=y-w;o.x=Math.sin(a)*RR;o.y=w+.5*(d+Math.sqrt(d*d+.012))+h;return o};
export const inT=s=>TUN.some(t=>s>t[0]-22&&s<t[1]+14);
