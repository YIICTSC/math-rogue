import {useState,useEffect} from 'react';
import {assetUrl} from '../../../utils/assetPaths';
import type {Adventure,Garden} from './state';
import type {Local,Send} from './ui';
import {GOODS} from './content';
import {propFor} from './plot';
import {FURNITURE_DYES,furnitureDyeChoices,furnitureDye,furnitureDyeSheet,type FurnitureDye} from './furnitureDye';

export function FurnitureDyeEditor({s,home,anchor,piece,t,send}:{s:Adventure;home:Garden;anchor:number;piece:number;t:Local;send:Send}){
 const prop=propFor(piece)!;
 const current=furnitureDye(home,anchor),choices=furnitureDyeChoices(piece);
 const [draft,choose]=useState<FurnitureDye|null>(current);
 useEffect(()=>choose(current),[current]);
 const direction=prop.order?.[piece-prop.id]??piece-prop.id;
 const price=draft?FURNITURE_DYES[draft]:null;
 const affordable=!price||s.goods[price.resource]>=price.cost;
 const original=t(['元の仕上げ','Original finish','もとの いろ']);
 return <details data-furniture-dye-editor="" style={{width:'100%',minWidth:0,border:'1px solid #ad9c70',borderRadius:6,padding:5,boxSizing:'border-box'}}>
 <summary>{t(['家具の彩色','Furniture finishing','かぐの いろ'])} · {current?t(FURNITURE_DYES[current].name):original}</summary>
 <small style={{display:'block',margin:'3px 0'}}>{t(['布や木材だけを染め直します。形・占有・機能はそのまま。色材は回収時に戻りません。','Refinish only fabric or timber. Shape, footprint and features stay the same. Applied finish materials are not reclaimed.','ぬのや きを そめなおそう。かたち、ばしょ、はたらきは そのまま。いろの ざいりょうは もどらないよ。'])}</small>
 <div role="group" aria-label={t(['仕上げ見本','Finish previews','いろの みほん'])} style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
 {([null,...choices] as (FurnitureDye|null)[]).map(dye=><button type="button" key={dye??'original'} data-furniture-dye-choice={dye??'original'} aria-pressed={draft===dye}
 onClick={()=>choose(dye)} style={{padding:3,minWidth:0,display:'grid',gap:3,whiteSpace:'normal',borderColor:draft===dye?'#ffe7a4':undefined,justifyItems:'center'}}>
 <svg width="100%" height="68" viewBox={`${direction%2} ${Math.floor(direction/2)} 1 1`} overflow="hidden" aria-hidden="true">
  <image width={2} height={2} href={assetUrl('sprites/frontier-quarter/codex/'+furnitureDyeSheet(piece,dye)+'.webp')}/>
 </svg><small>{dye?t(FURNITURE_DYES[dye].name):original}{current===dye&&' ✓'}</small>
 </button>)}
 </div>
 <button type="button" data-furniture-dye-apply="" disabled={draft===current||!affordable} onClick={()=>send({type:'yard-dye',anchor,piece,dye:draft,revision:s.revision})}>
 {t(['仕上げを確定','Apply finish','いろを きめる'])} · {price?t(GOODS[price.resource].name)+' '+s.goods[price.resource]+'/'+price.cost:t(['無料','Free','むりょう'])}
 </button>
 </details>;
}
