import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'ts',contents:`
export {startAdventure,defaultCharacter,awardExperience,xpGoal,maxHp,maxFocus,nextRandom,equipped} from '${dir}/state';
export {adventureTransition as play} from '${dir}/engine';
export {recordFor,foeIntent,canCombatMove} from '${dir}/delve';
export {fieldFloor,pathTo,pathsFrom,terrainAt} from '${dir}/frontierWorld';
export {neighbor,floorKey} from '${dir}/world';
export {saveAdventure,loadAdventures} from '${dir}/save';
export {DISCIPLINES,validCombatDiscipline,unchosenDisciplines,hasDiscipline,preparationReady,masteryCheckBonus,weaponInsightReady,weaponInsightPower} from '${dir}/combatDiscipline';
export {weaponRank,loadoutTechniques,TECHNIQUE_IDS} from '${dir}/battleTechniques';
export {WEAPONS,FOES} from '${dir}/content';
`},bundle:true,write:false,platform:'node',resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],format:'esm',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}'}});
const M=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const {play,startAdventure,defaultCharacter,awardExperience,xpGoal,maxHp,maxFocus,nextRandom,recordFor,fieldFloor,pathTo,pathsFrom,neighbor,floorKey,saveAdventure,loadAdventures,DISCIPLINES,validCombatDiscipline,unchosenDisciplines,hasDiscipline,preparationReady,masteryCheckBonus,weaponInsightReady,weaponInsightPower,weaponRank,loadoutTechniques,WEAPONS,FOES,foeIntent}=M;
const store=new Map();globalThis.window={localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
let accepted=0,rejected=0,roundTrips=0;
const accept=(s,a,events=[])=>{const n=play(s,{revision:s.revision,...a},events);assert.notEqual(n,s,JSON.stringify(a));accepted++;return n;};
const deny=(s,a)=>{assert.equal(play(s,{revision:s.revision,...a}),s,JSON.stringify(a));rejected++;};
const save=s=>{store.clear();assert.equal(saveAdventure(s,null),'saved');assert.deepEqual(loadAdventures()[0],s);roundTrips++;};
const rngFor=face=>{for(let rng=0;rng<100000;rng++)if(1+nextRandom({rng},20)===face)return rng;throw Error('face')};
const make=(weapon='sabre',level=6,manual=true)=>{
 let s=startAdventure({...defaultCharacter(),name:'Proof',deathRule:'return-town',fieldRules:{weather:false,tactical:manual,safeWalk:true}},'discipline-model');
 for(let i=1;i<level;i++)awardExperience(s,xpGoal(s.level));
 s.gear[0].weapon=weapon;s.focus=maxFocus(s);s.hp=maxHp(s);return s;
};
function encounter(s) {
 const n=accept(s,{type:'enter'}),f=fieldFloor(n),r=recordFor(n,1),target=Number(Object.keys(f.features).find(c=>f.features[c]==='pack'));
 r.cleared=Object.keys(f.features).map(Number).filter(c=>c!==target);
 let b=n;for(const cell of pathTo(pathsFrom(n.delve.cell,c=>f.open.has(c)),n.delve.cell,target)){b.delve.light=14;b.delve.threat=0;b=accept(b,{type:'move',direction:'forward',target:cell});}
 assert.equal(b.delve.cell,target);
 b=accept(b,{type:'feature',verb:'confront'});assert(b.delve.encounter);
 const e=b.delve.encounter;
 // Legal prepared melee fixture: use walkable free neighboring tile. Enemy strength is
 // raised only to ensure the model can inspect round two after its first hit.
 const open=[0,1,2,3].map(d=>neighbor(b.delve.cell,d)).filter(c=>f.open.has(c));
 if(e.tactics){assert(open.length);const others=e.tactics.cells.slice(1);const near=open.find(c=>!others.includes(c))??open[0];const at=others.indexOf(near);if(at>=0)e.tactics.cells[at+1]=e.tactics.cells[0];e.tactics.cells[0]=near;}
 e.enemies.forEach((a,i)=>{if(i===0){a.hp=120;a.max=120;a.power=1;}else a.hp=0;});b.focus=maxFocus(b);b.hp=maxHp(b);b.rng=rngFor(20);return b;
}
for(const a of ['readyGuard','readyAim'])for(const pass of ['weaponPrecision','weaponArt'])for(const z of ['readyExpose','readyCounter']){
 let s=make('sabre',1);assert.deepEqual(unchosenDisciplines(s),[]);deny(s,{type:'combat-discipline',id:a});
 awardExperience(s,xpGoal(1));assert.equal(s.level,2);assert.deepEqual(unchosenDisciplines(s),[2]);const before={time:s.time,xp:s.xp,talent:s.talent,gold:s.gold};
 s=accept(s,{type:'combat-discipline',id:a});assert.deepEqual({time:s.time,xp:s.xp,talent:s.talent,gold:s.gold},before);deny(s,{type:'combat-discipline',id: a==='readyGuard'?'readyAim':'readyGuard'});
 deny(s,{type:'combat-discipline',id:pass});while(s.level<4)awardExperience(s,xpGoal(s.level));
 s=accept(s,{type:'combat-discipline',id:pass});while(s.level<6)awardExperience(s,xpGoal(s.level));
 deny(s,{type:'combat-discipline',id:z,revision:s.revision-1});s=accept(s,{type:'combat-discipline',id:z});
 assert.deepEqual(unchosenDisciplines(s),[]);assert(validCombatDiscipline(s));save(s);
 const b=encounter(s),prior=structuredClone(b),events=[];
 assert(preparationReady(b,a,0));deny(b,{type:'combat-discipline',id:a});deny(b,{type:'combat-preparation',id:a,target:0,revision:b.revision-1});
 const prep=accept(b,{type:'combat-preparation',id:a,target:0},events);
 assert.equal(prep.time,prior.time);assert.equal(prep.rng,prior.rng);assert.equal(prep.hp,prior.hp);assert.equal(prep.focus,prior.focus-2);assert.equal(prep.delve.encounter.turn,prior.delve.encounter.turn);
 assert.equal(prep.delve.encounter.preparedTurn,prior.delve.encounter.turn);assert.equal(events.length,1);assert.equal(events[0].outcome,'power');
 assert.equal(a==='readyGuard'?prep.delve.encounter.guard:prep.delve.encounter.tactics.aim,a==='readyGuard'?true:0);save(prep);
 deny(prep,{type:'combat-preparation',id:a,target:0});deny(prep,{type:'combat-preparation',id:z,target:0});
 const next=accept(prep,{type:'combat',move:'strike',target:0});if(a==='readyAim'){const plain=accept(b,{type:'combat',move:'strike',target:0});assert.equal(next.journal.find(j=>j.check).check.bonus,plain.journal.find(j=>j.check).check.bonus+3);}assert(next.delve?.encounter);assert.equal(next.delve.encounter.turn,prior.delve.encounter.turn+1);assert.equal(next.delve.encounter.preparedTurn,undefined);assert.equal(next.delve.encounter.guard,false);
 if(z==='readyExpose'){next.delve.encounter.enemies[0].known=false;delete next.delve.encounter.enemies[0].markedUntil;}
 next.focus=maxFocus(next);assert(preparationReady(next,z,0));
 const later=accept(next,{type:'combat-preparation',id:z,target:0});assert.equal(later.focus,next.focus-3);assert.equal(later.time,next.time);assert.equal(z==='readyExpose'?later.delve.encounter.enemies[0].known:later.delve.encounter.riposte,true);save(later);
 if(z==='readyCounter'){
   // A non-attacking main action keeps the foe alive. Its strike triggers an
   // actual original riposte event, not only the stored preparation flag.
   const reaction=structuredClone(later);const foe=reaction.delve.encounter.enemies[0];
   for(let turn=1;turn<=12;turn++){if(foeIntent({...reaction.delve.encounter,turn},foe)==='strike'){reaction.delve.encounter.turn=turn;reaction.delve.encounter.preparedTurn=turn;break;}}
   foe.stagger=false;reaction.rng=rngFor(20);
   const counterEvents=[];accept(reaction,{type:'combat',move:'study',target:0},counterEvents);
   assert(counterEvents.some(e=>e.art==='riposte'&&e.from.side==='hero'&&e.to.side==='foe'&&e.hp<0),'real one-hit counter emitted');
 }else{
   const marked=accept(later,{type:'combat',move:'strike',target:0});assert(marked.journal.some(j=>j.text[1].includes('The mark adds damage.')),'actual expose/mark bonus');
 }
 const poor=structuredClone(next);poor.focus=0;deny(poor,{type:'combat-preparation',id:z,target:0});
 const auto=encounter(make('sabre',6,false));auto.combatDiscipline=structuredClone(s.combatDiscipline);deny(auto,{type:'combat-preparation',id:a,target:0});assert.equal(masteryCheckBonus(auto,'strike'),0);
}
for(const weapon of Object.keys(WEAPONS)){
 const start=make(weapon);start.combatDiscipline={4:'weaponPrecision'};
 const b=encounter(start);
 for(const [uses,result] of [[0,0],[5,0],[6,1],[12,1],[18,2],[24,2],[30,3]]){b.weaponTraining[weapon]=uses;assert.equal(masteryCheckBonus(b,'strike'),result);assert.equal(masteryCheckBonus(b,'spark'),0);}
 b.weaponTraining[weapon]=18;
 const plain=structuredClone(b);delete plain.combatDiscipline;
 const normal=accept(plain,{type:'combat',move:'strike',target:0}),precise=accept(b,{type:'combat',move:'strike',target:0});
 const check=n=>n.journal.find(j=>j.check)?.check;
 assert.equal(check(precise).bonus,check(normal).bonus+2,weapon);
 assert.equal(precise.weaponTraining[weapon],19);
 const art=structuredClone(b);art.combatDiscipline={4:'weaponArt'};
 assert(weaponInsightReady(art,weapon,'strike'));assert(!weaponInsightReady(art,weapon,'heavy'));
 assert.equal(weaponInsightPower(art,weapon,'strike','wire'),weapon==='staff'?3:0);
 if(weapon==='hammer'){const e=art.delve.encounter.enemies[0];e.template=FOES.findIndex(f=>f.pattern.includes('brace')&&!f.warden);for(let turn=1;turn<=12;turn++)if(foeIntent({...art.delve.encounter,turn},e)==='brace'){art.delve.encounter.turn=turn;break;}}
 if(weapon==='wand'){const e=art.delve.encounter.enemies[0];const id=FOES.findIndex(f=>f.weak==='arcane'&&!f.warden);e.template=id;art.focus=Math.max(0,maxFocus(art)-4);}
 if(weapon==='staff'){const pos=art.delve.encounter.tactics.cells[0];art.frontier.alterations[floorKey(art.location,art.delve.floor)]={dug:[],patches:{[pos]:{terrain:'wire',until:null}}};}
 if(weapon==='bow'){const e=art.delve.encounter.enemies[0];e.template=FOES.findIndex(f=>f.weak!=='wind'&&!f.warden);e.known=false;}
 const trainedEvents=[];const trained=accept(art,{type:'combat',move:'strike',target:0},trainedEvents);
 if(weapon==='hammer'){
   const vanilla=structuredClone(art);delete vanilla.combatDiscipline;const vanillaEvents=[];accept(vanilla,{type:'combat',move:'strike',target:0},vanillaEvents);
   const heroHit=events=>events.find(e=>e.from.side==='hero'&&e.to.side==='foe'&&e.outcome==='hit').hp;
   assert.equal(heroHit(vanillaEvents)-heroHit(trainedEvents),3,'ignore actual brace damage reduction');
 }
 assert(trained.journal.some(j=>j.text[1].startsWith(WEAPONS[weapon].name[1]+': ')),weapon+' insight actually enacted');
 assert.equal(trained.weaponTraining[weapon],19);assert(loadoutTechniques(art).some(id=>M.TECHNIQUE_IDS.includes(id)));save(trained);
 art.weaponTraining[weapon]=17;assert(!weaponInsightReady(art,weapon,'strike'));
}
for(const mode of [true,'homestead']){
 const safeStart=startAdventure({...defaultCharacter(),name:'Tutorial proof'},'choice-safe-'+mode,mode);awardExperience(safeStart,xpGoal(1));
 const chosen=accept(safeStart,{type:'combat-discipline',id:'readyGuard'});assert.equal(chosen.time,safeStart.time);assert.equal(chosen.combatDiscipline[2],'readyGuard');save(chosen);
}
const old=make('sabre',1);assert(validCombatDiscipline(old));save(old);
for(const field of [null,[],{2:'readyCounter'},{4:'weaponPrecision'},{8:'readyGuard'},{2:'__proto__'}]){const invalid={...old,combatDiscipline:field};assert(!validCombatDiscipline(invalid));store.clear();assert.notEqual(saveAdventure(invalid,null),'saved');}
console.log('PASS combat disciplines: 8 independent level choices, 7 actual weapon effects/mastery checks, '+accepted+' transitions, '+rejected+' rejected actions, '+roundTrips+' exact save/load roundtrips; old auto/manual preserved.');
