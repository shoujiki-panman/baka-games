(()=>{'use strict';
const $=i=>document.getElementById(i),cv=$('c'),gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
const die=t=>{$('lt').textContent=t;$('bar').style.display='none'};if(!gl)return die('この端末のブラウザでは表示できません（WebGL2が必要）');
const {sin,cos,min,max,abs,hypot,atan2,PI,exp}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x)),wrap=a=>{a=(a+PI)%(2*PI);return a<0?a+PI:a-PI};
// ── 共通のシェーダー
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uSun,uSunE,uCam;uniform float uExp,uT;uniform vec2 uRes;uniform sampler2D tEnv,tLm,tLms;uniform sampler2DShadow tSh;uniform mat4 uShM;uniform vec4 uKo,uCa[28];uniform vec3 uFog;
const float PI=3.14159265,AM=1.6;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec2 eq(vec3 d){return vec2(.5-atan(d.y,d.x)/(2.*PI),.5-asin(clamp(d.z,-1.,1.))/PI);}
vec3 sq(vec3 c){return c*c;}
vec3 env(vec3 d,float r){vec2 u=eq(d);u.x=fract(u.x);vec3 a=sq(textureLod(tEnv,vec2(u.x,clamp(u.y,.002,.998)*.8),0.).rgb)*4.;
 float l=r<.2?0.:r<.35?(r-.2)/.15:r<.55?1.+(r-.35)/.2:min(3.,2.+(r-.55)/.25);float i=floor(l),f=l-i;vec2 v=vec2(clamp(u.x,.004,.996)*.25,.8+clamp(u.y,.01,.99)*.2);
 vec3 b=sq(textureLod(tEnv,v+vec2(.25*i,0),0.).rgb)*4.,c=sq(textureLod(tEnv,v+vec2(.25*min(3.,i+1.),0),0.).rgb)*4.;b=mix(b,c,f);return mix(a,b,smoothstep(.06,.2,r));}
// 影：本物の影の地図（近く）と、焼き込んだ影（遠く）
float shm(vec3 p,vec3 n,float far){vec4 q=uShM*vec4(p+n*.035,1);vec3 s=q.xyz*.5+.5;vec2 e=abs(s.xy-.5);float w=smoothstep(.5,.47,max(e.x,e.y));if(w<=0.)return far;
 float a=hash(gl_FragCoord.xy)*6.283,r=0.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 t=1.7/vec2(textureSize(tSh,0));
 const vec2 K[6]=vec2[6](vec2(.35,.1),vec2(-.4,.5),vec2(-.2,-.75),vec2(.8,-.3),vec2(.5,.8),vec2(-.95,-.05));for(int i=0;i<6;i++)r+=texture(tSh,vec3(s.xy+m*K[i]*t,s.z-.0006));return far*mix(1.,r/6.,w);}
// 人の影と、足もとの暗がり（計算で出す）
vec2 kshade(vec3 p){float s=1.;for(int i=0;i<14;i++){vec3 v=uCa[i*2+1].xyz-uCa[i*2].xyz,w=p-uCa[i*2].xyz;float b=dot(uSun,v),c=dot(v,v),d=dot(uSun,w),e=dot(v,w),t=clamp((e-b*d)/max(c-b*b,1e-5),0.,1.),q=max(0.,t*b-d);float l=length(w+uSun*q-v*t),r=mix(uCa[i*2].w,uCa[i*2+1].w,t),z=.004+q*.007;s=min(s,smoothstep(r-z,r+z,l));}
 vec2 a=p.xy-uCa[0].xy,b=p.xy-uCa[2].xy;return vec2(s,1.-.55*exp(-dot(a,a)*40.)-.55*exp(-dot(b,b)*40.)-.18*exp(-dot(p.xy-uKo.xy,p.xy-uKo.xy)*3.));}
vec3 agx(vec3 v){v=mat3(.842479,.0423282,.0423756,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*v;v=clamp(log2(max(v,1e-6)),-12.47393,4.026069);v=(v+12.47393)/16.5;vec3 x2=v*v,x4=x2*x2;
 v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;v=pow(max(v,0.),vec3(1.22));float l=dot(v,vec3(.2126,.7152,.0722));v=l+(v-l)*1.24;v=v*1.08;
 return mat3(1.19688,-.0528969,-.0529716,-.0980209,1.1519,-.0980435,-.0990297,-.0989612,1.15107)*v;}
out vec4 oC;
void fin(vec3 c){c=agx(c*uExp);vec2 q=gl_FragCoord.xy/uRes-.5;c*=1.-dot(q,q)*.42;c+=(hash(gl_FragCoord.xy+fract(uT)*91.)-.5)*.018;oC=vec4(clamp(c,0.,1.),1);}
vec3 fog(vec3 c,vec3 p){float d=length(p-uCam);return mix(c,uFog,1.-exp(-d*.00042));}
vec3 lit(vec3 alb,float ro,float me,vec3 n,vec3 v,vec3 p,vec3 amb,float sun,float so){
 float nv=max(dot(n,v),1e-3),nl=max(dot(n,uSun),0.);vec3 h=normalize(v+uSun);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=max(ro*ro,.004),a2=a*a;
 vec3 f0=mix(vec3(.04),alb,me),dif=alb*(1.-me);float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)),k=a*.5,V=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
 vec3 c=(dif/PI+min(D*V,40.)*F)*uSunE*nl*sun+dif*amb;
 vec4 t=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(t.x*t.x,exp2(-9.28*nv))*t.x+t.y;vec2 ab=vec2(-1.04,1.04)*a4+t.zw;c+=env(reflect(-v,n),ro)*(f0*ab.x+ab.y)*so;return c;}
