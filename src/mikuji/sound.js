// すべてその場で合成。木の打音は共鳴の足し合わせで、毎回すこしずつ変える
const R=Math.random;
export class Sound{
 constructor(){this.m=false;this.lastK=0}
 start(){if(this.c){if(this.c.state!=='running')this.c.resume();return}const A=self.AudioContext||self.webkitAudioContext;if(!A)return;const c=this.c=new A();this.out=c.createGain();this.out.gain.value=this.m?0:.9;const k=c.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;this.out.connect(k).connect(c.destination);
  const n=c.sampleRate*2.8|0,b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((R()*2-1)-lp)*(.55-.45*t);d[i]=lp*(1-t)**3.2}}this.rv=c.createConvolver();this.rv.buffer=b;const w=c.createGain();w.gain.value=.5;this.rv.connect(w).connect(this.out);
  const N=c.sampleRate*2,nb=this.nb=c.createBuffer(1,N,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<N;i++)d[i]=R()*2-1;
  this.music();this.wind=this.loop('bandpass',320,.6,.018);this.rb=this.loop('bandpass',1500,1.6,0);const lf=c.createOscillator(),lg=c.createGain();lf.frequency.value=.09;lg.gain.value=.010;lf.connect(lg).connect(this.wind.g.gain);lf.start();c.resume();const toll=()=>{if(this.c.state==='running'&&!document.hidden)this.kane(.05);setTimeout(toll,17000+R()*4000)};setTimeout(toll,2500)}
 async load(u){this.bk??={};return this.bk[u]??=fetch(u).then(r=>r.arrayBuffer()).then(b=>this.c.decodeAudioData(b)).catch(()=>{delete this.bk[u];return null})}
 async music(){const c=this.c,b=await this.load('a/bgm.mp3');if(!b)return;const s=this.bg=c.createBufferSource(),f=this.bf=c.createBiquadFilter(),g=this.bv=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.30;s.loopEnd=.30+32.5423729;f.type='lowpass';f.frequency.value=16000;f.Q.value=.4;g.gain.value=0;s.connect(f).connect(g).connect(this.out);s.start(0,.5);g.gain.setTargetAtTime(this.sg?0:.34,c.currentTime,.4);if(this.md)this.mood(this.md);for(const k of[1,7,2,4,3,5,6])await this.load(`a/s${k}.mp3`)}
 async song(k,len,delay=0){this.unsong(.05);if(!this.c)return;const c=this.c,tk=this.tk=Symbol(),b=await this.load(`a/s${k}.mp3`);if(!b||tk!==this.tk)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=.5+len;g.gain.value=.66;s.connect(g).connect(this.out);const t0=c.currentTime+delay+.03;s.start(t0,.5);this.sg={s,g,t0,len}}
 unsong(t=.25){this.tk=null;const q=this.sg;if(!q)return;this.sg=null;q.g.gain.setTargetAtTime(0,this.c.currentTime,t);q.s.stop(this.c.currentTime+t*6)}
 duck(v){if(this.sg)this.sg.g.gain.setTargetAtTime(v?.10:.66,this.c.currentTime,.15)}
 pos(){return this.sg?this.c.currentTime-this.sg.t0:-1}
 mood(k){this.md=k;if(!this.bg)return;const t=this.c.currentTime,[f,r,v,q]={play:[16000,1,.34,.5],pull:[520,.94,.40,.35],stop:[900,.05,.0,.42],sad:[2200,.84,.26,1.2],joy:[18000,1.06,.42,.25],off:[16000,1,0,.12],fever:[18000,1.16,.46,.2]}[k];for(const[p,x]of[[this.bf.frequency,f],[this.bg.playbackRate,r],[this.bv.gain,v]]){p.cancelScheduledValues(t);p.setTargetAtTime(x,t,q)}}
 loop(type,f,q,g){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const a=c.createGain();a.gain.value=g;s.connect(b).connect(a).connect(this.out);s.start();return{b,g:a}}
 toggle(){this.m=!this.m;if(this.out)this.out.gain.setTargetAtTime(this.m?0:.9,this.c.currentTime,.03);return this.m}
 tone(f,d,g,{type='sine',to=0,at=0,pan=0,wet=.3,a=.002}={}){const c=this.c;if(!c||c.state!=='running')return;const t=c.currentTime+at,o=c.createOscillator(),e=c.createGain(),p=c.createStereoPanner();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(1e-4,t+d);p.pan.value=Math.max(-1,Math.min(1,pan));o.connect(e).connect(p);p.connect(this.out);if(wet){const w=c.createGain();w.gain.value=wet;p.connect(w).connect(this.rv)}o.start(t);o.stop(t+d+.02)}
 noise(d,g,f,q=1,{type='bandpass',to=0,at=0,pan=0,wet=.3,a=.002}={}){const c=this.c;if(!c||c.state!=='running')return;const t=c.currentTime+at,s=c.createBufferSource(),b=c.createBiquadFilter(),e=c.createGain(),p=c.createStereoPanner();s.buffer=this.nb;b.type=type;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);b.Q.value=q;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+a);e.gain.exponentialRampToValueAtTime(1e-4,t+d);p.pan.value=Math.max(-1,Math.min(1,pan));s.connect(b).connect(e).connect(p);p.connect(this.out);const w=c.createGain();w.gain.value=wet;p.connect(w).connect(this.rv);s.start(t,R());s.stop(t+d+.02)}
 knock(v,x=0,top=false){const c=this.c;if(!c||c.currentTime-this.lastK<.014)return;this.lastK=c.currentTime;const b=(top?1180:760)*(.82+R()*.42),p=x*.5;this.tone(b,.055+.04*R(),.20*v,{pan:p,wet:.22,to:b*.93});this.tone(b*2.32,.03,.11*v,{pan:p,wet:.15});this.tone(b*4.1,.016,.06*v,{pan:p,wet:.1});this.noise(.02,.16*v,3200+R()*1800,.8,{pan:p,wet:.15})}
 thud(v){this.tone(150,.16,.34*v,{to:62,wet:.2});this.noise(.05,.14*v,500,.7)}
 rub(s){if(!this.c)return;const t=this.c.currentTime;this.rb.g.gain.setTargetAtTime(Math.min(.055,s*.05)*(.7+R()*.6),t,.02);this.rb.b.frequency.setTargetAtTime(900+Math.min(1,s)*1500+R()*200,t,.03)}
 tension(){this.tone(98,2.6,.13,{a:.5,wet:.6});this.tone(103.8,2.6,.09,{a:.7,wet:.6})}
 pop(){this.rub(0);this.tone(520,.09,.34,{to:1350,wet:.3});this.noise(.06,.2,2600,.8);this.noise(.7,.10,700,.8,{to:2600,a:.2,at:.05,wet:.5})}
 puff(){this.noise(.38,.20,900,.6,{to:180,a:.03,wet:.5});this.tone(120,.4,.08,{to:60})}
 creak(){for(let i=0;i<7;i++)this.tone(210+R()*60,.05,.09,{type:'sawtooth',at:i*.045,wet:.3,to:170})}
 bell(g=.5,at=0){[[1,1],[1.51,.5],[2.02,.42],[2.76,.3],[4.07,.16],[5.4,.1]].forEach(([r,a])=>this.tone(1180*r*(1+(R()-.5)*.004),1.7/Math.sqrt(r),.10*a*g,{at,wet:.6}));for(let i=0;i<5;i++)this.noise(.05,.05*g,5200,3,{at:at+i*.055*(1+R()*.4),wet:.4})}
 kane(g){[[1,1,6],[2.03,.55,4.4],[2.74,.35,3.2],[3.78,.22,2],[5.1,.1,1.2]].forEach(([r,a,d])=>this.tone(108*r,d,g*a,{wet:1,a:.012}))}
 taiko(g=.7,at=0){this.tone(120,.6,g,{to:46,at,wet:.4});this.noise(.07,g*.4,420,.6,{at})}
 pluck(m,at,g=.2){const f=440*2**((m-69)/12);[[1,1],[2,.5],[3,.32],[4.02,.18],[5.03,.1]].forEach(([r,a])=>this.tone(f*r,1.5/r**.6,g*a,{at,wet:.5,type:r===1?'triangle':'sine'}))}
 daikichi(){this.taiko(.75);[62,67,69,74,79,81,86].forEach((m,i)=>this.pluck(m,.10+i*.085,.17));this.bell(1,.05);this.bell(1.1,.72);this.bell(.8,1.3);this.taiko(.6,.72)}
 good(){this.taiko(.45);[67,69,74].forEach((m,i)=>this.pluck(m,.06+i*.13,.18));this.bell(.6,.3)}
 low(){this.taiko(.6);[57,56].forEach((m,i)=>this.pluck(m,.12+i*.42,.22))}
 daikyo(){this.noise(1.6,.5,220,.5,{type:'lowpass',to:60,wet:.9});this.taiko(1);this.taiko(.8,.24);this.tone(55,3,.26,{a:.05,wet:.7});this.tone(58.3,3,.2,{a:.05,wet:.7});this.noise(2.4,.10,420,.8,{a:.8,to:900,at:.4,wet:.8})}
 relight(){[0,.16,.32].forEach(t=>this.noise(.22,.10,1600,.8,{to:420,at:t,wet:.4}));this.bell(.3,.4)}
 paper(){for(let i=0;i<9;i++)this.noise(.05+R()*.06,.045+R()*.05,3200+R()*2600,.7,{at:i*.06+R()*.03,wet:.25})}
 clay(v=1,x=0){this.tone(1900+R()*300,.12,.14*v,{pan:x,wet:.3});this.tone(3150+R()*200,.07,.08*v,{pan:x});this.bell(.16*v,.02)}
 coin(v=1,x=0){const f=3300+R()*1500;this.tone(f,.22,.06*v,{pan:x,wet:.3});this.tone(f*1.52,.16,.045*v,{pan:x,wet:.3});this.tone(f*2.3,.08,.03*v,{pan:x})}
 hot(){[0,.07,.14,.21,.28].forEach((t,i)=>this.tone(700*1.19**i,.16,.14,{at:t,type:'square',wet:.4}));this.tone(2600,.7,.10,{at:.34,to:3900,wet:.6});this.taiko(.8);this.taiko(.7,.16);this.taiko(.9,.34)}
 tick(){this.tone(1500,.03,.05,{wet:.1})}
 wood(){const t={wet:.35};this.tone(410,.16,.42,{...t,to:300,type:'triangle'});this.tone(820,.05,.14,t);this.noise(.02,.12,900,1.2,t)}
 rin(){[[1,1,3.4],[2.71,.34,2.2],[5.15,.12,1.1]].forEach(([r,a,d])=>this.tone(1046*r,d,.20*a,{wet:.8}))}
 gavel(){this.taiko(.9);this.knock(1,0,false);this.taiko(.7,.32);setTimeout(()=>this.knock(1,0,false),320)}
}
