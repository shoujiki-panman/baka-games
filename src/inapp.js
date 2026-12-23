// Xなどのアプリ内ブラウザ向けの共通処理
for(const t of ['touchmove','gesturestart','dblclick'])document.addEventListener(t,e=>{if(!(e.target.closest&&e.target.closest('a')))e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault());
visualViewport?.addEventListener('resize',()=>dispatchEvent(new Event('resize')));
// 新しいコピー方法が使えないブラウザでは、昔ながらの方法で写す
export async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;top:0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text';document.body.append(a);a.select();a.setSelectionRange(0,t.length);let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}
