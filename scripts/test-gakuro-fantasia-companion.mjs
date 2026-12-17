import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-fantasia/fantasiaCampaign';
  export * from './src/mini-games/gakuro-fantasia/fantasiaFieldCombat';
  export * from './src/mini-games/gakuro-fantasia/fantasiaCompanion';
  export * from './src/mini-games/gakuro-fantasia/fantasiaLivingWorld';
`,resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false});
const {newFantasiaCampaign,createFieldCombat,actFieldCombat,actWithCompanion:act,livingAction}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
function start(id,hp=100){
  const c=newFantasiaCampaign();
  if(id){
    const result=livingAction(c.living,{mina:730,sora:610,nagi:800}[id],{type:'recruit',id});
    assert(result.ok);c.living=result.state;
  }
  return createFieldCombat(c,'ember',{hp});
}
for(const id of [null,'mina','sora','nagi']){
  const base=start(id),original=structuredClone(base);
  assert.equal(act(base,'heal'),base);
  assert.deepEqual(act(base,'flee'),actFieldCombat(base,'flee'));
  assert.deepEqual(act(base,'sneak'),actFieldCombat(base,'sneak'));
  const hit=act(base,'strike','ENGLISH');
  if(!id||id==='sora')assert.deepEqual(hit,actFieldCombat(base,'strike'));
  else{
    assert(hit.aidUsed&&hit.aidNote);
    assert.equal(hit.hp,id==='mina'?94:100);
    assert.equal(hit.taken,id==='mina'?18:0);
    assert.equal(act(hit,'strike').aidNote,undefined);
    const second=act(act(hit,'strike'),'strike');
    assert.equal(second.hp,hit.hp-36);
    assert.equal(second.aidUsed,true);
    assert(!('aidUsed' in second.campaign));
    assert.equal(act(createFieldCombat(hit.campaign,'ember'),'strike').aidUsed,true);
  }
  assert.deepEqual(base,original);
}
const sora=start('sora');
const cast=act(sora,'spell','HIRAGANA');
assert.equal(cast.mp,56);
assert.equal(cast.aidNote,'ソラの ほしあかり · MP +10');
assert.equal(act(cast,'spell').mp,42);
assert.equal(act(start('mina',1),'strike').status,'lost');
const saved=act(start('nagi',1),'strike');
assert.equal(saved.hp,1);assert.equal(saved.status,'active');assert.equal(saved.taken,0);
assert.equal(act(act(saved,'strike'),'strike').status,'lost');
const bad=start('nagi');bad.campaign.living={...bad.campaign.living,bounty:1};
assert.deepEqual(act(bad,'strike'),actFieldCombat(bad,'strike'));
const victory=act({...sora,enemyHp:1},'spell');
assert.equal(victory.status,'won');assert.equal(victory.aidUsed,undefined);
assert.equal(act(victory,'strike'),victory);
console.log('PASS companion: all three recruits, once-only aid, legacy solo, lethal guard, invalid/flee/win, no save leakage.');
