#include "sdf.h"
// human space: x right(+left hand side), y up, z forward. materials (human): 0 SHIRT 1 PANTS 2 VEST 3 BOOT 4 SKIN 5 HEAD 6 SCARF 7 METAL 8 LENS 9 STRAP
enum{SHIRT,PANTS,VEST,BOOT,SKIN,HEAD,SCARF,METAL,LENSM,STRAP};
enum{gWOOD=11,gSTEEL=19,gPLAST=14,gLENS=5,gCLOTH=10,gROPE=12,gCHROME=2};
int PART;
static const float SL[][4]={{.90,.196,-.107,.145},{.97,.190,-.107,.150},{1.05,.178,-.092,.178},{1.13,.190,-.103,.180},{1.21,.208,-.108,.182},{1.29,.212,-.112,.176},{1.37,.205,-.108,.150},{1.45,.150,-.090,.112},{1.50,.085,-.070,.095},{1.56,.075,-.045,.080}};
static float torso(V p,float o){int n=10;float y=cl(p.y,SL[0][0],SL[n-1][0]-.001f);int i=0;while(i<n-2&&y>SL[i+1][0])i++;float t=(y-SL[i][0])/(SL[i+1][0]-SL[i][0]);t=t*t*(3-2*t);float w=mixf(SL[i][1],SL[i+1][1],t)+o,b=mixf(SL[i][2],SL[i+1][2],t)-o,f=mixf(SL[i][3],SL[i+1][3],t)+o;float d=(f-b)*.5f,zc=(f+b)*.5f;float q=powf(powf(fabsf(p.x)/w,2.6f)+powf(fabsf(p.z-zc)/d,2.6f),1/2.6f);return (q-1)*MIN(w,d)*.92f;}
static D pouch(D r,V p,float x,float y,V s,int m){ // on front surface
 float z=.178f;for(int k=0;k<6;k++){z+=-torso(v3(x,y,z),.012f)*.9f;} float a=-x*2.3f;V q=ry(sub(p,v3(x,y,z+s.z*.8f)),a);float d=box(q,s,.012f)+.004f*(vn3(p.x*40,p.y*40,p.z*40)-.5f);r=U(r,d,m);V f=sub(q,v3(0,s.y*.55f,.004f));r=U(r,box(f,v3(s.x+.004f,s.y*.5f,s.z+.004f),.010f),m);r=U(r,box(sub(q,v3(0,s.y*.05f,s.z+.006f)),v3(.010f,.022f,.004f),.003f),STRAP);return r;}
