#include "sdf.h"
enum{PAINT,STEEL,CHROME,RUBBER,RIM,GLASS,LENS,ORANGE,RED,SEAT,CANVAS,WOOD,ROPE,DRUM,PLASTIC,JERRY,TANK,RUST};
int TY=0,PART=0; // part 0 body 1 doorL 2 glass 3 doorR
#define N2(a) ((int)(sizeof(a)/sizeof(a[0])))
typedef float P2[2];
// ---- per type definition
static float AF,AR,WR=.37f,ARC=.445f; // axle x
static P2 SIL[32];static int nS;static P2 DOOR[12];static int nD;static P2 WIN[4][10];static int nW[4],nWin; static float WS[4]; // windshield seg
static float HW,BELT,TUM,CABR,BEDF,BEDR,BEDZ,BEDT,SILL,RND,ROOF; 
static P2 RW; // rear window z range
static P2 CAB[24];static int nC;
#define SETP(A,n,...) {P2 t[]={__VA_ARGS__};n=N2(t);memcpy(A,t,sizeof t);}
static void setup(){
 if(TY==0||TY==2){ AF=1.36f;AR=-1.40f;HW=.83f;BELT=1.06f;TUM=.24f;SILL=.43f;RND=.05f;
  if(TY==0){CABR=-.60f;SETP(SIL,nS,{2.10,.50},{2.15,.62},{2.13,.92},{2.03,.975},{.86,1.07},{.30,1.62},{.12,1.675},{-.42,1.67},{-.56,1.61},{-.62,1.05},{-.62,.43},{1.8,.43});
   SETP(DOOR,nD,{.80,1.04},{.80,.62},{.70,.47},{-.38,.47},{-.42,.60},{-.42,1.04},{-.385,1.53},{-.30,1.585},{.27,1.585});
   nWin=1;SETP(WIN[0],nW[0],{.62,1.10},{-.36,1.10},{-.33,1.50},{-.27,1.54},{.24,1.54});WS[0]=.86;WS[1]=1.07;WS[2]=.30;WS[3]=1.62;}
  else {AF=1.62f;AR=-1.48f;CABR=-.98f;SETP(SIL,nS,{2.38,.50},{2.43,.62},{2.41,.95},{2.31,1.0},{1.16,1.09},{.66,1.66},{.46,1.72},{-.80,1.72},{-.94,1.66},{-1.0,1.05},{-1.0,.43},{2.1,.43});
   SETP(DOOR,nD,{1.08,1.06},{1.08,.62},{.98,.47},{.12,.47},{.08,.6},{.08,1.06},{.08,1.56},{.14,1.63},{.61,1.63});
   nWin=2;SETP(WIN[0],nW[0],{.92,1.12},{.13,1.12},{.13,1.55},{.18,1.59},{.58,1.59});SETP(WIN[1],nW[1],{-.02,1.12},{-.82,1.12},{-.78,1.53},{-.72,1.58},{-.02,1.58});WS[0]=1.16;WS[1]=1.09;WS[2]=.66;WS[3]=1.66;}
  BEDF=CABR-.06f;BEDR=TY==0?-2.28f:-2.42f;BEDZ=.72f;BEDT=1.05f;RW[0]=1.14;RW[1]=1.52;ROOF=TY==0?1.675f:1.72f;}
 if(TY==1){ AF=1.38f;AR=-1.38f;HW=.70f;BELT=1.10f;TUM=.26f;SILL=.46f;RND=.13f;CABR=-.52f;WR=.38f;
  SETP(SIL,nS,{1.95,.60},{1.98,.80},{1.93,1.02},{1.70,1.10},{.78,1.16},{.42,1.60},{.22,1.715},{-.30,1.715},{-.46,1.60},{-.54,1.10},{-.54,.46},{1.7,.46});
  SETP(DOOR,nD,{.70,1.12},{.70,.60},{.60,.50},{-.26,.50},{-.32,.60},{-.32,1.12},{-.28,1.50},{-.2,1.60},{.33,1.60});
  nWin=1;SETP(WIN[0],nW[0],{.58,1.17},{-.27,1.17},{-.24,1.46},{-.17,1.55},{.30,1.55});WS[0]=.78;WS[1]=1.16;WS[2]=.42;WS[3]=1.60;
  BEDF=-.60f;BEDR=-2.12f;BEDZ=.76f;BEDT=1.12f;RW[0]=1.24;RW[1]=1.52;ROOF=1.715f;}
 if(TY==3){ AF=1.30f;AR=-1.38f;HW=.80f;BELT=1.12f;TUM=.10f;SILL=.50f;RND=.035f;CABR=-.44f;WR=.41f;ARC=.48f;
  SETP(SIL,nS,{1.78,.60},{1.80,1.08},{1.76,1.15},{.82,1.19},{.70,1.22},{.55,1.78},{.50,1.82},{-.38,1.84},{-.46,1.80},{-.50,1.1},{-.50,.50},{1.7,.50});
  SETP(DOOR,nD,{.64,1.18},{.64,.60},{.60,.54},{-.30,.54},{-.36,.60},{-.36,1.18},{-.36,1.72},{-.33,1.76},{.47,1.76});
  nWin=1;SETP(WIN[0],nW[0],{.58,1.24},{-.31,1.24},{-.31,1.70},{.45,1.70});WS[0]=.70;WS[1]=1.22;WS[2]=.55;WS[3]=1.78;
  BEDF=-.54f;BEDR=-2.25f;BEDZ=.80f;BEDT=1.18f;RW[0]=1.28;RW[1]=1.66;ROOF=1.84f;}
 if(TY==4){ AF=2.35f;AR=-1.75f;HW=1.04f;BELT=1.55f;TUM=.12f;SILL=.72f;RND=.10f;CABR=.62f;WR=.50f;ARC=.60f;
  SETP(SIL,nS,{3.36,.78},{3.42,.95},{3.38,1.52},{3.20,1.62},{2.05,1.72},{1.80,2.42},{1.62,2.52},{.80,2.52},{.64,2.42},{.58,1.5},{.58,.72},{3.1,.72});
  SETP(DOOR,nD,{1.86,1.66},{1.74,1.10},{1.66,.80},{.82,.80},{.76,.90},{.76,1.66},{.80,2.30},{.88,2.38},{1.66,2.38});
  nWin=1;SETP(WIN[0],nW[0],{1.78,1.72},{.84,1.72},{.87,2.26},{.93,2.31},{1.62,2.31});WS[0]=2.05;WS[1]=1.72;WS[2]=1.80;WS[3]=2.42;
  BEDF=.50f;BEDR=-3.1f;BEDZ=1.05f;BEDT=1.05f;RW[0]=1.80;RW[1]=2.25;ROOF=2.52f;}
}
static inline float Wd(float x,float z){ float w=HW; w-=MAX(z-BELT,0)*TUM; w-=ss(.0f,1.f,(x-AF+.1f)/1.0f)*.055f; if(TY!=3)w+=.012f*ss(.03f,.0f,fabsf(z-(BELT-.17f))) - .010f*ss(0,.25f,BELT-.45f-z); if(TY==1||TY==4)w-=ss(CABR+.9f,AF+.6f,x)*(TY==1?.20f:.14f); return w;}
static float dent(V p){float n=fbm(v3(p.x*2.3f+TY*9,p.y*1.2f+(p.y>0?20:0),p.z*2.3f),3);return .035f*ss(.60f,.80f,n)+.004f*(vn3(p.x*7,p.y*7,p.z*7)-.5f);}
static float outer(V p){float a=poly(SIL,nS,p.x,p.z)+RND*.4f;float b=fabsf(p.y)-Wd(p.x,p.z);float crown=(p.z>BELT-.1f)?.035f*(p.y*p.y)/(HW*HW):0;return smax(a+crown,b,RND*1.6f+.02f)-0.0f+dent(p);}
static float windows(V p){float d=1e9;for(int i=0;i<nWin;i++){float q=poly(WIN[i],nW[i],p.x,p.z)-.0f;q=MAX(q,.45f-fabsf(p.y));d=MIN(d,q);}
 {float dx=WS[2]-WS[0],dz=WS[3]-WS[1],L=hypotf(dx,dz);dx/=L;dz/=L;float s=(p.x-WS[0])*dx+(p.z-WS[1])*dz,nn=-(p.x-WS[0])*dz+(p.z-WS[1])*dx;float hw=Wd(p.x,p.z)-.095f;float q=box2(s-L*.52f,p.y,L*.40f,hw,.05f);q=MAX(q,fabsf(nn)-.12f);if(TY==1||TY==4)q=MAX(q,-(fabsf(p.y)-.018f));d=MIN(d,q);}
 {float zc=(RW[0]+RW[1])*.5f;float q=box2(p.y,p.z-zc,HW*.62f,(RW[1]-RW[0])*.5f,.05f);q=MAX(q,fabsf(p.x-CABR)-.16f);d=MIN(d,q);}
 return d;}
