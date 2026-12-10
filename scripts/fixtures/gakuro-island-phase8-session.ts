import * as e from '../../src/mini-games/gakuro-island/engine';
import * as a from '../../src/mini-games/gakuro-island/islandFacilityConstructionActions';
import * as f from '../../src/mini-games/gakuro-island/fishing';
import * as c from '../../src/mini-games/gakuro-island/fishCatalog';
import * as w from '../../src/mini-games/gakuro-island/islandClothesData';
import {DISH_IDS} from '../../src/mini-games/gakuro-island/farmCatalog';

export const phase8Case={
 KEY:'gakuro-island-save-v1',BACKUP:'gakuro-island-backup-v1',clock:Date.parse('2026-07-05T11:00:00+09:00'),
 hero:'magic-minato',fish:'islandRockpoolBlenny',purchased:'streetTailorGussetCoatSelvedgeRoll',rival:'satchel',stale:'pouch',
} as const;
export function seedPhase8Session(storage:Pick<Storage,'setItem'>,fallback:boolean){
 const {KEY,BACKUP,clock,hero,fish,purchased,rival,stale}=phase8Case;
 const init=e.createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'横断検収の島',playerName:'試験のみ',avatar:hero},clock);
 const world=e.getIslandForState(init),hall=world.entities.find(x=>x.id==='hall');
 if(!hall)throw Error('island hall must exist');
 const approach=world.tiles.find(p=>e.canWalk(world,p)&&Math.abs(hall.x-p.x)+Math.abs(hall.z-p.z)===1);
 if(!approach)throw Error('island hall must have a walkable approach');
 const {x,z}=approach;
 const made=DISH_IDS.slice(0,12);
 const ready={...init,coins:500,energy:17,position:{x,z},
  gathered:Object.fromEntries(world.entities.filter(q=>q.item).slice(0,6).map(q=>[q.id,1])),
  recipeJournal:{version:1,made},fishLog:Object.fromEntries(c.FISH_IDS.slice(0,6).map(id=>[id,1]))};
 const plots=a.listConstructionParcels(ready,w.CLOTHES);
 const built=plots.map(({lot})=>a.prepareFacilityConstruction(ready,a.constructionChoice(ready,w.CLOTHES,lot))).find(r=>r.code==='built');
 if(!built?.next)throw Error('outfitters would not unlock in legacy snapshot');
 const s={...built.next,position:{x:6,z:22},energy:17,inventory:{...built.next.inventory,rod:1}};
 const spot=f.waterlineFishingSpot(s),pool=f.fishInWater('sea',e.getConditions(s),'waterline-rockpool'),roll=(pool.indexOf(fish)+.3)/pool.length;
 if(spot?.habitat!=='waterline-rockpool'||f.castLine(s,1000,.97,roll,'waterline')?.fish!==fish||s.inventory[fish]||s.fishLog[fish]||s.fishDonations[fish])
  throw Error('rocky coast must give a genuine uncollected fish');
 const legacy=JSON.parse(e.writeIslandSave(s));
 delete legacy.state.residentProgression; // Optional field absent in old saves.
 storage.setItem(BACKUP,JSON.stringify(legacy));storage.setItem(KEY,'broken{');
 storage.setItem('learning-rogue:gakuro-island:quality:v2',fallback?'low':'normal');
 return {roll,name:c.FISH_CATALOG[fish].names[0],labels:Object.fromEntries([purchased,rival,stale].map(id=>[id,w.LOOKS[id].names[0]]))};
}
