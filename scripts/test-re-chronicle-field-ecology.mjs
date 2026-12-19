import assert from 'node:assert/strict';
import {ROOM_IDS,ROUTE_IDS,newChronicleProgress,writeChronicleSave,readChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {createChronicle,stepChronicle,neutralInput} from '../src/mini-games/re-chronicle/simulation.ts';
import {FIELD_SPECIES,strikeField,tickField} from '../src/mini-games/re-chronicle/fieldEncounter.ts';
import {grantFieldItem,equipFieldItem} from '../src/mini-games/re-chronicle/fieldEquipment.ts';
import {FORMS,ECO_FAMILY,ECO_FORMS,strikingElement,wardElement,fieldDefense,elementalImpact,restoreEco} from '../src/mini-games/re-chronicle/fieldEcology.ts';
import {restoreFolio} from '../src/mini-games/re-chronicle/chronicleFieldJournal.ts';
import {drawLocalForm} from '../src/mini-games/re-chronicle/renderFieldEcology.js';
const signatures=new Set();for(const k of FORMS){const parts=[];const put=(n)=>(...q)=>parts.push([n,...q]);assert(drawLocalForm(k,{poly:put('shape'),dot:put('dot'),line:put('line'),k:0,c:3,clock:0}));assert(parts.length>=5);signatures.add(JSON.stringify(parts))}assert.equal(signatures.size,4,'regional silhouettes cannot be palette swaps');
const db=new Map();globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
function arrive(room){const p=newChronicleProgress();for(const k in p)if(typeof p[k]==='boolean')p[k]=true;Object.assign(p,{room,visited:[...ROOM_IDS],discovered:[...ROUTE_IDS],forgeValves:3,relays:3,boundaryMirrors:3});return createChronicle(p,600)}
const configs=[['rimeLace','driftHollow'],['marbleHare','marbledStacks'],['lensCrab','crystalSwitchback'],['flyMask','flyLoft']];
for(const [form,room] of configs){
 const g=arrive(room),m=g.field.mobs.find(m=>m.form===form);assert(m,room+' uses its authored local creature');const y=m.y;
 assert(!g.progress.folio);Object.assign(g.player,{x:m.x-12,y:m.y});tickField(g,()=>{},()=>true,4);assert(!g.progress.folio,'cannot scan through geometry');
 tickField(g,()=>{},()=>false,4);assert.deepEqual(g.progress.folio.seenForms,[form]);assert.deepEqual(g.progress.folio.seen,[m.kind]);
 assert(writeChronicleSave(g.progress));assert.deepEqual(readChronicleSave().folio.seenForms,[form]);
 Object.assign(m,{phase:'tell',time:1,stagger:0,face:1});Object.assign(g.player,{x:m.x+65,y:m.baseY,invulnerable:200});
 tickField(g,()=>{},()=>false,4);assert.equal(m.phase,'strike');
 if(form==='rimeLace'){assert.equal(g.field.shots.length,1);assert.equal(g.field.shots[0].element,'stream');assert(Math.abs(Math.hypot(g.field.shots[0].vx,g.field.shots[0].vy)-1.65)<.001)}
 if(form==='marbleHare'){for(let i=0;i<17;i++)tickField(g,()=>{},()=>false,4);assert(m.baseY-m.y>63)}
 if(form==='flyMask'){Object.assign(m,{x:m.baseX,phase:'strike',time:20});for(let i=0;i<5;i++)tickField(g,()=>{},()=>false,4);assert.equal(m.x,m.baseX);m.time=8;tickField(g,()=>{},()=>false,4);assert(m.x>m.baseX+4)}
 if(form==='lensCrab'){m.time=1;tickField(g,()=>{},()=>false,4);assert.equal(m.time,74);assert.equal(m.phase,'tired')}
 assert(Math.abs(m.x-m.baseX)<=FIELD_SPECIES[m.kind].span&&m.baseY===y);
}
const f=arrive('court');assert.deepEqual(Object.keys(ECO_FAMILY).sort(),Object.keys(FIELD_SPECIES).sort());assert.equal(strikingElement(f.progress),'plain');
function trial(charm,kind,phase='idle',dir=-1,score){const g=arrive('resonanceGallery'),m=g.field.mobs.find(m=>m.kind===kind);
 grantFieldItem(g.progress,charm);assert(equipFieldItem(g.progress,'charm',charm));m.phase=phase;m.face=-1;
 const before=m.hp,sy=m.y-FIELD_SPECIES[m.kind].body*.52;assert(strikeField(g,m.x+dir*10,sy,m.x,sy,1,4,undefined,score));return [before-m.hp,g.field.reaction?.rating]}
assert.deepEqual(trial('reedSeal','kilnrook'),[3,1]);assert.deepEqual(trial('lanternSeed','kilnrook'),[1,-1]);
assert.deepEqual(trial('lanternSeed','bellback','tell',-1),[0,undefined],'front brace beats an affinity and cannot drop money');
// Fixed score damage and support tools must bypass charm multipliers.
assert.deepEqual(trial('reedSeal','kilnrook','idle',-1,{plain:true}),[1,undefined]);
let holds=0;
const lullaby={plain:true,effectOnly:true,onHit:()=>holds++};
assert.deepEqual(trial('reedSeal','kilnrook','idle',-1,lullaby),[0,undefined]);
assert.deepEqual(trial('lanternSeed','bellback','tell',-1,lullaby),[0,undefined]);
assert.equal(holds,1,'a braced shield blocks the lullaby');
const shielded=arrive('resonanceGallery'),ro=shielded.field.mobs.find(x=>x.kind==='kilnrook');grantFieldItem(shielded.progress,'ceramicCape');equipFieldItem(shielded.progress,'armor','ceramicCape');assert.equal(wardElement(shielded.progress),'gleam');
Object.assign(ro,{phase:'strike',time:30,stagger:0});Object.assign(shielded.player,{x:ro.x,y:ro.y,invulnerable:0});let contact=0;
tickField(shielded,(g,d,p)=>{contact=p;g.player.invulnerable=10},()=>false,4);assert.equal(contact,1);assert.equal(shielded.player.invulnerable,22);assert.deepEqual(fieldDefense({},'gleam',2),{power:2,extraGrace:0});
assert.deepEqual(restoreFolio({seen:['wisp','unknown','foldhare','wisp']}).seen,['wisp','foldhare']);
assert.deepEqual(restoreEco(['flyMask','unknown','rimeLace','flyMask']),['flyMask','rimeLace']);
assert.deepEqual(restoreEco(['bad','rimeLace','rimeLace']),['rimeLace']);assert.deepEqual(restoreFolio({seen:['wisp'],seenForms:['bad'],wins:{}}).seenForms,undefined);
const old=arrive('court');for(let i=0;i<5;i++)stepChronicle(old,neutralInput);assert.equal(old.progress.folio,undefined);assert.equal(old.progress.cleared,true);
console.log('PASS: four real local habitats, independent observed-only records, distinct tells/leap/rush/projectile, field elemental hits/wards, shields and save/reload.');
