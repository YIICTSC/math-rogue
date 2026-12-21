import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {Trail} from './fixtures/kana-trail-tickets.mjs';
const [exe,wasm]=process.argv.slice(2),mod=await WebAssembly.compile(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:{trail_begin:boot,trail_tick:input,trail_get:at}}=await WebAssembly.instantiate(mod);
const commands=[],snapshots=[];
const rec=(cmd,r)=>{commands.push(cmd);snapshots.push([r,...Array.from({length:48},(_,i)=>at(i))].join(','));return r;};
const begin=(room=0,short=0,host=0)=>{boot(room,short,host);rec('0 '+room+' '+short+' '+host,0);};
const tick=k=>rec('1 '+k,input(k));
const cells=()=>Array.from({length:32},(_,i)=>at(16+i)).join('');
function aim(c){
 if(at(9)!==c.axis)tick(32);
 for(let j=0;j<20&&at(2)!==c.x;j++)tick(at(2)<c.x?2:1);
 for(let j=0;j<20&&at(3)!==c.y;j++)tick(at(3)<c.y?8:4);
 assert.equal(at(2),c.x);assert.equal(at(3),c.y);assert.equal(at(9),c.axis);
}
function explore(c){
 for(const axis of [0,1])for(let y=0;y<4-(axis?c.len-1:0);y++)for(let x=0;x<8-(axis?0:c.len-1);x++)yieldPoint({x,y,axis});
 function yieldPoint(p){ candidates.push(p); }
}
let candidates=[];
for(let r=0;r<=8;r++){
 const short=r===8,a=short?Trail.short:Trail.full[r];
 begin(r,+short,+short);assert.equal(cells(),a[0].grid);
 for(let i=0;i<a.length;i++){
  const c=a[i];assert.equal(at(12),c.len);assert.equal(cells(),c.grid);
  const record=axis=>c.grid.length===32&&[c.jp,c.en].every(text=>new Set(text).size===text.length)&&[0,1].includes(axis);
  assert(record(c.axis));candidates=[];explore(c);
  const exact=candidates.filter(p=>{
   const values=Array.from({length:c.len},(_,k)=>c.grid[(p.y+(p.axis?k:0))*8+p.x+(p.axis?0:k)]);
   return [c.jp,c.en].every(text=>values.map(k=>text[Number(k)-1]).join('')===text.slice(0,c.len));
  });
  assert.deepEqual(exact,[{x:c.x,y:c.y,axis:c.axis}]);
  aim(c);assert.equal(tick(16),i===1?1:0);assert.equal(at(5),i+1);
  while(at(13))tick(0);
 }
 assert.equal(at(8),short?180:200+r*25);assert.equal(at(0),1);assert.equal(tick(16),0);
}
begin(0,1,1);assert.equal(at(4),-1);
for(let i=0;i<3;i++)assert.equal(tick(16),i===2?-1:0);assert.equal(at(11),0);assert.equal(at(0),2);assert.equal(at(5),0);
begin(0,1,1);aim(Trail.short[0]);tick(16);while(at(13))tick(0);aim({...Trail.short[1],axis:0});tick(16);assert.equal(at(11),2);assert.equal(at(5),1);
for(let i=0;i<430;i++)tick(0);assert.equal(at(0),0);aim(Trail.short[1]);assert.equal(tick(16),1);
begin(0,1,0);for(let i=0;i<299;i++)tick(0);assert.equal(tick(0),-1);assert.equal(at(0),3);
begin(0,0,1);for(let i=0;i<2999;i++)tick(0);assert.equal(tick(0),-1);
let seed=71322;
for(let t=0;t<30;t++){
 begin(t%8,t%3===0?1:0,1);
 for(let i=0;i<490;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const k=[0,1,2,4,8,16,32,0][seed>>>29];
  const x=at(2),y=at(3),axis=at(9),len=at(12),grid=cells(),prior=at(5);
  tick(k);assert(at(2)<=8-(at(9)?1:at(12)));assert(at(3)<=4-(at(9)?at(12):1));
  if(at(5)>prior){assert.equal(k,16);for(let j=0;j<len;j++)assert.equal(grid[(y+(axis?j:0))*8+x+(axis?0:j)],String(j+1));}
 }
}
const proc=spawnSync(exe,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:10*1024*1024});assert.equal(proc.status,0,proc.stderr);
const rows=proc.stdout.trim().split('\n');assert.equal(rows.length,snapshots.length);for(let i=0;i<rows.length;i++)assert.equal(rows[i],snapshots[i],'native/WASM mismatch '+i);
console.log(`18 uniquely visible targets in both languages, ${rows.length} native/WASM exact transitions`);
