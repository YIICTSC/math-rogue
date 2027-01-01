import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,statSync,createReadStream,mkdirSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname,resolve} from 'node:path';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {adventureTransition as play} from './${dir}/engine';
import {startAdventure,defaultCharacter,awardExperience,xpGoal,maxHp,maxFocus,nextRandom} from './${dir}/state';
import {saveAdventure,loadAdventures} from './${dir}/save';
import {recordFor,canCombatMove} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom,glancingSight,pourAt,terrainAt,igniteOilAt} from './${dir}/frontierWorld';
import {neighbor,floorKey,cellPoint} from './${dir}/world';
import {effectiveMoveRange,enemyEffectiveReach,enemyCanHit,moveRange,tacticalSight,targetMoveRange,tacticalBinding,BIND_FOCUS,approachParty} from './${dir}/fieldTactics';
import {residentsAt} from './${dir}/world';
import {partyRepositionChoices} from './${dir}/partyTactics';
import {dailySurface,surfaceKey} from './${dir}/outdoor';
import {heightAt} from './${dir}/battleElevation';
import {preparationReady} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
const act=(s,a)=>play(s,{...a,revision:s.revision});
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 let high,low,highField,lowField,fields=0,dungeons=0,pairs=0,rejections=0,restores=0;
 function validate(fight,surface){
   const f=fieldFloor(fight);
   for(const from of f.open)for(const to of f.open){
     if(from===to||f.features[from]||f.features[to]||!glancingSight(f,from,to,3))continue;
     const s=structuredClone(fight);s.delve.cell=from;const e=s.delve.encounter;
     e.tactics.party={};e.allies=[];e.tactics.cells[0]=to;e.enemies.slice(1).forEach(x=>x.hp=0);
     s.focus=maxFocus(s);s.hp=maxHp(s);
     const other=[0,1,2,3].map(i=>neighbor(to,i)).find(n=>n!==from&&f.open.has(n)&&!f.features[n]&&glancingSight(f,from,n,3));
     if(other==null)continue;
     if(from===other||!f.open.has(other)||!glancingSight(f,from,to,3))continue;
     const key=s.delve.surface?surfaceKey(s.surfaceTrip):floorKey(s.location,s.delve.floor);
     if(terrainAt(s,to,s.delve.floor,f)!=='floor'||terrainAt(s,other,s.delve.floor,f)!=='floor')continue;
     const plan=tacticalBinding(s,other,f);if(!plan?.ready||plan.tiles.length<2||plan.foes.length!==1)continue;
     // Ask the uncoated engine whether the enemy could really approach.
     const moving=structuredClone(s);approachParty(moving,moving.delve.encounter,0,f);
     if(moving.delve.encounter.tactics.cells[0]===to||!plan.blocksApproach)continue;
     pairs++;
     const before=JSON.stringify(s);
     const action={type:'tactical-bind',cell:other};
     const next=act(s,action);check(next!==s&&next.revision===s.revision+1,'bind rejected');
     check(JSON.stringify(s)===before,'mutated input');check(next.focus<=s.focus-BIND_FOCUS&&next.focus>=s.focus-BIND_FOCUS-2,'focus cost plus possible hex');check(next.delve.encounter.turn===s.delve.encounter.turn+1,'turn cost');
     for(const tile of plan.tiles){check(terrainAt(next,tile,s.delve.floor,f)==='resin','not bound');check(next.frontier.alterations[key].patches[tile].until===s.time+4,'resin duration');}
     check(next.delve.encounter.tactics.cells[0]===to,'foe approached on binding turn');
     const bound=structuredClone(next);bound.delve.encounter.turn=1;approachParty(bound,bound.delve.encounter,0,f);check(bound.delve.encounter.tactics.cells[0]===to,'resin blocks odd approach');
     bound.delve.encounter.turn=2;approachParty(bound,bound.delve.encounter,0,f);check(bound.delve.encounter.tactics.cells[0]!==to,'resin does not block even approach');
     const expired=structuredClone(next);expired.time=s.time+4;check(terrainAt(expired,other,s.delve.floor,f)!=='resin','resin not expired');
     check(play(s,{...action,revision:s.revision-1})===s,'stale accepted');
     check(act(s,{...action,cell:-1})===s,'invalid accepted');
     const empty=structuredClone(s);empty.focus=0;check(act(empty,action)===empty,'no focus accepted');
     const legacy=structuredClone(s);delete legacy.delve.encounter.tactics.movement;check(act(legacy,action)===legacy,'legacy accepted');
     const wet=structuredClone(s);pourAt(wet,other,'water');check(act(wet,action)===wet,'wet accepted');
     check(!tacticalBinding(next,other,f),'already coated accepted');rejections+=6;
     const fixture={s,next,plan,cell:other};
     localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
     if(saveAdventure(s,null)!=='saved')continue;check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact fixture restore');restores++;
     if(surface){highField??=fixture;lowField=fixture;}else{high??=fixture;low=fixture;}
     return;
   }
 }
 for(let i=0;i<60&&dungeons<5;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'range-proof-'+i);
   s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),r=recordFor(s,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
   if(!Number.isFinite(target)||!f.layout)continue;
   r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);r.seen=[...new Set([...r.seen,...r.cleared])];
   for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
     s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;
   }
   if(s.delve?.cell!==target||s.delve?.encounter)continue;
   const fight=act(s,{type:'feature',verb:'confront'});if(!fight.delve?.encounter?.tactics)continue;
   validate(fight,false);dungeons++;
 }
 for(let i=0;i<16;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'range-field-'+i);
   s.time=9+i*24;s.lastMealAt=s.time;s.frontier.hydration=s.time;
   const trip=dailySurface(s);if(!trip)continue;
   const fight=act(s,{type:'surface-encounter',cell:trip.cell,event:true});
   if(!fight.delve?.encounter?.tactics)continue;validate(fight,true);fields++;
 }
 check(high&&low&&highField&&lowField&&dungeons===5&&fields>0,'missing binding fixtures '+JSON.stringify({high:!!high,low:!!low,highField:!!highField,lowField:!!lowField,dungeons,fields}));
 window.fixtures={high,low,highField,lowField};
 window.openFixture=kind=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(window.fixtures[kind].s,null)==='saved','open fixture');root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture('high');
 return {dungeons,fields,pairs,rejections,restores};
};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff2':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const mime={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><main></main>');return;}
 if(path==='/w141-proof.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(outputFiles[0].text);return;}
 const f=resolve('public'+path);
 if(existsSync(f)&&statSync(f).isFile()){res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream','Content-Length':statSync(f).size});createReadStream(f).pipe(res);return;}res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
console.log('Entry bundle built');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});

