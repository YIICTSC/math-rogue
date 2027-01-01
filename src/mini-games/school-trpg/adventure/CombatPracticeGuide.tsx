import type {Action,Adventure} from './state';
import type {Floor} from './world';
import {neighbor} from './world';
import type {Local} from './ui';
import type {Text} from './content';
import {canTacticalStep,tacticalStepCost,actionPosition} from './fieldTactics';
import {canCombatMove} from './delve';
import {learnedPreparations,preparationReady} from './combatDiscipline';
import {partySupport,partyRepositionChoices} from './partyTactics';
export type PracticeGoal='step'|'guard'|'attack'|'prep'|'support';
export function practiceAction(action:Action):PracticeGoal|undefined{
  if(action.type==='tactical-step')return 'step';
  if(action.type==='combat-preparation')return 'prep';
  if(action.type==='party-support'||action.type==='party-reposition')return 'support';
  if(action.type==='combat'){
    if(action.move==='guard')return 'guard';
    if(['strike','spark','heavy','quick'].includes(action.move))return 'attack';
  }
}
export function CombatPracticeGuide({s,t,floor,target,goals,close}:{s:Adventure;t:Local;floor:Floor;target:number;goals:PracticeGoal[];close:()=>void}){
 const b=s.delve!.encounter!;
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
