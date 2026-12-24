import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const [native,wasm]=process.argv.slice(2),c=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports,g=i=>c.block_get(i);
const commands=[],rows=[],state=()=>Array.from({length:70},(_,i)=>g(i)),grid=()=>state().slice(20);
function act(op,...a){const args=Array.from({length:10},(_,i)=>a[i]??0);commands.push(op+' '+args.join(' '));
 const r=op==='B'?c.block_begin(args[0],args[1]):op==='K'?c.block_key(args[0]):op==='T'?c.block_tick(args[0]):op==='R'?c.block_restore_begin(...args):op==='C'?c.block_restore_cell(args[0],args[1]):c.block_restore_end();
 rows.push(state().join(','));return r;
}
const begin=(t,s)=>act('B',t,s),key=n=>act('K',n),tick=(e=0)=>act('T',e);
function move(col){for(let i=0;i<8&&g(1)!==col;i++)assert.equal(key(g(1)<col?2:1),1);assert.equal(g(1),col);}
function remaining(b){
 const rows=Array.from({length:10},(_,i)=>b.slice(i*5,i*5+5)),kept=rows.filter(r=>!r.every(Boolean));return {count:10-kept.length,grid:[...Array(5*(10-kept.length)).fill(0),...kept.flat()]};
}
function drop(col,button=16){
 move(col);const b=grid(),p=g(5),s=g(4),lines=g(6),at=g(19)*5+g(1);assert.equal(b[at],0);b[at]=g(3);const expected=remaining(b);
 assert.equal(key(button),2);assert.equal(g(5),p+1);assert.equal(g(4),s+1+20*expected.count);assert.equal(g(6),lines+expected.count);assert.deepEqual(grid(),expected.grid);assert.equal(g(15),expected.count);
 assert.equal(g(7),1+Math.floor(g(6)/5));const status=g(18)&&expected.count?1:expected.grid.slice(0,5).some(Boolean)?2:0;assert.equal(g(0),status);
}
const horizontal=new Set();
for(let v=0;v<8;v++){
 begin(1,v);const b=grid(),gap=g(13),danger=g(14);assert.equal(b.slice(45).filter(Boolean).length,4);assert.notEqual(g(1),gap);assert.notEqual(g(1),danger);horizontal.add(g(1));
 assert.equal(key(4),0);drop(gap,[8,16,32][v%3]);assert.equal(g(0),1);assert.equal(g(4),21);assert.equal(g(6),1);assert.equal(key(16),0);
 begin(1,v);drop(g(14));assert.equal(g(0),2);assert.equal(g(4),1);assert.equal(g(6),0);
}
for(let s=0;s<20;s++){begin(0,s);horizontal.add(g(1));assert(grid().every(n=>!n));}
assert(horizontal.size>=4,'random horizontal distribution');
begin(0,17);const start=g(2),p=g(8);for(let i=0;i<p-1;i++)tick();assert.equal(g(2),start);tick();assert.equal(g(2),start+1);assert.equal(g(5),0);
for(let i=0;i<100;i++)drop(i%5,[8,16,32][i%3]);assert.equal(g(0),0);assert.equal(g(4),500);assert.equal(g(6),20);assert.equal(g(7),5);assert(grid().every(x=>x===0));
begin(0,1);for(let i=0;i<10;i++)drop(2);assert.equal(g(0),2);assert.equal(g(5),10);assert.equal(g(4),10);assert.equal(g(6),0);
begin(1,0);let old=-1;
for(let i=0;i<2610;i++){if(g(5)!==old){move(1);old=g(5);}assert.equal(g(0),0);tick();}
assert(g(5)>0);drop(g(13));assert.equal(g(0),1);assert(g(10)>=2610);
begin(1,0);tick(1);assert.equal(g(0),3);assert.equal(g(5),0);
begin(0,23);for(let i=0;i<12;i++)drop(i%5);for(let i=0;i<77;i++)tick();move(4);
const snap=state(),args=[snap[1],snap[2],snap[3],snap[4],snap[5],snap[6],snap[12],snap[9],snap[10],snap[11]];
begin(0,99);act('R',...args);for(let i=0;i<50;i++)assert.equal(act('C',i,snap[20+i]),1);assert.equal(act('E'),1);
for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,12,18,19])assert.equal(g(i),snap[i]);assert.deepEqual(grid(),snap.slice(20));
const oldscore=g(4);drop(4);assert(g(4)>oldscore);act('R',...args);for(let i=0;i<50;i++)act('C',i,i===0?1:snap[20+i]);assert.equal(act('E'),0,'reject corrupted top-row state');
const run=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(run.status,0,run.stderr);const actual=run.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native/WASM transition '+i);
console.log('PASS '+rows.length+' exact native/WASM transitions across 70 fields; independent row removal, score +1/+20 and top-out oracle; 8 short variants, all three drop inputs, true gravity, 20 full rows/500 points/level5, true full and short loss, late 43.5s real steering, exact validated resume and corrupt save rejection.');