`;
const VS=`#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aA;layout(location=4)in vec4 aB;layout(location=5)in vec2 aM;
uniform mat4 uVP,uM;uniform vec4 uQ;out vec3 P,N;out vec2 U;out vec4 A,B;out float Me;flat out int T;
void main(){vec4 w=uM*vec4(aP*uQ.w+uQ.xyz,1);P=w.xyz;N=mat3(uM)*aN;U=aU;A=aA;B=aB;Me=aM.x;T=int(aM.y*255.+.5);gl_Position=uVP*w;}`;
const FS=HEAD+`in vec3 P,N;in vec2 U;in vec4 A,B;in float Me;flat in int T;uniform sampler2D tF,tFr,tW,tT,tA;uniform float uK,uDyn;uniform vec3 uEm;
void main(){vec3 n=normalize(N),v=normalize(uCam-P);vec3 alb=A.rgb*A.rgb;float ro=A.a,me=Me;vec2 dx=dFdx(U),dy=dFdy(U);
 if(T==1){alb=pow(textureGrad(tF,U,dx,dy).rgb,vec3(2.2));ro=textureGrad(tFr,U,dx,dy).r;vec2 q=vec2(U.x*52.,U.y*17.);n=normalize(n+(vec3(vn(q),vn(q+17.),vn(q+31.))-.5)*.013);}
 else if(T==2){alb=pow(textureGrad(tW,U,dx,dy).rgb,vec3(2.2));}
 else if(T==3){alb=pow(textureGrad(tT,U,dx,dy).rgb,vec3(2.2));ro=.3;}
 else if(T==4){alb=pow(textureGrad(tA,U,dx,dy).rgb,vec3(2.2));}
 else if(T==5){float w=abs(n.x)>.5?P.y:P.x,f=w*PI*2./.42,k=1.-smoothstep(1.2,2.6,fwidth(f));vec3 t=abs(n.x)>.5?vec3(0,1,0):vec3(1,0,0);n=normalize(n+t*cos(f)*.75*k);alb*=mix(1.,.86+.14*sin(f),k)*(.9+.12*vn(vec2(w*.7,P.z*.05))-.25*exp(-P.z*1.2)*vn(vec2(w*2.,1.)));}
 if(T==0||T==2){vec3 q=P*2.3;float g=vn(q.xy+q.z)*.5+vn(q.yz*2.1+q.x)*.3+vn(q.xz*4.7+3.)*.2;alb*=.9+.2*g;ro=clamp(ro*(.8+.4*g),.04,1.);}
 vec3 amb=B.rgb*B.rgb*AM;float sun;float so=clamp(dot(amb,vec3(.33))/.36,0.,1.);so*=so*.5+.5;
 if(uK>.5){vec2 u=(P.xy-vec2(-110,-75))/200.;u.y=1.-u.y;sun=B.a*shm(P,vec3(0),texture(tLms,u).r);}
 else sun=shm(P,n,mix(B.a,1.,uDyn));
 fin(fog(lit(alb,ro,me,n,v,P,amb,sun,so)+uEm*(.55+.45*max(dot(n,v),0.)),P));}`;
const VG=`#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 P;void main(){P=aP;gl_Position=uVP*vec4(aP,1);}`;
const FG=HEAD+`in vec3 P;uniform sampler2D tC,tN,tG,tOc;uniform vec4 uPl;
float ln(float d,float w){float f=fwidth(d);return 1.-smoothstep(w-f*.5,w+f*.5+.004,abs(d));}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
void main(){vec2 p=P.xy;vec3 v=normalize(uCam-P);float dist=length(uCam-P);vec2 u=(p-vec2(-110,-75))/200.;u.y=1.-u.y;
 vec2 e=abs(u-.5);float in_=smoothstep(.5,.485,max(e.x,e.y));vec3 l=texture(tLm,clamp(u,.002,.998)).rgb;vec3 amb=mix(vec3(.30,.355,.47),l*l*AM,in_);{vec2 q=p-uPl.xy;q=vec2(dot(q,uPl.zw),dot(q,vec2(-uPl.w,uPl.z)))/80.;vec2 e2=abs(q);if(max(e2.x,e2.y)<.5)amb*=texture(tOc,vec2(q.x+.5,.5-q.y)).r;}
 float far=mix(1.,texture(tLms,clamp(u,.002,.998)).r,in_);
 // コンクリート：写真の素材を、大きさを変えて重ねる
 vec3 c1=pow(texture(tC,p/3.1).rgb,vec3(2.2)),c2=pow(texture(tC,mat2(.8,.6,-.6,.8)*p/11.3).rgb,vec3(2.2)),c3=texture(tC,p/61.).rgb;vec3 nr=texture(tN,p/3.1).rgb;vec3 mean=vec3(.115);
 vec3 alb=mix(c1,c2,.38);float g=dot(alb,vec3(.333));alb=mix(vec3(g),alb,.45)/.13*vec3(.335,.325,.305);alb*=.72+.75*(c3.g-.12);
 vec2 sl=p/7.5,id=floor(sl),fr=abs(fract(sl)-.5);float h=hash(id);alb*=.90+.17*h;float jd=(.5-max(fr.x,fr.y))*7.5,fw=fwidth(jd);
 float jn=vn(p*9.)*.007,jw=.008+jn;float jt=(1.-smoothstep(jw,jw+max(fw,.006),jd))*min(1.,jw*1.6/max(fw,.001));alb=mix(alb,vec3(.055,.052,.047),jt*.75);alb*=1.-.22*exp(-jd*5.)*vn(p*1.7);
 // 油のしみ・タイヤの跡
 float st=0.;for(int i=0;i<2;i++){float s=i==0?3.7:9.1;vec2 q=p/s,k=floor(q);vec2 o=vec2(hash(k+3.),hash(k+7.))*.6+.2;float r=(.05+.16*hash(k+11.))*(.75+.5*vn(p*3./s*1.7+k));float m=1.-smoothstep(r*.55,r,length(fract(q)-o));st+=m*step(.62,hash(k+19.))*(.25+.45*hash(k+5.));}
 float und=exp(-pow(length((p-vec2(4.,0.))/vec2(16.,9.)),2.))+exp(-pow(length((p-vec2(4.,68.))/vec2(16.,9.)),2.));st*=.55+und;alb*=1.-clamp(st,0.,.75)*.8;
 float tr=0.;for(int i=0;i<3;i++){float y=float(i)*68.;tr+=(smoothstep(.5,.1,abs(abs(p.y-y)-4.6-.0))+smoothstep(.35,.05,abs(p.y-y)))*smoothstep(24.,-4.,p.x);}tr+=smoothstep(.45,.1,abs(abs(p.x+88.+sin(p.y*.05)*.6)-4.6));alb*=1.-.2*clamp(tr,0.,1.)*vn(vec2(p.x*.4,p.y*6.)+3.);
 // 白線・黄線（すり切れ）
 float wear=smoothstep(.16,.42,c1.g*2.2+vn(p*2.)*.22+(vn(p*17.)-.5)*.2);float ye=0.,wt=0.,rd=0.,bk=0.;
 for(int i=0;i<2;i++){vec2 q=p-vec2(0,68.*float(i));float d=abs(q.y),o=step(q.x,20.3)*step(-88.,q.x);ye=max(ye,ln(d,.10)*o);bk=max(bk,ln(d,.2)*o);float b=step(abs(q.y),2.6);wt=max(wt,ln(q.x-20.2,.16)*b);bk=max(bk,ln(q.x-20.2,.26)*step(abs(q.y),2.75)*(1.-b*ln(q.x-20.2,.16)));for(int k=1;k<4;k++)ye=max(ye,ln(q.x-20.2+5.*float(k),.07)*step(abs(q.y),.8));
  vec2 w=vec2(abs(q.y),q.x);float r=min(seg(w,vec2(31.5,38.),vec2(31.5,-34.)),seg(w,vec2(31.5,38.),vec2(6.,38.)));rd=max(rd,ln(r,.07));wt=max(wt,ln(r-.13,.04));}
 ye=max(ye,ln(p.x+88.,.10));bk=max(bk,ln(p.x+88.,.2));wt=max(wt,ln(p.y+52.,.07)*step(p.x,60.));
 alb=mix(alb,vec3(.03),bk*.8*wear*(1.-ye));alb=mix(alb,vec3(.62,.61,.57),wt*wear*.92);alb=mix(alb,vec3(.50,.07,.045),rd*wear*.9);alb=mix(alb,vec3(.72,.43,.035),ye*wear*.95);
 // 芝
 float ed=max(max(-p.x-106.,-p.y-66.),p.y-150.)+(vn(p*1.3)-.5)*.5+(vn(p*7.)-.5)*.25;float gm=smoothstep(-.12,.12,ed);float tw=smoothstep(16.,15.8,abs(p.x+165.))*step(p.x,0.);gm*=1.-tw;
 vec3 gr=pow(texture(tG,p/2.3).rgb,vec3(2.2)),g2=pow(texture(tG,p/19.).rgb,vec3(2.2));gr=mix(gr,g2,.45)*mix(vec3(.80,.66,.62),vec3(1.05,.76,.62),vn(p*.06)*.7+vn(p*.31)*.3)*(.75+.5*vn(p*.9));alb=mix(alb,gr,gm);alb=mix(alb,vec3(.09),tw);
 vec3 n=vec3((nr.b-.5)*-0.,0,1);vec2 nn=vec2(nr.g,nr.b)*2.-1.;nn=vec2(nr.b*2.-1.,nr.g*2.-1.);n=normalize(vec3(nn*vec2(1,1)*.9*(1.-gm)*exp(-dist*.02),1.));n=normalize(n+vec3(vn(p*22.)-.5,vn(p*22.+9.)-.5,0.)*.06*exp(-dist*.12));
 float ro=mix(clamp(.62+nr.r*.35-st*.25,.3,1.),1.,gm);
 vec2 k=vec2(1);if(distance(p,uKo.xy)<4.5)k=kshade(P);float sun=shm(P,vec3(0,0,0),far)*k.x;vec3 c=lit(alb,ro,0.,n,v,P,amb*k.y,sun,clamp(dot(amb,vec3(.33))/.4,0.,1.)*k.y*(1.-gm*.8));
 fin(mix(fog(c,P),uFog*vec3(.62,.74,.60),smoothstep(500.,1700.,dist)*.6));}`;
const VK=`#version 300 es
out vec2 Q;void main(){Q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(Q,.99999,1);}`;
const FK=HEAD+`in vec2 Q;uniform mat4 uIV;uniform vec2 uTan;uniform sampler2D tS;
void main(){vec3 d=normalize(mat3(uIV)*vec3(Q*uTan,-1));float e=degrees(asin(clamp(d.z,-1.,1.)));float t=1.-pow(clamp((e+1.)/91.,0.,1.),1./1.6);vec2 u=vec2(.5-atan(d.y,d.x)/(2.*PI),clamp(t,.0008,.9992));
 vec3 c=sq(textureLod(tS,vec2(fract(u.x),u.y),0.).rgb)*4.;float s=max(dot(d,uSun),0.);c+=vec3(1.,.93,.82)*(pow(s,900.)*5.+pow(s,60.)*.35+smoothstep(.99994,.99997,s)*60.);c=mix(uFog,c,.95+.05*smoothstep(0.,9.,e));fin(c);}`;
