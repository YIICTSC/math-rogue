import {BUCKET_ITEMS,isHotbarBucket,type HotbarBucket} from './bucketHotbar';
import { hasSandboxItemName, sandboxItemName } from './MachineryInspector';
import TechnologyResearchPanel from './TechnologyResearchPanel';
import type { ResearchAction } from './technologyResearch';
import BlueprintPanel from './BlueprintPanel';
import WorkshopEquipmentPanel from './WorkshopEquipmentPanel';
import SandboxPanel from './SandboxPanel';
import { sandboxHost, type SandboxAction } from './sandboxAccess';
import type { BlueprintAction, BlueprintPreview } from './blueprints';
import React,{useEffect,useRef,useState} from 'react';
import './voxelWorkshop.css';
import type {World} from './engine';
import type {LanguageMode} from '../types';
import {trans} from '../utils/textUtils';
import {VOXEL_CATALOG,CATALOG_BLOCKS,BLOCK_GROUPS,WORKSHOP_RECIPES,ALL_MATERIAL_NAMES,type CatalogBlock,type BlockGroup,type BlockShape,type VoxelItem} from './voxelCatalog';
import {nearbyWorkshop,workshopStatus,activeTools,irrigatedPlot,type WorkshopAction} from './voxelWorkshop';
import {voxelKey} from './voxel';
import {CROPS} from './farm/catalog';
import {plotPosition} from './farm/land';
import {copy} from './town/catalog';
import {assetUrl} from '../utils/assetPaths';
import { WorkshopItemArt } from './WorkshopItemArt';
import {hasVoxelBlockThumbnail,VoxelBlockThumbnail} from './VoxelBlockThumbnail';

const materialGroups:readonly BlockGroup[]=['wood','stone','glass','color','natural','workshop','farm','circuit','machines','railway','logistics','fluids','alchemy'];
const shapeOrder:Partial<Record<BlockShape,number>>={cube:0,slab:1,stairs:2,fence:3,pane:4};
const browseBlocks=[...CATALOG_BLOCKS].sort((a,b)=>{
 const left=VOXEL_CATALOG[a],right=VOXEL_CATALOG[b];
 return materialGroups.indexOf(left.group)-materialGroups.indexOf(right.group)||
  (shapeOrder[left.shape]??5)-(shapeOrder[right.shape]??5);
});

