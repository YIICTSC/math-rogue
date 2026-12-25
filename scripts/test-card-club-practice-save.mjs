import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/src/mini-games/card-club/'+n+'.ts');
 const {CLUB_GAMES}=await load('catalog'),{createClubGame,viewFor,applyAction,cpuAction}=await load('engine'),{ClubSession}=await load('session'),{RECOMMENDED_NEW_IDS}=await load('recommendedModel'),{encodePractice,decodePractice,validPracticeState,writePractice,readPractice,clearPractice,CLUB_PRACTICE_SAVE_KEY}=await load('practiceSave');
 const id='p-1234567890abcdef12345678',other='p-2234567890abcdef12345678';
 const people=n=>Array.from({length:n},(_,j)=>({id:j?'cpu-'+j:'local',name:j?'CPU '+(j+1):'QA',hero:'high-school-warrior',cpu:j>0}));
 const storage=new Map(),io={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 let checked=0,privateGames=0,checkpoints=0;
 for(const def of CLUB_GAMES){
  const game=createClubGame(def.id,people(def.defaultPlayers),43);
  for(let j=0;j<5&&game.phase!=='result';j++){
   assert(validPracticeState(game),def.id+' invalid initial/active state '+game.extra.step);
   const snapshot={version:1,id,savedAt:1700000000000,state:game},text=encodePractice(snapshot);assert(text,def.id);
   const record=decodePractice(text);assert.equal(record.status,'ready',def.id);assert.equal(JSON.stringify(record.snapshot.state),JSON.stringify(game),def.id+' exact all host/private fields');
   const packets=[],room=new ClubSession('local','',(seat,packet)=>packets.push(packet));
   assert(room.join(people(2)[0]));assert(room.restorePractice(record.snapshot.state));assert.equal(room.game,game.game);assert.equal(room.count,game.players.length);
   assert.deepEqual(JSON.parse(JSON.stringify(packets.at(-1).view)),JSON.parse(JSON.stringify(viewFor(game,0))),def.id+' same public resume');
   assert(!('recommendedMatch' in packets.at(-1).view));assert(!('recommended' in packets.at(-1).view.extra));
   const action=cpuAction(viewFor(game,game.turn));assert(action,def.id+' legal CPU action before persistence');
   assert(applyAction(game,game.turn,action),def.id+' accepted before resume');
   const resumed=room.state;assert(applyAction(resumed,resumed.turn,action));assert.equal(JSON.stringify(resumed),JSON.stringify(game),def.id+' exact next transition after resume');
   checkpoints++;
  }
  checked++;if(RECOMMENDED_NEW_IDS.includes(def.id))privateGames++;
 }
 const sample=createClubGame('poker',people(2),22),saved={version:1,id,savedAt:1700000000000,state:sample};
 assert.equal(readPractice(io).status,'missing');assert(writePractice(saved,io));const intact=io.getItem(CLUB_PRACTICE_SAVE_KEY);
 assert.equal(readPractice(io).status,'ready');assert(!clearPractice(other,io));assert.equal(io.getItem(CLUB_PRACTICE_SAVE_KEY),intact);
 assert(!writePractice(saved,{setItem(){throw Error('quota');}}));assert.equal(io.getItem(CLUB_PRACTICE_SAVE_KEY),intact);
 assert.equal(decodePractice(intact.slice(0,-2)).status,'invalid');const damaged=JSON.parse(intact);damaged.checksum='00000000';assert.equal(decodePractice(JSON.stringify(damaged)).status,'invalid');
 for(const invalid of [{...sample,version:2},{...sample,game:'missing-game'},{...sample,phase:'result'},{...sample,players:[{...sample.players[0],id:'remote'},sample.players[1]]},{...sample,players:[sample.players[0],{...sample.players[1],cpu:false}]},{...sample,extra:{}},{...sample,turn:10}])assert(!encodePractice({...saved,state:invalid}));
 const online=new ClubSession('local','123456',()=>{});assert(online.join(people(2)[0]));assert(!online.restorePractice(sample),'Online room may never restore an offline checkpoint');
 assert(clearPractice(id,io));assert.equal(readPractice(io).status,'missing');assert(!clearPractice(id,io));
 console.log('PASS all '+checked+' actual selectable rules, '+privateGames+' new; '+checkpoints+' exact JSON checkpoints and next transitions, legal CPU play, private packets, damaged/remote save refusal, quota/no-overwrite and completion cleanup');
}finally{await server.close();}