const VD=`#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uVP,uM;uniform vec4 uQ;void main(){gl_Position=uVP*uM*vec4(aP*uQ.w+uQ.xyz,1);}`,FD=`#version 300 es
precision mediump float;void main(){}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);p['s'+t]=h}gl.linkProgram(p);return p}
function done(p){if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)+gl.getShaderInfoLog(p['s'+gl.VERTEX_SHADER])+gl.getShaderInfoLog(p['s'+gl.FRAGMENT_SHADER]));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}p.u=u;return p}
// ── 行列（列優先）
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nm=a=>{const l=hypot(...a)||1;return a.map(x=>x/l)},dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(e,f,roll=0){const z=nm(f.map(x=>-x));let x=nm(cr([0,0,1],z)),y=cr(z,x);if(roll){const c=cos(roll),s=sin(roll),X=x.map((v,i)=>v*c+y[i]*s);y=y.map((v,i)=>v*c-x[i]*s);x=X}return{V:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dt(x,e),-dt(y,e),-dt(z,e),1]),I:new Float32Array([...x,0,...y,0,...z,0,0,0,0,1])}}
const persp=(ty,as,n,f)=>new Float32Array([1/(ty*as),0,0,0,0,1/ty,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
const TR=(x,y,z,h=0,p=0,r=0)=>{const c=cos(h),s=sin(h),cp=cos(p),sp=sin(p),R=cos(r),S=sin(r);return new Float32Array([c*cp,s*cp,-sp,0,c*sp*S-s*R,s*sp*S+c*R,cp*S,0,c*sp*R+s*S,s*sp*R-c*S,cp*R,0,x,y,z,1])},ID=TR(0,0,0);
// ── 読み込み
let bytes=0,got=0;const FILES=['scene.bin','fus.webp','fusr.webp','wing.webp','fin.webp','atlas.webp','sky.webp','env.webp','lm.webp','occ.webp','lms.webp','conc.webp','concn.webp','grass.webp'];
async function get(n){const r=await fetch(n);if(!r.ok)throw Error(n+' '+r.status);const b=await r.blob();bytes+=b.size;got++;$('bar').firstElementChild.style.width=got/FILES.length*100+'%';return b}
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
async function tex(b,{rep=0,mip=1,an=0,r8=0}={}){let im;try{im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){im=new Image;im.src=URL.createObjectURL(b);await im.decode()}
 const t=gl.createTexture();gl.activeTexture(gl.TEXTURE15);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,r8?gl.R8:gl.RGB8,r8?gl.RED:gl.RGB,gl.UNSIGNED_BYTE,im);
 if(mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const w=rep>1?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,rep&&rep<3?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
 if(aniso&&an)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,min(an,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));im.close&&im.close();return t}
function unpack(bf,m){const U=new Uint8Array(bf),n=m.n,d16=(o,k,sg)=>{const a=sg?new Int16Array(n*k):new Uint16Array(n*k);for(let j=0;j<k;j++){let v=0,lo=o+j*n,hi=o+(k+j)*n;for(let i=0;i<n;i++){v=(v+U[lo+i]+(U[hi+i]<<8))&65535;a[i*k+j]=v}}return a},d8=(o,k)=>{const a=new Uint8Array(n*k);for(let j=0;j<k;j++){let v=0,q=o+j*n;for(let i=0;i<n;i++){v=(v+U[q+i])&255;a[i*k+j]=v}}return a};
 const ix=new Uint32Array(m.i);for(let i=0,v=0,L=m.i;i<L;i++){const z=U[m.idx+i]|U[m.idx+L+i]<<8|U[m.idx+2*L+i]<<16;v+=(z>>>1)^-(z&1);ix[i]=v}return[[d16(m.p,3,1),3,gl.SHORT],[d16(m.nr,3,1),3,gl.SHORT],[d16(m.uv,2),2,gl.UNSIGNED_SHORT],[d8(m.alb,4),4,gl.UNSIGNED_BYTE],[d8(m.am,4),4,gl.UNSIGNED_BYTE],[d8(m.mt,2),2,gl.UNSIGNED_BYTE],ix]}
function mesh(a,m){const o=gl.createVertexArray();gl.bindVertexArray(o);for(let i=0;i<6;i++){let[d,k,t]=a[i];if(k===3){const e=new d.constructor(d.length/3*4);for(let j=0,q=0;j<d.length;j+=3,q+=4){e[q]=d[j];e[q+1]=d[j+1];e[q+2]=d[j+2]}d=e}gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k,t,true,k===3?8:0,0)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a[6],gl.STATIC_DRAW);gl.bindVertexArray(null);return{o,n:m.i,q:[...m.c,m.h]}}
// ── 本体
let O={},T={},J,col,PM,PG,PK,PD,PL,shT,shF,shM,gv;const SH=min(3072,gl.getParameter(gl.MAX_TEXTURE_SIZE)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],D=PI/180;
const PX=35.5,STOP=20.2;let mode='load',time=0,mt=0,free=null,shake=0,later=[];
const pl={x:-78,y:0,h:0,v:0,z:0,st:0,p:0,a:0};let cmd='come',cmdT=0,order='come',que=[],pose='',poseT=0,hold=0,flap=[],fly=0,say_={t:0},hint=0,dodge=0,far_=0,crash='',cam={e:[46,0,2.3],f:[-1,0,0]},endCam=null,tries=0;let lv=1,best=1,sum=0,fails=0,passed=0,prac=0,pstep=0,pt=0,evq=[],ev={},ear=-1,ring=0,grump=0;
const arm=[{t:12,a:12,v:0,on:0},{t:12,a:12,v:0,on:0}];// 0=画面の左、1=画面の右
const colAt=(x,y)=>{const i=(x-J.X0)/J.SZ*J.res|0,j=(y-J.Y0)/J.SZ*J.res|0;return i<0||j<0||i>=J.res||j>=J.res?4:col[j*J.res+i]/255*4};
// ── 音
let ac,oM,gM,nEng,gEng,oW,gW,gB,muted=0;function snd(){if(ac){ac.resume&&ac.resume();return}try{ac=new(window.AudioContext||webkitAudioContext);const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=b*.97+w*.03;d[i]=b*3+w*.12}
 const src=()=>{const s=ac.createBufferSource();s.buffer=n;s.loop=true;s.start();return s};nEng=ac.createBiquadFilter();nEng.type='lowpass';nEng.frequency.value=300;gEng=ac.createGain();gEng.gain.value=0;src().connect(nEng).connect(gEng).connect(ac.destination);oW=ac.createOscillator();oW.type='triangle';oW.frequency.value=900;gW=ac.createGain();gW.gain.value=0;oW.connect(gW).connect(ac.destination);oW.start();oM=ac.createOscillator();oM.type='sawtooth';gM=ac.createGain();gM.gain.value=0;oM.connect(gM).connect(ac.destination);oM.start();
 const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2300;f.Q.value=14;gB=ac.createGain();gB.gain.value=0;src().connect(f).connect(gB).connect(ac.destination);ac._n=n}catch(e){ac=null}}
function tone(f,t,g=.08,ty='square',w=0,f2){if(!ac||muted)return;const o=ac.createOscillator(),a=ac.createGain(),n=ac.currentTime+w;o.type=ty;o.frequency.setValueAtTime(f,n);f2&&o.frequency.exponentialRampToValueAtTime(f2,n+t);a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.0005,n+t);o.connect(a).connect(ac.destination);o.start(n);o.stop(n+t)}
function boom(g=.7,t=1.4,fr=420){if(!ac||muted)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain(),n=ac.currentTime;s.buffer=ac._n;f.type='lowpass';f.frequency.setValueAtTime(fr*5,n);f.frequency.exponentialRampToValueAtTime(60,n+t);a.gain.setValueAtTime(g,n);a.gain.exponentialRampToValueAtTime(.001,n+t);s.connect(f).connect(a).connect(ac.destination);s.start(n);s.stop(n+t)}
// ── 機長
function say(t,d=2.2,who='機長'){$('who').textContent=who;say_.s=t;say_.t=d;$('cap').textContent=t;$('capw').classList.add('on');tone(1250,.05,.03);tone(950,.05,.03,'square',.06)}
const ANS={come:['前へ、了解','進みます','はい、前へ'],R:['右ですね','右へ曲がります'],L:['左ですね','左へ曲がります'],slow:['ゆっくり、了解','そろそろ行きます'],creep:['もっとゆっくりですね','にじり寄ります'],stop:['止まります','停止、了解'],hi:['私にですか？　どうも','あ、こんにちは','手を振られました'],q:['……それは何の合図ですか','読み取れません。このまま行きます','新しい合図ですか？']};
// 腕の形を読む。0=下、90=横、180=上、200から先は頭の上で交差
const zone=a=>a>200?'X':a>=138?'U':a>=58?'O':a>=28?'D':'-';
function read(){let l=zone(arm[0].a),r=zone(arm[1].a);if(ear>=0){const o=ear?l:r;return o==='U'?'come':o==='X'?'stop':o==='O'?(ear?'L':'R'):o==='D'?'creep':''}const k=l+r;if(k==='U-'||k==='-U'||k==='UD'||k==='DU')return 'hi';if(k==='--')return '';if(k==='XX'||k==='XU'&&arm[1].a>188||k==='UX'&&arm[0].a>188)return 'stop';if(k==='UU')return 'come';if(k==='OO')return 'slow';if(k==='DD')return 'creep';if(k==='UO'||k==='-O'||k==='DO')return 'R';if(k==='OU'||k==='O-'||k==='OD')return 'L';return 'q'}
const VT={come:5.4,R:3.5,L:3.5,slow:1.9,creep:.8,stop:0};
function pilot(d){const p=read();if(p!==pose){pose=p;poseT=0}else poseT+=d;
 // 羽ばたき＝「飛べ」と読む
 for(const q of arm){const s=Math.sign(q.v);if(abs(q.v)>210&&!(q.fx>time)&&s!==q.s){q.s=s;flap.push([time,q])}}flap=ev.k||ear>=0?[]:flap.filter(t=>time-t[0]<2.6);if(!prac&&!ev.k&&min(flap.filter(f=>f[1]===arm[0]).length,flap.filter(f=>f[1]===arm[1]).length)>=6&&!fly&&mode==='play'){fly=.001;say('飛べ、ですか？　……了解です',4);pl.x0=pl.x;return}
 if(fly)return;
 if(poseT>.2&&p&&p!==order){if(p==='q'||p==='hi'){if(poseT>.7&&time-hint>4){hint=time;if(!(p==='hi'&&ev.k==='boss'))say(pick(ANS[p]))}}else{order=p;que.push([time+.4,p]);say(pick(ANS[p]),1.8)}}
 if(p==='stop'||order==='stop'&&p==='')hold+=d;else hold=0;
 while(que.length&&que[0][0]<=time){cmd=que.shift()[1];cmdT=0}cmdT+=d}
const nose=()=>[pl.x+cos(pl.h)*20.2,pl.y+sin(pl.h)*20.2];
function plane(d){let tv=VT[cmd]??0,ts=clamp(((cmd==='R'?.32:cmd==='L'?-.32:0)-wrap(pl.h))*9,-1,1);// 画面の右＝+y
 if(fly){fly+=d;pl.a=min(4.2,pl.a+d*1.6);pl.v+=pl.a*d;const q=max(0,pl.x-pl.x0-6);pl.z=max(0,(q*q)*.0042);pl.p=-min(.17,q*.006);pl.st*=exp(-d*3);pl.h=wrap(pl.h)*exp(-d*.6)}
 else{const a=tv>pl.v?min(1.25,(tv-pl.v)*1.8):-min(cmd==='stop'?1.5:1.0,(pl.v-tv)*2.2);pl.a+=(a-pl.a)*(1-exp(-d*3.2));pl.v=max(0,pl.v+pl.a*d);if(cmd==='stop'&&pl.v<.03){if(pl.v>0){pl.k=-.0075;tone(140,.12,.05,'sine')}pl.v=0;pl.a=0}
  if(ev.sh&&ev.k==='phone'&&pl.v>.3)ts=ts*.5+1.25*Math.sign(sin(ev.t*2.1+(ev.i?0:PI)));pl.st+=clamp(ts*.5-pl.st,-d*1.2,d*1.2);pl.k=(pl.k||0)+(-pl.a*.0065-(pl.k||0))*(1-exp(-d*5));pl.p=pl.k}
 pl.h+=pl.v*Math.tan(pl.st)/15*d;const mx=pl.x-3*cos(pl.h),my=pl.y-3*sin(pl.h);pl.x+=cos(pl.h)*pl.v*d;pl.y+=sin(pl.h)*pl.v*d}
const at=(x,y)=>[pl.x+cos(pl.h)*x-sin(pl.h)*y,pl.y+sin(pl.h)*x+cos(pl.h)*y];
function hits(){if(fly){if(pl.x>150)end('fly');return}
 // 翼と、となりの翼
 for(const s of[1,-1]){const w=at(-10.5,28.2*s);if(w[1]>68-25.9&&abs(w[0]+10.5)<9)return bang('wing')}
 for(const[x,y]of[[20.2,0],[-3,4.6],[-3,-4.6],[10,9.4],[10,-9.4],[6,9.4],[6,-9.4]]){const q=at(x,y);if(q[0]<40&&colAt(...q)<.35)return bang('truck')}
 const f=at(-24,0);if(f[0]+9>62){if(abs(f[1]-5)<30)return bang('hangar')}
 for(const s of[1,-1]){const w=at(-6,26*s);if(w[0]>61.5&&(w[1]>36||w[1]<-26))return bang('wall')}
 const n=nose();if(n[0]>61&&(n[1]>35.5||n[1]<-25.5))return bang('wall');if(n[1]<-70||n[1]>140||cos(pl.h)<.1)return end('lost')}
function bang(k){crash=k;pl.v=0;pl.a=0;cmd='stop';fly=0;shake=1;boom(.9,1.8);boom(.5,.5,900);tone(210,.5,.12,'sawtooth',.02,60);mode='crash';mt=0;cam.snap=1;$('hud').classList.remove('on');
 later.push([time+1.5,()=>say({wing:'……つながりましたね',truck:'何か、押していますか？',hangar:'着きました。尾翼以外は',wall:'壁です。合図どおりです'}[k],4)]);later.push([time+4.6,()=>end(k)])}
const RES={fly:['離陸しました','乗客を乗せたまま、帰っていった','合図が、とても力強かったです'],wing:['翼がからまった','となりの便も、しばらく出られない','合図どおりに曲がりました'],truck:['車を押している','停止位置に、先客がいた','合図は「そのまま」でした'],hangar:['格納庫に入った','尾翼が、入り口に引っかかっている','止まれの合図は、ありませんでした'],wall:['格納庫にぶつかった','入り口は、もう少し横だった','合図どおりです'],lost:['どこかへ行った','機体は、草むらの先へ消えた','曲がり続けて、と読みました']};
let last_=null;const cpT=()=>`合図だけが頼り\n${last_}\nhttps://shoujiki-panman.github.io/baka-games/aizu/`;const cm=v=>abs(v)<300?Math.round(abs(v))+'cm':(abs(v)/100).toFixed(1)+'m';function end(k){if(mode==='end')return;mode='end';mt=0;later=[];if(k==='ok'&&nose()[0]>PX-9)cam.snap=1;for(const i of[0,1])$('s'+i).classList.remove('on');tch.clear();arm[0].on=arm[1].on=0;$('hud').classList.remove('on');$('capw').classList.remove('on');let h,s,c,row=[];passed=0;todo();ev={};ear=-1;
 if(k==='ok'){const n=nose(),dx=(n[0]-STOP)*100,dy=n[1]*100,dh=abs(wrap(pl.h)/D),e=hypot(dx,dy)+dh*12+grump*100;passed=e<LIM[lv];if(passed){sum+=e;if(lv<5){best=max(best,lv+1);try{localStorage.setItem('marshal-lv',best)}catch(_){}}}h=e<12?'神の誘導':e<40?'お見事':e<120?'合格':e<400?'だいたいOK':'止まっただけ';row=[['停止線まで',abs(dx)<.5?'ぴったり':`${cm(dx)} ${dx<0?'手前':'行きすぎ'}`],['左右のずれ',cm(dy)],['機体の傾き',`${dh.toFixed(1)}度`]];if(grump)row.push(['上司の機嫌','＋1m']);
  if(!passed)h=grump&&e-grump*100<LIM[lv]?'上司が不合格にした':'やり直し';c=e<12?'鳥肌が立ちました。私も、もう操縦をやめられます':e<40?'気持ちのいい合図でした':e<120?'お客様は気づきません':e<400?(abs(dy)>abs(dx)?'線は、あちらに見えますが':'少し歩いていただきましょう'):'ここが駅前なら、徒歩圏内です';let b=null;try{b=+localStorage.getItem('marshal-best')||null;if(!b||e<b)localStorage.setItem('marshal-best',e)}catch(_){}s=!passed?`合格は、ずれの合計${LIM[lv]/100}m以内`:!b?'':e<b?'自己ベスト更新':`自己ベスト：合計のずれ ${Math.round(b)}`;last_=`誘導係「${h}」 停止線まで${row[0][1]}、左右${row[1][1]}`;[523,659,784,1046].forEach((f,i)=>tone(f,.25,.06,'triangle',i*.1))}
 else{fails++;[h,s,c]=RES[k];last_=`誘導係「${h}」 ${s}`;[330,262,196].forEach((f,i)=>tone(f,.4,.06,'triangle',i*.18))}
 if(passed&&lv===5){const a=sum/100;row=[['5便のずれ',a.toFixed(1)+'m'],['失敗',fails+'回']];h=fails===0&&a<3?'伝説の誘導係':fails<2&&a<6?'空港の顔':fails<5?'一人前':'根性の人';s='勤務終了';c=fails===0?'全便、あなたの合図だけで着きました':'いろいろありましたが、全便着きました';last_=`誘導係「${h}」 5便のずれ合計${a.toFixed(1)}m、失敗${fails}回`}
 $('re').textContent=!passed?'もう一度':lv===5?'最初の便から':`第${lv+1}便へ`;$('rh').textContent=h;$('rs').textContent=s;$('rc').textContent=c;$('rt').replaceChildren(...row.flatMap(([a,b])=>{const x=document.createElement('dt'),y=document.createElement('dd');x.textContent=a;y.textContent=b;return[x,y]}));later.push([time+(k==='ok'?.9:.3),()=>$('res').classList.add('on')])}
