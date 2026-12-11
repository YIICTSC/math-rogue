import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/gakuro-island/engine';
  export * from './src/mini-games/gakuro-island/home';
  export * from './src/mini-games/gakuro-island/residentMail';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const round=state=>m.readIslandSave(m.writeIslandSave(state));
const reject=(state,fn,code)=>{const r=fn(state);assert.equal(r.state,state);assert.equal(r.code,code);};
const oneDay=1440;
for(let seed=0;seed<24;seed++){
  const fresh=m.createIsland({seed:'letters-'+seed,name:'島',playerName:'みずき',mode:'play'});
  const atHome={...fresh,position:m.homeEntrance(fresh)};
  assert.equal(m.mailboxAvailable(atHome),true);
  assert.equal(m.mailboxAvailable({...fresh,position:{x:0,z:0}}),false);
  const residents=m.residentMailbox(atHome).map(row=>row.residentId);
  assert.deepEqual(residents.slice(0,8),['komugi','yuzuha','mameta','shion','shizuku','natsume','kokage','azuki']);
  let state={...atHome,energy:residents.length};
  for(const [index,id] of residents.entries()){
    const template=m.MAIL_TEMPLATE_IDS[index%3];
    reject({...state,position:{x:0,z:0}},s=>m.sendResidentMail(s,id,template),'need-mailbox');
    reject(state,s=>m.sendResidentMail(s,'__proto__',template),'unknown-resident');
    reject(state,s=>m.sendResidentMail(s,id,'personal note'),'unknown-template');
    reject({...state,energy:0},s=>m.sendResidentMail(s,id,template),'need-energy');
    const sent=m.sendResidentMail(state,id,template);
    assert.equal(sent.code,'sent');assert.equal(sent.state.energy,state.energy-1);
    assert.equal(sent.letter.reply,null);assert.equal(sent.letter.status,'pending');
    assert.equal(sent.state.coins,state.coins);assert.equal(sent.state.inventory,state.inventory);
    assert.equal(sent.state.friendships,state.friendships);
    state=round(sent.state);
    reject(state,s=>m.sendResidentMail(s,id,template),'already-sent');
    reject(state,s=>m.readResidentReply(s,id),'not-arrived');
    assert(!m.residentMailbox(state).find(row=>row.residentId===id).canSend);
  }
  const previous=state;
  let next={...state,clockMinutes:state.clockMinutes+oneDay,energy:0};
  for(const id of residents){
    const row=m.residentMailbox(next).find(row=>row.residentId===id);
    assert.equal(row.unread,1);assert(row.canSend);
    assert.equal(row.letters[0].reply,row.letters[0].template);
    const read=m.readResidentReply(next,id,1);
    assert.equal(read.code,'read');assert.equal(read.letter.status,'read');assert.equal(read.state.energy,0);
    next=round(read.state);
    assert.equal(m.residentMailbox(next).find(row=>row.residentId===id).unread,0);
    reject(next,s=>m.readResidentReply(s,id,1),'already-read');
  }
  const rollback={...next,clockMinutes:previous.clockMinutes};
  reject(rollback,s=>m.sendResidentMail(s,residents[0],'greeting'),'clock-rollback');
  reject(rollback,s=>m.readResidentReply(s,residents[0],1),'clock-rollback');
  const old=JSON.parse(m.writeIslandSave(fresh));delete old.state.residentMail;delete old.state.residentMailDay;
  assert.deepEqual(m.readIslandSave(JSON.stringify(old)),fresh);
  old.state.residentMail={komugi:[{sentDay:4,template:'thanks',read:false},{sentDay:3,template:'personal note',read:false},
    {sentDay:4,template:'greeting',read:true},{sentDay:9,template:'thanks',read:0}],['__proto__']:[{sentDay:80,template:'thanks',read:true}]};
  const clean=m.readIslandSave(JSON.stringify(old));
  assert.deepEqual(clean.residentMail,{komugi:[{template:'thanks',sentDay:4,read:false}]});
  assert.equal(clean.residentMailDay,4);
}
let state=m.createIsland({seed:'inbox',name:'島',playerName:'みずき',mode:'play'});
state={...state,position:m.homeEntrance(state),energy:100};
for(let day=0;day<m.MAIL_LIMIT_PER_RESIDENT;day++){
  const sent=m.sendResidentMail(state,'komugi','thanks');assert.equal(sent.code,'sent');
  state={...round(sent.state),clockMinutes:sent.state.clockMinutes+oneDay};
}
reject(state,s=>m.sendResidentMail(s,'komugi','greeting'),'mailbox-full');
const read=m.readResidentReply(state,'komugi');
assert.equal(read.letter.sentDay,1);
const sent=m.sendResidentMail(read.state,'komugi','greeting');
assert.equal(sent.code,'sent');
const row=m.residentMailbox(round(sent.state))[0];
assert.equal(row.unread,m.MAIL_LIMIT_PER_RESIDENT-1);
assert.equal(row.letters[0].sentDay,2);
assert.equal(row.letters.at(-1).status,'pending');
assert.deepEqual(m.readIslandSaveWithBackup('broken',m.writeIslandSave(sent.state)),sent.state);
console.log('PASS 24 seeds: NPC-only letters, proximity, daily limit, next-day replies, read/archive, no costs except mail energy, v1 migrations');
