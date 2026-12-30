import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve,extname,dirname} from 'node:path';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
const root=process.env.FRONTIER_ROOT??process.cwd(),req=createRequire(resolve(root,'package.json'));
const {build}=await import(pathToFileURL(req.resolve('esbuild'))),{chromium}=req('playwright');
const base='src/mini-games/school-trpg/adventure',dir=resolve(root,base),overrides=new Map();
for(const prefix of (process.env.FRONTIER_OVERLAYS??'').split(':').filter(Boolean)){
 const folder=resolve(prefix,base);for(const n of readdirSync(folder))if(/\.(?:tsx?|css)$/.test(n))overrides.set(resolve(dir,n),resolve(folder,n));
}
const plugin={name:'optional-isolated-w98',setup(b){b.onResolve({filter:/^\./},args=>{for(const p of [resolve(args.resolveDir,args.path),...['.ts','.tsx','.css'].map(ext=>resolve(args.resolveDir,args.path+ext))])if(overrides.has(p))return {path:p}});b.onLoad({filter:/\.(?:tsx?|css)$/},args=>{const p=overrides.get(args.path);if(p)return {contents:readFileSync(p,'utf8'),loader:extname(p).slice(1),resolveDir:dirname(args.path)}})}};
const entry=`
import React from 'react';import{createRoot}from'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import{GameMode}from'./src/types';
import{defaultCharacter}from'./src/mini-games/school-trpg/adventure/state';
import{startOneBlock,oneBlockTransition,saveOneBlock,loadOneBlock,migrateOneBlock}from'./src/mini-games/school-trpg/adventure/oneBlockState';
import{heroVoiceFor}from'./src/mini-games/school-trpg/adventure/heroVoiceSettings';
window.mockRequests=[];
const NativeWorker=window.Worker;
// This test intentionally verifies only editor routing/abort. It generates no
// Chibi speech; the real worker/model was exercised in W94's separate test.
window.Worker=class extends NativeWorker{
 constructor(url,options){
  if(String(url).includes('kotoba-chibi'))return {terminate(){this.stopped=true},postMessage(data){window.mockRequests.push(data);setTimeout(()=>{if(!this.stopped)this.onmessage?.({data:{id:data.id,audio:new Float32Array(2400),sampleRate:24000}})},30)},onmessage:null,onerror:null,onmessageerror:null};
  super(url,options);
 }
};
const old=()=>startOneBlock({...defaultCharacter(),name:'Island Aoi',portrait:'m5'},'voice-island');
if(!loadOneBlock())saveOneBlock(old(),null);
window.getIsland=()=>loadOneBlock();
window.modelProof=()=>{
 const a=old(),v={version:1,enabled:true,voice:'mio',pitch:1.2,tempo:.85,tone:.5,volume:.7};
 if(a.character.voice!==undefined||heroVoiceFor(a.character).voice!=='yamato')throw Error('legacy defaults');
 const g=oneBlockTransition(a,{type:'gather'}),n=oneBlockTransition(g,{type:'hero-voice',voice:v,revision:g.revision});
 if(JSON.stringify(n)!==JSON.stringify({...g,revision:g.revision+1,character:{...g.character,voice:v}}))throw Error('voice only state');
 if(oneBlockTransition(n,{type:'hero-voice',voice:v,revision:n.revision})!==n)throw Error('no-op');
 if(oneBlockTransition(n,{type:'hero-voice',voice:{...v,pitch:99},revision:n.revision})!==n)throw Error('invalid');
 if(oneBlockTransition(n,{type:'hero-voice',voice:{...v,tempo:1.2},revision:n.revision-1})!==n)throw Error('stale');
 if(JSON.stringify(migrateOneBlock(a))!==JSON.stringify(a))throw Error('old migration');
 const recovered=migrateOneBlock({...n,character:{...n.character,voice:{...v,version:2}}});if(!recovered||recovered.character.voice!==undefined||JSON.stringify(recovered)!==JSON.stringify({...n,character:g.character}))throw Error('old island corrupted by future voice');
 for(const phase of ['activeTrip','activeDefense']){const p={...g,[phase]:{testMarker:1}},q=oneBlockTransition(p,{type:'hero-voice',voice:v,revision:p.revision});if(JSON.stringify(q)!==JSON.stringify({...p,revision:p.revision+1,character:{...p.character,voice:v}}))throw Error('presentation changed '+phase)}
 return true;
};
createRoot(document.querySelector('#root')).render(<SchoolTrpgEntry onBack={()=>{}} problemMode={GameMode.ADDITION} languageMode={new URLSearchParams(location.search).get('lang')??'ENGLISH'}/>);
`;
const {outputFiles}=await build({stdin:{contents:entry,loader:'tsx',resolveDir:root},bundle:true,write:false,outfile:resolve(root,'w98-proof.js'),format:'iife',jsx:'automatic',resolveExtensions:['.ts','.tsx','.js','.jsx','.json','.css'],define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test"}'},plugins:overrides.size?[plugin]:[],loader:{'.woff':'dataurl','.ttf':'dataurl','.woff2':'dataurl','.png':'dataurl','.webp':'dataurl','.svg':'dataurl'},logLevel:'warning'});
const assets=new Map(outputFiles.map(f=>['/'+f.path.split('/').pop(),f.contents]));
const mimes={'.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#182521;color:white}#root{width:100vw;height:100dvh}</style><link rel="stylesheet" href="/w98-proof.css"><div id="root"></div><script src="/w98-proof.js"></script>');return}
 const data=assets.get(path);if(data){res.setHeader('Content-Type',mimes[extname(path)]??'application/octet-stream');res.end(data);return}
 if(path.includes('..')){res.statusCode=400;res.end();return}
 try{const body=readFileSync(resolve(root,'public','.'+path));res.setHeader('Content-Type',mimes[extname(path)]??'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 for(const [width,height,lang] of [[390,844,'ENGLISH'],[568,320,'ENGLISH'],[844,390,'JAPANESE'],[1200,850,'HIRAGANA']]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});await page.goto(url+'/?lang='+lang);
  assert(await page.evaluate(()=>window.modelProof()));
  await page.getByRole('button',{name:/One Block|ワンブロック/}).click();const app=page.locator('[data-one-block]');await app.waitFor();
  const header=app.locator('.ob-top'),before=await page.evaluate(()=>window.getIsland());assert(!before.character.voice);
  const geometry=await header.evaluate(el=>[...el.children].map(x=>({left:x.getBoundingClientRect().left,right:x.getBoundingClientRect().right,top:x.getBoundingClientRect().top,bottom:x.getBoundingClientRect().bottom})));
  for(let i=0;i<geometry.length;i++){const b=geometry[i];assert(b.left>=0&&b.right<=width+1,'header overflow');if(i)assert(b.left>=geometry[i-1].right-1,'header overlap');}
  await app.locator('.ob-voice-entry').click();const dialog=page.getByRole('dialog');await dialog.waitFor();
  assert.equal(await dialog.getByRole('button').filter({hasText:lang==='ENGLISH'?'Masculine':lang==='JAPANESE'?'男性系':'だんせいけい'}).getAttribute('aria-pressed'),'true');
  await dialog.getByRole('button').filter({hasText:lang==='ENGLISH'?'Feminine':lang==='JAPANESE'?'女性系':'じょせいけい'}).click();
  const pitch=dialog.locator('input[type=range]').first();await pitch.focus();await pitch.press('ArrowRight');
  if(width===390){await dialog.getByRole('button',{name:'Preview',exact:true}).click();await dialog.getByRole('status').filter({hasText:'Preview complete'}).waitFor();assert.equal(await page.evaluate(()=>window.mockRequests.at(-1)?.voice),'mio');console.log('PASS mocked preview route (no speech generated)');}
  const save=dialog.locator('.sa-hero-voice-save');await save.click();
  await page.waitForFunction(()=>window.getIsland()?.character.voice?.voice==='mio');
  const after=await page.evaluate(()=>window.getIsland());assert.deepEqual(after,{...before,revision:before.revision+1,character:{...before.character,voice:{version:1,enabled:true,voice:'mio',pitch:1.05,tempo:1,tone:0,volume:1}}});
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:resolve(process.env.SHOTS,'oneblock-voice-'+width+'x'+height+'.png')});}
  await page.reload();await page.getByRole('button',{name:/One Block|ワンブロック/}).click();await page.locator('.ob-voice-entry').click();assert.equal(await page.getByRole('dialog').locator('input[type=range]').first().inputValue(),'1.05');assert.deepEqual(await page.evaluate(()=>window.getIsland()),after);
  assert.deepEqual(errors,[]);await page.close();console.log('PASS One Block existing save→header voice editor→revision-only save→reload',width,height,lang);
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
