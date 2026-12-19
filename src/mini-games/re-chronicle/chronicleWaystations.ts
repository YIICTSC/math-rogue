import {MIRROR_POSTS,mirrorById,type MirrorId} from './mirrorRegister.ts';
import type {ChronicleProgress,RoomId} from './save.ts';
import {chronicleRoomArrival,createChronicle,maxChronicleHealth,setChronicleView,type Game} from './simulation.ts';
import {ROOMS} from './world.ts';
export function nearbyMirror(g:Game){
 if(!g.player.grounded||g.player.hearts<=0||g.player.gravity<0)return;
 return MIRROR_POSTS.find(m=>m.room===g.progress.room&&g.progress[m.flag]&&Math.abs(g.player.x-m.x)<=27&&Math.abs(g.player.y-m.y)<=12);
}
export function wakeMirror(g:Game){
 const m=nearbyMirror(g);if(!m||g.progress.mirrorPosts?.includes(m.id))return false;
 g.progress.mirrorPosts=[...(g.progress.mirrorPosts??[]),m.id];g.saveNeeded=true;return true;
}
export function mirrorDestinations(g:Game){
 const from=nearbyMirror(g);if(!from||!g.progress.mirrorPosts?.includes(from.id))return [];
 return MIRROR_POSTS.filter(m=>m.id!==from.id&&g.progress.mirrorPosts?.includes(m.id)&&g.progress[m.flag]&&g.progress.visited.includes(m.room));
}
export function travelMirror(g:Game,id:MirrorId):boolean{
 const dest=mirrorDestinations(g).find(d=>d.id===id);if(!dest)return false;
 const next=createChronicle({...g.progress,room:dest.room,roomLesson:chronicleRoomArrival(g,dest.room)},g.viewWidth,g.lessonsEnabled);
 // Land by the registered post, not in the unknown or across an ability gate. Travel is not a heal.
 next.player.x=dest.x;next.player.y=dest.y;next.player.hearts=g.player.hearts;next.player.face=g.player.face;
 next.combat.mp=g.combat.mp;next.combat.cooldown=g.combat.cooldown;next.combat.regen=g.combat.regen;
 next.player.invulnerable=Math.max(12,g.player.invulnerable);setChronicleView(next,g.viewWidth);
 Object.assign(g,next,{tick:g.tick,saveNeeded:true});return true;
}
export function supplyMirror(g:Game):boolean{
 const m=nearbyMirror(g);if(!m||!g.progress.mirrorPosts?.includes(m.id))return false;
 if(m.supply==='hearts'){const cap=maxChronicleHealth(g.progress);if(g.player.hearts>=cap)return false;g.player.hearts=cap;}
 else if(m.supply==='magic'){if(g.combat.mp>=g.combat.maxMp)return false;g.combat.mp=g.combat.maxMp;}
 else{const kit=g.progress.surveyKit;if(!kit?.calibrated||kit.reserve>=kit.opened.length)return false;kit.reserve=kit.opened.length;}
 g.saveNeeded=true;return true;
}
export function filedChart(p:ChronicleProgress,id:MirrorId){
 const m=mirrorById(id);if(!p.mirrorPosts?.includes(id)||!p[m.flag])return null;
 const rooms:RoomId[]=m.rooms.filter(room=>p.visited.includes(room));
 const edges=rooms.flatMap((room,i)=>ROOMS[room].passages.filter(e=>rooms.indexOf(e.to)>i&&p.discovered.includes(e.link)).map(e=>({from:room,to:e.to,link:e.link})));
 return {rooms,edges,post:m.room};
}
