// 奥行きAI（Depth Anything V2 Small, Apache-2.0）を別スレッドで動かす
let S;
// onnxruntime-web 1.31.1 (MIT) と重みは、すべてこのフォルダから読む
const KEY='kijo-ai-__MODEL_HASH__',FILES=[['depth0.bin',__N0__],['depth1.bin',__N1__],['ort.bin',__NZ__]],TOT=__N0__+__N1__+__NZ__;
async function get(base,onP){let got=0,c=null;try{c=await caches.open(KEY);for(const k of await caches.keys())if(k.startsWith('kijo-')&&k!=KEY)caches.delete(k)}catch(e){}
  return Promise.all(FILES.map(async([f,n])=>{const u=base+f+'?v=__MODEL_HASH__';let r=null;try{r=c&&await c.match(u)}catch(e){}const hit=!!r;if(!r){r=await fetch(u);if(!r.ok)throw Error(f+' '+r.status)}
    const out=new Uint8Array(n),rd=r.body.getReader();let o=0;for(;;){const{done,value}=await rd.read();if(done)break;if(o+value.length>n)throw Error('size '+f);out.set(value,o);o+=value.length;got+=value.length;onP(got/TOT)}if(o<n)throw Error('short '+f);if(c&&!hit)c.put(u,new Response(out)).catch(()=>{});return out}))}
const gunzip=b=>new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
onmessage=async e=>{const m=e.data;try{
  if(m.init){const base=m.base;let l=0;importScripts(base+'ort.js');const[a,b,w]=await get(base,p=>{if(p-l>.01||p>=1){l=p;postMessage({p})}});const M=new Uint8Array(a.length+b.length);M.set(a);M.set(b,a.length);
    ort.env.wasm.wasmBinary=await gunzip(w);ort.env.wasm.wasmPaths={mjs:base+'ort-glue.js',wasm:base+'ort.wasm'};ort.env.wasm.numThreads=1;S=await ort.InferenceSession.create(M,{executionProviders:['wasm']});postMessage({ready:1});return}
  const{w,h,px}=m,n=w*h,x=new Float32Array(n*3);for(let i=0;i<n;i++){x[i]=(px[i*4]/255-.485)/.229;x[i+n]=(px[i*4+1]/255-.456)/.224;x[i+2*n]=(px[i*4+2]/255-.406)/.225}
  const r=await S.run({[S.inputNames[0]]:new ort.Tensor('float32',x,[1,3,h,w])}),d=new Float32Array(r[S.outputNames[0]].data);postMessage({d,w,h},[d.buffer])}catch(x){postMessage({err:String(x&&x.message||x)})}};
