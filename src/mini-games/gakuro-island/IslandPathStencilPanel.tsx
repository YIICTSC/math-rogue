import {useState} from 'react';
import {Clipboard,Copy,Trash2} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {islandPathRange,copyIslandPathRange,pasteIslandPathStencil,pathPointKey,type IslandPathStencil} from './islandPathStencil';
import {createIslandPathHistory} from './islandPathHistory';
import {PATH_STYLES} from './islandPaths';
import {ENERGY_PER_ACTION} from './islandEnergy';

type Props={state:IslandState;lang:0|1|2;stencil:IslandPathStencil;onCopy:(s:IslandPathStencil)=>void;onPaste:()=>boolean;onStudy:()=>void};
const grid=[-1,0,1].flatMap(dz=>[-1,0,1].map(dx=>({dx,dz})));

export function IslandPathStencilPanel({state,lang,stencil,onCopy,onPaste,onStudy}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [step,setStep]=useState<'copy'|'paste'>(stencil.length?'paste':'copy');
 const [area,setArea]=useState<IslandPoint[]>([]);
 const [notice,setNotice]=useState('');
 const range=area.length?islandPathRange(state.position,area[0],area[1]??area[0]):[];
 const draft=area.length?copyIslandPathRange(state,area[0],area[1]??area[0]):[];
 const p=step==='paste'&&stencil.length?pasteIslandPathStencil(state,createIslandPathHistory(),stencil):null;
 const ready=p?.code==='placed',copying=step==='copy',chosen=copying?draft:stencil;
 const spent=chosen.reduce((a,c)=>{const m=PATH_STYLES[c.style].material;if(m)a[m]++;return a;},{wood:0,stone:0});
 const select=(point:IslandPoint)=>{setNotice('');setArea(old=>old.length===1?[old[0],point]:[point]);};
 const text=copying?L('囲みたい範囲の角を選びます。道があるマスだけをコピーします。1マスだけでも使えます。','Select the corners of a range. Only paved tiles are copied. You can also copy a single tile.','はんいの すみを えらぼう。みちが ある マスだけ コピーするよ。1マスでも できるよ。'):
 !stencil.length?L('先に道をコピーしてください。','Copy some paths first.','さきに みちを コピーしよう。'):
 ready?L('この並びで敷けます。確定するまでは何も変わりません。','Ready to lay this pattern. Nothing changes until you confirm.','この ならびで おけるよ。きめるまでは なにも かわらないよ。'):
 p?.code==='need-energy'?L('すべて敷くにはエネルギーが足りません。','Not enough energy for the whole pattern.','ぜんぶの マスを おく エネルギーが たりないよ。'):
 p?.code==='no-material'?L('すべて敷くには材料が足りません。','Not enough material for the whole pattern.','ぜんぶの マスを おく ざいりょうが たりないよ。'):
 L('敷けないマスがあります。別の場所で開き直してください。既存の道は上書きしません。','Some tiles are blocked. Walk to another spot and reopen. Existing paths are never replaced.','おけない マスが あるよ。べつの ばしょで ひらきなおそう。いまの みちは そのまま。');
 return <section className="island-path-stencil" data-path-stencil={step}>
  <div className="island-path-tools" role="group" aria-label={L('道の型紙','Path stencil','みちの かたがみ')}>
   <button type="button" data-path-stencil-copy-mode aria-pressed={copying} onClick={()=>{setNotice('');setStep('copy');}}><Copy size={16}/>{L('範囲をコピー','Copy range','はんいを コピー')}</button>
   <button type="button" data-path-stencil-paste-mode aria-pressed={!copying} disabled={!stencil.length} onClick={()=>{setNotice('');setStep('paste');}}><Clipboard size={16}/>{L('型紙を敷く','Lay stencil','かたがみを おく')}{stencil.length? ' · '+stencil.length:''}</button>
  </div>
  <div className="island-path-stencil-body">
   <div className="island-path-stencil-tiles" role="group" aria-label={copying?L('コピーする範囲','Source range','コピーする はんい'):L('貼り付けプレビュー','Destination preview','おく まえの かくにん')}>
    {grid.map(({dx,dz})=>{
     const point={x:state.position.x+dx,z:state.position.z+dz},key=pathPointKey(point);
     const existing=state.customPaths[key],proposed=stencil.find(t=>t.dx===dx&&t.dz===dz)?.style;
     const selected=range.some(t=>pathPointKey(t)===key),style=copying?existing:proposed;
     const label=(dx===0&&dz===0?L('足元','Here','あしもと'):`${point.x+1}, ${point.z+1}`)+' · '+(style?PATH_STYLES[style].names[lang]:L('なし','Empty','なし'));
     const children=<><span className="island-path-stencil-swatch" style={{background:style?PATH_STYLES[style].color:undefined}}/><small>{label}</small></>;
     return copying?<button key={key} type="button" data-path-stencil-cell={key} data-path-stencil-selected={selected} aria-pressed={selected} onClick={()=>select(point)}>{children}</button>:
     <div key={key} data-path-stencil-cell={key} data-path-stencil-tile={proposed??'empty'} data-path-stencil-blocked={Boolean(proposed&&p?.path?.id===key&&!ready)}>{children}</div>;
    })}
   </div>
   <div className="island-path-detail">
    <p data-path-stencil-status={copying?'source':p?.code??'empty'}>{text}</p>
    <small>{L(`${chosen.length}マス・エネルギー ${copying?0:chosen.length*ENERGY_PER_ACTION}`,`${chosen.length} tiles · Energy ${copying?0:chosen.length*ENERGY_PER_ACTION}`,`${chosen.length}マス・エネルギー ${copying?0:chosen.length*ENERGY_PER_ACTION}`)}{!copying&&((spent.wood?' · '+L('木材','Wood','もくざい')+' '+spent.wood:'')+(spent.stone?' · '+L('石','Stone','いし')+' '+spent.stone:''))}</small>
    {copying?<button type="button" data-path-stencil-copy disabled={!draft.length} onClick={()=>{onCopy(draft);setNotice(L('コピーしました。別の場所で道づくりを開くと、この並びを敷けます。','Copied. Walk to a new spot and reopen path building to lay this pattern.','コピーしたよ。べつの ばしょで みちづくりを ひらこう。'));}}><Copy size={16}/>{L('この範囲をコピー','Copy this range','ここを コピー')}</button>:
    <button type="button" data-path-stencil-paste disabled={!ready} onClick={()=>{if(onPaste())setNotice('');}}><Clipboard size={16}/>{L('この場所に敷く','Lay here','ここに おく')}</button>}
    {!copying&&p?.code==='need-energy'&&<button type="button" onClick={onStudy}>{L('問題','Study','もんだい')}</button>}
    {stencil.length>0&&<button type="button" data-path-stencil-clear onClick={()=>{onCopy([]);setStep('copy');setNotice('');setArea([]);}}><Trash2 size={14}/>{L('型紙を消す','Clear stencil','かたがみを けす')}</button>}
   </div>
  </div>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
  <small>{L('型紙は島を出るまで使えます。敷いた道は保存されます。','The stencil lasts until you leave the island. Paved tiles are saved.','かたがみは しまを でるまで つかえるよ。おいた みちは のこるよ。')}</small>
 </section>;
}
