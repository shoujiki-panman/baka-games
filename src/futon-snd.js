// 音：全部その場で合成
let A,out,mus,nz,on=true,wind,wg,wf;
export function start(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const c=A.createDynamicsCompressor();out=A.createGain();out.gain.value=.8;out.connect(c);c.connect(A.destination);mus=A.createGain();mus.gain.value=.5;mus.connect(out);
  nz=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  wind=A.createBufferSource();wind.buffer=nz;wind.loop=true;wf=A.createBiquadFilter();wf.type='bandpass';wf.frequency.value=400;wg=A.createGain();wg.gain.value=0;wind.connect(wf);wf.connect(wg);wg.connect(out);wind.start()}
export function mute(v){on=!v;if(out)out.gain.value=v?0:.8}
export function pause(p){if(A)p?A.suspend():A.resume()}
function env(g,t,a,p,d){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
export function tone(f,d=.2,v=.2,type='sine',f2,at=0,dst){if(!A)return;const t=A.currentTime+at,o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);env(g,t,.005,v,d);o.connect(g);g.connect(dst||out);o.start(t);o.stop(t+d+.1)}
export function hiss(d,v,f0,f1,at=0,q=1,dst){if(!A)return;const t=A.currentTime+at,s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=nz;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1||f0,t+d);env(g,t,.006,v,d);s.connect(f);f.connect(g);g.connect(dst||out);s.start(t,Math.random());s.stop(t+d+.1)}
export const fx={
 step(){hiss(.03,.10,1400+Math.random()*900,700)},jump(){hiss(.22,.22,500,2200);tone(260,.14,.10,'triangle',520)},
 grab(q){tone(q?190:150,.12,.5,'sine',60);hiss(.07,.35,q?3000:1800,600);if(q){tone(880,.25,.12,'triangle');tone(1318,.35,.10,'triangle',null,.05)}hiss(.45,.20,700,3800,.05)},
 miss(){hiss(.16,.14,900,350)},hit(){tone(110,.25,.6,'square',45);hiss(.2,.5,700,160)},
 alarm(){for(let i=0;i<4;i++)tone(1760,.06,.10,'square',null,i*.11)},tick(){tone(1200,.04,.12,'square')},
 stamp(){tone(75,.4,.9,'sine',38);hiss(.12,.7,2600,300);tone(1568,.6,.16,'triangle',null,.12);tone(2093,.8,.14,'triangle',null,.2)},
 chime(){[659,523,587,392].forEach((f,i)=>{tone(f,1.1,.22,'sine',null,i*.42);tone(f*2.01,.7,.06,'sine',null,i*.42)})},
 yank(n){tone(300+n*22,.10,.16,'triangle',700+n*30);hiss(.09,.2,1500,600)},boom(){tone(70,1.1,1,'sine',28);hiss(.9,.8,900,90);for(let i=0;i<9;i++)hiss(.1,.3,500+Math.random()*2600,300,.1+i*.09)},
 drop(){tone(140+Math.random()*60,.12,.35,'sine',60);hiss(.08,.22,900+Math.random()*1500,300)},whip(){hiss(1.2,.6,300,5200);tone(90,1.2,.4,'sawtooth',900)},don(){tone(90,.7,.9,'sine',40);hiss(.1,.3,500,150)}};
export function windy(v,ind){if(!A)return;wg.gain.setTargetAtTime(v*(ind?.10:.20),A.currentTime,.1);wf.frequency.setTargetAtTime(280+v*1100,A.currentTime,.1)}
// 太鼓と弦。速いほど詰まる
let nt=0,bar=0;const B=[[45,48,52],[41,45,48],[43,47,50],[40,44,47]];
export function music(play,ten){if(!A||!play){nt=0;return}const t=A.currentTime;if(nt<t-.5)nt=t+.05;while(nt<t+.12){const at=nt-t,k=bar%16,ch=B[(bar>>4)%4],f=m=>440*2**((m-69)/12),hi=ten>.45;
  if(k%8===0||k===6||(hi&&(k===3||k===11||k===14))){tone(k%8?92:78,.32,.75,'sine',38,at,mus);hiss(.05,.25,420,150,at,1,mus)}
  if(k%4===2||hi)hiss(.03,k%4===2?.16:.07,5200,4200,at,2,mus);
  tone(f(ch[0]+12+(k%4===3?12:0)),.13,.20,'sawtooth',null,at,mus);
  if(k%2===0)tone(f(ch[(k/2)%3]+24+(ten>.75?12:0)),.16,.085,'square',null,at,mus);
  if(k===0)for(const n of ch){tone(f(n+24),1.9,.05,'sawtooth',null,at,mus)}
  bar++;nt+=60/(138+ten*46)/4}}