static float archcut(V p){float d=1e9;for(int s=0;s<2;s++){float ax=s?AR:AF;float r=hypotf(p.x-ax,p.z-WR-.015f);float q=MAX(r-ARC,(TY==4?.5f:.42f)-fabsf(p.y));d=MIN(d,q);}return d;}
static D wheelAt(D r,V p){return r;}
static float fender(V p){ // rounded separate fenders (type1, type4)
 float y=fabsf(p.y);float ax=AF;float k=TY==4?1.35f:1.f;float q=hypotf((p.x-ax)*.86f,(p.z-WR-.02f))-.56f*k;float in=hypotf(p.x-ax,p.z-WR-.02f)-ARC;
 float cy=TY==4?.86f:.66f,w=TY==4?.22f:.20f; float d=smax(q,fabsf(y-cy)-w,.16f);d=smax(d,SILL-.02f-p.z,.03f);
 // sweep back to running board
 float rb=box(sub(v3(p.x,y,p.z),v3((AF+AR)*.5f+.05f,cy,SILL-.03f)),v3((AF-AR)*.5f-.35f,w-.02f,.025f),.02f);
 float shell=MAX(d,-(d+.035f)); shell=MAX(shell,-in); d=MIN(shell,rb);
 // rear fender
 float q2=hypotf((p.x-AR)*.9f,(p.z-WR-.02f))-.55f*k;float d2=smax(q2,fabsf(y-(TY==4?.92f:.74f))-w*.8f,.16f);d2=smax(d2,SILL-p.z,.03f);d2=MAX(d2,-(d2+.035f));d2=MAX(d2,-(hypotf(p.x-AR,p.z-WR-.02f)-ARC));if(TY!=4)d=MIN(d,d2);
 return d+dent(p)*.6f;}
static float shellD(V p,float o){float th=.032f;float cabcav=MAX(o+th,-(p.z-SILL-.05f));
 // engine bay stays solid-ish but hollow under; cabin cavity only behind firewall
 float cav=smax(o+th,p.x-(WS[0]+.02f),.03f);return MAX(o,-cav);}
