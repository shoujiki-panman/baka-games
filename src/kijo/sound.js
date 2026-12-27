// 音はすべてその場で合成する
let ac,out,nz,on=true;
export function audio(){if(ac){if(ac.state!='running')ac.resume();return ac}try{ac=new(window.AudioContext||webkitAudioContext)();const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=5;out=ac.createGain();out.gain.value=.8;out.connect(c);c.connect(ac.destination);nz=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}return ac}
export const mute=v=>{on=!v;if(out)out.gain.value=v?0:.8};
const noise=(t,f0,f1,v,type='lowpass',q=.8,at=0,pan=0)=>{if(!ac||!on)return;const T=ac.currentTime+at,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nz;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),T+t);g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(1e-3,T+t);s.connect(f);f.connect(g);if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);p.connect(out)}else g.connect(out);s.start(T,Math.random()*1.5);s.stop(T+t+.02)};
const tone=(f0,f1,t,v,type='sine',at=0)=>{if(!ac||!on)return;const T=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,T);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+t);g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(1e-3,T+t);o.connect(g);g.connect(out);o.start(T);o.stop(T+t+.02)};
let last=0;
export const gun=(team,vol=1,pan=0)=>{const t=performance.now();if(t-last<22)return;last=t;const k=team=='b'?1:.82;noise(.05,5200*k,1400,.34*vol,'highpass',.5,0,pan);noise(.13,1900*k,260,.42*vol,'lowpass',1,0,pan);tone(190*k,60,.06,.22*vol,'triangle');noise(.4,900,160,.05*vol,'lowpass',.6,.05,pan)};
export const boom=(v=1,pan=0)=>{noise(1.5,900,50,1.0*v,'lowpass',.7,0,pan);noise(.12,6000,900,.5*v,'highpass',.4,0,pan);tone(95,26,.7,.95*v);noise(1.0,3500,500,.09*v,'bandpass',.7,.18,pan)};
export const tick=(k,v=.1)=>k=='wall'?(noise(.07,2600,900,v,'bandpass',2),tone(700+Math.random()*900,300,.05,v*.25,'triangle')):noise(.06,1300,400,v,'bandpass',1);
export const ui=(n=0)=>{tone([660,880,520][n],[880,1320,330][n],.09,.12,'triangle')};
export const radio=()=>{noise(.05,2600,2200,.07,'bandpass',4);noise(.10,1800,1700,.035,'bandpass',3,.06)};
export const step=()=>noise(.035,900,300,.03,'bandpass',1);
export const smoke=()=>noise(1.6,3200,900,.12,'bandpass',.6);
export const scan=()=>{tone(180,1400,1.5,.07,'sawtooth');noise(1.5,300,5000,.05,'bandpass',3)};
export const horn=(w)=>{(w?[392,523,659,784]:[330,311,294,220]).forEach((f,i)=>{tone(f,f,.42,.11,'sawtooth',i*.17);tone(f/2,f/2,.42,.09,'square',i*.17)})};
export const snipe=hit=>{noise(.05,7000,2200,.5,'highpass',.5);noise(.32,2600,180,.7,'lowpass',1);tone(150,42,.12,.45,'triangle');noise(.9,1100,140,.12,'lowpass',.6,.07);if(hit){tone(1500,1900,.07,.16,'triangle',.07);tone(2100,2500,.09,.12,'triangle',.13)}};
export const lock=()=>tone(1250,1250,.05,.10,'square');
export const bag=()=>{noise(.09,700,160,.22,'lowpass',.8);noise(.05,2400,900,.05,'bandpass',1)};
