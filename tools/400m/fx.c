// gas sim (MAC, MacCormack, multigrid) + lit volume raymarch -> raw float frames
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
#define MAX(a,b) ((a)>(b)?(a):(b))
#define MIN(a,b) ((a)<(b)?(a):(b))
#define CL(x,a,b) MIN(MAX(x,a),b)
typedef float f;
int nx,ny,nz; size_t N; f h; 
#define ID(i,j,k) ((size_t)(i)+(size_t)nx*((j)+(size_t)ny*(k)))
f *u,*v,*w,*u1,*v1,*w1,*d,*T,*F,*tmp,*tmp2,*dv,*pp;
f *al(){return calloc(N+64,sizeof(f));}
static inline f samp(const f*a,f x,f y,f z){ // index coords
  x=CL(x,0,nx-1.001f);y=CL(y,0,ny-1.001f);z=CL(z,0,nz-1.001f);
  int i=x,j=y,k=z; f a1=x-i,b=y-j,c=z-k; const f*q=a+ID(i,j,k); size_t sy=nx,sz=(size_t)nx*ny;
  f c00=q[0]+(q[1]-q[0])*a1,c10=q[sy]+(q[sy+1]-q[sy])*a1,c01=q[sz]+(q[sz+1]-q[sz])*a1,c11=q[sz+sy]+(q[sz+sy+1]-q[sz+sy])*a1;
  f c0=c00+(c10-c00)*b,c1=c01+(c11-c01)*b; return c0+(c1-c0)*c;}
static inline void mm(const f*a,f x,f y,f z,f*lo,f*hi){x=CL(x,0,nx-1.001f);y=CL(y,0,ny-1.001f);z=CL(z,0,nz-1.001f);int i=x,j=y,k=z;const f*q=a+ID(i,j,k);size_t sy=nx,sz=(size_t)nx*ny;f l=1e30,m=-1e30;for(int c=0;c<8;c++){f t=q[(c&1)+((c>>1)&1)*sy+((c>>2)&1)*sz];l=MIN(l,t);m=MAX(m,t);}*lo=l;*hi=m;}
// velocity at index position of component c offset
static inline void velat(int c,int i,int j,int k,f*a,f*b,f*g){ // c:0 u-face,1 v-face,2 w-face,3 center
  f x=i,y=j,z=k; 
  if(c==0){*a=u[ID(i,j,k)];*b=samp(v,x-.5f,y+.5f,z);*g=samp(w,x-.5f,y,z+.5f);}
  else if(c==1){*b=v[ID(i,j,k)];*a=samp(u,x+.5f,y-.5f,z);*g=samp(w,x,y-.5f,z+.5f);}
  else if(c==2){*g=w[ID(i,j,k)];*a=samp(u,x+.5f,y,z-.5f);*b=samp(v,x,y+.5f,z-.5f);}
  else {*a=.5f*(u[ID(i,j,k)]+(i+1<nx?u[ID(i+1,j,k)]:u[ID(i,j,k)]));*b=.5f*(v[ID(i,j,k)]+(j+1<ny?v[ID(i,j+1,k)]:v[ID(i,j,k)]));*g=.5f*(w[ID(i,j,k)]+(k+1<nz?w[ID(i,j,k+1)]:0));}
}
void advect(f*dst,const f*src,int c,f dt,int mac){ f s=dt/h;
  #pragma omp parallel for schedule(static)
  for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){ f a,b,g; velat(c,i,j,k,&a,&b,&g);
    f x=i-s*a,y=j-s*b,z=k-s*g; tmp[ID(i,j,k)]=samp(src,x,y,z);}
  if(!mac){memcpy(dst,tmp,N*4);return;}
  #pragma omp parallel for schedule(static)
  for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){ f a,b,g; velat(c,i,j,k,&a,&b,&g);
    size_t q=ID(i,j,k); f back=samp(tmp,i+s*a,j+s*b,k+s*g); f x=i-s*a,y=j-s*b,z=k-s*g; f lo,hi; mm(src,x,y,z,&lo,&hi);
    f r=tmp[q]+.5f*(src[q]-back); dst[q]=(r<lo||r>hi)?tmp[q]:r;}
}
// multigrid
#define ML 7
int LX[ML],LY[ML],LZ[ML],NL; f*MP[ML],*MR[ML],*ME[ML];
static void smooth(int l,int it,int rev){int X=LX[l],Y=LY[l],Z=LZ[l];f*p=MP[l],*r=MR[l];size_t XY=(size_t)X*Y; f h2=(1<<l)*(1<<l);
 for(int n=0;n<it*2;n++){int col=(n^rev)&1;
  #pragma omp parallel for schedule(static)
  for(int k=0;k<Z;k++)for(int j=0;j<Y;j++){size_t o=X*(j+(size_t)Y*k);for(int i=(j+k+col)&1;i<X;i+=2){size_t q=o+i;
    f s=0;f c=6; if(i>0)s+=p[q-1];else c+=1;if(i<X-1)s+=p[q+1];else c+=1;if(j>0)s+=p[q-X];else c+=1;if(j<Y-1)s+=p[q+X];else c+=1;if(k>0)s+=p[q-XY];else c-=1;if(k<Z-1)s+=p[q+XY];else c+=1; p[q]=(s-h2*r[q])/c;}}}}
