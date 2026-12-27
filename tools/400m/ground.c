// tileable gravel : height, normal, albedo, ao   N x N, tile size meters
#include "sdf.h"
int main(int c,char**a){int N=atoi(a[2]);float T=atof(a[3]);int cnt=atoi(a[4]);float smn=atof(a[5]),smx=atof(a[6]);int seed=atoi(a[7]);float pw=atof(a[8]);float*H=calloc(N*N,4),*C=calloc(N*N*3,4);srand(seed);
 #define RR (rand()/(float)RAND_MAX)
 float px=T/N;for(int j=0;j<N;j++)for(int i=0;i<N;i++)C[(i+N*j)*3]=-1;
 for(int k=0;k<cnt;k++){float s=smn*powf(smx/smn,powf(1.f-(float)k/cnt,pw));float cx=RR*T,cy=RR*T,an=RR*6.283f,ar=.6f+.4f*RR,hh=s*(.30f+.35f*RR);float ca=cosf(an),sa=sinf(an);float pn[7][3];for(int q=0;q<7;q++){float t=q*.8976f+RR*.7f,e=.25f+RR*.9f;pn[q][0]=cosf(t)*cosf(e);pn[q][1]=sinf(t)*cosf(e);pn[q][2]=sinf(e);}
  float tone=RR,hue=RR;int R=s*1.3f/px+2;int ix=cx/px,iy=cy/px;float ns=RR*99;float bury=.15f+.35f*RR;
  for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float x=(i)*px,y=(j)*px;float u=(x*ca+y*sa)/s,v=(-x*sa+y*ca)/(s*ar);u+=.25f*(vn3(u*2.2f+ns,v*2.2f,1)-.5f);v+=.25f*(vn3(u*2.2f,v*2.2f+ns,4)-.5f);float r2=u*u+v*v;if(r2>=1)continue;float z=sqrtf(1-r2);for(int q=0;q<7;q++){float d=(.80f-u*pn[q][0]-v*pn[q][1])/MAX(pn[q][2],.12f);z=MIN(z,d);}z=(z-bury)*hh;if(z<=0)continue;z+=.05f*hh*(fbm(v3(u*6+ns,v*6,0),3)-.5f);int X=((ix+i)%N+N)%N,Y=((iy+j)%N+N)%N;int id=X+N*Y;float base=H[id];float nz=z+ (C[id*3]>=0?H[id]*.35f:0);if(nz>base){H[id]=nz;float t=.72f+.62f*tone+.16f*(fbm(v3(u*4+ns,v*4,2),3)-.5f);C[id*3]=t*(1+.10f*(hue-.4f));C[id*3+1]=t;C[id*3+2]=t*(1-.16f*(hue-.4f));}}}
 FILE*f=fopen(a[1],"wb");fwrite(H,4,N*N,f);fwrite(C,12,N*N,f);fclose(f);return 0;}
