import {newInventory, inventoryAction, inventoryStats, readInventory, loot} from '../src/mini-games/gakuro-fantasia/fantasiaInventory.ts';
import assert from 'node:assert/strict';
let s=newInventory();
function act(type,id,error){
  const snapshot=JSON.stringify(s);
  const result=inventoryAction(s,{type,id});
  assert.equal(result.ok,!error);
  assert.equal(result.error,error);
  assert.equal(JSON.stringify(s),snapshot);
  if(error)assert.equal(result.state,s);
  s=result.state;
  assert.deepEqual(readInventory(JSON.parse(JSON.stringify(s))),s);
  return result;
}
act('sell','stick','worn');
act('craft','blade','materials');
act('buy','herb');act('sell','herb');
assert.equal(s.coins,20);
assert.equal(act('use','tea').heal,12);
act('use','tea','missing');
for(const zone of Object.keys(loot)){
  act('loot',zone);
  act('loot',zone,'claimed');
}
act('craft','blade');act('equip','blade');
assert.equal(inventoryStats(s).attack,4);
act('sell','stick');act('unequip','hand');act('sell','blade');
act('craft','tea');act('craft','draught');
assert.equal(act('use','draught').heal,36);
assert.equal(readInventory({...s,claimed:['woods','woods']}),null);
assert.equal(readInventory({...s,equipped:{hand:'herb'}}),null);
assert.equal(readInventory({...s,coins:-1}),null);
assert.equal(readInventory({...s,bag:{unknown:1}}),null);
s={...newInventory(),equipped:{},bag:{ore:20}};
act('buy','twig','heavy');act('loot','woods','heavy');
act('buy','vest','stock');act('use','constructor','invalid');
console.log('inventory checks passed');