static float fold(V p,float f,float a){return a*(sinf(p.y*f+4*vn3(p.x*7,p.y*7,p.z*7))*.5f+fbm(mul(p,14),3)-.5f);}
static D head(V p){ D r={1e9,0}; V c=v3(0,1.665f,.050f); V q=sub(p,c); // skull approx radius x .085 z .105 y .10
 float sk=(sqrtf(q.x*q.x/(.088f*.088f)+q.y*q.y/(.098f*.098f)+q.z*q.z/(.108f*.108f))-1)*.088f;
 if(PART==10){ // baseball cap
  float d=MAX(MAX(sk-.012f,-(sk-.004f)),-(q.y-.022f+q.z*.10f));r=U(r,d,HEAD);V b=v3(q.x,q.y-.026f+.55f*q.x*q.x*6-.10f*0+(q.z-.1f)*.22f,q.z-.105f);float br=MAX(MAX(fabsf(b.y)-.0045f,hypotf(q.x,(q.z-.085f)*.78f)-.080f),-(q.z-.075f));r=U(r,br*.8f,HEAD);r=U(r,len(sub(q,v3(0,.111f,0)))-.008f,HEAD);
 } else if(PART==11){ // helmet + goggles
  float rim=q.y+.012f-.030f*ss(.02f,.09f,q.z)+.02f*ss(.0f,-.09f,q.z)-.01f*ss(.05f,.09f,fabsf(q.x));float d=MAX(sk-.034f,-(sk-.020f));d=smax(d,-rim,.008f);r=U(r,d+.0025f*(vn3(p.x*60,p.y*60,p.z*60)-.5f),HEAD);
  r=U(r,box(sub(q,v3(0,.052f,.137f)),v3(.022f,.018f,.012f),.004f),METAL);V s=v3(fabsf(q.x),q.y,q.z);r=U(r,box(sub(s,v3(.121f,.018f,-.004f)),v3(.007f,.013f,.048f),.003f),METAL);
  V g=sub(q,v3(0,.060f,0));float gs=sqrtf(g.x*g.x/(.122f*.122f)+g.z*g.z/(.140f*.140f))-1;gs*=.122f;float band=MAX(fabsf(gs-.0f)-.006f,fabsf(g.y+.018f*ss(-.02f,-.1f,q.z))-.013f);r=U(r,band,STRAP);float go=box(sub(v3(q.x,q.y,q.z+q.x*q.x*4.2f),v3(0,.058f,.142f)),v3(.074f,.032f,.020f),.014f);r=U(r,go,METAL);r=U(r,box(sub(v3(q.x,q.y,q.z+q.x*q.x*4.2f),v3(0,.058f,.157f)),v3(.064f,.024f,.009f),.008f),LENSM);
  r=U(r,cap(s,v3(.092f,-.01f,.01f),v3(.030f,-.115f,.055f),.0055f),STRAP);
 } else if(PART==12){ // beanie + face scarf
  float d=MAX(MAX(sk-.017f,-(sk-.004f)),-(q.y-.014f+q.z*.12f));d+=.0022f*sinf(atan2f(q.x,q.z)*46);r=U(r,d*.85f,HEAD);float cu=MAX(fabsf(sk-.015f)-.008f,fabsf(q.y-.030f+q.z*.12f)-.016f);r=U(r,cu*.85f,HEAD);
  V j=sub(p,v3(0,1.612f,.064f));float sj=(sqrtf(j.x*j.x/(.078f*.078f)+j.z*j.z/(.098f*.098f)+j.y*j.y/(.120f*.120f))-1)*.078f;float m=MAX(fabsf(sj-.010f)-.007f,MAX(p.y-1.660f+.02f*ss(.08f,-.02f,p.z),1.50f-p.y));r=U(r,(m+fold(p,120,.010f))*.7f,SCARF);
 } else if(PART==13){ // boonie hat
  float d=MAX(MAX(sk-.014f,-(sk-.004f)),-(q.y-.028f));r=U(r,d,HEAD);float rr=hypotf(q.x,q.z*.92f);float yb=.030f-.25f*MAX(rr-.09f,0)+.012f*sinf(atan2f(q.x,q.z)*3+1);float br=MAX(fabsf(q.y-yb)-.005f,MAX(rr-.158f,-(rr-.080f)));r=U(r,br*.75f,HEAD);r=U(r,MAX(fabsf(sk-.016f)-.004f,fabsf(q.y-.044f)-.010f),STRAP);
 }
 return r;}