// ── 邪魔：つい動いた腕も、合図になる
const TX={mosq:['蚊','素早く振って、はらう'],boss:['上司にあいさつ','片方の指を離して、もう片方を上へ'],phone:['電話','鳴っている側の腕を下ろして、出る'],ach:['くしゃみが出る','両腕が、勝手に上がる']};
const MOM=['もしもし、いま大丈夫？','お昼、なに食べた？','飛行機の音がするけど、どこ？','あんた、ちゃんと働いてる？'];
function todo(k){$('ev').innerHTML='';if(k){const b=document.createElement('b'),i=document.createElement('span');[b.textContent,i.textContent]=TX[k];if(k==='mosq'||k==='phone')b.textContent=(ev.i?'右':'左')+(k==='mosq'?'腕に蚊':'から電話');$('ev').append(b,i)}$('ev').classList.toggle('on',!!k)}
const LIM=[0,300,250,250,250,250];const PLAN=[[],[],[['mosq',74],['mosq',52],['mosq',30]],[['boss',72],['mosq',40],['mosq',20]],[['phone',72],['mosq',38],['boss',22]],[['ach',74],['phone',62],['mosq',40],['ach',24]]];
function evGo(k){ev={k,t:0,i:Math.random()<.5?0:1,sw:0,x:0,from:Math.random()<.5?-1:1};if(k==='phone'&&ear>=0){ev={};return}if(k==='boss'){todo(k);say('おつかれ！　がんばってる？',2.4,'上司')}if(k==='mosq')ev.p=[PX-1,3*ev.from,2.4];if(k==='ach'){todo(k);tone(300,.5,.05,'sine',0,520)}if(k==='phone')todo(k)}
function evEnd(){ev={};todo()}
function events(d){const l=STOP-nose()[0];while(evq.length&&l<17&&l<evq[0][1]-3)evq.shift();if(!ev.k&&evq.length&&l<evq[0][1]&&pl.v>.2)evGo(evq.shift()[0]);if(!ev.k){}else{ev.t+=d;const q=arm[ev.i];
  if(ev.k==='mosq'){// 飛んでくる→とまる→はらうか、刺される
   if(!ev.land){if(ev.t>.8){ev.land=1;ev.t=0;ev.sw=0;todo('mosq')}}
   else if(!ev.hit){ev.sw+=abs(q.v)*d;if(ev.sw>200){ev.hit=1;ev.t=0;todo();boom(.35,.12,2600);say_.t<=0&&say('いまのは合図ですか？',1.6)}else if(ev.t>3){ev.hit=2;ev.t=0;todo();tone(1400,.12,.07,'sawtooth',0,300);q.fx=time+2.3;say('かゆい……',1.4,'あなた');evq.unshift(['mosq',l-5])}}
   else if(ev.t>.9)evEnd()}
  if(ev.k==='boss'){ev.x=min(1,ev.x+d*.9);if(!ev.ok&&!ev.mad){const z=[zone(arm[0].a),zone(arm[1].a)],hi=ear>=0?z[1-ear]==='U':z.filter(v=>v==='U').length===1&&z.some(v=>v==='-'||v==='D');ev.sw=hi?ev.sw+d:0;if(ev.sw>.45){ev.ok=1;ev.t=0;todo();say('うん、いい返事だ',1.8,'上司');tone(880,.12,.05,'triangle');tone(1175,.2,.05,'triangle',.1)}else if(ev.t>6.5&&!ev.sw){ev.mad=1;grump++;ev.t=0;todo();say('……無視かね。ちょっといいかな',3.2,'上司');tone(180,.4,.07,'sawtooth')}}
   else if(ev.t>(ev.mad?7.2:2))evEnd()}
  if(ev.k==='phone'){ring-=d;if(ring<=0){ring=1.5;for(let i=0;i<6;i++)tone(i%2?1320:1050,.07,.05,'square',i*.09)}if(ev.t>4&&!ev.sh){ev.sh=1;say('音楽が聞こえます。踊れ、ですか？',2.6)}if(zone(q.on?q.a:0)==='-'&&ev.t>.5){ear=ev.i;q.ear=time+4.6;ev.n=0;const i=MOM.length*Math.random()|0;say(MOM[i],2.2,'母');later.push([time+2.4,()=>ear>=0&&say(MOM[(i+1)%MOM.length],2.2,'母')]);evEnd()}}
  if(ev.k==='ach'&&ev.t>1.35){if(!ev.hit){ev.hit=1;todo();for(const q of arm)if(!(q.ear>time))q.fx=time+.75,q.ac=1;boom(.6,.25,1800);shake=.5;say('はっくしょん！',1.2,'あなた')}else if(ev.t>2.4)evEnd()}}
 if(ear>=0&&time>arm[ear].ear){ear=-1;say('じゃあね、体に気をつけて',1.6,'母')}}
