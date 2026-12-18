import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[file]}=await build({entryPoints:['src/mini-games/inside-line/insideMatch.ts'],bundle:true,write:false,format:'esm'});
const {InsideMatch,MAX_INSIDE_PLAYERS,INSIDE_TOPIC_COUNT}=await import('data:text/javascript;base64,'+Buffer.from(file.contents).toString('base64'));
const t=1000;
const go=(m,id,type,rest={},now=t)=>m.act(id,{type,...rest},now);
function room(n=4){
  const m=new InsideMatch('host',()=>0);
  for(const id of Array.from({length:n-1},(_,i)=>'guest-'+i))assert(m.join(id));
  return m;
}
function begin(m,replace=false){
  assert(go(m,'host','start'));
  assert.equal(m.view('guest-0').topic,undefined);
  assert.equal(m.view('guest-1').role,'参加者');
  assert(m.view('host').topic);
  const before=m.view('host').topic;
  if(replace){
    assert(!go(m,'guest-0','replace'));
    assert(go(m,'host','replace'));
    assert.notEqual(m.view('host').topic,before);
  }
  assert(go(m,'host','ready'));
  assert(m.view('guest-0').topic);
  assert.equal(m.view('guest-1').topic,undefined);
  assert(go(m,'guest-0','ready'));
  assert.equal(m.phase,'insider');
  assert.equal(m.view('guest-0').confirmedMemo,true);
  assert.equal(m.view('guest-1').confirmedMemo,false);
  assert(!go(m,'guest-0','ready'));
  for(const player of m.players)if(player.id!=='guest-0')assert(go(m,player.id,'ready'));
}
const full=room(MAX_INSIDE_PLAYERS);
assert.equal(full.view('host').players.length,40);
assert(!full.join('too-many'));
assert(!go(room(2),'host','start'));
assert(!go(room(),'guest-0','start'));
const m=room();begin(m,true);
assert.equal(m.view('guest-2').topic,undefined);
assert(!m.join('late'));
assert(!go(m,'guest-2','ask',{text:'動物ですか？'}));
assert(!go(m,'guest-0','ask',{text:'x'.repeat(161)}));
assert(go(m,'guest-0','ask',{text:'道具ですか？'}));
assert(!go(m,'guest-0','answer',{text:'はい'}));
assert(!go(m,'host','answer',{text:'教えません'}));
assert(go(m,'host','answer',{text:'わからない'}));
assert.equal(m.view('guest-1').turn,'guest-1');
assert(go(m,'guest-1','guess',{text:'鉛筆！'}));
assert.equal(m.phase,'judge');assert.equal(m.view('guest-1').guesser,'guest-1');
for(const p of m.players){
 assert(go(m,p.id,'vote',{value:'no'}));
 assert(!go(m,p.id,'vote',{value:'no'})||m.phase==='suspect');
}
assert.equal(m.phase,'suspect');assert.equal(m.view('host').insider,undefined);
assert(!go(m,'guest-2','vote',{value:'host'}));
for(const p of m.players)assert(go(m,p.id,'vote',{value:'guest-0'}));
assert.equal(m.phase,'result');assert.equal(m.view('guest-1').found,true);
assert.equal(m.view('guest-1').insider,'guest-0');
assert(go(m,'host','again'));assert(m.join('another'));assert.equal(m.view('host').chat.length,0);
const yes=room(3);begin(yes);assert(go(yes,'guest-0','ask',{text:'スイカ'}));
for(const p of yes.players)assert(go(yes,p.id,'vote',{value:'yes'}));
assert.equal(yes.phase,'result');assert.equal(yes.view('host').found,true);
const timed=room();begin(timed);
assert(!go(timed,'guest-0','ask',{text:'すいか'},t+20000));
assert(timed.tick(t+20000));assert.equal(timed.view('host').turn,'guest-1');
assert(timed.drop('guest-1',t+20001));assert.equal(timed.view('host').turn,'guest-2');
assert(timed.drop('guest-0',t+20002));assert.equal(timed.phase,'result');
const cap=room(40);begin(cap);
for(let i=0;i<78;i++){
 const p=cap.view('host').turn;
 assert(go(cap,p,'ask',{text:'動物？'}));assert(go(cap,'host','answer',{text:'いいえ'}));
}
assert.equal(cap.view('guest-38').chat.length,120);
assert(!Object.hasOwn(cap.view('guest-38'),'topic'));
console.log('PASS capacity 40, secret projections, topic rotation, turn/answer restrictions, both vote routes, disconnect and deadlines');