static D cabin(V p){ D r={1e9,0}; float o=outer(p); if(o>.6f)return U(r,o-.0f,PAINT);
 float s=shellD(p,o); // floor
 s=MAX(s,-windows(p)); s=smax(s,-archcut(p),.012f);
 float dd=poly(DOOR,nD,p.x,p.z);
 if(PART==0){ float hole=MAX(dd-.007f,.30f-fabsf(p.y)); s=MAX(s,-hole); }
 r=U(r,s,PAINT);
 // hood gap & vents
 { float hx=mixf(WS[0]+.10f,WS[0]+.10f,0); float g=MAX(fabsf(p.x-hx)-.006f,fabsf(o)-.014f);g=MAX(g,BELT-.12f-p.z);if(-g<.05f)r.d=MAX(r.d,-g); g=MAX(fabsf(fabsf(p.y)-(Wd(p.x,p.z)-.085f))-.006f,fabsf(o)-.014f);g=MAX(g,MAX(hx-p.x,BELT-.3f-p.z));if(TY!=1&&TY!=4)r.d=MAX(r.d,-g);}
 // window rubber frames
 { float w=windows(p);float fr=MAX(MAX(fabsf(w-.012f)-.012f,fabsf(o+.004f)-.010f),0*0.f);if(PART==0&&dd>.0f)r=U(r,fr,PLASTIC);}
 return r;}
static D wheelD(V p,float R,float W,int st){ // axis y
 float rr=hypotf(p.x,p.z),a=atan2f(p.z,p.x);D r={1e9,0};
 float prof=box2(rr-(R+.60f*R)*.5f,p.y,(R-.60f*R)*.5f,W*.5f,.055f);
 float blk=.5f+.5f*sinf(a*34+ (p.y>0?1.6f:0)+fabsf(p.y)*22);float tread=ss(R-.03f,R-.01f,rr)*.011f*ss(.35f,.62f,blk);float gr=ss(.010f,.002f,fabsf(fabsf(p.y)-.03f))*.012f*ss(R-.03f,R-.01f,rr);
 float side=.004f*sinf(rr*190)*ss(R*.66f,R*.7f,rr)*ss(R*.93f,R*.9f,rr); r=U(r,(prof+tread+gr+side)*.8f,RUBBER);
 float rimR=.615f*R; float y=p.y; float lip=MAX(fabsf(rr-rimR+.008f)-.013f,fabsf(y)-W*.44f);r=U(r,lip,RIM);
 float dish=st==1?.05f-.09f*ss(0,rimR,rr)+.03f:.028f+.045f*cosf(cl(rr/rimR,0,1)*5.5f)*1.f; float disc=MAX(fabsf(y-dish)-.012f,rr-rimR);
 int nh=st==1?8:(st==2?5:12);float sa=2*M_PI/nh;float aa=a-sa*roundf(a/sa);float hx=rr*cosf(aa)-rimR*(st==2?.62f:.74f),hy=rr*sinf(aa);float hole=(st==2?box2(hx,hy,.045f,.055f,.02f):hypotf(hx,hy)-(st==1?.024f:.022f));disc=MAX(disc,-hole);r=U(r,disc,RIM);
 float hub=cylg(rr,y-dish-.02f,.055f,.035f,.012f);if(st==1)hub=MIN(hub,MAX(len(v3(p.x*.8f,y-dish+.02f,p.z*.8f))-.10f,-(y-dish)));r=U(r,hub,st==1?CHROME:STEEL);
 float s5=2*M_PI/5;float a5=a-s5*roundf(a/s5);r=U(r,cylg(hypotf(rr*cosf(a5)-.082f,rr*sinf(a5)),y-dish-.018f,.011f,.016f,.004f),STEEL);
 return r;}
