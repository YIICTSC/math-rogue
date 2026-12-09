import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/islandLocalVisitSession';",resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const {openIslandLocalVisit:open,closeIslandLocalVisit:close,joinIslandLocalVisit:join,disconnectIslandLocalVisit:disconnect,reconnectIslandLocalVisit:reconnect,readIslandLocalVisit:read}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const host=Symbol(),otherHost=Symbol();
const original={version:1,access:'view-only',width:2,height:1,terrain:['grass','sea'],inventory:['PRIVATE'],lesson:'PRIVATE'};
const separate={...original,terrain:['sand','river']};
assert.equal(open(host,original,5,0,100),null);
assert.equal(open(host,original,4,100,100),null);
assert.equal(open(host,{...original,terrain:['secret','sea']},4,0,100),null);
assert.equal(open(host,{...original,terrain:new Array(2)},4,0,100),null);
for(const capacity of [2,3,4]){
 let s=open(host,original,capacity,0,100);
 assert(s);const start=s;
 assert.equal(read(s,{kind:'local-preview-seat'},0),null);
 const seats=[];
 for(let i=0;i<capacity;i++){
  const next=join(s,1);assert(next.seat);s=next.session;seats.push(next.seat);
 }
 assert.equal(start.seats.length,0);
 assert.equal(new Set(seats).size,capacity);
 assert.equal(join(s,1).seat,null);
 assert.equal(close(s,otherHost,1),s);
 const projected=read(s,seats[0],1);
 assert(projected);
 assert.deepEqual(Object.keys(projected),['version','access','width','height','terrain']);
 assert(Object.isFrozen(projected)&&Object.isFrozen(projected.terrain)&&Object.isFrozen(s)&&Object.isFrozen(s.seats));
 assert.throws(()=>{projected.terrain[0]='sand';},TypeError);
 assert(!JSON.stringify(projected).includes('PRIVATE'));
 original.terrain.reverse();assert.deepEqual(projected.terrain,['grass','sea']);original.terrain.reverse();
 assert.equal(read(s,{...seats[0]},1),null,'Copying a local seat does not reconnect it');
 for(const owner of [otherHost,host]){
  const replacement=join(open(owner,separate,4,0,100),1);
  assert.equal(read(replacement.session,seats[0],1),null,'Other host or newly opened map cannot use an old seat');
  assert.deepEqual(read(replacement.session,replacement.seat,1).terrain,['sand','river']);
 }
 s=disconnect(s,seats[0],5,5);
 assert.equal(read(s,seats[0],5),null);assert.equal(join(s,8).seat,null,'A grace reservation counts toward capacity');
 assert.equal(reconnect(s,seats[0],4),s,'No rewind before latest accepted transition');
 assert.equal(reconnect(s,seats[0],10),s,'Grace endpoint is exclusive');
 const returning=reconnect(s,seats[0],9);
 assert.deepEqual(read(returning,seats[0],9).terrain,['grass','sea']);
 s=join(s,10).session;
 assert.equal(s.seats.length,capacity);assert.equal(read(s,seats[0],10),null);
 assert.equal(read(s,seats[1],100),null);assert.equal(join(s,100).seat,null);
 assert.equal(reconnect(s,seats[0],100),s);
 s=close(s,host,11);
 assert.equal(s.seats.length,0);assert.equal(s.preview,null);assert.notEqual(close(returning,host,11),returning);
 assert.equal(read(s,seats[1],12),null);assert.equal(join(s,12).seat,null);
}
console.log('PASS synthetic seats 2/3/4; full, disconnect/rejoin, timeout, close, host/map isolation, immutable view-only geometry');
