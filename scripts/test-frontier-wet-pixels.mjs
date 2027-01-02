import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,statSync,createReadStream,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname,resolve} from 'node:path';
import sharp from 'sharp';

const dir='src/mini-games/school-trpg/adventure';
const artDir='public/sprites/school-adventure/combat/wet-pixels';
for(const kind of ['guard','heal','collision']){
  const path=artDir+'/'+kind+'-strip.webp';
  const decoded=await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(decoded.info.width,1024);assert.equal(decoded.info.height,128);assert.equal(decoded.info.channels,4);
  const frames=[];
  for(let i=0;i<8;i++){
    const buf=Buffer.concat(Array.from({length:128},(_,y)=>decoded.data.subarray((y*1024+i*128)*4,(y*1024+(i+1)*128)*4)));
    frames.push(buf.toString('base64'));
  }
  assert.equal(new Set(frames).size,8,kind+' distinct cels');
  assert(decoded.data.some((v,i)=>i%4===3&&v===0)&&decoded.data.some((v,i)=>i%4===3&&v>0),kind+' real transparency');
}
for(const license of ['WET-PIXELS-LICENSE.txt','SPRITE-FUSION-LICENSE.txt'])assert.match(readFileSync(artDir+'/'+license,'utf8'),/MIT License/i);

