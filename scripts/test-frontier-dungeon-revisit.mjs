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
import {fieldFloor,terrainAt} from './frontierWorld';
import {recordFor} from './delve';
import {revisitBranches,revisitOptions,revisitRecord,revisitSample} from './dungeonRevisit';
import {ACADEMY_WORLD,addressKey,ENTRY_CELL,floorKey,townAt,neighbor,dayAt} from './world';
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const check=(x,m)=>{if(!x)throw Error(m)},go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
const step=(s,cell)=>go(s,{type:'move',direction:'forward',target:cell});
const route=(s,path)=>path.reduce(step,s);
const keyFor=s=>floorKey(s.location,s.delve.floor);
const act=(s,o)=>({type:'plan-dungeon-revisit',source:s.delve.cell,target:o.target,depth:s.delve.floor,mode:o.mode,revision:s.revision});
function make(i,depth,id,calling='vanguard',time=18){
 let s=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1',calling},id);
 const loc=places[i];s.location=loc;s.homeGate=loc;s.knownTowns[addressKey(loc)]=loc;s.frontier.rules.weather=false;
 s.time=time;s.lastMealAt=time;s.frontier.hydration=time;s.fatigue=3;s.goods.fieldKit=3;s.goods.timber=5;s.goods.lantern=5;
 if(depth>1)s.deepest[addressKey(loc)]=depth-1;
 s=go(s,{type:'enter',floor:depth});return s;
}
function choose(s){
 const floor=fieldFloor(s),paths=new Map([[ENTRY_CELL,[]]]),queue=[ENTRY_CELL];
 for(const cell of queue)for(let d=0;d<4;d++){const n=neighbor(cell,d);if(!floor.open.has(n)||floor.features[n]||paths.has(n))continue;const path=[...paths.get(cell),n];if(path.length<=6){paths.set(n,path);queue.push(n)}}
 const branchesAt=cell=>revisitBranches(s.location,s.delve.floor,cell,[...floor.open]).filter(q=>terrainAt(s,q.target,s.delve.floor)==='floor');
 const options=[...paths].filter(([cell,path])=>path.length&&terrainAt(s,cell,s.delve.floor)==='floor'&&branchesAt(cell).length>=2).sort((a,b)=>a[1].length-b[1].length);
 if(!options.length)return null;
 const [source,path]=options[0],branches=branchesAt(source).slice(0,2);
 return {source,path,branches,prepare:[...path,...branches.flatMap(q=>[q.target,source])]};
}
function restore(s){check(saveAdventure(s,null)==='saved','save');const got=loadAdventures().find(x=>x.id===s.id);deleteAdventure(s.id);check(JSON.stringify(got)===JSON.stringify(s),'exact restore');return got}
function badSave(s,mut){const n=structuredClone(s);mut(n,n.floors[keyFor(s)].revisit);check(saveAdventure(n,null)==='unavailable','malformed revisit save')}
function waitDay(s,day){for(let i=0;dayAt(s.time)<=day&&i<24;i++)s=go(s,{type:'town-wait-hour',revision:s.revision});check(dayAt(s.time)>day,'next day');return s}
window.models=()=>{let tests=0,models=0,regions=new Set(),fixtures=[],natural=0;
 for(let i=0;i<6;i++)for(const depth of [1,2]){
 const start=make(i,depth,'rv'+i+'-'+depth,'vanguard',18),choice=choose(start);if(!choice)continue;
 regions.add(townAt(start.location).biome);fixtures.push([i,depth,choice.path.length]);
 const weather=structuredClone(start);weather.frontier.rules.weather=true;const actual=choose(weather);if(actual){const surveyed=route(weather,actual.prepare);const naturalOptions=revisitOptions(surveyed);check(naturalOptions.length===2&&naturalOptions.every(q=>terrainAt(surveyed,q.target,depth)==='floor'),'natural weather floor options');natural++;}check(!revisitOptions(start).length,'entry/unknown rejected');
 check(!revisitRecord(restore(start)),'old save unchanged');
 let at=route(start,choice.prepare);check(!at.delve.encounter,'prepare ordinary path');const opts=revisitOptions(at);check(opts.length===2&&opts[0].target!==opts[1].target,'different physical branches');
 for(const q of opts){
 const plan=go(at,act(at,q)),record=revisitRecord(plan);
 check(record.target===q.target&&record.source===at.delve.cell&&plan.goods[q.cost]===at.goods[q.cost]-1,'exact selection/cost');
 check(play(plan,act(plan,q))===plan,'duplicate disabled');
 for(const change of [{source:0},{target:q.other},{revision:at.revision-1},{depth:depth+1},{mode:'invalid'}])check(play(at,{...act(at,q),...change})===at,'forged action rejected');
 const poor=structuredClone(at);poor.goods[q.cost]=0;check(play(poor,act(poor,q))===poor,'missing tool');
 const unarmed=structuredClone(plan);unarmed.time+=24;unarmed.lastMealAt=unarmed.time;unarmed.frontier.hydration=unarmed.time;
 const stayed=step(unarmed,q.target);check(!revisitRecord(stayed).claimedAt,'overnight without exit not rewarded');
 const same=step(plan,q.target);check(!revisitRecord(same).claimedAt,'same-day not rewarded');
 for(const mutate of [(n,x)=>x.target=0,(n,x)=>x.mode='invalid',(n,x)=>x.other=x.target,(n,x)=>x.claimedAt=n.time,(n,x)=>x.departedAt=n.time+1,(n,x)=>x.target=x.source,(n,x)=>n.floors[keyFor(n)].seen=n.floors[keyFor(n)].seen.filter(v=>v!==x.target)])badSave(plan,mutate);
 const left=go(restore(plan),{type:'leave-delve'});check(left.floors[keyFor(plan)].revisit.departedAt!==undefined&&JSON.stringify(left.goods)===JSON.stringify(plan.goods),'exit arms only');
 const later=waitDay(left,dayAt(record.plannedAt)),entered=go(later,{type:'enter',floor:depth});
 const current=route(entered,choice.path);check(!current.delve.encounter,'safe revisit');
 const opposite=step(step(current,q.other),choice.source);check(!revisitRecord(opposite).claimedAt,'other edge not claimed');
 const reverseStart=structuredClone(current);reverseStart.delve.cell=q.target;reverseStart.delve.previous=choice.source;
 const reverse=step(reverseStart,choice.source);check(!revisitRecord(reverse).claimedAt,'reverse edge not rewarded');
 const plain=structuredClone(current);delete plain.floors[keyFor(current)].revisit;
 const normal=step(plain,q.target),done=step(current,q.target);
 check(revisitRecord(done).claimedAt!==undefined,'next-day exact edge claim');
 check(done.delve.light===normal.delve.light&&done.delve.threat===normal.delve.threat&&done.hp===normal.hp&&done.time===normal.time&&done.rng===normal.rng,'unchanged movement rules');
 const good=revisitSample(done);
 check(q.mode==='rest'?normal.fatigue-done.fatigue===Math.min(2,normal.fatigue)&&JSON.stringify(done.goods)===JSON.stringify(normal.goods):done.goods[good]-normal.goods[good]===1&&done.fatigue===normal.fatigue,'branch-specific reward');
 const back=step(done,choice.source),repeat=step(restore(back),q.target);check(revisitRecord(repeat).claimedAt===revisitRecord(done).claimedAt&&repeat.goods[good]===done.goods[good],'no repeated reward');
 const dark=structuredClone(current);dark.delve.light=0;dark.delve.threat=8;
 const darkPlain=structuredClone(dark);delete darkPlain.floors[keyFor(dark)].revisit;
 const hazard=step(dark,q.target),control=step(darkPlain,q.target);
 check(hazard.delve.encounter&&JSON.stringify(hazard.delve.encounter)===JSON.stringify(control.delve.encounter)&&!revisitRecord(hazard).claimedAt,'encounter not rewarded');
 const heat=structuredClone(current);heat.frontier.alterations[keyFor(heat)]={dug:[],patches:{[q.target]:{terrain:'heat',until:null}}};
 const heatPlain=structuredClone(heat);delete heatPlain.floors[keyFor(heat)].revisit;
 const exposed=step(heat,q.target),exposedControl=step(heatPlain,q.target);check(exposed.hp<heat.hp&&exposed.hp===exposedControl.hp&&!revisitRecord(exposed).claimedAt,'terrain hazard unchanged and no reward');
 tests+=26;models++;
 }
 for(const calling of ['scout','naturalist','artisan']){
 const hero=route(make(i,depth,'job'+i+depth+calling,calling),choice.prepare);const available=revisitOptions(hero);check(available.find(x=>x.mode===(calling==='artisan'?'sample':'rest')).cost===null,'calling saves cost');tests++;
 }
 const equip=go(start,{type:'leave-delve'});equip.gear.push({id:'test-hammer',slot:'weapon',weapon:'hammer',rarity:'common',power:1,found:1});const fitted=go(equip,{type:'equip',id:'test-hammer'});const reached=route(go(fitted,{type:'enter',floor:depth}),choice.prepare);check(revisitOptions(reached).find(q=>q.mode==='sample').cost===null&&revisitOptions(reached).find(q=>q.mode==='rest').cost==='fieldKit','equipped hammer distinct from calling');tests++;
 }
 return {tests,models,regions:[...regions],fixtures,natural};
};

