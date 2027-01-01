// すべてその場で合成。木の打音は共鳴の足し合わせで、毎回すこしずつ変える
const R=Math.random;
export class Sound{
 constructor(){this.m=false;this.lastK=0}
 start(){if(this.c){if(this.c.state!=='running')this.c.resume();return}const A=self.AudioContext||self.webkitAudioContext;if(!A)return;const c=this.c=new A();this.out=c.createGain();this.out.gain.value=this.m?0:.9;const k=c.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;this.out.connect(k).connect(c.destination);
  const n=c.sampleRate*2.8|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((R()*2-1)-lp)*(.55-.45*t);d[i]=lp*(1-t)**3.2}}this.rv=c.createConvolver();this.rv.buffer=b;const w=c.createGain();w.gain.value=.5;this.rv.connect(w).connect(this.out);
  const N=c.sampleRate*2,nb=this.nb=c.createBuffer(1,N,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<N;i++)d[i]=R()*2-1;
  this.music();this.wind=this.loop('bandpass',320,.6,.018);c.resume()}
 async load(u){this.bk??={};return this.bk[u]??=fetch(u).then(r=>r.arrayBuffer()).then(b=>this.c.decodeAudioData(b)).catch(()=>{delete this.bk[u];return null})}
 async music(){const c=this.c,b=await this.load('a/bgm.mp3');if(!b||this.bg)return;const s=this.bg=c.createBufferSource(),g=this.bv=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.30;s.loopEnd=42.30;g.gain.value=0;s.connect(g).connect(this.out);s.start(0,.5);g.gain.setTargetAtTime(.62,c.currentTime,1.1)}
 loop(type,f,q,g){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=c.createGain();a.gain.value=g;s.connect(b).connect(a).connect(this.out);s.start();return{b,g:a}}
 toggle(){this.m=!this.m;if(this.out)this.out.gain.setTargetAtTime(this.m?0:.9,this.c.currentTime,.03);return this.m}
 tone(f,d,g,{type='sine',to=0,at=0,pan=0,wet=.3,a=.002}={}){const c=this.c;if(!c||c.state!=='running')return;const t=c.currentTime+at,o=c.createOscillator(),e=c.createGain(),p=c.createStereoPanner();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(1e-4,t+d);p.pan.value=Math.max(-1,Math.min(1,pan));o.connect(e).connect(p);p.connect(this.out);if(wet){const w=c.createGain();w.gain.value=wet;p.connect(w).connect(this.rv)}o.start(t);o.stop(t+d+.02)}
 noise(d,g,f,q=1,{type='bandpass',to=0,at=0,pan=0,wet=.3,a=.002}={}){const c=this.c;if(!c||c.state!=='running')return;const t=c.currentTime+at,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain(),p=c.createStereoPanner();s.buffer=this.nb;b.type=type;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);b.Q.value=q;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(1e-4,t+d);p.pan.value=Math.max(-1,Math.min(1,pan));s.connect(b).connect(e).connect(p);p.connect(this.out);const w=c.createGain();w.gain.value=wet;p.connect(w).connect(this.rv);s.start(t,R());s.stop(t+d+.02)}
 koto(v=1){const b=900*(.9+R()*.25);this.tone(b,.05,.13*v,{to:b*.9,wet:.25});this.tone(b*2.3,.025,.06*v,{wet:.2});this.noise(.015,.08*v,3400,.8,{wet:.2})}
 rin(m,g=.1,at=0,d=3.2){const f=440*2**((m-69)/12);[[1,1,1],[1.004,.7,.95],[2.71,.36,.5],[5.1,.14,.3],[8.3,.05,.16]].forEach(([r,a,q])=>this.tone(f*r,d*q,g*a,{at,wet:.9}))}
 taiko(g=.7,at=0){this.tone(112,.8,g,{to:42,at,wet:.5});this.noise(.07,g*.35,400,.6,{at,wet:.4})}
 rise(d){this.tone(146.8,d,.10,{to:587.3,a:d*.8,wet:.7});this.tone(220,d,.06,{to:880,a:d*.85,wet:.7});this.noise(d,.07,500,1.2,{to:5200,a:d*.85,wet:.6})}
 paper(){this.noise(.5,.10,2600,.7,{to:1200,a:.12,wet:.3});this.noise(.25,.05,5200,.9,{at:.1,wet:.3})}
}