assert.equal(INSIDE_TOPIC_COUNT,180);
const variety=room(3);
assert(go(variety,'host','start'));
const seen=new Set();
for(let i=0;i<INSIDE_TOPIC_COUNT;i++){
 const topic=variety.view('host').topic;
 assert(topic && !seen.has(topic), 'unique display topic: '+topic);
 seen.add(topic);
 assert.equal(variety.view('guest-0').topic,undefined);
 if(i===4){
   assert(variety.tick(t+90000));assert(go(variety,'host','again'));assert(go(variety,'host','start'));
 } else if(i+1<INSIDE_TOPIC_COUNT) assert(go(variety,'host','replace'));
}
const last=variety.view('host').topic;
assert(go(variety,'host','replace'));assert.notEqual(variety.view('host').topic,last);
console.log('PASS 180 unique topics across redraws and rounds; secret preserved; no immediate repeat at cycle boundary');

const named=room(3);
assert(go(named,'guest-0','profile',{profile:{name:'　ねこ\u0000探偵 ',icon:'🐧',photo:'https://bad.invalid/tracker.png'}}));
assert.equal(named.view('host').players[1].name,'ねこ探偵');
assert.equal(named.view('host').players[1].icon,'🐧');
assert.equal(named.view('host').players[1].photo,undefined);
assert(go(named,'guest-0','profile',{profile:{name:'a'.repeat(99),icon:'bad',photo:'data:image/svg+xml;base64,PHN2Zw=='}}));
assert.equal(named.view('host').players[1].name.length,16);
assert.equal(named.view('host').players[1].icon,'🐱');
assert.equal(named.view('host').players[1].photo,undefined);
assert(go(named,'host','start'));
assert(!go(named,'guest-0','profile',{profile:{name:'変えられない'}}));
console.log('PASS nickname/icon validation, unsafe photo rejected, profiles locked during match');
const watch=new InsideMatch('host',()=>0,true);
assert.equal(watch.view('host').role,'観戦');
assert.equal(watch.players.length,0);
assert(watch.join('one'));assert(watch.join('two'));assert(!go(watch,'host','start'));assert(watch.join('three'));
assert(go(watch,'host','start'));
assert.equal(watch.view('host').topic,undefined);
assert.equal(watch.view('one').role,'回答者');
assert(!go(watch,'host','ready'));
assert(go(watch,'one','ready'));assert(!go(watch,'host','ready'));
assert(go(watch,'two','ready'));assert.equal(watch.phase,'insider');
assert(go(watch,'three','ready'));assert(go(watch,'one','ready'));assert(go(watch,'two','guess',{text:'すいか'}));
assert.equal(watch.view('host').eligible,3);
assert(!go(watch,'host','vote',{value:'yes'}));
for(const p of watch.players)assert(go(watch,p.id,'vote',{value:'yes'}));
assert.equal(watch.view('host').phase,'result');assert.equal(watch.view('host').topic,'すいか');assert(go(watch,'host','again'));
const watchFull=new InsideMatch('host',()=>0,true);
for(let i=0;i<40;i++)assert(watchFull.join('guest-'+i));
assert(!watchFull.join('guest-40'));
console.log('PASS spectator host can start/replay without voting, seeing secret topics or taking a player slot');

const {isInsideAnswer}=await import('data:text/javascript;base64,'+Buffer.from(file.contents).toString('base64'));
for(const [topic,...spellings] of [
 ['みかん','みかん','ミカン','蜜柑','ﾐｶﾝ！'],
 ['ラーメン','らーめん','ラーメン','拉麺'],
 ['かぶとむし','かぶとむし','カブトムシ','兜虫','かぶと虫'],
 ['わたあめ','わたあめ','ワタアメ','綿飴','わた飴','わたがし'],
 ['なわとび','なわとび','ナワトビ','縄跳び','縄とび'],
 ['おにぎり','おにぎり','オニギリ','お握り'],
 ['すし','すし','スシ','寿司','鮨']
])for(const spelling of spellings)assert(isInsideAnswer(topic,spelling),spelling);
assert(!isInsideAnswer('なわとび','跳び箱'));
assert(!isInsideAnswer('すし','寿司ですか'));
assert(!isInsideAnswer('みかん','みか'));
console.log('PASS hiragana, katakana, half-width kana, common kanji and mixed spellings without fuzzy false positives');