const host=document.querySelector('#game'),root=createRoot(host);let s,lang=0,generation=0;
const noop=()=>{};
function Commit({generation,revision,locale,children}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,locale].join(':')},[generation,revision,locale]);return children}
function render(){const t=v=>v[lang]??v[0];root.render(<Commit key={generation} generation={generation} revision={s.revision} locale={lang}><AdventurePlay state={s} t={t} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={noop} back={noop} saveResult="saved" retrySave={noop}/></Commit>)}
window.expected=()=>[generation,s.revision,lang].join(':');
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','real save');s=n;render();return true}
window.start=(i,l,mode)=>{localStorage.clear();s=make(i,1,'revisit-ui',mode===0?'scout':'artisan',21);lang=l;generation++;check(saveAdventure(s,null)==='saved','fixture');render();return window.expected()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);generation++;render();return window.expected()};
window.read=()=>structuredClone(s);
window.info=()=>({choice:choose(s),opts:revisitOptions(s),record:revisitRecord(s)});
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
 const modelPage=await browser.newPage();await modelPage.goto(url);await modelPage.waitForFunction(()=>typeof window.models==='function');
 const results=await modelPage.evaluate(()=>window.models());console.log('MODEL',JSON.stringify(results));await modelPage.close();
 assert(results.models>=10);assert.equal(results.regions.length,6);assert(results.natural>=2);
 const regions=results.fixtures.filter(x=>x[1]===1).map(x=>x[0]);
 if(process.env.MODEL_ONLY)process.exitCode=0;
 else for(const [index,[width,height,lang]] of [[320,568,0],[390,844,1],[568,320,2],[844,390,0],[1200,850,1]].entries()){
 if(process.env.WIDTH&&Number(process.env.WIDTH)!==width)continue;
 const i=regions[index%regions.length],mode=index%2;
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.models==='function');
 const mounted=async(expected)=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
 const read=()=>p.evaluate(()=>window.read()),info=()=>p.evaluate(()=>window.info());
 const tap=async locator=>{const x=typeof locator==='string'?p.locator(locator):locator;await mounted();await x.scrollIntoViewIfNeeded();width<1200?await x.tap():await x.click();await mounted()};
 const restore=async(expected)=>{const old=await p.getAttribute('#game','data-committed'),next=await p.evaluate(()=>window.restore());assert.notEqual(old,next);await mounted(next);assert.deepEqual(await read(),expected)};
 const move=async targets=>{for(const cell of targets){const dir=await p.evaluate(c=>window.direction(c),cell);assert.notEqual(dir,undefined);await tap(['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][dir]);assert.equal((await read()).delve.cell,cell)}};
 const menu=async()=>tap(p.getByRole('button',{name:['探索メニュー','Explore options','たんさく メニュー'][lang],exact:true}));
 const close=async()=>tap(p.locator('.sa-screen-dialog button').first());
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})};
 await mounted(await p.evaluate(([i,l,m])=>window.start(i,l,m),[i,lang,mode]));await p.locator('.sa-delve[data-mode="explore"]').waitFor();
 const {choice}=await info();assert(choice);
 await menu();assert.equal(await p.locator('[data-revisit-mode]').count(),0);await close();
 await move(choice.prepare);const opts=(await info()).opts;assert.equal(opts.length,2);const q=opts[mode];assert.equal(q.cost,null);
 await menu();const mark=p.locator('[data-revisit-mode="'+q.mode+'"]');await mark.scrollIntoViewIfNeeded();assert(await mark.isEnabled());await shot('choose-revisit-route');await tap(mark);
 const plan=await read();assert.equal((await info()).record.source,choice.source);assert.equal((await info()).record.target,q.target);await close();
 await restore(plan);
 const showMap=async(status)=>{await tap(p.getByRole('button',{name:['見取り図','Automap','みとりず'][lang],exact:true}));const map=p.locator('.sa-screen-dialog .sa-minimap');await map.locator('[data-revisit-map]').scrollIntoViewIfNeeded();assert.equal(await map.locator('[data-revisit-map]').getAttribute('data-revisit-map'),status);assert.equal(await map.locator('[data-revisit-cell=source]').count(),1);assert.equal(await map.locator('[data-revisit-cell=target]').count(),1);const cells=map.locator('.sa-maze > span');assert.equal(await cells.nth(choice.source).getAttribute('data-revisit-arrow'),['↑','→','↓','←'][q.direction]);assert.equal(await cells.nth(q.target).getAttribute('data-revisit-arrow'),status==='claimed'?'✓':q.mode==='rest'?'＋':'◇');await shot('map-'+status);await close()};
 await showMap('planned');
 await tap(p.getByRole('button',{name:['地上へ戻る','Return to town','ちじょうへ もどる'][lang],exact:true}));assert.equal((await read()).delve,null);
 await tap(p.getByRole('button',{name:['町の案内','Town activities','まちの あんない'][lang],exact:true}));
 const record=Object.values((await read()).floors).find(r=>r.revisit).revisit;
 // The fixture starts late. If exit has not crossed midnight, wait in the actual
 // town guide rather than editing time. Most starts leave after midnight.
 const before=await read();assert(Math.floor(before.time/24)>Math.floor(record.plannedAt/24),'fixture must exit after midnight');
 await tap(p.getByRole('button',{name:['遺跡へ入る','Enter the ruins','いせきへ はいる'][lang],exact:true}));await p.locator('.sa-delve[data-mode="explore"]').waitFor();
 await move(choice.path);const prior=await read();await move([q.target]);const done=await read();assert(record.departedAt!==undefined);assert((await info()).record.claimedAt!==undefined);
 assert.equal(done.delve.threat,prior.delve.threat+1);
 await menu();assert.equal(await p.locator('[data-dungeon-revisit]').getAttribute('data-dungeon-revisit'),'claimed');
 await p.locator('[data-dungeon-revisit]').scrollIntoViewIfNeeded();await shot('claimed-revisit-route');await close();
 await restore(done);await showMap('claimed');await move([choice.source,q.target]);const repeat=await read();assert.equal((await info()).record.claimedAt,Object.values(done.floors).find(r=>r.revisit).revisit.claimedAt);
 assert.deepEqual(errors,[]);console.log('PASS actual movement / branch / exit / next-day revisit / exact save',width,height,i,q.mode,done.time);await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
