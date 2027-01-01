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
import {FOES} from './${dir}/content';
import {adventureTransition as play} from './${dir}/engine';
import {startAdventure,defaultCharacter,awardExperience,xpGoal,maxHp,maxFocus,nextRandom} from './${dir}/state';
import {saveAdventure,loadAdventures} from './${dir}/save';
import {recordFor,canCombatMove} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom} from './${dir}/frontierWorld';
import {neighbor,floorKey,cellPoint} from './${dir}/world';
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
import {partyProtect,PROTECT_FOCUS,foeIntent} from './${dir}/delve';
import {heightAt} from './${dir}/battleElevation';
import {dailySurface} from './${dir}/outdoor';
window.seed=mode=>{
 localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const eq=(x,y,msg)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(msg)};
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 let chosen,chosenField,chosenRuin,proofs=0,rejected=0,restores=0,missed=0,field=0,ruins=0,double=0;
 for(let i=0;i<180&&proofs<12;i++){
   const wild=i%2===1;
   let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'protect-proof-'+i);
   const resident=residentsAt(s.location).find(r=>r.role==='host');
   s.friends[resident.id]={resident,trust:4,visitedDay:0,offeredDay:0};s.followers=[resident.id];
   while(s.level<4)awardExperience(s,xpGoal(s.level));s.hp=maxHp(s);s.focus=maxFocus(s);
   let fight;
   if(wild){
      s.time=9+i*24;s.lastMealAt=s.time;s.frontier.hydration=s.time;
      const trip=dailySurface(s);if(!trip)continue;
      fight=act(s,{type:'surface-encounter',cell:trip.cell,event:true});
   }else{
     s=act(s,{type:'enter',layoutVersion:2});
     const f=fieldFloor(s),r=recordFor(s,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
     if(!Number.isFinite(target)||!f.layout)continue;
     r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);r.seen=[...new Set([...r.seen,...r.cleared])];
     for(const cell of pathTo(pathsFrom(s.delve.cell,c=>f.open.has(c)),s.delve.cell,target)){
       s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;
     }
     if(s.delve?.cell!==target||s.delve?.encounter)continue;
     fight=act(s,{type:'feature',verb:'confront'});
   }
   if(fight.delve?.encounter?.tactics?.movement!==3)continue;
   const id=resident.id,f=fieldFloor(fight),enc=fight.delve.encounter;
   let fixture;
   if(!FOES[enc.enemies[0].template].pattern.some(p=>p==='hex'||p==='drain'))continue;
   outer:for(const hero of f.open){
     const adjacent=[0,1,2,3].map(dir=>neighbor(hero,dir)).filter(c=>f.open.has(c)&&heightAt(enc,hero)===heightAt(enc,c));
     for(const ally of adjacent)for(const foe of f.open){
       if(foe===hero||foe===ally||f.features[hero]||f.features[ally]||f.features[foe])continue;
       const h=cellPoint(hero),a=cellPoint(ally),e=cellPoint(foe);if(Math.abs(h.x-e.x)+Math.abs(h.y-e.y)>4||Math.abs(a.x-e.x)+Math.abs(a.y-e.y)>4)continue;
       const x=structuredClone(fight),b=x.delve.encounter;x.delve.cell=hero;b.tactics.party[id]=ally;b.tactics.cells[0]=foe;b.enemies.slice(1).forEach(e=>e.hp=0);x.focus=maxFocus(x);x.rng=(x.rng+Math.imul(hero+1,12498797)+Math.imul(foe+1,18294371))>>>0;
       for(let pattern=0;pattern<FOES[b.enemies[0].template].pattern.length;pattern++){
         b.enemies[0].pattern=pattern;
         const plan=partyProtect(x,id,f);if(!plan?.ready)continue;
         const cmd={type:'party-protect',id};
         const prior=JSON.stringify(x),events=[],next=play(x,{...cmd,revision:x.revision},events);
         if(!next.delve?.encounter||next.delve.encounter.turn!==b.turn+1)continue;
         const log=next.journal.some(j=>j.text[1].startsWith('The hero intercepts an attack aimed at'));
         if(!log){check(next.revision===x.revision+1&&next.time===x.time+1&&next.focus<=x.focus-PROTECT_FOCUS,'missed still spends action');missed++;continue;}
         check(next.revision===x.revision+1&&next.time===x.time+1,'turn');eq(JSON.stringify(x),prior,'mutated input');
         check(next.focus<=x.focus-PROTECT_FOCUS&&next.focus>=x.focus-PROTECT_FOCUS-2,'focus');
         check(next.delve.encounter.allies[0].hp===b.allies[0].hp&&next.hp<x.hp,'redirect');
         check(events.some(e=>e.from.side==='foe'&&e.to.side==='hero'&&e.hp<0),'hero hit');
         const legacy=structuredClone(x);delete legacy.delve.encounter.tactics.movement;
         const down=structuredClone(x);down.delve.encounter.allies[0].hp=0;
         const held=structuredClone(x);held.frontier.orders[id]='hold';
         const used=structuredClone(x);used.delve.encounter.supportAlly=id;
         const wrong=structuredClone(x);wrong.delve.encounter.tactics.party[id]=hero;
         const auto=structuredClone(x);delete auto.delve.encounter.tactics;
         const linked=structuredClone(x);linked.delve.encounter.tactics.linked={foe:0,until:b.turn};
         const out=structuredClone(x);out.delve.encounter.tactics.cells[0]=-1;
         const stagger=structuredClone(x);stagger.delve.encounter.enemies[0].stagger=true;
         for(const invalid of [auto,linked,out,stagger]){check(act(invalid,cmd)===invalid,'invalid threat accepted');rejected++;}
         if(double<3){
           // Give two actual foes legal positions and search the seed space
           // for both ordinary target rolls selecting this ally.
           for(const two of f.open){
             if(two===hero||two===ally||two===foe||f.features[two])continue;
             const multi=structuredClone(x),mb=multi.delve.encounter;
             mb.enemies=[structuredClone(b.enemies[0]),structuredClone(b.enemies[0])];mb.tactics.cells=[foe,two];
             if(partyProtect(multi,id,f)?.attackers.length!==2)continue;
             let found=false;
             for(let trial=0;trial<30;trial++){
               multi.rng=(x.rng+Math.imul(trial,18239487))>>>0;
               const ev=[],res=play(multi,{...cmd,revision:multi.revision},ev);
               if(res.delve?.encounter?.turn!==mb.turn+1)continue;
               const redirected=res.journal.filter(j=>j.text[1].startsWith('The hero intercepts an attack aimed at'));
               if(redirected.length!==1||res.delve.encounter.allies[0].hp>=mb.allies[0].hp)continue;
               const hits=ev.filter(e=>e.from.side==='foe'&&e.hp<0);
               check(hits.some(e=>e.to.side==='hero')&&hits.some(e=>e.to.side==='party'&&e.to.id===id),'one interception only');
               double++;found=true;break;
             }
             if(found)break;
           }
         }
         for(const invalid of [legacy,down,held,used,wrong,{...x,focus:0}]){check(act(invalid,cmd)===invalid,'invalid protect accepted');rejected++;}
         check(play(x,{...cmd,revision:x.revision-1})===x&&act(x,{...cmd,id:'missing'})===x,'invalid stale');rejected+=2;
         for(const candidate of [x,next]){
          localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');
          if(saveAdventure(candidate,null)!=='saved')break;
          eq(loadAdventures()[0],candidate,'exact save failed');restores++;
         }
         if(JSON.stringify(loadAdventures()[0])!==JSON.stringify(next))continue;
         fixture={x,next,plan,id};break outer;
       }
     }
   }
   if(fixture){proofs++;if(wild){field++;chosenField??=fixture;}else{ruins++;chosenRuin??=fixture;}chosen??=fixture;}
 }
 check(chosen&&proofs===12&&field>0&&ruins>0&&missed>0&&double>=1,'insufficient cases '+JSON.stringify({proofs,field,ruins,missed,double}));
 localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(chosen.x,null)==='saved','seed save');
 window.fixture=chosen;window.allFixtures={field:chosenField,ruin:chosenRuin};window.exportFixture=kind=>{const a=window.allFixtures[kind];localStorage.removeItem('learning_rogue_school_trpg_adventure_v1');check(saveAdventure(a.x,null)==='saved','save public fixture');return {save:localStorage.getItem('learning_rogue_school_trpg_adventure_v1'),route:{id:a.id},expected:a.next};};window.renderGame(mode);return {proofs,rejected,restores,missed,field,ruins,double,id:chosen.id};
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
   if(process.env.FRONTIER_FIXTURE&&width===1200){writeFileSync(process.env.FRONTIER_FIXTURE,await p.evaluate(()=>localStorage.getItem('learning_rogue_school_trpg_adventure_v1')));writeFileSync(process.env.FRONTIER_FIXTURE+'.route.json',JSON.stringify(route));writeFileSync(process.env.FRONTIER_FIXTURE+'.expected.json',JSON.stringify(await p.evaluate(()=>window.fixture.next)));}
   const click=async selector=>{const a=typeof selector==='string'?p.locator(selector):selector;await a.first().tap();};
   const read=()=>p.evaluate(()=>window.read());
   const snapshot=async name=>{if(shot)await p.screenshot({path:shot+'/'+width+'-'+name+'.png'});};
   await click(p.getByRole('button',{name:l.resume}).first());await p.locator('[data-move-budget]').waitFor();
   const first=await read(),expected=await p.evaluate(()=>window.fixture.next);
   await click('[data-ring-trigger]');
   await click('[data-ring-choice="party"]');await click('[data-ring-confirm="party"]');
   await click('[data-party-protect-options] summary');const protect=p.locator('[data-party-protect]').first();await protect.waitFor();assert(!await protect.isDisabled());
   await protect.scrollIntoViewIfNeeded();const box=await protect.boundingBox();if(safe)assert(box.x>=safe.left-1&&box.y>=safe.top-1&&box.x+box.width<=width-safe.right+1&&box.y+box.height<=height-safe.bottom+1,JSON.stringify(box));
   assert(box.width>=43&&box.height>=33);assert.deepEqual(await read(),first);await snapshot('protect-ready');
   await click(protect);await p.waitForFunction(n=>window.read().revision>n,first.revision);await p.waitForTimeout(350);
   const after=await read();assert.deepEqual(after,expected);await snapshot('protected');
   await click(p.getByRole('button',{name:l.title,exact:true}));await click(p.getByRole('button',{name:l.resume}).first());await p.locator('[data-move-budget]').waitFor();assert.deepEqual(await read(),after);
   if(process.env.FRONTIER_FIXTURE&&width===1200)for(const kind of ['field','ruin']){
     const f=await p.evaluate(kind=>window.exportFixture(kind),kind);
     writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.json',f.save);
     writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.route.json',JSON.stringify(f.route));
     writeFileSync(process.env.FRONTIER_FIXTURE+'.'+kind+'.expected.json',JSON.stringify(f.expected));
   }
   assert.deepEqual(errors,[]);console.log('PASS',width,'interpose, first attack redirected, turn and exact resume');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
