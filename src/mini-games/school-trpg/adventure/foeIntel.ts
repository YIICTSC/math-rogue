// Read-only view of existing combat rules. Never changes RNG, the enemy
// pattern, movement, turn counters, or damage. The next intent is a forecast,
// not a promise: death, stagger, terrain and movement can alter its outcome.
import {FOES,type Intent} from './content';
import {foeIntent} from './delve';
import {borrowedCreature,enemyCanHit,enemyEffectiveReach} from './fieldTactics';
import {glancingSight} from './frontierWorld';
import {actionPosition} from './fieldTactics';
import type {Adventure} from './state';
import type {Floor} from './world';

export function foeIntel(s:Adventure,index:number,floor?:Floor){
 const b=s.delve?.encounter,e=b?.enemies[index];
 if(!b||!e||e.hp<=0)return null;
 // Do not expose a hidden foe when a tactical card is rendered directly.
 if(b.tactics&&(!floor||!glancingSight(floor,actionPosition(s),b.tactics.cells[index],6)))return null;
 const f=FOES[e.template],intent=foeIntent(b,e),linked=borrowedCreature(b)===index;
 const next:Intent|undefined=e.known?f.pattern[(b.turn+e.pattern)%f.pattern.length]:undefined;
 const pinned=b.tactics?Math.max(0,(e.pinnedUntil??0)-b.turn+1):0;
 const marked=Math.max(0,(e.markedUntil??0)-b.turn+1);
 const attacks=intent!=='mend'&&intent!=='brace';
 return {intent,next,linked,stagger:e.stagger,pinned,marked,known:e.known,reach:attacks?enemyEffectiveReach(b,index,intent,s.delve!.cell):null,
  heroInReach:attacks&&b.tactics&&floor?enemyCanHit(b,index,intent,s.delve!.cell,floor):null};
}
