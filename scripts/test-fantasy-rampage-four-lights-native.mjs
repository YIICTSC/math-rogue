import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {roundPower,boardOracle,fixtureCards,fixtureHand,vector,playLights} from './fixtures/fantasy-rampage-four-lights-tape.mjs';
const [native,wasm,upstream]=process.argv.slice(2),vendor='vendor/team-arg-fantasy-rampage/';
const m=JSON.parse(readFileSync(vendor+'UPSTREAM.json','utf8'));
const code=readFileSync(upstream+'/game.h'),license=readFileSync(upstream+'/LICENSE');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
assert.equal(gitBlob(code),m.programBlob);assert.equal(gitBlob(license),m.licenseBlob);
assert.deepEqual(readFileSync(vendor+'COPYING.txt'),license);assert.deepEqual(readFileSync('public/arcade/fantasy-rampage-four-lights/COPYING.txt'),license);
assert.equal(readFileSync(vendor+m.slice.file,'utf8'),code.toString().split('\n').slice(m.slice.start-1,m.slice.end).join('\n')+'\n');
assert(!readFileSync(vendor+m.slice.file,'utf8').includes('sfxNext'));
const mod=await WebAssembly.compile(readFileSync(wasm));assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const {exports:c}=await WebAssembly.instantiate(mod);
const all=fixtureCards(c);let resolution=0,ties=0;
for(let a=0;a<24;a++)for(let b=0;b<24;b++)for(let field=0;field<4;field++)for(let last=0;last<2;last++)for(let mode=0;mode<2;mode++){
 const r=roundPower(all[a],all[b],field,last,!!mode),packed=c.fr_eval(a,b,field,last,mode);
 assert.equal(packed,r.p|(r.c<<4)|(r.winner<<8)|(r.tied<<9));resolution++;ties+=r.tied;
}
c.fr_begin(0,1);const rules=boardOracle(all,fixtureHand(c),c.fr_get(6),0);
assert.equal(rules.max,2,'the trial genuinely requires prior winner tie priority');
for(let i=0;i<20;i++){c.fr_command(i%2?6:2);c.fr_tick();}assert.equal(c.fr_get(9),0);assert.equal(c.fr_get(5),0);
const short=playLights(c,0,true,true),loss=playLights(c,0,true,false);
assert.equal(short.won,3);assert.equal(short.tiesWon,1);assert(loss.won<3);
const rooms=Array.from({length:9},(_,i)=>playLights(c,i,false,true));
assert.deepEqual(rooms.map(q=>q.won),[3,3,4,4,4,5,5,5,6]);
for(let n=0;n<9;n++){const outcome=playLights(c,n,false,false);assert(outcome.won<rooms[n].won);}
const expected=[],commands=[];
const begin=(n,trial)=>{c.fr_begin(n,Number(trial));commands.push('B '+n+' '+Number(trial));expected.push(vector(c));};
const send=op=>{if(op){commands.push('C '+op);c.fr_command(op);}else{commands.push('T');c.fr_tick();}expected.push(vector(c));};
begin(0,true);short.tape.forEach(send);begin(0,true);loss.tape.forEach(send);
for(let i=0;i<rooms.length;i++){begin(i,false);rooms[i].tape.forEach(send);}
let x=0x425813;
for(let i=0;i<9;i++){begin(i,false);for(let n=0;n<500;n++){x=(Math.imul(x,1664525)+1013904223)>>>0;send((x>>>16)%7);}}
const o=spawnSync(native,{input:commands.join('\n')+'\n',encoding:'utf8',maxBuffer:18e6});assert.equal(o.status,0,o.stderr);
assert.deepEqual(o.stdout.trimEnd().split('\n'),expected);
console.log('PASS '+resolution+' independent numeric outcomes ('+ties+' actual ties), advanced/ordinary, both initiative owners.');
console.log('PASS four-turn trial '+short.won+'/4, one real carried tie (without it maximum 2), genuine losing path '+loss.won+'/4. No selection-only play.');
console.log('PASS all 9 original deck puzzles can win and lose, '+expected.length+' exact native/WASM state snapshots, header-free author slice and license exact.');
