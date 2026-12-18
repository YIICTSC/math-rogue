import type {ChronicleProgress,RoomId} from './save.ts';
export const MIRROR_POSTS=[
 {id:'school',room:'hall',x:205,y:300,flag:'cleared',supply:'hearts',rooms:['hall','court','basement','cavern','tree']},
 {id:'archive',room:'library',x:381,y:600,flag:'archiveMemory',supply:'magic',rooms:['library','elcion','clocktower','temple','tidalVault']},
 {id:'forge',room:'furnace',x:240,y:340,flag:'forgeWardenDefeated',supply:'cells',rooms:['furnace','kiln','furnaceWarden','permafrost','frostSpire','observatory']}
] as const satisfies readonly {id:string;room:RoomId;x:number;y:number;flag:keyof ChronicleProgress;supply:string;rooms:readonly RoomId[]}[];
export type MirrorId=typeof MIRROR_POSTS[number]['id'];
type Evidence=Pick<ChronicleProgress,'visited'|'cleared'|'archiveMemory'|'forgeWardenDefeated'>;
export function restoreMirrorPosts(raw:unknown,p:Evidence):MirrorId[]|undefined{
 if(!Array.isArray(raw))return;const ids=MIRROR_POSTS.filter(m=>raw.includes(m.id)&&p[m.flag]&&p.visited.includes(m.room)).map(m=>m.id);
 return ids.length?ids:undefined;
}
export const mirrorById=(id:MirrorId)=>MIRROR_POSTS.find(p=>p.id===id)!;
