import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const [native,wasm,upstream]=process.argv.slice(2);
assert(native&&wasm&&upstream);
const blob=readFileSync(wasm), mod=new WebAssembly.Module(blob);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const w=new WebAssembly.Instance(mod).exports;
const pinned=readFileSync(join(upstream,'PlayGameState_Utils.cpp'),'utf8');
const narrow=pinned.split('\n').slice(75,126).join('\n');
assert(narrow.includes('whoWonTheTrick')&&narrow.includes('isValidPlay')&&narrow.includes('haveSuit'));
assert.deepEqual(readFileSync(join(upstream,'LICENSE')),readFileSync('public/arcade/german-whist-lantern-library/COPYING.txt'));
assert.deepEqual(readFileSync(join(upstream,'LICENSE')),readFileSync('vendor/ppot-german-whist/COPYING.txt'));
const tape=[], frames=[];
const get=i=>w.gw_get(i);
const suit=c=>Math.floor(c/13);
const trick=(a,b,t)=>suit(a)===suit(b)?Number((a%13)<=(b%13)):Number(suit(b)===t);
function send(op,a=0,b=0,c=0){
 tape.push([op,a,b,c].join(' '));
 if(op==='W'){const val=w.gw_duel(a,b,c);frames.push(String(val));return val;}
 if(op==='B')w.gw_begin(a,b);
 if(op==='M')w.gw_move(a);
 if(op==='C')w.gw_commit();
 if(op==='N')w.gw_next();
 const f=[...Array.from({length:25},(_,i)=>get(i)),...Array.from({length:26},(_,i)=>w.gw_card(i>=13?1:0,i%13)),...Array.from({length:13},(_,i)=>w.gw_valid(i))];
 frames.push(f.join(' '));return f;
}
let decisions=0, matches=0, followRejected=0, followAbsent=0;
for(let trump=0;trump<4;trump++)for(let a=0;a<52;a++)for(let b=0;b<52;b++){
 if(a===b)continue;
 assert.equal(send('W',a,b,trump),trick(a,b,trump));++decisions;
}
const signatures=new Set();
for(const brief of [0,1])for(let table=0;table<(brief?1:5);table++)for(let seed=0;seed<24;seed++){
 send('B',table,brief);let rng=seed, retired=new Set();
 const total=brief?5:26, draft=brief?2:13, initialHand=brief?3:13;
 const first=Array.from({length:13},(_,i)=>w.gw_card(0,i));
 if(!brief&&seed===0)signatures.add(first.join(','));
 const trump=get(4);assert.equal(suit(get(11)),trump);
 for(let k=0;k<total;k++){
  assert.equal(get(0),0);assert.equal(get(1),k);assert.equal(get(4),trump);assert.equal(get(8),initialHand-Math.max(0,k-draft));
  const lead=get(6), cards=Array.from({length:get(8)},(_,i)=>w.gw_card(0,i));
  const rival=Array.from({length:get(9)},(_,i)=>w.gw_card(1,i));
  const all=cards.concat(rival);assert.equal(new Set(all).size,all.length);assert(all.every(a=>!retired.has(a)));
  assert.deepEqual(cards,[...cards].sort((a,b)=>a-b));
  const legal=cards.map(x=>lead<0||suit(x)===suit(lead)||!cards.some(y=>suit(y)===suit(lead)));
  assert.deepEqual(cards.map((_,i)=>Boolean(w.gw_valid(i))),legal);
  if(lead>=0&&legal.every(Boolean)&&cards.every(c=>suit(c)!==suit(lead)))followAbsent++;
  const invalid=legal.indexOf(false);
  const cursorTo=i=>{while(get(7)!==i)send('M',1);};
  if(invalid>=0&&k%3===1){
   const committed=get(15),event=get(21);cursorTo(invalid);send('C');
   assert.deepEqual([get(0),get(15),get(21),get(22)],[0,committed,event+1,5]);followRejected++;
  }
  rng=(Math.imul(rng,1664525)+1013904223)>>>0;
  const choices=legal.flatMap((ok,i)=>ok?[i]:[]);
  const choice=choices[rng%choices.length];cursorTo(choice);
  const prevScore=get(12)+get(13),stock=get(10),prize=get(11),leader=get(5);
  send('C');assert.equal(get(0),1);
  assert.equal(get(16),cards[choice]);assert(rival.includes(get(17)));
  const f=leader===0?get(16):get(17), s=leader===0?get(17):get(16);
  assert.equal(get(18),trick(f,s,trump)?1-leader:leader);
  retired.add(f);retired.add(s);
  assert.equal(get(12)+get(13),prevScore+Number(k>=draft));
  assert.equal(get(14),Number(k>=draft));
  assert.equal(get(10),stock-(k<draft?2:0));
  if(k<draft){
   assert.equal(get(19),prize);
   assert.equal(get(20)===prize,get(18)===0);
   for(const side of [0,1]){
    const hand=Array.from({length:get(8+side)},(_,i)=>w.gw_card(side,i));
    assert.equal(hand.includes(prize),get(18)===side);
   }
  }
  const won=get(18);send('C');assert.equal(get(15),k+1);
  send('N');if(k+1<total)assert.equal(get(5),won);
 }
 assert.equal(get(8)+get(9),0);assert.equal(get(12)+get(13),total-draft);
 assert.equal(get(0),get(12)>get(13)?2:3);++matches;
}
assert.equal(signatures.size,5);assert(followRejected>20);assert(followAbsent>20);
const child=spawnSync(native,{input:tape.join('\n')+'\n',maxBuffer:40*1024*1024,encoding:'utf8'});
assert.equal(child.status,0,child.stderr);assert.deepEqual(child.stdout.trimEnd().split('\n'),frames);
console.log('PASS',decisions,'exact trick decisions,',matches,'complete seeded matches,',followRejected,'illegal rejects,',followAbsent,'legal off-suit replies,',frames.length,'native/WASM states');