// ── 練習
const PR=[['両方の親指を、上へ','come',.7],['右の親指だけ、外へ','R',1.2],['両方を、外へ','slow',.9],['両方を、内側の斜め上へ','stop',1.3]],GH=[[[0,-1],[0,-1]],[[0,-1],[1,0]],[[-1,0],[1,0]],[[.72,-.72],[-.72,-.72]]];
function practice(d){const q=PR[pstep];if(!q)return;$('prs').textContent=q[0];$('prn').textContent=`${pstep+1} / 4`;pt=read()===q[1]?pt+d:0;$('prb').style.width=clamp(pt/q[2])*100+'%';
 const k=(time%1.7)/1.7,m=ss(.1,.45,k)*(1-ss(.85,1,k));for(const i of[0,1]){const g=GH[pstep][i];$('g'+i).style.transform=`translate(${g[0]*46*m}px,${g[1]*46*m}px)`;$('gw'+i).style.opacity=[...tch.values()].some(t=>t.i===i)?.0:1}
 if(pt>=q[2]){pt=0;pstep++;tone(784,.12,.06,'triangle');tone(1046,.2,.06,'triangle',.1);if(pstep===4){$('pr').classList.remove('on');say('完璧です。では、本番へ',2);try{localStorage.setItem('marshal-pr',1)}catch(e){}later.push([time+2.1,()=>{prac=0;start()}])}}}
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
function startPr(){prac=1;pstep=0;pt=0;start();Object.assign(pl,{x:-60,y:0,h:0,v:0});cmd=order='';say('合図の練習をしましょう',2.4);$('pr').classList.add('on')}
function start(){snd();grump=0;ev={};ear=-1;todo();for(const q of arm){q.fx=q.ear=q.ac=0}evq=prac?[]:PLAN[lv].map(e=>[e[0],e[1]+rnd(-2,2)]);$('pr').classList.remove('on');const s=Math.random()<.5?1:-1;Object.assign(pl,{x:-80,y:s*rnd(4.5,7+lv*.7),h:s*rnd(-.03,.04),v:4.5,z:0,st:0,p:0,a:0,k:0});cmd=order='come';que=[];hold=0;fly=0;flap=[];dodge=0;crash='';shake=0;later=[];mode='play';mt=0;cam.snap=1;tries++;last_=null;endCam=null;for(const i of['home','res'])$(i).classList.remove('on');$('hud').classList.add('on');$('fl').textContent=prac?'':`第${lv}便`;if(!prac)later.push([time+.3,()=>say(['','こちら機長。あなたの合図だけが頼りです','第2便です。虫が多いですね','第3便です。偉い方が見えています','第4便です。電波は良好です','最終便です。花粉がすごいですね'][lv],2.4)])}
function step(d){time+=d;mt+=d;for(let i=0;i<later.length;i++)if(later[i][0]<=time){const f=later.splice(i--,1)[0][1];f()}
 for(const q of arm){let t=q.on?q.t:12;if(q.fx>time)t=q.ac?178:88+sin(time*30)*5;else q.ac=0;if(q.ear>time)t=12;q.v+=((t-q.a)*150-q.v*19)*d;q.a+=q.v*d}
 if(say_.t>0&&(say_.t-=d)<=0)$('capw').classList.remove('on');shake*=exp(-d*2.2);
 if(mode==='play'&&prac){practice(d);pilot(d);plane(d);if(pl.x>-22){pl.x=-22;pl.v=min(pl.v,.0)}$('dist').textContent='練習';$('side').textContent=''}
 else if(mode==='play'){events(d);pilot(d);plane(d);hits();const n=nose(),l=STOP-n[0];$('side').textContent=fly||abs(pl.y)<.25?'':`線は${pl.y>0?'左':'右'}へ ${abs(pl.y).toFixed(1)}m`;$('dist').textContent=fly?'':l>.95?`停止線まで ${l<10?l.toFixed(1):Math.round(l)}m`:l>-.95?'停止線':`${(-l).toFixed(1)}m 行きすぎ`;
  if(mode==='play'&&!fly&&cmd==='stop'&&pl.v===0&&hold>1.2){if(l>14){if(time-hint>5){hint=time;say(`ここですか？　まだ${Math.round(l)}mあります`,3)}}else end('ok')}
  if(n[0]>PX-9||fly&&pl.x>-15)dodge=min(1,dodge+d*2.2)}
 else if(mode==='home'){pl.x=-30+sin(time*.12)*4;pl.y=0;pl.h=0;pl.v=0}
 if(ac){const n=hypot(pl.x+8-PX,pl.y,3),g=mode==='end'?.25:1,q=1/(1+n*n*.0011),t=ac.currentTime;gEng.gain.setTargetAtTime(muted?0:g*q*(fly?.75:.24+.05*pl.a),t,.1);nEng.frequency.setTargetAtTime(fly?1700:360+pl.v*60,t,.2);oW.frequency.setTargetAtTime(fly?1500:620+pl.v*70+max(0,pl.a)*120,t,.3);gW.gain.setTargetAtTime(muted?0:g*q*.02,t,.1);gM&&(gM.gain.setTargetAtTime(!muted&&ev.k==='mosq'&&!ev.hit?.022:0,t,.05),oM.frequency.setTargetAtTime(560+sin(time*5)*70,t,.05));gB.gain.setTargetAtTime(cmd==='stop'&&pl.v>.05&&pl.v<1.6&&mode==='play'?.10*q:0,t,.06)}}