const defaultRound=room(3);
assert.equal(defaultRound.view('host').roundMinutes,5);
begin(defaultRound);
assert.equal(defaultRound.view('guest-0').roundEnd,t+300000);
for(let n=20000;n<300000;n+=20000)assert(defaultRound.tick(t+n));
assert(!go(defaultRound,'guest-0','guess',{text:'すいか'},t+300000));
assert(defaultRound.tick(t+300000));
for(const player of defaultRound.players){
 const result=defaultRound.view(player.id);
 assert.equal(result.phase,'result');assert.equal(result.timedOut,true);
 assert.equal(result.found,false);assert.equal(result.topic,'すいか');
}
const customRound=room(3);
assert(!go(customRound,'guest-0','roundTime',{minutes:1}));
for(const minutes of [-1,31,1.5,'1'])assert(!go(customRound,'host','roundTime',{minutes}));
assert(go(customRound,'host','roundTime',{minutes:1}));begin(customRound);
assert(!go(customRound,'host','roundTime',{minutes:2}));
assert.equal(customRound.view('guest-1').roundEnd,t+60000);
assert(customRound.tick(t+20000));assert(customRound.tick(t+40000));
assert(go(customRound,'guest-0','guess',{text:'西瓜'},t+59999));
assert.equal(customRound.phase,'judge');assert(!customRound.tick(t+60000));
for(const p of customRound.players)assert(go(customRound,p.id,'vote',{value:'yes'},t+60001));
assert.equal(customRound.view('host').timedOut,false);
assert(go(customRound,'host','again',{},t+60002));assert.equal(customRound.view('host').roundMinutes,1);
assert(go(watch,'host','roundTime',{minutes:3},t+60002));
console.log('PASS host-only adjustment, 5 min default, all-player timeout and voting unaffected by the round clock');

const moderated=room(4);begin(moderated);
const invalidQuestion=' ﾁｿ ではなく、ﾁﾝ・ｺ ';
assert(go(moderated,'guest-0','ask',{text:invalidQuestion}));
assert.equal(moderated.phase,'question');assert.equal(moderated.view('host').turn,'guest-1');
assert.equal(moderated.view('host').chat.at(-1).kind,'notice');
assert(!JSON.stringify(moderated.view('host')).includes(invalidQuestion.trim()));
assert(go(moderated,'guest-1','guess',{text:'死・ね'}));
assert.equal(moderated.view('host').turn,'guest-2');
assert(!JSON.stringify(moderated.view('host')).includes('死・ね'));
assert(go(moderated,'guest-2','ask',{text:'ピエロのようにおもしろいですか？'}));
assert.equal(moderated.phase,'answer');
assert.equal(moderated.view('host').chat.at(-1).kind,'question');
console.log('PASS unsuitable question/guess auto-passes without exposing text; ordinary questions still accepted');

const pending=room(3);assert(go(pending,'host','start'));assert(go(pending,'host','ready'));assert(go(pending,'guest-0','ready'));assert(pending.tick(t+45000));assert.equal(pending.phase,'question');

