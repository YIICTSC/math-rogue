import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';

const folder=await mkdtemp(join(process.cwd(),'.re-chronicle-unlock-'));
try {
 const out=join(folder,'entry.mjs');
 await build({stdin:{resolveDir:process.cwd(),contents:`
  export * from './src/miniGameConfig';
  export * from './src/services/recentMiniGame';
  export { storageService } from './src/services/storageService';
  export { GameScreen } from './src/types';
 `},outfile:out,format:'esm',platform:'node',packages:'external',bundle:true,logLevel:'error',define:{'import.meta.env':'{}'}});
 const m=await import(out);
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 Object.defineProperty(globalThis,'localStorage',{value:storage});
 const ordered=m.MINI_GAMES.filter(g=>!g.categoryOnly);
 const idx=ordered.findIndex(g=>g.id==='RE_CHRONICLE');
 assert(idx>0);
 assert.deepEqual(ordered.slice(idx-1,idx+2).map(g=>g.id),['PIXEL_RPG','RE_CHRONICLE','SHOGI']);
 assert.equal(ordered.filter(g=>g.id==='RE_CHRONICLE').length,1);
 assert.equal(m.DEBUG_MINI_GAMES.some(g=>g.id==='RE_CHRONICLE'),false);
 assert.equal(m.isDebugMiniGameScreen(m.GameScreen.MINI_GAME_RE_CHRONICLE),false);
 assert.equal(m.isDebugMiniGameScreen(m.GameScreen.MINI_GAME_ARDUBOY),true);
 assert.equal(m.getRecentMiniGameIdForScreen(m.GameScreen.MINI_GAME_RE_CHRONICLE),'RE_CHRONICLE');
 assert.equal(m.RE_CHRONICLE_GAME.threshold,6000);
 assert.equal(m.RE_CHRONICLE_GAME.mainClearRequired,undefined);
 assert.equal(m.canLaunchReChronicle(undefined),false);
 assert.equal(m.canLaunchReChronicle(undefined,true),true); // trusted debug route only
 const p=()=>({totalMathCorrect:m.storageService.getMathCorrectCount(),mainClearCount:0});
 const slot='learning-rogue:re-chronicle:v1';
 storage.setItem(slot,'unchanged save bytes');
 m.storageService.saveMathCorrectCount(5999);
 assert.equal(storage.getItem('pixel_spire_math_correct_count_v1'),'5999');
 assert.equal(m.canLaunchReChronicle({...p(),mainClearCount:50}),false);
 assert.equal(m.canLaunchReChronicle(p(),true),true);
 assert.equal(m.isMiniGameUnlocked(m.RE_CHRONICLE_GAME,p()),false);
 assert.equal(m.getRecentMiniGame('RE_CHRONICLE',p()),null);
 storage.setItem(m.RECENT_MINI_GAME_KEY,'RE_CHRONICLE');
 assert.equal(m.getRecentMiniGame(m.readRecentMiniGame(()=>storage),p()),null,'a stored shortcut cannot bypass lock');
 assert.equal(m.writeRecentMiniGame('RE_CHRONICLE',p(),()=>storage),false);
 assert(m.getRecentMiniGame('PIXEL_RPG',p()),'previous game still unlocks at 5,500');
 m.storageService.saveMathCorrectCount(6000);
 assert.equal(m.canLaunchReChronicle(p()),true);
 assert(m.getRecentMiniGame('RE_CHRONICLE',p()));
 assert.equal(m.writeRecentMiniGame('RE_CHRONICLE',p(),()=>storage),true);
 assert.equal(m.getRecentMiniGame('SHOGI',p()),null,'story-clear unlock is unchanged');
 assert.equal(storage.getItem(slot),'unchanged save bytes');
 console.log('PASS normal order, 5999/6000 cumulative stored answers, guarded shortcuts, explicit debug exception, and unchanged save/other game gates.');
} finally {await rm(folder,{recursive:true,force:true});}
