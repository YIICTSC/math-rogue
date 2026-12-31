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
import {fieldFloor,pathTo,pathsFrom} from './${dir}/frontierWorld';
import {neighbor,floorKey} from './${dir}/world';
import {preparationReady} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=(a)=>{const events=[];return {next:play(window.read(),a,events),events};};
window.se=[];
const oldAttack=audioService.playAttackEffectSound.bind(audioService),oldStatus=audioService.playStatusEffectSound.bind(audioService);
audioService.playAttackEffectSound=(key)=>{window.se.push(key);return oldAttack(key)};
audioService.playStatusEffectSound=(key)=>{window.se.push(key);return oldStatus(key)};
const modernRoute=s=>{const f=fieldFloor(s),r=recordFor(s,s.delve.floor);return pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)&&(c===f.seal||r.cleared.includes(c)||!f.features[c])),s.delve.cell,f.seal);};
window.modernRoute=s=>modernRoute(s).map((cell,i,all)=>({cell,direction:[0,1,2,3].find(d=>neighbor(i?all[i-1]:s.delve.cell,d)===cell)}));
window.modernFloor=s=>({layout:fieldFloor(s).layout,seal:fieldFloor(s).seal,key:floorKey(s.location,s.delve.floor)});
function validateModern(s){
 const act=(a)=>{const n=play(s,{revision:s.revision,...a});if(n===s)return false;s=n;return true;};
 if(!act({type:'combat-discipline',id:'readyAim'})||!act({type:'combat-discipline',id:'weaponPrecision'})||!act({type:'feature',verb:'confront'})||!act({type:'combat-preparation',id:'readyAim',target:0}))return false;
 if(!s.delve.encounter.tactics.cells.some(c=>c>=81))return false;
 for(let i=0;i<14&&s.delve?.encounter;i++){if(!act({type:'combat',target:0,move:canCombatMove(s,'strike',0)?'strike':'guard'}))return false;}
 if(!s.delve||s.delve.encounter||s.level!==6||!act({type:'combat-discipline',id:'readyExpose'}))return false;
 const route=modernRoute(s);if(!route.length||route.length>32||route.at(-1)<81)return false;
 for(const cell of route){if(s.delve.light<=5&&s.goods.lantern>0&&!act({type:'use',good:'lantern'}))return false;if(!act({type:'move',direction:'forward',target:cell})||s.delve?.encounter||s.delve?.cell!==cell)return false;}
 if(!act({type:'feature',verb:'confront'})||!s.delve?.encounter?.guardian||!preparationReady(s,'readyExpose',0))return false;
 if(!act({type:'combat-preparation',id:'readyExpose',target:0})||!act({type:'bypass-encounter',inspiration:true})||s.delve?.encounter)return false;
 return true;
}
window.seed=(mode,modern=false)=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 let selected=null;
 for(let i=0;i<(modern?240:80)&&!selected;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'discipline-ui-'+i);
   while(s.level<5)awardExperience(s,xpGoal(s.level));s.xp=xpGoal(5)-1;s.hp=maxHp(s);s.focus=maxFocus(s);
   s.gear[0].weapon='bow';s.gear[0].power=6;s.gear.push({id:'proof-knife',slot:'weapon',weapon:'knife',rarity:'common',power:3,found:1});s.weaponTraining={bow:17,knife:18};
   if(modern){s.goods.lantern=12;s.inspiration=5;}
   s=play(s,{type:'enter',...(modern?{layoutVersion:2}:{})});
   const f=fieldFloor(s),r=recordFor(s,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'&&(!modern||Number(c)>=81)));
   if(!Number.isFinite(target)||modern&&(target<81||f.seal<81))continue;
   r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target&&(!modern||c!==f.seal));
   // Prepared previously explored rooms must satisfy new format's seen/cleared invariant.
   if(modern)r.seen=[...new Set([...r.seen,...r.cleared])];
   for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){s.delve.light=14;s.delve.threat=0;s=play(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;}
   if(s.delve?.cell!==target||s.delve?.encounter)continue;
   s.hp=maxHp(s);s.focus=maxFocus(s);
   const p=play(s,{type:'feature',verb:'confront'});
   if(p.delve?.encounter?.enemies.length===1&&canCombatMove(p,'strike',0)&&(!modern||validateModern(s))) selected=s;
 }
 if(!selected||saveAdventure(selected,null)!=='saved')throw Error('no verified prepared entry');
 window.renderGame(mode);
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
const modern=process.env.MODERN_COMBAT==='1';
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
   await p.addScriptTag({url:origin+'/w141-proof.js'});await p.evaluate(([mode,modern])=>window.seed(mode,modern),[lang,modern]);console.log('Fixture seeded',width);
   if(process.env.FRONTIER_FIXTURE)writeFileSync(process.env.FRONTIER_FIXTURE,await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snap=async name=>{if(safe&&await p.locator('dialog[open]:has([data-combat-discipline]),dialog[open]:has([data-combat-preparations])').count()){const b=await p.locator('dialog[open]:has([data-combat-discipline]),dialog[open]:has([data-combat-preparations])').boundingBox();assert(b.x>=safe.left-1&&b.y>=safe.top-1&&b.x+b.width<=width-safe.right+1&&b.y+b.height<=height-safe.bottom+1,'dialog inside safe area '+JSON.stringify(b));}if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   const change=async (before,selector)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,before.revision);return read();};
   const title=()=>p.getByRole('button',{name:l.title,exact:true});
   const resume=()=>p.getByRole('button',{name:l.resume}).first();
   const close=()=>p.locator('dialog[open] [data-gamepad-back]').last();
   const learn=async()=>{
     await click('.sa-hero-parameters');await p.locator('dialog[open]').waitFor();
     const shortcut=p.locator('[data-discipline-shortcut]');
     if(await shortcut.count())await click(shortcut);else await click(p.getByRole('button',{name:lang==='ENGLISH'?'Learn techniques':lang==='JAPANESE'?'技の習得':'わざを おぼえる',exact:true}));
     await p.locator('[data-combat-discipline]').waitFor();
   };
   await click(resume());await p.locator('.sa-hero-parameters').waitFor();console.log('Entry resumed',width);
   let s=await read();if(modern){const f=await p.evaluate(s=>window.modernFloor(s),s);assert(f.layout&&s.delve.cell>=81&&f.seal>=81&&s.floors[f.key].layoutVersion===2);await snap('modern-extended-entry');}assert.equal(s.level,5);assert.equal(s.weaponTraining.bow,17);await learn();
   assert.equal(await p.locator('[data-discipline-pending]').getAttribute('data-discipline-pending'),'2');
   assert(await p.locator('[data-discipline-learn=readyExpose]').isDisabled());
   s=await change(s,'[data-discipline-learn=readyAim]');assert.equal(s.combatDiscipline[2],'readyAim');
   s=await change(s,'[data-discipline-learn=weaponPrecision]');assert.equal(s.combatDiscipline[4],'weaponPrecision');
   assert(await p.locator('[data-discipline-learn=weaponArt]').isDisabled());await snap('learning');await click(close());
   // Real foe encounter through the existing action button. All subsequent updates
   // are produced by the UI and the genuine persisted transition.
   const initialRev=s.revision;
   const confront=p.getByRole('button',{name:l.confront,exact:true});
   if(!(await confront.count()))console.log('UI before confront',lang,(await p.locator('body').innerText()).slice(-1100));
   await click(confront);await p.locator('[data-quarter-combat=tactical]').waitFor();await p.waitForFunction(r=>window.read().revision>r,initialRev);
   s=await read();assert.equal(s.delve.encounter.turn,1);if(modern){assert(s.delve.cell>=81&&s.delve.encounter.tactics.cells.some(c=>c>=81),'combat on extended true coordinates');}await snap('battle');
   const tech=p.getByRole('button',{name:l.tech,exact:true});await click(tech);await p.locator('[data-combat-preparations]').waitFor();
   assert.equal(await p.locator('[data-preparation-available]').getAttribute('data-preparation-available'),'true');assert.equal(await p.locator('[data-preparation-hud]').getAttribute('data-preparation-hud'),'ready');
   assert.equal(await p.locator('[data-current-mastery=bow]').getAttribute('data-current-rank'),'2');
   await snap('preparation-ready');
   const old=s;s=await change(s,'[data-combat-preparation=readyAim]');assert.equal(s.time,old.time);assert.equal(s.hp,old.hp);assert.equal(s.focus,old.focus-2);assert.equal(s.delve.encounter.turn,old.delve.encounter.turn);assert.equal(s.delve.encounter.tactics.aim,0);assert.equal(s.delve.encounter.preparedTurn,1);
   assert(await p.locator('[data-combat-preparation=readyAim]').isDisabled());assert.equal(await p.locator('[data-preparation-hud]').getAttribute('data-preparation-hud'),'spent');await snap('preparation-used');
   await click(close());await click(title());await click(resume());await p.locator('[data-quarter-combat=tactical]').waitFor();
   assert.deepEqual(await read(),s,'exact resume with spent preparation');await click(tech);assert(await p.locator('[data-combat-preparation=readyAim]').isDisabled());await click(close());
   // Prefer basic weapon attacks; if a moved opponent leaves range, use actual
   // allowed frame targets and attack in reach. Prepared bow began at R2 threshold.
   for(let i=0;i<14&&s.delve?.encounter;i++){
     const before=s,hit=p.getByRole('button',{name:l.strike,exact:true}).first();
     if(!(await hit.count()))console.log('UI strike candidates',lang,(await p.locator('body').innerText()).slice(-1200));
     if(await hit.isEnabled()){
       await click(hit);
     }else{
       const guard=p.getByRole('button',{name:l.guard,exact:true}).first();assert(await guard.isEnabled());await click(guard);
     }
     await p.waitForFunction(r=>window.read().revision>r,before.revision);s=await read();await p.waitForTimeout(700);
   }
   assert(s.delve&&!s.delve.encounter,'victory');assert.equal(s.level,6);assert(s.weaponTraining.bow>=18);assert(s.counters.combats>=1);assert(s.journal.some(j=>j.text[1].includes('discipline choice is unlocked')));await snap('victory-level-six');await learn();
   assert.equal(await p.locator('[data-discipline-pending]').getAttribute('data-discipline-pending'),'1');
   s=await change(s,'[data-discipline-learn=readyExpose]');assert.equal(s.combatDiscipline[6],'readyExpose');await click(close());
   if(modern){
     const route=await p.evaluate(s=>window.modernRoute(s),s);assert(route.length&&route.at(-1).cell>=81);
     for(const {cell,direction} of route){
       if(s.delve.light<=5&&s.goods.lantern>0){const lamp=p.locator('.sa-lamp');assert(await lamp.isEnabled());s=await change(s,lamp);}
       const move=p.locator(['.sa-step-front','.sa-turn-right','.sa-step-back','.sa-turn-left'][direction]);assert(await move.isEnabled());
       s=await change(s,move);assert.equal(s.delve.cell,cell);assert(!s.delve.encounter);
     }
     await snap('modern-guardian-room');s=await change(s,p.getByRole('button',{name:l.confront,exact:true}));await p.locator('[data-quarter-combat=tactical]').waitFor();assert(s.delve.encounter.guardian&&s.delve.cell>=81);
     await click(tech);assert.equal(await p.locator('[data-current-mastery=bow]').getAttribute('data-current-rank'),'3');assert(await p.locator('[data-combat-preparation=readyExpose]').isEnabled());
     const beforeExpose=s;s=await change(s,'[data-combat-preparation=readyExpose]');assert.equal(s.time,beforeExpose.time);assert.equal(s.delve.encounter.turn,beforeExpose.delve.encounter.turn);assert(s.delve.encounter.enemies[0].known&&s.delve.encounter.enemies[0].markedUntil>=s.delve.encounter.turn);await snap('modern-guardian-expose');await click(close());
     await click('.sa-command-options');assert.equal(await p.locator('dialog[open] textarea').count(),0);assert.equal(await p.getByRole('button',{name:/^(Declare(?: an action)?|自由宣言|じゆうせんげん)$/}).count(),0);const beforeBypass=s;
     await snap('modern-guardian-explicit-bypass');s=await change(s,'[data-bypass-inspired]');assert(s.delve&&!s.delve.encounter,'real inspired guardian bypass succeeds');assert.equal(s.inspiration,beforeBypass.inspiration-1);assert.deepEqual(s.journey.guardianTrophies,beforeBypass.journey.guardianTrophies);assert(s.journal.some(j=>j.text[1].includes('slip past')&&j.check?.faces.length===2));assert.equal(s.counters.combats,beforeBypass.counters.combats);
     await click(title());await click(resume());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),s,'modern extended guardian cleared; exact save');await snap('modern-guardian-bypassed');console.log('PASS integrated modern extended combat, '+route.length+' real corridor steps to guardian, R3, learned expose, inspired bypass without trophy and exact restore',lang,width,height);
   }
   s=await change(s,p.getByRole('button',{name:l.return,exact:true}));assert.equal(s.delve,null);
   await click(p.getByRole('button',{name:l.gear,exact:true}));
   const swap=p.locator('[data-id=proof-knife]').getByRole('button',{name:l.equip,exact:true});s=await change(s,swap);assert.equal(s.equipment.weapon,'proof-knife');await learn();
   assert.equal(await p.locator('[data-discipline-weapon=knife]').getAttribute('data-equipped'),'true');
   assert((await p.locator('[data-discipline-weapon=knife]').innerText()).includes('R3'));
   assert.equal(await p.locator('[data-discipline-weapon=bow]').getAttribute('data-equipped'),'false');await snap('swapped-weapon');
   await click(close());await click(title());await click(resume());await p.locator('.sa-hero-parameters').waitFor();assert.deepEqual(await read(),s);
   assert.deepEqual(errors,[]);console.log('PASS real title/resume, level 5 skill selection, physical Confront, spent preparation reload, combat victory level 6, R3+, third skill, gear equip swap, exact save',lang,width,height,s.weaponTraining,s.revision,modern?'modern':'legacy');
   await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
