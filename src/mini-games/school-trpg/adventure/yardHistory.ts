import {validFurnitureDyes} from './furnitureDye';
import {validFurnitureOffsets} from './furnitureOffset';
import {GOOD_IDS} from './content';
import {validPlot,validTerrain,validWater,validWalls,validWallDecor,validRoomSettings} from './plot';
import type {Action,Adventure,Garden} from './state';
import {addressKey} from './world';

// Session-only undo. This is not part of Adventure or the save format. A
// reloaded/cloned/stale state does not inherit an earlier object's authority.
const LIMIT=20;
const MATERIALS=['timber','ore','relic'] as const;
type Material=typeof MATERIALS[number];
type Layers=Pick<Garden,'plot'|'terrain'|'water'|'walls'|'wallDecor'|'roomSettings'|'furnitureOffsets'|'furnitureDyes'>;
type Snapshot={layers:Layers;materials:Record<Material,number>;context:string};
type EditAction=Extract<Action,{type:'yard-wall-decor'|'yard-room-blueprint'|'yard-wall-perimeter'|'yard-floor-area'|'plot'|'terrain'|'water'|'edge-wall'|'yard-room'|'yard-move'|'yard-finish'|'yard-offset'|'yard-dye'}>;
type EditKind=EditAction['type'];
type Entry={kind:EditKind;before:Snapshot;after:Snapshot};
type History={id:string;address:string;revision:number;entries:Entry[];cursor:number};
const histories=new WeakMap<Adventure,History>();

function isEdit(action:Action):action is EditAction{
 return action.type==='yard-wall-decor'||action.type==='yard-room-blueprint'||action.type==='yard-wall-perimeter'||action.type==='yard-floor-area'||action.type==='plot'||action.type==='terrain'||action.type==='water'||action.type==='edge-wall'||action.type==='yard-room'||action.type==='yard-move'||action.type==='yard-finish'||action.type==='yard-offset'||action.type==='yard-dye';
}
function validLayers(layers:Layers){
 return validPlot(layers.plot)&&validTerrain(layers.terrain,layers.plot)&&validWater(layers.water,layers.plot)&&validWalls(layers.walls,layers)&&validWallDecor(layers.wallDecor,layers)&&validRoomSettings(layers.roomSettings,layers)&&validFurnitureOffsets(layers.furnitureOffsets,layers.plot)&&validFurnitureDyes(layers.furnitureDyes,layers.plot);
}
function capture(s:Adventure):Snapshot|null{
 if(s.fallenAt!==null||s.delve||s.surfaceTrip||s.landmarkTrail)return null;
 const location=addressKey(s.location),home=s.workshop[location];
 if(!home)return null;
 const {plot,terrain,water,walls,wallDecor,roomSettings,furnitureOffsets,furnitureDyes,...uneditable}=home;
 const layers={plot,terrain,water,walls,wallDecor,roomSettings,furnitureOffsets,furnitureDyes};
 if(!validLayers(layers))return null;
 const materials={timber:s.goods.timber,ore:s.goods.ore,relic:s.goods.relic};
 if(MATERIALS.some(g=>!Number.isSafeInteger(materials[g])||materials[g]<0))return null;
 // A successful non-yard action already clears the chain in the engine.
 // The extra seal rejects in-place mutations of the relevant state too.
 const otherGoods=GOOD_IDS.filter(g=>!MATERIALS.includes(g as Material)).map(g=>[g,s.goods[g]]);
 return {layers:structuredClone(layers),materials,context:JSON.stringify({
   id:s.id,location,home:uneditable,otherGoods,time:s.time,gold:s.gold,level:s.level,xp:s.xp,
   counters:s.counters,facilityLedger:s.facilityLedger,friends:s.friends,followers:s.followers,
 })};
}
function matches(a:Snapshot|null,b:Snapshot){
 return Boolean(a&&a.context===b.context&&MATERIALS.every(g=>a.materials[g]===b.materials[g])&&JSON.stringify(a.layers)===JSON.stringify(b.layers));
}
function current(s:Adventure):History|undefined{
 const h=histories.get(s);
 if(!h)return undefined;
 if(h.id!==s.id||h.address!==addressKey(s.location)||h.revision!==s.revision||!h.entries.length||h.cursor<0||h.cursor>h.entries.length){histories.delete(s);return undefined;}
 const expected=h.cursor?h.entries[h.cursor-1].after:h.entries[0].before;
 if(!matches(capture(s),expected)){histories.delete(s);return undefined;}
 return h;
}
export function yardHistoryStatus(s:Adventure){
 const h=current(s);
 return {undo:h?.cursor??0,redo:h?h.entries.length-h.cursor:0,
  undoKind:h&&h.cursor?h.entries[h.cursor-1].kind:undefined,
  redoKind:h&&h.cursor<h.entries.length?h.entries[h.cursor].kind:undefined};
}
function assignLayers(home:Garden,layers:Layers){
 if(layers.plot===undefined)delete home.plot;else home.plot=structuredClone(layers.plot);
 if(layers.terrain===undefined)delete home.terrain;else home.terrain=structuredClone(layers.terrain);
 if(layers.water===undefined)delete home.water;else home.water=structuredClone(layers.water);
 if(layers.walls===undefined)delete home.walls;else home.walls=structuredClone(layers.walls);
 if(layers.wallDecor===undefined)delete home.wallDecor;else home.wallDecor=structuredClone(layers.wallDecor);
 if(layers.furnitureOffsets===undefined)delete home.furnitureOffsets;else home.furnitureOffsets=structuredClone(layers.furnitureOffsets);
 if(layers.furnitureDyes===undefined)delete home.furnitureDyes;else home.furnitureDyes=structuredClone(layers.furnitureDyes);
 if(layers.roomSettings===undefined)delete home.roomSettings;else home.roomSettings=structuredClone(layers.roomSettings);
}
export function restoreYardEdit(before:Adventure,next:Adventure,action:Extract<Action,{type:'yard-undo'|'yard-redo'}>){
 if(action.revision!==before.revision)return false;
 const h=current(before);
 if(!h)return false;
 const index=action.type==='yard-undo'?h.cursor-1:h.cursor;
 const entry=h.entries[index];
 if(!entry)return false;
 const target=action.type==='yard-undo'?entry.before:entry.after;
 if(!validLayers(target.layers)||!matches(capture(next),action.type==='yard-undo'?entry.after:entry.before))return false;
 const home=next.workshop[h.address];
 if(!home)return false;
 assignLayers(home,target.layers);
 for(const good of MATERIALS)next.goods[good]=target.materials[good];
 return true;
}
/** Called exactly once after a confirmed engine transition, including revision
 * increment. Old objects lose their history. All non-edit success clears it. */
export function advanceYardHistory(before:Adventure,next:Adventure,action:Action){
 const h=current(before);
 histories.delete(before);
 const address=addressKey(next.location);
 if(action.type==='yard-undo'||action.type==='yard-redo'){
  if(!h)return;
  const cursor=h.cursor+(action.type==='yard-undo'?-1:1);
  const expected=cursor?h.entries[cursor-1].after:h.entries[0].before;
  if(matches(capture(next),expected))histories.set(next,{...h,revision:next.revision,cursor});
  return;
 }
 if(!isEdit(action))return;
 const from=capture(before),to=capture(next);
 if(!from||!to||from.context!==to.context||matches(from,to))return;
 const entries=[...(h?h.entries.slice(0,h.cursor):[]),{kind:action.type,before:from,after:to}].slice(-LIMIT);
 histories.set(next,{id:next.id,address,revision:next.revision,entries,cursor:entries.length});
}
