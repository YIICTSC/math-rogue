const IDS=['leaflight','cinderwing'] as const;
export type CompanionId=typeof IDS[number];
export type Companions={owned:CompanionId[];active:CompanionId|null};
export const COMPANION_PERCHES=[
 {id:'leaflight',room:'library',x:312,y:551,gate:'archiveMemory'},
 {id:'cinderwing',room:'furnace',x:355,y:291,gate:'forgeWardenDefeated'}
] as const;
export const emptyCompanions=():Companions=>({owned:[],active:null});
type Achievements={archiveMemory:boolean;forgeWardenDefeated:boolean};
export function restoreCompanions(raw:unknown,goals:Achievements):Companions|undefined{
 if(!raw||typeof raw!=='object')return;
 const val=raw as Partial<Companions>;const owned=COMPANION_PERCHES.filter(p=>goals[p.gate]&&Array.isArray(val.owned)&&val.owned.includes(p.id)).map(p=>p.id);
 if(!owned.length)return;
 return {owned,active:val.active&&owned.includes(val.active)?val.active:null};
}
