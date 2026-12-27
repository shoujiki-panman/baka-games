#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct{float x,y,z;}V; typedef struct{float d;int m;}D;
#define MAX(a,b) ((a)>(b)?(a):(b))
#define MIN(a,b) ((a)<(b)?(a):(b))
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline V v3(float x,float y,float z){return (V){x,y,z};}
static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);} static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline float len(V a){return sqrtf(dot(a,a));} static inline V nrm(V a){float l=len(a);return mul(a,l>1e-9f?1/l:0);}
static inline V crs(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float smin(float a,float b,float k){float h=MAX(k-fabsf(a-b),0)/k;return MIN(a,b)-h*h*k*.25f;}
static inline float smax(float a,float b,float k){return -smin(-a,-b,k);}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static inline float box(V p,V b,float r){float x=fabsf(p.x)-b.x+r,y=fabsf(p.y)-b.y+r,z=fabsf(p.z)-b.z+r;float a=MAX(x,0),c=MAX(y,0),e=MAX(z,0);return sqrtf(a*a+c*c+e*e)+MIN(MAX(x,MAX(y,z)),0)-r;}
static inline float box2(float x,float y,float a,float b,float r){x=fabsf(x)-a+r;y=fabsf(y)-b+r;float c=MAX(x,0),e=MAX(y,0);return sqrtf(c*c+e*e)+MIN(MAX(x,y),0)-r;}
static inline float cap(V p,V a,V b,float r){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-r;}
static inline float cylg(float rr,float ax,float r,float h,float rd){float x=rr-r+rd,y=fabsf(ax)-h+rd;float a=MAX(x,0),b=MAX(y,0);return sqrtf(a*a+b*b)+MIN(MAX(x,y),0)-rd;}
static inline float cylx(V p,float r,float h,float rd){return cylg(hypotf(p.y,p.z),p.x,r,h,rd);} static inline float cyly(V p,float r,float h,float rd){return cylg(hypotf(p.x,p.z),p.y,r,h,rd);} static inline float cylz(V p,float r,float h,float rd){return cylg(hypotf(p.x,p.y),p.z,r,h,rd);}
static inline float tory(V p,float R,float r){float q=hypotf(p.x,p.z)-R;return hypotf(q,p.y)-r;} static inline float torz(V p,float R,float r){float q=hypotf(p.x,p.y)-R;return hypotf(q,p.z)-r;}
static inline V rx(V p,float a){float c=cosf(a),s=sinf(a);return v3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);} static inline V ry(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);} static inline V rz(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static float poly(const float (*v)[2],int n,float x,float y){float d=1e9;int in=0;for(int i=0,j=n-1;i<n;j=i++){float ex=v[j][0]-v[i][0],ey=v[j][1]-v[i][1],wx=x-v[i][0],wy=y-v[i][1];float t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12f),0,1);float bx=wx-ex*t,by=wy-ey*t;d=MIN(d,bx*bx+by*by);if((v[i][1]>y)!=(v[j][1]>y)&&x<ex*(y-v[i][1])/(v[j][1]-v[i][1])+v[i][0])in=!in;}d=sqrtf(d);return in?-d:d;}
static inline D U(D a,float d,int m){return d<a.d?(D){d,m}:a;} static inline D UU(D a,D b){return b.d<a.d?b:a;}
static inline float hsh3(int i,int j,int k){unsigned n=(i*73856093u)^(j*19349663u)^(k*83492791u);n=(n^(n>>13))*1274126177u;n^=n>>16;return (n&0xffffff)/(float)0x1000000;}
static float vn3(float x,float y,float z){int i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);
 #define HH(a,b,c) hsh3(i+a,j+b,k+c)
 float a=HH(0,0,0)+(HH(1,0,0)-HH(0,0,0))*x,b=HH(0,1,0)+(HH(1,1,0)-HH(0,1,0))*x,c=HH(0,0,1)+(HH(1,0,1)-HH(0,0,1))*x,e=HH(0,1,1)+(HH(1,1,1)-HH(0,1,1))*x;a+=(b-a)*y;c+=(e-c)*y;return a+(c-a)*z;}
