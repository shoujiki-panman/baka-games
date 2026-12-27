#include "sdf.h"
static float n2(float x,float y){return vn3(x,y,.5f);}
static float f2(float x,float y,int o){float s=0,a=.5f,t=0;for(int i=0;i<o;i++){s+=a*n2(x,y);t+=a;float X=.8f*x-.6f*y;y=.6f*x+.8f*y;x=X;x=x*2.03f+13.1f;y=y*2.03f+7.7f;a*=.5f;}return s/t;}
static float rdg(float x,float y,int o){float s=0,a=.5f,t=0,w=1;for(int i=0;i<o;i++){float n=1-fabsf(2*n2(x,y)-1);n*=n*w;w=cl(n*2,0,1);s+=a*n;t+=a;float X=.8f*x-.6f*y;y=.6f*x+.8f*y;x=X;x=x*2.1f+3;y=y*2.1f+9;a*=.5f;}return s/t;}
float roadZ(float x){return -400+9*sinf(x*.0085f+.6f)+4*sinf(x*.021f+2);}
static float dune(float x,float z,float cell,float smin_,float smax_,float hk,float dens,int seed,float*mask){ // barchans, wind +x
 float H=0;int ci=floorf(x/cell),cj=floorf(z/cell);for(int j=cj-1;j<=cj+1;j++)for(int i=ci-1;i<=ci+1;i++){float r0=hsh3(i,j,seed);if(r0>dens)continue;float r1=hsh3(i,j,seed+1),r2=hsh3(i,j,seed+2),r3=hsh3(i,j,seed+3),r4=hsh3(i,j,seed+4);float s=smin_+(smax_-smin_)*r3*r3;float cx=(i+.5f+(r1-.5f)*.8f)*cell,cz=(j+.5f+(r2-.5f)*.8f)*cell;float an=(r4-.5f)*.9f+.15f;float dx=x-cx,dz=z-cz;float u=dx*cosf(an)+dz*sinf(an),v=-dx*sinf(an)+dz*cosf(an);u+=(n2(x/s*2.2f+seed,z/s*2.2f)-.5f)*s*.25f;v/=s*(.75f+.4f*r1);u/=s;float lat=1-v*v;if(lat<=0)continue;float hh=hk*s*lat*(.7f+.6f*r2);float uc=.12f+.55f*v*v*1.2f;float h;if(u<uc){float t=cl((u+.95f)/(uc+.95f),0,1);h=hh*t*t*(3-2*t)*(1.f-.12f*(t>.8f?(t-.8f)*5:0));}else{h=hh*.88f-(u-uc)*s*.62f;h=MAX(h,0);}
   if(h>H){H=h;}}
 *mask=MAX(*mask,cl(H/(hk*smin_*.8f),0,1));return H;}