const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {adventureTransition as play} from './${dir}/engine';
import {startAdventure,defaultCharacter,maxHp,maxFocus,nextRandom,awardExperience,xpGoal} from './${dir}/state';
import {saveAdventure,loadAdventures} from './${dir}/save';
import {recordFor,canCombatMove} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom,terrainAt} from './${dir}/frontierWorld';
import {neighbor,cellPoint,residentsAt} from './${dir}/world';
import {partyTonic} from './${dir}/partyTactics';
import {heightAt} from './${dir}/battleElevation';
import {battleTiming} from './${dir}/battleFeedback';
import {battleSoundPlan,wetPixelsLanding} from './${dir}/BattleEffects';
import {audioService} from './src/services/audioService';
const root=createRoot(document.querySelector('main')),act=(s,a,events)=>play(s,{...a,revision:s.revision},events);
window.read=()=>loadAdventures()[0];window.sounds=[];window.samples=[];
audioService.playAttackEffectSound=sound=>window.sounds.push(sound);audioService.playStatusEffectSound=sound=>window.sounds.push(sound);
const proof=(s,cmd,kind)=>{
 const events=[],next=act(s,cmd,events);
 if(next===s||!events.some(e=>wetPixelsLanding(e)===kind)||!next.delve?.encounter)return;
 const timing=battleTiming(events),cue={revision:next.revision,events,...timing};
 return {s,cmd,next,events,duration:timing.duration,sounds:battleSoundPlan(cue).sort((a,b)=>a.delay-b.delay||a.index-b.index).map(a=>a.sound)};
};
const fixtures={};
function generate(){
 for(let seed=0;seed<96&&(!fixtures.guard||!fixtures.heal||!fixtures.collision);seed++){
  let s=startAdventure({...defaultCharacter(),name:'Rin',portrait:'f1',deathRule:'return-town',fieldRules:{weather:false,tactical:true,safeWalk:true}},'wet-pixels-'+seed);
  const resident=residentsAt(s.location).find(r=>r.role==='host');if(!resident)continue;
  s.friends[resident.id]={resident,trust:4,visitedDay:0,offeredDay:0};s.followers=[resident.id];
  while(s.level<4)awardExperience(s,xpGoal(s.level));s.hp=maxHp(s);s.focus=maxFocus(s);
  s=act(s,{type:'enter',layoutVersion:2});
  const floor=fieldFloor(s),rec=recordFor(s,1),target=Number(Object.keys(floor.features).find(c=>floor.features[c]==='pack'));
  if(!floor.layout||!Number.isFinite(target))continue;
  rec.cleared=Object.keys(floor.features).map(Number).filter(c=>c!==target);rec.seen=[...new Set([...rec.seen,...rec.cleared])];
  for(const cell of pathTo(pathsFrom(s.delve.cell,c=>floor.open.has(c)),s.delve.cell,target)){
    s.delve.light=14;s.delve.threat=0;s=act(s,{type:'move',direction:'forward',target:cell});if(s.delve?.encounter)break;
  }
  if(s.delve?.cell!==target||s.delve.encounter)continue;
  const fight=act(s,{type:'feature',verb:'confront'}),b=fight.delve?.encounter;
  if(!b?.tactics||b.tactics.movement!==3)continue;
  const f=fieldFloor(fight);fight.hp=maxHp(fight);fight.focus=maxFocus(fight);
  // Real generated map and encounter; neutralize extra foes only in saved proof
  // to make the exact main action and resulting events deterministic.
  fixtures.guard??=proof(fight,{type:'combat',move:'guard',target:0},'guard');
  if(!fixtures.heal&&b.allies?.length){
   const id=resident.id;
   tonic:for(const hero of f.open)for(const ally of f.open)for(const foe of f.open){
    if(hero===ally||hero===foe||ally===foe||f.features[hero]||f.features[ally]||f.features[foe])continue;
    const h=cellPoint(hero),a=cellPoint(ally),e=cellPoint(foe);
    if(Math.abs(h.x-a.x)+Math.abs(h.y-a.y)!==2||Math.abs(h.x-e.x)+Math.abs(h.y-e.y)<3||Math.abs(a.x-e.x)+Math.abs(a.y-e.y)<3)continue;
    const x=structuredClone(fight),enc=x.delve.encounter;
    x.delve.cell=hero;enc.tactics.party[id]=ally;enc.tactics.cells[0]=foe;enc.enemies.slice(1).forEach(e=>e.hp=0);enc.allies[0].hp=1;x.goods.tonic=2;
    if(!partyTonic(x,id,'tonic',f)?.ready)continue;
    const candidate=proof(x,{type:'party-tonic',id,good:'tonic'},'heal');
    if(candidate){fixtures.heal=candidate;break tonic;}
   }
  }
  if(!fixtures.collision){
   clash:for(const foe of f.open)for(let d=0;d<4;d++){
    const hero=neighbor(foe,(d+2)%4),dest=neighbor(foe,d);
    if(!f.open.has(hero)||f.open.has(dest)||f.features[hero]||f.features[foe]||heightAt(b,hero)!==heightAt(b,foe))continue;
    const x=structuredClone(fight),enc=x.delve.encounter;
    x.delve.cell=hero;enc.tactics.cells[0]=foe;enc.tactics.party={};enc.allies=[];enc.enemies.slice(1).forEach(e=>e.hp=0);enc.enemies[0].hp=enc.enemies[0].max=100;
    if(!canCombatMove(x,'heavy',0,f))continue;
    for(let i=0;i<30;i++){
      const candidate=proof(x,{type:'combat',move:'heavy',target:0},'collision');
      if(candidate){fixtures.collision={...candidate,s:structuredClone(x)};break clash;}
      nextRandom(x,20);
    }
   }
  }
 }
 if(!fixtures.guard||!fixtures.heal||!fixtures.collision)throw Error('missing real fixtures '+Object.keys(fixtures));
}
window.seed=(mode,kind,motion)=>{
 generate();
 // Validate excluded events independently of the rendering layer.
 const point={side:'hero',cell:1};
 for(const art of ['guard','heal','collision'])for(const outcome of ['miss','move','push'])
   if(wetPixelsLanding({art,outcome,from:point,to:point}))throw Error('invalid animation '+art+'/'+outcome);
 if(wetPixelsLanding({art:'slash',outcome:'hit',from:point,to:point}))throw Error('unrelated slash changed');
 if(wetPixelsLanding({art:'fire',outcome:'block',from:point,to:point})!=='guard')throw Error('block mapping');
 const fixture=fixtures[kind];localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');
 localStorage.setItem('learning_rogue_frontier_battle_motion',motion?'on':'off');
 if(saveAdventure(fixture.s,null)!=='saved')throw Error('fixture save');
 window.fixture=fixture;root.render(<SchoolTrpgEntry key={mode+kind} languageMode={mode} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
 return {cmd:fixture.cmd,events:fixture.events,duration:fixture.duration,sounds:fixture.sounds};
};
window.arm=()=>{
 window.sounds=[];window.samples=[];
 const end=performance.now()+6000;
 function tick(now){
   for(const el of document.querySelectorAll('.sa-strike-landing')){
    const p=el.parentElement,old=el.querySelector(':scope > img'),v=el.querySelector('[data-wet-pixels-effect]'),img=v?.querySelector('img'),css=v&&getComputedStyle(v);
    window.samples.push({art:p.dataset.battleArt,outcome:p.dataset.outcome,old:old?.src,opacity:Number(getComputedStyle(el).opacity),text:el.querySelector('strong')?.textContent,
      effect:v?.dataset.wetPixelsEffect,ready:v?.dataset.ready==='true',visible:!!v&&css.display!=='none'&&css.visibility==='visible',
      width:img?.naturalWidth,height:img?.naturalHeight,transform:img&&getComputedStyle(img).transform,
      duration:img&&getComputedStyle(img).animationDuration,steps:img&&getComputedStyle(img).animationTimingFunction,
      to:p.style.getPropertyValue('--to-x'),top:p.style.getPropertyValue('--to-y')});
   }
   if(now<end)requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff2':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const mime={'.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><main></main>');return;}
 if(path==='/w167-proof.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'});res.end(outputFiles[0].text);return;}
 const f=resolve('public'+path);
 if(existsSync(f)&&statSync(f).isFile()){res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream','Content-Length':statSync(f).size});createReadStream(f).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shot=process.env.SHOTS;if(shot)mkdirSync(shot,{recursive:true});
const fixturesDir=process.env.FRONTIER_FIXTURES;if(fixturesDir)mkdirSync(fixturesDir,{recursive:true});
const modes=[['JAPANESE',1200,850,/続き|再開/],['ENGLISH',390,844,/Continue/],['HIRAGANA',568,320,/つづ|さいかい/]];
try{
 for(const [lang,width,height,resume] of modes.filter(([,w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const cases=['guard','heal','collision'].map(kind=>({kind,variant:'normal'}));
  if(width===1200)cases.push({kind:'guard',variant:'off'},{kind:'guard',variant:'reduce'},{kind:'guard',variant:'missing'});
  for(const {kind,variant} of cases){
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:variant==='reduce'?'reduce':'no-preference'}),errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message);});p.setDefaultTimeout(25000);
   if(variant==='missing')await p.route('**/guard-strip.webp',r=>r.abort());
   const safe=width===390?{top:44,bottom:34,left:0,right:0}:width===568?{top:0,bottom:21,left:34,right:34}:null;
   if(safe){const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:safe});}
   await p.goto(origin);
   for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters','homesteadField'])await p.addStyleTag({path:dir+'/'+f+'.css'});
   await p.addScriptTag({url:origin+'/w167-proof.js'});
   console.log('seed start',width,kind,variant);const details=await p.evaluate(({lang,kind,variant})=>window.seed(lang,kind,variant!=='off'),{lang,kind,variant});
   console.log('seed done',kind,details.events.length,details.duration);const click=async selector=>{const item=typeof selector==='string'?p.locator(selector):selector;if(width===1200)await item.first().click();else await item.first().tap();};
   await click(p.getByRole('button',{name:resume}));console.log('resumed',kind);
   await p.locator('[data-quarter-combat=tactical]').waitFor();
   const before=await p.evaluate(()=>window.read());
   if(fixturesDir&&width===1200&&variant==='normal'){
    const exported=await p.evaluate(()=>({save:localStorage.getItem('learning_rogue_school_trpg_adventure_v1'),expected:window.fixture.next}));
    writeFileSync(fixturesDir+'/fixture.'+kind+'.json',exported.save);
    writeFileSync(fixturesDir+'/fixture.'+kind+'.expected.json',JSON.stringify({next:exported.expected,...details}));
   }
   await click('[data-ring-trigger]');console.log('ring opened',kind);
   if(kind==='guard')await click('[data-ring-choice=guard]');
   if(kind==='collision'){await click('[data-ring-choice=techniques]');await click('[data-ring-confirm=techniques]');}
   if(kind==='heal'){await click('[data-ring-choice=party]');await click('[data-ring-confirm=party]');await click(p.locator('[data-party-tonic-options]').first().locator('summary'));}
   console.log('action ready',kind);await p.evaluate(()=>window.arm());
   const action=kind==='guard'?'[data-ring-confirm=guard]':kind==='collision'?'[data-technique=heavy]':'[data-party-tonic][data-tonic-good=tonic]';
   await click(action);console.log('action clicked',kind);await p.waitForFunction(n=>window.read().revision>n,before.revision);
   if(variant==='normal'){
    await p.waitForFunction(kind=>window.samples.some(s=>s.effect===kind&&s.visible&&s.ready&&s.opacity>.4),kind);
    if(shot)await p.screenshot({path:shot+'/'+width+'-'+kind+'.jpg',type:'jpeg',quality:90});
   }
   await p.waitForTimeout(details.duration+130);
   const actual=await p.evaluate(()=>({s:window.read(),expected:window.fixture.next,sounds:window.sounds,samples:window.samples}));
   assert.deepEqual(actual.s,actual.expected,'actual UI action state exactly matches original engine');
   assert.deepEqual(actual.sounds,details.sounds,'existing sound cue once; no duplicate');
   const matching=actual.samples.filter(s=>s.art===kind||kind==='guard'&&s.outcome==='block');
   assert(matching.some(s=>s.old?.includes('/combat/')&&s.opacity>.15),'original landing artwork always remains');
   if(variant==='normal'){
    const frames=matching.filter(s=>s.effect===kind&&s.ready&&s.visible&&s.opacity>.12);
    assert(frames.length>0&&frames.every(s=>s.width===1024&&s.height===128&&s.duration==='0.295s'&&s.steps.startsWith('steps(7')));
    assert(new Set(frames.map(s=>s.transform)).size>=2,'actual displayed step progression');
    if(kind!=='guard')assert(matching.some(s=>s.text),'damage/heal text preserved');
   }else assert(!matching.some(s=>s.visible),'motion off/reduced/failed image uses original art only');
   assert(actual.samples.filter(s=>s.effect).every(s=>!['move','push','miss'].includes(s.outcome)));
   await click(p.getByRole('button',{name:lang==='ENGLISH'?'Title':'タイトルへ',exact:true}));
   await p.locator('.sa-frontier-title').waitFor();
   await click(p.locator('.sa-frontier-journeys > button.sa-primary').first());
   await p.locator('[data-quarter-combat=tactical]').waitFor();
   assert.deepEqual(await p.evaluate(()=>window.read()),actual.s,'exact save after title resume');
   assert.deepEqual(errors,[]);
   if(shot)writeFileSync(shot+'/'+width+'-'+kind+'-'+variant+'.json',JSON.stringify({kind,variant,width,...details,samples:actual.samples},null,2));
   console.log('PASS',width,kind,variant,'cue',details.events.length,'audio',actual.sounds.length,'frames',new Set(matching.filter(s=>s.ready&&s.visible).map(s=>s.transform)).size);
   await p.close();
  }
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
