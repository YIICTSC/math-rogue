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
import {canTacticalStep,tacticalStepCost} from './${dir}/fieldTactics';
import {preparationReady} from './${dir}/combatDiscipline';
import {audioService} from './src/services/audioService';
let root=createRoot(document.querySelector('main'));
window.renderGame=mode=>root.render(<SchoolTrpgEntry key={mode} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
window.read=()=>loadAdventures()[0];
window.preview=a=>play(window.read(),{...a,revision:window.read().revision});
window.steps=s=>[0,1,2,3].map(dir=>({dir,cell:neighbor(s.delve.cell,dir)})).filter(a=>canTacticalStep(s,a.cell)).map(a=>({...a,cost:tacticalStepCost(s,a.cell)}));
const act=(s,a)=>play(s,{...a,revision:s.revision});
import {residentsAt} from './${dir}/world';
import {partySupport,partyReposition,partyRepositionChoices} from './${dir}/partyTactics';
import {companionTurn} from './${dir}/party';
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const role=mode==='JAPANESE'?'host':mode==='ENGLISH'?'keeper':'broker';
 const eq=(x,y,msg)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(msg)};
 let chosen,proofs=0,rejected=0,restores=0;
 for(let i=0;i<240&&proofs<8;i++){
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'party-proof-'+role+i);
   const resident=residentsAt(s.location).find(r=>r.role===role);
   s.friends[resident.id]={resident,trust:4,visitedDay:0,offeredDay:0};s.followers=[resident.id];
   while(s.level<4)awardExperience(s,xpGoal(s.level));s.hp=maxHp(s);s.focus=maxFocus(s);
   s=act(s,{type:'enter',layoutVersion:2});
   const f=fieldFloor(s),r=recordFor(s,1);
   const target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
   if(!Number.isFinite(target)||!f.layout)continue;
   r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);
   r.seen=[...new Set([...r.seen,...r.cleared])];
   for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
     s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});
     if(s.delve?.encounter)break;
   }
   if(s.delve?.cell!==target||s.delve?.encounter)continue;
   s.hp=maxHp(s)-7;s.focus=maxFocus(s);
   const fight=act(s,{type:'feature',verb:'confront'});
   if(fight===s||fight.delve?.encounter?.tactics?.movement!==3)continue;
   const id=resident.id,choice=partyRepositionChoices(fight,id,fieldFloor(fight))[0];
   if(!choice)continue;
   const cmd={type:'party-reposition',id,cell:choice.cell},origin=fight.delve.encounter.tactics.party[id];
   const next=act(fight,cmd),b=next.delve.encounter;
   if(next===fight||b.supportAlly!==id||b.tactics.party[id]!==choice.cell)throw Error('reposition rejected');
   eq([next.time,next.rng,b.turn,b.tactics.movement,next.focus,next.delve.cell,next.hp],[fight.time,fight.rng,fight.delve.encounter.turn,3,fight.focus-2,fight.delve.cell,fight.hp],'reposition spent wrong resource');
   const events=[];companionTurn(structuredClone(next),structuredClone(b),events);
   if(events.length)throw Error('commanded ally still auto acts');
   if(act(next,{type:'party-support',id,target:0})!==next)throw Error('double support');
   const legacy=structuredClone(fight);delete legacy.delve.encounter.tactics.movement;const down=structuredClone(fight);down.delve.encounter.allies[0].hp=0;
   for(const x of [next,{...fight,focus:0},{...fight,frontier:{...fight.frontier,orders:{[id]:'hold'}}},legacy,down]){
      if(act(x,cmd)!==x)throw Error('invalid command accepted');rejected++;
   }
   const offboard=structuredClone(fight);delete offboard.delve.encounter.tactics.party[id];
   const blocked=structuredClone(fight);blocked.delve.encounter.tactics.cells[0]=choice.cell;
   const hero=structuredClone(fight);hero.delve.cell=choice.cell;
   const hazard=structuredClone(fight);hazard.frontier.alterations[floorKey(hazard.location,hazard.delve.floor)]={dug:[],patches:{[choice.cell]:{terrain:'fire',until:null}}};
   for(const x of [offboard,blocked,hero,hazard]){if(act(x,cmd)!==x)throw Error('blocked move');rejected++;}
   for(const c of [-1,origin,999999]){if(act(fight,{...cmd,cell:c})!==fight)throw Error('invalid cell');rejected++;}
   if(play(fight,{...cmd,revision:fight.revision-1})!==fight||act(fight,{...cmd,id:'missing'})!==fight)throw Error('stale or missing accepted');
   rejected+=2;
   const linked=structuredClone(fight);linked.delve.encounter.tactics.linked={foe:0,until:fight.delve.encounter.turn};
   if(act(linked,cmd)!==linked)throw Error('linked creature should not order ally');rejected++;
   const fake=structuredClone(fieldFloor(fight));fake.features[choice.cell]='trap';
   const uncleared=structuredClone(fight);const fkey=floorKey(uncleared.location,uncleared.delve.floor);uncleared.floors[fkey].cleared=uncleared.floors[fkey].cleared.filter(c=>c!==choice.cell);
   if(partyReposition(uncleared,id,choice.cell,fake))throw Error('uncleared trap destination');rejected++;
   const invalid=structuredClone(next);invalid.delve.encounter.supportAlly='unknown';
   localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
   if(saveAdventure(invalid,null)==='saved')throw Error('invalid supporter persisted');
   rejected++;
   const round=act(next,{type:'combat',move:'guard',target:0});
   if(round===next||round.delve?.encounter?.supportAlly)throw Error('not reset');
   for(const candidate of [fight,next,round]){
      localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
      if(saveAdventure(candidate,null)!=='saved')throw Error('save refusal');
      eq(loadAdventures()[0],candidate,'exact save failed');restores++;
   }
   proofs++;chosen??=s;
 }
 if(!chosen||proofs<8)throw Error('only '+proofs+' cases '+role);
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');if(saveAdventure(chosen,null)!=='saved')throw Error('seed save');
 window.renderGame(mode);return {proofs,rejected,restores,id:chosen.followers[0]};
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
   const route={id:details.id};
   if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE,await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.route.json',JSON.stringify(route));}
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   const change=async (before,selector)=>{await click(selector);await p.waitForFunction(n=>window.read().revision>n,before.revision);await p.waitForTimeout(500);return read();};
   await click(p.getByRole('button',{name:l.resume}).first());await p.locator('.sa-hero-parameters').waitFor();
   let s=await read();s=await change(s,p.getByRole('button',{name:l.confront,exact:true}));
   const budget=p.locator('[data-move-budget]');await budget.waitFor();
   const first=s,ring=p.locator('[data-ring-trigger]');
   const safeBox=async (locator,min=32)=>{
     await locator.scrollIntoViewIfNeeded();const box=await locator.boundingBox();assert(box&&box.height>=min&&box.width>=min,JSON.stringify(box));
     if(safe)assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,JSON.stringify(box));
     assert(await locator.evaluate(el=>{const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return hit&&(hit===el||el.contains(hit));}),'covered tap center');
   };
   await snapshot('dock');await safeBox(ring);await click(ring);
   const wheel=p.locator('.sa-ring-wheel');await wheel.waitFor();
   assert.equal(await p.locator('[data-ring-choice]').count(),8);
   // Open SVG annulus, not a painted central medallion/dialog panel.
   assert.equal(await wheel.locator('.sa-ring-segments > path').count(),8);
   assert.equal(await wheel.locator('.sa-ring-center').count(),0);
   assert.equal(await p.locator('dialog[open]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
   // On wider screens the two grouped rings are functional selection shortcuts.
   if(width===1200){
     assert.equal(await p.locator('[data-ring-satellite]:visible').count(),2);
     for(const id of ['strike','spark','techniques','guard','supplies','party','movement','study']){
       const shortcut=p.locator('[data-ring-shortcut="'+id+'"]');await safeBox(shortcut);
       await click(shortcut);assert.equal(await p.locator('.sa-combat-ring').getAttribute('data-ring-selection'),id);assert.deepEqual(await read(),first);
     }
   }else assert.equal(await p.locator('[data-ring-satellite]:visible').count(),0);
   // Games may load heavy texture layers after initial battle DOM; never capture an unloaded board.
   await p.waitForTimeout(350);
   await snapshot('open-rings');

   for(const id of ['strike','spark','techniques','supplies','guard','party','movement','study']){
     const choice=p.locator('[data-ring-choice="'+id+'"]');await safeBox(choice);
     await click(choice);assert.equal(await p.locator('.sa-combat-ring').getAttribute('data-ring-selection'),id);
     assert.deepEqual(await read(),first,'selection must not mutate adventure');
   }
   await p.locator('[data-ring-choice=study]').focus();
   await p.keyboard.press('ArrowRight');assert.equal(await p.locator('.sa-combat-ring').getAttribute('data-ring-selection'),'strike');
   await click(p.locator('[data-ring-choice=guard]'));await snapshot('ring-guard');
   await p.keyboard.press('Escape');await wheel.waitFor({state:'hidden'});assert.deepEqual(await read(),first);
   for(const id of ['techniques','supplies','party','movement']){
     await click(ring);await click(p.locator('[data-ring-choice="'+id+'"]'));await click(p.locator('[data-ring-confirm="'+id+'"]'));
     await wheel.waitFor({state:'hidden'});assert.deepEqual(await read(),first);
     if(id!=='movement'){const dialog=p.locator('dialog[open]');await dialog.waitFor();await click(dialog.getByRole('button',{name:l.close,exact:true}));}
   }
   await click(ring);await click(p.locator('[data-ring-choice=guard]'));
   const confirm=p.locator('[data-ring-confirm=guard]');await safeBox(confirm);
   const expected=await p.evaluate(()=>window.preview({type:'combat',move:'guard',target:0}));
   s=await change(first,confirm);assert.deepEqual(s,expected,'ring dispatch must match engine action exactly');
   assert.equal(s.delve.encounter.turn,first.delve.encounter.turn+1);await snapshot('ring-result');
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await budget.waitFor();assert.deepEqual(await read(),s);
   assert.deepEqual(errors,[]);console.log('PASS',width,'ring geometry, selection, keyboard cancel, existing submenus, confirmed guard, exact save');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
