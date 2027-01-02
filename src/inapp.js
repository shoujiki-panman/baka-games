// Xなどのアプリ内ブラウザ向けの共通処理
for(const t of ['touchmove','gesturestart','dblclick'])document.addEventListener(t,e=>{if(!(e.target.closest&&e.target.closest('a')))e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault());
visualViewport?.addEventListener('resize',()=>dispatchEvent(new Event('resize')));
export {copy} from './copy.js';
