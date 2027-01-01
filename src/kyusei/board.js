// 九星盤: 漆に金蒔絵と螺鈿。同じ絵柄を「色・金属とざらつき・高さ」の3枚に描く
import * as T from 'three';
const {PI,sin,cos}=Math,TAU=PI*2,N=2048,S=N/6.8,c=N/2;
export const POS={中:[0,0],離:[0,-1],坤:[.707,-.707],兌:[1,0],乾:[.707,.707],坎:[0,1],艮:[-.707,.707],震:[-1,0],巽:[-.707,-.707]};
const ANG={離:-PI/2,坤:-PI/4,兌:0,乾:PI/4,坎:PI/2,艮:PI*.75,震:PI,巽:-PI*.75},TRI={離:[1,0,1],坤:[0,0,0],兌:[1,1,0],乾:[1,1,1],坎:[0,1,0],艮:[0,0,1],震:[1,0,0],巽:[0,1,1]},HO={離:'南',坤:'南西',兌:'西',乾:'北西',坎:'北',艮:'北東',震:'東',巽:'南東'};
export const R0=3.25,R1=2.56,R2=2.0,R3=.64;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
export function makeBoard(env){
 const cv=[0,1,2].map(()=>{const k=document.createElement('canvas');k.width=k.height=N;return k}),g=cv.map(k=>k.getContext('2d'));
 const MAT={urushi:['#150820','rgb(0,46,0)','#606060'],ao:['#22103a','rgb(0,52,0)','#606060'],kin:['#f6d690','rgb(0,74,255)','#d0d0d0'],usu:['#c39a58','rgb(0,104,240)','#8a8a8a'],shiro:['#f6e6c8','rgb(0,70,120)','#c8c8c8']};
 const on=(m,fn)=>g.forEach((x,i)=>{x.save();x.fillStyle=x.strokeStyle=(MAT[m]||m)[i];fn(x,i);x.restore()});
 const ring=(r,w,m='kin')=>on(m,x=>{x.lineWidth=w*S;x.beginPath();x.arc(c,c,r*S,0,TAU);x.stroke()});
 const oct=(x,r)=>{x.beginPath();for(let i=0;i<8;i++){const a=PI/8+i*PI/4;x[i?'lineTo':'moveTo'](c+cos(a)*r*S,c+sin(a)*r*S)}x.closePath()};
 const text=(t,r,a,z,m='kin',f='"Zen Antique"')=>on(m,x=>{x.translate(c+cos(a)*r*S,c+sin(a)*r*S);x.rotate(a-PI/2);x.font=`400 ${z*S}px ${f},serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,z*S*.04)});
 on('urushi',x=>x.fillRect(0,0,N,N));
 // 梨子地: 漆に沈んだ細かい金粉
 for(let i=0;i<15000;i++){const a=rnd()*TAU,r=(R0*Math.sqrt(rnd()))*S,x0=c+cos(a)*r,y0=c+sin(a)*r,z=.5+rnd()*1.25,k=.18+rnd()*.5;on([`rgba(214,150,70,${k})`,`rgba(0,90,255,${k})`,'rgba(110,110,110,.2)'],x=>x.fillRect(x0,y0,z,z))}
 // 外の帯: 八角のふち、八卦と方位
 on('kin',x=>{x.lineWidth=.055*S;oct(x,R0-.05);x.stroke();x.lineWidth=.014*S;oct(x,R0-.14);x.stroke()});ring(R1+.03,.03);
 for(let i=0;i<8;i++){const a=PI/8+i*PI/4;on('usu',x=>{x.lineWidth=.014*S;x.beginPath();x.moveTo(c+cos(a)*(R1+.05)*S,c+sin(a)*(R1+.05)*S);x.lineTo(c+cos(a)*(R0-.16)*S,c+sin(a)*(R0-.16)*S);x.stroke()})}
 for(const k in TRI){const a=ANG[k];on('kin',x=>{x.translate(c,c);x.rotate(a-PI/2);TRI[k].forEach((y,i)=>{const r=(R1+.10+i*.095)*S,h=.055*S,w=.46*S;if(y)x.fillRect(-w/2,r,w,h);else{x.fillRect(-w/2,r,w*.42,h);x.fillRect(w*.08,r,w*.42,h)}})});
  const t=HO[k],r=R1+.235,d=.49;if(t.length===1)text(t,r,a-.0-d/r*.0-.19,.24,'shiro');else{text(t[0],r,a-.232,.2,'shiro');text(t[1],r,a-.155,.2,'shiro')}text(k,r,a+.19,.24,'shiro')}
 // 中の輪: 十二支
 on('ao',x=>{x.lineWidth=(R1-R2)*S;x.beginPath();x.arc(c,c,(R1+R2)/2*S,0,TAU);x.stroke()});for(const[r,w]of[[R1-.045,.03],[R1-.10,.008],[R2+.10,.008],[R2+.045,.03]])ring(r,w);
 for(let i=0;i<72;i++){const a=i*TAU/72,l=i%6===3?.0:i%3?.03:.055;if(l)on('kin',x=>{x.lineWidth=.009*S;x.beginPath();x.moveTo(c+cos(a)*(R1-.10)*S,c+sin(a)*(R1-.10)*S);x.lineTo(c+cos(a)*(R1-.10-l)*S,c+sin(a)*(R1-.10-l)*S);x.stroke()})}
 [...'子丑寅卯辰巳午未申酉戌亥'].forEach((t,i)=>{const a=PI/2+i*TAU/12;text(t,(R1+R2)/2-.01,a,.33);const b=a+TAU/24;on('kin',x=>{x.translate(c+cos(b)*(R1+R2)/2*S,c+sin(b)*(R1+R2)/2*S);x.rotate(b+PI/4);const q=.045*S;x.fillRect(-q,-q,q*2,q*2)})});
 // 内の盤: 九つの宮。雲と、貝の星
 on('urushi',x=>{x.beginPath();x.arc(c,c,R2*S,0,TAU);x.fill()});for(let i=0;i<5200;i++){const a=rnd()*TAU,r=R2*Math.sqrt(rnd())*S,x0=c+cos(a)*r,y0=c+sin(a)*r,z=.5+rnd()*1.2,k=.16+rnd()*.42;on([`rgba(214,150,70,${k})`,`rgba(0,90,255,${k})`,'rgba(110,110,110,.2)'],x=>x.fillRect(x0,y0,z,z))}
 for(let i=0;i<8;i++){const a0=PI/8+i*PI/4;on(i%2?['rgba(96,44,150,.30)','rgba(0,40,0,.4)','rgba(96,96,96,.0)']:['rgba(30,10,60,.3)','rgba(0,40,0,.4)','rgba(96,96,96,0)'],x=>{x.beginPath();x.arc(c,c,(R2-.1)*S,a0,a0+PI/4);x.arc(c,c,R3*S,a0+PI/4,a0,true);x.fill()})}
 for(let n=0;n<26;n++){const a=rnd()*TAU,r=.95+rnd()*.75,w=.1+rnd()*.16;on('usu',x=>{x.globalAlpha=.75;x.lineWidth=.011*S;x.translate(c+cos(a)*r*S,c+sin(a)*r*S);for(let k=0;k<3;k++){x.beginPath();x.arc((k-1)*w*S*.8,0,w*S*(.62-.1*Math.abs(k-1)),PI,TAU);x.stroke();x.beginPath();x.arc((k-1)*w*S*.8,0,w*S*(.38-.06*Math.abs(k-1)),PI,TAU);x.stroke()}x.beginPath();x.moveTo(-w*S*1.9,0);x.lineTo(w*S*1.9,0);x.stroke()})}
 const kai=['#9fe6dc','#e2a8ea','#a9c0ff','#f2c6d6','#b6f0c0'];for(let n=0;n<110;n++){const a=rnd()*TAU,r=.72+rnd()*1.1,z=(.008+rnd()*.022)*S,q=kai[rnd()*5|0];on([q,'rgb(0,60,190)','#a8a8a8'],x=>{x.translate(c+cos(a)*r*S,c+sin(a)*r*S);x.rotate(rnd()*0+a*3);x.beginPath();for(let i=0;i<8;i++){const l=i%2?z*.36:z;x.lineTo(cos(i*PI/4)*l,sin(i*PI/4)*l)}x.fill()})}
 for(const[r,w]of[[R2-.05,.035],[R2-.11,.009],[R3+.05,.009],[R3,.035]])ring(r,w);
 for(let i=0;i<8;i++){const a=PI/8+i*PI/4;on('kin',x=>{x.lineWidth=.018*S;x.beginPath();x.moveTo(c+cos(a)*(R3+.05)*S,c+sin(a)*(R3+.05)*S);x.lineTo(c+cos(a)*(R2-.11)*S,c+sin(a)*(R2-.11)*S);x.stroke()})}
 for(const k in ANG)text(k,R2-.27,ANG[k],.25);
 for(let i=0;i<9;i++)on('kin',x=>{x.translate(c,c);x.rotate(i*TAU/9);x.beginPath();x.moveTo(0,-.55*S);x.quadraticCurveTo(.16*S,-.30*S,0,-.13*S);x.quadraticCurveTo(-.05*S,-.33*S,0,-.55*S);x.fill()});ring(.11,.02);
 const tex=cv.map((k,i)=>{const t=new T.CanvasTexture(k);t.colorSpace=i?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.repeat.set(1/6.8,1/6.8);t.offset.set(.5,.5);return t});
 const mat=new T.MeshPhysicalMaterial({map:tex[0],metalnessMap:tex[1],roughnessMap:tex[1],metalness:1,roughness:1,bumpMap:tex[2],bumpScale:2.2,envMap:env,envMapIntensity:1.05,clearcoat:.7,clearcoatRoughness:.10});
 const side=new T.MeshPhysicalMaterial({color:'#e2b566',metalness:1,roughness:.28,envMap:env,envMapIntensity:1.2});
 const slab=(sh,d,b)=>{const q=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:96}),m=new T.Mesh(q,[mat,side]);m.rotation.x=-PI/2;const o=new T.Group();o.add(m);return o};
 const os=new T.Shape();for(let i=0;i<8;i++){const a=PI/8+i*PI/4;os[i?'lineTo':'moveTo'](cos(a)*(R0-.04),sin(a)*(R0-.04))}os.closePath();
 const rs=new T.Shape();rs.absarc(0,0,R1-.02,0,TAU);const h=new T.Path();h.absarc(0,0,R2+.02,0,TAU,true);rs.holes.push(h);const ds=new T.Shape();ds.absarc(0,0,R2-.02,0,TAU);
 const G=new T.Group(),base=slab(os,.26,.035),dial=slab(rs,.09,.018),disc=slab(ds,.06,.018);base.position.y=-.30;dial.position.y=.02;disc.position.y=.02;G.add(base,dial,disc);return{G,base,dial,disc,top:.10,mat}}