const avatars=room(3);
for(const icon of ['cool-01','emo-16','style-09','anime-16']){
 assert(go(avatars,'guest-0','profile',{profile:{icon}}));
 assert.equal(avatars.view('host').players[1].icon,icon);
}
for(const icon of ['anime-00','cool-17','../../image.png','https://bad.invalid/tracker']){
 assert(go(avatars,'guest-0','profile',{profile:{icon}}));
 assert.equal(avatars.view('host').players[1].icon,'🐱');
}
console.log('PASS generated avatar IDs are synchronized and unrecognized IDs fall back safely');
const roleRoom=(role)=>{
 const match=room(3);
 assert.equal(match.view('host').advanced.enabled,false);
 assert(!go(match,'guest-0','advance',{enabled:true,roles:[role]}));
 for(const invalid of ['nosuchrole','__proto__'])assert(!go(match,'host','advance',{enabled:true,roles:[invalid]}));
 assert(!go(match,'host','advance',{enabled:true,roles:[role,role]}));
 assert(go(match,'host','advance',{enabled:true,roles:[role]}));
 begin(match);
 assert.equal(match.view('guest-1').extra.id,role);
 assert.equal(match.view('guest-0').extra,undefined);
 assert.equal(match.view('host').extra,undefined);
 assert(!go(match,'host','advance',{enabled:false,roles:[]}));
 assert(!go(match,'guest-1','roleAction'));
 assert(go(match,'guest-0','skip'));
 return match;
};
const clue=roleRoom('analyst');
assert(go(clue,'guest-1','roleAction'));
assert.equal(clue.view('guest-1').extra.hintLength,3);
assert.equal(clue.view('guest-1').topic,undefined);
assert.equal(clue.view('host').extra,undefined);
assert(!go(clue,'guest-1','roleAction'));
const timerRole=roleRoom('timekeeper');
assert(go(timerRole,'guest-1','roleAction'));assert.equal(timerRole.view('host').end,t+30000);
assert.equal(timerRole.view('host').roundEnd,t+300000);
assert(!go(timerRole,'guest-1','roleAction'));
const follow=roleRoom('followup');
assert(go(follow,'guest-1','roleAction'));assert(go(follow,'guest-1','ask',{text:'食べ物ですか？'}));
assert(go(follow,'host','answer',{text:'はい'}));assert.equal(follow.view('host').turn,'guest-1');
assert(!go(follow,'guest-1','roleAction'));assert(go(follow,'guest-1','ask',{text:'甘いですか？'}));
assert(go(follow,'host','answer',{text:'はい'}));assert.equal(follow.view('host').turn,'guest-0');
const off=room(5);
assert(go(off,'host','advance',{enabled:false,roles:['analyst','timekeeper','followup']}));begin(off);
assert(off.players.every(p=>!off.view(p.id).extra));
const mixed=room(5);
assert(go(mixed,'host','advance',{enabled:true,roles:['analyst','timekeeper','followup']}));begin(mixed);
assert.equal(new Set(mixed.players.flatMap(p=>mixed.view(p.id).extra?.id??[])).size,3);
console.log('PASS host-only role setup, private assignments and clue, one-use clocks and follow-ups, and standard mode unchanged');

const reply=room(4);
assert(!go(reply,'guest-0','turnTime',{kind:'answer',seconds:60}));
assert(!go(reply,'host','turnTime',{kind:'answer',seconds:121}));
assert(!go(reply,'host','turnTime',{kind:'answer',seconds:25,player:'absent'}));
assert(go(reply,'host','turnTime',{kind:'question',seconds:30}));
assert(go(reply,'host','turnTime',{kind:'answer',seconds:25}));
assert(go(reply,'host','turnTime',{kind:'answer',seconds:45,player:'host'}));
assert(go(reply,'host','turnTime',{kind:'question',seconds:35,player:'guest-0'}));
assert(go(reply,'host','turnTime',{kind:'question',seconds:null,player:'guest-0'}));
assert.deepEqual(reply.view('host').personalTimes,[{id:'host',times:{answer:45}}]);
assert.equal(reply.view('guest-0').personalTimes,undefined);
begin(reply);
assert.equal(reply.view('host').end,t+30000);
assert(!go(reply,'host','turnTime',{kind:'answer',seconds:5}));
assert(go(reply,'guest-0','ask',{text:'食べ物ですか？'}));
assert.equal(reply.phase,'answer');
assert.equal(reply.view('host').end,t+45000);
assert.equal(reply.view('host').chat.at(-1).kind,'question');
assert(!go(reply,'guest-1','answer',{text:'いいえ'}));
assert(go(reply,'host','answer',{text:'いいえ'},t+44999));
assert.equal(reply.view('host').turn,'guest-1');
assert(go(reply,'guest-1','ask',{text:'食べ物ですか？'},t+45000));
assert.equal(reply.view('host').end,t+90000);
assert(reply.tick(t+90000));
assert.equal(reply.view('host').turn,'guest-2');

