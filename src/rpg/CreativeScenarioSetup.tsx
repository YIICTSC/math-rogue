import React,{useMemo,useState} from 'react';
import {Flag,Hammer,Shield,Users,Wind} from 'lucide-react';
import type {LanguageMode} from '../types';
import type {CreativeScenarioV1} from './creativeScenario';
import {ALL_MATERIAL_NAMES,type VoxelItem} from './voxelCatalog';
import {CREATIVE_SCENARIO_MAX_STARTING_ITEMS,CREATIVE_SCENARIO_MAX_STARTING_QUANTITY,parseCreativeScenario} from './creativeScenario';
import {copy} from './town/catalog';
import './creativeScenarioSetup.css';

type Rules=CreativeScenarioV1['rules'];
type GoalMode='none'|'first'|'all';
type Axis='x'|'y'|'z';
type Props={
 languageMode:LanguageMode;
 world:CreativeScenarioV1['world'];
 name:string;
 initialRules?:Rules;
 supported:Readonly<{goal:boolean;pvp:boolean}>;
 onLaunch:(scenario:CreativeScenarioV1)=>void;
 onSave?:(scenario:CreativeScenarioV1,title:string)=>boolean;
 onBack:()=>void;
};

export default function CreativeScenarioSetup({languageMode,world,name,initialRules,supported,onLaunch,onSave,onBack}:Props){
 const t=(ja:string,en:string,hi:string)=>copy({ja,en,hi},languageMode);
 const [materials,materialSet]=useState<Rules['materials']>(initialRules?.materials??'gather');
 const [gameTitle,setGameTitle]=useState(name);
 const [startingItems,setStartingItems]=useState(initialRules?.startingItems??[]);
 const [item,setItem]=useState<VoxelItem>('wood');
 const [quantity,setQuantity]=useState('8');
 const [allowBuild,setBuild]=useState(initialRules?.allowBuild??true);
 const [allowBreak,setBreak]=useState(initialRules?.allowBreak??true);
 const [saveResult,setSaveResult]=useState<'saved'|'failed'>();
 const [allowFlight,flightSet]=useState(initialRules?.allowFlight??false);
 const [goal,goalSet]=useState<GoalMode>(initialRules?.goal?.mode??'none');
 const [combat,combatSet]=useState<Rules['combat']>(initialRules?.combat??'off');
 const [point,setPoint]=useState<Record<Axis,string>>(()=>initialRules?.goal?{
  x:String(initialRules.goal.position.x),y:String(initialRules.goal.position.y),z:String(initialRules.goal.position.z),
 }:{x:'',y:'',z:''});
 const [invalid,setInvalid]=useState(false);
 const coordFilled=(['x','y','z'] as const).every(k=>/^-?\d+$/.test(point[k].trim()));
 const scenario=useMemo(()=>{
  if(goal!=='none'&&!coordFilled)return null;
  return parseCreativeScenario({version:1,world,rules:{materials,allowFlight,allowBuild,allowBreak,combat,...(materials==='starter'?{startingItems}:{}) ,
   goal:goal==='none'?null:{mode:goal,position:{x:Number(point.x),y:Number(point.y),z:Number(point.z)}},
  }});
 },[world,materials,allowFlight,allowBuild,allowBreak,combat,goal,point,coordFilled,startingItems]);
 const ready=Boolean(scenario)&&(supported.goal||goal==='none')&&(supported.pvp||combat==='off');
 const submit=(event:React.FormEvent)=>{
  event.preventDefault();
  if(!ready||!scenario){setInvalid(true);return;}
  if(onSave){setSaveResult(onSave(scenario,gameTitle)?'saved':'failed');return;}
  onLaunch(scenario);
 };
 return <section className="creative-scenario-setup" data-creative-scenario-setup aria-label={t('ルール付きワールド','Custom rules world','ルールつき ワールド')}>
  <div className="creative-scenario-header">
   <button type="button" onClick={onBack}>{t('クリエイトモードへ','Back to Create Mode','クリエイトモードへ')}</button>
   <h1>{t('ルール付きワールド','Custom rules world','ルールつき ワールド')}</h1>
   <p>{t('ホストのワールドに、みんなで遊ぶためのルールを設定します。','Set the rules for everyone playing in the host’s world.','ホストの ワールドで、みんなが あそぶ ルールを きめます。')}</p>
  </div>
  <form onSubmit={submit}>
   <div className="creative-scenario-source">
    <Hammer aria-hidden="true"/>
    <div><strong>{name}</strong><small>{t('保存済みの地形と建築をコピーします。持ち物や元のセーブは変わりません。','Copies saved terrain and construction. Inventories and the original save are not changed.','ほぞんした ばしょと たてものを コピーします。もちものや もとの セーブは かわりません。')}</small></div>
   </div>
   {onSave&&<p><label>{t('ゲーム名','Game name','ゲームの なまえ')} <input name="game-title" value={gameTitle} maxLength={48} onChange={e=>setGameTitle(e.currentTarget.value)}/></label></p>}
   <fieldset><legend><Hammer aria-hidden="true"/>{t('素材','Materials','そざい')}</legend>
    <label><input name="materials" type="radio" value="gather" checked={materials==='gather'} onChange={()=>materialSet('gather')}/>{t('現地で集める','Gather in the world','げんちで あつめる')}</label>
    <label><input name="materials" type="radio" value="infinite" checked={materials==='infinite'} onChange={()=>materialSet('infinite')}/>{t('無限に使える','Unlimited stock','むげんに つかえる')}</label>
    <label><input name="materials" type="radio" value="starter" checked={materials==='starter'} onChange={()=>materialSet('starter')}/>{t('最初に配る','Starting supplies','はじめに くばる')}</label>
    {materials==='starter'&&<>
     <label>{t('配る素材','Supply','くばる そざい')} <select value={item} onChange={e=>setItem(e.currentTarget.value as VoxelItem)}>{(Object.keys(ALL_MATERIAL_NAMES) as VoxelItem[]).map(id=><option key={id} value={id}>{ALL_MATERIAL_NAMES[id]}</option>)}</select></label>
     <label>{t('個数','Quantity','かず')} <input type="number" min={1} max={CREATIVE_SCENARIO_MAX_STARTING_QUANTITY} step={1} value={quantity} onChange={e=>setQuantity(e.currentTarget.value)}/></label>
     <button type="button" disabled={!/^[1-9]\d*$/.test(quantity)||+quantity>CREATIVE_SCENARIO_MAX_STARTING_QUANTITY||(startingItems.length>=CREATIVE_SCENARIO_MAX_STARTING_ITEMS&&!startingItems.some(row=>row.item===item))} onClick={()=>setStartingItems(current=>[...current.filter(row=>row.item!==item),{item,quantity:+quantity}])}>{t('リストに入れる','Add to list','リストに いれる')}</button>
     <ul>{startingItems.map(row=><li key={row.item}>{ALL_MATERIAL_NAMES[row.item]} × {row.quantity} <button type="button" aria-label={ALL_MATERIAL_NAMES[row.item]+' '+t('を取り消す','Remove','を けす')} onClick={()=>setStartingItems(current=>current.filter(value=>value.item!==row.item))}>×</button></li>)}</ul>
    </>}
   </fieldset>
   <fieldset><legend><Hammer aria-hidden="true"/>{t('建築と採取','Build and break','つくる・こわす')}</legend>
    <label><input name="allow-build" type="checkbox" checked={allowBuild} onChange={e=>setBuild(e.currentTarget.checked)}/>{t('建築を許可する','Allow building','ブロックを おける')}</label>
    <label><input name="allow-break" type="checkbox" checked={allowBreak} onChange={e=>setBreak(e.currentTarget.checked)}/>{t('ブロックの破壊を許可する','Allow breaking blocks','ブロックを こわせる')}</label>
   </fieldset>
   <fieldset><legend><Wind aria-hidden="true"/>{t('飛行','Flight','ひこう')}</legend>
    <label><input name="allow-flight" type="checkbox" checked={allowFlight} onChange={e=>flightSet(e.currentTarget.checked)}/>{t('飛行を許可する','Allow flight','そらを とべる')}</label>
   </fieldset>
   <fieldset><legend><Flag aria-hidden="true"/>{t('ゴール競争','Goal race','ゴール きょうそう')}</legend>
    <label>{t('勝利条件','Win condition','かちの じょうけん')} <select name="goal" value={goal} onChange={e=>goalSet(e.currentTarget.value as GoalMode)} disabled={!supported.goal}>
     <option value="none">{t('競争なし','No race','きょうそう なし')}</option>
     <option value="first">{t('最初にゴールした人が勝ち','First to the goal wins','いちばんに ゴールした ひとの かち')}</option>
     <option value="all">{t('全員の到着順を記録','Record everyone’s finish order','みんなの ゴールの じゅんを きろく')}</option>
    </select></label>
    {goal!=='none'&&<div className="creative-scenario-coordinates">{(['x','y','z'] as const).map(axis=><label key={axis}>
     {axis.toUpperCase()} <input required name={'goal-'+axis} type="number" step={1} value={point[axis]} onChange={e=>setPoint({...point,[axis]:e.currentTarget.value})} disabled={!supported.goal}/>
    </label>)}</div>}
    {!supported.goal&&<small>{t('この開発版ではゴール競争はまだ利用できません。','Goal races are not available in this development build yet.','この かいはつばんでは ゴール きょうそうは まだ つかえません。')}</small>}
   </fieldset>
   <fieldset><legend><Shield aria-hidden="true"/>{t('参加者同士の対戦','Player combat','さんかしゃ どうしの たいせん')}</legend>
    <label>{t('対戦のルール','Combat rule','たいせんの ルール')} <select name="combat" value={combat} onChange={e=>combatSet(e.currentTarget.value as Rules['combat'])} disabled={!supported.pvp}>
     <option value="off">{t('対戦しない','No player combat','たいせんしない')}</option>
     <option value="pvp">{t('参加者同士の対戦を許可','Allow combat between players','さんかしゃ どうしで たいせんできる')}</option>
     <option value="last-standing">{t('最後の1人までの勝ち抜き','Last player standing','さいごの ひとりまで かちぬき')}</option>
    </select></label>
    {!supported.pvp&&<small>{t('この開発版では対戦はまだ利用できません。','Player combat is not available in this development build yet.','この かいはつばんでは たいせんは まだ つかえません。')}</small>}
   </fieldset>
   {invalid&&!ready&&<p role="alert">{t('開始地点・ゴール・利用できるルールを確認してください。','Check the start, goal, and available rules.','スタートと ゴール、つかえる ルールを たしかめてください。')}</p>}
   {onSave&&<button type="submit" disabled={!ready||!gameTitle.trim()}>{t('マイゲームに保存','Save to My Games','マイゲームに ほぞん')}</button>}
   {saveResult==='failed'&&<p role="alert">{t('保存できませんでした。名前や空き容量を確認してください。','Could not save. Check the name and available storage.','ほぞんできませんでした。なまえや あきようりょうを たしかめてください。')}</p>}
   {saveResult==='saved'&&<p role="status">{t('マイゲームに保存しました。','Saved to My Games.','マイゲームに ほぞんしました。')}</p>}
   <button type={onSave?"button":"submit"} className="creative-scenario-create" onClick={onSave?()=>{if(ready&&scenario)onLaunch(scenario);else setInvalid(true);}:undefined}><Users aria-hidden="true"/>{t('このワールドで部屋を作る','Host this world','この ワールドで へやを つくる')}</button>
  </form>
 </section>;
}