static float fbm(V p,int o){float s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=a*vn3(p.x,p.y,p.z);t+=a;p=v3(.8f*p.y*2.03f+.6f*p.z*2.03f+7,-.8f*p.x*2.03f+3+.36f*p.y*2.03f-.48f*p.z*2.03f,-.6f*p.x*2.03f-.48f*p.y*2.03f+.64f*p.z*2.03f+11);a*=.5;}return s/t;}
typedef D(*SF)(V);
static V grad(SF f,V p,float e){V a=v3(1,-1,-1),b=v3(-1,-1,1),c=v3(-1,1,-1),d=v3(1,1,1);V r=v3(0,0,0);r=add(r,mul(a,f(add(p,mul(a,e))).d));r=add(r,mul(b,f(add(p,mul(b,e))).d));r=add(r,mul(c,f(add(p,mul(c,e))).d));r=add(r,mul(d,f(add(p,mul(d,e))).d));return nrm(r);}
// dual contouring on hierarchical grid. writes: nv,ni, [pos3 nrm3 ao wear mat]*nv f32, idx u32
static void mesh(SF f,V lo,V hi,float h,const char*fn,SF aof,float ground,float nre){
 int nx=(int)((hi.x-lo.x)/h)+2,ny=(int)((hi.y-lo.y)/h)+2,nz=(int)((hi.z-lo.z)/h)+2;size_t N=(size_t)nx*ny*nz;float*g=malloc(N*4);
 #define GI(i,j,k) ((size_t)(i)+(size_t)nx*((j)+(size_t)ny*(k)))
 const int B=8; float hd=B*h*.5f*1.7321f+h*2;
 #pragma omp parallel for schedule(dynamic,1) collapse(2)
 for(int bk=0;bk<nz;bk+=B)for(int bj=0;bj<ny;bj+=B)for(int bi=0;bi<nx;bi+=B){V c=v3(lo.x+(bi+B*.5f)*h,lo.y+(bj+B*.5f)*h,lo.z+(bk+B*.5f)*h);float dc=f(c).d;int far=fabsf(dc)>hd*1.35f;
  for(int k=bk;k<MIN(bk+B,nz);k++)for(int j=bj;j<MIN(bj+B,ny);j++)for(int i=bi;i<MIN(bi+B,nx);i++)g[GI(i,j,k)]=far?dc:f(v3(lo.x+i*h,lo.y+j*h,lo.z+k*h)).d;}
 int*vi=malloc(N*4);memset(vi,-1,N*4);size_t nv=0;
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int i=0;i<nx-1;i++){int s=0;for(int c=0;c<8;c++)if(g[GI(i+(c&1),j+((c>>1)&1),k+(c>>2))]<0)s++;if(s>0&&s<8)vi[GI(i,j,k)]=nv++;}
 float*vb=malloc(nv*36);
 #pragma omp parallel for schedule(dynamic,2)
 for(int k=0;k<nz-1;k++)for(int j=0;j<ny-1;j++)for(int i=0;i<nx-1;i++){int id=vi[GI(i,j,k)];if(id<0)continue;V P[12],Q[12];int n=0;V mc=v3(0,0,0);
  static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};
  for(int e=0;e<12;e++){int a=E[e][0],b=E[e][1];float da=g[GI(i+(a&1),j+((a>>1)&1),k+(a>>2))],db=g[GI(i+(b&1),j+((b>>1)&1),k+(b>>2))];if((da<0)==(db<0))continue;float t=da/(da-db);V pa=v3(lo.x+(i+(a&1))*h,lo.y+(j+((a>>1)&1))*h,lo.z+(k+(a>>2))*h),pb=v3(lo.x+(i+(b&1))*h,lo.y+(j+((b>>1)&1))*h,lo.z+(k+(b>>2))*h);V p=add(pa,mul(sub(pb,pa),t));P[n]=p;Q[n]=grad(f,p,h*.12f);mc=add(mc,p);n++;}
  mc=mul(mc,1.f/n);V p=mc;for(int it=0;it<14;it++){V fo=v3(0,0,0);for(int q=0;q<n;q++){float d=dot(sub(p,P[q]),Q[q]);fo=add(fo,mul(Q[q],-d));}p=add(p,mul(fo,.7f/n*1.2f));}
  p.x=cl(p.x,lo.x+(i-.05f)*h,lo.x+(i+1.05f)*h);p.y=cl(p.y,lo.y+(j-.05f)*h,lo.y+(j+1.05f)*h);p.z=cl(p.z,lo.z+(k-.05f)*h,lo.z+(k+1.05f)*h);
  D dd=f(p);V nn=grad(f,p,nre);
  // AO : cone of rays marched through sdf
  float ao=0,wt=0;V up=fabsf(nn.z)<.9f?v3(0,0,1):v3(1,0,0);V tx=nrm(crs(up,nn)),ty=crs(nn,tx);
  for(int r=0;r<14;r++){float u=(r+.5f)/14,ph=r*2.39996f;float ct=sqrtf(1-u*.96f),st=sqrtf(1-ct*ct);V dir=add(add(mul(tx,cosf(ph)*st),mul(ty,sinf(ph)*st)),mul(nn,ct));float t=.02f,vis=1;for(int s=0;s<9&&t<1.1f;s++){V q=add(p,mul(dir,t));float dq=aof(q).d;if(ground>-90)dq=MIN(dq,q.z-ground);vis=MIN(vis,cl(.08f+dq*5.f/(t+.04f)*.55f,0,1));if(vis<.02f)break;t+=MAX(dq,.025f)*1.05f;}
    float sky=.55f+.45f*dir.z;ao+=vis*sky;wt+=sky;}
  ao/=wt; float e=.022f;float c0=f(p).d;float cv=(f(add(p,v3(e,0,0))).d+f(add(p,v3(-e,0,0))).d+f(add(p,v3(0,e,0))).d+f(add(p,v3(0,-e,0))).d+f(add(p,v3(0,0,e))).d+f(add(p,v3(0,0,-e))).d-6*c0)/e;
  float*o=vb+9*(size_t)id;o[0]=p.x;o[1]=p.y;o[2]=p.z;o[3]=nn.x;o[4]=nn.y;o[5]=nn.z;o[6]=ao;o[7]=cl(cv*.5f+.5f,0,1);o[8]=dd.m;}
 size_t ci=1<<20,ni=0;unsigned*ib=malloc(ci*4);
 for(int k=1;k<nz-1;k++)for(int j=1;j<ny-1;j++)for(int i=1;i<nx-1;i++){float a=g[GI(i,j,k)];for(int ax=0;ax<3;ax++){float b=g[GI(i+(ax==0),j+(ax==1),k+(ax==2))];if((a<0)==(b<0))continue;int q[4];
   if(ax==0){q[0]=vi[GI(i,j-1,k-1)];q[1]=vi[GI(i,j,k-1)];q[2]=vi[GI(i,j,k)];q[3]=vi[GI(i,j-1,k)];}else if(ax==1){q[0]=vi[GI(i-1,j,k-1)];q[1]=vi[GI(i-1,j,k)];q[2]=vi[GI(i,j,k)];q[3]=vi[GI(i,j,k-1)];}else{q[0]=vi[GI(i-1,j-1,k)];q[1]=vi[GI(i,j-1,k)];q[2]=vi[GI(i,j,k)];q[3]=vi[GI(i-1,j,k)];}
   if(q[0]<0||q[1]<0||q[2]<0||q[3]<0)continue;if(ni+6>ci){ci*=2;ib=realloc(ib,ci*4);}
   if(a<0){ib[ni++]=q[0];ib[ni++]=q[1];ib[ni++]=q[2];ib[ni++]=q[0];ib[ni++]=q[2];ib[ni++]=q[3];}else{ib[ni++]=q[0];ib[ni++]=q[2];ib[ni++]=q[1];ib[ni++]=q[0];ib[ni++]=q[3];ib[ni++]=q[2];}}}
 FILE*fo=fopen(fn,"wb");unsigned hd2[2]={(unsigned)nv,(unsigned)ni};fwrite(hd2,4,2,fo);fwrite(vb,36,nv,fo);fwrite(ib,4,ni,fo);fclose(fo);fprintf(stderr,"%s verts %zu tris %zu\n",fn,nv,ni/3);free(g);free(vi);free(vb);free(ib);}
