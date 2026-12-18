import type {LanguageMode} from '../../types';
import {assetUrl} from '../../utils/assetPaths';
import {DUNGEONS2_HERO_IDS,dungeons2Profile,dungeons2Name,isDungeons2Hero} from './dungeons2Guests';
import {combatProfile, CHRONICLE_TECHNIQUES} from './chronicleCombat';
import type {HeroId} from './save';
import './crossoverRoster.css';

const legacyNames={
  ronin:['反逆の高校生','はんぎゃくの こうこうせい','Rebellious High Schooler'],
  akari:['星宮 あかり','ほしみや あかり','Akari Hoshimiya'],
  ren:['朝霧 蓮','あさぎり れん','Ren Asagiri'],
} as const;
export function partyPortrait(id:HeroId){
  return assetUrl(isDungeons2Hero(id)?dungeons2Profile(id).portrait:
    id==='ren'?'sprites/lantern-war/dialogue-normalized/magic-ren.webp':
    id==='akari'?'sprites/lantern-war/dialogue-normalized/magic-akari.webp':'sprites/high-school/characters/0.webp');
}
export function CrossoverRoster({hero,renJoined,language,onSelect,onClose}:{hero:HeroId;renJoined:boolean;language:LanguageMode;onSelect:(id:HeroId)=>void;onClose:()=>void}){
  const i=language==='ENGLISH'?2:language==='HIRAGANA'?1:0;
  const pick=(a:string,b:string,c:string)=>[a,b,c][i];
  const title=pick('仲間を選ぶ','なかまを えらぶ','Choose a party member');
  const original:HeroId[]=renJoined?['ronin','akari','ren']:['ronin','akari'];
  const list=(ids:readonly HeroId[])=>ids.map(id=>{
    const crossover=isDungeons2Hero(id),profile=combatProfile(id);
    const name=crossover?dungeons2Name(id)[i]:legacyNames[id][i];
    return <button key={id} type="button" data-chronicle-pick={id} aria-pressed={id===hero}
      onClick={()=>onSelect(id)} title={CHRONICLE_TECHNIQUES[profile.finisher].label[i]}>
      <img src={partyPortrait(id)} alt="" loading="lazy"/><span><strong>{name}</strong>
        <small>{profile.label[i]}</small></span>
    </button>;
  });
  return <section className="rc-crossover-roster" role="dialog" aria-modal="true" aria-label={title} data-gamepad-modal>
    <div className="rc-crossover-card">
      <header><h2>{title}</h2><button type="button" onClick={onClose} autoFocus data-gamepad-autofocus data-gamepad-back>{pick('閉じる','とじる','Close')}</button></header>
      <section><h3>RE:CHRONICLE</h3><div className="rc-party-grid">{list(original)}</div></section>
      <section><h3>DUNGEONS 2</h3><div className="rc-party-grid">{list(DUNGEONS2_HERO_IDS)}</div></section>
    </div>
  </section>;
}
