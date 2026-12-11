import React from 'react';

type Lang=0|1|2;
type BridgeId=string;
type Span={id:BridgeId; direction:'north'|'east'|'south'|'west'; length:number;start:{x:number;z:number}};
export type BridgePanelOptions={
 lang:Lang; nearby:readonly Span[]; removable:readonly Span[];
 available:{wood:number;stone:number;energy:number};
 cost:{wood:number;stone:number;energy:number}; removalEnergy:number; notice:string;
 selection:{mode:'build'|'remove';id:BridgeId}|null; blocked:boolean;
 canUndo:boolean; canRedo:boolean; onUndo:()=>void; onRedo:()=>void;
 onPreview?:(id:BridgeId|null,mode?:'build'|'remove')=>void;
 onBuild:(id:BridgeId)=>void; onRemove:(id:BridgeId)=>void; onStudy:()=>void;
};
const directions={north:['北','North','きた'],east:['東','East','ひがし'],south:['南','South','みなみ'],west:['西','West','にし']} as const;

export function IslandBridgePanel({lang,nearby,removable,available,cost,removalEnergy,notice,selection:selected,blocked,canUndo,canRedo,onUndo,onRedo,onPreview,onBuild,onRemove,onStudy}:BridgePanelOptions){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const choice=selected&&(selected.mode==='build'?nearby:removable).find(span=>span.id===selected.id);
 const enough=available.wood>=cost.wood&&available.stone>=cost.stone&&available.energy>=cost.energy;
 const choose=(mode:'build'|'remove',id:BridgeId)=>onPreview?.(id,mode);
 const desc=(span:Span)=>`${directions[span.direction][lang]} · ${span.length} ${L('マス','tiles','マス')} (${span.start.x}, ${span.start.z})`;
 const describe=selected?.mode==='remove'?L('橋を撤去します。材料は戻りません。','Remove this bridge? Materials will not be returned.','はしを とりのぞく？ ざいりょうは もどらないよ。'):
  L('プレビューでは材料もエネルギーも使いません。','Previewing does not spend materials or energy.','みほんを みるだけなら ざいりょうも エネルギーも へらないよ。');
 return <div className="island-path-panel island-bridge-panel">
  <p>{L('川のすぐそばに立ち、向こう岸へ渡す方向を選びます。','Stand right beside the river and choose the direction to the other bank.','かわの すぐ そばに たって、むこうぎしへの むきを えらぼう。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('橋づくりの履歴','Bridge edit history','はしづくりの りれき')}>
   <button type="button" data-bridge-undo disabled={blocked||!canUndo} onClick={onUndo}>{L('元に戻す','Undo','もとに もどす')}</button>
   <button type="button" data-bridge-redo disabled={blocked||!canRedo} onClick={onRedo}>{L('やり直す','Redo','やりなおす')}</button>
  </div>
  <div className="island-path-tools" role="group" aria-label={L('かけられる場所','Build sites','はしを かけられる ばしょ')}>
  {nearby.map(s=><button key={s.id} type="button" data-bridge-site={s.id} disabled={blocked} aria-pressed={choice?.id===s.id&&selected?.mode==='build'} onClick={()=>choose('build',s.id)}>{desc(s)}</button>)}
  </div>
  {!nearby.length&&<p>{L('近くに橋をかけられる場所はありません。','No bridge sites are within reach.','ちかくに はしを かけられる ばしょは ないよ。')}</p>}
  {!!removable.length&&<div className="island-path-tools" role="group" aria-label={L('撤去する橋','Bridges to remove','とりのぞく はし')}>
   {removable.map(s=><button key={s.id} type="button" data-bridge-remove={s.id} disabled={blocked} aria-pressed={choice?.id===s.id&&selected?.mode==='remove'} onClick={()=>choose('remove',s.id)}>{desc(s)}</button>)}
  </div>}
  {choice&&selected&&<div className="island-path-detail">
   <p>{desc(choice)}。{describe}</p>
   {selected.mode==='build'&&<>
    <small>{L('木材','Wood','もくざい')} {available.wood}/{cost.wood} · {L('石','Stone','いし')} {available.stone}/{cost.stone} · {L('エネルギー','Energy','エネルギー')} {available.energy}/{cost.energy}</small>
    <button type="button" data-bridge-confirm disabled={blocked||!enough} onClick={()=>onBuild(choice.id)}>{L('橋をかける','Build bridge','はしを かける')}</button>
    {available.energy<cost.energy&&<button type="button" onClick={onStudy}>{L('問題','Study','もんだい')}</button>}
   </>}
   {selected.mode==='remove'&&<><small>{L('エネルギー','Energy','エネルギー')} {available.energy}/{removalEnergy}</small><button type="button" data-bridge-remove-confirm disabled={blocked||available.energy<removalEnergy} onClick={()=>onRemove(choice.id)}>{L('橋を撤去する','Remove bridge','はしを とりのぞく')}</button></>}
  </div>}
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
