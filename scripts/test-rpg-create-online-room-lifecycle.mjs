import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
export * from './src/rpg/createMode2/onlineRoomLifecycle';
export {parseInvitePreviewV2,getInvitePreviewV2Display} from './src/rpg/createMode2/invitePreviewV2';
`,resolveDir:fileURLToPath(new URL('../',import.meta.url))},bundle:true,write:false,platform:'node',format:'esm'});
const {createOnlineRoomLifecycle:create,applyOnlineRoomEvent:apply,inspectOnlineRoom:inspect,advanceOnlineRoom:advance,
  ONLINE_ROOM_RECONNECT_GRACE_MS:grace,parseInvitePreviewV2,getInvitePreviewV2Display}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

const now=10_000;
const room=(overrides={},transport=40)=>create({minimum:1,maximum:40,hostCounts:true,lateJoin:'join',...overrides},'host',transport,now);
const ok=(state,type,id,outcome,at=state.checkedAt,details={})=>{
  const result=apply(state,{type,id,...details},at);
  assert(result.ok,JSON.stringify(result));assert.equal(result.outcome,outcome);return result.state;
};
const deny=(state,type,id,reason,at=state.checkedAt,details={})=>{
  const result=apply(state,{type,id,...details},at);
  assert.equal(result.ok,false);assert.equal(result.reason,reason);return result.state;
};
const preview=summary=>parseInvitePreviewV2({
  version:2,name:'みんなの教室',kind:'build',status:summary.status,players:summary.players,capacity:summary.capacity,
  rules:{materials:'gather',allowFlight:false,allowBuild:true,allowBreak:true,goal:'off',combat:'off'},
});

test('host + 39 fill 40 seats; preview capacity == actual admission capacity',()=>{
  let state=room();
  assert.equal(inspect(state).players,1);
  for(let i=1;i<=39;i++)state=ok(state,'join','guest-'+i,'joined-player');
  const summary=inspect(state);
  assert.equal(summary.players,40);assert.equal(summary.capacity,40);assert.equal(summary.availableSeats,0);
  assert.equal(summary.status,'full');assert.equal(preview(summary).capacity,40);
  assert.equal(getInvitePreviewV2Display(preview(summary)).seatsLabel,'40 / 40');
  assert.equal(getInvitePreviewV2Display(preview(summary)).canJoin,false);
  deny(state,'join','guest-40','full');deny(state,'join','guest-1','already-connected');
  const offline=ok(state,'disconnect','guest-39','disconnected',now+1);
  assert.equal(inspect(offline).status,'full');
  assert.equal(inspect(offline).admission,'none');
  assert.equal(inspect(ok(offline,'join','guest-39','resumed',now+2)).players,40);
});
test('transport ceiling clamps all occupied seats; rejects impossible minimum',()=>{
  const state=room({minimum:4,maximum:40},16);
  assert.equal(getInvitePreviewV2Display(preview(inspect(state))).seatsLabel,'1 / 16');
  assert.equal(room({minimum:17,maximum:40},16),null);
  assert.equal(room({maximum:41}),null);assert.equal(room({minimum:0}),null);
  assert.equal(room({maximum:1},0),null);assert.equal(room({hostCounts:false}),null);
  assert.equal(room({maximum:9},200).capacity,9);
});
test('only connected players count toward minimum; ready quorum and host-only launch',()=>{
  let state=room({minimum:3,maximum:4});
  deny(state,'start','host','below-minimum');
  state=ok(state,'join','a','joined-player');state=ok(state,'join','b','joined-player');
  deny(state,'start','a','not-host');deny(state,'start','host','not-ready');
  state=ok(state,'ready','a','ready',now,{ready:true});state=ok(state,'ready','b','ready',now,{ready:true});
  assert(inspect(state).canStart);
  state=ok(state,'disconnect','b','disconnected');
  assert.equal(inspect(state).players,3);assert.equal(inspect(state).connectedPlayers,2);
  deny(state,'start','host','below-minimum');state=ok(state,'join','b','resumed');
  assert.equal(inspect(state).readyPlayers,3);
  state=ok(state,'start','host','started');assert.equal(state.phase,'playing');
  deny(state,'start','host','wrong-phase');deny(state,'ready','a','wrong-phase',now,{ready:false});
});
test('same ID rejoins a full room even with late join closed; natural expiry does not',()=>{
  let state=room({lateJoin:'closed',maximum:2});
  state=ok(state,'join','guest','joined-player');state=ok(state,'ready','guest','ready',now,{ready:true});
  state=ok(state,'start','host','started');state=ok(state,'disconnect','guest','disconnected',now+5);
  assert.equal(inspect(state).players,2);assert.equal(inspect(state).status,'closed');deny(state,'join','stranger','late-closed');
  assert(!JSON.stringify(inspect(state)).includes('"guest"'));
  const restored=ok(state,'join','guest','resumed',now+grace+4);
  assert.deepEqual(restored.occupants[1],{id:'guest',role:'player',ready:true,connected:true,reservedUntil:null});
  assert.equal(inspect(restored).players,2);
  const expired=advance(state,now+grace+5);assert.equal(inspect(expired).players,1);deny(expired,'join','guest','late-closed');
});
test('expired or voluntarily vacated seats can host a fresh admission',()=>{
  let state=room({maximum:2});
  state=ok(state,'join','old-guest','joined-player');state=ok(state,'disconnect','old-guest','disconnected');
  deny(state,'join','fresh','full',now+grace-1);state=ok(state,'join','fresh','joined-player',now+grace);
  assert(!state.occupants.some(s=>s.id==='old-guest'));
  state=ok(state,'leave','fresh','left');assert.equal(inspect(state).players,1);
  state=ok(state,'join','fresh','joined-player');assert.equal(state.occupants[1].ready,false);
});
test('spectate late join consumes one seat but contributes nothing to player/readiness counts',()=>{
  let state=room({maximum:2,lateJoin:'spectate'});
  state=ok(state,'start','host','started');assert.equal(inspect(state).admission,'spectator');
  state=ok(state,'join','viewer','joined-spectator');
  assert.equal(inspect(state).players,2);assert.equal(inspect(state).connectedPlayers,1);assert.equal(inspect(state).readyPlayers,1);
  assert.equal(inspect(state).status,'full');deny(state,'join','another-viewer','full');
  deny(state,'ready','viewer','not-player',now,{ready:true});
  state=ok(state,'disconnect','viewer','disconnected');state=ok(state,'join','viewer','resumed');
  assert.equal(state.occupants[1].role,'spectator');assert.equal(inspect(state).connectedPlayers,1);
});
test('open late join adds a player and lets a guest leave to restore an open seat',()=>{
  let state=ok(room({maximum:2}),'start','host','started');
  assert.equal(inspect(state).admission,'player');
  state=ok(state,'join','late-player','joined-player');assert.equal(inspect(state).connectedPlayers,2);
  state=ok(state,'leave','late-player','left');
  assert.equal(inspect(state).status,'open');assert.equal(inspect(state).availableSeats,1);
});
test('host-away pauses new admissions, authenticated return resumes; expiration or leave closes',()=>{
  const state=ok(room({maximum:3}),'join','guest','joined-player');
  const away=ok(state,'disconnect','host','disconnected');
  assert.equal(inspect(away).status,'preparing');assert.equal(inspect(away).availableSeats,0);
  deny(away,'join','stranger','host-away');deny(away,'start','host','host-away');
  const resumed=ok(away,'join','host','resumed',now+grace-1);assert.equal(inspect(resumed).status,'open');
  const expired=advance(away,now+grace);
  assert.equal(inspect(expired).phase,'closed');assert.equal(inspect(expired).players,0);assert(preview(inspect(expired)));
  deny(expired,'join','host','closed');deny(resumed,'close','guest','not-host');
  assert.equal(ok(resumed,'leave','host','closed').phase,'closed');
  assert.equal(ok(resumed,'close','host','closed').phase,'closed');
});
test('earlier snapshots unchanged; stale timestamp cannot undo a new reservation',()=>{
  const state=room();const before=JSON.stringify(state);
  assert(Object.isFrozen(state)&&Object.isFrozen(state.occupants)&&Object.isFrozen(state.occupants[0]));
  const joined=ok(state,'join','guest','joined-player',now+1);
  const away=ok(joined,'disconnect','guest','disconnected',now+100);
  assert.equal(deny(away,'join','guest','invalid-time',now+99),away);
  deny(joined,'ready','guest','invalid-event',now+100,{ready:'yes'});
  deny(joined,'join',' guest ','invalid-event',now+100);
  assert.equal(JSON.stringify(state),before);
});
