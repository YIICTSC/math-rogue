import {useState,type ReactNode} from 'react';
import {CROP_CATALOG,type CropId} from './farmCatalog';
import type {IslandState} from './engine';
import {IslandFacilityInspection} from './IslandFacilityMenu';
import {museumPlantExhibits} from './museumPlantDonations';

export function IslandMuseumPlantPreview({state,lang,study,notice,onDonate,onBack,action}:{
 state:IslandState;lang:0|1|2;study:boolean;notice:string;onDonate:(id:CropId)=>void;onBack:()=>void;action:ReactNode;
}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [selected,setSelected]=useState<CropId>();
 const rows=museumPlantExhibits(state),count=rows.filter(x=>x.donated).length;
 const caption=(id:CropId)=>CROP_CATALOG[id].names[lang];
 return <IslandFacilityInspection lang={lang}
  title={L('植物の寄贈カウンター（試作）','Plant donation desk (preview)','しょくぶつの きぞう（しさく）')}
  back={selected?L('台帳に戻る','Back to the register','きろくに もどる'):L('展示室に戻る','Back to gallery','てんじしつに もどる')} onClose={()=>selected?setSelected(undefined):onBack()} action={action}>
  <section data-island-plant-counter>
   <p>{L('種を1つ預けると、植物台帳に記録されます。展示室はまだ準備中です。','Donate one seed to record the plant. The exhibit room is still being prepared.','たねを ひとつ わたすと、しょくぶつの きろくに のります。てんじしつは じゅんびちゅう。')}</p>
   <p role="status">{notice}</p>
   <p data-plant-donation-count={count}>{L('記録した種類','Plants recorded','きろくした しゅるい')}: {count} / {rows.length}</p>
   {selected? <section data-plant-selected={selected}>
    <h3>{caption(selected)}</h3>
    <p>{L('寄贈済みの植物です。','This plant has been donated.','きぞうした しょくぶつだよ。')}</p>
   </section>:<ul className="island-list">{rows.map(({id,donated})=>{
    const n=state.inventory[CROP_CATALOG[id].seedItem]??0;
    return <li key={id} data-plant-row={id} data-plant-donated={donated}>
     <div><strong>{caption(id)}</strong><small>{donated?L('寄贈済み','Donated','きぞうずみ'):L('手持ちの種','Seeds in your bag','もちものの たね')+' × '+n}</small></div>
     {donated?<button type="button" data-plant-observe={id} onClick={()=>setSelected(id)}>{L('記録を見る','View record','きろくを みる')}</button>
      :<button type="button" data-plant-donate={id} disabled={study||n<1} onClick={()=>onDonate(id)}>{L('種を寄贈する','Donate a seed','たねを わたす')}</button>}
    </li>;
   })}</ul>}
  </section>
 </IslandFacilityInspection>;
}
