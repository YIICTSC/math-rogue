import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
const scratch=await mkdtemp(join(tmpdir(),'rush-weather-test-'));
try {
  const file=join(scratch,'weather.mjs');
  const paths=Object.fromEntries(['rainpostGarden','pressurePocket','weatherRounds'].map(id=>[id,resolve('src/mini-games/after-school-rush/pocket/'+id+'.ts')]));
  await build({stdin:{contents:Object.entries(paths).map(([i,p])=>'export * as '+i+' from '+JSON.stringify(p)).join('\n')+'\nexport * from '+JSON.stringify(resolve('src/mini-games/after-school-rush/controls.ts')),resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:file});
  const {rainpostGarden:g,pressurePocket:p,weatherRounds:r,controlsFor,resolveControl}=await import(pathToFileURL(file));
  const c=(now=0,before=0)=>({now,before,dt:now-before});
  let routeChecks=0,activeStates=0;
  for(const [k,spec] of [g.GARDEN_RUSH,...g.GARDEN_MAPS].entries()){
    const decoded=g.decodeGarden(spec),m=g.makeGarden(spec),boot=g.rainSeed(decoded);
    assert(decoded.crops.length>=1&&decoded.crops.length<=4);
    assert.deepEqual(m.initial,boot);
    const t=g.solveGarden(decoded,boot);assert(t?.length, 'solvable garden '+k);
    if(k===0)assert.deepEqual(t,[6,6]);
    assert(t.length<spec.turns,'allow some exploration budget '+k);
    let live=boot;
    for(const i of t){
      const displayed=m.display(live,c());
      assert.equal(displayed.buttons.length,12);
      assert.equal(displayed.buttons[i].disabled,false);
      assert.equal(m.result(live),undefined);
      live=m.tap(live,i,c());
    }
    assert.equal(m.result(live),'clear');assert.equal(m.tap(live,live[0],c()),undefined);
    assert.deepEqual(boot,g.rainSeed(decoded),'retry is identical');
    assert.equal(m.tap(boot,-1,c()),undefined);assert.equal(m.tap(boot,12,c()),undefined);assert.equal(m.tap(boot,.25,c()),undefined);
    if(k>0){
      const hint=g.GARDEN_CAMPAIGN[k-1].hint(boot);
      assert.equal(hint.index,t[0]);
      // Explore the full state graph permitted by UI, checking every tile hit
      // is either an advertised garden verb or a true no-op and active hints help.
      const stack=[boot], seen=new Set();
      while(stack.length){
        const s=stack.pop(), key=JSON.stringify(s);
        if(seen.has(key))continue;
        seen.add(key);
        if(m.result(s))continue;
        activeStates++;
        const view=m.display(s,c(55));
        for(let i=0;i<12;i++){
          const next=m.tap(s,i,c(55));
          assert.equal(view.buttons[i].disabled,!next);
          if(next){assert.equal(next[2],s[2]+1);assert(next[1]>=0&&next[1]<=spec.capacity);stack.push(next);}
        }
      }
    }
    routeChecks++;
  }
  const leftRight=controlsFor(r.POCKET_WEATHER_ROUNDS[1].entry);
  assert.equal(leftRight.scheme,'dual');
  assert.deepEqual(resolveControl(leftRight,0,2,'a'),{index:0});
  assert.deepEqual(resolveControl(leftRight,0,2,'b'),{index:1});
  const plan=controlsFor(r.POCKET_WEATHER_ROUNDS[0].entry);
  assert.equal(plan.scheme,'select');assert.equal(plan.columns,4);
  assert.deepEqual(resolveControl(plan,2,12,'down'),{cursor:6});
  let pressureChecks=0,minSlack=Infinity;
  for(const [k,shaft] of [p.SHAFT_RUSH,...p.SHAFT_MAPS].entries()){
    const m=p.makeDescent(shaft), ends=shaft.strata.reduce((n,l)=>n+l.ms,0);
    assert.equal(m.result(p.descend(shaft,m.initial,ends)),'mistake','standing still eventually fails '+k);
    for(const cadence of [16,101,230]){
      let s=p.descentStart(shaft),now=0;
      for(const stratum of shaft.strata){
        assert(stratum.gaps.every(x=>x>0));
        const nextEnd=s[4]+stratum.ms, options=Array.from({length:5},(_,i)=>i).filter(i=>stratum.gaps[2]&(1<<i));
        const target=options.reduce((best,i)=>Math.abs(i-s[1])<Math.abs(best-s[1])?i:best,options[0]);
        let moves=0;
        while(s[1]!==target){
          assert(moves++<5);
          const dir=Math.sign(target-s[1]), tap=dir===-1?0:1;
          const old=s;
          assert.equal(m.display(s,c(now)).buttons[tap].disabled,false);
          s=m.tap(s,tap,c(now));assert(s);
          assert.equal(s[2],old[1]+dir);
          const waiting=s;
          assert.equal(m.tap(s,tap,c(now+1)),undefined,'cannot spam an in-flight move');
          assert.equal(p.descend(shaft,s,now+1),waiting);
          now+=Math.ceil(stratum.travel/cadence)*cadence;s=m.tick(s,c(now));
          assert(now<nextEnd,'reachable final refuge '+k);
        }
        minSlack=Math.min(minSlack,nextEnd-now);s=m.tick(s,c(nextEnd));
        assert.equal(s[5],shaft.health,'no case steals suit durability');
        now=nextEnd;
      }
      assert.equal(m.result(s),'clear');
      assert.deepEqual(p.descend(shaft,m.initial,Math.min(560,ends)),m.tick(m.tick(m.initial,c(180)),c(560,180)),'frame partition');
      assert.strictEqual(p.descend(shaft,s,now),s,'repeat frame stable');
      pressureChecks++;
    }
  }
  const a={health:2,strata:[{ms:2000,travel:150,gaps:[2,4,8]},{ms:2000,travel:150,gaps:[1,2,2]}]};
  const initial=p.descentStart(a);
  assert.equal(p.descend(a,p.steerPocket(a,initial,1,1850),2000)[5],2,'arriving exactly at seal survives');
  assert.equal(p.descend(a,p.steerPocket(a,initial,1,1851),2000)[5],1,'arrival 1ms late loses one durability');
  assert.equal(p.descend(a,initial,4000)[5],0,'coarse frame still processes all failures in order');
  assert.equal(p.steerPocket(a,initial,0,0),undefined);
  assert.equal(p.steerPocket(a,[0,0,0,0,0,2,0],-1,0),undefined);
  assert(r.POCKET_WEATHER_ROUNDS.every(x=>r.POCKET_WEATHER_EDITIONS[x.entry.key]?.stages.length===6));
  console.log('PASS independent original weather/pressure rules:',{gardenRoutes:routeChecks,reachableGardenStates:activeStates,pressureRoutes:pressureChecks,minSlack});
}finally{await rm(scratch,{recursive:true,force:true});}
