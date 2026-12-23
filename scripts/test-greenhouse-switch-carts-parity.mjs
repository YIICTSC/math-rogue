import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {cartsShort, cartsFull} from './fixtures/greenhouse-switch-carts-driver.mjs';
const [native,wasm]=process.argv.slice(2),m=new WebAssembly.Module(readFileSync(wasm));
assert.deepEqual(WebAssembly.Module.imports(m),[]);const e=new WebAssembly.Instance(m).exports;
const lines=[],expected=[];
const snapshot=r=>[r,...Array.from({length:55},(_,i)=>e.cart_get(i))].join(' ');
function begin(stage,short,host){lines.push('0 '+stage+' '+short+' '+host);e.cart_begin(stage,short,host);expected.push(snapshot(0));}
function tick(k){lines.push('1 '+k);expected.push(snapshot(e.cart_tick(k)));}
function tape(keys){for(const k of keys){tick(k);tick(0);}}
for(let stage=0;stage<8;stage++){begin(stage,0,1);tape(cartsFull[stage]);assert.equal(e.cart_get(0),1);}
begin(0,1,1);for(let i=0;i<1400;i++)tick(0);tape(cartsShort);assert.equal(e.cart_get(0),1);
begin(0,1,0);for(let i=0;i<360;i++)tick(0);assert.equal(e.cart_get(0),3);
begin(0,1,1);tape([32,32,32]);assert.equal(e.cart_get(0),2);
let seed=1471253;
function rng(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
const input=[0,1,2,4,8,16,32,3,48,20,12,64,255];
for(let stage=0;stage<9;stage++)for(let v=0;v<8;v++){begin(stage,+(stage===8),v%2);for(let i=0;i<80;i++){tick(input[rng()%input.length]);if(i%3!==0)tick(0);}}
const x=spawnSync(native,[],{input:lines.join('\n')+'\n',encoding:'utf8',maxBuffer:16_000_000});assert.equal(x.status,0,x.stderr);
const actual=x.stdout.trimEnd().split('\n');assert.equal(actual.length,expected.length);
for(let i=0;i<actual.length;i++)assert.equal(actual[i],expected[i],'native and WASM snapshot '+i);
console.log('PASS '+actual.length+' native/WASM states × 56 fields.');