static D rope(D r,V p,V a,V b,float sag,float rad){V ba=sub(b,a);float t=cl(dot(sub(p,a),ba)/dot(ba,ba),0,1);V q=add(a,mul(ba,t));q.z-=sag*4*t*(1-t);return U(r,(len(sub(p,q))-rad)*.8f,ROPE);}
static D drum(D r,V p,V c,int m,float tilt){V q=sub(p,c);if(tilt!=0)q=rx(q,tilt);float rr=hypotf(q.x,q.y);float rib=.012f*(ss(.02f,.0f,fabsf(fabsf(q.z)-.145f))+ss(.015f,0,fabsf(fabsf(q.z)-.425f)));float d=cylg(rr,q.z,.285f+rib,.43f,.012f);d=MAX(d,-cylg(rr,q.z-.44f,.265f,.022f,.004f));r=U(r,d*.85f,m);r=U(r,cylg(hypotf(q.x-.16f,q.y),q.z-.425f,.028f,.012f,.004f),STEEL);return r;}
static D jerry(D r,V p,V c,float yaw){V q=rz(sub(p,c),yaw);float d=box(q,v3(.17f,.08f,.23f),.03f);d-=.006f*ss(.012f,.0f,fabsf(fabsf(q.x)*.23f-fabsf(q.z)*.17f)*3.f)*0;float x=fabsf(fabsf(q.x*1.35f)-fabsf(q.z));d+=.008f*ss(.022f,.010f,x)*ss(.15f,.12f,fabsf(q.x));r=U(r,d*.9f,JERRY);r=U(r,cap(v3(fabsf(q.x),q.y,q.z),v3(0,0,.268f),v3(.09f,0,.268f),.011f),JERRY);r=U(r,cylg(hypotf(q.x-.12f,q.y),q.z-.245f,.028f,.02f,.005f),STEEL);return r;}
static D crate(D r,V p,V c,V s,float yaw){V q=rz(sub(p,c),yaw);if(box(q,s,0)>.3f)return U(r,box(q,s,0),WOOD);float d=box(q,sub(s,v3(.012f,.012f,.012f)),.004f);float pl=fabsf(q.z/.115f-roundf(q.z/.115f))*.115f;d=MAX(d,-(.005f-pl));r=U(r,d,WOOD);for(int i=-1;i<2;i+=2){r=U(r,box(sub(q,v3(i*(s.x-.05f),0,0)),v3(.035f,s.y+.012f,s.z+.012f),.004f),WOOD);}return r;}
static D sack(D r,V p,V c,V s,float yaw,int m,float seed){V q=rz(sub(p,c),yaw);if(box(q,s,0)>.35f)return U(r,box(q,s,0)-.05f,m);float d=box(q,s,MIN(s.x,MIN(s.y,s.z))*.85f);d+=.03f*(fbm(add(mul(q,5.5f),v3(seed,seed,0)),3)-.5f)+.018f*(vn3(q.x*16+seed,q.y*5,q.z*5)-.5f);return U(r,d*.75f,m);}
static D bed(D r,V p){ float y=fabsf(p.y); float xc=(BEDF+BEDR)*.5f,hl=(BEDF-BEDR)*.5f; 
 if(TY==4){ // chassis + tank
  V q=sub(p,v3(xc-.05f,0,1.78f)); float rr=sqrtf(q.y*q.y/(1.12f*1.12f)+q.z*q.z/(.86f*.86f));float e=(rr-1)*.86f;float dz=MAX(fabsf(q.x)-hl+.05f,0);float d=smax(e,fabsf(q.x)-hl,.18f);float bn=fabsf(fabsf(q.x)-hl*.45f);d-=.014f*ss(.05f,.035f,bn);d+=dent(p)*.7f;r=U(r,d*.86f,TANK);
  r=U(r,cylz(sub(p,v3(xc,0,2.70f)),.27f,.10f,.02f),TANK);r=U(r,cylz(sub(p,v3(xc,0,2.81f)),.22f,.03f,.01f),STEEL);
  r=U(r,box(sub(p,v3(xc,0,2.66f)),v3(hl*.85f,.20f,.012f),.005f),STEEL);
  for(int i=-1;i<2;i++){r=U(r,box(sub(p,v3(xc-.05f+i*hl*.7f,0,1.06f)),v3(.06f,.95f,.20f),.01f),STEEL);}
  float lx=BEDR+.02f;r=U(r,cap(v3(p.x,fabsf(p.y-.45f),p.z),v3(lx-.06f,.17f,.9f),v3(lx-.06f,.17f,2.65f),.018f),STEEL);{float zz=p.z-roundf(p.z/.3f)*.3f;if(p.z>.95f&&p.z<2.65f)r=U(r,cap(v3(p.x,p.y-.45f,zz),v3(lx-.06f,-.17f,0),v3(lx-.06f,.17f,0),.014f),STEEL);}
  for(int s=-1;s<2;s+=2)for(int i=0;i<3;i++)r=jerry(r,p,v3(-.15f-i*.40f+.9f-1.0f,s*1.02f,1.0f),0);
  r=U(r,box(sub(v3(p.x,y,p.z),v3(AR,.95f,1.09f)),v3(.72f,.17f,.018f),.01f),STEEL);
  return r;}
 float W=HW-(TY==1?.02f:.0f); float ow=Wd(MIN(p.x,0),MIN(p.z,BELT));if(TY==1)ow=.62f;
 float b=box(sub(p,v3(xc,0,(SILL+BEDT)*.5f+.02f)),v3(hl,ow,(BEDT-SILL)*.5f-.02f),.03f)+dent(p); if(b<.8f){
 float inn=box(sub(p,v3(xc,0,BEDZ+1.f)),v3(hl-.045f,ow-.05f,1.f),.02f);float d=MAX(b,-inn);
 float under=box(sub(p,v3(xc,0,BEDZ-.55f)),v3(hl-.03f,ow-.04f,.51f),.02f);d=MAX(d,-under);
 if(TY!=1)d=smax(d,-archcut(p),.012f);
 // ribs / panel press lines
 {float rib=fabsf(p.z-(BEDT-.17f));float g=MAX(fabsf(b)-.010f,rib-.012f);d=MAX(d,-g);}
 {float g=MAX(fabsf(b)-.014f,fabsf(p.x-(BEDR+.05f))-.007f);g=MAX(g,-(ow-.09f)-0+0);if(y<ow-.02f){} d=MAX(d,-MAX(g,.0f*y));}
 r=U(r,d,PAINT);
 // wheel tubs
 r=U(r,MAX(MAX(fabsf(hypotf(p.x-AR,p.z-WR)-ARC-.02f)-.015f,fabsf(y-(ow-.16f))-.15f),BEDZ-p.z-.02f),PAINT);
 // top rail
 r=U(r,box(sub(v3(p.x,y,p.z),v3(xc,ow-.02f,BEDT)),v3(hl-.01f,.035f,.018f),.012f),PAINT);
 r=U(r,box(sub(p,v3(BEDR+.02f,0,BEDT)),v3(.03f,ow-.03f,.018f),.012f),PAINT); r=U(r,box(sub(p,v3(BEDF-.02f,0,BEDT)),v3(.03f,ow-.03f,.018f),.012f),PAINT);} else r=U(r,b,PAINT);
 return r;}