// ── 人
const fu=a=>a<100?a:a<180?lerp(100,116,(a-100)/80):lerp(116,146,clamp((a-180)/45)),ff=a=>a<100?a+4:a<180?lerp(104,184,(a-100)/80):lerp(184,238,clamp((a-180)/45));
function basis(o,z,x){let y=nm(cr(z,x));x=cr(y,z);return new Float32Array([...x,0,...y,0,...z,0,...o,1])}
let man;function figure(){const oy=-2.6*dodge*dodge*(3-2*dodge),hop=sin(dodge*PI)*.35,o=[PX,oy,hop],caps=[],b=sin(time*1.6)*.004,parts=[];const W=(x,y,z)=>[o[0]-x,o[1]-y,o[2]+z];// 体は -x を向く
 parts.push([O.body,TR(o[0],o[1],o[2]+b,PI,0,(arm[0].a-arm[1].a)*.00035)]);
 for(let i=0;i<2;i++){const s=i?-1:1,q=arm[i],S=W(-.012,s*.178,1.405+b),dir=(a,f)=>nm([-f,-s*sin(a*D),-cos(a*D)]);let u=dir(fu(q.a),.10),f=dir(ff(q.a),.20),E=S.map((v,k)=>v+u[k]*.285),H=E.map((v,k)=>v+f[k]*.30),Z=E.map((v,k)=>v+f[k]*.82);if(ear===i){u=nm([-.42,-s*.72,-.55]);f=nm([.30,s*.62,.80]);E=S.map((v,k)=>v+u[k]*.285);H=E.map((v,k)=>v+f[k]*.30);Z=H;parts.push([O.phone,basis(H.map((v,k)=>v+[0,s*.02,.03][k]),nm([.1,s*.12,1]),[0,s,0])])}q.H=H;parts.push([O.up,basis(S,u,[-1,0,0])],[O.fo,basis(E,f,[-1,0,0])],[ear===i?null:O.wand,basis(E,f,[-1,0,0]),1]);caps.push([S,.07],[E,.055],[E,.055],[H,.045],[H,.02],[Z,.02])}
 extra(parts,caps);
 man={parts:parts.filter(p=>p[0]),o,caps:[[W(-.02,.155,.05),.06],[W(0,.1,.88),.095],[W(-.02,-.155,.05),.06],[W(0,-.1,.88),.095],[W(-.005,0,1.0),.16],[W(-.01,0,1.36),.17],[W(.01,0,1.62),.1],[W(.01,0,1.72),.135],...caps]};const c=new Float32Array(112).fill(0);for(let i=0;i<28;i++){c[i*4+2]=-90-i;c[i*4+3]=.001}man.caps.forEach(([p,r],i)=>{c.set(p,i*4);c[i*4+3]=r});man.c=c}
