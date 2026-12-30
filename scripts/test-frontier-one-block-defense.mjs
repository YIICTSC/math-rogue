import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock} from '${dir}/oneBlockState';
import {TRAVEL_REGIONS,TRAVEL_ROUTES,LANDING,TICKET_RECIPES,expeditionNodes,returnDistance,tripCargo,routeBetween,expeditionOpen} from '${dir}/oneBlockExpedition';
import {DEFENSE_REWARD,defenseDistance} from '${dir}/oneBlockDefense';
import {oneBlockDefenseVoiceCue} from '${dir}/oneBlockDefenseVoice';
import {audioService} from './src/services/audioService';
import {defaultCharacter,startAdventure} from '${dir}/state';
import {saveAdventure} from '${dir}/save';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'life-proof');
 s=gather(s);
 for(const cell of ['1,0','0,1','-1,0'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=go(s,{type:'fixture',cell:'1,0',fixture:'workbench'});
 s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'fixture',cell:'0,1',fixture:'chest'});s=go(s,{type:'fixture',cell:'-1,0',fixture:'garden'});
 s=go(s,{type:'plant',cell:'-1,0'});s=go(s,{type:'rest'});s=go(s,{type:'rest'});s=go(s,{type:'harvest',cell:'-1,0'});
 s=gather(s);s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'floor',cell:'0,-1',surface:'soil'});s=move(s,'0,-1');
 for(const cell of ['1,-1','-1,-1'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=waitFor(s,p=>[7,8].includes(p.time%24));
 assert(Object.keys(s.tiles).length===7&&s.stock.plank===2&&s.stock.wood===1,'fixture prep');
 return s;
}
function firstResident(s){
 assert(step(s,{type:'fixture',cell:'1,-1',fixture:'bed'})===s,'bed before eight tiles');
 s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu?.joinedAt===undefined&&s.residents.koharu?.bed==='1,-1','visitor arrival');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'visitor cannot work');
 s=go(s,{type:'invite',id:'koharu'});assert(s.residents.koharu.trust===1,'invite trust');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'untrusted cannot work');
 s=go(s,{type:'talk',id:'koharu'});assert(step(s,{type:'talk',id:'koharu'})===s,'daily talk');
 s=go(s,{type:'gift',id:'koharu'});assert(s.residents.koharu.trust===4,'gift trust');
 const seed=s.stock.seed,grain=s.stock.grain,time=s.time,energy=s.energy;
 s=go(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'});
 assert(s.stock.seed===seed-1&&s.stock.grain===grain-1&&s.time===time&&s.energy===energy,'real commissioned planting');
 s=go(s,{type:'rest'});s=go(s,{type:'rest'});
 assert(step(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===s,'daily quota even when mature');
 const worked=islandDay(s);s=waitFor(s,p=>islandDay(p)>worked&&residentRoutine(p,'koharu')?.working);
 const before=s.stock.grain,harvests=s.crops;
 s=go(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(s.stock.grain===before+2&&s.crops===harvests+1&&s.residents.koharu.workCount===2,'commission harvest yields minus fee');
 return s;
}
function grow(s,count){
 for(let i=0;Object.keys(s.tiles).length<count&&i<200;i++){
   if(!s.stock.soil)s=gather(s);
   const target=frontierCells(s).find(c=>walkRoute(s,c,true)!==null);
   assert(target,'reachable edge');
   s=approach(s,target);s=go(s,{type:'floor',cell:target,surface:'soil'});
 }
 assert(Object.keys(s.tiles).length===count,'growth count');return s;
}

function facility(s,kind){
 for(const cell of Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null)){
   let n=approach(s,cell);if(n.player===cell)continue;
   const r=step(n,{type:'fixture',cell,fixture:kind});
   if(r!==n){assert(validOneBlock(r),'invalid '+kind);return {before:n,cell,after:r};}
 }
 throw Error('no site for '+kind);
}
function prepTravel(){
 let s=firstResident(prep());s=grow(s,14);
 for(let i=0;i<80&&(s.stock.wood<5||s.stock.stone<4||s.stock.grain<10);i++)s=gather(s);
 assert(s.stock.wood>=5&&s.stock.stone>=4&&s.stock.grain>=10,'travel resources');
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});s=go(s,{type:'make-planks'});
 s=go(s,{type:'rest'});
 const shop=facility(s,'skyshop'),dock=facility(shop.after,'dock');
 return {initial:shop.before,shop:shop.cell,dock:dock.cell,built:dock.after};
}
function proof(s,region){
 const shop=Object.entries(s.tiles).find(([,t])=>t.fixture==='skyshop')[0];
 const dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 s=approach(s,shop);
 for(let j=0;j<TRAVEL_ROUTES[region].cost;j++)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,dock);const islandCell=s.player,tickets=s.tickets,stock=JSON.stringify(s.stock);
 s=go(s,{type:'depart',region});
 assert(s.tickets===tickets-TRAVEL_ROUTES[region].cost&&s.activeTrip.region===region&&s.activeTrip.returnCell===islandCell,'ticket & region');
 assert(step(s,{type:'gather'})===s&&step(s,{type:'depart',region})===s,'island and repeat blocked');
 assert(step(s,{type:'expedition-collect'})===s,'no free gather at landing');
 const nodes=expeditionNodes(region,s.tripSerial);
 assert(nodes.length===4&&new Set(nodes.map(n=>n.cell)).size===4,'finite nodes');
 const target=nodes[0].cell;
 s=go(s,{type:'expedition-move',cell:target});assert(step(s,{type:'expedition-return'})===s,'cannot return away');
 s=go(s,{type:'expedition-collect'});
 assert(step(s,{type:'expedition-collect'})===s&&JSON.stringify(s.stock)===stock,'no duplicate or early cargo');
 const cargo=tripCargo(region,s.tripSerial,s.activeTrip.collected);
 const nearClosing=structuredClone(s);
 nearClosing.activeTrip.spent=TRAVEL_ROUTES[region].budget-returnDistance(region,target);
 nearClosing.time=nearClosing.activeTrip.startedAt+nearClosing.activeTrip.spent;
 assert(validOneBlock(nearClosing),'reserve exact return valid');
 const blocked=nodes.filter(n=>n.cell!==target).find(n=>step(nearClosing,{type:'expedition-move',cell:n.cell})===nearClosing);
 assert(blocked,'reserve rejects unsafe detour');
 assert(validOneBlock(go(nearClosing,{type:'expedition-move',cell:LANDING})),'reserved landing path remains');
 assert(saveOneBlock(s,null)==='saved','mid-trip save');let reload=loadOneBlock();assert(reload?.activeTrip?.cell===target&&reload.activeTrip.collected.length===1,'midtrip reload');
 reload=go(reload,{type:'expedition-move',cell:LANDING});const returned=go(reload,{type:'expedition-return'});
 assert(returned.activeTrip===null&&returned.player===islandCell&&returned.receipts.length===1&&returned.successfulTrips===1,'exact island return');
 for(const [k,v] of Object.entries(cargo))assert(returned.receipts[0].delivered[k]===v,'actual delivered '+k);
 assert(step(returned,{type:'expedition-return'})===returned,'return replay blocked');
 assert(saveOneBlock(returned,s.revision)==='saved','return saved');assert(saveOneBlock(s,s.revision)==='changed','stale checkpoint rejected');
 localStorage.removeItem('${KEY}');
 return returned;
}