static void vcyc(int l){ if(l==NL-1){smooth(l,30,0);return;} smooth(l,2,0);
 int X=LX[l],Y=LY[l],Z=LZ[l];f*p=MP[l],*r=MR[l],*e=ME[l];size_t XY=(size_t)X*Y;f ih2=1.f/((1<<l)*(1<<l));
 #pragma omp parallel for
 for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){size_t q=i+X*(j+(size_t)Y*k);f s=0,c=6;if(i>0)s+=p[q-1];else c+=1;if(i<X-1)s+=p[q+1];else c+=1;if(j>0)s+=p[q-X];else c+=1;if(j<Y-1)s+=p[q+X];else c+=1;if(k>0)s+=p[q-XY];else c-=1;if(k<Z-1)s+=p[q+XY];else c+=1;e[q]=r[q]-(s-c*p[q])*ih2;}
 int X2=LX[l+1],Y2=LY[l+1],Z2=LZ[l+1];
 #pragma omp parallel for
 for(int k=0;k<Z2;k++)for(int j=0;j<Y2;j++)for(int i=0;i<X2;i++){f s=0;for(int c=0;c<8;c++)s+=e[(2*i+(c&1))+X*((2*j+((c>>1)&1))+(size_t)Y*(2*k+(c>>2)))];MR[l+1][i+X2*(j+(size_t)Y2*k)]=s*.125f;}
 memset(MP[l+1],0,sizeof(f)*(size_t)X2*Y2*Z2); vcyc(l+1);
 f*c=MP[l+1];
 #pragma omp parallel for
 for(int k=0;k<Z;k++)for(int j=0;j<Y;j++)for(int i=0;i<X;i++){ f x=(i-.5f)*.5f,y=(j-.5f)*.5f,z=(k-.5f)*.5f;x=CL(x,0,X2-1.001f);y=CL(y,0,Y2-1.001f);z=CL(z,0,Z2-1.001f);int a=x,b=y,g=z;f fx=x-a,fy=y-b,fz=z-g;f*q=c+a+X2*(b+(size_t)Y2*g);size_t sy=X2,sz=(size_t)X2*Y2;
   f c00=q[0]+(q[1]-q[0])*fx,c10=q[sy]+(q[sy+1]-q[sy])*fx,c01=q[sz]+(q[sz+1]-q[sz])*fx,c11=q[sz+sy]+(q[sz+sy+1]-q[sz+sy])*fx;f c0=c00+(c10-c00)*fy,c1=c01+(c11-c01)*fy;p[i+X*(j+(size_t)Y*k)]+=c0+(c1-c0)*fz;}
 smooth(l,2,1);
}
void project(){ 
 #pragma omp parallel for
 for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){size_t q=ID(i,j,k);
  f ue=i<nx-1?u[q+1]:u[q],ve=j<ny-1?v[q+nx]:v[q],we=k<nz-1?w[q+(size_t)nx*ny]:w[q]; f wb=k?w[q]:0; MR[0][q]=(ue-u[q]+ve-v[q]+we-wb)-dv[q]*h;}
 vcyc(0);vcyc(0); f*p=MP[0];
 #pragma omp parallel for
 for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){size_t q=ID(i,j,k);u[q]-=p[q]-(i?p[q-1]:-p[q]);v[q]-=p[q]-(j?p[q-nx]:-p[q]);if(k)w[q]-=p[q]-p[q-(size_t)nx*ny];else w[q]=0;}
}
// noise
static f *NZ; 
static inline f hsh(int i,int j,int k){unsigned n=(i*73856093u)^(j*19349663u)^(k*83492791u);n=(n^(n>>13))*1274126177u;n^=n>>16;return (n&0xffffff)/(f)0x1000000;}
static f vn(f x,f y,f z){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 #define H(a,b,c) hsh(i+a,j+b,k+c)
 f a=H(0,0,0)+(H(1,0,0)-H(0,0,0))*x,b=H(0,1,0)+(H(1,1,0)-H(0,1,0))*x,c=H(0,0,1)+(H(1,0,1)-H(0,0,1))*x,e=H(0,1,1)+(H(1,1,1)-H(0,1,1))*x;a+=(b-a)*y;c+=(e-c)*y;return a+(c-a)*z;}