static D common(D r,V p){ float y=fabsf(p.y);V ps=v3(p.x,y,p.z);
 // chassis
 float zr=TY==4?.80f:.50f;float x0=BEDR+.08f,x1=SIL[0][0]-.15f;
 r=U(r,box(sub(ps,v3((x0+x1)*.5f,.36f,zr)),v3((x1-x0)*.5f,.035f,.06f),.01f),STEEL);
 for(int s=0;s<2;s++){float ax=s?AR:AF;float hw=TY==4?.75f:.62f;r=U(r,cyly(sub(p,v3(ax,0,WR)),.042f,hw,.01f),STEEL);r=U(r,len(v3((p.x-ax),(p.y-.0f)*.9f,p.z-WR))-.13f,STEEL);
  // leaf spring
  float t=cl((p.x-ax)/.55f,-1,1);float lz=WR-.05f+.13f*t*t;r=U(r,(box(v3(p.x-ax,y-.40f,p.z-lz),v3(.55f,.03f,.022f+.02f*(1-fabsf(t))),.005f))*.8f,STEEL);}
 r=U(r,cap(p,v3(AF-.6f,.0f,zr-.02f),v3(AR,0,WR+.02f),.035f),STEEL); r=U(r,cap(p,v3(AF-.7f,-.22f,zr-.1f),v3(BEDR-.03f,-.30f,zr-.06f),.028f),RUST); r=U(r,cylx(sub(p,v3(-.35f,-.24f,zr-.1f)),.075f,.28f,.02f),RUST);
 r=U(r,box(sub(p,v3(AF-.05f,0,zr+.12f)),v3(.42f,.26f,.20f),.05f),STEEL); if(TY!=4)r=U(r,box(sub(p,v3(-1.0f+.35f,.50f,zr)),v3(.30f,.11f,.10f),.03f),STEEL);
 // firewall, floor, seat, dash
 float cx0=WS[0]-.0f,cr=CABR; float fz=SILL+.05f;
 r=U(r,box(sub(p,v3((cx0+cr)*.5f,0,fz)),v3((cx0-cr)*.5f-.02f,HW-.06f,.02f),.005f),STEEL);
 float sz=TY==4?1.22f:(TY==3?.92f:.80f);float sx=cr+.42f;if(TY==4)sx=cr+.40f; if(TY==2){ // two rows
   for(int k=0;k<2;k++){float xx=k?-.55f:.35f;float d=box(sub(p,v3(xx,0,sz-.04f)),v3(.24f,HW-.16f,.10f),.06f);V q=ry(sub(p,v3(xx-.27f,0,sz+.27f)),.2f);d=MIN(d,box(q,v3(.06f,HW-.17f,.30f),.05f));r=U(r,d+.004f*sinf(p.y*46),SEAT);}}
 else {float d=box(sub(p,v3(sx,0,sz-.04f)),v3(.25f,HW-.14f,.10f),.06f);V q=ry(sub(p,v3(sx-.28f,0,sz+.27f)),.18f);d=MIN(d,box(q,v3(.06f,HW-.15f,.31f),.05f));r=U(r,d+.004f*sinf(p.y*46),SEAT);}
 r=U(r,box(sub(p,v3(cx0-.16f,0,BELT-.07f)),v3(.12f,HW-.10f,.10f),.04f),PLASTIC);
 {float gx=cx0-.42f;V q=ry(sub(p,v3(gx,.36f,BELT+.02f)),-.95f+1.5708f-.0f);q=ry(sub(p,v3(gx,.36f,BELT+.02f)),.55f);r=U(r,torz(v3(q.z*0+q.x*.0f+ (p.x-gx)*.62f+(p.z-BELT-.02f)*.78f,p.y-.36f,(p.x-gx)*-.78f+(p.z-BELT-.02f)*.62f),.19f,.014f),PLASTIC);
  r=U(r,cap(p,v3(gx,.36f,BELT+.02f),v3(cx0-.12f,.36f,BELT-.14f),.02f),PLASTIC);r=U(r,cap(p,v3(gx,.18f,BELT+.02f),v3(gx,.54f,BELT+.02f),.011f),PLASTIC);}
 // front end
 float fx=SIL[1][0]; float fw=Wd(fx,.8f);
 if(TY==0||TY==2){float zc=.80f+(TY==2?.02f:0);
  // grille recess already flat; add black panel w slats
  r=U(r,box(sub(p,v3(fx-.012f,0,zc)),v3(.02f,fw*.62f,.085f),.008f),PLASTIC);{float sl=p.z-roundf((p.z-zc)/.034f)*.034f-0; float zz=p.z-zc;zz-=roundf(zz/.034f)*.034f;if(fabsf(p.z-zc)<.09f)r=U(r,box(v3(p.x-fx-.012f,p.y,zz),v3(.012f,fw*.61f,.006f),.002f),TY==2?CHROME:PLASTIC);}
  r=U(r,box(sub(ps,v3(fx-.005f,fw*.80f,zc)),v3(.025f,.105f,.082f),.012f),CHROME);r=U(r,box(sub(ps,v3(fx+.012f,fw*.80f,zc)),v3(.014f,.088f,.066f),.012f),LENS);
  r=U(r,box(sub(ps,v3(fx-.05f,fw*.985f,zc)),v3(.055f,.03f,.07f),.012f),ORANGE);
  float bz=.56f;float bend=.10f*ss(fw*.7f,fw*1.05f,y);r=U(r,box(v3(p.x-fx-.07f+bend,p.y,p.z-bz),v3(.045f,fw+.05f,.07f),.018f),CHROME);r=U(r,box(sub(ps,v3(fx+.112f-.02f,fw*.62f,bz)),v3(.02f,.07f,.025f),.006f),ORANGE);r=U(r,box(sub(ps,v3(fx-.02f,.4f,bz)),v3(.12f,.03f,.04f),.01f),STEEL);
 } else if(TY==1){ // vertical oval grille, round headlamps on fenders
  float g=box2(p.y,p.z-.84f,.34f,.20f,.12f);r=U(r,MAX(fabsf(g)-.018f,fabsf(p.x-fx-.02f)-.035f),CHROME);r=U(r,MAX(g,fabsf(p.x-fx+.015f)-.02f),PLASTIC);{float yy=p.y-roundf(p.y/.055f)*.055f;r=U(r,MAX(MAX(fabsf(yy)-.010f,g),fabsf(p.x-fx-.02f)-.018f),CHROME);}
  V h=sub(ps,v3(AF+.50f,.66f,.90f));float hd=smax(len(v3(h.x*.62f,h.y,h.z))-.125f,h.x-.10f,.02f);r=U(r,hd,PAINT);r=U(r,MAX(fabsf(hypotf(h.y,h.z)-.108f)-.014f,fabsf(h.x-.10f)-.02f),CHROME);r=U(r,smax(len(v3(h.x+.10f,h.y,h.z))-.225f,hypotf(h.y,h.z)-.10f,.01f),LENS);
  float bend=.14f*ss(.5f,.9f,y);r=U(r,box(v3(p.x-fx-.16f+bend,p.y,p.z-.55f),v3(.022f,.86f,.065f),.02f),CHROME);r=U(r,box(sub(ps,v3(fx+.18f,.30f,.60f)),v3(.03f,.028f,.13f),.02f),CHROME);r=U(r,box(sub(ps,v3(fx+.05f,.3f,.55f)),v3(.12f,.03f,.03f),.01f),STEEL);
 } else if(TY==3){float zc=.86f;r=U(r,box(sub(p,v3(fx-.015f,0,zc)),v3(.03f,.36f,.17f),.01f),STEEL);{float zz=p.z-roundf(p.z/.045f)*.045f,yy=p.y-roundf(p.y/.045f)*.045f;float m=MIN(fabsf(zz),fabsf(yy))-.006f;r=U(r,MAX(m,box(sub(p,v3(fx+.02f,0,zc)),v3(.012f,.36f,.17f),.0f)),CHROME);}
  V h=sub(ps,v3(fx+.0f,.58f,.90f));r=U(r,cylx(h,.105f,.03f,.01f),CHROME);r=U(r,smax(len(add(h,v3(.12f,0,0)))-.175f,hypotf(h.y,h.z)-.088f,.01f),LENS);h=sub(ps,v3(fx+.0f,.58f,.725f));r=U(r,cylx(h,.036f,.035f,.01f),ORANGE);
  r=U(r,box(sub(p,v3(fx+.14f,0,.60f)),v3(.045f,.84f,.075f),.012f),STEEL);r=U(r,box(sub(ps,v3(fx+.05f,.36f,.60f)),v3(.12f,.03f,.05f),.01f),STEEL);
  // spare on hood
  V q=sub(p,v3(1.28f,0,1.275f));D wq=wheelD(v3(q.x,q.z,q.y),.38f,.19f,0);r=UU(r,wq);
  // flat fender tops: arches eyebrow
  {float e=1e9;for(int s=0;s<2;s++){float ax=s?AR:AF;float q2=MAX(fabsf(hypotf(p.x-ax,p.z-WR-.015f)-ARC-.012f)-.012f,MAX(fabsf(y-HW)-.05f,WR-p.z));e=MIN(e,q2);}r=U(r,e,PLASTIC);}
 } else {float zc=1.18f;r=U(r,box(sub(p,v3(fx-.02f,0,zc)),v3(.035f,.46f,.26f),.02f),PLASTIC);{float zz=p.z-roundf(p.z/.075f)*.075f;if(fabsf(p.z-zc)<.25f)r=U(r,box(v3(p.x-fx-.02f,p.y,zz),v3(.016f,.45f,.014f),.005f),CHROME);}
  V h=sub(ps,v3(AF+.72f,.86f,1.12f));r=U(r,smax(len(v3(h.x*.6f,h.y,h.z))-.14f,h.x-.12f,.02f),PAINT);r=U(r,smax(len(add(h,v3(.08f,0,0)))-.225f,hypotf(h.y,h.z)-.11f,.01f),LENS);
  r=U(r,box(sub(p,v3(fx+.13f,0,.78f)),v3(.06f,1.06f,.11f),.02f),STEEL);r=U(r,box(sub(ps,v3(fx,.4f,.80f)),v3(.14f,.04f,.05f),.01f),STEEL);}
 // rear bumper, lamps, tailgate chain
 if(TY!=4){r=U(r,box(sub(p,v3(BEDR-.06f,0,.50f)),v3(.04f,HW-.03f,.05f),.012f),STEEL);r=U(r,box(sub(ps,v3(BEDR-.004f,HW-.115f,.80f)),v3(.02f,.05f,.10f),.01f),RED);r=U(r,box(sub(ps,v3(BEDR-.004f,HW-.115f,.86f)),v3(.022f,.045f,.03f),.008f),ORANGE);}
 else {r=U(r,box(sub(p,v3(BEDR-.05f,0,.78f)),v3(.05f,1.05f,.08f),.012f),STEEL);r=U(r,box(sub(ps,v3(BEDR-.09f,.85f,.94f)),v3(.03f,.10f,.05f),.01f),RED);}
 // mudflaps
 r=U(r,box(sub(ps,v3(AR-ARC-.03f,HW-.13f,.34f+(TY==4?.12f:0))),v3(.008f,.11f,.15f),.004f),RUBBER);r=U(r,box(sub(ps,v3(AF-ARC-.03f,HW-.13f,.36f+(TY==4?.1f:0))),v3(.008f,.10f,.13f),.004f),RUBBER);
 // mirrors
 {float mx=DOOR[0][0]-.06f,mz=BELT+.17f+(TY==4?.35f:0),my=Wd(mx,BELT)+.14f;r=U(r,cap(ps,v3(mx,my-.17f,BELT+.02f),v3(mx+.02f,my,mz-.02f),.011f),STEEL);r=U(r,cap(ps,v3(mx,my-.19f,BELT+.12f),v3(mx+.02f,my,mz+.03f),.010f),STEEL);r=U(r,box(sub(ps,v3(mx+.02f,my,mz)),v3(.022f,.062f,TY==4?.16f:.095f),.015f),PLASTIC);}
 // wipers
 {float dx=WS[2]-WS[0],dz=WS[3]-WS[1],L=hypotf(dx,dz);V a=v3(WS[0]+.02f,.12f,WS[1]+.012f);for(int s=-1;s<2;s+=2){V a1=v3(a.x,s*.18f-.1f,a.z);V b1=v3(WS[0]+dx*.42f+.02f,s*.18f-.40f*.5f+.02f,WS[1]+dz*.42f+.02f);r=U(r,cap(p,a1,b1,.009f),PLASTIC);}}
 // antenna
 r=U(r,cap(p,v3(WS[0]+.12f,-HW+.10f,BELT-.02f),v3(WS[0]-.05f,-HW+.06f,ROOF+.45f),.009f),STEEL);
 return r;}
