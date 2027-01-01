import assert from 'node:assert/strict';
import { build } from 'esbuild';

const source = await build({
  entryPoints:['src/services/recentMiniGame.ts','src/types.ts'], bundle:true,
  write:false, format:'esm', platform:'node', outdir:'/unused', define:{'import.meta.env':'{}'},
});
const load = file => import('data:text/javascript;base64,'+Buffer.from(source.outputFiles.find(out=>out.path.endsWith(file)).text).toString('base64'));
const { RECENT_MINI_GAME_KEY:key, getRecentMiniGame, readRecentMiniGame, writeRecentMiniGame, getRecentMiniGameIdForScreen } = await load('services/recentMiniGame.js');
const { GameScreen }=await load('types.js');
const locked={totalMathCorrect:0,mainClearCount:0}, unlocked={totalMathCorrect:50_000,mainClearCount:7};
const mem=new Map(), store=()=>({getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
assert.equal(readRecentMiniGame(store),null);
for(const bad of ['null','LEARNING_TCG ','{"id":"LEARNING_TCG"}', 'fake-id','GAKURO_FANTASIA','STAR_RESCUE','SCHOOL_CLASH','GAKURO','MUSIC_CREATOR']){
  mem.set(key,bad);
  assert.equal(readRecentMiniGame(store),null,bad);
  assert.equal(writeRecentMiniGame(bad,unlocked,store),false,bad);
}
assert.equal(getRecentMiniGame('LEARNING_TCG',locked),null);
assert.equal(getRecentMiniGame('LEARNING_TCG',unlocked).game.screen,GameScreen.MINI_GAME_LEARNING_TCG);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_GAKURO_FANTASIA),undefined);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_SCHOOL_CLASH),undefined);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_AFTER_SCHOOL_RUSH),'AFTER_SCHOOL_RUSH');
assert.equal(getRecentMiniGame('AFTER_SCHOOL_RUSH',locked)?.id,'AFTER_SCHOOL_RUSH');
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_STAR_RESCUE),undefined);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_GAKURO_MONSTERS),'GAKURO_MONSTERS');
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_GAKUROGEAR),undefined);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_CRANE),undefined);
assert.equal(getRecentMiniGameIdForScreen(GameScreen.MINI_GAME_LEARNING_TCG),'LEARNING_TCG');
assert.equal(writeRecentMiniGame('GO_HOME',unlocked,store),true);
assert.equal(writeRecentMiniGame('LEARNING_TCG',locked,store),false);
assert.equal(readRecentMiniGame(store),'GO_HOME');
assert.equal(writeRecentMiniGame('LEARNING_TCG',unlocked,store),true);
assert.deepEqual([...mem],[[key,'LEARNING_TCG']]);
const denied=()=>{throw new DOMException('storage denied','SecurityError');};
assert.equal(readRecentMiniGame(denied),null);
assert.equal(writeRecentMiniGame('GO_HOME',unlocked,denied),false);
assert.equal(writeRecentMiniGame('GO_HOME',unlocked,()=>({setItem(){throw new DOMException('full','QuotaExceededError');}})),false);
console.log('PASS recent validated ID, normal unlock, debug/unknown rejection, and storage/security/quota handling');
