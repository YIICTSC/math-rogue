import React from 'react';
import {Undo2,Redo2} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {ISLAND_HIGHLAND_EDIT_ENERGY,type HighlandEditCode,type IslandHighlandAction} from './islandHighlandEdit';
import type {HighlandHistoryCode} from './islandHighlandHistory';
import {isIslandHighlandTile,MAX_ISLAND_HIGHLANDS} from './islandHighlandTopology';
import './islandPondPanel.css';

export const HIGHLAND_DIRECTIONS=[
 {dx:0,dz:-1,label:['北','North','きた']},
 {dx:1,dz:0,label:['東','East','ひがし']},
 {dx:0,dz:1,label:['南','South','みなみ']},
 {dx:-1,dz:0,label:['西','West','にし']},
] as const;
type Lang=0|1|2;
const copy:Partial<Record<HighlandHistoryCode,readonly [string,string,string]>>={
 'occupied':['道や設備、住民などがいるマスは造成できません。','A path, object, resident or other site uses this tile.','みちや どうぐ、じゅうみんが いる マスは かえられないよ。'],
 'would-block':['島の通り道をふさぐため、ここは変更できません。','This edit would block an island route.','しまの とおりみちが ふさがるから、ここは かえられないよ。'],
 limit:['これ以上は高台を広げられません。','Your island has reached the highland limit.','これいじょう たかだいを ひろげられないよ。'],
 'need-energy':['エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。'],
 'energy-full':['エネルギーを返せないため、元に戻せません。','There is no room to refund the energy.','エネルギーを かえせないから、もどせないよ。'],
 'history-conflict':['地形が変わったため、操作をやり直せません。','The terrain has changed. This edit cannot be replayed.','じめんが かわったから、その そうさは できないよ。'],
 'no-history':['この操作の履歴はありません。','There is no edit to replay.','この そうさの りれきは ないよ。'],
 'too-far':['対象のマスの隣に立ってください。','Stand next to the selected tile.','その マスの となりに たとう。'],
};
export const highlandFailure=(code:HighlandHistoryCode,lang:Lang)=>
 (copy[code]??['この場所は造成できません。','This tile cannot be edited.','この ばしょは かえられないよ。'])[lang];
type HistoryProps={lang:Lang;canUndo:boolean;canRedo:boolean;blocked:boolean;onUndo:()=>void;onRedo:()=>void};
export function IslandHighlandHistoryControls({lang,canUndo,canRedo,blocked,onUndo,onRedo}:HistoryProps){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 return <div className="island-path-tools island-outdoor-history" role="group" aria-label={L('高台づくりの履歴','Highland edit history','たかだいづくりの りれき')}>
  <button type="button" data-highland-undo disabled={blocked||!canUndo} onClick={onUndo}><Undo2 size={18}/>{L('元に戻す','Undo','もとに もどす')}</button>
  <button type="button" data-highland-redo disabled={blocked||!canRedo} onClick={onRedo}><Redo2 size={18}/>{L('やり直す','Redo','やりなおす')}</button>
  <small>{L('今回のプレイ中だけ','This play session only','いまの プレイの あいだだけ')}</small>
 </div>;
}
type Props={state:IslandState;lang:Lang;direction:number|null;action?:IslandHighlandAction;code?:HighlandEditCode;notice:string;blocked:boolean;
 onTile:(i:number|null)=>void;onConfirm:()=>void;onBack:()=>void;onStudy:()=>void};
export function IslandHighlandPanel({state,lang,direction,action,code,notice,blocked,onTile,onConfirm,onBack,onStudy}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const allowed=code==='raised'||code==='lowered';
 const raised=state.raisedTerrain?.length??0;
 const kindLabel=(point:IslandPoint)=>isIslandHighlandTile(state,point)?L('平らに戻す','Lower','たいらに もどす'):L('一段上げる','Raise','いちだん あげる');
 return <div className="island-pond-panel" data-highland-panel>
  <p>{L('隣の草地を一段高くします。坂をかけると高台に登れます。通り道や大切な場所は変更できません。','Raise the grass beside you by one level. Build a ramp to climb a highland. Routes and important sites are protected.','となりの くさちを いちだん たかくしよう。さかを かけると のぼれるよ。たいせつな ばしょは かえられないよ。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('隣の候補','Adjacent sites','となりの ばしょ')}>
   {HIGHLAND_DIRECTIONS.map(({dx,dz,label},i)=>{
    const point={x:state.position.x+dx,z:state.position.z+dz};
    return <button type="button" key={i} data-highland-choice={i} aria-pressed={direction===i} disabled={blocked} onClick={()=>onTile(i)}>
      {label[lang]} · {kindLabel(point)} ({point.x}, {point.z})
    </button>;
   })}
  </div>
  <p>{L('造成したマス','Raised tiles','たかくした マス')} <strong data-island-highland-count>{raised}</strong> / {MAX_ISLAND_HIGHLANDS}　{L('消費エネルギー','Energy per edit','つかう エネルギー')} {ISLAND_HIGHLAND_EDIT_ENERGY}</p>
  {action&&<div className="island-pond-confirm">
   <p>{allowed?(action.kind==='raise'?L('このマスを一段上げますか？','Raise this tile?','この マスを いちだん あげる？'):L('このマスを元の高さに戻しますか？','Restore this tile to its original level?','この マスを もとの たかさに もどす？')):code?highlandFailure(code,lang):null}</p>
   <div className="island-path-tools">
    <button type="button" data-highland-confirm disabled={blocked||!allowed} onClick={onConfirm}>{kindLabel(action.point)}</button>
    <button type="button" onClick={()=>onTile(null)}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  <div className="island-path-tools">
   <button type="button" onClick={onBack}>{L('島の地図に戻る','Back to island map','しまの ちずに もどる')}</button>
   {state.energy<ISLAND_HIGHLAND_EDIT_ENERGY&&<button type="button" disabled={blocked} onClick={onStudy}>{L('問題でエネルギーを回復','Study to gain energy','もんだいで エネルギーを ふやす')}</button>}
  </div>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
