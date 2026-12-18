import {FOLIO_PRICES,type FolioGood} from './chronicleFieldJournal.ts';
import type {Game} from './simulation.ts';import {maxChronicleHealth} from './simulation.ts';
export const INK_PRESS={room:'hall',x:680,y:300} as const;
export function nearInkPress(g:Game){return g.progress.cleared&&g.progress.room===INK_PRESS.room&&g.player.grounded&&g.player.hearts>0&&Math.abs(g.player.x-INK_PRESS.x)<36&&Math.abs(g.player.y-INK_PRESS.y)<=15;}
export function purchaseFolioGood(g:Game,id:FolioGood):boolean{
 const f=g.progress.folio;if(!nearInkPress(g)||!f||!Object.hasOwn(FOLIO_PRICES,id)||f.ink<FOLIO_PRICES[id])return false;
 if(id==='routeNote'){if(f.routeNote)return false;f.routeNote=true}else{if(f[id]>=3)return false;f[id]++}
 f.ink-=FOLIO_PRICES[id];g.saveNeeded=true;return true;
}
export function sellRubbing(g:Game):boolean{
 const f=g.progress.folio;if(!nearInkPress(g)||!f||f.rubbings<1||f.ink>997)return false;
 f.rubbings--;f.ink+=2;g.saveNeeded=true;return true;
}
export function takeFolioSupply(g:Game,id:'salve'|'dewdrop'):boolean{
 const f=g.progress.folio;if(!nearInkPress(g)||!f||f[id]<=0)return false;
 if(id==='salve'){const cap=maxChronicleHealth(g.progress);if(g.player.hearts>=cap)return false;g.player.hearts=Math.min(cap,g.player.hearts+2);}
 else{if(g.combat.mp>=g.combat.maxMp)return false;g.combat.mp=Math.min(g.combat.maxMp,g.combat.mp+4);}
 f[id]--;g.saveNeeded=true;return true;
}