static D scene(V p){ D r={1e9,0};
 if(PART>=10&&PART<=13)return head(p);
 if(PART==0){ // boot (left at x .197)
  V q=sub(p,v3(.200f,0,.030f)); q=ry(q,.06f); // foot runs z -.075..+.20
  float w=.050f-.010f*ss(.0f,-.07f,q.z)+.004f*ss(.05f,.1f,q.z);float top=.095f-.045f*ss(.0f,.13f,q.z);float a=box2(q.z-.055f,q.x,.145f,w+.006f,.055f);float up=smax(a,q.y-top,.05f);up=MAX(up,-(q.y-.012f));
  float shaft=smax(hypotf(q.x*1.02f,(q.z+.012f)*.86f)-.058f-.008f*ss(.10f,.25f,q.y),fabsf(q.y-.145f)-.10f,.012f);float d=smin(up,shaft,.03f)+.003f*(vn3(p.x*45,p.y*30,p.z*45)-.5f);r=U(r,d,BOOT);
  float so=smax(box2(q.z-.055f,q.x,.152f,w+.012f,.055f),fabsf(q.y-.012f)-.013f,.004f);so=MAX(so,-(MAX(fabsf(fmodf(q.z+1,.03f)-.015f)-.005f,q.y-.006f)));r=U(r,so,STRAP);
  float la=MAX(MAX(fabsf(fmodf(q.y+1,.020f)-.010f)-.003f,fabsf(q.x)-.022f),MAX(fabsf(d+.0f)-.004f,-(q.z-.02f)));r=U(r,la,STRAP);return r;}
 if(PART==1){ // chest rig, belt
  float t=torso(p,.012f);float v=MAX(MAX(fabsf(t)-.008f,fabsf(p.y-1.16f)-.095f),-(p.z+.02f));r=U(r,v+.003f*(vn3(p.x*30,p.y*30,p.z*30)-.5f),VEST);float bk=MAX(MAX(fabsf(t)-.006f,fabsf(p.y-1.13f)-.022f),p.z+.0f);r=U(r,bk,STRAP);
  for(int i=0;i<4;i++)r=pouch(r,p,-.123f+i*.082f,1.135f,v3(.034f,.070f,.022f),VEST);r=pouch(r,p,.085f,1.245f,v3(.040f,.026f,.012f),VEST);
  V s=v3(fabsf(p.x),p.y,p.z);float st=MAX(MAX(fabsf(torso(p,.016f))-.006f,fabsf(s.x-.105f+.10f*(p.y-1.35f)*0)-.024f),1.24f-p.y);r=U(r,st,STRAP);
 }
 if(PART==2){ // plate carrier + radio + small pack
  float t=torso(p,.020f);float v=smax(fabsf(t)-.018f,fabsf(p.y-1.245f)-.165f,.02f);float arm=hypotf((p.y-1.40f)*.8f,p.z-.02f)-.105f;arm=MAX(arm,.135f-fabsf(p.x));v=smax(v,-arm,.02f);r=U(r,v+.003f*(vn3(p.x*30,p.y*30,p.z*30)-.5f),VEST);
  for(int k=0;k<4;k++){float yy=1.30f-k*.028f;if(1){float w=MAX(MAX(fabsf(t-.019f)-.004f,fabsf(p.y-yy)-.008f),fabsf(p.x)-.13f);r=U(r,w,STRAP);}}
  for(int i=0;i<3;i++)r=pouch(r,p,-.088f+i*.088f,1.125f,v3(.038f,.075f,.028f),VEST);r=pouch(r,p,.13f,1.27f,v3(.026f,.055f,.020f),METAL);r=U(r,cap(p,v3(.13f,1.32f,.185f),v3(.145f,1.52f,.15f),.005f),METAL);
  V s=v3(fabsf(p.x),p.y,p.z);float st=MAX(MAX(fabsf(torso(p,.020f))-.014f,fabsf(s.x-.112f)-.032f),1.38f-p.y);r=U(r,st,VEST);
  V b=sub(p,v3(0,1.24f,-.205f));float pk=box(b,v3(.135f,.185f,.070f),.045f)+fold(p,40,.012f);r=U(r,pk*.8f,VEST);r=U(r,box(sub(b,v3(0,-.05f,-.075f)),v3(.095f,.085f,.028f),.02f)+fold(p,40,.006f),VEST);r=U(r,cylx(sub(b,v3(0,.215f,0)),.055f,.16f,.02f)+fold(p,60,.008f),SCARF);
 }
 if(PART==3){ // scarf round neck, bandolier, satchel
  V q=sub(p,v3(0,1.485f,.022f));float rr=sqrtf(q.x*q.x/(1.05f)+q.z*q.z);float an=atan2f(q.x,q.z);float yy=q.y+.018f*cosf(an)-0;float d=1e9;for(int i=0;i<3;i++){float a=.093f+.016f*i,yo=.030f-.030f*i;d=smin(d,hypotf(rr-a,(yy-yo+.010f*sinf(an*2+i*2))*.85f)-.027f,.015f);}r=U(r,(d+fold(p,70,.016f))*.65f,SCARF);
  {float zf=.0f;float t=torso(p,.018f);float w=.055f+.02f*(1.4f-p.y);float dd=MAX(MAX(MAX(fabsf(t)-.012f,fabsf(p.x-.045f-.06f*(1.4f-p.y))-w),MAX(p.y-1.47f,1.17f+.02f*sinf(p.x*40)-p.y)),-p.z);r=U(r,(dd+fold(p,30,.010f))*.7f,SCARF);}
  {float t=torso(p,.014f);float l=(p.x*.72f+(p.y-1.23f)*.69f);if(p.z<0)l=(p.x*.72f+(p.y-1.23f)*.69f);float b=MAX(MAX(fabsf(t)-.007f,fabsf(l)-.028f),MAX(p.y-1.46f,.96f-p.y));r=U(r,b,STRAP);float al=(-p.x*.69f+(p.y-1.23f)*.72f);float m=fabsf(al/.022f-roundf(al/.022f))*.022f;float rd=MAX(hypotf(m,t-.010f)-.0072f,MAX(fabsf(l)-.026f,-p.z));rd=MAX(rd,MAX(p.y-1.42f,1.0f-p.y));r=U(r,rd,gCHROME+5);}
  V s=ry(sub(p,v3(.205f,.90f,.0f)),.1f);r=U(r,box(s,v3(.045f,.105f,.12f),.03f)+fold(p,40,.010f),VEST);
 }
 if(PART==4){ // belt
  float t=torso(p,.016f);r=U(r,MAX(fabsf(t)-.008f,fabsf(p.y-1.012f)-.026f),STRAP);V s=v3(p.x,p.y,p.z);r=U(r,box(sub(p,v3(0,1.012f,.180f)),v3(.028f,.024f,.012f),.006f),METAL);
  r=U(r,box(sub(p,v3(-.195f,.99f,.045f)),v3(.030f,.055f,.050f),.014f),VEST);r=U(r,box(sub(p,v3(.195f,.985f,.055f)),v3(.030f,.060f,.045f),.014f),VEST);r=U(r,box(sub(p,v3(-.10f,.985f,-.120f)),v3(.055f,.055f,.032f),.016f),VEST);
  {V q=sub(p,v3(-.215f,.88f,.0f));r=U(r,box(q,v3(.022f,.085f,.038f),.014f),STRAP);r=U(r,box(sub(q,v3(0,.11f,-.018f)),v3(.014f,.04f,.018f),.008f),METAL);}
 }
 if(PART==5){ // big backpack + radio antenna for the player soldier
  V b=sub(p,v3(0,1.24f,-.235f));float pk=box(b,v3(.165f,.225f,.095f),.05f)+fold(p,40,.016f);r=U(r,pk*.8f,VEST);for(int s=-1;s<2;s+=2)r=U(r,box(sub(b,v3(s*.185f,-.06f,0)),v3(.04f,.12f,.07f),.025f)+fold(p,40,.01f),VEST);r=U(r,box(sub(b,v3(0,-.04f,-.11f)),v3(.12f,.12f,.035f),.025f)+fold(p,40,.01f),VEST);
  for(int s=-1;s<2;s+=2)r=U(r,box(sub(b,v3(s*.09f,0,-.10f)),v3(.013f,.23f,.018f),.006f),STRAP);r=U(r,cylx(sub(b,v3(0,-.275f,-.01f)),.062f,.20f,.02f)+fold(p,60,.01f),SCARF);V s=v3(fabsf(p.x),p.y,p.z);r=U(r,MAX(MAX(fabsf(torso(p,.018f))-.009f,fabsf(s.x-.115f)-.028f),1.20f-p.y),STRAP);r=U(r,cap(p,v3(-.13f,1.40f,-.24f),v3(-.20f,1.98f,-.30f),.0058f),METAL);
 }
 return r;}
