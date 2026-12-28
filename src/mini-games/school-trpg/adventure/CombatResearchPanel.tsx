import {art} from './ui';
import {RESEARCH,RESEARCH_IDS,RESEARCH_TARGET} from './combatResearch';
import {FOES,creatureArt} from './content';
import type {Adventure} from './state';
import type {Text} from './content';
export function CombatResearchPanel({s,t}:{s:Adventure;t:(text:Text)=>string}){
 const battle=s.delve?.encounter;
 return <section className="sa-stack" data-combat-research>
 <h3>{t(['戦術研究','Tactical research','せんじゅつ けんきゅう'])}</h3>
 <small>{t(['異なる敵3種で達成すると、以後その行動で1戦に1度、集中＋1。勝利時のみ記録。','Master a drill against 3 different foes to restore 1 Focus once per battle. Only victories count.','ちがう てき3しゅで せいこうすると、1せんに1かい しゅうちゅう＋1。かちだけ きろく。'])}</small>
 {RESEARCH_IDS.map(id=>{const list=s.journey.combatResearch?.[id]??[],pending=battle?.research?.proof?.[id]??[];
 return <article key={id} className="sa-panel" style={{display:'grid',gap:5,padding:9,minWidth:0}} data-research-id={id} data-research-count={list.length} data-research-pending={pending.length}>
 <strong>{t(RESEARCH[id].name)} · {Math.min(list.length,RESEARCH_TARGET)}/{RESEARCH_TARGET}{list.length>=RESEARCH_TARGET?' ✓':''}</strong>
 <small>{t(RESEARCH[id].hint)} {pending.length>0&&t(['（今回達成）','(Done this battle)','（こんかい たっせい）'])}</small>
 {list.length>0&&<div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{list.slice(0,RESEARCH_TARGET).map(template=><img key={template} alt={t(FOES[template].name)} title={t(FOES[template].name)} src={art(creatureArt(FOES[template]))} style={{width:36,height:36,objectFit:'contain'}}/>)}</div>}
 </article>})}
 {battle?.research?.used&&<small>{t(['今回の集中回復を使用済み','Focus practice used this battle','こんかいは しゅうちゅう かいふくずみ'])}</small>}
 </section>
}
