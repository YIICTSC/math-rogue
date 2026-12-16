import {useState} from 'react';
import type {IslandPoint,IslandState,IslandTraversalBlock,IslandWorld} from './engine';
import {CROP_CATALOG,CROP_IDS,type CropId} from './farmCatalog';
import {islandConstructionToolUnlocked} from './islandConstructionTutorialData';
import type {FIELD_TOOL_WAVE_EIGHT} from './islandFieldToolCatalog';
import {isPathStyle,PATH_STYLES,PATH_STYLE_IDS,type PathStyle} from './islandPathCatalog';
import {SEED_PACK_SIZES,type SeedPackSize} from './islandSeedShopData';
import {FIELD_SALE_ITEMS,FIELD_SALE_QUANTITIES,FIELD_SHORE_KINDS,FIELD_SITE_FIXTURES,fieldBuildPreview,fieldFootRoute,fieldGardenBeds,fieldLampChoices,fieldMealCheck,fieldSale,fieldSeedWallet,portableMeals,type FieldSaleQuote,type FieldShoreKind,type FieldSiteFixture,type FieldWork} from './islandFieldWorksWaveEight';
export type FieldWorksControls={pin:IslandPoint|null;onPin:(p:IslandPoint|null)=>void;onWork:(work:FieldWork)=>void;blocks?:IslandTraversalBlock};
type Props={id:keyof typeof FIELD_TOOL_WAVE_EIGHT;state:IslandState;world:IslandWorld;lang:0|1|2;itemName:(id:string)=>string;controls?:FieldWorksControls};
export function IslandFieldReadingsWaveEight({id,state,world,lang,itemName,controls}:Props){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang],at=(p:IslandPoint)=>`(${p.x}, ${p.z})`;
 const [item,setItem]=useState('wood'),[qty,setQty]=useState(1),[review,setReview]=useState<FieldSaleQuote|null>(null);
 const [crop,setCrop]=useState<CropId>('tomato'),[pack,setPack]=useState<SeedPackSize>(1);
 const [fixture,setFixture]=useState<FieldSiteFixture>('outdoor-bench'),[side,setSide]=useState('N');
 const [pattern,setPattern]=useState<PathStyle>('stone'),[shore,setShore]=useState<FieldShoreKind>('sea');
 const [site,setSite]=useState<{key:string;r:ReturnType<typeof fieldBuildPreview>}|null>(null);
 const [path,setPath]=useState<{key:string;r:ReturnType<typeof fieldFootRoute>}|null>(null);
 const d={N:L('北','N','きた'),E:L('東','E','ひがし'),S:L('南','S','みなみ'),W:L('西','W','にし')};
 if(id==='fieldGardenBasket'){
  const beds=fieldGardenBeds(state);
  return <><p>{L('畑の隣で水やり・収穫（1エネルギー）','Water or harvest beside a bed (1 energy)','はたけの そばで みずやり・しゅうかく（エネルギー1）')}</p>
   {beds.length?<ul>{beds.map(p=><li key={p.id}>{at(p)} {itemName(p.crop!)}{' '}
    {p.stage==='ripe'?<button type="button" data-field-garden-harvest disabled={!controls||state.energy<1} onClick={()=>controls?.onWork({kind:'garden',plot:p.id,work:'harvest'})}>{L('収穫','Harvest','しゅうかく')}</button>:
    <button type="button" data-field-garden-water disabled={!controls||p.wet||state.inventory.wateringCan<1||state.energy<1} onClick={()=>controls?.onWork({kind:'garden',plot:p.id,work:'water'})}>{p.wet?L('水やり済み','Watered','みずやり ずみ'):L('じょうろで水やり','Water with can','じょうろで みずやり')}</button>}</li>)}</ul>:
    <p>{L('作物のある畑に近づいてください。','Stand next to a planted bed.','さくもつの ある はたけへ いこう。')}</p>}
   {state.inventory.wateringCan<1&&<small>{L('水やりにはじょうろが必要です。','Watering needs a watering can.','みずやりには じょうろが いるよ。')}</small>}</>;
 }
 if(id==='fieldLampKey'){
  const lamps=fieldLampChoices(state);
  return <><p>{L('隣の屋外ランタンを切り替えます。','Switch an adjacent outdoor lantern.','となりの ランタンを つけたり けしたり できるよ。')}</p>
   {lamps.length?<ul>{lamps.map(p=><li key={at(p)}>{at(p)}{' '}<button type="button" data-field-lamp-switch disabled={!controls} onClick={()=>controls?.onWork({kind:'lamp',point:p})}>{p.lit?L('消す','Switch off','けす'):L('点ける','Switch on','つける')}</button></li>)}</ul>:
    <p>{L('ランタンの隣で使ってください。','Stand beside a lantern.','ランタンの となりで つかおう。')}</p>}</>;
 }
 if(id==='fieldSalePurse'){
  const held=FIELD_SALE_ITEMS.filter(k=>state.inventory[k]>0),pick=held.find(k=>k===item)??held[0],sale=fieldSale(state,world,pick,qty);
  return <><p>{L('商店の隣で素材や作物を最大5個売却（1エネルギー）。','Sell up to five units beside the shop (1 energy).','しょうてんの となりで 5こまで うれるよ（エネルギー1）。')}</p>
   {held.length>0&&<><label>{L('品物','Item','しなもの')} <select value={pick} onChange={e=>{setItem(e.target.value);setReview(null);}}>{held.map(k=><option key={k} value={k}>{itemName(k)}</option>)}</select></label>{' '}
   <label>{L('数','Amount','かず')} <select value={qty} onChange={e=>{setQty(Number(e.target.value));setReview(null);}}>{FIELD_SALE_QUANTITIES.map(k=><option key={k} value={k}>{k}</option>)}</select></label></>}
   {sale.quote&&<p>{L('受取額','You receive','うけとる コイン')}: {sale.quote.earned} · {L('手持ち','Owned','もっている')}: {sale.quote.count}</p>}
   {sale.code==='full'&&<p>{L('財布の空き不足','Wallet full','さいふの あきが たりない')}</p>}
   {review?<><button type="button" data-field-sale-confirm disabled={!controls||state.energy<1} onClick={()=>{controls?.onWork({kind:'sell',quote:review});setReview(null);}}>{L('この数量で売却','Confirm sale','この かずで うる')} · {review.earned}</button>{' '}<button type="button" onClick={()=>setReview(null)}>{L('取消','Cancel','やめる')}</button></>:
    <button type="button" data-field-sale-review disabled={!controls||sale.code!=='sold'||state.energy<1} onClick={()=>setReview(sale.quote??null)}>{L('売却内容を確認','Review sale','うる ないようを みる')}</button>}</>;
 }
 if(id==='fieldMealBand'){
  const meals=portableMeals(state);
  return <><p>{L('持参した料理の食事確認を開きます。','Choose a packed meal to open the eating confirmation.','もちだした りょうりを えらび、たべる かくにんへ。')}</p>
   {meals.length?<ul>{meals.map(k=><li key={k}>{itemName(k)} × {state.inventory[k]} · +{fieldMealCheck(state,k)?.energy??0}{' '}
    <button type="button" data-field-meal-ready disabled={!controls||!fieldMealCheck(state,k)?.energy} onClick={()=>controls?.onWork({kind:'meal',id:k})}>{L('食事確認へ','Review meal','たべる かくにんへ')}</button></li>)}</ul>:
    <p>{L('持参した料理はありません。','No packed meals.','もちだした りょうりは ないよ。')}</p>}</>;
 }
 if(id==='fieldPavingRoller'){
  const current=state.customPaths[state.position.x+','+state.position.z];
  return <><label>{L('道の色・素材','Paving style','みちの いろ・そざい')} <select value={pattern} onChange={e=>setPattern(e.target.value as PathStyle)}>{PATH_STYLE_IDS.map(k=><option key={k} value={k}>{PATH_STYLES[k].names[lang]}</option>)}</select></label>
   <p>{L('足元','Underfoot','あしもと')}: {isPathStyle(current)?PATH_STYLES[current].names[lang]:L('敷いた道なし','No custom paving','しいた みちは ない')}</p>
   <button type="button" data-field-paving-open disabled={!controls||!islandConstructionToolUnlocked(state.constructionTutorial,'paths')} onClick={()=>controls?.onWork({kind:'paving',style:pattern})}>{L('この素材で道の編集を開く','Open paving editor with this style','この そざいで みちづくりを ひらく')}</button></>;
 }
 if(id==='fieldSeedWallet'){
  const r=fieldSeedWallet(state,world,crop,pack);
  return <><label>{L('作物','Crop','さくもつ')} <select value={crop} onChange={e=>setCrop(e.target.value as CropId)}>{CROP_IDS.map(k=><option key={k} value={k}>{CROP_CATALOG[k].names[lang]}</option>)}</select></label>{' '}
   <label>{L('袋の入り数','Pack size','ふくろの かず')} <select value={pack} onChange={e=>setPack(Number(e.target.value) as SeedPackSize)}>{SEED_PACK_SIZES.map(k=><option key={k} value={k}>{k}</option>)}</select></label>
   {r.quote&&<p>{L('園芸店での見積り','Nursery quote','えんげいてんでの みつもり')}: {r.quote.price} × {r.quote.quantity} = {r.quote.total} · {r.quote.seasonal&&L('旬の値段','Seasonal price','しゅんの ねだん')}<br/>{r.affordable?L('支払えます','Affordable','はらえる'):L('コイン不足','Not enough coins','コインぶそく')} · {r.room?L('袋に入ります','Fits in your bag','ふくろに はいる'):L('袋の空き不足','Bag is full','ふくろの あきぶそく')}</p>}
   {r.door?<><p>{r.open?L('営業中','Open','あいている'):L('営業時間外','Closed','しまっている')} · {at(r.door)}</p>
    <button type="button" disabled={!controls} onClick={()=>controls?.onPin(r.door!)}>{L('園芸店を目印にする','Pin nursery as destination','えんげいてんに めじるし')}</button></>:<p>{L('園芸店は未建設です。','The nursery is not built.','えんげいてんは まだ ないよ。')}</p>}</>;
 }
 if(id==='fieldSitePegs'){
  const labels={'low-fence':L('低い柵','Low fence','ひくい さく'),'outdoor-bench':L('屋外ベンチ','Outdoor bench','そとの ベンチ'),'outdoor-lantern':L('屋外ランタン','Outdoor lantern','そとの ランタン')};
  const k=[at(state.position),fixture,side,state.energy,state.inventory.wood,state.inventory.stone].join('|'),r=site?.key===k?site.r:null;
  return <><label>{L('設備','Fixture','どうぐ')} <select value={fixture} onChange={e=>setFixture(e.target.value as FieldSiteFixture)}>{FIELD_SITE_FIXTURES.map(x=><option key={x} value={x}>{labels[x]}</option>)}</select></label>{' '}
   <label>{L('隣の方向','Direction','むき')} <select value={side} onChange={e=>setSide(e.target.value)}>{Object.entries(d).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{' '}
   <button type="button" data-field-site-check onClick={()=>setSite({key:k,r:fieldBuildPreview(state,fixture,side)})}>{L('仮の配置を検査','Check trial placement','おけるか ためす')}</button>
   {r&&<p>{r.point&&at(r.point)} · {r.code==='placed'?L('この条件なら設置できます','Valid placement','この じょうけんで おける'):r.code==='need-material'?L('材料不足','Missing materials','ざいりょうぶそく'):r.code==='need-energy'?L('エネルギー不足','Not enough energy','エネルギーぶそく'):r.code==='locked'?L('屋外設置は未解禁','Outdoor building is locked','そとに おけない') :L('ここには設置できません','Placement blocked','ここには おけない')} · {itemName('wood')} {r.costs.wood} / {itemName('stone')} {r.costs.stone}</p>}
   <small>{L('試し置きなので材料やエネルギーは使いません。','Preview only: no materials or energy spent.','ためすだけだよ。ざいりょうは つかわないよ。')}</small></>;
 }
 const peg=id==='fieldReturnPeg',target=peg?controls?.pin:shore,key=at(state.position)+JSON.stringify(target);
 const found=path?.key===key?path.r:null,water={sea:L('海','Sea','うみ'),river:L('川','River','かわ'),pond:L('池','Pond','いけ'),channel:L('水路','Channel','すいろ')};
 return <>{peg?<><p>{controls?.pin?L('目印','Trail pin','めじるし')+' '+at(controls.pin):L('目印はまだありません。','No trail point pinned.','めじるしは まだ ないよ。')}</p>
   <button type="button" data-field-pin disabled={!controls} onClick={()=>controls?.onPin(state.position)}>{L('ここを目印にする','Pin this location','ここに めじるし')}</button>{' '}
   {controls?.pin&&<button type="button" onClick={()=>controls.onPin(null)}>{L('目印を消す','Clear pin','めじるしを けす')}</button>}</>:
   <label>{L('水辺の種類','Water type','みずべの しゅるい')} <select value={shore} onChange={e=>setShore(e.target.value as FieldShoreKind)}>{FIELD_SHORE_KINDS.map(k=><option key={k} value={k}>{water[k]}</option>)}</select></label>}
  {' '}<button type="button" data-field-find-route disabled={!target} onClick={()=>{if(target)setPath({key,r:fieldFootRoute(state,target,controls?.blocks)});}}>{L('歩ける経路を調べる','Find a walking route','あるける みちを しらべる')}</button>
  {path?.key===key&&(found?<><p>{L('行き先','Destination','いきさき')} {at(found.p)} · {found.steps} {L('歩','steps','ほ')}</p>
   {found.route.length>0&&<ol>{found.route.map((leg,i)=><li key={i}>{d[leg.dir]} {leg.count}</li>)}</ol>}</>:
   <p>{L('歩ける経路が見つかりません。','No walking route found.','あるける みちが ないよ。')}</p>)}
  {!peg&&found&&<button type="button" data-field-pin-shore disabled={!controls} onClick={()=>controls?.onPin(found.p)}>{L('この岸を目印にする','Pin this bank','この きしに めじるし')}</button>}
  <p><small>{L('目印は島を開いている間だけ残り、自動移動はしません。','Pins last for this island session. There is no automatic movement.','めじるしは しまを ひらいている あいだだけ。じどうで あるかないよ。')}</small></p></>;
}
