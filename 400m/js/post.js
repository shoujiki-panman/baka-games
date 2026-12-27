// 仕上げ：光のにじみ・色・レンズ・照準線
import * as THREE from '../three.module.min.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
export class Post {
  constructor(r) { this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.mips = [];
    const S = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;' + fs, uniforms: un, depthTest: false, depthWrite: false });
    this.down = S('uniform sampler2D t;uniform vec2 px;uniform float f;void main(){vec3 c=vec3(0.0);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=texture2D(t,u+vec2(float(i),float(j))*px).rgb;if(f>.5){if(!(s.r<1e5&&s.g<1e5&&s.b<1e5&&s.r>=0.0))s=vec3(0.0);s=min(s,vec3(24.0));float l=max(s.r,max(s.g,s.b));s*=smoothstep(1.35,3.2,l);}c+=s*(i==0?2.0:1.0)*(j==0?2.0:1.0);}gl_FragColor=vec4(c/16.0,1.0);}', { t: { value: null }, px: { value: new THREE.Vector2() }, f: { value: 0 } });
    this.up = S('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.0);c+=texture2D(t,u+px*vec2(-1.0,-1.0)).rgb+texture2D(t,u+px*vec2(1.0,-1.0)).rgb+texture2D(t,u+px*vec2(-1.0,1.0)).rgb+texture2D(t,u+px).rgb+4.0*texture2D(t,u).rgb;gl_FragColor=vec4(c/8.0*.86,1.0);}', { t: { value: null }, px: { value: new THREE.Vector2() } }); this.up.blending = THREE.AdditiveBlending; this.up.transparent = true;
    this.fin = S(`uniform sampler2D t,b;uniform vec2 res;uniform float scope,T,expo,black,hurt,flash,dust,zoom,focus,shake;uniform vec3 tint;uniform float sat;uniform vec2 ecl;uniform vec2 lens;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081; x=a/b; x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x; return clamp(x,0.0,1.0);}
    void main(){ vec2 a=vec2(res.x/res.y,1.0); vec2 q=(u-.5)*a; float asp=min(a.x,1.0); vec2 uv=u; float r=length(q/ max(min(a.x,1.0),.5));
      if(scope>.0){ float z=min(zoom,12.0); vec2 hz=vec2(vn(u*a*vec2(26.0,46.0)+vec2(T*1.1,-T*2.6)),vn(u*a*vec2(30.0,52.0)+vec2(9.0-T*.8,-T*3.0)))-.5; uv+=hz*vec2(.0011,.0016)*scope*smoothstep(3.0,14.0,zoom)*(.6+.8*u.y); float rm=length(a*.5)/max(min(a.x,1.0),.5); uv+=(uv-.5)*(r*r-rm*rm-.25)*.026*scope; }
      vec2 dr=(uv-.5)*(.0007+.0034*scope*r*r); vec3 c;
      float bl=scope*smoothstep(.62,1.05,r)*3.2+(1.0-focus)*5.0; 
      if(bl>.05){ c=vec3(0.0); float w=0.0; for(int i=0;i<10;i++){float k=float(i)*2.39996; vec2 o=vec2(cos(k),sin(k))*sqrt((float(i)+.5)/10.0)*bl/res*1.6; c+=vec3(texture2D(t,uv+o-dr).r,texture2D(t,uv+o).g,texture2D(t,uv+o+dr).b);w+=1.0;} c/=w; }
      else { c=vec3(texture2D(t,uv-dr).r,texture2D(t,uv).g,texture2D(t,uv+dr).b); vec2 px=1.0/res; vec3 n=(texture2D(t,uv+vec2(px.x,0.0)).rgb+texture2D(t,uv-vec2(px.x,0.0)).rgb+texture2D(t,uv+vec2(0.0,px.y)).rgb+texture2D(t,uv-vec2(0.0,px.y)).rgb)*.25; vec3 sh=c+(c-n)*.42; c=clamp(sh,min(c,n)*.7,max(c,n)*1.35); }
      c+=texture2D(b,uv).rgb*.17; c+=vec3(1.0,.85,.6)*flash;
      c*=expo*tint; c=mix(c,c*vec3(1.02,1.0,.955),.7); c=aces(c*1.18); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.06*sat); c=pow(c,vec3(1.0/2.2)); c=mix(c,c*c*(3.0-2.0*c),.22);
      float vg=mix(1.0-.26*smoothstep(.45,1.15,length(q)/ (.5*length(a))*1.0),1.0-smoothstep(.60,1.02,length((q-ecl)/a)*1.42*.92)*.74,scope); c*=vg;
      if(scope>.5){ vec2 p=q*res.y; vec2 ap=abs(p); float R=min(res.x,res.y); float ln=R*.40; float w=max(.35,res.y/2400.0); float d=0.0; float th=res.y/900.0;
        float hx=smoothstep(w+.8,w-.2,ap.y)*step(ap.x,R*.62), vx=smoothstep(w+.8,w-.2,ap.x)*step(ap.y,ln); float gap=smoothstep(3.0*th,5.0*th,max(ap.x,ap.y)); d=max(hx,vx)*gap*.62;
        d=max(d,smoothstep(1.1*th+.7,1.1*th-.2,ap.y)*.82*step(R*.36,ap.x)*step(ap.x,R*.62)); d=max(d,smoothstep(1.1*th+.7,1.1*th-.2,ap.x)*.82*step(ln*.74,-p.y)*step(-p.y,ln));
        float tk=R*.40/9.0*lens.x; float mx=abs(mod(ap.x+tk*.5,tk)-tk*.5),my=abs(mod(ap.y+tk*.5,tk)-tk*.5); float ix=floor(ap.x/tk+.5),iy=floor(ap.y/tk+.5); d=max(d,smoothstep(w+.7,w-.2,mx)*step(ap.y,(mod(ix,2.0)<.5?5.0:2.8)*th)*step(.5,ix)*step(ap.x,R*.36)*.8); d=max(d,smoothstep(w+.7,w-.2,my)*step(ap.x,(mod(iy,2.0)<.5?5.0:2.8)*th)*step(.5,iy)*step(ap.y,ln*.74)*.8);
        c=mix(c,vec3(.035,.032,.03),d*scope); float dot_=smoothstep(1.9*th+.6,1.9*th-.6,length(p)); c=mix(c,vec3(1.0,.16,.08),dot_*.95*scope); }
      c=mix(c,c*vec3(.62,.16,.12)+vec3(.05,0.0,0.0),hurt*.85*smoothstep(.45,1.05,length(q/a)*1.42)); c+= (h(u*res+fract(T)*91.7)-.5)*.026; c*=1.0-black; gl_FragColor=vec4(c,1.0); }`,
      Object.fromEntries(['t', 'b'].map(k => [k, { value: null }]).concat(['scope', 'T', 'black', 'hurt', 'flash', 'dust', 'shake'].map(k => [k, { value: 0 }]), [['ecl', { value: new THREE.Vector2() }], ['tint', { value: new THREE.Vector3(1, 1, 1) }], ['sat', { value: 1 }], ['expo', { value: 1.10 }], ['zoom', { value: 1 }], ['focus', { value: 1 }], ['res', { value: new THREE.Vector2() }], ['lens', { value: new THREE.Vector2(1, 1) }]])));
  }
  size(w, h, ms) { this.w = w; this.h = h; this.rt?.dispose(); this.mips.forEach(m => m.dispose()); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: ms, depthBuffer: true }); this.mips = []; let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); } this.fin.uniforms.res.value.set(w, h); }
  pass(m, rt, clear = true) { this.q.material = m; this.r.setRenderTarget(rt); this.r.autoClear = clear; this.r.render(this.sc, this.cam); }
  render(scene, cam) { const r = this.r; r.autoClear = true; r.setRenderTarget(this.rt); r.render(scene, cam); let src = this.rt; const M = this.mips; const sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    for (let i = 0; i < M.length; i++) { this.down.uniforms.t.value = src.texture; this.down.uniforms.px.value.set(1 / src.width, 1 / src.height); this.down.uniforms.f.value = i ? 0 : 1; this.pass(this.down, M[i]); src = M[i]; }
    for (let i = M.length - 1; i > 0; i--) { this.up.uniforms.t.value = M[i].texture; this.up.uniforms.px.value.set(1 / M[i].width, 1 / M[i].height); this.pass(this.up, M[i - 1], false); }
    this.fin.uniforms.t.value = this.rt.texture; this.fin.uniforms.b.value = M[0].texture; this.pass(this.fin, null); r.autoClear = true; r.shadowMap.autoUpdate = sa; }
}
