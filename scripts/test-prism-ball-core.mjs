import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {aimPrism,prismGoal,prismNames} from './fixtures/prism-ball-driver.mjs';
const [native,wasm]=process.argv.slice(2);assert.ok(native&&wasm);
const {instance:{exports:e}}=await WebAssembly.instantiate(await readFile(wasm),{});
let commands=[],expected=[],boards=new Set();
const snap=()=>({...Object.fromEntries(prismNames.map((k,i)=>[k,e.prism_get(i)])),tiles:Array.from({length:84},(_,i)=>e.prism_get(100+i))});
function row(line){const s=snap();commands.push(line);expected.push([...prismNames.map(k=>s[k]),...s.tiles].join(','));
 assert.equal(s.remaining,s.tiles.filter(t=>t>=10&&t<15).length);
 assert.equal(s.initial-s.cleared,s.remaining);
 assert.ok(s.x>=24&&s.x<=12*128-24&&s.y>=24&&s.y<=7*128-24);
 assert.ok(Math.abs(s.vx)<=28&&Math.abs(s.vy)===28&&s.mode>=0&&s.mode<s.modes);
 assert.ok(s.lives>=0&&s.lives<=s.startLives&&s.left===-1);
 if(s.phase===1){assert.equal(s.remaining,0);assert.ok(s.sealHits>0&&s.score>80);}
 if(s.phase===2){assert.equal(s.lives,0);assert.equal(s.score,0);}
 return s;
}
function begin(stage,short,host){e.prism_begin(stage,short,host);const s=row('0 '+[stage,short,host].join(' '));boards.add(s.tiles.join(','));assert.equal(s.mode,0);assert.equal(s.age,0);return s;}
function tick(k){const a=snap();const result=e.prism_tick(k),b=row('1 '+k);assert.equal(result,b.phase);
 if(a.phase)assert.deepEqual(b,a);
 else {
  assert.equal(b.age,a.age+1);
  if(b.damage>a.damage)assert.equal(b.lives,a.lives-1);
  else {assert.equal(b.lives,a.lives);if(b.cleared>a.cleared){assert.ok(b.cleared-a.cleared<=2);assert.equal(b.score,b.cleared*15+(b.phase===1?80+10*b.lives:0));}}
  for(let i=0;i<84;i++)if(a.tiles[i]>=10&&a.tiles[i]<15&&b.tiles[i]===0)assert.ok(a.tiles[i]===10+a.mode||a.tiles[i]===10+b.mode);
 }
 return b;
}
function drive(policy,done,limit=1500){let s=snap();for(let i=0;i<limit;i++){if(done(s))return s;assert.equal(s.phase,0,'unexpected loss');s=tick(policy(s));}throw Error('No outcome');}
function win(){const s=drive(s=>aimPrism(s,prismGoal(s)),s=>s.phase===1);assert.ok(s.switches>0&&s.damage===0);tick(3);return s;}
function lose(){const s=drive(()=>1,s=>s.phase===2);assert.equal(s.damage,s.startLives);tick(2);return s;}
for(let i=0;i<9;i++){begin(i,+(i===8),1);win();begin(i,+(i===8),0);lose();}
assert.equal(boards.size,9);
begin(0,1,1);
let s=drive(()=>2,s=>s.blocked>0,120);assert.equal(s.remaining,2);assert.equal(s.mode,0);assert.equal(s.tiles.filter(t=>t===11).length,1);
s=drive(s=>aimPrism(s,s.seal),s=>s.sealHits>0,300);assert.ok(s.remaining>0&&s.phase===0);
win();
begin(0,1,1);
for(let i=0;i<1200;i++)tick(0);
assert.equal(snap().phase,0);assert.equal(snap().age,1200);assert.ok(snap().remaining>0);win();
begin(0,1,1);for(let i=0;i<1200;i++)tick(0);lose();
begin(0,1,1);const initial=snap();tick(4);assert.equal(snap().x,initial.x);tick(8);tick(16);tick(32);assert.equal(snap().x,initial.x);
tick(1);assert.ok(snap().vx<0);const vel=snap().vx;tick(0);assert.ok(Math.abs(snap().vx)<Math.abs(vel));
let random=48019;const rng=m=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return random%m;};
for(let i=0;i<80;i++){begin(rng(8),+(i%13===0),i%2);for(let n=0;n<190;n++)tick(rng(128));}
const actual=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:64*1024*1024});
assert.equal(actual.status,0,actual.stderr);const rows=actual.stdout.trim().split('\n');assert.equal(rows.length,expected.length);
for(let i=0;i<rows.length;i++)assert.equal(rows[i],expected[i],'native/WASM row '+i);
console.log('Prism Ball Lab: '+rows.length+' exact 109-field native/WASM traces; 9 distinct playable boards, real neutral inertia, mismatched tile retained, locked seal rejects, all wins & hazard losses, 48s untimed late win/loss, terminal freeze.');
