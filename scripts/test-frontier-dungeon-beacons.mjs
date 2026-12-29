import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {useLayoutEffect} from 'react';
import AdventurePlay from './Play';
import {GameMode} from '../../../types';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {fieldFloor} from './frontierWorld';
import {recordFor} from './delve';
import {beaconCells,beaconHere,beaconCoverage,beaconSite} from './dungeonBeacon';
import {ACADEMY_WORLD,addressKey,ENTRY_CELL,floorKey,townAt,neighbor} from './world';
import {ruinCondition} from './ruinConditions';
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const check=(x,m)=>{if(!x)throw Error(m)},go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
const act=s=>({type:'place-dungeon-beacon',cell:s.delve?.cell,depth:s.delve?.floor,revision:s.revision});
const step=(s,cell)=>go(s,{type:'move',direction:'forward',target:cell});
const route=(s,path)=>path.reduce(step,s);
const keyFor=s=>floorKey(s.location,s.delve.floor);
function make(i,depth,id){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1',calling:'vanguard'},id);const loc=places[i];
 s.location=loc;s.homeGate=loc;s.knownTowns[addressKey(loc)]=loc;s.frontier.rules.weather=false;
 s.goods.lantern=5;s.goods.ore=8;if(depth>1)s.deepest[addressKey(loc)]=depth-1;
 s=go(s,{type:'enter',floor:depth});if(depth===2){const f=fieldFloor(s);recordFor(s,depth).cleared=Object.keys(f.features).map(Number).filter(c=>['trap','runes'].includes(f.features[c]));}return s;
}
function choose(s){
 const floor=fieldFloor(s),paths=new Map([[ENTRY_CELL,[]]]),queue=[ENTRY_CELL];
 for(const cell of queue)for(let d=0;d<4;d++){const n=neighbor(cell,d);if(!floor.open.has(n)||(['trap','runes'].includes(floor.features[n])&&!recordFor(s,s.delve.floor).cleared.includes(n))||paths.has(n))continue;const path=[...paths.get(cell),n];if(path.length<=7){paths.set(n,path);queue.push(n)}}
 const options=[...paths].filter(([cell,path])=>path.length&&beaconCells(s.location,s.delve.floor,cell).includes(cell)&&beaconCells(s.location,s.delve.floor,cell).length>=2);
 check(options.length>=2,'two physical sites');
 let best=null;for(const [cell,path] of options)for(const [other,otherPath] of options){
  if(cell===other)continue;const a=beaconCells(s.location,s.delve.floor,cell),b=beaconCells(s.location,s.delve.floor,other);
  const count=(arr)=>path.filter(x=>arr.includes(x)).length;
  if(count(a)>=count(b)&&(!best||count(a)-count(b)>best.delta))best={cell,path,other,otherPath,a,b,delta:count(a)-count(b)};
 }
 check(best,'distinct repeated path coverage '+JSON.stringify([s.location,s.delve.floor,options]));return best;
}
function restore(s){check(saveAdventure(s,null)==='saved','save');const got=loadAdventures().find(x=>x.id===s.id);deleteAdventure(s.id);check(JSON.stringify(got)===JSON.stringify(s),'exact restore');return got}
function invalid(s,mutate){const n=structuredClone(s);mutate(n,n.floors[keyFor(s)]);check(saveAdventure(n,null)==='unavailable','bad beacon must reject')}
window.models=()=>{let checks=0,models=0,regions=[],deltas=[];
 for(let i=0;i<6;i++)for(const depth of [1,2]){
  const s=make(i,depth,'beacon-model-'+i+'-'+depth),choice=choose(s);regions.push(townAt(s.location).biome);
  check(recordFor(restore(s),depth).beacon===undefined,'legacy record has no new property');checks++;
  const at=route(s,choice.path),alternate=route(s,choice.otherPath);
  check(play(s,act(s))===s,'entry cannot place');checks++;
  check(beaconSite(at).length===choice.a.length,'physical chosen tile');const next=go(at,act(at)),other=go(alternate,act(alternate));
  check(next.goods.lantern===at.goods.lantern-1&&next.goods.ore===at.goods.ore-2&&next.delve.light===at.delve.light&&next.time===at.time&&next.gold===at.gold,'same state except materials and mark');
  check(beaconHere(next)===choice.cell&&beaconHere(other)===choice.other&&beaconCoverage(next).length===choice.a.length,'distinct placement');
  check(play(next,act(next))===next,'no duplicate');checks++;
  for(const bad of [{cell:choice.other},{depth:depth+1},{revision:at.revision-1}]){check(play(at,{...act(at),...bad})===at,'stale/remote action');checks++}
  for(const good of ['lantern','ore']){const n=structuredClone(at);n.goods[good]=0;check(play(n,act(n))===n,'unfunded');checks++}
  for(const value of [null,-1,ENTRY_CELL,0.5,'3',999]){invalid(next,(_,r)=>r.beacon=value);checks++}
  invalid(next,(_,r)=>r.seen=r.seen.filter(x=>x!==r.beacon));checks++;
  invalid(next,(n,r)=>{delete n.floors[keyFor(s)];n.floors['fake/'+depth]=r});checks++;
  const restored=restore(next),left=go(restored,{type:'leave-delve'}),again=go(left,{type:'enter',floor:depth});
  const plain=go(go(at,{type:'leave-delve'}),{type:'enter',floor:depth});
  const otherAgain=go(go(other,{type:'leave-delve'}),{type:'enter',floor:depth});
  const x=route(again,choice.path),y=route(plain,choice.path),z=route(otherAgain,choice.path);
  const oil=1+ruinCondition(s.location,depth).light;
  check(x.delve.light-y.delve.light===choice.path.filter(c=>choice.a.includes(c)).length*Math.min(1,Math.max(0,oil)),'exact revisit light saving');
  check(x.delve.light-z.delve.light===choice.delta*Math.min(1,Math.max(0,oil)),'chosen site advantage');
  check(x.delve.threat===y.delve.threat&&x.hp===y.hp&&x.fatigue===y.fatigue&&x.time===y.time,'same danger/time');
  const dark=structuredClone(again),darkPlain=structuredClone(plain);dark.delve.light=0;darkPlain.delve.light=0;
  dark.delve.threat=8;darkPlain.delve.threat=8;
  const darkAfter=step(dark,choice.path[0]),plainAfter=step(darkPlain,choice.path[0]);
  check(darkAfter.delve.light===0&&darkAfter.delve.threat===9&&darkAfter.delve.encounter&&JSON.stringify(darkAfter.delve.encounter)===JSON.stringify(plainAfter.delve.encounter),'darkness still triggers identical danger');
  check(play(darkAfter,act(darkAfter))===darkAfter,'cannot install in encounter');checks+=2;
  if(depth===2){const separate=go(left,{type:'enter',floor:1});check(beaconHere(separate)===undefined,'separate floor');checks++}
  const town=go(left,{type:'gate',world:'road-beacon-test'});const foreign=go(town,{type:'enter'});check(beaconHere(foreign)===undefined,'separate dungeon');checks++;
  check(play(left,act(left))===left,'not in dungeon');checks++;
  restore(x);deltas.push({region:townAt(s.location).biome,depth,save:x.delve.light-y.delve.light,advantage:x.delve.light-z.delve.light});models++;
 }return {models,regions:[...new Set(regions)],checks,deltas};}
