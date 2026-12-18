import assert from 'node:assert/strict';
import {ROOM_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {roomMusic,sceneMusic} from '../src/mini-games/re-chronicle/chronicleMusic.ts';
assert.deepEqual(Object.keys(roomMusic).sort(),[...ROOM_IDS].sort());
for(const room of ROOM_IDS){
  assert.ok(sceneMusic(room));
  for(const mode of ['dormant','cleared'])assert.equal(sceneMusic(room,'lastBell',mode),roomMusic[room]);
}
assert.equal(sceneMusic('cavern','prism','active'),'dungeon_boss');
assert.equal(sceneMusic('memoryEnd','lastBell','active'),'pixel-rpg-final');
assert.equal(sceneMusic(),'pixel-rpg-title');
console.log(ROOM_IDS.length,'rooms,',new Set(Object.values(roomMusic)).size,'exploration tracks');
