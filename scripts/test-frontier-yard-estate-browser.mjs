import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1',D='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {defaultCharacter,startAdventure} from './${D}/state';
import {adventureTransition as play} from './${D}/engine';
import {saveAdventure,loadAdventures} from './${D}/save';
import {cityLayout,cityRoute} from './${D}/cityLayout';
import {ACADEMY_WORLD,addressKey} from './${D}/world';
import {cityLandPrice} from './${D}/cityProperty';
import {cellAt} from './${D}/plot';
window.prepare=()=>{const s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'estate-ui',false);
 s.location={world:ACADEMY_WORLD,x:0,y:0};s.homeGate=s.location;s.knownTowns[addressKey(s.location)]=s.location;
 // A finite test bankroll and materials, no land or build pre-installed.
 s.gold=1800;s.goods.timber=s.goods.ore=250;s.goods.relic=40;s.time=16;s.lastMealAt=16;
 if(saveAdventure(s,null)!=='saved')throw Error('prepared slot rejected');
 if(JSON.stringify(loadAdventures()[0])!==JSON.stringify(s))throw Error('prepared save mismatch');
 return {s,key:addressKey(s.location),price:cityLandPrice(s)};
};
window.path=(s,x,y)=>{const m=cityLayout(s.location);return cityRoute(m,{x,y},m.sites.find(v=>v.id==='player-home').door)};
window.xy=(x,y)=>cellAt(x,y,15);
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get('lang')??'ENGLISH'} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body)};
 if(path==='/')return send('text/html;charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="/test.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test.js"></script><script>window.mount()</script>');
 if(path==='/test.js')return send('application/javascript;charset=utf-8',js);
 if(path==='/test.css')return send('text/css;charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'},type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});

