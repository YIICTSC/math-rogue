import React from 'react';
import {assetUrl} from '../../utils/assetPaths';
import {trans} from '../../utils/textUtils';
import type {LanguageMode} from '../../types';
import {isMahjongHero,MAHJONG_HEROES,type MahjongHero} from './mahjongVoices';

const copy=(lang:LanguageMode,ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;
export function mahjongHeroName(hero:MahjongHero,lang:LanguageMode):string{
 const person=MAHJONG_HEROES.find(p=>p.id===hero)!;
 const english=hero.replace(/^(high-school|magic)-/,'').replace(/\b[a-z]/g,c=>c.toUpperCase());
 return lang==='ENGLISH'?english:trans(person.name,lang);
}
export function MahjongHeroPortrait({hero}:{hero:MahjongHero}){
 return <span className="mj-protagonist-portrait" aria-hidden="true" style={{backgroundImage:`url("${assetUrl(`sprites/after-school-poker/portraits/${hero}.webp`)}")`}}/>;
}
export function MahjongHeroSetup({hero,lang,onSelect,saved}:{hero:MahjongHero;lang:LanguageMode;onSelect:(hero:MahjongHero)=>void;saved:boolean}){
 return <section className="mj-protagonist-setup" data-mahjong-selected-hero={hero}>
  <MahjongHeroPortrait hero={hero}/>
  <div>
   <label htmlFor="mj-protagonist">{copy(lang,'対局の主人公','Your Mahjong character','たいきょくの しゅじんこう')}</label>
   <select id="mj-protagonist" value={hero} onChange={e=>{if(isMahjongHero(e.target.value))onSelect(e.target.value);}}>
    {(['high-school','magic'] as const).map(group=>
     <optgroup key={group} label={group==='magic'?copy(lang,'マジック編','Magic','まじっくへん'):copy(lang,'高校編','High school','こうこうへん')}>
      {MAHJONG_HEROES.map(p=>isMahjongHero(p.id)&&p.id.startsWith(group+'-')?<option key={p.id} value={p.id}>{mahjongHeroName(p.id,lang)}</option>:null)}
     </optgroup>)}
   </select>
   <p>{copy(lang,'四人打ちで、宣言が成立したときに選んだ主人公の声が流れます。','Your character calls out each successful declaration in four-player Mahjong.','よにんうちでは、せんげんが きまると えらんだ しゅじんこうの こえが ながれます。')}</p>
   {!saved&&<p role="status">{copy(lang,'この端末には保存できません。今回の対局では使えます。','This device could not save your choice. It still applies to this session.','この たんまつには ほぞんできません。こんかいの たいきょくでは つかえます。')}</p>}
  </div>
 </section>;
}
