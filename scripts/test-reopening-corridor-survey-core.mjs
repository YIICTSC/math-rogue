import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
import {fields,beginFold,oracleFold,readFoldCore,vector,assertFold,passable,pathFold,routePlan,restored,L,R,U,D,A,B} from './fixtures/reopening-corridor-survey-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert(native&&wasm);const {instance}=await WebAssembly.instantiate(await readFile(wasm));const c=instance.exports;let m,observations=0;const cmds=[],rows=[];
function chk(){const x=readFoldCore(c);assert.deepEqual(x,m,'native/WASM/reference tick '+m.ticks+' stage '+m.level);assertFold(m,assert);rows.push(vector(m).join(' '));observations++;return m;}
function begin(stage,trial,untimed){cmds.push('B '+stage+' '+Number(trial)+' '+Number(untimed));c.fold_begin(stage,+trial,+untimed);m=beginFold(stage,trial,untimed);return chk();}
function tick(k=0){cmds.push('T '+k);c.fold_tick(k);m=oracleFold(m,k);return chk();}
function idle(n){for(let i=0;i<n;i++)tick();return m;}
function walk(x,y,delay=0){for(const k of pathFold(m,x,y)){tick(k);if(delay)idle(delay);}return m;}
function activate(index=0){walk(m['sx'+index],m['sy'+index]);assert(m.timer>0&&m.used&(1<<index));return m;}
function crossSample(which){walk(which===1?4:8,which===1?m.sampley1:m.sampley2);tick(A);assert(m.found&which);return m;}
function clear(){activate();crossSample(1);crossSample(2);walk(1,3);assert.equal(m.phase,1);assert.equal(m.count,2);return m;}
const unique=new Set();for(let st=0;st<8;st++)for(const trial of [true,false]){
 begin(st,trial,true);if(!trial)unique.add(JSON.stringify(fields.filter(k=>k.startsWith('fixed')||k.startsWith('fold')||k.startsWith('sampley')).map(k=>m[k])));
 const p=routePlan(st,trial,1);for(const k of p.actions)tick(k);assert.equal(m.phase,1);assert.deepEqual(m,p.state);assert.equal(m.found,3);assert.equal(m.forced,0);assert(m.moves>10);assert(m.timer>0||m.x<4);
}assert.equal(unique.size,8);
// Exact same target cell before, during, then after restoration; every panel changes concurrently,
// fixed walls never change, samples only under the actual revealed wall and once.
begin(0,true,true);const initial=m;tick(B);assert.equal(m.started,0);tick(A);assert.equal(m.found,0);
tick(U);tick(R);tick(R);const closed=m;assert.equal(closed.timer,0);tick(R);assert.equal(m.x,3);assert.equal(m.event,5);assert.equal(m.blocked,1);assert(!passable(m,4,2));
walk(3,3);assert(m.activated&&m.timer===m.duration);const open=m;
for(let y=0;y<7;y++){assert.equal(open['fixed'+y],closed['fixed'+y]);assert.equal(open['fold'+y],closed['fold'+y]);assert.equal(open['pass'+y]&~closed['pass'+y],closed['fold'+y]);}
assert(!passable(m,4,1));walk(3,1);tick(R);assert.equal(m.x,3);assert.equal(m.event,5);
walk(3,2);tick(R);assert.equal(m.x,4);assert.equal(m.y,2);tick(A);assert.equal(m.found,0);
walk(4,3);tick(A);assert.equal(m.found,1);const a=m;tick(A);assert.equal(m.event,7);assert.equal(m.found,a.found);
walk(5,3);assert(passable(m,5,3));const safe=[m.safex,m.safey];idle(m.timer);assert.equal(m.event,4);assert.equal(m.forced,1);assert.equal(m.seals,1);assert.deepEqual([m.x,m.y],safe);assert.equal(m.found,0);assert.equal(m.timer,0);assert.equal(m.phase,0);
for(let y=0;y<7;y++)assert.equal(m['pass'+y],closed['pass'+y]);assert.deepEqual([m.x,m.y],[3,2]);tick(R);assert.equal(m.x,3);assert.equal(m.event,5);assert(!passable(m,4,2));
// Stronger marked-cell witness: the *identical sample cell* is initially
// blocked, then traversable and collectible once, then solid again.
begin(1,true,true);tick(U);tick(R);tick(R);assert.deepEqual([m.x,m.y],[3,2]);assert.equal(m.sampley1,2);assert.equal(m.timer,0);
tick(R);assert.equal(m.event,5);assert.equal(m.found,0);assert(!passable(m,4,2));
tick(D);assert.equal(m.event,2);tick(U);tick(R);assert.deepEqual([m.x,m.y],[4,2]);tick(A);assert.equal(m.event,3);assert.equal(m.found,1);tick(A);assert.equal(m.event,7);assert.equal(m.found,1);
idle(m.timer);assert.equal(m.event,4);assert.equal(m.found,0);assert.deepEqual([m.x,m.y],[3,2]);assert(!passable(m,4,2));tick(R);assert.equal(m.event,5);assert.deepEqual([m.x,m.y],[3,2]);
// In a wall cell at exact expiry, fallback removes latest mark and returns to legal ordinary safe position.
begin(0,true,true);activate();crossSample(1);idle(m.timer);assert.equal(m.forced,1);assert.equal(m.found,0);assert.equal(m.x,3);assert.equal(m.y,3);assert(passable(m,m.x,m.y));
activate(1);walk(4,4);assert(m.timer>0);idle(m.timer);assert.equal(m.phase,2);assert.equal(m.reason,1);assert.equal(m.seals,0);assert(passable(m,m.x,m.y));
// Even if both marks were collected, a forced teleport cannot be a clear.
begin(0,true,true);activate();crossSample(1);crossSample(2);assert.equal(m.found,3);idle(m.timer);assert.equal(m.phase,0);assert.equal(m.found,1);assert.equal(m.forced,1);walk(1,3);assert.equal(m.phase,0);
// Two wasted reachable switches in safe area cause a real resource loss without seal loss.
begin(0,true,true);activate();idle(m.timer);assert.equal(m.event,6);activate(1);idle(m.timer);assert.equal(m.phase,2);assert.equal(m.reason,2);assert.equal(m.seals,2);assert.equal(m.used,3);assert(m.switches>0,'unreachable eastern switch does not fake continuation');
// Actual nonqualifying blocked attempts deplete finite walking resources.
begin(0,true,true);for(let i=0;i<m.budget;i++)tick(L);assert.equal(m.phase,2);assert.equal(m.reason,3);assert.equal(m.started,0);assert.equal(m.moves,0);assert.equal(m.blocked,m.budget);
// Late Jikkuri true clear with activation timer still genuine. Ordinary native deadline, idle nonqualifying.
for(let st=0;st<8;st++){begin(st,true,true);idle(700);assert.equal(m.started,0);assert.equal(m.phase,0);assert.equal(clear().phase,1);assert(m.ticks>650);}
begin(0,true,false);idle(650);assert.equal(m.phase,3);assert.equal(m.started,0);assert.equal(m.reason,4);const locked=m;tick(R);assert.deepEqual(m,locked);
// Active timer replay at nonterminal checkpoint including actual zero ticks.
begin(0,false,true);const hist=[R,R,R,A,0,0,D,0];for(const k of hist)tick(k);assert(m.timer>0);assert.equal(m.found,1);const expected=m;assert.deepEqual(restored(0,hist),expected);begin(0,false,true);for(const k of hist)tick(k);assert.deepEqual(m,expected);idle(m.timer);assert.equal(m.forced,1);
// Broad mixed actions, arbitrary waits, forced closures, locks.
let prng=0x212287;for(let i=0;i<115;i++){begin(i%8,i%3!==0,i%2===0);for(let t=0;t<750&&!m.phase;t++){prng=(Math.imul(prng,1664525)+1013904223)>>>0;tick([0,0,0,L,R,U,D,A,B,A|B,63][prng%11]);}if(m.phase){const old=m;tick(R);assert.deepEqual(m,old);}}
const out=spawnSync(native,[],{input:cmds.join('\n')+'\n',encoding:'utf8',maxBuffer:96*1024*1024});assert.equal(out.status,0,out.stderr);const actual=out.stdout.trim().split('\n');assert.equal(actual.length,rows.length);for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native row '+i);
console.log('Reopening corridor native/WASM/independent geometry',observations,'x',fields.length,'eight unique full and short layouts; exact same-cell block/open/block, every panel simultaneous, fixed baffles, marks/duplicates, safe closure, resource loss, late, restore.');