// guns: x fwd z up
static D gun(V p){D r={1e9,0};float y=fabsf(p.y);V ps=v3(p.x,y,p.z);
 if(PART==20){ // carbine, curved magazine, wood
  r=U(r,box(sub(p,v3(.10f,0,.0f)),v3(.135f,.018f,.030f),.006f),gSTEEL);r=U(r,cap(p,v3(-.02f,0,.032f),v3(.225f,0,.032f),.018f),gSTEEL);r=U(r,cap(p,v3(.22f,0,.006f),v3(.62f,0,.006f),.0092f),gSTEEL);r=U(r,cap(p,v3(.24f,0,.034f),v3(.42f,0,.034f),.0085f),gSTEEL);
  r=U(r,box(sub(p,v3(.315f,0,.010f)),v3(.085f,.022f,.027f),.013f),gWOOD);r=U(r,box(sub(p,v3(.55f,0,.032f)),v3(.007f,.004f,.026f),.002f),gSTEEL);r=U(r,cylx(sub(p,v3(.625f,0,.006f)),.0125f,.025f,.003f),gSTEEL);r=U(r,box(sub(p,v3(.20f,0,.054f)),v3(.02f,.008f,.008f),.002f),gSTEEL);
  {V q=ry(sub(p,v3(-.055f,0,-.060f)),.32f);r=U(r,box(q,v3(.018f,.014f,.047f),.010f),gWOOD);} {V q=sub(p,v3(-.17f,0,-.022f));q=ry(q,-.14f);r=U(r,box(q,v3(.125f,.017f,.028f+.018f*ss(.02f,-.12f,q.x)),.012f),gWOOD);}
  {V c=sub(p,v3(.33f,0,-.04f));float rr=hypotf(c.x,c.z),a=atan2f(-c.z,-c.x);float d=MAX(MAX(fabsf(rr-.245f)-.024f,y-.012f),MAX(-(a+.02f)*.245f,(a-.72f)*.245f));r=U(r,d-.002f,gSTEEL);} {V q=sub(p,v3(.005f,0,-.045f));r=U(r,MAX(fabsf(box2(q.x,q.z,.028f,.018f,.012f))-.0028f,y-.005f),gSTEEL);}
  r=U(r,cap(p,v3(.38f,-.024f,-.012f),v3(-.24f,-.02f,-.055f),.0055f)-.004f*0,gCLOTH);
 } else if(PART==21){ // old bolt rifle w/ small scope
  {V q=sub(p,v3(.16f,0,-.012f));r=U(r,box(q,v3(.32f,.019f,.021f),.011f),gWOOD);} {V q=ry(sub(p,v3(-.27f,0,-.036f)),-.13f);r=U(r,box(q,v3(.135f,.018f,.030f+.020f*ss(.04f,-.12f,q.x)),.013f),gWOOD);} r=U(r,cap(p,v3(-.08f,0,.012f),v3(.13f,0,.012f),.016f),gSTEEL);r=U(r,cap(p,v3(.1f,0,.014f),v3(.68f,0,.014f),.0088f),gSTEEL);r=U(r,cap(p,v3(-.05f,-.01f,.012f),v3(-.065f,-.055f,-.012f),.006f),gSTEEL);r=U(r,len(sub(p,v3(-.066f,-.058f,-.014f)))-.011f,gSTEEL);
  r=U(r,cap(p,v3(-.08f,0,.062f),v3(.14f,0,.062f),.0135f),gSTEEL);r=U(r,cylx(sub(p,v3(.155f,0,.062f)),.021f,.03f,.004f),gSTEEL);r=U(r,cylx(sub(p,v3(-.095f,0,.062f)),.018f,.025f,.004f),gSTEEL);r=U(r,box(sub(p,v3(.0f,0,.038f)),v3(.012f,.008f,.018f),.002f),gSTEEL);r=U(r,box(sub(p,v3(.08f,0,.038f)),v3(.012f,.008f,.018f),.002f),gSTEEL);
  {V q=sub(p,v3(.0f,0,-.045f));r=U(r,MAX(fabsf(box2(q.x,q.z,.030f,.017f,.012f))-.0028f,y-.005f),gSTEEL);} for(int i=0;i<2;i++)r=U(r,MAX(hypotf(p.y,p.z+.004f)-.028f,fabsf(p.x-.30f-i*.16f)-.008f),gSTEEL); r=U(r,box(sub(p,v3(-.22f,0,-.03f)),v3(.04f,.023f,.034f),.012f),gCLOTH);
 } else if(PART==22){ // heavy machine gun on cradle (pivot at 0)
  r=U(r,box(sub(p,v3(-.08f,0,.02f)),v3(.27f,.045f,.060f),.010f),gSTEEL);r=U(r,cap(p,v3(.18f,0,.025f),v3(1.02f,0,.025f),.017f),gSTEEL);{float sl=fmodf(p.x+2,.045f)-.0225f;float j=MAX(fabsf(hypotf(p.y,p.z-.025f)-.033f)-.006f,fabsf(p.x-.40f)-.21f);j=MAX(j,-MAX(fabsf(sl)-.012f,MIN(fabsf(p.y),fabsf(p.z-.025f))-.010f));r=U(r,j,gSTEEL);}
  r=U(r,cylx(sub(p,v3(1.05f,0,.025f)),.026f,.05f,.005f),gSTEEL);r=U(r,box(sub(p,v3(.0f,.135f,-.03f)),v3(.105f,.075f,.085f),.010f),15);r=U(r,box(sub(p,v3(.0f,.055f,.03f)),v3(.05f,.05f,.018f),.006f),gCHROME);
  r=U(r,box(sub(p,v3(-.40f,0,.02f)),v3(.03f,.10f,.012f),.006f),gSTEEL);for(int s=-1;s<2;s+=2)r=U(r,cap(p,v3(-.42f,s*.09f,-.04f),v3(-.42f,s*.09f,.08f),.016f),gWOOD);r=U(r,cylz(sub(p,v3(0,0,-.13f)),.03f,.08f,.005f),gSTEEL);r=U(r,box(sub(ps,v3(0,.06f,-.05f)),v3(.05f,.008f,.05f),.004f),gSTEEL);r=U(r,box(sub(p,v3(.05f,0,.095f)),v3(.01f,.012f,.03f),.003f),gSTEEL);
  // shield
  {V q=sub(p,v3(.22f,0,.10f));float d=MAX(fabsf(q.x)-.009f,box2(q.y,q.z,.36f,.30f,.05f));d=MAX(d,-box2(q.y,q.z+.05f,.055f,.10f,.02f));r=U(r,d+.004f*(vn3(p.y*9,p.z*9,3)-.5f),0);}
 } else if(PART==23){ // player's long rifle: chassis stock, scope, bipod, suppressor-ish brake. eye at (-.33,0,.075)
  r=U(r,box(sub(p,v3(.02f,0,.0f)),v3(.17f,.023f,.030f),.007f),gSTEEL);r=U(r,box(sub(p,v3(.34f,0,.0f)),v3(.17f,.024f,.026f),.010f),16);for(int i=0;i<6;i++){r.d=MAX(r.d,-box(sub(p,v3(.22f+i*.045f,0,.0f)),v3(.013f,.04f,.006f),.005f));}
  r=U(r,cap(p,v3(.15f,0,.012f),v3(.92f,0,.012f),.0135f),gSTEEL);{float rr=hypotf(p.y,p.z-.012f);float b=cylg(rr,p.x-.98f,.024f,.055f,.004f);b=MAX(b,-MAX(fabsf(fmodf(p.x,.034f)-.017f)-.006f,.010f-y));r=U(r,b,gSTEEL);}
  {V q=sub(p,v3(-.30f,0,-.020f));r=U(r,box(q,v3(.14f,.018f,.020f),.008f),16);r=U(r,box(sub(q,v3(.0f,0,.050f)),v3(.095f,.022f,.016f),.010f),gPLAST);r=U(r,box(sub(q,v3(-.15f,0,-.025f)),v3(.013f,.021f,.066f),.006f),gPLAST);r=U(r,box(sub(q,v3(-.07f,0,-.05f)),v3(.07f,.012f,.012f),.006f),16);}
  {V q=ry(sub(p,v3(-.10f,0,-.075f)),.28f);r=U(r,box(q,v3(.020f,.016f,.052f),.012f),gPLAST);} r=U(r,box(sub(p,v3(.04f,0,-.062f)),v3(.038f,.014f,.040f),.005f),gSTEEL);{V q=sub(p,v3(-.045f,0,-.045f));r=U(r,MAX(fabsf(box2(q.x,q.z,.034f,.020f,.012f))-.0028f,y-.006f),gSTEEL);}
  r=U(r,cap(p,v3(-.07f,-.015f,.010f),v3(-.085f,-.065f,-.018f),.0065f),gSTEEL);r=U(r,len(sub(p,v3(-.086f,-.070f,-.020f)))-.013f,gPLAST);
  // scope
  {V q=sub(p,v3(0,0,.080f));float rr=hypotf(q.y,q.z);r=U(r,cylg(rr,q.x-.0f,.0165f,.15f,.002f),gSTEEL);float bell=.0165f+.0165f*ss(.12f,.17f,q.x);r=U(r,MAX(cylg(rr,q.x-.175f,bell,.055f,.003f),-cylg(rr,q.x-.235f,.028f,.03f,.002f)),gSTEEL);float oc=.0165f+.0065f*ss(-.10f,-.13f,q.x);r=U(r,MAX(cylg(rr,q.x+.150f,oc,.045f,.003f),-cylg(rr,q.x+.198f,.019f,.012f,.002f)),gSTEEL);float kn=.0008f*sinf(atan2f(q.y,q.z)*40);r=U(r,cylg(rr,q.x+.105f,.0235f+kn,.012f,.002f),gSTEEL);
   r=U(r,cylz(sub(q,v3(.02f,0,.030f)),.014f,.014f,.002f),gSTEEL);r=U(r,cylz(sub(q,v3(.02f,0,.041f)),.017f,.009f,.002f),gSTEEL);r=U(r,cyly(sub(q,v3(.02f,-.032f,0)),.014f,.014f,.002f),gSTEEL);r=U(r,cylg(rr,q.x-.228f,.0275f,.003f,.001f),gLENS);r=U(r,cylg(rr,q.x+.187f,.0185f,.003f,.001f),gLENS);
   for(int i=-1;i<2;i+=2){r=U(r,cylg(rr,q.x-i*.075f,.022f,.011f,.002f),gSTEEL);r=U(r,box(sub(q,v3(i*.075f,0,-.032f)),v3(.012f,.013f,.015f),.002f),gSTEEL);}}
  // bipod
  for(int s=-1;s<2;s+=2){r=U(r,cap(p,v3(.47f,s*.018f,-.03f),v3(.52f,s*.115f,-.235f),.0075f),gSTEEL);r=U(r,cap(p,v3(.47f,s*.018f,-.03f),v3(.50f,s*.07f,-.14f),.0105f),gSTEEL);r=U(r,len(v3(p.x-.522f,p.y-s*.117f,(p.z+.240f)*1.5f))-.014f,3);}r=U(r,box(sub(p,v3(.47f,0,-.033f)),v3(.02f,.03f,.012f),.004f),gSTEEL);
 } else if(PART==24){ // spent casing
  float rr=hypotf(p.y,p.z);r=U(r,cylg(rr,p.x,.0105f-.004f*ss(.022f,.030f,p.x),.038f,.001f),gCHROME);}
 return r;}
