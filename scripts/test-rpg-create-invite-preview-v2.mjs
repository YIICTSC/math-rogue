import assert from 'node:assert/strict';
import {test} from 'node:test';
import {writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const tmp=await mkdtemp(join(tmpdir(),'rpg-invite-v2-'));
let v1,v2;
try{
  for(const [module,set] of [['invitePreviewData',x=>v1=x],['invitePreviewV2',x=>v2=x]]){
    const source=fileURLToPath(new URL('../src/rpg/createMode2/'+module+'.ts',import.meta.url));
    const out=await build({entryPoints:[source],bundle:true,write:false,platform:'node',format:'esm'});
    const file=join(tmp,module+'.mjs');await writeFile(file,out.outputFiles[0].contents);set(await import(pathToFileURL(file).href));
  }
}finally{await rm(tmp,{recursive:true,force:true});}

const base={
  version:2,name:'天空アスレチック',kind:'race',players:1,capacity:40,status:'open',
  rules:{materials:'gather',allowFlight:false,allowBuild:false,allowBreak:false,goal:'first',combat:'off'},
};
const parse=v2.parseInvitePreviewV2;
const display=v2.getInvitePreviewV2Display;
test('normal V2 admission includes the host and supports 24/25 and 39/40',()=>{
  assert.equal(v2.MAX_INVITE_PREVIEW_V2_PLAYERS,40);
  assert.equal(display(base).seatsLabel,'1 / 40');
  for(const [players,capacity] of [[24,25],[25,40],[39,40]]){
    const state=display({...base,players,capacity},'ENGLISH');
    assert.equal(state.seatsLabel,players+' / '+capacity);
    assert.equal(state.canJoin,true);
    assert.equal(state.remainingSeats,capacity-players);
    assert.equal(state.statusLabel,'Open to join');
  }
  assert.equal(parse({...base,players:0}),null);
});
test('preparing, full, and closed state never expose join availability',()=>{
  for(const [status,players,capacity,label] of [
    ['preparing',1,40,'開催準備中'],['preparing',40,40,'開催準備中'],
    ['full',25,25,'満室'],['full',40,40,'満室'],
    ['closed',0,40,'開催終了'],['closed',40,40,'開催終了'],
  ]){
    const state=display({...base,status,players,capacity});
    assert.equal(state.canJoin,false);
    assert.equal(state.remainingSeats,0);
    assert.equal(state.seatsLabel,players+' / '+capacity);
    assert.equal(state.statusLabel,label);
  }
  for(const bad of [{status:'full',players:39},{status:'open',players:40},{status:'preparing',players:0},{status:'running'}]){
    assert.equal(parse({...base,...bad}),null);
  }
});
test('41 and invalid counts are rejected rather than truncated',()=>{
  for(const bad of [{capacity:41},{players:41},{capacity:41,players:41,status:'full'},{players:1.5},{capacity:0},{players:-1},{players:'1'},{capacity:Infinity},{players:NaN}]){
    assert.equal(parse({...base,...bad}),null);
    assert.equal(display({...base,...bad}),null);
  }
});
test('V1 preview still rejects 25 and does not reinterpret the new schema',()=>{
  assert.equal(v1.MAX_INVITE_PREVIEW_PLAYERS,24);
  assert.equal(v1.parseInvitePreview({...base,version:1,players:1,capacity:24})?.capacity,24);
  assert.equal(v1.parseInvitePreview({...base,version:1,players:1,capacity:25}),null);
  assert.equal(v1.parseInvitePreview(base),null);
  assert.equal(parse({...base,version:1,capacity:24}),null);
});
test('strict public fields; malformed and sensitive payloads fail closed',()=>{
  assert.equal(parse({...base,roomCode:'12345'}),null);
  assert.equal(parse({...base,rules:{...base.rules,world:'not public'}}),null);
  assert.equal(parse({...base,rules:{...base.rules,goal:'off'}}),null);
  assert.equal(parse({...base,name:'  '}),null);
  assert.equal(parse({...base,name:'a\u202eb'}),null);
  assert.equal(parse({...base,name:'a'.repeat(49)}),null);
  let read=false;
  const access={...base,get players(){read=true;return 1;}};
  assert.equal(parse(access),null);
  assert.equal(read,false);
  const normalized=display({...base,name:'  e\u0301  '},'HIRAGANA');
  assert.equal(normalized.preview.name,'é');
  assert.equal(normalized.statusLabel,'さんか うけつけちゅう');
  assert.ok(Object.isFrozen(normalized)&&Object.isFrozen(normalized.preview)&&Object.isFrozen(normalized.preview.rules));
});