const host=document.querySelector('#game'),root=createRoot(host);let s,lang=0,generation=0;
const noop=()=>{};
function Commit({generation,revision,locale,children}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,locale].join(':')},[generation,revision,locale]);return children}
function render(){const t=v=>v[lang]??v[0];root.render(<Commit key={generation} generation={generation} revision={s.revision} locale={lang}><AdventurePlay state={s} t={t} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={noop} back={noop} saveResult="saved" retrySave={noop}/></Commit>)}
window.expected=()=>[generation,s.revision,lang].join(':');
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','real save');s=n;render();return true}
window.start=(i,l)=>{localStorage.clear();s=make(i,1,'beacon-ui');lang=l;generation++;check(saveAdventure(s,null)==='saved','fixture');render();return window.expected()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);generation++;render();return window.expected()};
window.read=()=>structuredClone(s);
window.info=()=>({choice:choose(s),beacon:beaconHere(s),site:beaconSite(s),coverage:beaconCoverage(s),oil:1+ruinCondition(s.location,s.delve.floor).light});
window.lang=l=>{lang=l;render();return window.expected()};
window.direction=n=>[0,1,2,3].find(d=>neighbor(s.delve.cell,d)===n);
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const bundle=outputFiles.find(x=>x.path.endsWith('.js'))?.text??outputFiles[0].text,css=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'].map(x=>readFileSync(dir+'/'+x,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="game" class="sa-app sa-playing" style="height:100dvh;display:flex;flex-direction:column;min-height:0"></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',bundle);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height,i,lang] of [[320,568,0,0],[390,844,1,1],[568,320,2,2],[844,390,3,0],[1200,850,5,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.models==='function');
 if(width===320||process.env.WIDTH){const m=await p.evaluate(()=>window.models());assert.equal(m.models,12);assert.equal(m.regions.length,6);assert(m.deltas.filter(d=>d.advantage>0).length>=6);console.log('PASS all site, placement and two-floor region models',m)}
 const mounted=async(expected)=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
 const read=()=>p.evaluate(()=>window.read()),info=()=>p.evaluate(()=>window.info());
 const tap=async locator=>{const x=typeof locator==='string'?p.locator(locator):locator;await mounted();await x.scrollIntoViewIfNeeded();width<1200?await x.tap():await x.click();await mounted()};
 const restore=async(expected)=>{const old=await p.getAttribute('#game','data-committed'),next=await p.evaluate(()=>window.restore());assert.notEqual(old,next);await mounted(next);assert.deepEqual(await read(),expected)};
 const start=async()=>{await mounted(await p.evaluate(([i,l])=>window.start(i,l),[i,lang]));await p.locator('.sa-delve[data-mode="explore"]').waitFor();};
 const move=async targets=>{for(const cell of targets){const dir=await p.evaluate(c=>window.direction(c),cell);assert.notEqual(dir,undefined);await tap(['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][dir]);assert.equal((await read()).delve.cell,cell)}};
 const menu=async()=>tap(p.getByRole('button',{name:['探索メニュー','Explore options','たんさく メニュー'][lang],exact:true}));
 const close=async()=>tap(p.locator('.sa-screen-dialog button').first());
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})};
 const returnToRuins=async()=>{
  await tap(p.getByRole('button',{name:['地上へ戻る','Return to town','ちじょうへ もどる'][lang],exact:true}));assert.equal((await read()).delve,null);
  await tap(p.getByRole('button',{name:['町の案内','Town activities','まちの あんない'][lang],exact:true}));
  await tap(p.getByRole('button',{name:['遺跡へ入る','Enter the ruins','いせきへ はいる'][lang],exact:true}));await p.locator('.sa-delve[data-mode="explore"]').waitFor();
 };
 await start();const base=await read(),initial=await info(),{choice,oil}=initial;
 await menu();assert(await p.locator('[data-place-beacon]').isDisabled());await close();
 await move(choice.path);const before=await read();await menu();assert(await p.locator('[data-place-beacon]').isEnabled());
 await p.locator('[data-place-beacon]').scrollIntoViewIfNeeded();await shot('choose-site');await tap('[data-place-beacon]');const installed=await read();
 assert.equal(installed.goods.lantern,before.goods.lantern-1);assert.equal(installed.goods.ore,before.goods.ore-2);assert.equal(installed.delve.light,before.delve.light);
 assert.equal(await p.locator('[data-beacon-coverage]').getAttribute('data-beacon-coverage'),String(choice.a.length));await close();
 await restore(installed);assert.equal((await info()).beacon,choice.cell);assert(await p.locator('[data-beacon-lit]').count()>0);
 await returnToRuins();const again=await read();await move(choice.path);
 const visited=await read(),covered=choice.path.filter(c=>choice.a.includes(c)).length;
 assert.equal(again.delve.light-visited.delve.light,choice.path.length*Math.max(0,oil)-covered*Math.min(1,Math.max(0,oil)));
 assert.equal(await p.locator('[data-landmark=beacon]').count(),1);await shot('revisited-lit-route');await restore(visited);
 await move([choice.path.at(-2)??base.delve.cell]);assert.equal(await p.locator('[data-landmark=beacon]').count(),1);await shot('physical-beacon');
 // Identical ordinary route and alternative site from a separate legitimate, unchanged fixture.
 await start();await move(choice.path);const ordinary=await read();assert.equal(ordinary.delve.threat,visited.delve.threat);assert.equal(ordinary.hp,visited.hp);
 assert.equal(visited.delve.light-ordinary.delve.light,covered*Math.min(1,Math.max(0,oil)));
 await start();await move(choice.otherPath);await menu();await tap('[data-place-beacon]');await close();await returnToRuins();await move(choice.path);
 const other=await read();assert.equal(visited.delve.light-other.delve.light,choice.delta*Math.min(1,Math.max(0,oil)));assert.equal(other.delve.threat,visited.delve.threat);
 assert.deepEqual(errors,[]);console.log('PASS physical route selection, exact paid placement, normal exit/revisit and two placements',width,height,lang,'light',ordinary.delve.light,other.delve.light,visited.delve.light,'coverage',covered,'advantage',choice.delta);
 await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
