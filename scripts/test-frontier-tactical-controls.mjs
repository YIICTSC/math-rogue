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
import {saveAdventure,loadAdventures} from './save';
import {fieldFloor,pathsFrom,pathTo} from './frontierWorld';
import {recordFor} from './delve';
import {canTacticalStep} from './fieldTactics';
import {neighbor,residentsAt,addressKey} from './world';
import {battleTiming,finalBattleFrame} from './battleFeedback';
import {battleSoundPlan,useBattleSound} from './BattleEffects';
import {audioService} from '../../../services/audioService';
const host=document.querySelector('#game'),root=createRoot(host);
const noop=()=>{},check=(v,m)=>{if(!v)throw Error(m)};
let s,cue=null,lang=0,generation=0,pending=null,last;
window.sounds=[];
audioService.playAttackEffectSound=x=>window.sounds.push(x);
audioService.playStatusEffectSound=x=>window.sounds.push(x);
function App(){useBattleSound(cue);
 return <AdventurePlay state={s} battleCue={cue} t={v=>v[lang]??v[0]} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={noop} back={noop} saveResult="saved" retrySave={noop}/>;}
function Commit({revision,animation,locale}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,animation,locale].join(':')},[revision,animation,locale]);return <App/>}
function render(){root.render(<Commit key={generation} revision={s.revision} animation={Number(!!cue)} locale={lang}/>)}
window.expected=()=>[generation,s.revision,Number(!!cue),lang].join(':');
function send(a){const before=s,events=[],after=play(s,a,events);if(after===s)return false;
 s=after;check(saveAdventure(s,before.revision)==='saved','save');
 const timing=battleTiming(events);cue=events.length?{revision:s.revision,events,...timing,ending:before.delve?.encounter&&!s.delve?.encounter?finalBattleFrame(before,events):undefined}:null;
 last={a,events,sounds:cue?battleSoundPlan(cue).map(x=>x.sound):[],state:JSON.stringify(s),save:JSON.stringify(loadAdventures()[0])};window.sounds=[];clearTimeout(pending);render();
 if(cue)pending=setTimeout(()=>{cue=null;render()},timing.duration);return true}
const go=(state,a)=>{const n=play(state,a);check(n!==state,'fixture action rejected');return n};
window.start=(l,party=false)=>{
 clearTimeout(pending);cue=null;last=null;window.sounds=[];localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
 const depth=typeof party==='number'?2:1,fixture=party===3?'quarter-combat-many-0':party===4?'quarter-combat-many-3':party?'quarter-combat-party-5':'quarter-combat-fixture';
 s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},fixture);
 if(depth>1)s.deepest[addressKey(s.location)]=depth-1;
 s=go(s,{type:'enter',floor:depth});s.frontier.rules.tactical=true;s.frontier.rules.weather=false;
 if(party){const locals=residentsAt(s.location).slice(0,3);for(const resident of locals)s.friends[resident.id]={resident,trust:5,offeredDay:0,visitedDay:0};s.followers=locals.map(r=>r.id)}
 const f=fieldFloor(s),target=Number(Object.keys(f.features).find(i=>f.features[i]==='pack')),record=recordFor(s,depth);
 const path=pathTo(pathsFrom(s.delve.cell,i=>f.open.has(i)),s.delve.cell,target);check(path.at(-1)===target,'real route');
 record.cleared=Object.keys(f.features).map(Number).filter(n=>n!==target);s.delve.light=14;
 for(const cell of path)s=go(s,{type:'move',direction:'forward',target:cell});
 if(depth>1)s.frontier.alert={value:8,time:s.time};
 check(saveAdventure(s,null)==='saved','fixture saved');lang=l;generation++;render();return window.expected();
};
window.lang=l=>{lang=l;render();return window.expected()};
window.read=()=>({state:s,saved:loadAdventures()[0],last,sounds:window.sounds,cue:!!cue});
window.restore=()=>{clearTimeout(pending);cue=null;s=loadAdventures()[0];generation++;render();return window.expected()};
window.planDirection=wanted=>{
 const q=[{s,path:[]}],seen=new Set();
 while(q.length){const {s:state,path}=q.shift(),d=state.delve,b=d?.encounter;if(!b?.tactics||state.hp<5)continue;
  const k=d.cell+':'+b.tactics.cells.join(',')+':'+b.turn+':'+state.hp+':'+b.enemies.map(x=>x.hp).join(',');if(seen.has(k))continue;seen.add(k);
  const dest=neighbor(d.cell,wanted);if(canTacticalStep(state,dest)){const a={type:'tactical-step',cell:dest};if(play(state,a)!==state)return [...path,wanted]}
  if(path.length>=5)continue;
  for(let dir=0;dir<4;dir++){const n=neighbor(d.cell,dir);if(!canTacticalStep(state,n))continue;const next=play(state,{type:'tactical-step',cell:n});if(next!==state&&next.delve?.encounter)q.push({s:next,path:[...path,dir]})}
 }return null;};
