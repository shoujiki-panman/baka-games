// メッシュの読み込みと、汚れ・錆・砂ぼこりのついた素材
import * as THREE from '../three.module.min.js'; import { buf } from './pack.js?v=17';
export const SUN = new THREE.Vector3(-0.78, 0.50, 0.38).normalize();
export const G = { grunge: { value: null }, time: { value: 0 }, fogK: { value: 1 } };

export async function loadMesh(url) {
  const b = buf(url); const u = new Uint32Array(b, 0, 4), f = new Float32Array(b, 16, 6);
  const n = u[1], ni = u[2], wide = u[3], hs = 40, dv = new DataView(b);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), ad = new Uint8Array(n * 4);
  const u8 = new Uint8Array(b), i8 = new Int8Array(b);
  for (let i = 0; i < n; i++) { const p = hs + i * 12;
    const x = f[0] + dv.getUint16(p, true) / 65535 * f[3], y = f[1] + dv.getUint16(p + 2, true) / 65535 * f[4], z = f[2] + dv.getUint16(p + 4, true) / 65535 * f[5];
    pos[i * 3] = x; pos[i * 3 + 1] = z; pos[i * 3 + 2] = -y;
    nor[i * 4] = i8[p + 8]; nor[i * 4 + 1] = i8[p + 10]; nor[i * 4 + 2] = -i8[p + 9];
    ad[i * 4] = u8[p + 6]; ad[i * 4 + 1] = u8[p + 7]; ad[i * 4 + 3] = u8[p + 11]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aD', new THREE.BufferAttribute(ad, 4, true));
  const off = hs + n * 12; g.setIndex(new THREE.BufferAttribute(wide ? new Uint32Array(b.slice(off, off + ni * 4)) : new Uint16Array(b.slice(off, off + ni * 2)), 1));
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}

// 空気遠近（霞）。three.js の fog を差し替える
THREE.ShaderChunk.fog_pars_vertex = `varying vec3 vFogW;`;
THREE.ShaderChunk.fog_vertex = `vec4 fogW=vec4(transformed,1.0);
#ifdef USE_BATCHING
fogW=batchingMatrix*fogW;
#endif
#ifdef USE_INSTANCING
fogW=instanceMatrix*fogW;
#endif
vFogW=(modelMatrix*fogW).xyz;`;
export const HAZE = `
vec3 hazeCol(vec3 rd){ float s=max(dot(rd,normalize(vec3(-0.78,0.50,0.38))),0.0); return mix(vec3(0.60,0.655,0.73),vec3(0.93,0.80,0.62),0.30+0.55*s*s)*0.92; }
vec3 applyHaze(vec3 c,vec3 wp,vec3 cam){ vec3 d=wp-cam; float L=length(d); vec3 rd=d/max(L,1e-3); float h0=max(cam.y,0.0),h1=max(wp.y,0.0); float H=140.0; float dh=(h1-h0)/H; float avg=abs(dh)<1e-3?exp(-h0/H):(exp(-h0/H)-exp(-h1/H))/dh; float od=L*avg*0.000185; vec3 t=exp(-od*vec3(0.88,1.0,1.18)); return c*t+hazeCol(rd)*(1.0-t); }`;
THREE.ShaderChunk.fog_pars_fragment = `varying vec3 vFogW;\n` + HAZE;
THREE.ShaderChunk.fog_fragment = `gl_FragColor.rgb=applyHaze(gl_FragColor.rgb,vFogW,cameraPosition);`;

THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replaceAll('shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0', 'shadowCoord.x >= 0.004 && shadowCoord.x <= 0.996 && shadowCoord.y >= 0.004 && shadowCoord.y <= 0.996 && shadowCoord.z > 0.0');
// 材質表: 色, 粗さ, 金属, 錆びやすさ, 砂のつきやすさ
const M = [
  /*PAINT*/[[.5, .5, .5], .46, .0, 1, 1], /*STEEL*/[[.085, .08, .075], .62, .55, .75, .9], /*CHROME*/[[.55, .54, .52], .34, .85, .55, .6], /*RUBBER*/[[.028, .027, .026], .92, 0, 0, 1.25],
  /*RIM*/[[.36, .34, .30], .55, .45, .85, 1.0], /*GLASS*/[[.03, .035, .035], .08, 0, 0, .8], /*LENS*/[[.62, .62, .58], .16, .1, 0, .7], /*ORANGE*/[[.62, .20, .02], .25, 0, 0, .7],
  /*RED*/[[.36, .02, .015], .25, 0, 0, .7], /*SEAT*/[[.20, .12, .075], .82, 0, 0, .8], /*CANVAS*/[[.215, .20, .125], .94, 0, 0, .8], /*WOOD*/[[.27, .20, .135], .86, 0, 0, .8],
  /*ROPE*/[[.42, .33, .20], .95, 0, 0, .5], /*DRUM*/[[.34, .055, .03], .5, .0, .9, .9], /*PLASTIC*/[[.035, .035, .035], .72, 0, 0, 1], /*JERRY*/[[.12, .135, .07], .55, 0, .6, .9],
  /*TANK*/[[.52, .50, .44], .48, .0, .8, 1], /*RUST*/[[.23, .10, .045], .9, 0, 1, .7], /*SKIN*/[[.42, .26, .18], .55, 0, 0, .25], /*GUN*/[[.055, .055, .058], .42, .75, .25, .6]];
