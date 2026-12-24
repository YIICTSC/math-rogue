import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {codes,courses,fields,nativeFields,coursePlan,moves} from './fixtures/waterlab-pulse-driver.mjs';
const path=process.argv[3]??'public/arcade/waterlab-pulse-line/core.wasm',native=process.argv[2];
assert(native,'need the native proof executable');
const mod=new WebAssembly.Module(readFileSync(path)),c=new WebAssembly.Instance(mod,{}).exports;
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const fullPorts={ '-':[2,8],'|':[1,4],a:[1,2],b:[2,4],c:[4,8],d:[8,1],F:[8,2],f:[1,4],'>':[2,8],'<':[2,8],v:[1,4],'^':[1,4],G:[8]};
const opposite={1:4,2:8,4:1,8:2},allowed={'>':2,'v':4,'^':1,'<':8};
const inKey={1:8,2:2,4:1,8:4},delta={1:[0,-1],2:[1,0],4:[0,1],8:[-1,0]};
const get=k=>c.pulse_get(fields.indexOf(k));const cmd=[],proof=[];let m;
function neighbor(pos,p){const [dx,dy]=delta[p],x=pos%9+dx,y=Math.floor(pos/9)+dy;return x>=0&&x<9&&y>=0&&y<5?y*9+x:-1;}
function state(){
 const v=m;const field=fields.map(k=>k==='remaining'?v.parts.length-v.placed:k==='left'?v.limit===null?0:Math.max(0,v.limit-v.age):k==='next'?ids(v.parts[v.placed]):k==='next2'?ids(v.parts[v.placed+1]):k==='next3'?ids(v.parts[v.placed+2]):v[k]);
 const expects=nativeFields.map(i=>i<24?field[i]:i<69?ids(v.grid[i-24]):i<117?+v.wet.has(i-72):ids(v.parts[i-120]));
 const received=nativeFields.map(i=>c.pulse_get(i));assert.deepEqual(received,expects);
 proof.push(received.join(' '));
}
function ids(t){return t?codes.indexOf(t):0;}
function begin(room,quick=false,managed=true){
 c.pulse_begin(room,+quick,+managed);cmd.push(`0 ${room} ${+quick} ${+managed}`);
 room=quick?8:Math.max(0,Math.min(7,room));const c0=courses[room],source=c0.board.indexOf('S'),sink=c0.board.indexOf('G');
 m={phase:0,age:0,cursor:source+1,head:source,heading:2,pressure:2,placed:0,points:0,filtered:0,valved:0,settling:0,event:0,serial:0,fault:0,distance:0,room,source,sink,edits:0,grid:[...c0.board],wet:new Set([source]),parts:[...c0.queue],limit:quick&&!managed?720:null};
 state();
}
function frame(mask){
 c.pulse_tick(mask);cmd.push('1 '+mask);const e=m;
 if(e.phase){state();return;}
 e.age++;
 const evt=n=>{e.event=n;e.serial++;};
 const failure=f=>{e.fault=f;e.pressure--;if(e.pressure){evt(7);}else{e.phase=2;evt(9);}};
 if(e.limit!==null&&e.age>=e.limit){e.phase=3;evt(10);}
 else if(mask&32){
  if(e.settling){e.settling=0;e.filtered=1;e.points+=47;e.fault=0;evt(4);}
  else{
   const next=neighbor(e.head,e.heading),tile=e.grid[next],incoming=opposite[e.heading],p=fullPorts[tile];
   if(next<0||tile==='.'||tile==='#')failure(1);
   else if(e.wet.has(next))failure(5);
   else if(!p?.includes(incoming))failure(2);
   else if(allowed[tile]&&allowed[tile]!==e.heading)failure(3);
   else if(tile==='G'&&!(e.filtered&&e.valved))failure(4);
   else{
    e.wet.add(next);e.head=next;e.distance++;e.points+=12;e.fault=0;
    if(tile==='G'){e.points+=e.pressure*11;e.phase=1;evt(8);}
    else{
     const valve=!!allowed[tile],isFilter=tile==='f'||tile==='F';
     e.heading=p.find(x=>x!==incoming);
     if(valve){e.points+=e.valved?0:39;e.valved=1;}
     e.settling=+isFilter;evt(isFilter?3:valve?5:2);
    }
   }
  }
 }else if(mask&16){
  const cur=e.grid[e.cursor],part=e.parts[e.placed];
  if(!part||e.wet.has(e.cursor)||'#SGFf'.includes(cur))evt(6);
  else{e.edits+=+(cur!=='.');e.grid[e.cursor]=part;e.placed++;e.fault=0;evt(1);}
 }else{
  const key=[1,2,4,8].find(k=>k&mask);if(key){const n=neighbor(e.cursor,inKey[key]);if(n>=0)e.cursor=n;}
 }
 state();
}
for(let i=0;i<9;i++){
 begin(i,i===8);
 for(const a of coursePlan(i)){
  frame(a.k);
  for(const [k,v] of Object.entries(a.w??{}))assert.equal(get(k),v,`course ${i}, ${k}`);
 }
 assert.equal(get('phase'),1);assert.equal(get('pressure'),2);assert.equal(get('filtered'),1);assert.equal(get('valved'),1);
}
begin(0,true);
for(const a of coursePlan(8,{damage:true})){frame(a.k);for(const[k,v]of Object.entries(a.w??{}))assert.equal(get(k),v);}
assert.equal(get('pressure'),1);assert.equal(get('phase'),1);
begin(4);
for(const a of coursePlan(4,{reverse:true})){frame(a.k);for(const[k,v]of Object.entries(a.w??{}))assert.equal(get(k),v);}
assert.equal(get('edits'),1);assert.equal(get('phase'),1);
begin(0,true);frame(32);assert.equal(get('phase'),0);assert.equal(get('head'),get('source'));frame(32);assert.equal(get('phase'),2);
begin(0,true,false);for(let i=0;i<719;i++)frame(0);assert.equal(get('left'),1);frame(16);assert.equal(get('phase'),3);
begin(0,true,true);for(let i=0;i<1310;i++)frame(0);assert.equal(get('phase'),0);for(const a of coursePlan(8))frame(a.k);assert.equal(get('phase'),1);
begin(0,true);frame(16);frame(32);
const used=get('placed');frame(16);assert.equal(get('placed'),used,'wet pipe cannot be replaced');
const noWalk=[];for(const a of coursePlan(8))if(a.k!==32)noWalk.push(a.k);
begin(0,true);for(const k of noWalk)frame(k);assert.equal(get('distance'),0);assert.equal(get('filtered'),0);assert.equal(get('valved'),0);assert.equal(get('phase'),0);
let rng=4192;
for(let i=0;i<72;i++){
 begin(i%9,i%9===8,i%2===0);
 for(let j=0;j<200;j++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;frame((rng>>>10)&63);}
}
const n=spawnSync(native,[],{input:cmd.join('\n')+'\n',encoding:'utf8',maxBuffer:20*1024*1024});
assert.equal(n.status,0,n.stderr);const lines=n.stdout.trimEnd().split('\n');assert.equal(lines.length,proof.length);
const first=lines.findIndex((l,i)=>l!==proof[i]);assert.equal(first,-1,first<0?undefined:`parity ${first}: ${lines[first]} versus ${proof[first]}`);
console.log(`PASS: ${proof.length} independent native/WASM 139-field traces, 9 real wins, reverse valve repair, leaking pressure preserved, waiting filter, missing flow does not count, both deadlines.`);
