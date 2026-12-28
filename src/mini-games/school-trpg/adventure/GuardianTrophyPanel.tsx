import React from 'react';
import { Award } from 'lucide-react';
import { BIOMES, BIOME_IDS, FOES, creatureArt, regionalWardenIndex } from './content';
import { RELICS } from './journeyContent';
import { GUARDIAN_TROPHIES } from './guardianTrophies';
import type { Adventure } from './state';
import { art, type Local, type Send } from './ui';

export function GuardianTrophyPanel({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const awards=s.journey.guardianTrophies??{},equipped=s.journey.guardianRelic??null;
 const owned=BIOME_IDS.filter(id=>awards[id]);
 const active=equipped?GUARDIAN_TROPHIES[equipped].name:s.journey.relic?RELICS[s.journey.relic].name:['なし','None','なし'] as const;
 return <section className="sa-panel sa-guardian-trophy-panel" data-guardian-trophies={owned.length}>
   <div className="sa-section-row"><h2><Award size={20}/>{t(['守護者の攻略印','Guardian proof seals','しゅごしゃの こうりゃくいん'])}</h2><b className="sa-gold">{owned.length}/{BIOME_IDS.length}</b></div>
   <p className="sa-hint">{t(['守護者の固有技に対抗し、同じ戦闘を勝利か和解で終えると、その地方の印を一度だけ獲得。地上で遠征の遺物と共通の1枠に装備します。','Counter a guardian’s signature and resolve that same encounter by victory or parley. Earn each regional seal once. In town, equip one seal or expedition relic in the shared slot.','しゅごしゃの わざに たいこうし、おなじ せんとうに かつか わかいする。いんは ちほうごとに いちどだけ。ちじょうで いぶつと どちらか ひとつ そうび。'])}</p>
   <p className="sa-guardian-trophy-slot" data-active-guardian-relic={equipped??'none'}>{t(['共通の遺物枠','Shared relic slot','いぶつの そうびわく'])}: <strong>{t(active)}</strong>{s.delve?' · '+t(['地上で変更','Change in town','ちじょうで へんこう']):''}</p>
   <div className="sa-collection-grid">{[...owned,...BIOME_IDS.filter(id=>!awards[id])].map(id=>{
     const template=regionalWardenIndex(id),foe=FOES[template],proof=awards[id],item=GUARDIAN_TROPHIES[id],worn=equipped===id;
     const encountered=proof||s.journey.bestiary[template]?.encounters;
     return <article key={id} className="sa-collection-card sa-guardian-trophy-card" data-guardian-trophy={id}
       data-guardian-trophy-owned={!!proof} data-equipped={worn||undefined}>
      {encountered?<img src={art(creatureArt(foe))} alt="" loading="lazy"/>:<span className="sa-unseen-creature" aria-hidden="true">?</span>}
      <span><strong>{t(item.name)}</strong><small>{t(BIOMES[id].name)} · {encountered?t(foe.name):t(['未遭遇の守護者','Unseen guardian','みそうぐうの しゅごしゃ'])}</small>
       <small>{t(item.effect)}</small>
       <small className="sa-guardian-trophy-result">{proof?t(proof.method==='fight'?['勝利で獲得','Earned by victory','かって かくとく']:['和解で獲得','Earned by parley','わかいで かくとく']):t(['同じ戦闘で攻略＋勝利・和解','Counter + resolve the same encounter','おなじ せんとうで こうりゃく＋かち・わかい'])}</small>
      </span>
      <button type="button" disabled={!proof||!!s.delve} aria-pressed={worn}
       aria-label={t(item.name)+' · '+t(worn?['外す','Unequip','はずす']:['装備する','Equip','そうびする'])}
       onClick={()=>send({type:'equip-guardian-relic',biome:worn?null:id})}>
       {worn?t(['外す','Unequip','はずす']):proof?t(['装備する','Equip','そうびする']):t(['未獲得','Locked','みかくとく'])}
      </button>
     </article>;
   })}</div>
 </section>;
}
