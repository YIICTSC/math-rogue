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
import {fieldFloor,pathTo,pathsFrom,glancingSight} from './${dir}/frontierWorld';
import {neighbor,floorKey,cellPoint} from './${dir}/world';
import {effectiveMoveRange,enemyEffectiveReach,enemyCanHit,moveRange,tacticalSight,targetMoveRange} from './${dir}/fieldTactics';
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
 let high,low,highField,lowField,fields=0,dungeons=0,pairs=0,enemyPairs=0,rejections=0,restores=0;
 function validate(fight,surface){
   const f=fieldFloor(fight),b=fight.delve.encounter;
   check(b.tactics.elevation,'missing elevation');
   const bow=structuredClone(fight);bow.gear.find(g=>g.id===bow.equipment.weapon).weapon='bow';
   const source=structuredClone(b);
   for(const from of f.open)for(const to of f.open){
     if(from===to)continue;
     const u=cellPoint(from),v=cellPoint(to),dist=Math.abs(u.x-v.x)+Math.abs(u.y-v.y);
     if(dist>6)continue;
     const delta=Math.sign(heightAt(b,from)-heightAt(b,to));
     const actual=effectiveMoveRange(fight,'spark',from,to);
     check(actual===4+delta,'wrong spell range');
     check(effectiveMoveRange(fight,'study',from,to)===moveRange(fight,'study'),'study incorrectly extended');
     check(effectiveMoveRange(fight,'heavy',from,to)===moveRange(fight,'heavy'),'melee incorrectly extended');
     check(effectiveMoveRange(bow,'strike',from,to)===moveRange(bow,'strike')+delta,'bow range');
     check(effectiveMoveRange(bow,'bowPin',from,to)===moveRange(bow,'bowPin')+delta,'bow skill range');
     check(effectiveMoveRange(fight,'wandPulse',from,to)===moveRange(fight,'wandPulse')+delta,'spell technique range');
     check((tacticalSight(fight,'spark',from,to,f)==='clear')===glancingSight(f,from,to,actual),'range ignored original wall');
     pairs++;
     source.tactics.cells[0]=from;
     check(enemyEffectiveReach(source,0,'hex',to)===3+delta,'enemy hex range');
     check(enemyEffectiveReach(source,0,'drain',to)===3+delta,'enemy drain range');
     check(enemyEffectiveReach(source,0,'strike',to)===1,'enemy melee reach');
     check(enemyCanHit(source,0,'hex',to,f)===glancingSight(f,from,to,3+delta),'enemy forecast diverged');
     enemyPairs++;
     if(!delta||!glancingSight(f,from,to,6)||f.features[from]||f.features[to])continue;
     if((delta===1&&dist!==5)||(delta===-1&&dist!==4))continue;
     if(delta===1&&(surface?highField:high)||delta===-1&&(surface?lowField:low))continue;
     const s=structuredClone(fight);s.delve.cell=from;const e=s.delve.encounter;
     e.tactics.cells[0]=to;e.tactics.aim=0;e.tactics.party={};e.allies=[];
     e.enemies.slice(1).forEach(x=>x.hp=0);s.focus=maxFocus(s);s.hp=maxHp(s);s.delve.light=14;
     if(e.enemies[0].hp<=0)continue;
     const before=JSON.stringify(s),available=canCombatMove(s,'spark',0,f),next=act(s,{type:'combat',move:'spark',target:0});
     if(delta===1&&!available)continue;
     check(available===(delta===1),'actual available differs from formula');
     check(JSON.stringify(s)===before,'model mutated input');
     const legacy=structuredClone(s);delete legacy.delve.encounter.tactics.elevation;
     check(targetMoveRange(legacy,'spark',0,f)===4,'legacy range differs');
     check(canCombatMove(legacy,'spark',0,f)===(delta===-1),'legacy range acceptance');
     if(delta===-1){check(next===s,'out of range action accepted');rejections++;}
     else {check(next!==s&&next.revision===s.revision+1,'extended attack ignored');}
     localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
     if(saveAdventure(s,null)!=='saved')continue;
     check(JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact fixture restore');restores++;
     const fixture={s,next,delta,dist};
     if(surface){if(delta>0)highField=fixture;else lowField=fixture;}
     else {if(delta>0)high=fixture;else low=fixture;}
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
 check(high&&low&&highField&&lowField&&dungeons===5&&fields>0,'missing fixtures '+JSON.stringify({high:!!high,low:!!low,highField:!!highField,lowField:!!lowField,dungeons,fields}));
 window.fixtures={high,low,highField,lowField};
 window.openFixture=kind=>{localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(window.fixtures[kind].s,null)==='saved','open fixture');root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
 window.openFixture('high');
 return {dungeons,fields,pairs,enemyPairs,rejections,restores};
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
     if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(fixture.next));}
     await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
     assert.deepEqual(await read(),fixture.s);
     await p.locator('[data-tactical-preview-select]').selectOption('spark');
     assert.equal(await p.locator('[data-sight-result]').getAttribute('data-sight-result'),fixture.delta>0?'clear':'range');
     assert.equal(await p.locator('[data-combat-forecast] [data-range-elevation]').getAttribute('data-range-elevation'),String(fixture.delta));
     await click('[data-ring-trigger]');await click('[data-ring-choice=spark]');
     const ring=p.locator('.sa-ring-details [data-range-elevation]');
     assert.equal(await ring.getAttribute('data-range-elevation'),String(fixture.delta));
     assert.deepEqual(await read(),fixture.s);
     const confirm=p.locator('[data-ring-confirm=spark]');
     assert.equal(await confirm.isEnabled(),fixture.delta>0);
     const box=await confirm.boundingBox();if(safe)assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,JSON.stringify(box));
     await p.waitForTimeout(1000);await snapshot(kind+'-ring');
     if(fixture.delta>0){
       await click(confirm);await p.waitForFunction(n=>window.read().revision>n,fixture.s.revision);await p.waitForTimeout(1000);
       assert.deepEqual(await read(),fixture.next);await snapshot(kind+'-after');
     }else {await p.keyboard.press('Escape');assert.deepEqual(await read(),fixture.s);}
     const after=await read();await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),after);
     await click(p.getByRole('button',{name:l.title,exact:true}));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'high/low range forecast, enabled/disabled ring, actual spell, exact resume in dungeon and field');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
