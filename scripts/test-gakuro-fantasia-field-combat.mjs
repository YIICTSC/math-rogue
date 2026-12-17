import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles}=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-fantasia/fantasiaCampaign';
  export * from './src/mini-games/gakuro-fantasia/fantasiaFieldCombat';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const {newFantasiaCampaign,createFieldCombat:start,actFieldCombat:act,canFieldAction:can}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const base=newFantasiaCampaign(),fresh=start(base);
const snapshot=structuredClone(fresh);
assert.equal(start(base,'__proto__').enemyId,'briar');
const clipped=start(base,'mist',{hp:-1,mp:Infinity,stamina:10000});
assert.deepEqual([clipped.hp,clipped.mp,clipped.stamina],[1,60,100]);
for(const action of ['ward','heal','constructor',undefined])assert.equal(act(fresh,action),fresh);
const dry=start(base,'briar',{mp:0,stamina:0});
for(const action of ['spell','sneak','guard'])assert.equal(act(dry,action),dry);
assert.equal(act(dry,'strike').stamina,10);
const spotted=start(base,'briar',{sneak:false});
assert.equal(act(spotted,'sneak'),spotted);
const opening=act(fresh,'sneak');
assert.equal(opening.taken,0);
assert.equal(act(opening,'sneak'),opening);
const comet=act(opening,'spell');
assert.equal(comet.mp,46);
assert.equal(can(comet,'guard'),false);
const won=act(comet,'strike');
assert.equal(won.status,'won');
assert.equal(won.taken,0);
for(const skill of ['blade','arcana','shadow'])assert.equal(won.campaign.progression.skills[skill].xp,1);
const lost=act(start(base,'ember',{hp:1}),'strike');
assert.equal(lost.status,'lost');
const fled=act(fresh,'flee');
assert.equal(fled.status,'fled');
for(const end of [lost,won,fled])for(const action of ['strike','flee','heal'])assert.equal(act(end,action),end);
const wounded=start(base,'slate',{hp:30});
const tea=act(wounded,'heal'),dew=act(wounded,'ward');
assert.equal(tea.hp,42);assert.equal(tea.campaign.inventory.bag.tea,undefined);
assert.equal(dew.hp,48);assert.equal(dew.mp,40);
const hit=act(fresh,'strike'),guard=act(fresh,'guard');
assert.ok(guard.taken<hit.taken);
assert.equal(guard.campaign.progression.skills.guard.xp,1);
const outfitted=structuredClone(base);
Object.assign(outfitted.inventory.bag,{blade:1,vest:1,charm:1});
outfitted.inventory.equipped={hand:'blade',body:'vest',charm:'charm'};
const geared=start(outfitted,'briar',{stamina:110});
assert.ok(act(geared,'strike').taken<hit.taken);
assert.ok(act(geared,'strike').dealt>hit.dealt);
assert.equal(act(geared,'spell').mp,46);
assert.equal(geared.maxStamina,110);
const patterns=new Set();
for(const enemy of ['briar','mist','slate','ember']){
  let s=start(base,enemy);
  const intents=[];
  while(s.status==='active'&&s.turn<20){
    intents.push(s.intent);
    const a=!s.turn?'sneak':s.intent==='heavy'&&can(s,'guard')?'guard':can(s,'spell')?'spell':'strike';
    const next=act(s,a);
    assert.deepEqual(next,act(s,a));
    assert.equal(next.turn,s.turn+1);
    s=next;
  }
  patterns.add(intents.join(','));
  assert.equal(s.status,'won',enemy);
}
assert.equal(patterns.size,4);
assert.deepEqual(fresh,snapshot);
console.log('Field combat: 4 patterns, wins, loss, retreat, XP, equipment, consumables and resource guards passed.');
