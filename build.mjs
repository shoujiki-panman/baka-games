// src/ をまとめて圧縮し、assets/ に書き出す。使い方: npm i && npm run build
import {build} from 'esbuild';import {createHash} from 'crypto';import {rmSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'fs';
// 嵐喰いは three.js をほぼ丸ごと使うので、ほかのゲームの共通部分に混ぜず単独で固める
const solo=['arashi','ari','cake','futon','ittamon','kijo','kyusei','mikuji'];
const games=['somen','dogeza','joya','mochi','neko','santa','rush','sabori','daruma','kao','toire','sanpo','nittei','toho'].filter(g=>existsSync(`src/${g}.js`));
rmSync('assets',{recursive:true,force:true});
const opt={bundle:true,minify:true,format:'esm',target:'es2022',outdir:'assets',entryNames:'[name]-[hash]',metafile:true,legalComments:'none',loader:{'.hdr':'binary'}};
const r=await build({entryPoints:Object.fromEntries(games.map(g=>[g,`src/${g}.js`])),bundle:true,splitting:true,minify:true,format:'esm',target:'es2022',outdir:'assets',entryNames:'[name]-[hash]',chunkNames:'three-[hash]',metafile:true,legalComments:'none'});
for(const g of solo)Object.assign(r.metafile.outputs,(await build({...opt,entryPoints:[`src/${g}.js`]})).metafile.outputs);
for(const g of [...games,...solo]){const [f,o]=Object.entries(r.metafile.outputs).find(([,o])=>o.entryPoint===`src/${g}.js`);
 const pre=o.imports.map(i=>`<link rel="modulepreload" href="../${i.path}">`).join('');
 let h=readFileSync(`${g}/index.html`,'utf8');h=h.replace(/<!--js-->[\s\S]*?<!--\/js-->/,`<!--js--><link rel="modulepreload" href="../${f}">${pre}<script type="module" src="../${f}"></script><!--/js-->`);h=h.replace(/"([\w-]+\.(?:webp|bin))\?v=\w+/g,(m,f)=>existsSync(`${g}/${f}`)&&f!=='bg.webp'?`"${f}?v=${createHash('md5').update(readFileSync(`${g}/${f}`)).digest('hex').slice(0,8)}`:m);writeFileSync(`${g}/index.html`,h);console.log(g,f,o.bytes,o.imports.map(i=>i.path))}
