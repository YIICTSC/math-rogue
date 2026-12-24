import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {basicPlan,fullPlan,transform} from './fixtures/microcity-campus-grid-driver.mjs';
const [native,wasm]=process.argv.slice(2),c=(await WebAssembly.instantiate(await readFile(wasm),{})).instance.exports,g=i=>c.city_get(i);
const commands=[],rows=[],state=()=>Array.from({length:328},(_,i)=>g(i)),read=(off)=>Array.from({length:48},(_,i)=>g(off+i));
const neighbors=i=>[i%8?i-1:-1,i%8<7?i+1:-1,i>=8?i-8:-1,i<40?i+8:-1].filter(x=>x>=0);
const dist=(a,b)=>Math.abs(a%8-b%8)+Math.abs((a/8|0)-(b/8|0));
function oracle(){
 const kind=read(40),actual=read(88),cover=read(136),burn=read(184),hp=read(232),res=read(280),sources=kind.flatMap((v,i)=>v===2?[i]:[]);
 const relay=new Set(sources);
 let changed=true;while(changed){changed=false;for(let i=0;i<48;i++)if((kind[i]===2||kind[i]===3)&&!relay.has(i)&&neighbors(i).some(j=>relay.has(j))){relay.add(i);changed=true;}}
 const power=kind.map((v,i)=>v===2||v===3?+relay.has(i):v>=4&&v<=8?+neighbors(i).some(j=>relay.has(j)):0);
 assert.deepEqual(actual,power,'no unpowered residential relay');
 const coverage=kind.map((_v,i)=>+kind.some((k,j)=>k===6&&power[j]&&!burn[j]&&dist(i,j)<=3));
 assert.deepEqual(cover,coverage,'only powered fire stations protect in range');
 const homes=kind.filter((v,i)=>v===4&&power[i]&&!burn[i]).length,shops=kind.filter((v,i)=>v===8&&power[i]&&!burn[i]).length,wire=kind.filter(v=>v===3).length;
 const income=homes*2+shops*3,upkeep=sources.length*2+kind.filter(v=>v===5||v===6).length+Math.floor(wire/6);
 assert.equal(g(6),homes);assert.equal(g(10),income);assert.equal(g(11),upkeep);assert.equal(g(12),income-upkeep);assert.equal(g(27),sources.length);assert.equal(g(22),kind.filter((v,i)=>v===3&&power[i]).length);
 assert.equal(g(5),res.reduce((a,v,i)=>a+(kind[i]===4?v:0),0));assert(res.every((v,i)=>v>=0&&v<=6&&(kind[i]===4||v===0)));
 const school=g(26);assert.equal(g(7),hp[school]);assert.equal(g(8),power[school]);assert.equal(g(9),coverage[school]);assert.equal(g(30),+(kind[school]===5&&hp[school]>0&&power[school]&&coverage[school]&&!burn[school]));
}
function action(op,a=0,b=0,d=0){commands.push(`${op} ${a} ${b} ${d}`);const r=op==='B'?c.city_begin(a,b,d):op==='K'?c.city_key(a):c.city_tick(a);oracle();rows.push(state().join(','));return r;}
const begin=(trial,stage,variant)=>action('B',trial,stage,variant),key=n=>action('K',n),tick=n=>action('T',n);
function move(cell){while(g(1)%8!==cell%8)assert.equal(key(g(1)%8<cell%8?2:1),1);while((g(1)/8|0)!==(cell/8|0))assert.equal(key(g(1)<cell?8:4),1);}
function choose(k){for(let i=0;i<9&&g(2)!==k;i++)assert.equal(key(32),1);assert.equal(g(2),k);}
function build(cell,tool,variant=0){choose(tool);move(transform(cell,variant));const a=g(20),old=g(4);assert.equal(key(16),2);assert.equal(g(20),a+1);assert.equal(g(4),old-[2,4,5,3,4,6,1,0][tool]);}
function plan(routes,variant){for(const [i,t] of routes)build(i,t,variant);}
function year(){
 choose(7);const old=g(3),cash=g(4),health=g(7),schoolBurn=g(184+g(26)),safe=g(9);
 assert.equal(key(16),2);assert.equal(g(3),old+1);assert.equal(g(4),cash+g(12),'annual income minus upkeep is posted');
 if(schoolBurn&&safe){assert.equal(g(184+g(26)),0);assert.equal(g(7),health);}
 if(schoolBurn&&!safe)assert.equal(g(7),Math.max(0,health-1));
}
for(let v=0;v<8;v++){
 begin(1,0,v);assert.equal(g(4),10);assert.equal(g(6),0);assert.equal(g(8),0);assert.equal(g(9),0);
 build(18,0,v);assert.equal(g(6),0,'one isolated lead cannot power both');
 build(19,0,v);assert.equal(g(6),2);assert.equal(g(8),1);assert.equal(g(9),0);
 build(10,2,v);assert.equal(g(9),1);assert.equal(g(4),1);year();assert.equal(g(0),1);assert.equal(g(5),8);assert.equal(g(30),1);assert.equal(g(4),1);assert.equal(g(15),877);
}
begin(1,0,0);year();assert.equal(g(7),1);assert.equal(g(0),0);year();assert.equal(g(0),2);assert.equal(g(18),1);
begin(1,0,0);build(45,1);build(46,1);build(47,0);assert.equal(g(4),0);choose(2);move(10);const before=read(40);assert.equal(key(16),3);assert.deepEqual(read(40),before);assert.equal(g(24),2);year();assert.equal(g(0),2);assert.equal(g(18),2);
begin(1,0,0);plan(basicPlan,0);build(19,6);assert.equal(g(6),0);assert.equal(g(8),0);assert.equal(g(9),1);year();assert.equal(g(18),2);
const scores=[];
for(let level=0;level<8;level++){
 begin(0,level,0);assert.equal(g(14),level);plan(fullPlan(level),level);while(!g(0))year();assert.equal(g(0),1);assert(g(5)>=g(13)&&g(30));scores.push(g(15));
}
begin(0,3,0);assert.equal(g(27),2);build(22,0,3);build(23,1,3);const home=transform(23,3);assert.equal(g(88+home),1);assert.equal(g(8),0,'second source supplies disconnected network');build(22,6,3);assert.equal(g(88+home),0);
begin(0,7,0);plan(basicPlan,7);while(!g(0))year();assert.equal(g(18),3);assert.equal(g(5),12);assert(g(4)>0);
begin(0,8,0);plan(fullPlan(8),8);for(let i=0;i<6;i++)year();assert.equal(g(0),0);assert.equal(g(28),1);assert(g(5)>=24&&g(4)>0);
begin(1,0,0);for(let i=0;i<2610;i++)tick(0);assert.equal(g(0),0);assert(g(25)>=2610);plan(basicPlan,0);year();assert.equal(g(0),1);
begin(1,0,0);tick(1);assert.equal(g(0),3);assert.equal(g(20),0);
begin(0,2,0);const mark=commands.length;build(18,0,2);build(19,0,2);choose(2);move(transform(10,2));const beforeState=state();
const history=commands.slice(mark).map(x=>Number(x.split(' ')[1]));begin(0,2,0);for(const bit of history)assert(key(bit)>0);assert.deepEqual(state(),beforeState,'exact turn-based replay');
const proc=spawnSync(native,[],{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:128*1024*1024});assert.equal(proc.status,0,proc.stderr);const actual=proc.stdout.trim().split('\n');assert.equal(actual.length,rows.length);
for(let i=0;i<rows.length;i++)assert.equal(actual[i],rows[i],'native / WASM transition '+i);
console.log('PASS '+rows.length+' exact native/WASM transitions across 328 fields; independent multi-source power topology, no residential relay, operational fire radius, income/upkeep, school health, eight short variants and eight full yearly goals; actual free development, power cut, physical ruin, bankruptcy, missed year, late untimed, host cutoff and replay. Full scores '+scores.join(','));