function extra(parts,caps){if(ev.k==='boss'){const f=ev.from,k=ss(0,1,ev.x),m=ev.mad?ss(0,.9,ev.t):0,out=ev.ok?ss(.6,2,ev.t):ev.mad?ss(6,7.2,ev.t):0,x=lerp(PX-2.6,PX+2.35,m),y=lerp(lerp(5.2*f,1.75*f,k),.12*f,m)+out*5*f,wk=(ev.x<1||m>0&&m<1||out>0&&out<1)?abs(sin(time*8))*.035:0,h=atan2(m>.5?0:0-y,(m>.5?PX+5:PX)-x)+out*0;parts.push([O.boss,TR(x,y,wk,h)]);
  for(let i=0;i<2;i++){const s=i?-1:1,wv=!ev.mad&&!out&&i===(f>0?0:1)*1,c=cos(h),n=sin(h),w=(a,b,z)=>[x+c*a-n*b,y+n*a+c*b,wk+z],S=w(-.012,s*.178,1.405),v=(a,b,z)=>nm([c*a-n*b,n*a+c*b,z]),A=(60+sin(time*11)*24)*D;let u=v(.12,s*.2,-1),g=v(.25,s*.05,-1);if(wv){u=v(.1,s*.95,.25);g=v(.1,s*cos(A)*.9,sin(A)+.3)}if(ev.mad){u=v(.2,s*.85,-.7);g=v(.2,-s*.75,-.55)}const E=S.map((p,k)=>p+u[k]*.285);parts.push([O.bup,basis(S,u,v(1,0,0))],[O.bfo,basis(E,g,v(1,0,0))])}
  caps.push([[x,y,.1],.1],[[x,y,.9],.13],[[x,y,1.0],.17],[[x,y,1.36],.18],[[x,y,1.6],.1],[[x,y,1.68],.11])}
 if(ev.k==='mosq'){const H=arm[ev.i].H||[PX,0,1.7],T=[H[0]+.16,H[1],H[2]+.02],q=time;let p;if(!ev.land){const k=ss(0,1,ev.t/.8);p=[lerp(ev.p[0],T[0]+.1,k)+sin(q*9)*.12*(1-k*.6),lerp(ev.p[1],T[1],k)+sin(q*7.3)*.25*(1-k),lerp(ev.p[2],T[2]+.1,k)+cos(q*8.1)*.15*(1-k*.6)]}else if(!ev.hit)p=[T[0]+sin(q*23)*.012,T[1]+sin(q*17)*.01,T[2]];else p=ev.hit===1?[T[0]+ev.t*1.2,T[1]+ev.t*2.2*ev.from,max(.04,1.7-ev.t*ev.t*3)]:[T[0]+ev.t*1.3,T[1]+ev.t*1.5,T[2]+ev.t*1.4];
  const z=2.4,M=TR(p[0],p[1],p[2],PI-.6*ev.from+(ev.hit===1?q*20:0),.25,sin(q*31)*.12);for(let i=0;i<12;i++)if(i%4<3)M[i]*=z;parts.push([O.mosq,M])}
 if(ev.k==='phone'){const S=ev.i?-1:1,j=sin(time*60)*.012;const M=TR(PX+.17,-.15*S+j,.98+abs(j),0,.05,sin(time*50)*.1);for(let i=0;i<12;i++)if(i%4<3)M[i]*=1.5;parts.push([O.phone,M,2])}}
function camera(d=0){const pt=cv.width<cv.height;let e,at_;
 if((mode==='crash'||mode==='end')&&crash||mode==='end'&&fly){const k=crash==='hangar'||crash==='wall'?[[18,-27,2.4],[58,3,9.5]]:crash==='wing'?(w=>[[w[0]+19,w[1]-9,2.0],[w[0],w[1]+1,6.2]])(at(-10.5,28)):crash==='truck'?[[pl.x+32,pl.y-14*Math.sign(pl.y||1),2.2],[pl.x+4,pl.y,3.4]]:[[PX+5,0,2.2],[PX,0,3]];e=k[0];at_=k[1]}
 else if(mode==='end'&&nose()[0]>PX-9){e=[PX+7,pl.y-27,2.4];at_=[pl.x+6,pl.y,4.2]}
 else if(mode==='end'){const a=.5+min(1,mt*.4)*.25;e=[PX+3.8*cos(a)+1.4,-5.2*sin(a),2.0];at_=[pl.x+16,pl.y,3.4]}
 else{const c=clamp((nose()[0]-0)/22);e=[PX+(pt?5.3:4.4),dodge*-1.3,2.15-.25*c];at_=[min(PX-14,max(-20,pl.x+20)),lerp(pl.y*.5,-1.2*dodge,dodge),lerp(pt?2.5:2.2,4.2,c)];if(dodge>0){at_=[lerp(at_[0],PX-16,dodge),at_[1],lerp(at_[2],5.2,dodge)]}if(fly&&pl.x>PX-22){const k=clamp((pl.x-PX+22)/46);at_=[lerp(PX-16,PX+6-30*cos(k*PI),1),0,5+pl.z*.9+8*sin(k*PI)]}}
 const k=cam.snap||d<0?1:1-exp(-d*(mode==='end'&&!crash?1.6:4));cam.snap=0;for(let i=0;i<3;i++)cam.e[i]+=(e[i]-cam.e[i])*k;const f=nm(at_.map((v,i)=>v-e[i]));for(let i=0;i<3;i++)cam.f[i]+=(f[i]-cam.f[i])*k;const s=shake*.05,q=time;return{e:[cam.e[0],cam.e[1]+sin(q*1.1)*.006+sin(q*47)*s,cam.e[2]+sin(q*1.7)*.005+sin(q*59)*s],f:nm([cam.f[0],cam.f[1]+sin(q*.7)*.003+sin(q*53)*s*.5,cam.f[2]+sin(q*.9)*.003]),r:sin(q*41)*s*.4,fov:crash&&mode!=='play'?(pt?74:52):pt?64:46}}
