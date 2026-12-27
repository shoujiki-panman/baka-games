// raw .m -> simplified quantized .bin  usage: node tools_pack.mjs in out targetTris [err] [aoScale]
import fs from 'fs'; import {MeshoptSimplifier as S, MeshoptEncoder as En} from 'meshoptimizer';
await S.ready; await En.ready;
export function pack(inp,out,target,err=0.02,keepParts=false){
 const b=fs.readFileSync(inp); const nv=b.readUInt32LE(0),ni=b.readUInt32LE(4); const f=new Float32Array(b.buffer.slice(b.byteOffset+8,b.byteOffset+8+nv*36)); let ix=new Uint32Array(b.buffer.slice(b.byteOffset+8+nv*36,b.byteOffset+8+nv*36+ni*4));
 const pos=new Float32Array(nv*3),att=new Float32Array(nv*6); for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*3+k]=f[i*9+k];att[i*6+k]=f[i*9+3+k];}att[i*6+3]=f[i*9+6];att[i*6+4]=f[i*9+7];att[i*6+5]=f[i*9+8];}
 const [r,e]=S.simplifyWithAttributes(ix,pos,3,att,6,[.55,.55,.55,.35,.12,3.0],null,Math.min(ix.length,target*3),err,['Prune']); ix=r;
 const [rm,n]=En.reorderMesh(ix,true,true); // ix updated in place
 let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9]; for(const i of new Set(r))0; const used=[]; for(let i=0;i<nv;i++)if(rm[i]!==0xffffffff)used[rm[i]]=i;
 for(const i of used)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],pos[i*3+k]);mx[k]=Math.max(mx[k],pos[i*3+k]);}
 const wide=n>65535; const hs=40; const vb=n*12; const isz=ix.length*(wide?4:2); const o=Buffer.alloc(hs+vb+((isz+3)&~3)); o.writeUInt32LE(0x4d455348,0);o.writeUInt32LE(n,4);o.writeUInt32LE(ix.length,8);o.writeUInt32LE(wide?1:0,12);for(let k=0;k<3;k++){o.writeFloatLE(mn[k],16+k*4);o.writeFloatLE(mx[k]-mn[k]||1e-6,28+k*4);}
 used.forEach((i,j)=>{const p=hs+j*12;for(let k=0;k<3;k++)o.writeUInt16LE(Math.round((pos[i*3+k]-mn[k])/(mx[k]-mn[k]||1e-6)*65535),p+k*2);o[p+6]=Math.max(0,Math.min(255,att[i*6+3]*255));o[p+7]=Math.max(0,Math.min(255,att[i*6+4]*255));for(let k=0;k<3;k++)o.writeInt8(Math.round(Math.max(-1,Math.min(1,att[i*6+k]))*127),p+8+k);o[p+11]=att[i*6+5];});
 for(let i=0;i<ix.length;i++)wide?o.writeUInt32LE(ix[i],hs+vb+i*4):o.writeUInt16LE(ix[i],hs+vb+i*2);
 fs.writeFileSync(out,o); console.log(out,'verts',n,'tris',ix.length/3,'err',e.toFixed(4),(o.length/1024|0)+'KB');}
if(process.argv[2]) pack(process.argv[2],process.argv[3],+process.argv[4],+(process.argv[5]||.02));