static D cargo(D r,V p){float y=fabsf(p.y);V ps=v3(p.x,y,p.z);
 if(TY==0){ // rails + MG post
  float ow=HW-.06f;float x0=BEDF-.05f,x1=BEDR+.06f;for(int k=0;k<2;k++)r=U(r,cap(ps,v3(x0,ow,1.24f+k*.20f),v3(x1,ow,1.24f+k*.20f),.017f),STEEL);for(int i=0;i<4;i++){float x=mixf(x0,x1,i/3.f);r=U(r,cap(ps,v3(x,ow,BEDT),v3(x,ow,1.45f),.017f),STEEL);}for(int k=0;k<2;k++)r=U(r,cap(ps,v3(x0,0,1.24f+k*.2f),v3(x0,ow,1.24f+k*.2f),.017f),STEEL);
  r=U(r,cylz(sub(p,v3(-1.32f,0,1.10f)),.045f,.38f,.01f),STEEL);r=U(r,cylz(sub(p,v3(-1.32f,0,.75f)),.20f,.02f,.01f),STEEL);for(int i=0;i<3;i++){float a=i*2.094f+.3f;r=U(r,cap(p,v3(-1.32f,0,1.05f),v3(-1.32f+.42f*cosf(a),.42f*sinf(a),.74f),.018f),STEEL);}
  r=crate(r,p,v3(-.88f,.42f,.87f),v3(.17f,.22f,.14f),0.1f);r=crate(r,p,v3(-.90f,-.38f,.85f),v3(.20f,.15f,.12f),-.15f);r=sack(r,p,v3(-1.95f,-.42f,.86f),v3(.22f,.26f,.13f),.3f,CANVAS,2);r=jerry(r,p,v3(-2.05f,.55f,.97f),1.57f);r=jerry(r,p,v3(-1.85f,.55f,.97f),1.57f);
  // blanket over side
  {float t=p.y+HW;float zz=p.z;float dx=box2(p.x+1.72f,0,.24f,1,0);float w=.012f*sinf(p.x*34)+.01f*sinf(p.x*19+1);float d=MAX(MAX(fabsf(p.y+HW+.022f+w)-.011f,fabsf(zz-.92f)-.16f-.02f*sinf(p.x*9)),fabsf(p.x+1.72f)-.24f);r=U(r,d*.7f,CANVAS);d=MAX(MAX(fabsf(zz-1.082f-w*.5f)-.011f,fabsf(p.y+HW-.04f)-.075f),fabsf(p.x+1.72f)-.24f);r=U(r,d*.7f,CANVAS);}
 }
 if(TY==1){ // tall canvas covered load at the back + rolled mats
  float h=box(sub(p,v3(-1.80f,0,1.28f)),v3(.27f,.60f,.36f),.10f);float fold=.022f*sinf(p.y*17+sinf(p.z*5)*1.2f)+.02f*(fbm(mul(p,6),3)-.5f)+.016f*sinf(p.x*21+p.z*6);r=U(r,(h+fold)*.75f,CANVAS);
  {V q=sub(p,v3(-1.80f,0,1.75f));float d=cyly(q,.115f,.62f,.02f)+.006f*sinf(atan2f(q.z,q.x)*3+hypotf(q.x,q.z)*120);r=U(r,d*.8f,SEAT);}
  for(int s=-1;s<2;s+=2){r=U(r,MAX(fabsf(box(sub(p,v3(-1.80f,s*.32f,1.28f)),v3(.27f,.6f,.36f),.10f)-.02f)-.012f,fabsf(p.y-s*.32f)-.03f),ROPE);}
  r=sack(r,p,v3(-1.05f,.32f,.95f),v3(.28f,.22f,.18f),.2f,CANVAS,5);r=sack(r,p,v3(-1.05f,-.32f,.93f),v3(.26f,.22f,.16f),-.3f,SEAT,9);r=sack(r,p,v3(-.90f,.05f,1.16f),v3(.20f,.30f,.12f),.1f,CANVAS,12);
  {float w=.012f*sinf(p.x*30)+.012f*sinf(p.x*17+1);float d=MAX(MAX(fabsf(y-.66f-w)-.011f,fabsf(p.z-.98f)-.17f),fabsf(p.x+1.32f)-.20f);r=U(r,d*.7f,CANVAS);}
 }
 if(TY==2){ // roof rack
  float zt=ROOF+.12f,x0=.55f,x1=-.88f,ow=.62f;for(int s=0;s<2;s++){float z=zt+s*.12f;r=U(r,cap(ps,v3(x0,ow,z),v3(x1,ow,z),.013f),STEEL);r=U(r,cap(ps,v3(x0,0,z),v3(x0,ow,z),.013f),STEEL);r=U(r,cap(ps,v3(x1,0,z),v3(x1,ow,z),.013f),STEEL);}
  for(int i=0;i<5;i++){float x=mixf(x0,x1,i/4.f);r=U(r,cap(ps,v3(x,0,zt),v3(x,ow,zt),.012f),STEEL);r=U(r,cap(ps,v3(x,ow,zt-.12f),v3(x,ow,zt+.12f),.012f),STEEL);}
  r=jerry(r,p,v3(.36f,.36f,zt+.25f),.05f);r=jerry(r,p,v3(.36f,-.10f,zt+.25f),-.06f);r=sack(r,p,v3(-.36f,.05f,zt+.15f),v3(.46f,.50f,.14f),.05f,CANVAS,3);r=rope(r,p,v3(-.15f,-.62f,zt+.1f),v3(-.15f,.62f,zt+.1f),-.10f,.012f);r=rope(r,p,v3(-.55f,-.62f,zt+.1f),v3(-.55f,.62f,zt+.1f),-.10f,.012f);r=U(r,cylx(sub(p,v3(.66f,.38f,zt+.05f)),.075f,.05f,.01f),PLASTIC);r=U(r,cylx(sub(p,v3(.705f,.38f,zt+.05f)),.062f,.012f,.005f),LENS);
  float bw=HW-.06f,b0=BEDF-.05f,b1=BEDR+.05f;for(int k=0;k<2;k++){float z=1.28f+k*.22f;r=U(r,cap(ps,v3(b0,bw,z),v3(b1,bw,z),.017f),STEEL);r=U(r,cap(ps,v3(b1,0,z),v3(b1,bw,z),.017f),STEEL);}for(int i=0;i<4;i++){float x=mixf(b0,b1,i/3.f);r=U(r,cap(ps,v3(x,bw,BEDT),v3(x,bw,1.5f),.017f),STEEL);}
  r=drum(r,p,v3(-1.98f,.30f,1.165f),DRUM,0);r=drum(r,p,v3(-1.95f,-.36f,1.165f),RUST,0);r=U(r,cylz(sub(p,v3(-1.52f,.45f,.86f)),.14f,.14f,.01f),CHROME);
 }
 if(TY==3){ // spare roof load, big drums in the bed
  r=drum(r,p,v3(-.95f,.38f,1.245f),DRUM,0);r=drum(r,p,v3(-.95f,-.38f,1.245f),DRUM,0);r=drum(r,p,v3(-1.60f,.38f,1.245f),DRUM,0);r=drum(r,p,v3(-1.60f,-.38f,1.245f),JERRY,0);
  r=rope(r,p,v3(-.62f,-.78f,1.2f),v3(-2.1f,.78f,1.2f),-.55f,.013f);r=rope(r,p,v3(-.62f,.78f,1.2f),v3(-2.1f,-.78f,1.2f),-.55f,.013f);
  r=jerry(r,p,v3(-2.12f,.45f,1.06f),1.57f);r=jerry(r,p,v3(-2.12f,-.0f,1.06f),1.57f);
  r=sack(r,p,v3(.05f,0,ROOF+.12f),v3(.36f,.55f,.10f),.0f,CANVAS,8);r=rope(r,p,v3(.15f,-.72f,ROOF),v3(.15f,.72f,ROOF),-.13f,.012f);r=rope(r,p,v3(-.12f,-.72f,ROOF),v3(-.12f,.72f,ROOF),-.13f,.012f);
 }
 return r;}