const lut = `const vec3 MB[${M.length}]=vec3[](${M.map(m => `vec3(${m[0].map(v => v.toFixed(3)).join()})`).join()});const vec4 MP[${M.length}]=vec4[](${M.map(m => `vec4(${m.slice(1).map(v => (+v).toFixed(3)).join()})`).join()});`;

export function weathered({ paint = 0x8a7f6a, rust = .5, dust = .55, seed = 0, burn = 0, glass = false, hits = 0, ...rest } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, envMapIntensity: 1, ...rest });
  const U = m.userData.U = { uPaint: { value: new THREE.Color(paint) }, uW: { value: new THREE.Vector4(rust, dust, seed, burn) } }; if (hits) U.uH = { value: Array.from({ length: hits }, () => new THREE.Vector4(0, -99, 0, 0)) };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uG: G.grunge });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aD;varying vec3 vOP;varying vec3 vON;varying vec2 vAW;flat varying float vMat;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvOP=position;vON=normal;vAW=aD.xy;vMat=aD.w*255.0;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOP;varying vec3 vON;varying vec2 vAW;flat varying float vMat;uniform sampler2D uG;uniform vec3 uPaint;uniform vec4 uW;${lut}
      vec3 tri(vec3 p,vec3 w){return texture2D(uG,p.zy).rgb*w.x+texture2D(uG,p.xz).rgb*w.y+texture2D(uG,p.xy).rgb*w.z;} float gAO,gRough,gMetal,gH;${hits ? `uniform vec4 uH[${hits}];float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}` : ''}`)
      .replace('#include <color_fragment>', `
      int mi=int(vMat+.5); vec3 nn=normalize(vON); vec3 w3=pow(abs(nn),vec3(4.0)); w3/=(w3.x+w3.y+w3.z);
      vec3 sp=vOP+vec3(uW.z*3.7,uW.z*1.3,uW.z*2.1); vec3 g1=tri(sp*.42,w3),g2=tri(sp*1.7+.37,w3),g3=tri(sp*vec3(3.1,.33,3.1),w3);
      vec4 mp=MP[mi]; vec3 base=mi==0?uPaint:MB[mi]; float ao=clamp(vAW.x,.02,1.0); float edge=(vAW.y-.5)*2.0;
      float wearE=smoothstep(.10,.55,edge);
      base*=mix(.80,1.12,g1.r)*mix(.92,1.06,g2.g); if(mi==0||mi==16)base=mix(base,base*vec3(1.16,1.12,1.04)+.035,smoothstep(.35,1.0,nn.y)*.65);
      float low=1.0-smoothstep(.35,1.0,vOP.y);
      float rn=g1.b*.50+g2.r*.30+g3.r*.20+wearE*.20+(1.0-ao)*.13+low*.10-.05;
      float th=1.02-uW.x*mp.z*.62; float R=smoothstep(th,th+.07,rn)*step(.01,mp.z); float ring=smoothstep(th-.055,th,rn)*(1.0-R)*step(.01,mp.z);
      vec3 rustC=mix(vec3(.115,.042,.016),vec3(.36,.155,.052),g2.b*.7+g2.g*.3)*mix(.7,1.15,g1.r);
      base=mix(base,base*.62+vec3(.10,.075,.05),ring*.55); base=mix(base,rustC,R);
      float streak=smoothstep(.62,.95,g3.r)*.35*uW.x*mp.z; base=mix(base,rustC*1.2,streak*(1.0-R));
      gRough=mix(mp.x+(g2.g-.5)*.16,.93,max(R,ring*.5)); gMetal=mix(mp.y,0.0,max(R,.0));
      float chip=wearE*smoothstep(.55,.8,g2.g)*(1.0-R); if(mi==0||mi==13||mi==15||mi==16){base=mix(base,vec3(.20,.17,.15),chip*.7);}
      vec3 dustC=vec3(.52,.385,.235)*mix(.85,1.1,g2.r);
      float dA=smoothstep(.15,.95,nn.y)*.55+low*.62+(1.0-ao)*.30+(g1.r-.5)*.42+(g3.b-.5)*.25; float D=clamp(smoothstep(.30,1.15,dA)*uW.y*1.45*mp.w,0.0,.93);
      base=mix(base,dustC,D); gRough=mix(gRough,.96,D); gMetal*=1.0-D;
      float bn=uW.w*smoothstep(.0,.6,g1.b*.5+g2.r*.5+uW.w*.8-.35); base=mix(base,mix(vec3(.012,.011,.010),vec3(.10,.075,.06),smoothstep(.62,.9,g2.g)),bn); gRough=mix(gRough,.95,bn); gMetal*=1.0-bn*.8;
      gAO=ao; gH=(g2.g*.35+g1.b*.25)*mix(1.0,1.8,R)*(1.0-D*.5)+R*-.10;
      ${hits && !glass ? `for(int i=0;i<${hits};i++){vec4 H=uH[i];if(H.w<=0.0)continue;float d=distance(vOP,H.xyz)/H.w;if(d>.20)continue;float j=tri(vOP*4.1+H.xyz,w3).r+tri(vOP*9.3,w3).b-1.0;float e=d+j*.030;float fl=1.0-smoothstep(.040,.066,e),ho=1.0-smoothstep(.017,.028,e),de=1.0-smoothstep(.03,.15,d);base*=1.0-de*.30;base=mix(base,H.w>2.0?vec3(.50,.36,.22):vec3(.42,.40,.37),fl*(H.w>2.0?.8:.92));gRough=mix(gRough,.42,fl*(H.w>2.0?0.0:1.0));gMetal=mix(gMetal,.75,fl*(H.w>2.0?0.0:1.0));base=mix(base,H.w>2.0?vec3(.09,.06,.04):vec3(.008),ho);gMetal*=1.0-ho;gRough=mix(gRough,1.0,ho);}` : ''}diffuseColor.rgb=base;${glass ? 'diffuseColor.a=clamp(.42+D*.55+(g3.r-.5)*.2,.3,.96);' : ''}${glass && hits ? `
      for(int i=0;i<${hits};i++){vec4 H=uH[i];if(H.w<=0.0)continue;vec3 v=vOP-H.xyz;vec3 t1=normalize(abs(nn.y)<.9?cross(nn,vec3(0.0,1.0,0.0)):vec3(1.0,0.0,0.0)),t2=cross(nn,t1);vec2 q=vec2(dot(v,t1),dot(v,t2));float r=length(q)+abs(dot(v,nn))*.6;float gr=min(1.0,H.w*9.0)*.72;if(r>gr)continue;
        float a=atan(q.y,q.x)/6.2832;float k=17.0;float ja=a*k+(texture2D(uG,q*1.3+H.xy).r-.5)*1.8*r;float ra=abs(fract(ja)-.5);float ci=abs(fract(r*13.0+(hs(vec2(floor(ja),1.0+float(i)))-.5)*1.4)-.5);
        float w=.10+.02/max(r,.05);float ln=max(smoothstep(w,.0,.5-ra),smoothstep(.16,.02,.5-ci)*.8);float mist=(1.0-smoothstep(.05,.62,r))*.62+.16;float cr=clamp(max(ln,mist)*(1.0-smoothstep(gr*.8,gr,r)),0.0,1.0);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.93)*mix(.72,1.12,hs(floor(vec2(ja,r*13.0)))),cr);diffuseColor.a=max(diffuseColor.a,cr*.95);gRough=mix(gRough,.35,cr);
        float fr=clamp((H.w-.42)/.34,0.0,1.0)*.56;if(fr>0.0&&r+(hs(floor(vec2(ja,r*13.0)))-.5)*.26<fr)discard;if(r<.030)discard;}` : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.05,1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', `{ float bs=mi==5||mi==6?0.0:.0045; vec3 dpx=dFdx(vViewPosition),dpy=dFdy(vViewPosition); vec3 r1=cross(dpy,normal),r2=cross(normal,dpx); float det=dot(dpx,r1)*(gl_FrontFacing?1.0:-1.0); float fade=clamp(.02/max(length(dpx),1e-5),0.0,1.0); vec2 dh=vec2(dFdx(gH),dFdy(gH))*bs*fade; vec3 gr=sign(det)*(dh.x*r1+dh.y*r2); normal=normalize(max(abs(det),1e-9)*normal-gr); }`)
      .replace('#include <aomap_fragment>', `{ float a=gAO; vec3 ma=pow(vec3(a),vec3(1.0)-diffuseColor.rgb*.35); reflectedLight.indirectDiffuse*=ma; reflectedLight.indirectSpecular*=clamp(pow(max(dot(geometryNormal,geometryViewDir),0.0)+a,2.0)-1.0+a,0.0,1.0); reflectedLight.directDiffuse*=mix(1.0,a,.35); }`); };
  m.customProgramCacheKey = () => 'weathered' + glass + hits; m.shadowSide = THREE.FrontSide; return m;
}
