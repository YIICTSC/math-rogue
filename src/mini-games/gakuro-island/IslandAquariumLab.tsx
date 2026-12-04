import {useState,type RefObject} from 'react';
import {Fish} from 'lucide-react';
import type {IslandState} from './engine';
import {FISH_CATALOG} from './fishCatalog';
import {aquariumLab,AQUARIUM_INITIAL,type AquariumConditions} from './aquariumLabModel';

export function IslandAquariumLab({state,lang,heading,onClose}:{state:IslandState;lang:0|1|2;heading:RefObject<HTMLHeadingElement|null>;onClose:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [preview,setPreview]=useState<AquariumConditions>(AQUARIUM_INITIAL);
 const tanks=aquariumLab(state,preview);
 const controls=[
  {field:'warm',name:L('季節','Season','きせつ'),on:L('夏','Summer','なつ'),off:L('冬','Winter','ふゆ')},
  {field:'daytime',name:L('時間帯','Time of day','じかんたい'),on:L('昼','Day','ひる'),off:L('夜','Night','よる')},
  {field:'wet',name:L('天気','Weather','てんき'),on:preview.warm?L('雨','Rain','あめ'):L('雪','Snow','ゆき'),off:L('晴れ','Clear','はれ')},
 ] as const;
 return <section className="island-aquarium-lab" data-aquarium-lab aria-labelledby="island-aquarium-lab-title"
  onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}}}>
  <h3 tabIndex={-1} ref={heading} id="island-aquarium-lab-title">{L('魚の観察台','Fish observation station','さかなの かんさつだい')}</h3>
  <p>{L('季節や時間を切り替えて、寄贈した魚が島の釣りで見つかる条件を見比べよう。ゲーム内の出現ルールの見本です。島の時計は変わりません。',
   'Compare when your donated fish can appear while fishing in the game. This is a preview of game rules; your island clock does not change.',
   'きせつや じかんを かえて、わたした さかなが つりで みつかる ときを くらべよう。ゲームの きまりの みほんだよ。しまの とけいは かわらないよ。')}</p>
  <div className="island-aquarium-controls">
   {controls.map(({field,name,on,off})=><div key={field} role="group" aria-label={name}>
    <strong>{name}</strong>
    {([true,false] as const).map(onValue=><button type="button" key={String(onValue)} aria-pressed={preview[field]===onValue}
     data-aquarium-setting={field+'-'+String(onValue)} onClick={()=>setPreview(old=>({...old,[field]:onValue}))}>{onValue?on:off}</button>)}
   </div>)}
  </div>
  <div className="island-aquarium-tanks">
   {tanks.map(({water,figures,availableCount})=><section key={water} data-aquarium-tank={water} aria-label={water==='river'?L('川の水槽','River tank','かわの すいそう'):L('海の水槽','Sea tank','うみの すいそう')}>
    <h4>{water==='river'?L('川の水槽','River tank','かわの すいそう'):L('海の水槽','Sea tank','うみの すいそう')}</h4>
    <p aria-live="polite"><span data-aquarium-count>{availableCount}</span> / {figures.length} {L('種類がこの条件で出現','kinds appear in these conditions','しゅるいが この ときに でるよ')}</p>
    {!figures.length?<small>{L('寄贈するとこの水槽で確認できます。','Donate a fish to compare it here.','さかなを わたすと くらべられるよ。')}</small>:
     <ul>{figures.map(({id,available})=><li key={id} data-aquarium-fish={id} data-available={String(available)}>
      <Fish size={16} aria-hidden="true"/><strong>{FISH_CATALOG[id].names[lang]}</strong>
      <small>{available?L('出現する','Appears','でる'):L('この条件では出現しない','Not in these conditions','この ときは でない')}</small>
     </li>)}</ul>}
   </section>)}
  </div>
 </section>;
}