int main(int c,char**a){PART=atoi(a[1]);float h=atof(a[2]);const char*o=a[3];
 if(PART==0)mesh(scene,v3(.10f,-.02f,-.12f),v3(.31f,.28f,.27f),h,o,scene,0,.003f); // AO ground irrelevant axis
 else if(PART==1)mesh(scene,v3(-.30f,.98f,-.22f),v3(.30f,1.56f,.30f),h,o,scene,-99,.003f);
 else if(PART==2)mesh(scene,v3(-.30f,.94f,-.36f),v3(.30f,1.58f,.32f),h,o,scene,-99,.003f);
 else if(PART==3)mesh(scene,v3(-.32f,.74f,-.24f),v3(.34f,1.62f,.30f),h,o,scene,-99,.003f);
 else if(PART==4)mesh(scene,v3(-.30f,.76f,-.22f),v3(.30f,1.10f,.26f),h,o,scene,-99,.003f);
 else if(PART==5)mesh(scene,v3(-.30f,.86f,-.46f),v3(.30f,2.02f,.24f),h,o,scene,-99,.003f);
 else if(PART>=10&&PART<=13)mesh(scene,v3(-.20f,1.44f,-.20f),v3(.20f,1.86f,.28f),h,o,scene,-99,.003f);
 else if(PART==20)mesh(gun,v3(-.36f,-.07f,-.28f),v3(.70f,.07f,.10f),h,o,gun,-99,.002f);
 else if(PART==21)mesh(gun,v3(-.46f,-.09f,-.16f),v3(.75f,.07f,.12f),h,o,gun,-99,.002f);
 else if(PART==22)mesh(gun,v3(-.50f,-.42f,-.26f),v3(1.16f,.42f,.46f),h,o,gun,-99,.003f);
 else if(PART==23)mesh(gun,v3(-.50f,-.16f,-.28f),v3(1.08f,.16f,.16f),h,o,gun,-99,.0015f);
 else if(PART==24)mesh(gun,v3(-.05f,-.02f,-.02f),v3(.05f,.02f,.02f),h,o,gun,-99,.001f);
 return 0;}
