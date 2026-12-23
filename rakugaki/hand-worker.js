/* 手の検出(MediaPipe Hands)を画面とは別のスレッドで動かす。
   ライブラリが画面用の部品(document など)を前提にしているので、必要な分だけ代わりを用意する。 */
self.window=self;
const el=()=>({style:{},setAttribute(k,v){this[k]=v},addEventListener(t,f){this['on'+t]=f},removeEventListener(){},appendChild(){},remove(){}});
self.document={
  createElement(t){
    if(t==='canvas'){const c=new OffscreenCanvas(1,1);c.style={};return c}
    return Object.assign(el(),{tagName:t.toUpperCase()})},
  createElementNS(_,t){return this.createElement(t)},
  getElementById(){return null},querySelector(){return null},querySelectorAll(){return[]},addEventListener(){},currentScript:null,
  body:null,head:null};
const run=s=>{if(s&&s.src){try{importScripts(s.src);setTimeout(()=>s.onload&&s.onload({}))}catch(e){setTimeout(()=>s.onerror&&s.onerror(e))}}return s};
document.body=document.head={appendChild:run,append:run,removeChild(){}};
let hands=null,res=null;
onmessage=async e=>{
  const m=e.data;
  if(m.base){try{
      importScripts(m.base+'hands.js');
      hands=new Hands({locateFile:f=>m.base+f});
      hands.setOptions({maxNumHands:1,modelComplexity:m.level,minDetectionConfidence:.5,minTrackingConfidence:.5,...(m.cpu?{useCpuInference:true}:{})});
      hands.onResults(r=>{const l=r.multiHandLandmarks&&r.multiHandLandmarks[0];res=l?l.map(p=>[p.x,p.y,p.z]):null});
      await hands.initialize();
      const c=new OffscreenCanvas(384,384);c.getContext('2d').fillRect(0,0,384,384);await hands.send({image:c}); // 最初の1回は遅いので先に済ませる
      postMessage({ready:true})
    }catch(x){postMessage({error:String(x&&x.stack||x)})}return}
  if(m.level!=null&&!m.img){hands.setOptions({modelComplexity:m.level});return}
  const t=performance.now();res=null;
  try{await hands.send({image:m.img});m.img.close&&m.img.close();postMessage({id:m.id,l:res,ms:performance.now()-t})}
  catch(x){postMessage({id:m.id,l:null,ms:0,error:String(x)})}
};