function returnFromTrip(s){
 const shop=Object.entries(s.tiles).find(([,t])=>t.fixture==='skyshop')[0];
 const dock=Object.entries(s.tiles).find(([,t])=>t.fixture==='dock')[0];
 s=approach(s,shop);
 for(let j=0;j<2;j++)s=go(s,{type:'ticket',material:'grain'});
 s=approach(s,dock);s=go(s,{type:'depart',region:'grove'});
 s=go(s,{type:'expedition-move',cell:expeditionNodes('grove',s.tripSerial)[0].cell});
 s=go(s,{type:'expedition-collect'});
 const legacy=structuredClone(s);legacy.version=3;for(const k of ['defenseSerial','defenseWins','defenseNextDay','activeDefense','lastDefense'])delete legacy[k];
 const migrated=migrateOneBlock(legacy);assert(migrated?.version===6&&JSON.stringify(migrated.activeTrip)===JSON.stringify(s.activeTrip),'v3 active trip migration');
 s=go(s,{type:'expedition-move',cell:LANDING});s=go(s,{type:'expedition-return'});
 return s;
}
function prepareDefense(){
 let s=returnFromTrip(prepTravel().built);
 for(let i=0;i<80&&(s.stock.wood<2||s.stock.stone<4);i++)s=gather(s);
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});s=go(s,{type:'rest'});
 const b=facility(s,'lookout');
 return b;
}
function model(s){
 s=move(s,CORE);
 while(s.energy<8)s=go(s,{type:'rest'});
 const initial=structuredClone(s);
 s=go(s,{type:'defense-start'});
 assert(s.activeDefense.wave===0&&s.activeDefense.hp===2&&s.activeDefense.coreHp===4,'warning then encounter');
 assert(step(s,{type:'rest'})===s&&step(s,{type:'gather'})===s&&step(s,{type:'expedition-return'})===s&&step(s,{type:'defense-start'})===s,'ordinary actions and repeated start blocked');
 let invalid=structuredClone(s);invalid.activeDefense.enemy='999,999';assert(!validOneBlock(invalid),'bad enemy rejected');
 invalid=structuredClone(s);invalid.activeDefense.coreHp=0;assert(!validOneBlock(invalid),'dead core active rejected');
 assert(step(s,{type:'defense-strike'})===s,'remote attack rejected');
 const stone=s.stock.stone;
 s=go(s,{type:'defense-ward'});assert(s.stock.stone===stone-1&&s.activeDefense.ward,'ward costs stone');
 assert(step(s,{type:'defense-ward'})===s,'ward no stacking');
 assert(saveOneBlock(s,null)==='saved','defense saved');
 const savedState=s; s=loadOneBlock();assert(s.activeDefense.turns===1,'resumed exact turn');
 for(let i=0;i<72&&s.activeDefense;i++){
  s=go(s,{type:near(s.player,s.activeDefense.enemy)&&s.energy>0?'defense-strike':'defense-breathe'});
 }
 assert(s.lastDefense.won&&s.defenseWins===1&&s.player===CORE,'two waves defeated');
 for(const [key,value] of Object.entries(s.lastDefense.delivered))assert(value===DEFENSE_REWARD[key]&&s.stock[key]===initial.stock[key]+value-(key==='stone'?1:0),'resource receipt '+key);
 assert(step(s,{type:'defense-start'})===s&&step(s,{type:'defense-strike'})===s,'same day / completed replay blocked');
 assert(saveOneBlock(s,savedState.revision)==='saved'&&saveOneBlock(savedState,savedState.revision)==='changed','stale save rejected');
 localStorage.removeItem('${KEY}');
 s=waitFor(s,p=>islandDay(p)>=p.defenseNextDay&&p.energy>=3);
 const before=JSON.stringify(s.tiles),stock=JSON.stringify(s.stock);
 s=go(s,{type:'defense-start'});
 for(let i=0;i<72&&s.activeDefense;i++)s=go(s,{type:'defense-breathe'});
 assert(s.lastDefense.won===false&&s.defenseWins===1&&s.player===CORE&&JSON.stringify(s.tiles)===before&&JSON.stringify(s.stock)===stock,'loss leaves island safe and no reward');
 s=go(s,{type:'rest'});assert(validOneBlock(s),'can immediately rest after loss');
}
function defenseVoiceModel(initial){
 let s=move(initial,CORE);while(s.energy<8)s=go(s,{type:'rest'});
 let cues=0,strikes=0,wards=0,silent=0,denied=0,winning=0;
 const checked=a=>{const before=s,next=step(before,a),c=oneBlockDefenseVoiceCue(before,next,a);
  if(next===before){assert(c===null,'rejected/replayed/non-action voice');denied++;return;}
  assert(JSON.stringify(before)!==JSON.stringify(next),'real action before/after');
  if(!before.activeDefense||!next.activeDefense){assert(c===null,'no cue on defense start / victory / loss / retreat');if(next.lastDefense?.won&&!next.activeDefense)winning++;s=next;return;}
  assert(c&&c.revision===next.revision,'accepted continuing turn has its own revision');cues++;
  if(a.type==='defense-strike'){
   assert(c.events.length===1&&c.events[0].from.side==='hero'&&c.events[0].to.side==='foe'&&c.events[0].art==='slash'&&c.events[0].hp<0,'real strike only');strikes++;
  }else if(a.type==='defense-ward'){
   assert(c.events.length===1&&c.events[0].art==='guard'&&next.stock.stone===before.stock.stone-1,'real paid ward only');wards++;
  }else{assert(c.events.length===0,'move/breathe/meal remain silent');silent++;}
  assert(oneBlockDefenseVoiceCue(next,next,a)===null,'same revision cannot replay');s=next;
 };
 checked({type:'defense-strike'});checked({type:'defense-start'});checked({type:'defense-start'});checked({type:'defense-strike'});checked({type:'defense-ward'});checked({type:'defense-ward'});
 for(let i=0;i<72&&s.activeDefense;i++)checked({type:near(s.player,s.activeDefense.enemy)&&s.energy>0?'defense-strike':'defense-breathe'});
 assert(s.lastDefense.won&&strikes>=2&&wards===1&&silent>=1&&denied>=4&&winning===1,'two waves and silent/denied paths');checked({type:'defense-strike'});
 // A losing/retreat result is not an opportunity to emit a stale shout.
 s=waitFor(s,p=>islandDay(p)>=p.defenseNextDay&&p.energy>=3);checked({type:'defense-start'});checked({type:'defense-retreat'});assert(!s.activeDefense&&!s.lastDefense.won,'retreat ends without voice');
 return {cues,strikes,wards,silent,denied,winning};
}
if(new URLSearchParams(location.search).has('voiceproof')){
 window.defenseVoiceProof={requests:[],pcm:[],se:[]};audioService.setVoiceVolume(1);
 const NativeWorker=window.Worker;
 window.Worker=class VoiceWorker{constructor(url,opts){if(!String(url).endsWith('/kotoba-chibi/worker.js'))return new NativeWorker(url,opts);this.timers=new Set()}
  postMessage(data){window.defenseVoiceProof.requests.push(data);const id=setTimeout(()=>{this.timers.delete(id);this.onmessage?.({data:{id:data.id,audio:new Float32Array(24000),sampleRate:24000}})},10);this.timers.add(id)}
  terminate(){for(const t of this.timers)clearTimeout(t);this.timers.clear()}};
 const nativeStart=AudioBufferSourceNode.prototype.start,nativeStop=AudioBufferSourceNode.prototype.stop;
 AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.sampleRate===24000&&this.buffer.length===24000){this.__defenseVoice={started:performance.now(),stopped:false,rate:this.playbackRate.value};window.defenseVoiceProof.pcm.push(this.__defenseVoice)}return nativeStart.apply(this,args)};
 AudioBufferSourceNode.prototype.stop=function(...args){if(this.__defenseVoice){this.__defenseVoice.stopped=true;this.__defenseVoice.stopAt=performance.now()}return nativeStop.apply(this,args)};
 audioService.playAttackEffectSound=sound=>window.defenseVoiceProof.se.push(['attack',sound]);audioService.playStatusEffectSound=sound=>window.defenseVoiceProof.se.push(['status',sound]);
 audioService.playSound=()=>{};audioService.playBGM=async()=>{};audioService.acquireBgmScene=()=>{const release=()=>{};release.update=()=>{};return release};
}
window.prepareDef=()=>{
 const b=prepareDefense();window.defenseVoiceModel=defenseVoiceModel(b.after);model(b.after);
 const old=structuredClone(b.before);old.version=3;for(const k of ['defenseSerial','defenseWins','defenseNextDay','activeDefense','lastDefense'])delete old[k];
 assert(migrateOneBlock(old)?.successfulTrips===1,'existing excursion receipts preserved');
 localStorage.setItem('${KEY}',JSON.stringify(old));
 const ordinary=startAdventure({...defaultCharacter(),name:'通常の冒険'},'normal-defense');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 window.plan={cell:b.cell};
};
window.near=near;
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;
if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{
   const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();
 })));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);}
}
const saved=(p)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);


