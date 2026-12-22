import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {campusCartRoutes,campusCartShort} from './fixtures/campus-cart-survey-rush-driver.mjs';
const states=[];const tape=[];
const [bin,wasm]=process.argv.slice(2);
const module=new WebAssembly.Module(await readFile(wasm));
assert.deepEqual(WebAssembly.Module.imports(module),[]);
const kernel=new WebAssembly.Instance(module).exports;
const text=await readFile('src/mini-games/after-school-rush/pocket/campus-cart-survey/cartCore.ts','utf8');
const authored=JSON.parse(/^export const rooms=(.+) as const;/m.exec(text)[1]);
assert.equal(authored.length,9);assert.equal(new Set(authored.map(r=>r.rows.join(''))).size,9);
const fields=["phase","age","pos","cart","heading","mounted","stamped","tickets","left","event","serial","steps","goal","score","room","side","parkings","boards","boxed","bumps","mask","next"];
let m;
const pack=out=>[out,...fields.map(k=>m[k])];
function target(){return m.stamped===m.goal-1?72:m.stamped<m.goal-1?49+m.stamped:0;}
function begin(room,short,external){
 const index=short?8:room,start=authored[index].rows.join('').indexOf('S');
 assert(start>=0);
 m={phase:0,age:0,pos:start,cart:start,heading:1,mounted:1,stamped:0,tickets:3,left:short&&!external?360:-1,event:0,serial:0,steps:0,goal:short?3:5,score:0,room:index,side:0,parkings:0,boards:0,boxed:0,bumps:0,mask:0};
 m.next=target();kernel.cart_begin(room,+short,+external);
 record('B '+[room,+short,+external].join(' '),0,0);
}
const headingFor={4:0,2:1,8:2,1:3};
function adjacent(p,k){return p+[-10,1,10,-1][k];}
function pass(p,walk){const tile=authored[m.room].rows[Math.floor(p/10)]?.[p%10];return walk?!!tile&&tile!=='#'&&p!==m.cart:['1','3','S','H','.'].includes(tile);}
function note(event){m.event=event;m.serial++;}
function model(key){
 if(m.phase)return 0;
 m.age++;
 if(m.left>=0&&--m.left===0){note(10);return m.phase=3;}
 if(key===16){
  if(m.mounted){
   const sides=[-1,1].map(a=>[a,adjacent(m.cart,(m.heading+a+4)%4)]),free=sides.find(([,p])=>pass(p,true));
   if(!free){m.boxed++;note(6);}
   else{[m.side,m.pos]=free;m.mounted=0;m.parkings++;note(2);}
  }else if([0,1,2,3].some(k=>adjacent(m.cart,k)===m.pos)){
   m.pos=m.cart;m.mounted=1;m.boards++;note(3);
  }else note(7);
 }else if(key===32){
  const tile=authored[m.room].rows.join('').charCodeAt(m.pos),home=m.stamped===m.goal-1;
  if(tile===target()&&Boolean(m.mounted)===(home||m.stamped%2===0)){
   if(home){m.stamped++;m.score+=60+m.tickets*10;m.next=target();note(9);return m.phase=1;}
   m.mask|=1<<m.stamped;m.stamped++;m.next=target();m.score+=70;note(4);
  }else{note(5);m.tickets--;if(m.tickets===0)return m.phase=2;}
 }else if(headingFor[key]!==undefined){
  const hd=headingFor[key],p=adjacent(m.pos,hd);
  if(pass(p,!m.mounted)){m.pos=p;m.steps++;note(1);if(m.mounted){m.cart=p;m.heading=hd;}}
  else{m.bumps++;note(8);}
 }
 return 0;
}
function record(command,actual,expected){
 const snapshot=[actual,...fields.map((_,i)=>kernel.cart_get(i))];
 assert.deepEqual(snapshot,pack(expected),command+' frame '+states.length);
 tape.push(command);states.push(snapshot);
}
function tick(k){record('T '+k,kernel.cart_tick(k),model(k));}
function run(keys){for(const k of keys){tick(k);tick(0);}}
for(const [room,route] of campusCartRoutes.entries()){
 begin(room,false,false);run(route);assert.equal(m.phase,1);assert.equal(m.stamped,5);assert.equal(m.mask,15);assert.equal(m.parkings,2);assert.equal(m.boards,2);assert.equal(m.score,370);
}
begin(0,false,false);run([2,2,2,1,32,16]);assert.equal(m.side,-1);assert.equal(m.pos,33);assert.equal(m.cart,23);assert.equal(m.heading,3);run([16]);assert.equal(m.mounted,1);assert.equal(m.pos,23);assert.equal(m.heading,3);
begin(0,true,false);run([2,16]);assert.equal(m.boxed,1);assert.equal(m.pos,22);assert.equal(m.cart,22);assert.equal(m.heading,1);
run([2,2,8]);assert.equal(m.bumps,1);assert.equal(m.cart,24);
run([32,16]);assert.equal(m.side,1);assert.equal(m.pos,34);assert.equal(m.cart,24);
run([8,2,16]);assert.equal(m.event,7);assert.equal(m.cart,24);assert.equal(m.mounted,0);
run([32,1,4,16]);assert.equal(m.heading,1);assert.equal(m.pos,24);assert.equal(m.boards,1);
run([2,2,2,2]);assert.equal(m.pos,28);assert.equal(m.phase,0);assert.equal(m.score,140);
tick(32);assert.equal(m.phase,1);assert.equal(m.score,230);assert.equal(m.tickets,3);
begin(0,true,true);for(let i=0;i<1500;i++)tick(0);assert.equal(m.left,-1);assert.equal(m.phase,0);run(campusCartShort);assert.equal(m.phase,1);
begin(0,true,true);for(let i=0;i<1500;i++)tick(0);assert.equal(m.phase,0);run([32,32,32]);assert.equal(m.phase,2);assert.equal(m.score,0);
begin(0,true,false);for(let i=0;i<359;i++)tick(0);assert.equal(m.phase,0);tick(0);assert.equal(m.phase,3);
let state=0x193d;
for(let i=0;i<40;i++){begin(i%8,i%3===0,i%2===0);for(let j=0;j<420;j++){state=(Math.imul(state,1664525)+1013904223)>>>0;
 const k=[0,0,0,0,1,2,4,8,16,32,18,33,40,64][(state>>>20)%14];tick(k);
}}
const native=spawnSync(bin,[],{encoding:'utf8',input:tape.join('\n')+'\n',maxBuffer:8e6});assert.equal(native.status,0,native.stderr);
const rows=native.stdout.trim().split('\n');assert.equal(rows.length,states.length);
for(let i=0;i<rows.length;i++)assert.deepEqual(rows[i].split(' ').map(Number),states[i],'native frame '+i);
console.log('PASS '+rows.length+' exact independent model/native/WASM states; all eight maps, boxed refusal, right exit and fixed cart, real foot-only checkpoint and remount/return, both clocks and genuine exhaustion.');