let dpr=min(2,devicePixelRatio||1);function size(){const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
const UN={tEnv:0,tLm:1,tLms:2,tSh:3,tF:4,tFr:5,tW:6,tT:7,tA:8,tC:4,tN:5,tG:6,tOc:7,tS:4};
function use(p,C){gl.useProgram(p);const u=p.u;gl.uniform3fv(u.uSun,J.sd);gl.uniform3fv(u.uSunE,J.sunE);gl.uniform3fv(u.uCam,C.e);gl.uniform1f(u.uExp,1.06);gl.uniform1f(u.uT,time);gl.uniform2f(u.uRes,cv.width,cv.height);gl.uniform3f(u.uFog,.44,.52,.62);gl.uniform4f(u.uKo,man.o[0],man.o[1],0,0);u['uCa[0]']&&gl.uniform4fv(u['uCa[0]'],man.c);gl.uniformMatrix4fv(u.uShM,false,shM);for(const k in UN)if(u[k])gl.uniform1i(u[k],UN[k])}
const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
function dr(p,m,M){gl.uniform4fv(p.u.uQ,m.q);gl.uniformMatrix4fv(p.u.uM,false,M);gl.bindVertexArray(m.o);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}
function shadows(M){const s=J.sd,c=[pl.x+cos(pl.h),pl.y+sin(pl.h),3+pl.z],E=c.map((v,i)=>v+s[i]*90),L=look(E,s.map(v=>-v)),r=37,n=10,fa=175,P=new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(fa-n),0,0,0,-(fa+n)/(fa-n),1]);shM=mul(P,L.V);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);bind(3,null);gl.viewport(0,0,SH,SH);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);gl.useProgram(PD);gl.uniformMatrix4fv(PD.u.uVP,false,shM);dr(PD,O.plane,M);gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
function render(d=0){size();const as=cv.width/cv.height;figure();const C=free||camera(d),L=look(C.e,C.f,C.r||0),ty=Math.tan((C.fov||55)*PI/360),VP=mul(persp(ty,as,.15,2600),L.V),PMx=TR(pl.x,pl.y,pl.z,pl.h,pl.p,0);shadows(PMx);
 gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.CULL_FACE);bind(0,T.env);bind(1,T.lm);bind(2,T.lms);bind(3,shT);
 bind(4,T.fus);bind(5,T.fusr);bind(6,T.wing);bind(7,T.fin);bind(8,T.atlas);use(PM,C);const u=PM.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uK,1);gl.uniform1f(u.uDyn,0);for(const[m,M,g]of man.parts){g===2?gl.uniform3f(u.uEm,.25,.5+.4*sin(time*18),1.1):gl.uniform3f(u.uEm,g?1.5:0,g?.34:0,g?.05:0);dr(PM,m,M)}gl.uniform3f(u.uEm,0,0,0);gl.uniform1f(u.uK,0);dr(PM,O.near,ID);gl.uniform1f(u.uDyn,1);dr(PM,O.plane,PMx);gl.uniform1f(u.uDyn,0);dr(PM,O.plane,TR(0,68,0));dr(PM,O.far,ID);
 bind(4,T.conc);bind(5,T.concn);bind(6,T.grass);bind(7,T.occ);use(PG,C);gl.uniform4f(PG.u.uPl,pl.z>8?1e4:pl.x,pl.y,cos(pl.h),sin(pl.h));gl.uniformMatrix4fv(PG.u.uVP,false,VP);gl.bindVertexArray(gv);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 bind(4,T.sky);use(PK,C);gl.uniformMatrix4fv(PK.u.uIV,false,L.I);gl.uniform2f(PK.u.uTan,ty*as,ty);gl.depthFunc(gl.LEQUAL);gl.drawArrays(gl.TRIANGLES,0,3);
 // 機体のライト
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.useProgram(PL);gl.uniformMatrix4fv(PL.u.uVP,false,VP);gl.uniform1f(PL.u.uS,cv.height/ty);const P=[];for(const[x,y,z]of[[20.75,.2,1.9],[20.75,-.2,1.9],[9.7,3.3,3.72],[9.7,-3.3,3.72]]){const q=at(x,y);const v=[C.e[0]-q[0],C.e[1]-q[1],C.e[2]-z-pl.z],l=hypot(...v);P.push(q[0]+v[0]/l*.5,q[1]+v[1]/l*.5,z+pl.z+v[2]/l*.5,max(0,(v[0]*cos(pl.h)+v[1]*sin(pl.h))/l)**6)}gl.uniform4fv(PL.u['uP[0]'],P);gl.drawArrays(gl.POINTS,0,4);gl.depthMask(true);gl.disable(gl.BLEND);gl.depthFunc(gl.LESS)}
const VL=`#version 300 es
uniform mat4 uVP;uniform float uS;uniform vec4 uP[4];out float I;void main(){vec4 p=uP[gl_VertexID];I=p.w;gl_Position=uVP*vec4(p.xyz,1);gl_PointSize=min(240.,uS*(1.1/gl_Position.w+.012));}`,FL=`#version 300 es
precision highp float;in float I;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q);float a=exp(-d*d*42.)*1.3+exp(-d*5.)*.33*(1.-d);o=vec4(vec3(1.,.95,.84)*max(a,0.)*I*smoothstep(1.,.7,d),1);}`;
function shInit(){shT=gl.createTexture();bind(3,shT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SH,SH);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
// ── 操作：左の親指＝左手、右の親指＝右手
const R=50,tch=new Map();function mv(q,x,y){let a=x-q.x,b=y-q.y;const l=hypot(a,b);if(l>R){q.x+=a*(1-R/l);q.y+=b*(1-R/l);a*=R/l;b*=R/l}q.el.style.left=q.x+'px';q.el.style.top=q.y+'px';q.el.firstElementChild.style.transform=`translate(${a}px,${b}px)`;
 if(l>R*.36){let t=atan2(q.i?a:-a,b)/D;if(t<-95)t+=360;else if(t<0)t=0;arm[q.i].t=min(226,max(8,t))}arm[q.i].on=1}
addEventListener('pointerdown',e=>{if(mode!=='play'||e.target.closest('button'))return;let i=e.clientX>innerWidth/2?1:0;if([...tch.values()].some(q=>q.i===i))return;const q={i,x:e.clientX,y:e.clientY,el:$('s'+i)};q.el.classList.add('on');tch.set(e.pointerId,q);arm[i].t=max(arm[i].a,30);mv(q,q.x,q.y)});
addEventListener('pointermove',e=>{const q=tch.get(e.pointerId);q&&mv(q,e.clientX,e.clientY)});const up=e=>{const q=tch.get(e.pointerId);if(q){tch.delete(e.pointerId);q.el.classList.remove('on');arm[q.i].on=0}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
const K={},key=()=>{for(const[i,u,dn,o,n]of[[0,'KeyW','KeyS','KeyA','KeyD'],[1,'ArrowUp','ArrowDown','ArrowRight','ArrowLeft']]){if([...tch.values()].some(q=>q.i===i))continue;const x=(K[o]?1:0)-(K[n]?1:0),y=(K[dn]?1:0)-(K[u]?1:0);arm[i].on=x||y?1:0;if(x||y){let t=atan2(x,y)/D;if(t<-95)t+=360;arm[i].t=min(226,max(8,t))}}};
addEventListener('keydown',e=>{K[e.code]=1;if(/^(Arrow|Space)/.test(e.code))e.preventDefault();if(mode==='play')key()});addEventListener('keyup',e=>{K[e.code]=0;key()});addEventListener('blur',()=>{for(const k in K)K[k]=0;key()});document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
$('go').onclick=()=>{if(mode!=='home')return;let p=0;try{p=localStorage.getItem('marshal-pr')}catch(e){}lv=1;sum=fails=0;p?start():startPr()};$('ct').onclick=()=>{if(mode==='home'){lv=best;sum=fails=0;start()}};$('pb').onclick=()=>{if(mode==='home')startPr()};$('re').onclick=()=>{if(mode!=='end')return;if(passed){if(lv===5){lv=1;sum=fails=0}else lv++}start()};$('skp').onclick=()=>{if(prac){try{localStorage.setItem('marshal-pr',1)}catch(e){}prac=0;start()}};$('mu').onclick=()=>{muted^=1;$('mu').textContent=muted?'音 切':'音 入'};
$('cp').onclick=async()=>{let ok=0;try{await navigator.clipboard.writeText(cpT());ok=1}catch(e){const t=document.createElement('textarea');t.value=cpT();document.body.append(t);t.select();try{ok=document.execCommand('copy')}catch(_){}t.remove()}$('cp').textContent=ok?'コピーした':'コピーできません';setTimeout(()=>$('cp').textContent='結果をコピー',1600)};
let lost=0;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=1;$('load').style.opacity=1;die('表示が止まりました。ページを再読み込みしてください')});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
let last=0,fc=0,ft=0,low=0;function loop(t){if(lost)return;requestAnimationFrame(loop);if(window.__stop)return;const raw=t-last,d=min(.05,raw/1000||.016);last=t;step(d);render(d);fc++;ft+=raw;if(ft>1000){const f=Math.round(fc*1000/ft);window.__fps=f;if(f<48&&time>3){if(++low>1&&dpr>1.05){dpr=max(1,dpr*.82);low=0}}else low=0;fc=ft=0}}
(async()=>{try{const p=[prog(VS,FS),prog(VG,FG),prog(VK,FK),prog(VD,FD),prog(VL,FL)],B={};await Promise.all(FILES.map(async f=>B[f.split('.')[0]]=await get(f)));
 const h=new Uint8Array(await B.scene.slice(0,2).arrayBuffer()),bf=h[0]===31&&h[1]===139?await new Response(B.scene.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await B.scene.arrayBuffer();
 const jl=new DataView(bf).getUint32(0,true);J=JSON.parse(new TextDecoder().decode(new Uint8Array(bf,4,jl)));const base=bf.slice(4+jl);for(const k of['plane','near','far','body','up','fo','wand','boss','bup','bfo','mosq','phone']){O[k]=mesh(unpack(base,J[k]),J[k]);await 0}col=new Uint8Array(base,J.col,J.res*J.res);
 const o={fus:{rep:3,an:8},fusr:{rep:3,an:4,r8:1},wing:{an:8},fin:{an:4},atlas:{an:4},sky:{rep:1,mip:0},env:{rep:1,mip:0},lm:{mip:1},lms:{mip:1,r8:1},occ:{mip:1,r8:1},conc:{rep:2,an:8},concn:{rep:2,an:8},grass:{rep:2,an:4}};for(const k in o)T[k]=await tex(B[k],o[k]);
 gv=gl.createVertexArray();gl.bindVertexArray(gv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());const g=2200;gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-g,-g,0,g,-g,0,-g,g,0,g,g,0]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
 [PM,PG,PK,PD,PL]=p.map(done);shInit();try{best=min(5,+localStorage.getItem('marshal-lv')||1)}catch(e){}$('ct').hidden=best<2;$('ct').textContent=`第${best}便から`;mode='home';step(.001);render(-1);$('load').style.opacity=0;$('home').classList.add('on');$('mu').hidden=false;last=performance.now();requestAnimationFrame(loop);if(location.hash==='#test')window.__r={pl,cam,arm,step,render,start,read,nose,evGo,set lv(v){lv=v},get lv(){return lv},get ev(){return ev},get ear(){return ear},get pstep(){return prac?pstep:-1},get passed(){return passed},set free(v){free=v},get s(){return{mode,cmd,order,pose,hold,fly,crash,time,say:say_.s,dodge}},gl};window.__ready=1}catch(e){console.error(e);die('読み込めませんでした。再読み込みしてください')}})();
})();
