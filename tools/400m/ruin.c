#include "sdf.h"
int K; enum{MUD=0,WOODM=11,ROPEM=12,ST=1};
static float wall(V p,V c,V s,float top){V q=sub(p,c);float d=box(q,s,.05f);float e=top+.55f*(fbm(v3(p.x*.8f,p.y*.8f,3),4)-.5f)*2.2f;d=smax(d,p.z-e,.08f);return d;}
static D ruin(V p){D r={1e9,0};float n=.10f*(fbm(mul(p,1.6f),4)-.5f)+.03f*(fbm(mul(p,8),3)-.5f);
 float d=1e9;d=MIN(d,wall(p,v3(0,-2.3f,1.3f),v3(4.6f,.24f,1.6f),2.25f));d=MIN(d,wall(p,v3(0,2.3f,1.3f),v3(4.6f,.24f,1.6f),2.5f));d=MIN(d,wall(p,v3(-4.5f,0,1.3f),v3(.24f,2.4f,1.6f),2.35f));d=MIN(d,wall(p,v3(1.2f,0,1.3f),v3(.22f,2.4f,1.6f),2.3f));d=MIN(d,wall(p,v3(4.6f,0,.8f),v3(.24f,2.4f,1.6f),1.05f+p.y*.35f));
 d=MIN(d,wall(p,v3(-6.6f,-1.6f,.5f),v3(2.0f,.2f,.9f),.85f+.2f*p.x+1.3f));
 float ho=box(sub(p,v3(-1.4f,-2.3f,.85f)),v3(.48f,.6f,.95f),.03f);ho=MIN(ho,box(sub(p,v3(-3.2f,-2.3f,1.45f)),v3(.30f,.6f,.28f),.03f));ho=MIN(ho,box(sub(p,v3(2.8f,-2.3f,1.35f)),v3(.36f,.6f,.32f),.03f));ho=MIN(ho,box(sub(p,v3(4.6f,.4f,.8f)),v3(.6f,.9f,1.2f),.03f));d=smax(d,-ho,.05f);
 float roof=box(sub(p,v3(-2.9f,.2f,2.28f+.02f*p.y)),v3(1.75f,2.2f,.10f),.04f);roof=smax(roof,-(len(sub(p,v3(-1.7f,-.6f,2.3f)))-.85f-.5f*fbm(p,2)),.05f);d=smin(d,roof,.06f);
 for(int i=0;i<9;i++){float a=hsh3(i,1,1)*6.28f,rr=.2f+.35f*hsh3(i,2,1);V c=v3(3.2f+3.f*(hsh3(i,3,1)-.5f),-2.9f-1.1f*hsh3(i,4,1),.02f);if(i>5)c=v3(-1.0f+i*.3f-1.8f,-3.0f,.0f);V q=rz(sub(p,c),a);d=smin(d,box(q,v3(rr,rr*.7f,rr*.45f),.1f),.08f);}
 float mound=p.z-.35f*ss(3.4f,2.2f,fabsf(p.y))*ss(6.5f,4.4f,fabsf(p.x))*fbm(v3(p.x*.7f,p.y*.7f,1),3);d=smin(d,MAX(mound,MAX(fabsf(p.x)-7.5f,fabsf(p.y)-3.8f)),.15f);
 float br=.012f*ss(.03f,.0f,fabsf(p.z/.17f-roundf(p.z/.17f))*.17f)*ss(.45f,.65f,fbm(mul(p,1.1f),3));r=U(r,(d+n+br)*.72f,MUD);
 for(int i=0;i<7;i++){float x=-4.3f+i*.62f;V a=v3(x,-2.75f,2.18f+.05f*hsh3(i,1,5)),b=v3(x+.1f,2.7f,2.2f);if(i==4||i==5)b=v3(x+.5f,-.2f,1.1f);r=U(r,cap(p,a,b,.06f),WOODM);}
 r=U(r,cap(p,v3(1.6f,-2.5f,2.1f),v3(3.4f,-1.6f,.3f),.055f),WOODM);r=U(r,cap(p,v3(2.2f,2.f,2.3f),v3(2.4f,-2.9f,1.9f),.055f),WOODM);r=U(r,box(sub(p,v3(-1.4f,-2.34f,1.86f)),v3(.66f,.2f,.06f),.02f),WOODM);
 {V q=rx(rz(sub(p,v3(-.72f,-2.62f,.86f)),.9f),.0f);float g=fabsf(fmodf(q.x+4,.16f)-.08f);r=U(r,MAX(box(q,v3(.40f,.022f,.86f),.004f),-(.076f-g)*-1.f-.0f)*1.f,WOODM);}
 return r;}
static D pole(V p){D r={1e9,0};float l=.13f-.006f*p.z;float a=atan2f(p.y,p.x);r=U(r,(MAX(hypotf(p.x-.05f*sinf(p.z*.3f),p.y)-l+.008f*sinf(a*9+3*fbm(v3(p.x*3,p.y*3,p.z*.5f),2)),fabsf(p.z-3.6f)-3.9f))*.8f,WOODM);r=U(r,box(sub(p,v3(0,0,6.9f)),v3(.06f,.95f,.07f),.01f),WOODM);for(int i=-1;i<2;i++){r=U(r,cylz(sub(p,v3(0,i*.8f,7.05f)),.045f,.09f,.02f),6);}r=U(r,cap(v3(p.x,fabsf(p.y),p.z),v3(0,.1f,6.35f),v3(0,.6f,6.85f),.018f),ST);return r;}
static D wood(V p){return ruin(p);}
int main(int c,char**a){K=atoi(a[1]);if(K==0)mesh(ruin,v3(-9,-4.6f,-.3f),v3(5.8f,3.4f,3.0f),.035f,a[2],ruin,0,.02f);else mesh(pole,v3(-.3f,-1.1f,-.1f),v3(.35f,1.1f,7.6f),.02f,a[2],pole,0,.01f);return 0;}
