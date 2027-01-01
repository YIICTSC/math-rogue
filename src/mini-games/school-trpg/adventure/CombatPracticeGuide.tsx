import type {Action,Adventure} from './state';
import type {Floor} from './world';
import {neighbor} from './world';
import type {Local} from './ui';
import type {Text} from './content';
import {canTacticalStep,tacticalStepCost,actionPosition,spearDraw,tacticalLeap,tacticalIgnition,tacticalCooling,tacticalBinding,tacticalScreen,tacticalBreach,borrowedCreature} from './fieldTactics';
import {canCombatMove,spellSeal} from './delve';
import {learnedPreparations,preparationReady} from './combatDiscipline';
import {partySupport,partyRepositionChoices,partyTonic,TONIC_GOODS} from './partyTactics';
const ADVANCED=['spear-draw','party-tonic','spell-seal','tactical-breach','tactical-leap','tactical-ignite','tactical-cool','tactical-bind','tactical-screen'] as const;
type AdvancedGoal=typeof ADVANCED[number];
export type PracticeGoal='step'|'guard'|'attack'|'prep'|'support'|AdvancedGoal;
const lessons:Record<AdvancedGoal,Text>={
 'spear-draw':['リング → 術技 → 槍の引き寄せ。着地と床の危険を確認。','Ring → Skills → Spear draw. Check landing and terrain risk.','リング → わざ → やりの ひきよせ。ゆかを みよう。'],
 'party-tonic':['リング → 仲間 → 回復薬。回復量・在庫を確認。','Ring → Party → Tonic. Check HP gain and inventory.','リング → なかま → かいふくやく。かいふくと のこりを みよう。'],
 'spell-seal':['リング → 術技 → 術式封じ。予告の種類を確認。','Ring → Skills → Spell seal. Check the telegraphed spell.','リング → わざ → じゅつしきふうじ。よこくを みよう。'],
 'tactical-breach':['戦術情報 → 石ほぐし・開削。光る内壁を選択。敵も通れる。','Tactical preview → Stonebinding breach. Pick a marked wall; foes can pass too.','せんじゅつ → いしほぐし。ひかる かべを えらぶ。てきも とおる。'],
 'tactical-leap':['戦術情報 → 跳び越え。着地と移動力を確認。','Tactical preview → Leap. Check landing and move points.','せんじゅつ → とびこえ。ちゃくちと いどうを みよう。'],
 'tactical-ignite':['戦術情報 → 点火。油膜と味方の範囲を確認。','Tactical preview → Ignite. Check oil and friendly area.','せんじゅつ → てんか。あぶらと なかまを みよう。'],
 'tactical-cool':['戦術情報 → 消火・冷却。範囲と4時間の効果を確認。','Tactical preview → Cool. Check area and four-hour duration.','せんじゅつ → ひを けす。はんいと4じかんを みよう。'],
 'tactical-bind':['戦術情報 → 樹脂で足止め。接近を阻止、攻撃は止まらない。','Tactical preview → Binding resin. Blocks approach, not attacks.','せんじゅつ → じゅし。ちかづくのを とめる。こうげきは べつ。'],
 'tactical-screen':['戦術情報 → 蒸気の遮蔽。回避+2の場所を確認。','Tactical preview → Steam cover. Check the +2 cover tile.','せんじゅつ → ゆげ。かいひ+2の ばしょを みよう。'],
};
export function availableAdvanced(s:Adventure,target:number,floor:Floor):AdvancedGoal[]{
 const b=s.delve?.encounter;
 if(!b||b.tactics?.movement===undefined||borrowedCreature(b)>=0||s.hp<=0)return [];
 const pos=actionPosition(s),adj=[0,1,2,3].map(i=>neighbor(pos,i));
 const nearby=[...floor.open];
 const ready:Record<AdvancedGoal,boolean>={
  'spear-draw':!!spearDraw(s,target,floor)?.ready,
  'party-tonic':(b.allies??[]).some(a=>TONIC_GOODS.some(g=>partyTonic(s,a.id,g,floor)?.ready)),
  'spell-seal':!!spellSeal(s,target,floor)?.ready,
  'tactical-breach':adj.some(c=>tacticalBreach(s,c,floor)?.ready),
  'tactical-leap':[0,1,2,3].some(i=>!!tacticalLeap(s,neighbor(neighbor(pos,i),i),floor)),
  'tactical-ignite':nearby.some(c=>tacticalIgnition(s,c,floor)?.ready),
  'tactical-cool':nearby.some(c=>tacticalCooling(s,c,floor)?.ready),
  'tactical-bind':nearby.some(c=>tacticalBinding(s,c,floor)?.ready),
  'tactical-screen':nearby.some(c=>tacticalScreen(s,c,floor)?.ready),
 };
 return ADVANCED.filter(id=>ready[id]);
}
export function practiceAction(action:Action):PracticeGoal|undefined{
  if((ADVANCED as readonly string[]).includes(action.type))return action.type as AdvancedGoal;
  if(action.type==='tactical-step')return 'step';
  if(action.type==='combat-preparation')return 'prep';
  if(action.type==='party-support'||action.type==='party-reposition')return 'support';
  if(action.type==='combat'){
    if(action.move==='guard')return 'guard';
    if(['strike','spark','heavy','quick'].includes(action.move))return 'attack';
  }
}
export function CombatPracticeGuide({s,t,floor,target,goals,close,advanced=false,busy=false}:{s:Adventure;t:Local;floor:Floor;target:number;goals:PracticeGoal[];close:()=>void;advanced?:boolean;busy?:boolean}){
 const b=s.delve!.encounter!;
 if(advanced){
  const achieved=ADVANCED.filter(id=>goals.includes(id)),available=busy?[]:availableAdvanced(s,target,floor).filter(id=>!goals.includes(id));
  const next=available[0];
  const message=next?lessons[next]:busy?['手番処理中。','Resolving turn.','てばん しょりちゅう。'] as Text:['今は新しい応用の条件がそろっていません。通常の戦いを続けましょう。','No new advanced option is ready. Continue regular combat.','いまは あたらしい わざを つかえない。ふつうに たたかおう。'] as Text;
  return <aside className="sa-combat-practice" data-advanced-practice data-advanced-ready={next??'none'} data-advanced-completed={achieved.join(',')} role="status">
   <div><b>{t(['応用実践','Advanced practice','おうよう れんしゅう'])} · {achieved.length} {t(['達成','practiced','できた'])}</b><span>{t(message)}</span></div>
   <button type="button" aria-label={t(['練習ガイドを閉じる','Dismiss practice guide','ガイドを とじる'])} onClick={close}>×</button>
  </aside>;
 }
 const stepCosts=[0,1,2,3].map(d=>neighbor(actionPosition(s),d)).filter(c=>canTacticalStep(s,c,floor)).map(c=>tacticalStepCost(s,c));
 const moveAvailable=stepCosts.length>0;
 const attackAvailable=canCombatMove(s,'strike',target,floor)||canCombatMove(s,'spark',target,floor);
 const done=goals.includes('step')&&goals.includes('guard')&&goals.includes('attack');
 let hint:Text;
 let next='done';
 if(done)hint=['基礎練習クリア！戦闘の技・メニューで応用も試せます。','Basics complete! Try techniques and battle options for advanced tactics.','きほん クリア！ わざや メニューで おうようへ。'];
 else if(!goals.includes('step')&&moveAvailable){next='step';hint=b.tactics?.movement===undefined?['光る隣のマスへ移動（1手番）。','Move to a highlighted nearby tile (one turn).','ひかる となりの マスへ いどう（1てばん）。']:stepCosts.includes(2)?['移動力を確認：敵から離れるマスは2。光るマスへ移動。','Check move points: leaving reach costs 2. Move to a highlighted tile.','いどうりょくを みよう。てきから はなれると2。ひかる マスへ。']:['光るマスへ移動（移動力1）。主行動はまだ使えます。','Move to a highlighted tile (1 point). Main action remains.','ひかる マスへ（いどう1）。まだ こうどうできる。'];}
 else if(!goals.includes('guard')){next='guard';hint=['防御を選び、集中を回復して次の手番へ。','Guard to recover Focus and advance the turn.','ぼうぎょで しゅうちゅうを かいふくし、つぎの てばんへ。'];}
 else if(!goals.includes('attack')){next='attack';hint=attackAvailable?['敵を選び、通常攻撃か星灯を使おう。','Choose a foe and use Strike or Spell.','てきを えらび、こうげきか ほしあかりを つかおう。']:['攻撃が届きません。光る隣のマスへ移動するか防御。','Attack is out of reach. Move to a highlighted tile or guard.','こうげきが とどかない。ひかる マスへ いどうか ぼうぎょ。'];}
 else {next='step';hint=['移動できるマスができたら練習しよう。防御で次の手番へ。','Practice moving when a tile becomes available; guard to advance.','いどうできる マスが できたら れんしゅう。ぼうぎょで つぎへ。'];}
 const prepReady=learnedPreparations(s).some(id=>preparationReady(s,id,target,floor));
 const allyReady=(b.allies??[]).some(a=>partySupport(s,a.id,target,floor)?.ready||partyRepositionChoices(s,a.id,floor).length>0);
 if(done&&!goals.includes('prep')&&prepReady)hint=['基礎クリア！戦闘の技から補助行動にも挑戦。','Basics complete! Try a preparation in Combat techniques.','きほん クリア！ わざから ほじょにも ちょうせん。'];
 else if(done&&!goals.includes('support')&&allyReady)hint=['基礎クリア！戦闘メニューから仲間に支援を依頼しよう。','Basics complete! Try an ally order in Battle options.','きほん クリア！ メニューで なかまに しじしよう。'];
 const count=['step','guard','attack'].filter(g=>goals.includes(g as PracticeGoal)).length;
 return <aside className="sa-combat-practice" data-practice-next={next} data-practice-count={count} data-practice-prep={goals.includes('prep')||undefined} data-practice-support={goals.includes('support')||undefined} role="status">
 <div><b>{t(['戦闘練習','Battle practice','せんとう れんしゅう'])} {count}/3</b><span>{t(hint)}</span>{(goals.includes('prep')||goals.includes('support'))&&<small>{t(['応用成功','Advanced action practiced','おうよう せいこう'])}</small>}</div>
 <button type="button" aria-label={t(['練習ガイドを閉じる','Dismiss practice guide','ガイドを とじる'])} onClick={close}>×</button>
 </aside>;
}
