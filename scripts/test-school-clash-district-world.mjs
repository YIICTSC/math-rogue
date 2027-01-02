import assert from 'node:assert/strict';
import * as D from '../src/mini-games/school-clash/districtWorld.ts';
import * as R from '../src/mini-games/school-clash/schoolRpg.ts';
import {createStory,stepStory} from '../src/mini-games/school-clash/storyEngine.ts';
import {createRunRpg,makeRpgSide,settleRpgSide} from '../src/mini-games/school-clash/schoolRpgBattle.ts';
let rooms=0,spots=0,portals=0,assertions=0,cacheCount=0,restores=0;
const ck=(condition,msg)=>{assert.ok(condition,msg);assertions++;};
const key=(x,z)=>x+','+z;
function reachable(area,room,origin){const l=D.districtLayout(area,room),seen=new Set(),q=[];const ox=Math.round(origin.x/10)*10,oz=Math.round(origin.z/2)*2;const start=[ox,oz];ck(D.districtPassable(area,room,ox,oz),'spawn '+area);q.push(start);seen.add(key(...start));for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz]of [[10,0],[-10,0],[0,2],[0,-2]]){const a=x+dx,b=z+dz,k=key(a,b);if(!seen.has(k)&&D.districtPassable(area,room,a,b)){seen.add(k);q.push([a,b]);}}}for(const sp of l.spots){ck(q.some(([x,z])=>D.spotDistance({x,z,face:1,room},sp)<=65),area+':'+room+':'+sp.id);spots++;}return q;}
for(const area of R.RPG_AREAS){const d=D.DISTRICT_LAYOUTS[area.id];assert.equal(d.chapter,area.chapter);ck(d.width>=1100);reachable(area.id,'outside',{x:125,z:54});
 for(const p of d.spots.filter(s=>s.kind==='portal')){ck(R.RPG_LINKS.some(([a,b])=>a===area.id&&b===p.to||b===area.id&&a===p.to));ck(D.DISTRICT_LAYOUTS[p.to].spots.some(x=>x.kind==='portal'&&x.to===area.id));portals++;}
 if(d.inside){reachable(area.id,'inside',{x:125,z:54});rooms++;}
}
assert.equal(portals,R.RPG_LINKS.length*2);assert.equal(rooms,4);
const model=R.createSchoolRpg('story',42),d=R.getSchoolDistrict(model),p=D.getDistrictPosition(d,'club');ck(R.interactDistrict(model,'to-road',0)==='denied');ck(R.interactDistrict(model,'room',0)==='denied');const x=p.x;for(let i=0;i<40;i++)R.walkSchoolDistrict(model,1,0);ck(p.x>x+100);ck(d.distance>100);ck(D.districtPassable('club','outside',p.x,p.z));const runStart=p.x;for(let i=0;i<20;i++)R.walkSchoolDistrict(model,1,0,true);ck(p.x>runStart+110);
for(let i=0;i<500;i++)R.walkSchoolDistrict(model,-1,0,true);ck(p.x>=30);ck(D.districtPassable('club','outside',p.x,p.z));
// Physical position only; test all reachable spots and interaction reject/restore.
for(const a of R.RPG_AREAS){const s=R.createSchoolRpg('story',a.x);R.completeChapter(s,0);R.completeChapter(s,1);s.area=a.id;s.visited.push(a.id);const world=R.getSchoolDistrict(s);const layout=D.DISTRICT_LAYOUTS[a.id];const pos=D.getDistrictPosition(world,a.id);const q=reachable(a.id,'outside',pos);
 for(const sp of layout.spots.filter(p=>p.kind==='cache'||p.kind==='door'||p.kind==='portal')){s.area=a.id;pos.room='outside';const nearest=q.sort((x,y)=>D.spotDistance({x:x[0],z:x[1],face:1,room:'outside'},sp)-D.spotDistance({x:y[0],z:y[1],face:1,room:'outside'},sp))[0];pos.x=nearest[0];pos.z=nearest[1];if(sp.kind==='cache'){ck(R.interactDistrict(s,sp.id,a.chapter)==='cache');ck(R.interactDistrict(s,sp.id,a.chapter)==='denied');cacheCount++;}
 else if(sp.kind==='door'){ck(R.interactDistrict(s,sp.id,a.chapter)==='room');ck(pos.room==='inside');pos.x=100;pos.z=54;ck(R.interactDistrict(s,'door-out',a.chapter)==='room');ck(pos.room==='outside');}
 else{ck(R.interactDistrict(s,sp.id,a.chapter)==='travel');ck(s.area===sp.to);const arrived=D.getDistrictPosition(world,s.area);ck(D.districtPassable(s.area,arrived.room,arrived.x,arrived.z));}}
 ck(R.readSchoolRpg(JSON.stringify(s)));restores++;
}
// Genuine side encounter uses the physical position and then returns unchanged.
const main=createStory(0,1,0,true),r=createRunRpg(main);R.moveRpg(r,'road');const world=R.getSchoolDistrict(r),pos=D.getDistrictPosition(world,'road');pos.x=930;pos.z=58;assert.equal(R.districtEncounterContact(r).id,'street-challenger');ck(R.interactDistrict(r,'street-challenger',0,true)==='encounter');const side=makeRpgSide(main);ck(side.player.x===930);ck(side.player.z===.58);ck(side.stage===0);
for(let i=0;i<4500&&side.phase==='play';i++){const p=side.player,e=side.foes.find(f=>f.hp>0);if(!e){stepStory(side,{});continue;}const dx=e.x-p.x,dz=e.z-p.z;stepStory(side,{left:dx< -40,right:dx>40,up:dz<-.04,down:dz>.04,heavy:Math.abs(dx)<100&&Math.abs(dz)<.22});}
ck(side.phase==='clear'||side.phase==='win',side.phase);ck(settleRpgSide(main,side));ck(main.stage===0);ck(D.getDistrictPosition(world,'road').x===930);ck(!R.districtEncounterContact(r));ck(R.readSchoolRpg(JSON.stringify(r)));
const old=R.createSchoolRpg('story');ck(!old.district);assert.deepEqual(R.readSchoolRpg(JSON.stringify(old)),old);
console.log(JSON.stringify({assertions,areas:R.RPG_AREAS.length,rooms,portals,spots,cacheCount,restores,actualFieldEncounter:true,legacyExact:true}));
