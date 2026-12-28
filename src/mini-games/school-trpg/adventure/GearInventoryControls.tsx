import { Shield, Swords, Gem } from 'lucide-react';
import { AFFIXES, GOOD_IDS, GOODS, MASTERWORKS, RARITIES, SLOT_NAMES, STATS, STAT_IDS, WEAPONS, type Slot, type Text } from './content';
import { gearName, gearType, gearValue, SLOT_IDS } from './inventory';
import { armor, equipped, maxFocus, maxHp, scoreFor, type Adventure, type Gear } from './state';
import { twoHanded } from './frontierState';
import type { Local } from './ui';
import './gearInventory.css';

export type GearSort='recent'|'rarity'|'value'|'power';
export type GearFilter='all'|Slot;
export type GearLayout='list'|'grid';
const ranks=Object.keys(RARITIES);
const clean=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s+/g,'');
const match=(query:string, fields:readonly (string|undefined)[])=>!clean(query)||fields.some(f=>f&&clean(f).includes(clean(query)));
export function selectGear(s:Adventure, filter:GearFilter, query:string, sort:GearSort){
  const items=s.gear.filter(g=>(filter==='all'||g.slot===filter)&&match(query,[g.id,...gearName(g),...gearType(g),...SLOT_NAMES[g.slot],...RARITIES[g.rarity],...(g.weapon?WEAPONS[g.weapon].name:[]),...(g.affix?[...AFFIXES[g.affix].name,...AFFIXES[g.affix].hint]:[]),...(g.masterwork?MASTERWORKS[g.masterwork].hint:[])]));
  if(sort==='rarity')items.sort((a,b)=>ranks.indexOf(b.rarity)-ranks.indexOf(a.rarity)||b.power-a.power);
  if(sort==='value')items.sort((a,b)=>gearValue(b)-gearValue(a));
  if(sort==='power')items.sort((a,b)=>b.power-a.power);
  return items;
}
export function selectMaterials(s:Adventure,query:string){
  return GOOD_IDS.filter(id=>s.goods[id]>0&&match(query,[id,...GOODS[id].name]));
}
export function gearPreview(s:Adventure,g:Gear){
  // Match the actual equip reducer, including the loss of an off-hand item.
  const clearsOffhand=g.slot==='weapon'&&!!s.frontier.offhand&&(s.frontier.offhand===g.id||twoHanded(g.weapon));
  const next={...s,equipment:{...s.equipment,[g.slot]:g.id},frontier:{...s.frontier,offhand:clearsOffhand?null:s.frontier.offhand}};
  const rows:{key:string;name:Text;before:number;after:number}[]=[
    {key:'weapon',name:['武器性能','Weapon power','ぶきせいのう'],before:equipped(s,'weapon')?.power??0,after:equipped(next,'weapon')?.power??0},
    {key:'armor',name:['防御','Armor','ぼうぎょ'],before:armor(s),after:armor(next)},
    {key:'hp',name:['最大体力','Max HP','さいだいたいりょく'],before:maxHp(s),after:maxHp(next)},
    {key:'focus',name:['最大集中','Max Focus','さいだいしゅうちゅう'],before:maxFocus(s),after:maxFocus(next)},
    ...STAT_IDS.map(stat=>({key:stat,name:STATS[stat],before:scoreFor(s,stat),after:scoreFor(next,stat)}))
  ];
  return {rows,clearsOffhand,current:equipped(s,g.slot)};
}
const styleNames={steel:['物理','Steel','ぶつり'],arcane:['術','Arcane','じゅつ'],wind:['風','Wind','かぜ']} satisfies Record<string,Text>;
const signed=(n:number)=>n>0?'+'+n:n<0?'−'+Math.abs(n):'±0';
export function GearComparison({s,gear,t}:{s:Adventure;gear:Gear;t:Local}){
  const result=gearPreview(s,gear),current=result.current;
  return <div className="sa-gear-comparison" data-gear-comparison>
    <small>{t(['現在との比較','Compared with equipped','いまの そうびと ひかく'])}: {current?t(gearName(current))+' +'+current.power:t(['未装備','None','みそうび'])}</small>
    <div className="sa-gear-deltas">{result.rows.filter(row=>row.before!==row.after||row.key===(gear.slot==='weapon'?'weapon':gear.slot==='coat'?'armor':'focus')).map(row=>
      <span key={row.key} data-stat={row.key} data-delta={row.after-row.before}><span>{t(row.name)} {row.before} → {row.after}</span> <b>{signed(row.after-row.before)}</b></span>)}</div>
    {gear.weapon&&<small>{t(['攻撃属性・判定能力','Damage type & check','こうげきぞくせい・はんてい'])}: {current?.weapon&&t(styleNames[WEAPONS[current.weapon].style])+' / '+t(STATS[WEAPONS[current.weapon].stat])+' → '}{t(styleNames[WEAPONS[gear.weapon].style])} / {t(STATS[WEAPONS[gear.weapon].stat])}</small>}
    {current?.affix && current.affix!==gear.affix&&<small>{t(['外れる付与','Lost affix','はずれる ふよ'])}: {t(AFFIXES[current.affix].hint)}</small>}
    {current?.masterwork&&current.masterwork!==gear.masterwork&&<small>{t(['外れる固有效果','Lost unique effect','はずれる こゆうこうか'])}: {t(MASTERWORKS[current.masterwork].hint)}</small>}
    {result.clearsOffhand&&<small className="sa-gear-warning">{t(['逆手の装備が外れます','Off-hand gear will be removed','ぎゃくての そうびが はずれます'])}</small>}
  </div>;
}
export function GearSymbol({slot}:{slot:Slot}){
  return <span className="sa-gear-symbol" aria-hidden="true">{slot==='weapon'?<Swords size={25}/>:slot==='coat'?<Shield size={25}/>:<Gem size={25}/>}</span>;
}
export function GearToolbar({filter,setFilter,query,setQuery,sort,setSort,layout,setLayout,count,total,t}:{filter:GearFilter;setFilter:(x:GearFilter)=>void;query:string;setQuery:(x:string)=>void;sort:GearSort;setSort:(x:GearSort)=>void;layout:GearLayout;setLayout:(x:GearLayout)=>void;count:number;total:number;t:Local}){
 return <div className="sa-gear-toolbar">
  <label><span>{t(['名前・効果で検索','Search name or effect','なまえ・こうかで さがす'])}</span><input data-gear-search type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t(['装備を検索','Find gear','そうびを さがす'])}/></label>
  <label><span>{t(['種類','Type','しゅるい'])}</span><select data-gear-filter value={filter} onChange={e=>setFilter(e.target.value as GearFilter)}><option value="all">{t(['すべて','All gear','すべて'])}</option>{SLOT_IDS.map(slot=><option key={slot} value={slot}>{t(SLOT_NAMES[slot])}</option>)}</select></label>
  <label><span>{t(['並べ替え','Sort by','ならべかえ'])}</span><select data-gear-sort value={sort} onChange={e=>setSort(e.target.value as GearSort)}>
   <option value="recent">{t(['入手順','Acquisition order','にゅうしゅじゅん'])}</option><option value="rarity">{t(['希少度','Rarity','きしょうど'])}</option><option value="value">{t(['売却価格','Sale value','ばいきゃくかかく'])}</option><option value="power">{t(['性能','Power','せいのう'])}</option>
  </select></label>
  <div className="sa-gear-layout" aria-label={t(['表示切替','Display layout','ひょうじきりかえ'])}>
   <button type="button" data-gear-layout="list" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}>{t(['リスト','List','リスト'])}</button>
   <button type="button" data-gear-layout="grid" aria-pressed={layout==='grid'} onClick={()=>setLayout('grid')}>{t(['グリッド','Grid','グリッド'])}</button>
   <small data-gear-count>{count}/{total}</small>
  </div>
 </div>;
}