try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.VOICE_PROOF_WIDTH||w===Number(process.env.VOICE_PROOF_WIDTH))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/'+(process.env.VOICE_PROOF?'?voiceproof=1':''));await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.prepareDef());console.log('One Block accepted defense voice model',await p.evaluate(()=>window.defenseVoiceModel));const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL),plan=await p.evaluate(()=>window.plan);
  await p.evaluate(()=>window.mount());
  const click=async(selector)=>{const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);if(width===1200)await b.click();else await b.tap();};
  await click('[data-ob-entry]');await p.locator('[data-one-block]').waitFor();
  if(process.env.VOICE_PROOF)await p.waitForFunction(()=>window.defenseVoiceProof.requests.length>=6);
  const ib=await p.locator('.ob-sky').boundingBox(),ip=await p.locator('[data-field-pad=ob-move]').boundingBox(),ic=await p.locator('.ob-controls').boundingBox();
  assert(ib.width>=width*.94&&ib.y+ib.height<=ip.y,'full-width island board before defense');
  assert(ip.x<width*.08&&ip.y+ip.height>=height-14&&ip.x+ip.width<=ic.x+1,'island pad bottom left');
  if(width===844||width===390)await shot('island-walk-'+width+'x'+height,p);

  await click('[data-ob-select="'+plan.cell+'"]');await click('[data-ob-action=lookout]');
  if(await p.locator('[data-ob-defense-home]').count())await click('[data-ob-defense-home]');
  const before=await saved(p);
  if(width===1200)await shot('defense-warning-desktop',p);
  await click('[data-ob-defense-start]');await p.locator('[data-ob-defense]').waitFor();
  const board=await p.locator('.ob-sky').boundingBox(),pad=await p.locator('[data-field-pad=ob-defense-move]').boundingBox(),panel=await p.locator('.ob-controls').boundingBox();
  assert(board.width>=width*.94&&board.y+board.height<=pad.y,'full-width movement board above controls');
  assert(pad.x<width*.08&&pad.y+pad.height>=height-14&&pad.x+pad.width<=panel.x+1,'left-bottom pad without overlapping actions');

  let d=await saved(p);assert.equal(d.version,6);assert.equal(d.activeDefense.wave,0);
  assert.equal(await p.locator('[data-ob-defense-action=defense-strike]').isEnabled(),false);
  if(process.env.VOICE_PROOF)assert.equal(await p.evaluate(()=>window.defenseVoiceProof.pcm.length),0,'defense arrival is silent');
  await click('[data-ob-defense-action=defense-ward]');
  d=await saved(p);assert.equal(d.stock.stone,before.stock.stone-1);assert.equal(d.activeDefense.turns,1);
  if(process.env.VOICE_PROOF){await p.waitForFunction(()=>window.defenseVoiceProof.pcm.length===1);const w=await p.evaluate(()=>window.defenseVoiceProof);assert(w.requests.some(r=>r.text==='まだだ!'&&r.voice==='mio'));assert(w.se.some(s=>s[0]==='status'&&s[1]==='block'),'original ward SE');}
  // Move one real connected tile and step back to defend the core.
  const direction=await p.locator('[data-ob-defense-move]:enabled').first().getAttribute('data-ob-defense-move');
  await click('[data-ob-defense-move="'+direction+'"]');assert.notEqual((await saved(p)).player,'0,0');
  if(process.env.VOICE_PROOF){await p.waitForFunction(()=>window.defenseVoiceProof.pcm[0].stopped);assert.equal(await p.evaluate(()=>window.defenseVoiceProof.pcm.length),1,'accepted movement cancels prior voice without new sound');}
  await click('[data-ob-defense-move="'+((Number(direction)+2)%4)+'"]');assert.equal((await saved(p)).player,'0,0');
  await p.getByRole('button',{name:'タイトルへ',exact:true}).click();const preResume=process.env.VOICE_PROOF?await p.evaluate(()=>window.defenseVoiceProof.requests.length):0;await click('[data-ob-entry]');
  await p.locator('[data-ob-defense]').waitFor();assert.equal((await saved(p)).activeDefense.turns,3);
  if(width===390)await shot('defense-portrait',p);
  if(process.env.VOICE_PROOF)await p.waitForFunction(n=>window.defenseVoiceProof.requests.length>=n+6,preResume);
  let struck=false;
  for(let i=0;i<72;i++){
    d=await saved(p);if(!d.activeDefense)break;
    const strike=p.locator('[data-ob-defense-action=defense-strike]');
    if(d.activeDefense.wave===1&&d.activeDefense.hp===3&&!p._waveShot){p._waveShot=true;await p.locator('.ob-control-body').evaluate(el=>el.scrollTop=0);await shot('defense-'+width+'x'+height,p);}
    const canStrike=await strike.isEnabled(),priorVoices=process.env.VOICE_PROOF?await p.evaluate(()=>window.defenseVoiceProof.pcm.length):0;
    await click(canStrike?'[data-ob-defense-action=defense-strike]':'[data-ob-defense-action=defense-breathe]');
    if(process.env.VOICE_PROOF&&canStrike&&!struck&&(await saved(p)).activeDefense){await p.waitForFunction(count=>window.defenseVoiceProof.pcm.length>count,priorVoices);const w=await p.evaluate(()=>window.defenseVoiceProof);assert(w.requests.some(r=>r.text==='はっ!'));assert(w.se.some(s=>s[0]==='attack'&&s[1]==='slash'),'original strike SE');struck=true;}
  }
  await p.locator('[data-ob-defense]').waitFor({state:'detached'});
  d=await saved(p);assert.equal(d.lastDefense.won,true);assert.equal(d.defenseWins,1);assert.equal(d.player,'0,0');
  assert.deepEqual(d.tiles,before.tiles);assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary);
  await p.locator('[data-ob-defense-receipt]').scrollIntoViewIfNeeded();
  assert.equal(await p.locator('[data-ob-defense-start]').isEnabled(),false);
  if(width===1200)await shot('defense-result-desktop',p);
  if(process.env.VOICE_PROOF){assert(struck,'a real legal non-terminal strike spoke');await p.waitForFunction(()=>window.defenseVoiceProof.pcm.every(p=>p.stopped));const count=await p.evaluate(()=>window.defenseVoiceProof.pcm.length);await p.waitForTimeout(1250);assert.equal(await p.evaluate(()=>window.defenseVoiceProof.pcm.length),count,'no voice after victory receipt');console.log('PASS One Block true ward/strike, movement/resume/result silence, original SE',width,height);}
  console.log('One Block defense actual entry–beacon–ward–save–resume–two waves–receipt',width,height);
  await p.close();
 }
}finally{await browser.close();}
