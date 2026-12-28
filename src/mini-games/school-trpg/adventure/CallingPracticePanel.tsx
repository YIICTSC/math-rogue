import { techniqueFor } from './battleTechniques';
import { CALLING_PRACTICE_GOAL, callingPracticeCount, callingPracticeMastered, callingSignature } from './callingPractice';
import type { Adventure } from './state';
import type { Local } from './ui';

export function CallingPracticePanel({s,t,compact=false}:{s:Adventure;t:Local;compact?:boolean}) {
  const move=callingSignature(s), count=callingPracticeCount(s), mastered=callingPracticeMastered(s);
  const battle=s.delve?.encounter?.callingPractice;
  const technique=move&&techniqueFor(move);
  if(!technique)return null;
  const title=t(['職業の実践手帳','Calling practice journal','しょくぎょうの じっせんてちょう']);
  return <section className={compact?'sa-stack':'sa-panel sa-stack'} data-calling-practice-count={count}
    data-calling-practice-battle={battle??'none'} data-calling-signature={move}>
    <div className="sa-section-row">
      <strong>{title}</strong><b>{count}/{CALLING_PRACTICE_GOAL} {mastered&&t(['修了','Mastered','しゅうりょう'])}</b>
    </div>
    <progress aria-label={title} max={CALLING_PRACTICE_GOAL} value={count}/>
    {!compact&&<b>{t(['専用技：','Calling technique: ','せんようわざ：'])}{t(technique.name)}</b>}
    {!mastered&&<small>{t(technique.attack
      ? ['専用技を命中させ、撃退・交渉で戦闘を解決すると1実践。1戦につき1回。撤退や敗北では記録されない。',
        'Land your calling technique and resolve the encounter by victory or agreement for one credit. One per encounter; fleeing or losing does not count.',
        'せんようわざを あて、かつか こうしょうで せんとうを おえると1。1せんに1かい。にげる・まけると きろくされない。']
      : ['専用技を使い、撃退・交渉で戦闘を解決すると1実践。1戦につき1回。撤退や敗北では記録されない。',
        'Use your calling technique and resolve the encounter by victory or agreement for one credit. One per encounter; fleeing or losing does not count.',
        'せんようわざを つかい、かつか こうしょうで せんとうを おえると1。1せんに1かい。にげる・まけると きろくされない。'])}</small>}
    <small>{t(mastered
      ? ['実践修了：有効な専用技で連携＋1。1戦1回、連携4未満のときだけ。','Mastered: an effective calling technique builds +1 combo, once per encounter and only below combo 4.','しゅうりょう：せんようわざで れんけい＋1。1せん1かい、れんけい4みまんのときだけ。']
      : ['6回の振り返りで、有効な専用技が1戦1回だけ連携＋1（上限4）。','Reflect on six encounters to gain +1 combo from an effective calling technique once per encounter (cap 4).','6かい ふりかえると、せんようわざで 1せん1かい れんけい＋1（じょうげん4）。'])}</small>
    {battle==='performed'&&!mastered&&<b className="sa-gold">{t(['今回の実践済み。戦闘の解決で記録！','Practiced this encounter. Resolve it to earn credit!','こんかいは じっせんずみ。せんとうを おえると きろく！'])}</b>}
    {battle==='bonus'&&<small className="sa-gold">{t(['今回の連携ボーナスは発動済み','Combo bonus used this encounter','こんかいの れんけいボーナスは はつどうずみ'])}</small>}
  </section>;
}
