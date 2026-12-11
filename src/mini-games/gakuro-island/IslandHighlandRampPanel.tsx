import React from 'react';
import {HIGHLAND_DIRECTIONS} from './IslandHighlandPanel';
import type {HighlandAccessStyle} from './islandHighlandRamp';
import type {HighlandRampAction,HighlandRampCode} from './islandHighlandRampEdit';

type Props={lang:0|1|2;placed:boolean;selected:number|null;action?:HighlandRampAction;code?:HighlandRampCode;blocked:boolean;
 style:HighlandAccessStyle;onStyle:(style:HighlandAccessStyle)=>void;canUndo:boolean;canRedo:boolean;onUndo:()=>void;onRedo:()=>void;onSelect:(direction:number|null)=>void;onConfirm:()=>void};
export function rampFailure(code:HighlandRampCode,lang:0|1|2){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 if(code==='needs-highland')return L('草地の向こうに高台が必要です。','You need a raised tile beyond the ramp.','くさちの むこうに たかだいが いるよ。');
 if(code==='need-energy')return L('エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。');
 if(code==='too-far'||code==='would-block')return L('坂の低い側まで移動し、通り道を確保してください。','Stand at the low end and keep island routes open.','さかの ひくい ほうへ いって、とおりみちを あけよう。');
 return L('ここでは坂を安全に変更できません。','The ramp cannot be edited safely here.','ここでは あんぜんに さかを かえられないよ。');
}
export function IslandHighlandRampPanel({lang,placed,selected,action,code,blocked,onSelect,onConfirm,style,onStyle,canUndo,canRedo,onUndo,onRedo}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const stairs=style==='stairs';
 const label=stairs?L('高台に登る階段','Highland stairs','たかだいに のぼる かいだん'):L('高台に登る坂','Highland ramp','たかだいに のぼる さか');
 const allowed=code==='placed'||code==='removed';
 return <section data-island-ramp-panel className="island-pond-panel" aria-label={label}>
  <strong>{label}</strong>
  <p>{L('低い側に立ち、草地1マスの先に高台がある方向を選びます。坂か階段を1つ作れます。工事はエネルギー1。','Stand at the base and face a raised tile one grass tile away. Build one ramp or staircase per island. Each edit costs one energy.','ひくい ほうに たち、くさち 1マスの さきに たかだいが ある ほうを えらぼう。さかか かいだんを ひとつ。エネルギーは 1かい 1。')}</p>
  {!placed&&<div className="island-path-tools" role="group" aria-label={L('登り方','Access type','のぼりかた')}>
   <button type="button" data-ramp-style="slope" aria-pressed={!stairs} disabled={blocked} onClick={()=>onStyle('slope')}>{L('なだらかな坂','Smooth ramp','なだらかな さか')}</button>
   <button type="button" data-ramp-style="stairs" aria-pressed={stairs} disabled={blocked} onClick={()=>onStyle('stairs')}>{L('石の階段','Stone stairs','いしの かいだん')}</button>
  </div>}
  <div className="island-path-tools" role="group" aria-label={L('登る方向','Uphill direction','のぼる むき')}>
   {placed?<button type="button" data-ramp-choice="remove" disabled={blocked} aria-pressed={selected===4} onClick={()=>onSelect(4)}>{stairs?L('階段を外す','Remove stairs','かいだんを はずす'):L('坂を外す','Remove ramp','さかを はずす')}</button>:
    HIGHLAND_DIRECTIONS.map(({label},i)=><button type="button" data-ramp-choice={i} key={i} disabled={blocked} aria-pressed={selected===i} onClick={()=>onSelect(i)}>
     {label[lang]}
    </button>)}
  </div>
  <div className="island-path-tools" role="group" aria-label={L('坂・階段の工事履歴','Access construction history','さか・かいだんの こうじの きろく')}>
   <button type="button" data-ramp-undo disabled={blocked||!canUndo} onClick={onUndo}>{L('坂・階段を元に戻す','Undo access edit','さか・かいだんを もとに もどす')}</button>
   <button type="button" data-ramp-redo disabled={blocked||!canRedo} onClick={onRedo}>{L('坂・階段をやり直す','Redo access edit','さか・かいだんを やりなおす')}</button>
  </div>
  {action&&<div className="island-pond-confirm">
   <p>{allowed?L('地図のマスで工事を確定しますか？','Confirm the edit at the marked tile?','ちずの マスで こうじを きめる？'):code?rampFailure(code,lang):null}</p>
   <div className="island-path-tools">
    <button type="button" data-ramp-confirm disabled={blocked||!allowed} onClick={onConfirm}>{stairs?(action.kind==='place'?L('階段を作る','Build stairs','かいだんを つくる'):L('階段を撤去する','Dismantle stairs','かいだんを とる')):
     action.kind==='place'?L('坂をかける','Build ramp','さかを かける'):L('坂を撤去する','Dismantle ramp','さかを とる')}</button>
    <button type="button" onClick={()=>onSelect(null)}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
 </section>;
}
