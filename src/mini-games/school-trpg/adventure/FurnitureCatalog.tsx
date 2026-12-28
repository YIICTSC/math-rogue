import {useState} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {Adventure} from './state';
import type {Local} from './ui';
import {GOODS} from './content';
import {props,costOf,resourceOf,spanOf,propFor} from './plot';
import {FURNITURE_CATEGORIES,FURNITURE_LABELS,filterFurniture,type FurnitureCategory} from './furnitureIndex';
import ScreenDialog from './ScreenDialog';

const PAGE_SIZE=24;
export function FurniturePreview({id,dir=0}:{id:number;dir?:number}){
 const p=propFor(id);
 if(!p)return null;
 const d=p.order?.[dir]??dir;
 return <svg viewBox={`${d%2} ${Math.floor(d/2)} 1 1`} width="100%" height="100%" aria-hidden="true" data-furniture-preview={id}>
  <image width="2" height="2" href={assetUrl('sprites/frontier-quarter/codex/webp/catalog/'+p.file+'.webp')}/>
 </svg>;
}
export function FurnitureCatalog({s,t,selected,dir,choose,close}:{s:Adventure;t:Local;selected:number|null;dir:number;choose:(id:number,dir:number)=>void;close:()=>void}){
 const [category,setCategory]=useState<FurnitureCategory|'all'>('all'),[query,setQuery]=useState(''),[page,setPage]=useState(0),[facing,setFacing]=useState(dir);
 const results=filterFurniture(category,query),pages=Math.max(1,Math.ceil(results.length/PAGE_SIZE)),active=Math.min(page,pages-1);
 const chooseCategory=(c:FurnitureCategory|'all')=>{setCategory(c);setPage(0);};
 return <ScreenDialog title={t(['家具カタログ','Furniture catalog','かぐ カタログ'])} t={t} close={close}>
  <section data-furniture-catalog="" style={{display:'grid',gap:7,minWidth:0}}>
   <div style={{display:'flex',gap:6,alignItems:'center'}}>
   <input type="search" data-furniture-search="" aria-label={t(['家具を検索','Search furniture','かぐを さがす'])} placeholder={t(['名前・かな・英語で検索','Search names in any language','なまえ・かな・えいご'])} value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} style={{minWidth:0,flex:1,padding:7,color:'#172a2a',background:'#fff',borderRadius:5,minHeight:39}}/>
   <button type="button" data-furniture-catalog-turn={facing} onClick={()=>setFacing((facing+1)%4)}>{t(['回転見本','Rotate preview','かいてん みほん'])} {['↘','↙','↖','↗'][facing]}</button>
   </div>
   <div role="group" aria-label={t(['家具の用途','Furniture use','かぐの つかいみち'])} style={{display:'flex',gap:4,flexWrap:'wrap'}}>
    {(['all',...FURNITURE_CATEGORIES] as const).map(c=><button key={c} type="button" data-furniture-category={c} aria-pressed={category===c} onClick={()=>chooseCategory(c)} style={{padding:'5px 7px',fontSize:'.88em',minHeight:34}}>
     {c==='all'?t(['すべて','All','すべて']):t(FURNITURE_LABELS[c])} · {filterFurniture(c,query).length}
    </button>)}
   </div>
   <small data-furniture-match-count={results.length}>{results.length}/{props.length} {t(['件','items','こ'])} · {t(['家具を選ぶと建築プレビューに戻ります。回転と区画内の位置調整は設置後も可能です。','Choose a furnishing to return to the build preview. Rotation and sub-plot alignment are also available after placement.','かぐを えらぶと たてる みほんに もどるよ。おいた あとでも むきと いちを かえられるよ。'])}</small>
   {pages>1&&<div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:8}}>
    <button type="button" data-furniture-page="prev" disabled={active===0} onClick={()=>setPage(active-1)}>{t(['前へ','Previous','まえへ'])}</button>
    <span data-furniture-page-value={active+1}>
     <select aria-label={t(['ページ','Page','ページ'])} value={active+1} onChange={e=>setPage(Number(e.target.value)-1)} style={{maxWidth:'100%',minHeight:34,background:'#fff',color:'#172a2a'}}>
      {Array.from({length:pages},(_,i)=><option key={i} value={i+1}>{i+1}/{pages}</option>)}
     </select>
    </span>
    <button type="button" data-furniture-page="next" disabled={active===pages-1} onClick={()=>setPage(active+1)}>{t(['次へ','Next','つぎへ'])}</button>
   </div>}
   <div data-furniture-list="" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(112px,100%),1fr))',gap:6,alignItems:'stretch'}}>
    {results.slice(active*PAGE_SIZE,(active+1)*PAGE_SIZE).map(p=>{
     const piece=p.id+facing,resource=resourceOf(piece),cost=costOf(piece),span=spanOf(piece),enough=s.goods[resource]>=cost;
     return <button type="button" key={p.id} data-catalog-prop={p.id} data-catalog-span={span.join('x')} data-catalog-cost={cost} aria-pressed={selected===p.id}
      onClick={()=>choose(p.id,facing)} style={{display:'grid',gridTemplateRows:'75px minmax(2.4em,auto) auto',gap:3,alignContent:'start',minWidth:0,padding:5,textAlign:'center',whiteSpace:'normal',color:'inherit',borderColor:selected===p.id?'#f5d894':undefined}}>
      <span style={{display:'block',width:'100%',height:75,borderRadius:5,background:'linear-gradient(155deg,#385b52,#233936)'}}><FurniturePreview id={p.id} dir={facing}/></span>
      <strong style={{fontSize:'.85em',overflowWrap:'anywhere'}}>{t(p.name)}</strong>
      <small style={{fontSize:'.78em',color:enough?'#cfe5b3':'#ffab9d'}}>{t(GOODS[resource].name)} {cost} / {s.goods[resource]}<br/>{t(['占有','Footprint','つかう マス'])} {span.join('×')}</small>
     </button>;
    })}
   </div>
   {!results.length&&<p>{t(['該当する家具はありません。別の言葉や用途で検索してください。','No matching furniture. Try another word or category.','みつからないよ。べつの ことばや つかいみちを えらぼう。'])}</p>}
  </section>
 </ScreenDialog>;
}