const modes=[['JAPANESE',1200,850],['ENGLISH',390,844],['HIRAGANA',568,320]];
const labels={
 JAPANESE:{resume:/続き|再開/,confront:'対峙する',title:'タイトルへ',gear:'持ち物',return:'地上へ戻る',tech:'戦闘の技',strike:'通常攻撃',guard:'防御・反撃',close:'閉じる',equip:'装備'},
 ENGLISH:{resume:/Continue/,confront:'Confront',title:'Title',gear:'Gear',return:'Return to town',tech:'Combat techniques',strike:'Strike',guard:'Guard and counter',close:'Close',equip:'Equip'},
 HIRAGANA:{resume:/つづ|さいかい/,confront:'たいじする',title:'タイトルへ',gear:'もちもの',return:'ちじょうへ もどる',tech:'せんとうの わざ',strike:'こうげき',guard:'防御・反撃',close:'とじる',equip:'装備'},
};
const shot=process.env.SHOTS; if(shot)mkdirSync(shot,{recursive:true});
try{
 for(const [lang,width,height] of modes.filter(([,w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
   console.log('Starting',lang,width,height);
   const l=labels[lang],p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   const safe=width===390?{top:44,bottom:34,left:0,right:0}:width===568?{top:0,bottom:21,left:34,right:34}:null;
   if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
   await p.goto(origin);console.log('Page ready',width);
   for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters','homesteadField'])await p.addStyleTag({path:dir+'/'+f+'.css'});
   await p.addScriptTag({url:origin+'/w141-proof.js'});const details=await p.evaluate(mode=>window.seed(mode),lang);console.log('Model proof',width,details);
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   for(const kind of ['high','low','highField','lowField']){
     if(kind!=='high')await p.evaluate(kind=>window.openFixture(kind),kind);
     const fixture=await p.evaluate(kind=>window.fixtures[kind],kind);
     if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(fixture.next));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.route.json',JSON.stringify({cell:fixture.cell,count:fixture.plan.tiles.length}));}
     await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
     assert.deepEqual(await read(),fixture.s);
     await p.locator('[data-tactical-preview-select]').selectOption('bind');
     await click('[data-bind-target="'+fixture.cell+'"]');
     assert.equal(await p.locator('[data-bind-area=true]').count(),fixture.plan.tiles.length);
     assert.deepEqual(await read(),fixture.s);
     const confirm=p.locator('[data-confirm-tactical-bind]');assert(await confirm.isEnabled());
     const box=await confirm.boundingBox(),summary=await p.locator('[data-bind-summary]').boundingBox();
     if(safe)for(const b of [box,summary])assert(b.x>=safe.left-1&&b.y>=safe.top-1&&b.x+b.width<=width-safe.right+1&&b.y+b.height<=height-safe.bottom+1,JSON.stringify(b));
     await snapshot(kind+'-bind');
     await click(confirm);await p.waitForFunction(n=>window.read().revision>n,fixture.s.revision);await p.waitForTimeout(1000);
     assert.deepEqual(await read(),fixture.next);await snapshot(kind+'-resin');
     const after=await read();await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),after);
     await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'ground-target binding, forecast, actual action, exact resume in dungeon and field');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
