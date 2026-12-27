// 兵士の形と動き。kijo/soldier.bin（tools/kijo/soldier.py で作成）を読む
import * as T from 'three';
let G,H,CL={},tex;const mats={};
export const TEAM={b:{tint:[.52,.80,1.0],col:0x18a8ff},o:{tint:[1.12,.86,.56],col:0xff5a14}};
export async function loadSoldier(base,onP){
  const [buf,t]=await Promise.all([fetch(base+'soldier.bin').then(r=>{if(!r.ok)throw Error('soldier');return r.arrayBuffer()}),new T.TextureLoader().loadAsync(base+'soldier.webp')]);
  tex=t;t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=4;
  const n=new DataView(buf).getUint32(0,true);H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let o=4+n;
  const v=H.verts,take=(A,c)=>{const a=new A(buf,o,c);o+=c*A.BYTES_PER_ELEMENT;o+=(4-o%4)%4;return a};
  G=new T.BufferGeometry();const B=(k,a,s,z)=>G.setAttribute(k,new T.BufferAttribute(a,s,z));
  B('position',take(Float32Array,v*3),3);B('uv',take(Float32Array,v*2),2);B('normal',take(Int8Array,v*3),3,true);
  B('skinIndex',take(Uint8Array,v*4),4);B('skinWeight',take(Uint8Array,v*4),4,true);B('team',take(Uint8Array,v),1,true);
  G.setIndex(new T.BufferAttribute(take(Uint16Array,H.tris*3),1));G.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),2.2);
  const w=H.bones.length;for(const[k,c]of Object.entries(H.clips)){const p=take(Int16Array,c.n*6),q=take(Int16Array,c.n*w*4);CL[k]={...c,p,q,dur:c.n/c.fps}}
  for(const k in TEAM)mats[k]=mat(TEAM[k])}
function mat(t){const m=new T.MeshStandardMaterial({map:tex,roughness:.82,metalness:.05});
  m.onBeforeCompile=s=>{s.uniforms.tint={value:new T.Vector3(...t.tint)};s.uniforms.tcol={value:new T.Color(t.col)};
    s.vertexShader='attribute float team;varying float vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=team;');
    s.fragmentShader='uniform vec3 tint,tcol;varying float vT;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat lu=dot(diffuseColor.rgb,vec3(.3,.6,.1));float sk=smoothstep(.05,.16,diffuseColor.r-diffuseColor.b);diffuseColor.rgb=mix(mix(vec3(lu),diffuseColor.rgb,.35)*tint*.78,diffuseColor.rgb*.8,sk);diffuseColor.rgb=mix(diffuseColor.rgb,tcol*(.35+lu),vT*.9);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=tcol*step(.9,vT)*.35;float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=vec3(.10)*rim;')};return m}
const qa=new T.Quaternion,qb=new T.Quaternion;
export class Rig{
  constructor(team,h){const bs=H.bones.map(b=>{const x=new T.Bone;x.name=b.n;return x});this.root=new T.Group;
    H.bones.forEach((b,i)=>{const p=b.p<0?null:H.bones[b.p];bs[i].position.set(b.o[0]-(p?p.o[0]:0),b.o[1]-(p?p.o[1]:0),b.o[2]-(p?p.o[2]:0));(p?bs[b.p]:this.root).add(bs[i])});
    this.mesh=new T.SkinnedMesh(G,mats[team]);this.root.updateMatrixWorld(true);
    this.mesh.bind(new T.Skeleton(bs,H.bones.map(b=>new T.Matrix4().makeTranslation(-b.o[0],-b.o[1],-b.o[2]))),new T.Matrix4);
    this.root.add(this.mesh);this.root.scale.setScalar(h/1.85);this.mesh.castShadow=true;this.mesh.frustumCulled=false;
    this.b=bs;this.gun=bs.findIndex(b=>b.name=='Gun');this.sp2=bs.findIndex(b=>b.name=='Spine2');this.t=Math.random()*3;this.k='';this.fr=1;this.P=new Float32Array(6);this.Q=new Float32Array(bs.length*4);this.play('stand',0);this.step(0)}
  // 今の姿勢から次の動きへ、fade秒でなめらかに移る
  play(k,fade=.18,rate=1){if(this.k==k&&CL[k].loop){this.rate=rate;return}this.fP=this.P.slice();this.fQ=this.Q.slice();this.k=k;this.rate=rate;this.t=CL[k].loop?Math.random()*CL[k].dur:0;this.ft=0;this.fd=fade}
  get done(){const c=CL[this.k];return!c.loop&&this.t>=c.dur}
  step(dt){const c=CL[this.k],W=this.b.length;this.t+=dt*this.rate;this.ft+=dt;
    let f=this.t*c.fps,i,j,u;if(c.loop){f%=c.n;i=f|0;j=(i+1)%c.n;u=f-i}else{f=Math.min(f,c.n-1.001);i=f|0;j=i+1;u=f-i}
    const a=this.fd>0?Math.min(1,this.ft/this.fd):1,e=a*a*(3-2*a);
    for(let x=0;x<6;x++){const v=(c.p[i*6+x]*(1-u)+c.p[j*6+x]*u)*3/32767;this.P[x]=this.fP&&a<1?this.fP[x]*(1-e)+v*e:v}
    for(let b=0;b<W;b++){const A=(i*W+b)*4,B=(j*W+b)*4,q=c.q;qa.set(q[A],q[A+1],q[A+2],q[A+3]);qb.set(q[B],q[B+1],q[B+2],q[B+3]);qa.slerp(qb,u).normalize();
      if(this.fP&&a<1){qb.fromArray(this.fQ,b*4);if(qb.lengthSq()>.1){qb.slerp(qa,e);qa.copy(qb)}}qa.toArray(this.Q,b*4);this.b[b].quaternion.copy(qa)}
    this.b[0].position.fromArray(this.P,0);this.b[this.gun].position.fromArray(this.P,3)}
  muzzle(v){return this.b[this.gun].localToWorld(v.set(0,.02,.63))}
  hand(v){return this.b[9].getWorldPosition(v)}
}
