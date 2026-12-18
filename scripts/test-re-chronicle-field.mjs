import assert from 'node:assert/strict';
import {ROOM_IDS, CHRONICLE_SAVE_KEY, newChronicleProgress, writeChronicleSave, readChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {createChronicle,stepChronicle,neutralInput,ROOMS} from '../src/mini-games/re-chronicle/simulation.ts';
import {FIELD_ITEMS, getEquipmentStats,previewEquipment,equipFieldItem,getOwnedEquipment,grantFieldItem,restoreFieldGear} from '../src/mini-games/re-chronicle/fieldEquipment.ts';
import {FIELD_SPECIES,habitats,strikeField,tickField} from '../src/mini-games/re-chronicle/fieldEncounter.ts';
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const state=(room,extra={})=>({...newChronicleProgress(),room,visited:[...new Set(['hall',room])],...extra});
const run=(g,n,inputs={})=>{for(let i=0;i<n;i++)stepChronicle(g,{...neutralInput,...inputs});};
const seen=new Set();let placements=0;
for(const room of ROOM_IDS){const r=ROOMS[room],hs=habitats(state(room,{archiveMemory:true}),r);
 for(const h of hs){placements++;seen.add(h.kind);
 const span=FIELD_SPECIES[h.kind].span;
 const surfaces=[...(r.floorSegments??[[0,r.width]]).map(([x,w])=>[x,r.floor,w]),...r.platforms,...(r.oneWayPlatforms??[])];
 assert(surfaces.some(([x,y,w])=>y===h.y&&x<=h.x-span&&x+w>=h.x+span),h.id+' unsupported patrol or drop');
 for(const point of [r.save,...r.passages.map(p=>p.at)])assert(Math.hypot(h.x-point.x,h.y-point.y)>95,h.id+' blocks a checkpoint or doorway');
 }}
assert.equal(seen.size,6);assert(placements>=11);
const g=createChronicle(newChronicleProgress());run(g,321,{direction:1});assert.equal(g.progress.room,'hall');
while(g.player.x<1154)run(g,1,{direction:1});run(g,1,{interact:true});assert.equal(g.progress.room,'court');
// A stationary target beyond the old blade reach takes one hit per swing.
for(const face of [-1,1])for(const distance of [75,110]){
 const trial=createChronicle(state('court'));
 const target=trial.field.mobs[0], hp=target.hp;
 Object.assign(trial.player,{x:target.x-face*distance,y:target.y,face,attack:15});
 run(trial,2);
 assert.equal(target.hp,hp-Number(distance===75));
}
const m=g.field.mobs[0];Object.assign(g.player,{x:405,y:208,face:1});
for(let i=0;i<190&&m.hp;i++)stepChronicle(g,{...neutralInput,attack:i%23===0});assert.equal(m.hp,0);
const drop=g.field.drops[0];assert.equal(drop.id,'folioVest');assert.equal(g.progress.fieldGear.owned.length,0);
Object.assign(g.player,{x:drop.x,y:drop.y});run(g,18);assert.equal(getOwnedEquipment(g.progress,'armor')[0].id,'folioVest');
assert.deepEqual(previewEquipment(g.progress,'armor','folioVest'),{attack:1,defense:1});assert.deepEqual(getEquipmentStats(g.progress),{attack:1,defense:0});
assert(!equipFieldItem(g.progress,'weapon','folioVest'));assert(!equipFieldItem(g.progress,'weapon','quillNib'));
assert(equipFieldItem(g.progress,'armor','folioVest'));writeChronicleSave(g.progress);const resumed=readChronicleSave();assert(resumed);assert.equal(getEquipmentStats(resumed).defense,1);
const g2=createChronicle(resumed),m2=g2.field.mobs[0];assert.equal(m2.hp,3);assert(strikeField(g2,m2.x,m2.y-10,m2.x,m2.y-10,9));assert.equal(g2.field.drops[0].id,'berry');
const snap=JSON.parse(storage.get(CHRONICLE_SAVE_KEY));delete snap.fieldGear;storage.set(CHRONICLE_SAVE_KEY,JSON.stringify(snap));assert.deepEqual(getEquipmentStats(readChronicleSave()),{attack:1,defense:0});
assert.deepEqual(restoreFieldGear({owned:['bogus','folioVest','folioVest'],equipped:{weapon:'folioVest',charm:'unknown'}}),{owned:['folioVest'],equipped:{weapon:null,armor:null,charm:null}});
assert.equal(new Set(FIELD_ITEMS.map(i=>i.id)).size,seen.size);
for(const hero of ['ronin','akari','ren']){
 const b=createChronicle(state('resonanceWalk',{hero,akariJoined:true,renJoined:true})), t=b.field.mobs[0];
 Object.assign(b.player,{x:t.x-30,y:t.y});let hp=t.hp;
 for(let i=0;i<24&&hp===t.hp;i++)stepChronicle(b,{...neutralInput,attack:i===0});assert(t.hp<hp,hero+' basic attack');
}
for(const kind of seen){const room=ROOM_IDS.find(id=>habitats(state(id,{archiveMemory:true}),ROOMS[id]).some(h=>h.kind===kind));
 const b=createChronicle(state(room,{archiveMemory:true})),m=b.field.mobs.find(t=>t.kind===kind);
 const phases=new Set(),out=[];Object.assign(b.player,{x:m.baseX-8,y:m.baseY});
 for(let i=0;i<185;i++){tickField(b,(g,d,strength)=>out.push(strength??1),()=>false,5);phases.add(m.phase);}
 assert(phases.has('tell')&&phases.has('strike')&&phases.has('tired'),kind+' missed telegraph/strike/recovery');
}
const a=createChronicle(state('resonanceWalk'));let foe=a.field.mobs[0];
grantFieldItem(a.progress,'tuningPin');assert(equipFieldItem(a.progress,'weapon','tuningPin'));
strikeField(a,foe.x,foe.y-12,foe.x,foe.y-12,1);assert.equal(foe.hp,0);
console.log('PASS: '+placements+' anchored encounters • 6 species and signatures • normal court entry & battle • 3 heroes • pickup/equip/persistence/respawn/migration.');

