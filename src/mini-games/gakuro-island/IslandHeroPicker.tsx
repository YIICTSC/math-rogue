import React from 'react';
import {UserRound} from 'lucide-react';
import {assetUrl} from '../../utils/assetPaths';
import {ISLAND_HEROES,islandAvatar,islandHeroName,type IslandAvatar} from './islandHeroes';

export function IslandHeroPicker({value,onChange,lang}:{value:IslandAvatar;onChange:(id:IslandAvatar)=>void;lang:number}){
 const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
 const label=L('主人公を選ぶ','Choose a protagonist','しゅじんこうを えらぶ');
 return <label className="island-hero-picker">
   <span className="island-hero-thumb" aria-hidden="true">{value==='islander'?<UserRound size={29}/>:
    <img key={value} src={assetUrl('models/protagonists/'+value+'.png')} alt="" onError={e=>{e.currentTarget.hidden=true;}}/>}</span>
   <span><strong>{label}</strong>
    <select aria-label={label} data-island-hero-select value={value} onChange={e=>onChange(islandAvatar(e.currentTarget.value))}>
     <option value="islander">{L('島のオリジナル','Original islander','しまの オリジナル')}</option>
     <optgroup label={L('高校編','High school','こうこうへん')}>
      {ISLAND_HEROES.filter(hero=>hero.id.startsWith('high-school-')).map(hero=><option key={hero.id} value={hero.id}>{islandHeroName(hero.id,lang)}</option>)}
     </optgroup>
     <optgroup label={L('マジック編','Magic','マジックへん')}>
      {ISLAND_HEROES.filter(hero=>hero.id.startsWith('magic-')).map(hero=><option key={hero.id} value={hero.id}>{islandHeroName(hero.id,lang)}</option>)}
     </optgroup>
    </select>
   </span>
 </label>;
}