static f fb(f x,f y,f z,int o){f s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=a*vn(x,y,z);t+=a;x=x*2.03f+7;y=y*2.03f+3;z=z*2.03f+11;a*=.5;}return s/t;}
typedef struct{f x,y,z,r,sq;f vx,vy,vz,vr;f dens,temp,fuel;int off;f ns;}Src;
int main(int c,char**a){ const char*kind=a[1];int res=atoi(a[2]);const char*out=a[3];int PX=atoi(a[4]);
 f sx,sy,sz;int frames,sub=2;f alpha=0,beta=2,eps=.25,cool=.5,burn=2,soot=1,heat=1,expd=0,diss=0,drag=0,turb=0;Src S[24];int ns=0; int f0=0,fn=0,fs=1; f kext=4;f alb[3]={.3,.29,.28};f g=.3; int fire=0; f emi=6; f grav=0; int wind=0; f sunI=5.0; int loop=0; f emp=0;
 int seed=c>5?atoi(a[5]):1; srand(seed);
 #define R ((rand()/(f)RAND_MAX)*2-1)
 if(!strcmp(kind,"explosion")){sx=17;sy=13;sz=13.6;frames=78;sub=3;alpha=.25;beta=7.5;eps=.42;cool=.75;burn=3.0;soot=1.3;heat=1.35;expd=3.0;turb=26;drag=.45;fire=1;kext=4.2;emi=5.2;alb[0]=.17;alb[1]=.158;alb[2]=.148;
  S[ns++]=(Src){0,0,1.1,1.0,1, 0,0,7,7, 1.0,1.6,1.6,4,.5};
  S[ns++]=(Src){-1.7,.4,.8,.7,1, -8,0,5,5, .9,1.5,1.5,5,.4};
  S[ns++]=(Src){1.6,-.3,.8,.7,1, 9,0,4.5,5, .9,1.5,1.5,5,.4};
  S[ns++]=(Src){.5,1.3,1.1,.6,1, 2,4,9,4, .9,1.5,1.4,7,.4};
  S[ns++]=(Src){-.6,-1.0,1.6,.6,1, -3,-3,10,4, .9,1.5,1.4,6,.4};
  f0=1;fn=40;fs=0;}
 else if(!strcmp(kind,"puff")){sx=sy=sz=8;frames=76;alpha=.12;beta=3.0;eps=.32;cool=.7;turb=6;kext=5.5;alb[0]=.15;alb[1]=.14;alb[2]=.132;
  S[ns++]=(Src){-.3,0,1.6,1.15,1,.5,0,2.4,3.2,2.6,1.3,0,10,.5};f0=6;fn=64;drag=.3;diss=.05;}
 else if(!strcmp(kind,"dust")){sx=10;sy=9;sz=7.5;frames=76;alpha=.12;beta=1.2;eps=.22;cool=1.2;turb=3.6;kext=2.6;alb[0]=.965;alb[1]=.90;alb[2]=.80;g=.45;
  S[ns++]=(Src){0,0,.7,.95,.7,1.2,0,1.0,3.6,1.2,.8,0,8,.45};f0=4;fn=64;drag=.7;diss=.36;sunI=4.6;}
 else if(!strcmp(kind,"kick")){sx=sy=4;sz=5;frames=52;sub=4;alpha=0;beta=0;eps=.12;cool=1;turb=3.5;kext=6;alb[0]=.95;alb[1]=.86;alb[2]=.73;g=.3;grav=1;
  S[ns++]=(Src){0,0,.12,.16,1,.9,0,24,1.6,2.4,0,0,5,.10};S[ns++]=(Src){0,0,.1,.3,.5,.2,0,3.0,7,1.4,0,0,3,.12};
  for(int i=0;i<7;i++){f an=i*.9f;S[ns++]=(Src){cosf(an)*.14f,sinf(an)*.14f,.12,.07,1,cosf(an)*(2.5+R),sinf(an)*(2.5+R),17+7*R,.4,2.2,0,0,4,.08};}f0=0;fn=48;drag=.75;diss=.9;}
 else if(!strcmp(kind,"fire")){sx=5;sy=4.2;sz=8;frames=130;alpha=0;beta=6.5;eps=.35;cool=1.5;burn=2.2;soot=.35;heat=1.35;expd=1.0;turb=7;drag=.2;fire=1;kext=2.2;emi=11;alb[0]=.2;alb[1]=.18;alb[2]=.17;
  S[ns++]=(Src){0,0,.35,.95,.45,0,0,1.2,.6,.12,.9,.9,9999,.45};f0=50;fn=80;loop=16;}
 else return 1;
 { f m=MAX(sx,MAX(sy,sz)); h=m/res; int al16=32; nx=((int)(sx/h+.5)+al16/2)/al16*al16;ny=((int)(sy/h+.5)+al16/2)/al16*al16;nz=((int)(sz/h+.5)+al16/2)/al16*al16;}
 sx=nx*h;sy=ny*h;sz=nz*h;N=(size_t)nx*ny*nz; fprintf(stderr,"grid %d %d %d h %.4f\n",nx,ny,nz,h);
 u=al();v=al();w=al();u1=al();v1=al();w1=al();d=al();T=al();F=al();tmp=al();dv=al();
 int X=nx,Y=ny,Z=nz;NL=0;while(NL<ML&&X>=4&&Y>=4&&Z>=4&&(NL==0||1)){LX[NL]=X;LY[NL]=Y;LZ[NL]=Z;size_t n=(size_t)X*Y*Z;MP[NL]=calloc(n+8,4);MR[NL]=calloc(n+8,4);ME[NL]=calloc(n+8,4);NL++;if((X|Y|Z)&1)break;X/=2;Y/=2;Z/=2;}
 int PY=(int)(PX*sz/sx+.5); PY=(PY+2)/4*4; if(!strcmp(kind,"puff"))PY=PX;
 fprintf(stderr,"img %d %d world %.2f %.2f\n",PX,PY,sx,sz);
 char fnm[256];sprintf(fnm,"%s_%s.meta",out,kind);FILE*mf=fopen(fnm,"w");fprintf(mf,"%d %d %d %f %f %d\n",PX,PY,fn,sx,sz,loop);fclose(mf);
 sprintf(fnm,"%s_%s.raw",out,kind);FILE*fo=fopen(fnm,"wb");
 int pick[256],np=0; if(fs==0){int q=1;while(np<fn&&q<=frames){pick[np++]=q;q+= q<18?1:(q<40?2:3);}fn=np;}else for(int i=0;i<fn;i++)pick[np++]=f0+i;
 f*img=malloc(sizeof(f)*PX*PY*7);
 int hx=nx/2,hy=ny/2,hz=nz/2;size_t HN=(size_t)hx*hy*hz;f*hd=malloc(HN*4),*sl=malloc(HN*4),*am=malloc(HN*4),*gl=malloc(HN*4),*gt=malloc(HN*4);
 double t0=omp_get_wtime(); int done=0;
 for(int fr=0;fr<=pick[np-1];fr++){ f dt=1.f/24/sub;
  for(int s=0;s<sub;s++){ f time=fr/24.f+s*dt;
   // sources
   for(int q=0;q<ns;q++){Src*o=S+q;if(fr>=o->off)continue; f ramp=1;
    #pragma omp parallel for
    for(int k=0;k<nz;k++){f z=(k+.5f)*h;if(fabsf(z-o->z)>o->r*o->sq*1.6f)continue;for(int j=0;j<ny;j++){f y=(j+.5f)*h-sy/2;if(fabsf(y-o->y)>o->r*1.6f)continue;for(int i=0;i<nx;i++){f x=(i+.5f)*h-sx/2;f dx=x-o->x,dy=y-o->y,dz=(z-o->z)/o->sq;f r=sqrtf(dx*dx+dy*dy+dz*dz)/o->r;if(r>1.6f)continue;
      f n=fb(x/o->ns+q*17+(loop?0:0),y/o->ns,z/o->ns-time*(loop?3.f:1.f)+seed*13,3);f m=CL((1.0f-r+(n-.5f)*1.5f)*3,0,1);if(m<=0)continue;size_t id=ID(i,j,k);
      f rr=MIN(1.f,24*dt*(loop?.5f:1.f))*m; f pn=fire?CL((fb(x/o->ns*1.9f+q*5,y/o->ns*1.9f,z/o->ns*1.9f-time*2,3)-.32f)*3.2f,.12f,1.35f):1; d[id]+=(MAX(o->dens*m,d[id])-d[id])*rr;T[id]+=(MAX(o->temp*m*(.55f+.45f*pn),T[id])-T[id])*rr;F[id]+=(MAX(o->fuel*m*pn,F[id])-F[id])*rr;
      f il=o->vr/(r*o->r+.05f);f nv=fb(x/o->ns+91,y/o->ns+q*7,z/o->ns+seed,2)*1.6f;
      u[id]+=(o->vx*nv+dx*il*nv-u[id])*rr;v[id]+=(o->vy*nv+dy*il*nv-v[id])*rr;w[id]+=(o->vz*nv+MAX(dz,-.1f)*il*nv-w[id])*rr;}}}}
   // combustion, cooling, forces
   #pragma omp parallel for
   for(int k=0;k<nz;k++)for(int j=0;j<ny;j++)for(int i=0;i<nx;i++){size_t q=ID(i,j,k);f b=0;if(F[q]>1e-4f&&T[q]>.15f){b=MIN(F[q],burn*dt);F[q]-=b;T[q]+=heat*b;d[q]+=soot*b;}
     dv[q]=expd*b/dt*1.0f; f tt=T[q];if(tt>1e-3f){f cn=1;if(fire){f sc=1.f/(sx*.05f);cn=CL((vn(i*h*sc,j*h*sc,k*h*sc-time*3)*.6f+vn(i*h*sc*2.7f,j*h*sc*2.7f,k*h*sc*2.7f-time*5)*.4f-.25f)*3.4f,.25f,2.6f);}T[q]=tt/(1+cool*cn*dt*(1+.35f*tt*tt));} d[q]*=1-diss*dt; if(d[q]<1e-4f)d[q]=0;
     f fz=beta*T[q]-alpha*d[q]; if(grav>0&&d[q]>0.02f)fz-=9.0f; w[q]+=fz*dt; f dr=1-drag*dt;u[q]*=dr;v[q]*=dr;w[q]*=dr;}
   // vorticity confinement + turbulence
   if(eps>0){ f*mag=tmp;
    #pragma omp parallel for
    for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){size_t q=ID(i,j,k),Sy=nx,Sz=(size_t)nx*ny;f ox=(w[q+Sy]-w[q-Sy]-v[q+Sz]+v[q-Sz]),oy=(u[q+Sz]-u[q-Sz]-w[q+1]+w[q-1]),oz=(v[q+1]-v[q-1]-u[q+Sy]+u[q-Sy]);u1[q]=ox;v1[q]=oy;w1[q]=oz;mag[q]=sqrtf(ox*ox+oy*oy+oz*oz);}
    #pragma omp parallel for
    for(int k=2;k<nz-2;k++)for(int j=2;j<ny-2;j++)for(int i=2;i<nx-2;i++){size_t q=ID(i,j,k),Sy=nx,Sz=(size_t)nx*ny;if(d[q]<.01f&&T[q]<.01f)continue;f gx=mag[q+1]-mag[q-1],gy=mag[q+Sy]-mag[q-Sy],gz=mag[q+Sz]-mag[q-Sz];f l=1/(sqrtf(gx*gx+gy*gy+gz*gz)+1e-4f);gx*=l;gy*=l;gz*=l;f e=eps*.5f*dt/h*h*12;
      u[q]+=e*(gy*w1[q]-gz*v1[q]);v[q]+=e*(gz*u1[q]-gx*w1[q]);w[q]+=e*(gx*v1[q]-gy*u1[q]);
      if(turb>0){f act=MIN(1.f,T[q]*1.2f+.15f)*MIN(1.f,d[q]*3);if(act>.02f){f sc=1.f/(sx*.045f);f X0=i*h*sc,Y0=j*h*sc,Z0=k*h*sc;f x=.36f*X0+.48f*Y0-.8f*Z0,y=-.8f*X0+.6f*Y0,z=.48f*X0+.64f*Y0+.6f*Z0;f tz=time*2.2f;f A=turb*act*dt*2;
        u[q]+=A*(vn(x,y+tz,z)-.5f+.6f*(vn(x*2.3f+5,y*2.3f-tz,z*2.3f)-.5f));v[q]+=A*(vn(x+31,y,z+tz)-.5f+.6f*(vn(x*2.3f,y*2.3f+9,z*2.3f+tz)-.5f));w[q]+=A*(vn(x+tz,y+57,z)-.5f+.6f*(vn(x*2.3f-tz,y*2.3f,z*2.3f+4)-.5f));}}}
   }
   if(getenv("DBG")){double a0=0,mv=0;for(size_t q=0;q<N;q++){mv=MAX(mv,fabsf(u[q])+fabsf(v[q])+fabsf(w[q]));}
     project();double r1=0,r0=0;for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){size_t q=ID(i,j,k);double e=u[q+1]-u[q]+v[q+nx]-v[q]+w[q+(size_t)nx*ny]-w[q]-dv[q]*h;r1+=e*e;r0+=MR[0][q]*MR[0][q];}double m2=0;for(size_t q=0;q<N;q++)m2=MAX(m2,fabsf(u[q])+fabsf(v[q])+fabsf(w[q]));fprintf(stderr,"fr %d maxv %.1f -> %.1f res %.4g / %.4g\n",fr,mv,m2,sqrt(r1),sqrt(r0));} else project();
   advect(u1,u,0,dt,1);advect(v1,v,1,dt,1);advect(w1,w,2,dt,1);advect(dv,d,3,dt,1);
   f*t1=dv; dv=d; d=t1; advect(dv,T,3,dt,1); t1=dv;dv=T;T=t1; if(fire){advect(dv,F,3,dt,1);t1=dv;dv=F;F=t1;}
   f*t2; t2=u;u=u1;u1=t2;t2=v;v=v1;v1=t2;t2=w;w=w1;w1=t2; memset(dv,0,N*4);
  }
  int want=0;for(int i=0;i<np;i++)if(pick[i]==fr)want=1; if(!want)continue;
  // light volumes
  f Lx=-.78,Ly=-.38,Lz=.50;{f l=1/sqrtf(Lx*Lx+Ly*Ly+Lz*Lz);Lx*=l;Ly*=l;Lz*=l;}
  #pragma omp parallel for
  for(int k=0;k<hz;k++)for(int j=0;j<hy;j++)for(int i=0;i<hx;i++){f s=0,e=0;for(int q=0;q<8;q++){size_t id=ID(2*i+(q&1),2*j+((q>>1)&1),2*k+(q>>2));s+=d[id];f t=MAX(T[id]-.35f,0);e+=t*t*MIN(d[id],1.f);}hd[i+hx*(j+(size_t)hy*k)]=s*.125f;gl[i+hx*(j+(size_t)hy*k)]=e*.125f;}
  f H=2*h;
  #define HS(x,y,z) ({int _i=x,_j=y,_k=z;(_i<0||_j<0||_k<0||_i>=hx||_j>=hy||_k>=hz)?0.f:hd[_i+hx*(_j+(size_t)hy*_k)];})
  f dirs[6][3]={{0,0,1},{.8,0,.6},{-.8,0,.6},{0,.8,.6},{0,-.8,.6},{0,-1,.1}};
  #pragma omp parallel for schedule(dynamic,2)
  for(int k=0;k<hz;k++)for(int j=0;j<hy;j++)for(int i=0;i<hx;i++){size_t q=i+hx*(j+(size_t)hy*k);if(hd[q]<=0&&!(i&&hd[q-1]>0)&&!(i<hx-1&&hd[q+1]>0)&&!(k&&hd[q-(size_t)hx*hy]>0)&&!(k<hz-1&&hd[q+(size_t)hx*hy]>0)){sl[q]=0;am[q]=0;}
    f s=0;f x=i+.5f+Lx,y=j+.5f+Ly,z=k+.5f+Lz;while(x>=0&&y>=0&&z>=0&&x<hx&&y<hy&&z<hz&&s<8){s+=HS(x,y,z)*H*kext;x+=Lx;y+=Ly;z+=Lz;}sl[q]=s;
    f A=0;if(((i|j|k)&1)==0){for(int D=0;D<6;D++){f o=0;f st=1.6f;x=i+1+dirs[D][0]*st;y=j+1+dirs[D][1]*st;z=k+1+dirs[D][2]*st;int n=0;while(x>=0&&y>=0&&z>=0&&x<hx&&y<hy&&z<hz&&o<6&&n++<40){o+=HS(x,y,z)*H*kext*st;x+=dirs[D][0]*st;y+=dirs[D][1]*st;z+=dirs[D][2]*st;}A+=expf(-o*.55f);}
      am[q]=A/6;}}
  #pragma omp parallel for
  for(int k=0;k<hz;k++)for(int j=0;j<hy;j++)for(int i=0;i<hx;i++)am[i+hx*(j+(size_t)hy*k)]=am[(i&~1)+hx*((j&~1)+(size_t)hy*(k&~1))];
  // blur glow & ambient
  for(int pass=0;pass<2;pass++){f*A=pass?am:gl;int rep=pass?2:7;for(int r=0;r<rep;r++){
    #pragma omp parallel for
    for(int k=0;k<hz;k++)for(int j=0;j<hy;j++)for(int i=0;i<hx;i++){int st=pass?1:(r<3?2:3);f s=0;int I0=MAX(i-st,0),I1=MIN(i+st,hx-1),J0=MAX(j-st,0),J1=MIN(j+st,hy-1),K0=MAX(k-st,0),K1=MIN(k+st,hz-1);
      #define G(a,b,c) A[(a)+hx*((b)+(size_t)hy*(c))]
      s=2*G(i,j,k)+G(I0,j,k)+G(I1,j,k)+G(i,J0,k)+G(i,J1,k)+G(i,j,K0)+G(i,j,K1);gt[i+hx*(j+(size_t)hy*k)]=s/8;}
    memcpy(A,gt,HN*4);}}
  // raymarch
  f ta=5.5f*M_PI/180;f ca=cosf(ta),sa=sinf(ta);
  int S2x=hx; 
  #pragma omp parallel for schedule(dynamic,4)
  for(int py=0;py<PY;py++)for(int px=0;px<PX;px++){ f wx=(px+.5f)/PX*sx, wz=sz*(1-(py+.5f)/PY); if(!strcmp(kind,"puff")) wz=sz*(1-(py+.5f)/PY);
    // ray: dir (0,ca,-sa); passes through (wx, center y, wz)
    f st=h*.7f; f y=0,z=wz+sa/ca*(sy/2); f tr=1;f o[7]={0}; f jit=hsh(px,py,3)*st; y+=jit*ca;z-=jit*sa; f gx=wx/h-.5f;
    while(y<sy&&tr>.004f){ if(z>0&&z<sz){f gy=y/h-.5f,gz=z/h-.5f;f dd=samp(d,gx,gy,gz);
      if(dd>.004f){ // edge fade at domain sides
        f ed=MIN(MIN(wx,sx-wx),MIN(sz-z,1e9f))/(sx*.05f);ed=CL(ed,0,1);dd*=ed*ed*(3-2*ed);
        f sig=dd*kext;f a1=1-expf(-sig*st);
        f qx=gx*.5f-.25f,qy=gy*.5f-.25f,qz=gz*.5f-.25f;qx=CL(qx,0,hx-1.001f);qy=CL(qy,0,hy-1.001f);qz=CL(qz,0,hz-1.001f);
        int i=qx,j=qy,k=qz;f fx=qx-i,fy=qy-j,fz=qz-k;size_t q=i+hx*(j+(size_t)hy*k),Sy=hx,Sz=(size_t)hx*hy;
        #define TR(A) ({f*_a=A+q;f c00=_a[0]+(_a[1]-_a[0])*fx,c10=_a[Sy]+(_a[Sy+1]-_a[Sy])*fx,c01=_a[Sz]+(_a[Sz+1]-_a[Sz])*fx,c11=_a[Sz+Sy]+(_a[Sz+Sy+1]-_a[Sz+Sy])*fx;f c0=c00+(c10-c00)*fy,c1=c01+(c11-c01)*fy;c0+(c1-c0)*fz;})
        f od=TR(sl),ao=TR(am),gw=TR(gl);
        f cs=-(Ly*ca-Lz*sa); // cos between view dir and light travel dir
        f sun=0,at=1,sc=1,gg=g;for(int m=0;m<4;m++){f ph=(1-gg*gg)/powf(1+gg*gg-2*gg*(cs),1.5f)*.0796f*4;sun+=at*ph*expf(-od*sc);at*=.55f;sc*=.42f;gg*=.6f;}
        f up=CL(.55f+.45f*z/sz,0,1);
        f Lr=sunI*1.0f*sun*.55f+ao*up*.62f+ (1-ao)*0+.10f*ao, Lg=sunI*.86f*sun*.55f+ao*up*.72f+.075f*ao, Lb=sunI*.68f*sun*.55f+ao*up*.92f+.05f*ao;
        f gi=fire?gw*emi*1.1f:0;
        f wt=tr*a1; o[0]+=wt*alb[0]*(Lr*.42f);o[1]+=wt*alb[1]*(Lg*.42f);o[2]+=wt*alb[2]*(Lb*.42f); o[3]+=wt;
        if(fire){f t=samp(T,gx,gy,gz); f e=CL((t-.30f)/1.35f,0,1.5f); f I=emi*e*e*(.45f+1.6f*e*e)*MIN(dd*1.8f,1.4f)*2.4f; f cr=1,cg=CL(.10f+.34f*e,0,.62f),cb=CL(.008f+.085f*e*e,0,.26f);
          o[4]+=tr*st*I*cr*1.0f+wt*alb[0]*gi;o[5]+=tr*st*I*cg+wt*alb[1]*gi*.33f;o[6]+=tr*st*I*cb+wt*alb[2]*gi*.06f; }
        tr*=1-a1;
      }}
      y+=st*ca;z-=st*sa;}
    o[3]=1-tr; if(o[3]>.996f)o[3]=1; memcpy(img+7*(px+(size_t)PX*py),o,28);}
  fwrite(img,4,(size_t)PX*PY*7,fo); done++;
  if(done%8==1)fprintf(stderr,"%s frame %d (%d/%d) %.1fs\n",kind,fr,done,np,omp_get_wtime()-t0);
 }
 fclose(fo); return 0;}