static D scene(V p){ D r={1e9,0};
 if(PART==4||PART==5||PART==6){return wheelD(p,WR,PART==6?.27f:.215f,PART==4?0:(PART==5?1:2));}
 if(PART==1||PART==3){float o=outer(p);float s=MAX(o,-(o+.05f));s=MAX(s,-windows(p));float dd=poly(DOOR,nD,p.x,p.z);s=MAX(s,dd+.006f);s=MAX(s,PART==1?.30f-p.y:.30f+p.y);r=U(r,s,PAINT);
   float w=windows(p);r=U(r,MAX(MAX(MAX(fabsf(w-.010f)-.011f,fabsf(o+.02f)-.026f),dd+.006f),PART==1?.3f-p.y:.3f+p.y),PLASTIC);
   V ps=v3(p.x,fabsf(p.y),p.z);float hx=DOOR[4][0]+.16f;float hy=Wd(hx,BELT-.09f);float hd=box(sub(ps,v3(hx,hy+.022f,BELT-.09f)),v3(.065f,.010f,.012f),.008f);hd=MAX(hd,(PART==1?-p.y:p.y));r=U(r,hd,CHROME);
   if(PART==3)r.d=MAX(r.d,-(len(sub(p,v3(.2f,-HW+.02f,.80f)))-.02f));
   // inner trim
   r=U(r,MAX(MAX(MAX(fabsf(o+.055f)-.010f,dd+.05f),p.z-BELT-.0f),PART==1?.3f-p.y:.3f+p.y),SEAT);return r;}
 if(PART==2){float o=outer(p);float w=windows(p);float g=MAX(fabsf(o+.018f)-.0075f,w-.012f);
   float dd=poly(DOOR,nD,p.x,p.z);g=MAX(g,-MAX(dd-.01f,.3f-fabsf(p.y)));if(TY==2){/* rear side windows kept */}return U(r,g,GLASS);}
 r=cabin(p);
 if(TY==1||TY==4)r=U(r,fender(p),PAINT);
 r=bed(r,p); r=common(r,p); r=cargo(r,p); return r;}
int main(int c,char**a){TY=atoi(a[1]);PART=atoi(a[2]);float h=atof(a[3]);setup();
 if(PART>=4){float R=WR+.03f;mesh(scene,v3(-R,-.22f,-R),v3(R,.22f,R),h,a[4],scene,-99,.004f);return 0;}
 float x0=BEDR-.25f,x1=SIL[1][0]+.35f;if(TY==1)x1+=.05f;float hw=HW+(TY==1?.38f:.36f);float top=ROOF+(TY==4?.42f:.55f);
 if(PART==1)mesh(scene,v3(-.6f,.25f,.35f),v3(2.0f,1.25f,2.5f),h,a[4],scene,-99,.004f);
 else if(PART==3)mesh(scene,v3(-.6f,-1.25f,.35f),v3(2.0f,-.25f,2.5f),h,a[4],scene,-99,.004f);
 else mesh(scene,v3(x0,-hw,.05f),v3(x1,hw,top),h,a[4],scene,PART==0?0.f:-99,.004f);
 return 0;}