export function VoxelIcon({block}:{block:string}){if(['shovel','axe','pickaxe','hoe'].includes(block))return <img className="voxel-item-icon" src={assetUrl(`images/rpg/workshop/${block}-v1.webp`)} alt=""/>;return hasVoxelBlockThumbnail(block)?<VoxelBlockThumbnail block={block} fallback={<WorkshopItemArt block={block}/>}/>:<WorkshopItemArt block={block}/>;}
export function VoxelWorkshopPanel({world,selfId,languageMode,send,onChoose,onChooseBucket,onClose,onBlueprintPreview,initial='materials'}:{world:World;selfId:string;languageMode:LanguageMode;send:(a:WorkshopAction|ResearchAction|BlueprintAction|SandboxAction)=>void;onChoose:(b:CatalogBlock)=>void;onChooseBucket?:(b:HotbarBucket)=>void;onClose:()=>void;onBlueprintPreview?:(value:BlueprintPreview)=>void;initial?:string}){
 const me=world.players[selfId],bag=me.life?.bag??{},farm=world.farm?.people[selfId],root=useRef<HTMLElement>(null);
 const [tab,setTab]=useState(initial),[query,setQuery]=useState(''),[group,setGroup]=useState('all'),[owned,setOwned]=useState(false),[batch,setBatch]=useState(1);
 const [selectedMaterial,setSelectedMaterial]=useState<string>(''),[selectedRecipe,setSelectedRecipe]=useState<string>(''),[craftGroup,setCraftGroup]=useState('all'),[readyOnly,setReadyOnly]=useState(false);
 const L=(ja:string,en:string,hi=ja)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?hi:ja;
 const name=(id:string)=>hasSandboxItemName(id)?sandboxItemName(id,languageMode):languageMode==='ENGLISH'?id.replaceAll('_',' ').replace(/([a-z])(plank|wood|glass|slab|stairs|wool|concrete|brick|stone|ore)$/,'$1 $2'):trans(ALL_MATERIAL_NAMES[id as VoxelItem]||id,languageMode);
 const recipeName=(r:typeof WORKSHOP_RECIPES[number])=>hasSandboxItemName(r.output)?name(r.output)
   :languageMode==='ENGLISH'?r.id.replaceAll('-',' '):trans(r.name,languageMode);
 const labels:Record<string,string>={circuit:L('魔晶回路','Circuits','ましょうかいろ'),machines:L('信号装置','Devices','しんごうそうち'),
   railway:L('鉄道','Railway','てつどう'),logistics:L('物流・加工','Logistics','ぶつりゅう・かこう'),fluids:L('水と溶岩','Water and lava','みずとようがん'),
   alchemy:L('魔法設備','Magic stations','まほうせつび')};
 const station=(s:string)=>s==='hand'?L('手作業','By hand','てさぎょう'):name(s);
 const purpose=(id:string)=>{
  if(id==='hydroponic_bed')return L('地表に置き、クワで農地にする。隣に水を流すか、灌漑タンクで給水します。','Place at ground level and till it with a hoe. Supply water from an adjacent channel or an irrigation tank.','ちひょうにおいてクワでのうちにします。となりのみずか、かんがいタンクできゅうすいします。');
  if(id==='brew_cauldron')return L('薬草エキスや探索用ポーションを作れます。','Make herbal essence and exploration potions here.','やくそうエキスやたんさくようポーションをつくれます。');
  if(id==='summoning_altar')return L('近くで装備と薬を開くと、異世界の素材で使い魔を呼べます。','Open Tools and potions nearby to summon a familiar with realm materials.','ちかくでそうびとくすりをひらくと、いせかいのそざいでつかいまをよべます。');
  const special:Record<string,string>={shovel:L('土・砂・雪・粘土・砂利の採掘を省エネルギー化。','Reduces energy for digging soil, sand, snow, clay and gravel.','つち・すな・ゆきなどをすくないエネルギーでほれます。'),axe:L('木材や木製設備の解体を省エネルギー化。','Reduces energy for chopping wood and wooden stations.','きやもくせいのせつびをすくないエネルギーでこわせます。'),pickaxe:L('石材・鉱石の採掘を省エネルギー化。','Reduces energy for mining stone and ores.','いしやこうせきをすくないエネルギーでほれます。'),hoe:L('地面を耕して農地を作る。','Tills ground into farmland.','じめんをたがやしてはたけをつくります。'),workbench:L('道具・建材・設備を加工する作業設備。','Crafting station for tools, blocks and equipment.'),furnace:L('燃料を消費して鉱石や砂などを精錬する。','Smelts ores and sand using fuel.'),chest:L('素材を共有・保管する。','Stores and shares materials.'),composter:L('葉や果実から有機肥料を加工する。','Processes leaves and fruit into fertilizer.'),irrigator:L('近くの水源から周囲の畑に給水する。','Irrigates nearby farmland using a water source.'),fertilizer:L('1個を農園の堆肥3個に変換する。','Converts one item into three farm compost.'),coal:L('精錬の燃料・たいまつの材料。','Smelting fuel and torch ingredient.'),charcoal:L('精錬の燃料・たいまつの材料。','Smelting fuel and torch ingredient.')};
  if(special[id])return special[id];
  const uses=WORKSHOP_RECIPES.filter(r=>Object.hasOwn(r.cost,id));
  const building=Object.hasOwn(VOXEL_CATALOG,id)?L('建築・装飾に設置できます。','Place for building and decoration.','けんちくやかざりにつかえます。'):'';
  return [building,uses.length?L('加工先: ','Used to craft: ','つくれるもの: ')+uses.slice(0,4).map(recipeName).join(' / '):''].filter(Boolean).join(' ');
 };
 useEffect(()=>{const previous=document.activeElement as HTMLElement;root.current?.querySelector<HTMLElement>('[data-workshop-close]')?.focus();return()=>previous?.focus?.();},[]);
 const chest=nearbyWorkshop(world,me,'chest'),stock=chest?world.voxels?.containers?.[voxelKey(chest.x,chest.y,chest.z)]?.items??{}:{};
 const matches=(s:string)=>s.toLowerCase().includes(query.trim().toLowerCase());
 const recipeGroup=(r:typeof WORKSHOP_RECIPES[number])=>VOXEL_CATALOG[r.output as CatalogBlock]?.group??(/^(minecart|rowboat|cargo_boat|bamboo_raft|cargo_raft|glider_)/.test(r.output)?'railway':r.output.includes('bucket')?'fluids':/draught|essence|imprint_book/.test(r.output)?'alchemy':r.output==='crystal_powder'?'circuit':r.output==='fertilizer'||r.output==='bottled_honey'?'farm':'workshop');
 const recipeAmount=(r:typeof WORKSHOP_RECIPES[number])=>r.tier||r.output==='hoe'?1:batch;
 const bucketItems=onChooseBucket&&(group==='all'||group==='fluids')?BUCKET_ITEMS.filter(b=>(!owned||(bag[b]||0)>0)&&(matches(name(b))||matches(b))):[];
 const materialList=[...bucketItems,...browseBlocks.filter(b=>(group==='all'||VOXEL_CATALOG[b].group===group)&&(!owned||(bag[b]||0)>0)&&(matches(name(b))||matches(b)))];
 const recipeList=WORKSHOP_RECIPES.filter(r=>(craftGroup==='all'||recipeGroup(r)===craftGroup)&&(!readyOnly||workshopStatus(world,me,r,recipeAmount(r))==='ready')&&(matches(recipeName(r))||matches(r.id)||matches(name(r.output))));
 const activeMaterial=materialList.find(b=>b===selectedMaterial);
 const activeRecipe=recipeList.find(r=>r.id===selectedRecipe);
 const activeAmount=activeRecipe?recipeAmount(activeRecipe):1;
 const activeStatus=activeRecipe?workshopStatus(world,me,activeRecipe,activeAmount):'';
 const inventoryTab=tab==='materials'||tab==='craft';
 const searchable=inventoryTab||tab==='storage';
 const statusLabel=(s:string)=>({ready:L('作る','Craft','つくる'),station:L('設備が必要','Station needed','せつびがひつよう'),owned:L('装備済み','Equipped','そうびずみ'),materials:L('素材不足','Need materials','そざいぶそく'),fuel:L('燃料不足','Need fuel','ねんりょうぶそく'),energy:L('エネルギー不足','Need energy','エネルギーぶそく')})[s];
 return <div className="voxel-workshop-overlay" onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')onClose();}}><section ref={root} className="voxel-workshop voxel-compact" data-inventory={inventoryTab} data-searchable={searchable} role="dialog" aria-modal="true" aria-label={L('建築工房','Builder workshop','けんちくこうぼう')}>
  <header><div><small>BUILD • CRAFT • GROW</small><h2>{L('建築工房','Builder workshop','けんちくこうぼう')}</h2></div><button data-workshop-close aria-label={L('閉じる','Close','とじる')+' ×'} onClick={onClose}>×</button></header>
  <nav>{[['materials','建材','Materials','けんざい'],['craft','クラフト','Craft','クラフト'],['storage','収納','Storage','しゅうのう'],['gear','装備と薬','Tools and potions','そうびとくすり'],['farm','農業','Farming','のうぎょう'],['research','技術研究','Research','ぎじゅつけんきゅう'],['blueprints','設計図','Blueprints','せっけいず'],['admin','ワールド管理','World management','ワールドかんり']].filter(([id])=>id==='admin'?sandboxHost(world,selfId):!['blueprints','gear'].includes(id)||world.gameMode==='COOP').map(([id,ja,en,hi])=><button key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setQuery('');}}>{L(ja,en,hi)}</button>)}</nav>
  {searchable&&<div className="voxel-workshop-tools"><div className="voxel-search"><span aria-hidden="true">⌕</span><input aria-label={L('素材を検索','Search materials','そざいをけんさく')} placeholder={L('名前で検索…','Search by name…','なまえでけんさく…')} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label={L('検索を消す','Clear search','けんさくをけす')} onClick={()=>setQuery('')}>×</button>}</div>{inventoryTab&&<><select aria-label={L('素材カテゴリ','Material category','そざいカテゴリ')} value={tab==='materials'?group:craftGroup} onChange={e=>tab==='materials'?setGroup(e.target.value):setCraftGroup(e.target.value)}><option value="all">{L('すべて','All','すべて')}</option>{Object.entries(BLOCK_GROUPS).map(([id,label])=><option value={id} key={id}>{labels[id] ?? (languageMode==='ENGLISH'?id:trans(label,languageMode))}</option>)}</select><label className="voxel-filter"><input type="checkbox" checked={tab==='materials'?owned:readyOnly} onChange={e=>tab==='materials'?setOwned(e.target.checked):setReadyOnly(e.target.checked)}/>{tab==='materials'?L('所持素材','Owned','もっているもの'):L('作成可能','Craftable','つくれるもの')}</label></>}</div>}
  <div className="voxel-workshop-scroll">
  {tab==='research'&&<TechnologyResearchPanel world={world} player={me} languageMode={languageMode} send={send}/>}
  {tab==='gear'&&<WorkshopEquipmentPanel world={world} player={me} languageMode={languageMode} send={send}/>}
  {tab==='admin'&&sandboxHost(world,selfId)&&<SandboxPanel world={world} player={me} languageMode={languageMode} send={send}/>}
  {tab==='blueprints'&&<BlueprintPanel world={world} player={me} languageMode={languageMode} send={send}
    onPreview={onBlueprintPreview ? value=>{onBlueprintPreview(value);onClose();} : undefined}/>}
  {inventoryTab&&<div className="voxel-inventory-layout" data-selected={!!(activeMaterial||activeRecipe)}>
   <div className="voxel-inventory-list" key={tab}>
    {tab==='materials'?<div className="voxel-material-grid voxel-slot-grid">{materialList.map(b=><button className="voxel-slot" key={b} data-material={b} data-item-name={name(b)} data-item-count={bag[b]||0} aria-label={name(b)} aria-pressed={activeMaterial===b} title={name(b)} onClick={()=>setSelectedMaterial(b)}><VoxelIcon block={b}/>{(bag[b]||0)>0&&<span className="voxel-slot-count">{bag[b]}</span>}</button>)}</div>:<div className="voxel-recipe-grid voxel-slot-grid">{recipeList.map(r=>{const status=workshopStatus(world,me,r,recipeAmount(r));return <article key={r.id} data-material={r.output} data-recipe={r.id}><button className="voxel-slot" data-ready={status==='ready'} aria-pressed={activeRecipe?.id===r.id} aria-label={recipeName(r)+' ×'+r.count*recipeAmount(r)} title={recipeName(r)} onClick={()=>setSelectedRecipe(r.id)}><VoxelIcon block={r.output}/><span className="voxel-slot-count">×{r.count*recipeAmount(r)}</span>{status!=='ready'&&<span className="voxel-slot-lock" aria-hidden="true">!</span>}</button></article>;})}</div>}
    {!(tab==='materials'?materialList.length:recipeList.length)&&<p className="voxel-empty">{L('該当するアイテムがありません。','No matching items.','あてはまるアイテムがありません。')}</p>}
   </div>
   <aside className="voxel-selection" aria-label={L('アイテム詳細','Item details','アイテムしょうさい')}>
    {activeMaterial?<><div className="voxel-detail-heading"><VoxelIcon block={activeMaterial}/><div><h3>{name(activeMaterial)}</h3><small>{L('所持数','Owned','しょじすう')} {bag[activeMaterial]||0}</small></div><button className="voxel-detail-dismiss" aria-label={L('詳細を閉じる','Close details','しょうさいをとじる')} onClick={()=>setSelectedMaterial('')}>×</button></div><p className="voxel-detail-purpose">{purpose(activeMaterial)}</p><button className="voxel-primary" disabled={isHotbarBucket(activeMaterial)&&!bag[activeMaterial]} onClick={()=>{if(isHotbarBucket(activeMaterial))onChooseBucket?.(activeMaterial);else onChoose(activeMaterial);onClose();}}>{L('登録','Assign','とうろく')}</button></>:activeRecipe?<><div className="voxel-detail-heading"><VoxelIcon block={activeRecipe.output}/><div><h3>{recipeName(activeRecipe)} ×{activeRecipe.count*activeAmount}</h3><small>{station(activeRecipe.station)}{activeRecipe.station==='furnace'?' · '+L('燃料1個/回・エネルギー0.1/回','1 fuel and 0.1 energy per batch','ねんりょう1こ・エネルギー0.1/かい'):''}</small></div><button className="voxel-detail-dismiss" aria-label={L('詳細を閉じる','Close details','しょうさいをとじる')} onClick={()=>setSelectedRecipe('')}>×</button></div><p className="voxel-detail-purpose">{purpose(activeRecipe.output)}</p><ul className="voxel-ingredients">{Object.entries(activeRecipe.cost).map(([item,n])=><li key={item} data-enough={(bag[item as VoxelItem]||0)>=n!*activeAmount}><VoxelIcon block={item}/><span>{name(item)}</span><b>{bag[item as VoxelItem]||0}/{n!*activeAmount}</b></li>)}</ul><div className="voxel-craft-actions"><select aria-label={L('作成回数','Craft batches','つくるかいすう')} value={activeAmount} disabled={!!activeRecipe.tier||activeRecipe.output==='hoe'} onChange={e=>setBatch(Number(e.target.value))}>{[1,4,16].map(n=><option key={n} value={n}>{n} ×</option>)}</select><button className="voxel-primary" disabled={activeStatus!=='ready'} onClick={()=>send({type:'voxel-craft',recipe:activeRecipe.id,amount:activeAmount})}>{statusLabel(activeStatus)||activeStatus}</button></div></>:<p className="voxel-empty">{tab==='materials'?L('建材を選んで登録します。','Select a material to assign.','けんざいをえらんでとうろくします。'):L('アイテムを選ぶとレシピを表示します。','Select an item to see its recipe.','アイテムをえらぶとレシピがでます。')}</p>}
   </aside>
  </div>}
  {tab==='storage'&&<><p>{chest?L('近くの共有チェスト · 24種類 × 各64個。中身が残っている間は破壊できません。','Nearby shared chest · 24 stacks of 64. Empty it before breaking.','ちかくのきょうゆうチェスト · 24しゅるい × 64こ。なかみをだしてからこわせます。'):L('チェストを作って設置し、近づいてください。','Craft and place a chest, then stand nearby.','チェストをつくっておき、ちかづいてください。')}</p>{chest&&<div className="voxel-storage-list">{(Object.keys(ALL_MATERIAL_NAMES) as VoxelItem[]).filter(k=>((bag[k]||0)>0||(stock[k]||0)>0)&&matches(name(k))).map(k=><article key={k} data-material={k} data-item-name={name(k)} data-item-count={bag[k]||0}><VoxelIcon block={k}/><strong>{name(k)}</strong><span>{L('手持ち','Bag','てもち')} {bag[k]||0} · {L('箱','Chest','はこ')} {stock[k]||0}</span>{[1,8].map(n=><React.Fragment key={n}><button disabled={(bag[k]||0)<n||(stock[k]||0)+n>64} onClick={()=>send({type:'voxel-storage',...chest,item:k,amount:n,direction:'deposit'})}>＋{n} →</button><button disabled={(stock[k]||0)<n} onClick={()=>send({type:'voxel-storage',...chest,item:k,amount:n,direction:'withdraw'})}>← {n}</button></React.Fragment>)}</article>)}</div>}</>}
  {tab==='farm'&&<><div className="voxel-farm-guide"><h3>{L('育てて、加工して、また植える','Grow, process and replant','そだてて、かこうして、またうえる')}</h3><p>{L('クワで地上を耕し、農園メニューから種まき・収穫。葉や果実は堆肥箱で有機肥料へ。灌漑タンクは水辺から4マス以内に置くと、周囲3マスの同じ高さの畑に給水します。','Till surface soil with a hoe, then plant and harvest in the farm menu. Compost leaves or fruit. A tank within 4 cells of water irrigates plots within 3 cells at a similar height.','クワでじめんをたがやし、のうえんでたねまき・しゅうかく。はやくだものをたいひばこでひりょうにします。みずべから4マスいないのタンクが、まわり3マスのはたけにみずをあげます。')}</p><button disabled={!(bag.fertilizer!>0)} onClick={()=>send({type:'voxel-compost'})}>{L('有機肥料1個 → 農園の堆肥3個','1 fertilizer → 3 farm compost','ひりょう1こ → のうえんのたいひ3こ')} ({bag.fertilizer||0})</button><p>{L('灌漑中の農地','Irrigated plots','かんがいちゅうのはたけ')}: {farm?.plots.filter(p=>{const xy=plotPosition(farm,p);return xy&&irrigatedPlot(world,xy.x,xy.y);}).length||0}</p></div><h3>{L('収穫物2個から種3個を採る','Turn 2 crops into 3 seeds','しゅうかくぶつ2こからたね3こ')}</h3><div className="voxel-material-grid">{CROPS.filter(c=>(farm?.pantry[c.id]?.normal||0)>=2).map(c=><button key={c.id} onClick={()=>send({type:'voxel-seeds',crop:c.id})}>{copy(c.name,languageMode)} → 🌱3</button>)}</div><p>{Object.entries(activeTools(me)).map(([k,v])=>`${k}: ${v}`).join(' · ')}</p></>}
  </div><footer role="status">{me.message||L('建材を選んで、自由に組み立てよう。','Choose materials and start building.','けんざいをえらんで、じゆうにつくろう。')}</footer>
 </section></div>;
}
