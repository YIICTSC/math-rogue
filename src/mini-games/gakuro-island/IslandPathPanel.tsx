import React from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,BookOpen,Footprints,Pickaxe,Redo2,Undo2} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {PATH_STYLES,PATH_STYLE_IDS,previewIslandPath,type PathStyle} from './islandPaths';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {isIslandPondTile} from './islandPondTopology';
import './islandPathPanel.css';

export type IslandPathTool=PathStyle|'remove';
type Props={state:IslandState;target:IslandPoint;tool:IslandPathTool;lang:0|1|2;notice:string;onTarget:(p:IslandPoint)=>void;onTool:(tool:IslandPathTool)=>void;onConfirm:()=>void;onStudy:()=>void;canUndo:boolean;canRedo:boolean;onUndo:()=>void;onRedo:()=>void};
const directions=[{x:0,z:-1,place:2,Icon:ArrowUp,names:['上','North','うえ']},{x:-1,z:0,place:4,Icon:ArrowLeft,names:['左','West','ひだり']},
 {x:0,z:0,place:5,Icon:Footprints,names:['足元','Here','あしもと']},{x:1,z:0,place:6,Icon:ArrowRight,names:['右','East','みぎ']},
 {x:0,z:1,place:8,Icon:ArrowDown,names:['下','South','した']}];
export function IslandPathPanel({state,target,tool,lang,notice,onTarget,onTool,onConfirm,onStudy,canUndo,canRedo,onUndo,onRedo}:Props){
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const pond=isIslandPondTile(state,target),outdoor=isIslandOutdoorOccupied(state,target);
 const shape=tool==='remove'?null:tool,preview=previewIslandPath(state,target,shape),ready=!pond&&!outdoor&&(preview.code==='placeable'||preview.code==='removable');
 const label=outdoor?L('屋外設備には道を敷けません。','A fixture occupies this tile.','そとの どうぐが ある マスには みちを つくれないよ。'):pond?L('池には道を敷けません。','You cannot lay a path in a pond.','いけには みちを つくれないよ。'):preview.code==='placeable'?L('この場所に道を敷けます。','You can lay a path here.','ここに みちを つくれるよ。'):
  preview.code==='removable'?L('ここの道をはがせます。','You can remove this path.','ここの みちを はがせるよ。'):
  preview.code==='no-material'?L('材料が1個必要です。','You need one material.','ざいりょうが ひとつ いるよ。'):
  preview.code==='need-energy'?L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。'):
  preview.code==='already-paved'?L('ここには道があります。','There is already a path here.','ここには みちが あるよ。'):
  preview.code==='no-path'?L('ここに道はありません。','There is no path here.','ここに みちは ないよ。'):
  L('この場所の地面は変えられません。','You can’t change this spot.','この ばしょは かえられないよ。');
 const material=tool==='remove'?null:PATH_STYLES[tool].material;
 return <div className="island-path-panel" data-path-preview={outdoor?'outdoor':pond?'pond':preview.code}>
  <p>{L('近くの空いた草地・広場を選びます。道を敷いても通り方は変わりません。','Choose an empty nearby grass or plaza tile. Paths don’t change where you can walk.','ちかくの あいている くさちや ひろばを えらぼう。みちを おいても あるきかたは おなじ。')}</p>
  <div className="island-path-tools" role="group" aria-label={L('道の種類','Path tools','みちの しゅるい')}>
   {PATH_STYLE_IDS.map(t=><button type="button" key={t} data-path-tool={t} aria-pressed={t===tool} onClick={()=>onTool(t)}>{PATH_STYLES[t].names[lang]}</button>)}
   <button type="button" data-path-tool="remove" aria-pressed={tool==='remove'} onClick={()=>onTool('remove')}><Pickaxe size={15}/>{L('はがす','Remove','はがす')}</button>
  </div>
  <div className="island-path-layout">
   <div className="island-path-dirs" role="group" aria-label={L('場所を選ぶ','Choose a tile','ばしょを えらぶ')}>
    {directions.map(d=>{
     const p={x:state.position.x+d.x,z:state.position.z+d.z},c=previewIslandPath(state,p,shape).code;
     return <button type="button" style={{gridArea:`${Math.floor((d.place-1)/3)+1} / ${(d.place-1)%3+1}`}} key={d.place} data-path-target={p.x+','+p.z} data-path-position-ok={!isIslandPondTile(state,p)&&!isIslandOutdoorOccupied(state,p)&&(c==='placeable'||c==='removable')} aria-pressed={target.x===p.x&&target.z===p.z} onClick={()=>onTarget(p)}><d.Icon size={17}/><small>{d.names[lang]}</small></button>;
    })}
   </div>
   <div className="island-path-detail"><p>{label}</p>
    <small>{material?(material==='stone'?L('石','Stone','いし'):L('木材','Wood','もくざい'))+' 1 · ':tool==='dirt'?L('材料なし','No materials','ざいりょう なし')+' · ':''}{L('エネルギー','Energy','エネルギー')} 1</small>
    <button type="button" data-path-confirm disabled={!ready} onClick={onConfirm}>{tool==='remove'?L('道をはがす','Remove path','みちを はがす'):L('道を敷く','Lay path','みちを つくる')}</button>
    {preview.code==='need-energy'&&<button type="button" onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>}
   </div>
  </div>
  <div className="island-path-tools" role="group" aria-label={L('この島での編集履歴','Path edit history','みちの へんしゅう きろく')}>
   <button data-path-undo type="button" onClick={onUndo} disabled={!canUndo}><Undo2 size={16}/>{L('元に戻す','Undo','もとに もどす')}</button>
   <button data-path-redo type="button" onClick={onRedo} disabled={!canRedo}><Redo2 size={16}/>{L('やり直す','Redo','やりなおす')}</button>
  </div>
  <small>{L('島を出ると編集履歴は消えます。道は保存されます。','Leaving the island clears the edit history. Your paths are saved.','しまを でると きろくは きえるよ。みちは のこるよ。')}</small>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
