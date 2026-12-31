import React from 'react';
import { DISCIPLINES, DISCIPLINE_LEVELS, PREPARATIONS, WEAPON_INSIGHT, hasDiscipline, preparationReady, unchosenDisciplines, masteryCheckBonus, guardFocusBonus, resolveCheckBonus, type DisciplineId } from './combatDiscipline';
import { equipped, type Adventure } from './state';
import { weaponRank } from './battleTechniques';
import { WEAPONS } from './content';
import type { Floor } from './world';
import type { Local, Send } from './ui';

export function DisciplineLearning({s,t,send}:{s:Adventure;t:Local;send?:Send}) {
  const pending=unchosenDisciplines(s).length;
  const engaged=!!s.delve?.encounter;
  return <section className="sa-discipline" data-combat-discipline>
    <header><h3>{t(['戦術技能','Combat disciplines','せんじゅつ ぎのう'])}</h3><strong data-discipline-pending={pending}>{pending} {t(['選択可能','choices open','つ えらべる'])}</strong></header>
    <p>{t(['レベル2・4・6・8・10・12で各1つ選べます。習得後の変更はできません。手動戦闘向けの技能です。','Choose one at levels 2, 4, 6, 8, 10 and 12. Choices are permanent and designed for manual combat.','レベル2・4・6・8・10・12で ひとつずつ えらべる。あとで かえられない。しゅどう せんとうの ぎのう。'])}</p>
    {engaged&&pending>0&&<p>{t(['戦闘終了後に習得できます。','Learn after the encounter ends.','せんとうが おわったら おぼえられる。'])}</p>}
    {DISCIPLINE_LEVELS.map(level=><div key={level} className="sa-discipline-tier">
      <h4>Lv. {level}</h4>
      <div className="sa-discipline-pair">
        {(Object.keys(DISCIPLINES) as DisciplineId[]).filter(id=>DISCIPLINES[id].level===level).map(id=>{
          const skill=DISCIPLINES[id], selected=hasDiscipline(s,id), alternative=!!s.combatDiscipline?.[level]&&!selected;
          return <button key={id} type="button" data-discipline-learn={id} aria-pressed={selected} disabled={!send||engaged||s.level<level||!!s.combatDiscipline?.[level]}
            onClick={()=>send?.({type:'combat-discipline',id,revision:s.revision})}>
            <b>{t(skill.name)}</b>
            <span>{t(skill.hint)}</span>
            <small>{selected?t(['習得済み','Learned','おぼえた']):alternative?t(['別の技能を選択済み','Other choice learned','べつの ぎのうを おぼえた']):s.level<level?t(['未解放','Locked','まだ']):t(['習得する','Learn','おぼえる'])}</small>
          </button>;
        })}
      </div>
    </div>)}
    <h4>{t(['熟練R3からの武器の極意（技能選択時）','Weapon insights at rank 3 (with discipline)','ランク3からの ぶきの ごくい（ぎのうを えらんだ とき）'])}</h4>
    <div className="sa-discipline-weapon-list">{(Object.keys(WEAPONS) as (keyof typeof WEAPONS)[]).map(w=>
      <div key={w} data-discipline-weapon={w} data-equipped={equipped(s,'weapon')?.weapon===w}><b>{t(WEAPONS[w].name)} · R{weaponRank(s,w)}</b><span>{t(WEAPON_INSIGHT[w])}</span></div>
    )}</div>
  </section>;
}

export function BattlePreparationPanel({s,t,send,target,floor,busy,showLearning}:{s:Adventure;t:Local;send:Send;target:number;floor?:Floor;busy:boolean;showLearning:()=>void}) {
  const b=s.delve?.encounter,weapon=equipped(s,'weapon')?.weapon;
  if(!b?.tactics)return null;
  const available=b.preparedTurn!==b.turn, learned=PREPARATIONS.filter(id=>hasDiscipline(s,id)), pending=unchosenDisciplines(s).length;
  const accuracy=masteryCheckBonus(s,'strike'), insight=weapon&&hasDiscipline(s,'weaponArt')&&weaponRank(s,weapon)>=3;
  return <section className="sa-discipline sa-discipline-combat" data-combat-preparations data-preparation-available={available}>
    <header><h3>{t(['戦術補助','Tactical preparation','せんじゅつ ほじょ'])}</h3><strong>＋{available?'1':'0'}</strong></header>
    <p>{t(['1手番に1回、集中を払って主行動の前に使えます。敵はまだ行動しません。','Once per turn, spend Focus before the main action. Enemies do not act yet.','1ターンに1かい、しゅうちゅうを つかい しゅこうどうの まえに つかえる。てきは まだ うごかない。'])}</p>
    <div aria-live="polite" className="sa-discipline-status">{t(available?['補助行動が未使用','Preparation available','ほじょが つかえる']:['補助行動を使用済み・主行動を選択','Preparation spent • choose a main action','ほじょを つかった。しゅこうどうを えらぼう'])}</div>
    {learned.length>0?<div className="sa-discipline-pair">{learned.map(id=><button key={id} type="button" data-combat-preparation={id} disabled={busy||!preparationReady(s,id,target,floor)} onClick={()=>send({type:'combat-preparation',id,target,revision:s.revision})}>
      <b>{t(DISCIPLINES[id].name)} · {t(['集中','Focus','しゅうちゅう'])} {DISCIPLINES[id].cost}</b><span>{t(DISCIPLINES[id].hint)}</span></button>)}</div>:<p>{t(['レベル2から能力・戦闘技で習得できます。','Learn preparations in character techniques from level 2.','レベル2から のうりょく・せんとうわざで おぼえられる。'])}</p>}
    {weapon&&<div className="sa-discipline-weapon-current" data-current-mastery={weapon} data-current-rank={weaponRank(s,weapon)}>{t(WEAPONS[weapon].name)} · R{weaponRank(s,weapon)}
      {accuracy>0&&<span>{t(['武器攻撃判定','Weapon attack check','ぶきこうげき はんてい'])} +{accuracy}</span>}
      {insight&&<span>{t(WEAPON_INSIGHT[weapon])}</span>}
    </div>}
    {hasDiscipline(s,'guardMeditation')&&<p data-discipline-passive="guardMeditation">{t(DISCIPLINES.guardMeditation.name)} · {t(['防御時 集中回復','Guard Focus recovery','ぼうぎょで しゅうちゅうかいふく'])} +{guardFocusBonus(s)}</p>}
    {hasDiscipline(s,'criticalResolve')&&<p data-discipline-passive="criticalResolve">{t(DISCIPLINES.criticalResolve.name)} · {t(['攻撃判定','Attack check','こうげき はんてい'])} +{resolveCheckBonus(s)}</p>}
    {pending>0&&<button type="button" data-discipline-pending-link onClick={showLearning}>{t(['戦闘後に選べる技能','Skills to choose after battle','せんとうの あとに えらぶ ぎのう'])} · {pending}</button>}
  </section>;
}
