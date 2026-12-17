import {build} from 'esbuild';
const code=`import assert from 'node:assert/strict';
import {actMarshQuest,marshQuestTarget, MARSH_QUEST_SITES} from './src/mini-games/gakuro-fantasia/fantasiaMarshQuest';
import {fantasiaSurface} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
import {parseFantasiaSave,writeOwnedFantasiaSave} from './src/mini-games/gakuro-fantasia/fantasiaSave';
import {newFantasiaCampaign} from './src/mini-games/gakuro-fantasia/fantasiaCampaign';
let slot=null, fail=false;
globalThis.localStorage={getItem(){return slot;},setItem(_key,raw){if(fail)throw Error('quota');slot=raw;}};
const {height,blocked}=fantasiaSurface('salt-marsh');
for(const p of Object.values(MARSH_QUEST_SITES))assert(!blocked(p.x,p.z,height(p.x,p.z)));
const legacy={version:1,view:'third',position:{...MARSH_QUEST_SITES.tower,yaw:0,pitch:0},region:'salt-marsh'};
assert.deepEqual(parseFantasiaSave(JSON.stringify(legacy)),legacy);
assert.equal(parseFantasiaSave(JSON.stringify({...legacy,marshQuest:{route:'bad',phase:'done'}})),null);
for(const [route,investigate,finish] of [['bell','pier','tower'],['light','ford','pier']]){
 slot=JSON.stringify(legacy);
 let state;
 let campaign=newFantasiaCampaign();
 let initialized=false;
 for(const [place,action,phase] of [['tower',route,'started'],[investigate,'investigate','proof'],[finish,'finish','done']]){
  assert.equal(marshQuestTarget(state),place);
  for(const wrong of Object.keys(MARSH_QUEST_SITES).filter(x=>x!==place))assert.equal(actMarshQuest(state,wrong,action),null);
  const r=actMarshQuest(state,place,action);
  assert.equal(r.state.phase,phase);
  const next={...campaign,inventory:{...campaign.inventory,coins:campaign.inventory.coins+r.reward}};
  const payload={...legacy,campaign:next,marshQuest:r.state};
  const before=slot;
  fail=true;assert.equal(writeOwnedFantasiaSave(payload,before).status,'failed');assert.equal(slot,before);
  fail=false;assert.equal(writeOwnedFantasiaSave(payload,'old').status,'foreign');assert.equal(slot,before);
  assert.equal(writeOwnedFantasiaSave(payload,before).status,'saved');
  assert.deepEqual(parseFantasiaSave(slot).marshQuest,r.state);
  assert.equal(parseFantasiaSave(slot).campaign.inventory.coins,phase==='done'?34:22);
  assert.equal(actMarshQuest(r.state,place,action),null);
  state=r.state;campaign=next;initialized=true;
 }
 assert(initialized);assert.equal(marshQuestTarget(state),null);
}
console.log('PASS: both paths, legacy, wrong-site and repeated actions, stale/failed save, 12 coins only once');`;
const result=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