float height(float x,float z,float*sand,float*road){ *sand=0;*road=0;
 float d=hypotf(x,z);
 // plateau where the player lies
 float pl=ss(-112,-20,z+7*(f2(x*.045f,z*.045f,3)-.5f)*3+fabsf(x)*-.05f); float top=37.0f+1.4f*(f2(x*.09f+5,z*.09f,4)-.5f)-.018f*MAX(-z,0);
 float mid=ss(-260,-60,z)*7.f*(.5f+f2(x*.018f+3,z*.018f,4));
 float base=3.2f*(f2(x*.0062f+40,z*.0062f+7,3)-.5f)+1.0f*(f2(x*.03f,z*.03f+31,3)-.5f)+.16f*(f2(x*.35f,z*.35f,3)-.5f);
 float rz=roadZ(x);float dr=fabsf(z-rz);float rf=1-ss(3.5f,26,dr);base*=1-rf*.85f;
 float s1=0,s2=0,s3=0; float a=dune(x,z,17,3.0f,9.5f,.115f,.62f,11,&s1),b=dune(x+400,z+90,48,14,30,.085f,.55f,31,&s2);
 float keep=ss(4.2f,13,dr)*(1-ss(-150,-70,z));
 // behind the road: more sand; ahead: flatter
 float back=ss(6,40,rz-z);float region=cl(f2(x*.013f+9,z*.013f+3,3)*2.4f-.72f+back*.55f,0,1);
 a*=keep*region;b*=keep*ss(16,45,dr)*(.35f+.65f*region);
 float big=0;if(z<-560){float k=ss(-560,-760,z);big=dune(x+900,z,190,60,130,.10f,.75f,51,&s3)*k+dune(x+90,z+70,430,120,240,.085f,.6f,71,&s3)*ss(-900,-1500,z);}
 float h=base+MAX(a,b)+.35f*MIN(a,b)+big; 
 float mt=0;if(z<-5200||fabsf(x)>5200){float k=MAX(ss(-5200,-6600,z),ss(5200,6500,fabsf(x)));mt=k*(rdg(x*.00055f+3.3f,z*.00055f+1.7f,7)*620-120);mt=MAX(mt,0);}
 h+=mt; h=mixf(h+mid,MAX(top,h),pl);
 *sand=cl(MAX(MAX(s1*region,s2*(.35f+.65f*region))*keep,s3*ss(-560,-760,z)),0,1)*(1-pl);
 // road surface + ruts
 float rr=1-ss(1.9f,3.4f,dr+.5f*(n2(x*.5f,z*.5f)-.5f));float rut=ss(.42f,.12f,fabsf(dr-.78f+.12f*(n2(x*.2f,3)-.5f)));h-=rr*(.05f+.045f*rut);h+=.10f*ss(1.2f,.0f,fabsf(dr-3.6f))*n2(x*.9f,z*.9f);*road=rr*(.72f+.28f*rut);
 return h;}
int main(int c,char**a){ // out x0 z0 size n
 float x0=atof(a[2]),z0=atof(a[3]),S=atof(a[4]);int n=atoi(a[5]);float st=S/n;float*H=malloc((size_t)n*n*4),*O=malloc((size_t)n*n*16);
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<n;j++)for(int i=0;i<n;i++){float s,r;H[i+(size_t)n*j]=height(x0+(i+.5f)*st,z0+(j+.5f)*st,&s,&r);O[(i+(size_t)n*j)*4+2]=s;O[(i+(size_t)n*j)*4+3]=r;}
 V L=nrm(v3(-.78f,.50f,.38f));float hl=hypotf(L.x,L.z);float lx=L.x/hl,lz=L.z/hl,ly=L.y/hl;
 #define HH2(x,z) ({float _x=cl(x,0,n-1.01f),_z=cl(z,0,n-1.01f);int _i=_x,_j=_z;_x-=_i;_z-=_j;float*q=H+_i+(size_t)n*_j;mixf(mixf(q[0],q[1],_x),mixf(q[n],q[n+1],_x),_z);})
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<n;j++)for(int i=0;i<n;i++){float h=H[i+(size_t)n*j];float sh=1;float t=.7f;for(int s=0;s<90;s++){float px=i+lx*t,pz=j+lz*t;if(px<0||pz<0||px>=n||pz>=n)break;float dh=h+.01f*st+ly*t*st-HH2(px,pz);float w=.028f*t*st+.02f*st+.004f;sh=MIN(sh,cl(.5f+dh/(2*w),0,1));if(sh<=0)break;t*=1.075f;t+=.35f;}
  float ao=0;for(int k=0;k<12;k++){float an=k*M_PI/6+.2f,cx=cosf(an),cz=sinf(an),mx=0;float t=1;for(int s=0;s<14;s++){float px=i+cx*t,pz=j+cz*t;float sl=(HH2(px,pz)-h)/(t*st);mx=MAX(mx,sl);t*=1.45f;}ao+=1-mx/sqrtf(1+mx*mx);}ao/=12;
  O[(i+(size_t)n*j)*4]=sh;O[(i+(size_t)n*j)*4+1]=ao*ao;}
 FILE*f=fopen(a[1],"wb");fwrite(H,4,(size_t)n*n,f);fwrite(O,16,(size_t)n*n,f);fclose(f);return 0;}
