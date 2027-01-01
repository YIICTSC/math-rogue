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
import {fieldFloor,pathTo,pathsFrom,terrainAt} from './${dir}/frontierWorld';
import {neighbor,floorKey} from './${dir}/world';
import {canTacticalStep,tacticalStepCost,shoveForecast,heavyShoveForecast} from './${dir}/fieldTactics';
import {preparationReady} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
window.steps=s=>[0,1,2,3].map(dir=>({dir,cell:neighbor(s.delve.cell,dir)})).filter(a=>canTacticalStep(s,a.cell)).map(a=>({...a,cost:tacticalStepCost(s,a.cell)}));
const act=(s,a)=>play(s,{...a,revision:s.revision});
import {residentsAt} from './${dir}/world';
import {fallHazard,heightAt,pushDestination} from './${dir}/battleElevation';
import {dailySurface} from './${dir}/outdoor';
import {push} from './${dir}/battleManeuvers';
import {companionTurn} from './${dir}/party';

window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const check=(v,m)=>{if(!v)throw Error(m)};
 let cases=0,field=0,water=0,sea=0,river=0,cliffs=0,ravine=0,koWins=0,climbs=0,drops=0,restores=0,chosen,chosenField;
 function validate(fight,surface){
   const b=fight.delve.encounter,f=fieldFloor(fight);
   check(b.tactics.elevation===true,'new encounter elevation');
   const levels=new Set([...f.open].map(c=>heightAt(b,c)));check(levels.size>=2,'height variety');
   if(!surface){
    for(const from of f.open)for(let dir=0;dir<4;dir++){
      const cell=neighbor(from,dir),diff=heightAt(b,cell)-heightAt(b,from);
      if(!f.open.has(cell)||!diff||terrainAt(fight,cell,fight.delve.floor,f)!=='floor'||f.features[from]||f.features[cell]||b.tactics.cells.includes(cell)||b.tactics.cells.includes(from))continue;
      const x=structuredClone(fight);x.delve.cell=from;x.delve.encounter.guard=true;x.delve.encounter.tactics.party={};x.delve.encounter.allies=[];x.hp=maxHp(x);
      if(!canTacticalStep(x,cell,f))continue;
      const y=act(x,{type:'tactical-step',cell}),cost=tacticalStepCost(x,cell);
      check(y!==x&&y.delve.cell===cell&&y.delve.encounter.turn===x.delve.encounter.turn&&y.time===x.time,'step caused enemy round');
      check(y.delve.encounter.tactics.movement===3-cost,'elevation cost mismatch');
      if(diff>0){check(cost===1+diff&&y.hp===x.hp,'uphill cost mismatch');climbs++;}
      if(diff===-2){check(y.hp===x.hp-8,'cliff down damage missing');drops++;}
      if(climbs>=8&&drops>=8)break;
    }
   }
   const legacy=structuredClone(fight);delete legacy.delve.encounter.tactics.elevation;
   check([...f.open].every(c=>heightAt(legacy.delve.encounter,c)===0),'old save not neutral');
   let examples=[];
   for(const enemy of f.open)for(let dir=0;dir<4;dir++){
     const hero=neighbor(enemy,(dir+2)%4),dest=neighbor(enemy,dir);
     if(!f.open.has(hero))continue;
     const fall=fallHazard(fight,b,f,enemy,dest,true);
     if(!fall)continue;
     if(examples.some(e=>e.fall.kind===fall.kind))continue;
     examples.push({hero,enemy,dest,fall});
   }
   for(const {hero,enemy,dest,fall} of examples){
     const x=structuredClone(fight),e=x.delve.encounter;x.delve.cell=hero;e.tactics.cells[0]=enemy;
     // Prepared geometry from genuine generated map, only one living target.
     e.enemies.slice(1).forEach(q=>q.hp=0);e.tactics.party={};e.allies=[];
     const old=e.enemies[0].hp,events=[];push(x,e,0,1,f,events);
     check(e.enemies[0].hp===Math.max(0,old-(fall.fatal?old:fall.damage)),'wrong fall damage '+fall.kind);
     check(e.tactics.cells[0]===(fall.land?dest:enemy),'invalid location after fall');
     check(events.some(ev=>ev.outcome==='hit'),'missing fall feedback');
     if(fall.kind==='cliff')cliffs++;if(fall.kind==='valley')ravine++;if(['river','sea'].includes(fall.kind))water++;if(fall.kind==='sea')sea++;if(fall.kind==='river')river++;
     // Keep a valid active fight for actual UI proof; adjust legal positions, not board.
     if(fall.fatal){
       const y=structuredClone(fight);y.delve.cell=hero;y.delve.encounter.tactics.cells[0]=enemy;y.delve.encounter.enemies.slice(1).forEach(q=>q.hp=0);
       y.delve.encounter.tactics.party={};y.delve.encounter.allies=[];y.hp=maxHp(y);y.focus=maxFocus(y);y.delve.light=14;
       y.delve.encounter.enemies[0].hp=y.delve.encounter.enemies[0].max=100;
       for(let j=0;j<120;j++){
         const z=act(y,{type:'combat',move:'heavy',target:0});
         if(z!==y && !z.delve?.encounter && z.counters.combats===y.counters.combats+1){koWins++;break;}
         nextRandom(y,20);
       }
     }
     if((!chosen&&!surface&&fall.kind==='cliff')||(!chosenField&&surface&&fall.kind==='river')){
       const y=structuredClone(fight);y.delve.cell=hero;y.delve.encounter.tactics.cells[0]=enemy;y.delve.encounter.enemies.slice(1).forEach(q=>q.hp=0);
       y.delve.encounter.tactics.party={};y.delve.encounter.allies=[];y.focus=maxFocus(y);y.hp=maxHp(y);y.delve.light=14;
       // Select a deterministic roll which yields a push but not direct combat KO.
       y.delve.encounter.enemies[0].hp=y.delve.encounter.enemies[0].max=100;
       for(let j=0;j<120;j++){
         const z=act(y,{type:'combat',move:'heavy',target:0});
         if(!surface&&z!==y && z.delve?.encounter?.tactics?.cells[0]===dest){chosen={s:structuredClone(y),dest};break;}
         if(surface&&z!==y&&z.delve?.encounter?.enemies[0].hp<90&&JSON.stringify(z).includes('River / shallows')){chosenField={s:structuredClone(y),expected:z};break;}
         nextRandom(y,20);
       }
     }
   }
   localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
   check(saveAdventure(fight,null)==='saved','save rejected');
   check(JSON.stringify(loadAdventures()[0])===JSON.stringify(fight),'save restore changed');
   restores++;
 }
 for(let i=0;i<120&&cases<10;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'elevation-'+i);
   s=act(s,{type:'enter',layoutVersion:2});const f=fieldFloor(s),r=recordFor(s,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
   if(!Number.isFinite(target)||!f.layout)continue;
   r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);r.seen=[...new Set([...r.seen,...r.cleared])];
   for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
     s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;
   }
   if(s.delve?.cell!==target||s.delve?.encounter)continue;
   const fight=act(s,{type:'feature',verb:'confront'});if(!fight.delve?.encounter?.tactics)continue;
   validate(fight,false);cases++;
 }
 for(let i=0;i<24;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'surface-'+i);
   s.time=9+i*24;s.lastMealAt=s.time;s.frontier.hydration=s.time;
   const trip=dailySurface(s);if(!trip)continue;
   const fight=act(s,{type:'surface-encounter',cell:trip.cell,event:true});if(!fight.delve?.encounter?.tactics)continue;
   validate(fight,true);field++;
 }
 check(cases>=10&&field>=10&&cliffs>0&&water>0&&koWins>0&&climbs>0&&drops>0&&chosen&&chosenField,'missing coverage '+JSON.stringify({cases,field,water,sea,river,cliffs,ravine,koWins,climbs,drops,chosen:!!chosen,chosenField:!!chosenField}));
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
 check(saveAdventure(chosen.s,null)==='saved','UI fixture rejected');
 const fixtures={};
 for(const kind of ['foe','ally']){
   const x=structuredClone(chosen.s),e=x.delve.encounter,origin=e.tactics.cells[0],dest=chosen.dest;
   if(kind==='foe'){e.enemies=[e.enemies[0],{...e.enemies[0],hp:100,max:100}];e.tactics.cells=[origin,dest];}
   else{
    const resident=residentsAt(x.location)[0];x.friends[resident.id]={resident,trust:4,visitedDay:0,offeredDay:0};
    x.followers=[resident.id];e.allies=[{id:resident.id,hp:20,max:20}];e.tactics.party={[resident.id]:dest};
    x.frontier.orders[resident.id]='hold';
   }
   const before=JSON.stringify(x),forecast=heavyShoveForecast(x,e,0,fieldFloor(x));
   check(forecast&&forecast.blocked===kind&&forecast.fall===null&&forecast.cell===origin,'occupied preview should report obstruction '+kind);
   check(JSON.stringify(x)===before,'preview mutated real state');
   const copy=structuredClone(x),events=[];push(copy,copy.delve.encounter,0,1,fieldFloor(copy),events);
   check(copy.delve.encounter.tactics.cells[0]===origin&&events.every(ev=>ev.outcome!=='push'),'actual shove entered occupied tile');
   const expected=act(x,{type:'combat',move:'heavy',target:0});
   check(expected!==x&&expected.delve?.encounter?.tactics.cells[0]===origin,'actual blocked action changed target position');
   fixtures[kind]={s:x,expected,origin,dest};
 }
 window.blockFixtures=fixtures;
 window.openBlock=kind=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(fixtures[kind].s,null)==='saved','blocked fixture failed');root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.fieldFixture=chosenField;window.openField=()=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(chosenField.s,null)==='saved','field fixture failed');root.render(<SchoolTrpgEntry key={mode+'field'} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.renderGame(mode);return {cases,field,water,sea,river,cliffs,ravine,koWins,climbs,drops,restores,dest:chosen.dest};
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

   if(process.env.FRONTIER_FIXTURE&&width===1200){
     writeFileSync(process.env.FRONTIER_FIXTURE,await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));
     writeFileSync(process.env.FRONTIER_FIXTURE+'.route.json',JSON.stringify({dest:details.dest}));
   }
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   try{await click(p.getByRole('button',{name:l.resume}).first());}catch(e){console.log(await p.locator("body").innerText(),errors);throw e;}
   await p.locator('[data-battle-elevation-legend]').waitFor();
   assert(await p.locator('[data-battle-height="2"]').count()>0,'no raised terrain in live view');
   await snapshot('elevation-before');
   const before=await read();
   await click('[data-ring-trigger]');
   await click('[data-ring-choice=techniques]');
   assert(await p.locator('[data-ring-elevation-preview]').innerText());
   await click('[data-ring-confirm=techniques]');
   const heavy=p.locator('[data-technique=heavy]').first();
   assert(await heavy.isEnabled());
   await snapshot('elevation-preview');
   await click(heavy);
   await p.waitForFunction(n=>window.read().revision>n,before.revision);
   await p.waitForTimeout(1200);
   const after=await read();
   assert.equal(after.delve.encounter.tactics.cells[0],details.dest,'real UI push failed');
   await snapshot('elevation-after');
   await click(p.getByRole('button',{name:l.title,exact:true}));try{await click(p.getByRole('button',{name:l.resume}).first());}catch(e){console.log(await p.locator("body").innerText(),errors);throw e;}
   await p.locator('[data-battle-elevation-legend]').waitFor();assert.deepEqual(await read(),after);
   await click(p.getByRole('button',{name:l.title,exact:true}));
   await p.evaluate(()=>window.openField());
   await click(p.getByRole('button',{name:l.resume}).first());
   await p.locator('[data-surface=true][data-quarter-combat=tactical]').waitFor();
   assert(await p.locator('[data-fall-kind=river]').count()>0,'no river marker');
   await snapshot('field-before');
   const fieldBefore=await read();
   if(process.env.FRONTIER_FIXTURE&&width===1200){
     writeFileSync(process.env.FRONTIER_FIXTURE+'.field.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));
     writeFileSync(process.env.FRONTIER_FIXTURE+'.field.expected.json',JSON.stringify(await p.evaluate(()=>window.fieldFixture.expected)));
   }
   await click('[data-ring-trigger]');await click('[data-ring-choice=techniques]');await click('[data-ring-confirm=techniques]');
   await click('[data-technique=heavy]');
   await p.waitForFunction(n=>window.read().revision>n,fieldBefore.revision);
   await p.waitForTimeout(1200);
   assert.deepEqual(await read(),await p.evaluate(()=>window.fieldFixture.expected),'field actual push differs');
   await snapshot('field-after');
   await click(p.getByRole('button',{name:l.title,exact:true}));
   for(const kind of ['foe','ally']){
     await p.evaluate(kind=>window.openBlock(kind),kind);
     await click(p.getByRole('button',{name:l.resume}).first());await p.locator('[data-battle-elevation-legend]').waitFor();
     const fixture=await p.evaluate(kind=>window.blockFixtures[kind],kind);
     const before=await read();assert.deepEqual(before,fixture.s);
     await click('[data-ring-trigger]');await click('[data-ring-choice=techniques]');
     const ring=await p.locator('[data-ring-elevation-preview]').innerText();assert(!ring.includes('−8')&&!ring.includes('KO'),'misleading occupied cliff ring preview');
     await snapshot('blocked-'+kind+'-ring');
     await click('[data-ring-confirm=techniques]');
     const heavy=p.locator('[data-technique=heavy]').first();const article=heavy.locator('..');
     assert.equal(await article.locator('[data-technique-fall]').count(),0);
     assert.equal(await article.locator('[data-technique-shove-block="'+kind+'"]').count(),1);
     await article.scrollIntoViewIfNeeded();await snapshot('blocked-'+kind+'-technique');
     assert.deepEqual(await read(),before,'blocked preview mutated save');
     await click(heavy);await p.waitForFunction(n=>window.read().revision>n,before.revision);await p.waitForTimeout(1000);
     assert.deepEqual(await read(),fixture.expected,'actual occupied push differs');
     await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'elevation, push, exact resume');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