try{
const normalCases=[[320,568,'JAPANESE'],[568,320,'HIRAGANA'],[390,844,'ENGLISH'],[1200,850,'JAPANESE']];
const safeCases=[[568,320,'HIRAGANA',true],[390,844,'ENGLISH',true]];
const cases=process.env.ESTATE_SAFE_AREA==='only'?safeCases:process.env.ESTATE_SAFE_AREA==='1'?[...normalCases,...safeCases]:normalCases;
for(const [width,height,locale,insets] of cases.filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<1200,hasTouch:width<1200,reducedMotion:'reduce'}),p=await context.newPage();
 const safe=insets?(width>height?{top:0,left:34,right:34,bottom:21}:{top:44,left:0,right:0,bottom:34}):null;
 if(safe){const cdp=await context.newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
 p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
 const safeControl=async b=>{if(safe&&await b.evaluate(el=>!!el.closest('.sa-build-yard'))){await b.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));const r=await b.boundingBox();assert(r&&r.x>=safe.left-1&&r.x+r.width<=width-safe.right+1&&r.y>=safe.top-1&&r.y+r.height<=height-safe.bottom+1,'yard control outside safe area '+JSON.stringify(r));}};
 const tap=async locator=>{const b=typeof locator==='string'?p.locator(locator):locator;await b.scrollIntoViewIfNeeded();assert(await b.isEnabled());await safeControl(b);width<1200?await b.tap():await b.click()};
 const text=(ja,en,kana)=>locale==='JAPANESE'?ja:locale==='HIRAGANA'?kana:en;
 const button=(ja,en,kana)=>p.getByRole('button',{name:text(ja,en,kana),exact:true});
 const shot=async label=>{assert.equal(await p.evaluate(()=>document.querySelector('.sa-app')?.scrollWidth>innerWidth+1),false,label+' horizontal overflow');if(shots)await p.screenshot({path:shots+'/estate-'+width+(safe?'-safe':'')+'-'+label+'.jpg',type:'jpeg',quality:86})};
 try{await p.goto(url+'?lang='+locale);if(safe){const actual=await p.evaluate(()=>{const e=document.createElement('i');e.style.cssText='position:absolute;top:env(safe-area-inset-top);left:env(safe-area-inset-left);right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom)';document.body.append(e);const s=getComputedStyle(e),v={top:parseFloat(s.top),left:parseFloat(s.left),right:parseFloat(s.right),bottom:parseFloat(s.bottom)};e.remove();return v;});assert.deepEqual(actual,safe);}await p.locator('.sa-frontier-title').waitFor();const {s,key,price}=await p.evaluate(()=>window.prepare());await p.reload();await tap(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-city-field]').waitFor();assert.deepEqual(await save(),s);
 const approach=async()=>{const xy=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number),path=await p.evaluate(([s,x,y])=>window.path(s,x,y),[await save(),...xy]);assert(path?.length);await p.locator('[data-city-guide]').selectOption('player-home');for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}return path.length-1};
 const steps=await approach();assert(steps>0);await tap('[data-city-land-enter]');await p.locator('[data-city-property="available"]').waitFor();await tap('[data-city-land-buy]');await p.locator('[data-city-property="owned"]').waitFor();let current=await save();assert.equal(current.gold,s.gold-price);assert.equal(current.workshop[key].cityLand,true);await p.locator('[data-yard-size="5"]').waitFor();await shot('land');
 const buy=async(old,target,trigger,confirm,cancel,cost)=>{const before=await save();assert.equal(before.workshop[key].plot?.length??25,old**2);
 await tap(trigger);await shot('quote-'+target);await tap(cancel);assert.deepEqual(await save(),before,'cancel must not mutate state');
 await tap(trigger);await tap(confirm);await p.locator('[data-yard-size="'+target+'"]').waitFor();await p.waitForFunction(n=>document.querySelectorAll('[data-plot]').length===n,target**2);
 const a=await save();assert.equal(a.workshop[key].plot.length,target**2);assert.deepEqual([a.gold,a.goods.timber,a.goods.ore],[before.gold-cost[0],before.goods.timber-cost[1],before.goods.ore-cost[2]]);assert.deepEqual(a.workshop[key].plot.slice(0,old**2),before.workshop[key].plot??Array.from({length:25},()=>[]));await shot('estate-'+target);return a;};
 await buy(5,7,'[data-yard-expand]','[data-yard-expand-buy]',p.locator('[data-yard-expand-confirm] button').last(),[60,0,0]);
 await buy(7,9,'[data-yard-expand-large]','[data-yard-expand-large-buy]','[data-yard-expand-large-cancel]',[180,12,8]);
 for(const [old,target,cost] of [[9,11,[240,16,10]],[11,13,[320,20,12]],[13,15,[420,26,16]]])await buy(old,target,'[data-yard-estate-expand="'+target+'"]','[data-yard-estate-buy="'+target+'"]','[data-yard-estate-cancel]',cost);
 assert.equal(await p.locator('[data-yard-estate-expand]').count(),0);assert.equal(await p.locator('[data-plot]').count(),225);
 const xy=async(x,y)=>p.evaluate(([x,y])=>window.xy(x,y),[x,y]);
 const coord=async(x,y)=>{for(const [axis,value] of [['x',x],['y',y]]){const b=p.locator('[data-yard-coordinate="'+axis+'"]');if(safe){await b.scrollIntoViewIfNeeded();await safeControl(b);}await b.selectOption({value:String(value)});}await p.waitForFunction(()=>{const b=document.querySelector('[data-yard-scroll]');return b.scrollWidth>b.clientWidth});assert.equal(await p.locator('[data-yard-coordinate="x"]').inputValue(),String(x));assert.equal(await p.locator('[data-yard-coordinate="y"]').inputValue(),String(y));};
 const a=await xy(13,13),b=await xy(14,14);
 await coord(13,13);await tap('[data-yard-area-mode]');await tap('[data-area-start]');await coord(14,14);await p.waitForFunction(()=>document.querySelectorAll('[data-area-preview="valid"]').length===4);
 const overview=await p.locator('[data-plot="'+b+'"]').boundingBox();assert(overview.width>=96&&overview.height>=48,'zoom makes precise targets');await p.waitForFunction(({i,safe})=>{const tile=document.querySelector('[data-plot="'+i+'"]');const b=tile.getBoundingClientRect();const x=b.left+b.width/2,y=b.top+b.height/2;if(x<(safe?.left??0)||y<(safe?.top??0)||x>innerWidth-(safe?.right??0)||y>innerHeight-(safe?.bottom??0))return false;for(let parent=tile.parentElement;parent;parent=parent.parentElement){const box=parent.getBoundingClientRect(),style=getComputedStyle(parent);if(/auto|hidden|scroll|clip/.test(style.overflowY)&&(y<box.top||y>box.bottom))return false;if(/auto|hidden|scroll|clip/.test(style.overflowX)&&(x<box.left||x>box.right))return false;}return true},{i:b,safe});await shot('far-corner-zoom');
 const beforeFloor=await save();await tap('[data-area-apply]');await p.waitForFunction(({k,id,key})=>JSON.parse(localStorage.getItem(key)).slots[0].workshop[k].plot[id].length===1,{k:key,id:b,key:KEY});
 await tap('[data-yard-undo]');assert.equal((await save()).workshop[key].plot[b].length,0);assert.equal((await save()).gold,beforeFloor.gold);await tap('[data-yard-redo]');assert.equal((await save()).workshop[key].plot[b].length,1);
 await tap(p.locator('[data-yard-mode-bar]').getByRole('button',{name:text('建築','Build','けんちく'),exact:true}));await coord(13,13);await tap(button('ここから試し歩き','Test walk here','ためしあるき'));await p.locator('[data-yard-camera="focus"]').waitFor();
 const initialWalk=await save();await p.locator('[data-ground-cell="'+a+'"] [data-yard-hero-face]').waitFor();await tap('[data-yard-walk="1"]');await p.locator('[data-ground-cell="'+(await xy(14,13))+'"] [data-yard-hero-face]').waitFor();assert.deepEqual(await save(),initialWalk);
 await shot('trial-walk');await tap(button('建築に戻る','Resume building','けんちくに もどる'));await p.locator('[data-yard-camera="overview"]').waitFor();await tap('[data-city-property-back]');await p.locator('[data-city-field]').waitFor();
 const final=await save();await tap(p.locator('.sa-status > button').first());await p.locator('.sa-frontier-title').waitFor();await tap(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-city-field]').waitFor();assert.deepEqual(await save(),final);await approach();await tap('[data-city-land-enter]');await p.locator('[data-yard-size="15"]').waitFor();assert.deepEqual(await save(),final);await shot('resume');
 assert.deepEqual(errors,[]);console.log('PASS actual town estate',width,height,locale,'physical steps',steps,safe?'emulated device insets '+JSON.stringify(safe):'ordinary viewport','5→7→9→11→13→15, precise far building/walk, cancel/fees/undo/save JS0');}catch(error){console.error('estate browser failure',width,height,locale,safe,JSON.stringify(errors));try{console.error((await p.locator('body').innerText({timeout:1500})).slice(0,1200));if(shots)await p.screenshot({path:shots+'/failure-'+width+(safe?'-safe':'')+'.jpg',type:'jpeg',quality:80,timeout:2500})}catch{}throw error;}finally{await context.close();}
}
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
