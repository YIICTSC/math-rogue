import type {AdventureState} from './adventure';

// Only completed games call this. Mark the visit before React queues inventory updates.
export function takeCampPrize(state:Pick<AdventureState,'place'|'townUsed'>, count:number, won:boolean){
 if(state.place!=='RELAY'||state.townUsed?.includes('FESTIVAL')||count>=20)return;
 const pool=won?['GRASS_LIFE','GRASS_SPEED','FOOD_MEAT']:['FOOD_ONIGIRI','GRASS_HEAL'];
 state.townUsed=[...(state.townUsed||[]),'FESTIVAL'];
 return pool[Math.floor(Math.random()*pool.length)];
}
