import {canWalk,createIsland,getConditions,getIslandForState,ISLAND_SAVE_KEY,readIslandSave,writeIslandSave} from '../../src/mini-games/gakuro-island/engine';
import {flowerBloomed,workFlowerGarden} from '../../src/mini-games/gakuro-island/flowerGardenActions';
import {GARDEN_GROWTH_DAYS} from '../../src/mini-games/gakuro-island/flowerGardenData';

/** Only ingredients and one pre-existing garden plant; field-tool work and harvesting stay in UI. */
export function seedFieldToolsWaveFourBrowser(now:number,storage:Storage){
 const plantedAt=now-GARDEN_GROWTH_DAYS.cosmos*86400000;
 const state=createIsland({seed:'ribbon-river',name:'花時計の島',playerName:'旅人',avatar:'magic-minato',mode:'real'},plantedAt);
 const world=getIslandForState(state),hall=world.entities.find(e=>e.id==='hall');
 if(!hall)throw Error('Wave 4 fixture requires a guide hall');
 const p=world.tiles.find(t=>canWalk(world,t)&&Math.abs(t.x-hall.x)+Math.abs(t.z-hall.z)===1);
 if(!p)throw Error('Wave 4 fixture requires a guide hall approach');
 state.position={x:p.x,z:p.z};state.coins=40;state.energy=20;
 Object.assign(state.inventory,{wood:12,stone:12,shell:8,wateringCan:1});
 const pot=7,roomPosition={x:3,z:6},day=getConditions(state).day;
 const planted=workFlowerGarden(state,roomPosition,{site:pot,day,kind:'plant',species:'cosmos',color:'red'});
 if(planted.code!=='done'||!planted.state)throw Error('Wave 4 fixture could not plant cosmos');
 const wet=workFlowerGarden(planted.state,roomPosition,{site:pot,day,kind:'water'});
 if(wet.code!=='done'||!wet.state)throw Error('Wave 4 fixture could not water cosmos');
 const current={...wet.state,clockMinutes:Math.floor(now/60000)};
 const raw=writeIslandSave(current),restored=readIslandSave(raw);
 if(!restored?.flowerGarden?.plants[pot]||!flowerBloomed(restored.flowerGarden.plants[pot],getConditions(restored).day))throw Error('Wave 4 fixture requires a saved blooming cosmos');
 storage.setItem(ISLAND_SAVE_KEY,raw);
 storage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
}
