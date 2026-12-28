import {useEffect,useState} from 'react';
import {Search, Star, Hammer} from 'lucide-react';
import {AFFIXES, BIOMES, GOODS, GOOD_IDS, MASTERWORKS, RECIPES, SLOT_NAMES, WEAPONS, type Good, type Goods, type Recipe, type Text} from './content';
import {BLUEPRINT_IDS, BUILDINGS, blueprint, hasImprovement} from './building';
import {equipmentCost, marketPrice, workshopYield} from './life';
import {regionalMastery} from './journeyState';
import {SLOT_IDS} from './inventory';
import {affordable, type Action, type Adventure} from './state';
import {art, type Local, type Send} from './ui';

const labels={
 all:['すべて','All recipes','すべて'], supply:['消耗品・料理','Supplies and meals','しょうもうひん・りょうり'],
 weapon:['武器','Weapons','ぶき'],coat:['防具','Armor','ぼうぐ'],charm:['護符','Charms','ごふ'],
} satisfies Record<string,Text>;
type Category=Exclude<keyof typeof labels,'all'>;
type Row={id:string;name:Text;category:Category;cost:Partial<Goods>;hours:number;action:Action; output?:{good:Good;count:number};hints:Text[]; lock:Text[]; image?:string; batch?:boolean};
const basicNames:Record<Recipe,Text>={
 tonic:['薬草を調合','Brew tonic','やくそうを ちょうごう'],ration:['弁当を作る','Cook a meal','べんとうを つくる'],
 lantern:['灯油を精製','Refine lamp oil','とうゆを せいせい'],seed:['穀物から種を採る','Save seeds from grain','こくもつから たねを とる'],
};
const materialKana:Partial<Record<Good,string>>={herb:'やくそう',timber:'もくざい',ore:'こうせき',fish:'さかな',thread:'まいと',seed:'やさいのたね',tonic:'かいふくやく',lantern:'とうゆ',ration:'あたたかなべんとう',relic:'いぶつへん'};
const materialName=(g:Good):Text=>{const n:Text=GOODS[g].name;return [n[0],n[1],n[2]??materialKana[g]??n[0]]};
const random:Text=['おまかせ製作','Forge a random design','おまかせ せいさく'];
const refine=(x:string)=>x.normalize('NFKC').toLocaleLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/\s+/g,'');
const combine=(a:Text,b:Text):Text=>[a[0]+' · '+b[0],a[1]+' · '+b[1],(a[2]??a[0])+' · '+(b[2]??b[0])];
export function workshopRows(s:Adventure):Row[]{
 const basics:Row[]=(Object.keys(RECIPES) as Recipe[]).map(id=>({id:'basic-'+id,name:basicNames[id],category:'supply',cost:RECIPES[id].cost,hours:1,action:{type:'craft',recipe:id},output:{good:id,count:workshopYield(s,id)},hints:[],lock:[],batch:true}));
 const gear:Row[]=SLOT_IDS.map(slot=>({id:'random-'+slot,name:combine(labels[slot],random),category:slot,cost:equipmentCost(s,slot),hours:3,action:{type:'craft',recipe:slot},hints:[['仕上がりは製作時に決まります。','The design and quality are determined during forging.','できあがりは せいさくじに きまります。']],lock:[]}));
 const plans:Row[]=BLUEPRINT_IDS.map(id=>{
  const p=blueprint(id),o=p.output;
  const lock:Text[]=[],hints:Text[]=[];
  if(p.requires&&!hasImprovement(s,p.requires))lock.push(combine(['必要な設備','Requires','ひつような せつび'],BUILDINGS[p.requires].name));
  if(p.mastery&&regionalMastery(s,p.mastery)<2)lock.push(combine(BIOMES[p.mastery].name,['遠征2種類を報告','Complete two distinct routes','えんせい 2しゅるいを ほうこく']));
  if('slot' in o){
    if(o.masterwork)hints.push(MASTERWORKS[o.masterwork].hint);
    if(o.affix)hints.push(AFFIXES[o.affix].hint);
    if(o.weapon)hints.push(WEAPONS[o.weapon].name);
  }
  return {id:'plan-'+id,name:p.name,category:'slot' in o?o.slot:'supply',cost:p.cost,hours:p.hours,action:{type:'fabricate',recipe:id},output:'good' in o?{good:o.good,count:o.amount+Number(o.good==='ration'&&hasImprovement(s,'larder'))}:undefined,hints,lock,image:'slot' in o&&o.masterwork?'expedition/'+MASTERWORKS[o.masterwork].art:undefined};
 });
 return [...basics,...gear,...plans];
}
export function workshopCost(row:Row,count:number):Partial<Goods>{
 const n=row.batch?count:1;
 return Object.fromEntries(GOOD_IDS.filter(g=>(row.cost[g]??0)>0).map(g=>[g,(row.cost[g]??0)*n]));
}
export function workshopMatch(row:Row,query:string){
 const q=refine(query);return !q||[row.id,...row.name,...labels[row.category],...row.hints.flat(),...row.lock.flat(),...(row.output?materialName(row.output.good):[]),...GOOD_IDS.filter(g=>(row.cost[g]??0)>0).flatMap(g=>[g,...materialName(g)])].some(v=>v&&refine(v).includes(q));
}
export function WorkshopCatalog({state:s,send,t}:{state:Adventure;send:Send;t:Local}){
 const [query,Q]=useState(''),[category,C]=useState<keyof typeof labels>('all'),[ready,R]=useState(false),[stars,S]=useState(false),[favorites,F]=useState<string[]>(()=>{
  try { const f:unknown=JSON.parse(localStorage.getItem('frontier:recipe-favorites:v1')??'[]'); return Array.isArray(f)?f.filter((id):id is string=>typeof id==='string').slice(0,100):[]; } catch {return [];}
 }),[counts,N]=useState<Record<string,number>>({});
 useEffect(()=>{try{localStorage.setItem('frontier:recipe-favorites:v1',JSON.stringify(favorites));}catch{/* Optional preference; game saves remain independent. */}},[favorites]);
 const rows=workshopRows(s),count=(row:Row)=>row.batch?counts[row.id]??1:1,can=(row:Row)=>!row.lock.length&&affordable(s,workshopCost(row,count(row)));
 const visible=rows.filter(row=>(category==='all'||row.category===category)&&(!ready||can(row))&&(!stars||favorites.includes(row.id))&&workshopMatch(row,query));
 return <div className="sa-workshop-catalog" data-workshop-catalog>
  <div className="sa-workshop-toolbar">
   <label><span><Search size={14}/>{t(['レシピ・材料を検索','Search recipes or materials','レシピ・ざいりょうを さがす'])}</span><input data-recipe-search type="search" value={query} onChange={e=>Q(e.target.value)} placeholder={t(['薬草、武器など','Herbs, weapons…','やくそう、ぶきなど'])}/></label>
   <label><span>{t(['種類','Category','しゅるい'])}</span><select data-recipe-category value={category} onChange={e=>C(e.target.value as keyof typeof labels)}>{Object.entries(labels).map(([id,label])=><option key={id} value={id}>{t(label)}</option>)}</select></label>
   <div className="sa-workshop-filters">
    <label><input data-recipe-ready type="checkbox" checked={ready} onChange={e=>R(e.target.checked)}/>{t(['製作可能のみ','Craftable only','つくれるものだけ'])}</label>
    <label><input data-recipe-favorites type="checkbox" checked={stars} onChange={e=>S(e.target.checked)}/>{t(['お気に入り','Favorites','おきにいり'])}</label>
   </div>
   <small data-recipe-count>{visible.length}/{rows.length} · {rows.filter(can).length} {t(['製作可能','ready','つくれる'])}</small>
  </div>
  <div className="sa-workshop-rows">{visible.map(row=>{
   const n=count(row),cost=workshopCost(row,n),allowed=can(row),fav=favorites.includes(row.id);
   return <article key={row.id} data-recipe-id={row.id} data-craftable={String(allowed)} className="sa-workshop-row">
    <div className="sa-workshop-heading">{row.image&&<img src={art(row.image)} alt="" loading="lazy"/>}<div><strong>{t(row.name)}</strong><small>{t(labels[row.category])} · {row.hours*n}h{row.output&&' · '+t(materialName(row.output.good))+' ×'+row.output.count*n}</small></div>
     <button type="button" className="sa-workshop-star" aria-label={t(fav?['お気に入り解除','Remove favorite','おきにいりを はずす']:['お気に入り登録','Add favorite','おきにいりに いれる'])} aria-pressed={fav} onClick={()=>F(old=>old.includes(row.id)?old.filter(id=>id!==row.id):[...old,row.id])}><Star size={17} fill={fav?'currentColor':'none'}/></button>
    </div>
    {row.hints.map((hint,i)=><small key={i}>{t(hint)}</small>)}
    {row.lock.map((lock,i)=><small className="sa-workshop-lock" key={i}>{t(lock)}</small>)}
    <div className="sa-workshop-materials"><small>{t(['材料（所持 / 必要）','Materials (owned / needed)','ざいりょう（もっている / ひつよう）'])}</small>{GOOD_IDS.filter(g=>cost[g]).map(g=><div key={g} data-recipe-material={g} data-missing={String(s.goods[g]<cost[g]!)}><span>{t(materialName(g))}</span><b>{s.goods[g]}/{cost[g]}</b>{s.goods[g]<cost[g]!&&<small>{t(['不足','Need','たりない'])} {cost[g]!-s.goods[g]} · {t(['市場','Market','いちば'])} {marketPrice(s,g,false)}G/{t(['個','ea','こ'])}</small>}</div>)}</div>
    <div className="sa-workshop-footer">{row.batch&&<label>{t(['回数','Batches','かいすう'])}<select data-recipe-batch value={n} onChange={e=>N(old=>({...old,[row.id]:Number(e.target.value)}))}>{Array.from({length:10},(_,i)=><option key={i+1}>{i+1}</option>)}</select></label>}
     <button type="button" data-recipe-craft aria-label={t(row.name)+(n>1?" ×"+n:"")} disabled={!allowed} onClick={()=>send(row.batch&&row.action.type==='craft'?{...row.action,count:n}:row.action)}><Hammer size={16}/>{t(row.lock.length?['未解放','Locked','まだ つかえない']:['製作','Craft','つくる'])}{n>1?' ×'+n:''}</button>
    </div>
   </article>})}</div>
   {!visible.length&&<p className="sa-hint">{t(['該当するレシピがありません。条件を変更してください。','No matching recipes. Change your filters.','レシピが ありません。さがす じょうけんを かえてね。'])}</p>}
 </div>
}