window.expectedMove=d=>{const a={type:'tactical-step',cell:neighbor(s.delve.cell,d)},events=[],n=play(s,a,events);return {state:n,events,legal:n!==s}};
window.expectedAim=target=>{const events=[],n=play(s,{type:'tactical-aim',target},events);return {state:n,events,legal:n!==s}};
window.expectedAttack=move=>{const events=[],n=play(s,{type:'combat',move,target:0},events);return {state:n,events,legal:n!==s}};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const js=outputFiles.find(x=>x.path.endsWith('.js'))?.text??outputFiles[0].text;
const cssFiles=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'];
const combat=readFileSync(dir+'/frontierCombat.css','utf8'),start=combat.indexOf('/* Expanded short tactical board:'),end=combat.indexOf('/* End expanded short tactical board. */');
assert(start>=0&&end>start,'comparison section');const delta=combat.slice(start,end),base=combat.slice(0,start)+combat.slice(end);
const css=cssFiles.map(f=>f==='frontierCombat.css'?base:readFileSync(dir+'/'+f,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="game" class="sa-app sa-playing" style="height:100dvh;display:flex;flex-direction:column;min-height:0"></div><script src="/proof.js"></script><style id="candidate"></style>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',js);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[568,320],[844,390],[320,568],[390,844],[1200,850]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(",").includes(String(w)))){
  const short=width>height&&height<=400,p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.start==='function');
  const ready=async expected=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
  const read=()=>p.evaluate(()=>window.read()),board=p.locator('[data-quarter-combat=tactical]'),pad=p.locator('[data-field-pad=tactical-move]');
  const tap=async(x,edge=false)=>{await ready();await x.scrollIntoViewIfNeeded();const box=await x.boundingBox();assert(box&&await x.isEnabled());const pos={x:edge?box.width-3:box.width/2,y:edge?box.height-3:box.height/2};assert(await x.evaluate((el,pos)=>{const b=el.getBoundingClientRect();return el.contains(document.elementFromPoint(b.x+pos.x,b.y+pos.y))},pos),'actual touch point');
    if(width<1200)await p.touchscreen.tap(box.x+pos.x,box.y+pos.y);else await p.mouse.click(box.x+pos.x,box.y+pos.y);await ready()};
  const settle=async()=>{await p.waitForFunction(()=>!window.read().cue);await ready()};
  const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:85})};
  const begin=async(l,party=false)=>{await ready(await p.evaluate(([l,party])=>window.start(l,party),[l,party]));await tap(p.getByRole('button',{name:['対峙する','Confront','たいじする'][l],exact:true}));await board.waitFor();await settle()};
  const apply=async(candidate,inset)=>{await p.evaluate(({text,inset})=>{document.querySelector('#candidate').textContent=text;const game=document.querySelector('#game');game.style.setProperty('--sa-edge-left',inset+'px');game.style.setProperty('--sa-edge-right',inset+'px')},{text:candidate?delta:'',inset});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
  const geometry=()=>p.evaluate(()=>{
    const query=s=>document.querySelector(s),rect=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x,y:b.y,r:b.right,b:b.bottom,w:b.width,h:b.height}},intersects=(a,b)=>a&&b&&a.x<b.r-1&&a.r>b.x+1&&a.y<b.b-1&&a.b>b.y+1;
    const stage=query('.sa-tactical'),board=query('[data-quarter-combat=tactical]'),pad=query('[data-field-pad=tactical-move]'),dock=query('[data-battle-command-dock]'),hero=query('[data-quarter-combat=tactical] [data-hero]'),foe=query('[data-quarter-combat=tactical] [data-foe]'),info=query('.sa-quarter-tactical-info');
    const a=rect(stage),m=rect(board),d=rect(pad),k=rect(dock),h=rect(hero),f=rect(foe),i=rect(info);const actors=[...board.querySelectorAll('button[data-quarter-actor]')].map(rect);
    const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
    const hit=e=>{const q=rect(e);const hit=(x,y)=>e.contains(document.elementFromPoint(x,y));const xs=[q.x+3,q.x+q.w/2,q.r-3],ys=[q.y+3,q.y+q.h/2,q.b-3];return {...q,disabled:e.disabled,center:hit(xs[1],ys[1]),points:xs.flatMap(x=>ys.map(y=>hit(x,y))).filter(Boolean).length,label:e.getAttribute('aria-label')??e.textContent,overflow:e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2}}
    const controls=[...pad.querySelectorAll('button')].map(hit);
    const command=[...dock.querySelectorAll('.sa-tactical-moves button,.sa-delve-quick button,.sa-tactical-target>button')].filter(visible).map(hit);
    const camera=[...stage.querySelectorAll('.sa-quarter-camera button')].filter(visible).map(hit);
    const targets=[...stage.querySelectorAll('[data-quarter-target]')].filter(visible).map(hit);const strip=stage.querySelector('.sa-quarter-target-strip');
    const important=[...stage.querySelectorAll('.sa-quarter-tactical-info .sa-quarter-vitals,.sa-tactical-forecast-summary')].map(rect);
    const pairs=controls.flatMap((one,j)=>controls.slice(j+1).map(other=>intersects(one,other)));
    return {turn:rect(query('.sa-tactical-turn-short')),turnValue:query('.sa-tactical-turn-short')?.dataset.tacticalTurn,tools:rect(query('.sa-delve-tools')),title:rect(query('.sa-delve-head h1')),stage:a,board:m,pad:d,dock:k,hero:h,foe:f,actors,info:i,controls,command,camera,targets,forecastSelect:rect(stage.querySelector('.sa-tactical-forecast-select')),stripScroll:strip?[strip.clientWidth,strip.scrollWidth]:null,important,padOverlap:intersects(d,m)||actors.some(x=>intersects(x,d))||(!dock.contains(pad)&&intersects(d,k))||command.some(b=>intersects(d,b))||intersects(d,i),actorOverlap:actors.some(x=>intersects(x,k)),cross:pairs.some(Boolean),horizontal:document.documentElement.scrollWidth>innerWidth+1||dock.scrollWidth>dock.clientWidth+1||stage.scrollWidth>stage.clientWidth+1,dockHeight:[dock.clientHeight,dock.scrollHeight],stageHeight:[stage.clientHeight,stage.scrollHeight],screen:[innerWidth,innerHeight],railInfo:[info.clientHeight,info.scrollHeight]};
  });
  if(short)for(const count of [2,3,4]){
    await begin(1,count===2?true:count);
    for(const inset of [8,24])for(const lang of [0,1,2]){
      await ready(await p.evaluate(l=>window.lang(l),lang));
      await apply(false,inset);const before=await geometry();await apply(true,inset);const after=await geometry();
      console.log('many-enemy geometry',JSON.stringify({width,height,count,inset,lang,before,after}));
      assert.equal(after.targets.length,count,'all real target buttons remain visible');
      assert(after.stripScroll[1]<=after.stripScroll[0]+1,'no new horizontal target scrolling');
      assert(after.targets.every(b=>b.center&&b.points===9&&b.x>=inset-1&&b.r<=width-inset+1&&b.y>=0&&b.b<=height+1),'all target hitboxes remain reachable inside safe area');
      assert(!after.horizontal&&!after.padOverlap&&!after.actorOverlap&&!after.cross&&after.board.w*after.board.h>=before.board.w*before.board.h*.94&&after.railInfo[0]>=25,'crowded board and readable forecast geometry preserved');
      assert(after.controls.every(b=>b.w>=(count===2?(width<760?36:42):width<760?28:count===4?36:42)&&b.h>=(count===2?(width<760?36:42):width<760?28:count===4?36:42)&&b.points===9),'crowded control floor not below existing');
      if(count===2){assert(after.targets.every(b=>b.y<after.forecastSelect.b&&b.b>after.forecastSelect.y),'two targets and forecast share one row');assert(after.railInfo[0]>=25&&after.important[0].b<=after.info.b+1,'two-target forecast stays legible');}
      if(inset===24){
        const snapshot=(await read()).state;
        for(const id of await p.locator('[data-quarter-target]').evaluateAll(els=>els.map(el=>el.getAttribute('data-quarter-target')))){
          const button=p.locator('[data-quarter-target="'+id+'"]');await tap(button,true);
          await p.waitForFunction(id=>document.querySelector('[data-quarter-target="'+id+'"]')?.getAttribute('aria-pressed')==='true',id);
          assert.deepEqual((await read()).state,snapshot,'target selection never advances turn');
          const selectedGeometry=await geometry();assert(!selectedGeometry.horizontal&&selectedGeometry.stripScroll[1]<=selectedGeometry.stripScroll[0]+1&&selectedGeometry.targets.length===count,'all target choices keep the strip stable');
        }
        if(lang===1)await shot('many-'+count+'-targets');
      }
    }
    console.log('PASS all real '+count+' enemy choices, all 3 languages and safe areas',width,height);
  }
  if(process.env.MANY_ONLY){await p.close();assert.deepEqual(errors,[]);continue;}
  // Real ordinary dungeon pack: compare same rendered state in all language modes.
  await begin(1);
  for(const inset of short?[8,24]:[8])for(const lang of [0,1,2]){
    await ready(await p.evaluate(l=>window.lang(l),lang));
    await apply(false,inset);const before=await geometry();
    await apply(true,inset);const after=await geometry();
    console.log('geometry',JSON.stringify({width,height,inset,lang,before,after}));
    if(short){
      const min=width<760?36:42,cmd=width<760?36:40;
      assert(before.controls.every(b=>b.w>=27&&b.h>=27),'baseline existing pad intact');
      assert(after.controls.every(b=>b.w>=min-0.5&&b.h>=min-0.5),'larger measured direction targets');
      assert(after.command.every(b=>b.h>=cmd-0.5&&b.w>=cmd-0.5),'comfortable command targets');
      assert(after.board.w*after.board.h>=before.board.w*before.board.h*(width<760?1.25:1.0),'ordinary board expansion at narrow short width, no regression wider');
      assert(after.railInfo[0]>=25&&after.stageHeight[1]<=after.stageHeight[0]+2&&after.important[0].b<=after.info.b+1,'readable forecast and no short-stage vertical overflow');
    }else{
      assert.deepEqual(after.board,before.board,'unchanged portrait/PC board geometry');
      assert.deepEqual(after.controls,before.controls,'unchanged portrait/PC direction controls');
    }
    assert(!after.horizontal&&!after.cross&&!after.padOverlap&&!after.actorOverlap,'no x-overflow or control/actor occlusion');
    if(short){assert(after.turn.w>0&&after.turn.h>0&&after.turn.x>=after.title.r-1&&after.turn.r<=after.tools.x+1&&after.turn.b<=after.stage.y+1,'turn and heading tools remain distinct');assert.equal(Number(after.turnValue),(await read()).state.delve.encounter.turn);}
    else assert.equal(after.turn.w,0,'only short landscape turn badge is visible');
    assert(after.controls.every(b=>b.x>=inset-1&&b.r<=width-inset+1&&b.y>=0&&b.b<=height+1),'pad inside safe viewport');
    assert(after.command.every(b=>b.x>=inset-1&&b.r<=width-inset+1&&b.y>=0&&b.b<=height+1),'command dock inside safe viewport');
    assert(after.controls.filter(b=>!b.disabled).every(b=>b.center&&b.points===9),'enabled pad centers and near edges work');
    assert(after.command.filter(b=>!b.disabled).every(b=>b.center&&b.points>=(short?9:5)&&!b.overflow),'command centers and text fit');
    if(short)assert(after.pad.x<=after.stage.x+9&&after.pad.b>=after.stage.b-12,'anchored lower-left in board rail');
    if(shots&&short&&lang===0){await apply(false,inset);await shot('before-inset'+inset);await apply(true,inset);await shot('after-inset'+inset)}
  }
  if(short){
    await begin(1,true);await apply(false,24);const before=await geometry();await apply(true,24);const after=await geometry();
    console.log('party geometry',JSON.stringify({width,height,before,after}));
    assert(after.targets.length>=2&&after.targets.every(b=>b.w>=(width<760?36:40)-.5&&b.h>=(width<760?32:36)-.5&&b.center&&b.points>=5),'real party target strip enlarged');
    assert(!after.horizontal&&!after.padOverlap&&!after.actorOverlap&&after.board.w*after.board.h>=before.board.w*before.board.h*.94&&after.railInfo[0]>=25&&after.stageHeight[1]<=after.stageHeight[0]+2&&after.important[0].b<=after.info.b+1,'party geometry maintained');
    const state=(await read()).state;await p.evaluate(()=>{window.targetInput=[];for(const type of ['pointerdown','pointerup','touchstart','touchend','click'])document.addEventListener(type,e=>{window.targetInput.push([type,e.target.closest?.('[data-quarter-target]')?.getAttribute('data-quarter-target'),e.target.tagName])},{capture:true})});
    async function selectTarget(edge){const targetId=await p.locator('[data-quarter-target][aria-pressed=false]').first().getAttribute('data-quarter-target');const selected=p.locator('[data-quarter-target="'+targetId+'"]');await tap(selected,edge);try{await p.waitForFunction(id=>document.querySelector('[data-quarter-target="'+id+'"]')?.getAttribute('aria-pressed')==='true',targetId,{timeout:5000});}catch(e){console.log('target-input evidence',await p.evaluate(()=>window.targetInput));throw e}return targetId}
    await apply(false,24);await selectTarget(false);await apply(true,24);const targetId=await selectTarget(true);
    assert.deepEqual((await read()).state,state,'target selection not a game turn');await shot('party-select');
    const expected=await p.evaluate(i=>window.expectedAim(i),Number(targetId)),aim=p.getByRole('button',{name:'Aim',exact:true});
    assert.equal(await aim.isEnabled(),expected.legal,'aim legality unchanged');if(expected.legal){await tap(aim,true);await settle();const aimResult=await read();assert.deepEqual(aimResult.state,expected.state);assert.deepEqual(aimResult.saved,expected.state);assert.deepEqual(aimResult.sounds,aimResult.last.sounds);console.log('PASS actual aim action',width,height,targetId)}

  }
  // Actual inputs: all four directions in separate legitimate battle restores.
  // On small screens each final move is tapped near a corner rather than merely
  // checking coordinates. Every resulting rule state/cue/save equals the model.
  const dirs=short?[0,1,2,3]:[0];
  for(const wanted of dirs){
    await begin(wanted%3);await apply(true,short?24:8);
    const path=await p.evaluate(d=>window.planDirection(d),wanted);assert(path?.length,'legal real route direction '+wanted);
    for(let j=0;j<path.length;j++){
      const d=path[j],expected=await p.evaluate(d=>window.expectedMove(d),d);assert(expected.legal);
      await tap(pad.locator('[data-tactical-move="'+d+'"]'),j===path.length-1);await settle();
      const after=await read();assert.deepEqual(after.state,expected.state);assert.deepEqual(after.saved,expected.state);
      assert.deepEqual(after.last.events,expected.events);assert.deepEqual(after.sounds,after.last.sounds);
    }
    const state=(await read()).state;await ready(await p.evaluate(()=>window.restore()));assert.deepEqual((await read()).state,state);
    console.log('PASS actual legal touch movement and exact save',width,height,wanted,path);
  }
  // Both existing secondary command menus remain reachable by actual taps;
  // opening/closing them must not take a battle turn.
  if(short){for(const lang of [0,1,2]){
    await begin(lang);await apply(true,24);
    const names=[['戦闘の技','Combat techniques','せんとうの わざ'][lang],['戦闘メニュー','Battle options','せんとう メニュー'][lang]];
    const original=(await read()).state;
    for(const name of names){
      await tap(p.getByRole('button',{name,exact:true}),true);
      const dialog=p.getByRole('dialog',{name});await dialog.waitFor();
      assert(await dialog.locator('.sa-screen-dialog-body button').count()>0,'full existing menu remains available');
      await tap(dialog.getByRole('button',{name:['閉じる','Close','とじる'][lang],exact:true}),true);await dialog.waitFor({state:'detached'});
      assert.deepEqual((await read()).state,original,'opening and closing full command menus never advances combat');
    }
  }}
  // An ordinary command still works after the control geometry adjustment.
  await begin(1);await apply(true,short?24:8);
  const expected=await p.evaluate(()=>window.expectedAttack('guard'));assert(expected.legal);
  await tap(p.getByRole('button',{name:'Guard and counter',exact:true}),true);await settle();
  const guarded=await read();assert.deepEqual(guarded.state,expected.state);assert.deepEqual(guarded.saved,expected.state);assert.deepEqual(guarded.last.events,expected.events);assert.deepEqual(guarded.sounds,guarded.last.sounds);
  assert.deepEqual(errors,[]);console.log('PASS command touch, battle state/save/sound',width,height);await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
