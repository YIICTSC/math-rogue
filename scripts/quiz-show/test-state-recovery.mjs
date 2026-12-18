import assert from 'node:assert/strict';
import {build} from 'esbuild';
const result=await build({
  stdin:{contents:"export {QuizShowRoom} from './src/quiz-show/room';export {ShowAuthority} from './src/quiz-show/authority';",resolveDir:process.cwd()},
  bundle:true,write:false,format:'esm',platform:'node',
  plugins:[{name:'peer-stub',setup(b){
    b.onResolve({filter:/^peerjs$/},()=>({path:'peer',namespace:'test'}));
    b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export default class Peer {}'}));
  }}]
});
const {QuizShowRoom,ShowAuthority}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
const key='host_test_key_1234567890',host={id:'host',role:'host'};
const authority=new ShowAuthority(key);
const a=authority.join({protocol:1,role:'player',key:'first_player_key_1234567890',name:'A'}).actor;
const b=authority.join({protocol:1,role:'player',key:'second_player_key_1234567890',name:'B'}).actor;
const cmd=(action,actor=host)=>assert.equal(authority.command(actor,action,1000),null,JSON.stringify(action));
cmd({type:'plan',order:'SEQUENTIAL',limit:0,shuffleChoices:false,autoAdvance:false});
const formats=['CHOICE','TEXT','FLIP'];
cmd({type:'bank',questions:formats.map(format=>({id:format,prompt:format+' prompt',answer:'PRIVATE ANSWER',aliases:[],options:format==='CHOICE'?['PRIVATE ANSWER','B']:[],format,seconds:30,points:100}))});
cmd({type:'start'});
const snapshots=[],statuses=[],packets=[];let disconnected=0,retries=0;
const client=new QuizShowRoom(v=>snapshots.push(v),()=>{},s=>statuses.push(s),()=>{});
client.actor=a;
client.channel={open:true,send(raw){packets.push(JSON.parse(raw));},close(){disconnected++;}};
client.scheduleReconnect=()=>retries++;
const snapshot=()=>({type:'state',view:authority.view(a)});
assert(client.accept(snapshot()));
const oldView=client.view;
for(const format of formats){
  cmd({type:'open',roundId:authority.world.round.id});
  client.lastStateRequest=0;
  const prior=client.view.revision;
  client.requestState();
  assert.deepEqual(packets.at(-1),{type:'ping',revision:prior});
  const repaired=authority.packet(a,packets.at(-1));
  assert.equal(repaired.type,'state');
  assert.equal(repaired.view.phase,'open');
  assert.equal(repaired.view.round.format,format);
  assert.equal(repaired.view.round.answer,undefined);
  assert.equal(repaired.view.host,undefined);
  assert.equal(authority.packet(b,packets.at(-1)).view.self,b.id);
  assert(client.accept(repaired));
  const seen=snapshots.length;
  assert(!client.accept({type:'state',view:oldView}));
  assert.equal(client.view.round.format,format,'A delayed snapshot must not rewind the displayed question');
  assert(client.accept(repaired));
  assert.equal(snapshots.length,seen,'An equal revision is liveness, not a UI update');
  const pong=authority.packet(a,{type:'ping',revision:client.view.revision});
  assert.equal(pong.type,'pong');assert.equal(pong.revision,client.view.revision);
  assert.equal(authority.packet(a,{type:'ping'}).type,'pong','Legacy heartbeat remains compatible');
  cmd({type:'close',roundId:authority.world.round.id});
  cmd({type:'publish',roundId:authority.world.round.id});
  cmd({type:'score',roundId:authority.world.round.id});
  if(format!=='FLIP')cmd({type:'next',roundId:authority.world.round.id});
}
class FakeDocument extends EventTarget { visibilityState='visible'; }
globalThis.document=new FakeDocument();
globalThis.window=new EventTarget();
client.startTimer();
client.lastStateRequest=0;
const before=packets.length;window.dispatchEvent(new Event('pageshow'));
assert.equal(packets.length,before+1,'A restored tab immediately requests the current revision');
client.receivedAt=Date.now()-20000;
client.awaitingStateSince=Date.now()-11000;
client.checkState();
assert.equal(disconnected,1,'A channel that goes silent is closed even without a socket error');
assert.equal(retries,1);
client.initialSnapshot=true;
assert(client.accept({type:'state',view:oldView}),'A freshly reconnected host may restore its checkpoint');
client.close();
console.log('PASS latest private snapshots for CHOICE → TEXT → FLIP, stale packet rejection, resume probe, quiet channel recovery, and legacy heartbeat.');
