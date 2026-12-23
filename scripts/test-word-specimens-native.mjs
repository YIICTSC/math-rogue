import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const decks=JSON.parse(await readFile('vendor/learning-rogue-word-specimens/decks.json','utf8'));
const temp=await mkdtemp(join(tmpdir(),'word-parity-'));
try{
 const ws=join(temp,'a.wasm'),repeat=join(temp,'b.wasm'),test=join(temp,'native');
 const recipe='scripts/build-word-specimens.sh';
 execFileSync('sh',[recipe,ws]);execFileSync('sh',[recipe,repeat]);
 const bytes=await readFile(ws);assert.deepEqual(bytes,await readFile(repeat));assert.deepEqual(bytes,await readFile('public/arcade/word-specimens/core.wasm'));
 execFileSync('sh',[recipe,test],{env:{...process.env,WORDS_NATIVE:'1'}});
 const mod=await WebAssembly.compile(bytes);assert.deepEqual(WebAssembly.Module.imports(mod),[]);
 const {words_begin:begin,words_tick:step,words_get:g}=(await WebAssembly.instantiate(mod)).exports;
 const inputs=[],results=[];
 const char=i=>String.fromCharCode(g(i));
 const state=()=>results.push(Array.from({length:59},(_,i)=>g(i)).join(','));
 function load(l,e,u){inputs.push('0 '+l+' '+e+' '+u);begin(l,e,u);state();}
 function tap(k=0,cut=0){inputs.push('1 '+k+' '+cut+' 0');const p=step(k,cut);assert.equal(p,g(0));state();return p;}
 function choose(c){let i=Array.from({length:6},(_,j)=>j).find(j=>char(32+j)===c&&!g(48+j));assert.notEqual(i,undefined);while(g(4)!==i)tap(2);tap(4);}
 function enter(w){for(const c of w)choose(c);assert.equal(Array.from({length:g(12)},(_,i)=>char(40+i)).join(''),w);tap(16);}
 const decksSeen=new Set();
 for(let l=0;l<=8;l++)for(const e of [0,1]){
   const deck=decks[l][e?'en':'ja'];decksSeen.add(deck.rack);
   for(const alt of [false,true]){
     load(l,e,alt?1:0);
     if(alt)for(let i=0;i<2610;i++)assert.equal(tap(0,1),0);
     let goal=alt?deck.goals.toReversed():deck.goals;
     const pool=alt?deck.words.toReversed():deck.words.slice();
     for(const n of goal){
       const at=pool.findIndex(w=>w.length===n);
       assert.notEqual(at,-1);
       enter(pool.splice(at,1)[0]);
       assert.equal(g(12),0);assert.ok(Array.from({length:6},(_,i)=>g(48+i)).every(u=>!u));
     }
     assert.equal(g(0),1);assert.equal(g(6),goal.length);assert.equal(g(9),(1<<goal.length)-1);
   }
 }
 assert.equal(decksSeen.size,18,'18 independent authored decks');
 load(8,0,1);enter('さくら');assert.equal(g(9),2,'longer word can be first');
 enter('さくら');assert.equal(g(6),1);assert.equal(g(5),0);assert.equal(g(10),5);enter('すな');assert.equal(g(7),140);
 load(8,0,1);
 tap(4);tap(4);assert.equal(g(12),1,'one physical tile cannot be picked twice');
 tap(8);assert.equal(g(12),0);tap(32);assert.equal(char(32),'か');tap(4);tap(32);assert.equal(g(12),0);
 for(let k=1;k<=3;k++){enter('くさか');assert.equal(g(5),k);}
 assert.equal(g(0),2);assert.equal(g(6),0);
 load(1,0,0);enter('もも');assert.equal(g(6),1,'two physical identical kana are legal');
 load(1,1,0);enter('APPLE');assert.equal(g(6),1,'two physical P tiles are legal');
 load(7,1,0);enter('COTTON');assert.equal(g(6),1,'repeated pairs work independently');
 load(8,0,0);tap(0,1);assert.equal(g(0),3);
 let rng=37;
 for(let t=0;t<32;t++){
  load(t%9,t%2,t%3===0?1:0);
  for(let i=0;i<300;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;tap(1<<((rng>>>27)%6));}
 }
 const actual=execFileSync(test,{input:inputs.join('\n')+'\n',encoding:'utf8',maxBuffer:24*1024*1024}).trim().split('\n');
 assert.deepEqual(actual,results);
 console.log('PASS '+results.length+' native/WASM states; 18 separate kana and English trays in both orders; genuine multi-answer wins, tile-count/duplicates/strike loss and normal/untimed clocks.');
}finally{await rm(temp,{recursive:true,force:true});}
