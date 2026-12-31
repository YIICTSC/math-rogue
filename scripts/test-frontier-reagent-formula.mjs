import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/src/mini-games/school-trpg/adventure',loader:'ts',contents:`
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {dailySurface} from './outdoor';
import {canCombatMove} from './delve';
import {validFormulas} from './spellFormula';
import {validFrontier} from './frontierState';
import {battleTiming} from './battleFeedback';
import {battleSoundPlan} from './BattleEffects';
const assert=(v,label)=>{if(!v)throw Error(label)};
const fresh=()=>startAdventure({...defaultCharacter(),name:'Scholar',calling:'scholar',fieldRules:{weather:false,tactical:false,safeWalk:true}},'formula-model');
const act=(s,id)=>play(s,{type:'field',operation:{kind:'formula',id}});
const valid=s=>validFrontier(s.frontier,s.time,()=>true,s.gear.map(g=>g.id),s.followers);
let a=fresh();
assert(valid(a)&&!a.frontier.formulas,'old records accepted');
assert(act(a,'brineGlyph')===a,'no proof/no materials');
assert(!validFormulas(null)&&!validFormulas([])&&!validFormulas({brineGlyph:1})&&!validFormulas({unknown:true})&&validFormulas({brineGlyph:true}),'strict shape');
// Model-only fixture isolates invalid states independently of the normal browser route.
a.journey.combatResearch={insight:[0]};a.frontier.liquids.brine=2;a.frontier.liquids.resin=2;a.goods.ore=1;a.goods.herb=1;a.inspiration=2;
for(const [id,fluid,good] of [['brineGlyph','brine','ore'],['resinGlyph','resin','herb']]){
 const poor=structuredClone(a);poor.goods[good]=0;assert(act(poor,id)===poor,'missing dry material');
 const dry=structuredClone(a);dry.frontier.liquids[fluid]=0;assert(act(dry,id)===dry,'missing liquid');
 const uninspired=structuredClone(a);uninspired.inspiration=0;assert(act(uninspired,id)===uninspired,'missing inspiration');
 const other=structuredClone(a);other.character.calling='vanguard';assert(act(other,id)===other,'not scholar');
 const old=JSON.stringify(a),b=act(a,id);assert(b!==a&&JSON.stringify(a)===old,'transaction');
 assert(b.frontier.formulas[id]&&b.goods[good]===a.goods[good]-1&&b.frontier.liquids[fluid]===a.frontier.liquids[fluid]-1&&b.inspiration===a.inspiration-1&&b.time===a.time+2&&valid(b),'actual exact payment');
 assert(act(b,id)===b,'research once');a=b;
}
const hunt=dailySurface(a),b=play(a,{type:'surface-encounter',cell:hunt.cell,event:false});assert(b.delve?.encounter,'natural combat model');
const fight=b.delve.encounter;fight.enemies[0].hp=fight.enemies[0].max=90;fight.enemies[0].known=true;
const move=(s,id,events)=>play(s,{type:'combat',move:id,target:0},events);
for(const [id,fluid,art] of [['brineGlyph','brine','arcane'],['resinGlyph','resin','snare']]){
 const noStock=structuredClone(b);noStock.frontier.liquids[fluid]=0;assert(move(noStock,id)===noStock,'cast needs stock');
 const unknown=structuredClone(b);unknown.delve.encounter.enemies[0].known=false;assert(move(unknown,id)===unknown,'cast needs study');
 const notLearned=structuredClone(b);delete notLearned.frontier.formulas[id];assert(move(notLearned,id)===notLearned,'cast needs formula');
 const noFocus=structuredClone(b);noFocus.focus=0;assert(move(noFocus,id)===noFocus,'cast needs focus');
 assert(canCombatMove(b,id,0),'legal cast');
 let witnessed=false;
 for(let seed=1;seed<100&&!witnessed;seed++){
  const ready=structuredClone(b),events=[];ready.rng=seed;
  const result=move(ready,id,events);
  assert(result!==ready&&result.frontier.liquids[fluid]===ready.frontier.liquids[fluid]-1&&result.revision===ready.revision+1,'legal attempt spends exact once');
  assert(move(result,id)===result,'no duplicate free cast');
  const expected=id==='resinGlyph'?'plant':'flash',soundPlan=battleSoundPlan({revision:result.revision,events,...battleTiming(events)});
  assert(soundPlan.filter(e=>e.kind==='attack'&&e.sound===expected&&events[e.index].from.side==='hero').length===1,'existing spell sound exactly once');
  if(!result.delve?.encounter)continue;
  if(id==='resinGlyph'){
   assert(result.delve.encounter.enemies[0].hp===ready.delve.encounter.enemies[0].hp,'bind without direct damage');
   witnessed=events.some(e=>e.art===art);
  }else witnessed=result.delve.encounter.enemies[0].markedUntil>=fight.turn+1&&events.some(e=>e.art===art);
 }
 assert(witnessed,id+' real effect');
}
assert(act(b,'brineGlyph')===b,'no research in battle');
console.log('PASS exact reagent study/cast payments, illegal casts, no duplicates, mark and bind real effects, exactly one original spell sound each, optional legacy shape');
`},bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
try{await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));}catch(error){console.error(error.message);process.exitCode=1;}