const seer=roleRoom('seer');
for(const target of ['host','guest-1','absent',undefined])assert(!go(seer,'guest-1','roleAction',{target}));
assert(go(seer,'guest-1','roleAction',{target:'guest-0'}));
assert.deepEqual(seer.view('guest-1').extra.reading,{target:'guest-0',isInsider:true});
assert.equal(seer.view('host').extra,undefined);
assert.equal(seer.view('guest-0').extra,undefined);
assert.equal(seer.view('host').ally,undefined);
assert(!go(seer,'guest-1','roleAction',{target:'guest-0'}));
const ally=roleRoom('ally');
assert.equal(ally.view('guest-1').extra.id,'ally');
assert.equal(ally.view('guest-1').topic,undefined);
assert.equal(ally.view('guest-1').insider,undefined);
assert.equal(ally.view('host').ally,undefined);
assert(!go(ally,'guest-1','roleAction'));
assert(go(ally,'guest-1','guess',{text:'すいか'}));
for(const id of ['host','guest-0','guest-1'])assert(go(ally,id,'vote',{value:'yes'}));
assert.equal(ally.phase,'result');
assert.equal(ally.view('host').found,false);
assert.equal(ally.view('host').ally,'guest-1');
console.log('PASS only questions open reply, configurable shared/personal timers, private one-use Seer, and Accomplice outcome');

const missedGuess=roleRoom('followup');
assert(go(missedGuess,'guest-1','roleAction'));
assert(go(missedGuess,'guest-1','guess',{text:'ひこうき'}));
assert.equal(missedGuess.phase,'question');
assert(!go(missedGuess,'host','answer',{text:'いいえ'}));
assert.equal(missedGuess.view('host').turn,'guest-0');
for(const id of ['host','guest-0','guest-1'])assert.deepEqual(missedGuess.view(id).chat.at(-1),{by:'guest-1',text:'ひこうき',kind:'guess'});
assert(go(missedGuess,'guest-0','guess',{text:'すいか'}));
assert.equal(missedGuess.phase,'judge');
console.log('PASS incorrect guesses are broadcast and advance without a reply; correct guesses still start voting');

const noClocks=room(3);
assert(go(noClocks,'host','roundTime',{minutes:0}));
assert(go(noClocks,'host','turnTime',{kind:'question',seconds:0}));
assert(go(noClocks,'host','turnTime',{kind:'answer',seconds:40}));
assert(go(noClocks,'host','turnTime',{kind:'answer',seconds:0,player:'host'}));
begin(noClocks);
assert.deepEqual([noClocks.view('host').end,noClocks.view('host').roundEnd,noClocks.view('host').turnEnd],[0,0,0]);
assert(!noClocks.tick(t+3600000));
assert(go(noClocks,'guest-0','ask',{text:'食べ物ですか？'},t+3600000));
assert.equal(noClocks.view('host').end,0);
assert(!noClocks.tick(t+7200000));
assert(go(noClocks,'host','answer',{text:'はい'},t+7200000));
assert(go(noClocks,'guest-1','guess',{text:'ひこうき'},t+7200001));
assert.equal(noClocks.view('host').turn,'guest-0');
assert.equal(noClocks.view('host').turnEnd,0);

const overallOnly=room(3);
assert(go(overallOnly,'host','roundTime',{minutes:1}));
assert(go(overallOnly,'host','turnTime',{kind:'question',seconds:0}));
begin(overallOnly);
assert.deepEqual([overallOnly.view('host').end,overallOnly.view('host').turnEnd],[t+60000,0]);
assert(overallOnly.tick(t+60000));
assert.equal(overallOnly.view('host').timedOut,true);

const turnOnly=room(3);
assert(go(turnOnly,'host','roundTime',{minutes:0}));
assert(go(turnOnly,'host','turnTime',{kind:'question',seconds:10}));
assert(go(turnOnly,'host','advance',{enabled:true,roles:['timekeeper']}));
begin(turnOnly);
assert(go(turnOnly,'guest-0','skip'));
assert(go(turnOnly,'guest-1','roleAction'));
assert.deepEqual([turnOnly.view('host').roundEnd,turnOnly.view('host').turnEnd],[0,t+20000]);
assert(turnOnly.tick(t+20000));
assert.equal(turnOnly.view('host').turn,'guest-0');
assert.equal(turnOnly.view('host').timedOut,undefined);
console.log('PASS unlimited round, shared question and personal reply; finite deadlines remain independent');
