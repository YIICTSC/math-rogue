import assert from 'node:assert/strict';
import { build } from 'esbuild';
const B=await build({stdin:{contents:[
  "export * from './src/mini-games/after-school-rush/pocket/spotlightRoutes'",
  "export * from './src/mini-games/after-school-rush/engine'",
  "export * from './src/mini-games/after-school-rush/controls'",
  "export * from './src/mini-games/after-school-rush/catalog'",
  "export * from './src/mini-games/arduboy/arduboyCatalog'",
].join(';'),resolveDir:process.cwd()},format:'esm',platform:'node',write:false,bundle:true});
const E=await import('data:text/javascript;base64,'+Buffer.from(B.outputFiles[0].text).toString('base64'));
const [mirror,parcel]=E.POCKET_ROUTE_ROUNDS.map(x=>x.entry);
const keys=[mirror.key,parcel.key];
const zero={now:0,before:0,dt:0};
const board=(entry,s)=>entry.game.mechanic.display(s,zero);
const signature=(e,s)=>board(e,s).buttons.map(b=>[b.text[1],b.disabled]).join('|');

function solve(entry,initial){
  const m=entry.game.mechanic,queue=[[initial,[]]],visited=new Set([String(initial)]);
  for(let k=0;k<queue.length;k++){
    const [s,steps]=queue[k];
    for(const [i,button] of board(entry,s).buttons.entries()){
      if(button.disabled)continue;
      const next=m.tap(s,i,zero);
      if(!next||typeof next==='string')continue;
      if(m.result(next)==='clear')return [...steps,i];
      if(m.result(next)||visited.has(String(next)))continue;
      visited.add(String(next));queue.push([next,[...steps,i]]);
    }
  }
  throw Error('No legal solution: '+entry.key+' '+String(initial));
}

function moveCursor(stage,goal){
  const profile=E.controlsFor(stage.round.entry);
  const dirs=['up','down','left','right'], start=stage.round.cursor??0;
  const scanned=new Set([start]), queue=[[start,[]]];
  for(let i=0;i<queue.length;i++){
    const [at,path]=queue[i];
    if(at===goal){
      for(const command of path)stage=E.control(stage,stage.now,command);
      return E.control(stage,stage.now,'a');
    }
    for(const command of dirs){
      const n=E.resolveControl(profile,at,9,command)?.cursor;
      if(n!=null&&!scanned.has(n)){scanned.add(n);queue.push([n,[...path,command]]);}
    }
  }
  throw Error('Controller cannot reach cell '+goal);
}
function play(entry,seed,control){
  const ready=E.start({kind:'practice',entry},100,seed);
  let s=E.step(ready,100+E.readyDuration(ready));
  const path=solve(entry,s.round.state);
  for(const tile of path){
    s=E.step(s,s.now+700);
    assert.equal(s.tag,'play');
    s=control?moveCursor(s,tile):E.step(s,s.now,{index:tile});
  }
  assert.equal(s.tag,'feedback');
  assert.equal(s.outcome,'clear');
  assert.equal(s.run.wins,1);
  const completed=board(entry,s.round.state);
  assert(completed.buttons.every(x=>x.disabled));
  assert.equal(completed.meter,1);
  assert(s.resolvedAt<entry.game.seconds*1000);
  assert.equal(E.step(s,s.now+E.feedbackDuration(s)+1).tag,'results');
  return path.length;
}
assert.deepEqual(keys,['festival/pocket-spotlight-shift','yard/pocket-night-routes']);
assert(E.ARDUBOY_CATALOG.some(g=>g.id==='RPG/Creapawn.hex'&&g.title==='Creapawn'));
assert(E.ARDUBOY_CATALOG.some(g=>g.id==='Racing/Randocity.hex'&&g.title==='Randocity'));

for(const entry of [mirror,parcel]){
  const variants=new Set();
  for(let seed=0;seed<80;seed++){
    const m=entry.game.mechanic;
    const s=m.initialFor(seed,0);
    assert.deepEqual(s,m.initialFor(seed,0),'same seed reproduces same board');
    variants.add(signature(entry,s));
    assert.equal(m.result(s),undefined,'must have no instant clear');
    assert(solve(entry,s).length<=5,'representative Rush scene is short');
  }
  assert(variants.size>=3,'Rush replay is not one static layout');
  assert.equal(E.controlsFor(entry).scheme,'select');
  assert.equal(E.controlsFor(entry).columns,3);
  assert(!E.CATALOG.some(g=>g.game.id===entry.game.id),'wave-two variants do not change the story catalog');
}
const lengths=[];
for(const base of [mirror,parcel]){
  const stages=E.POCKET_ROUTE_CAMPAIGNS[base.key].stages;
  assert.equal(stages.length,6);
  assert.equal(stages[0].configure,undefined);
  assert.equal(new Set(stages.map(s=>s.title[0])).size,6);
  const routes=[];
  const boards=new Set();
  for(const st of stages){
    assert(st.title.length===3&&st.summary.length===3);
    const entry=st.configure?.(base)??base;
    const normal=entry.game.mechanic.initialFor(st.seed,0);
    boards.add(signature(entry,normal));
    routes.push(play(entry,st.seed,false));
    assert.equal(routes.at(-1),play(entry,st.seed,true));
    if(base===parcel)for(let seed=0;seed<18;seed++)
      assert(solve(entry,entry.game.mechanic.initialFor(seed,0)).length <= 17);
  }
  assert.equal(boards.size,6,'all campaign boards differ');
  assert(Math.max(...routes)>routes[0],'campaign introduces more than an opening remix');
  lengths.push(routes);
}
const mirrorStart=mirror.game.mechanic.initialFor(0,0);
let wrong=mirrorStart;
for(let count=0;count<4;count++)wrong=mirror.game.mechanic.tap(wrong,3,zero);
assert.equal(mirror.game.mechanic.result(wrong),'mistake','unprepared flashes exhaust the common hands budget');
assert.equal(mirror.game.mechanic.tap(mirrorStart,8,zero),undefined,'receiver buttons are not switches');

for(let seed=0;seed<20;seed++){
  const state=parcel.game.mechanic.initialFor(seed,0);
  const view=board(parcel,state);
  assert(view.buttons.some(x=>x.disabled)&&view.buttons.some(x=>!x.disabled),'the same board explains allowed/blocked roads');
  for(const [i,cell] of view.buttons.entries())if(cell.disabled)
    assert.equal(parcel.game.mechanic.tap(state,i,zero),undefined,'a one-way cannot be bypassed with a direct tap');
}
console.log('PASS: 12 campaign levels by true touchscreen/keyboard dispatch; 268 solvable generated starts; blocked routes, flash budget, language, and distinct short-to-long progression. Canonical minimum actions:',JSON.stringify(lengths));
