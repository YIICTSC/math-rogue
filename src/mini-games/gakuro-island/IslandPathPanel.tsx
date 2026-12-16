import {PathInlayToggle} from './PathInlayToggle';
import {consultationPathRequirement,hasConsultationPath} from './islandConsultationData';
import {isIslandChannelTile} from './islandChannel';
import React,{useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,BookOpen,Clipboard,Footprints,Pickaxe,Redo2,Undo2} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {PATH_STYLES,PATH_STYLE_IDS,previewIslandPath,type PathStyle} from './islandPaths';
import {isIslandOutdoorOccupied} from './islandOutdoorTopology';
import {isIslandPondTile} from './islandPondTopology';
import {isIslandHighlandTile} from './islandHighlandTopology';
import {createIslandPathHistory,editIslandPathBatch} from './islandPathHistory';
import {IslandPathStencilPanel} from './IslandPathStencilPanel';
import type {IslandPathStencil} from './islandPathStencil';
import './islandPathPanel.css';

export type IslandPathTool=PathStyle|'remove';
type Props={state:IslandState;target:IslandPoint;tool:IslandPathTool;lang:0|1|2;design?:string;useDesign:boolean;onDesignToggle:()=>void;notice:string;onTarget:(p:IslandPoint)=>void;onTool:(tool:IslandPathTool)=>void;onConfirm:()=>void;onBatchConfirm:(points:readonly IslandPoint[])=>boolean;stencil:IslandPathStencil;onCopy:(s:IslandPathStencil)=>void;onPaste:()=>boolean;onStudy:()=>void;canUndo:boolean;canRedo:boolean;onUndo:()=>void;onRedo:()=>void};
const directions=[{x:0,z:-1,place:2,Icon:ArrowUp,names:['上','North','うえ']},{x:-1,z:0,place:4,Icon:ArrowLeft,names:['左','West','ひだり']},
 {x:0,z:0,place:5,Icon:Footprints,names:['足元','Here','あしもと']},{x:1,z:0,place:6,Icon:ArrowRight,names:['右','East','みぎ']},
 {x:0,z:1,place:8,Icon:ArrowDown,names:['下','South','した']}];
const diagonal=[{x:-1,z:-1,place:1,Icon:ArrowLeft,names:['左上','NW','ひだりうえ']},{x:1,z:-1,place:3,Icon:ArrowUp,names:['右上','NE','みぎうえ']},
 {x:-1,z:1,place:7,Icon:ArrowDown,names:['左下','SW','ひだりした']},{x:1,z:1,place:9,Icon:ArrowRight,names:['右下','SE','みぎした']}];
export function IslandPathPanel({state,target,tool,lang,design,useDesign,onDesignToggle,notice,onTarget,onTool,onConfirm,onBatchConfirm,stencil,onCopy,onPaste,onStudy,canUndo,canRedo,onUndo,onRedo}:Props){
 const [showStencil,setShowStencil]=useState(Boolean(stencil.length));
 const [batch,setBatch]=useState(false),[selected,setSelected]=useState<IslandPoint[]>([]);
 const idOf=(p:IslandPoint)=>p.x+','+p.z;
 const contains=(p:IslandPoint)=>selected.some(q=>idOf(q)===idOf(p));
 const L=(ja:string,en:string,kana:string)=>[ja,en,kana][lang];
 const pond=isIslandPondTile(state,target),channel=isIslandChannelTile(state,target),outdoor=isIslandOutdoorOccupied(state,target),highland=isIslandHighlandTile(state,target);
 const shape=tool==='remove'?null:tool,inlay=shape&&useDesign?design:undefined,preview=previewIslandPath(state,target,shape,false,inlay),ready=!pond&&!channel&&!outdoor&&!highland&&(preview.code==='placeable'||preview.code==='removable');
 const label=outdoor?L('屋外設備には道を敷けません。','A fixture occupies this tile.','そとの どうぐが ある マスには みちを つくれないよ。'):pond?L('池には道を敷けません。','You cannot lay a path in a pond.','いけには みちを つくれないよ。'):preview.code==='placeable'?L('この場所に道を敷けます。','You can lay a path here.','ここに みちを つくれるよ。'):
  preview.code==='removable'?L('ここの道をはがせます。','You can remove this path.','ここの みちを はがせるよ。'):
  preview.code==='no-material'?L('材料が1個必要です。','You need one material.','ざいりょうが ひとつ いるよ。'):
  preview.code==='need-energy'?L('エネルギーが足りません。','Not enough energy.','エネルギーが たりないよ。'):
  preview.code==='already-paved'?L('ここには道があります。','There is already a path here.','ここには みちが あるよ。'):
  preview.code==='design-limit'?L('使える柄は24種類までです。','Up to 24 different designs can be used.','がらは 24しゅるいまで つかえるよ。'):
  preview.code==='no-path'?L('ここに道はありません。','There is no path here.','ここに みちは ないよ。'):
  L('この場所の地面は変えられません。','You can’t change this spot.','この ばしょは かえられないよ。');
 const groupPreview=batch&&selected.length?editIslandPathBatch(state,createIslandPathHistory(),selected,shape,inlay):null;
 const groupReady=groupPreview?.code==='placed'||groupPreview?.code==='removed';
 const batchLabel=!selected.length?L('足元を中心に、3×3マスから選んでください。','Choose from the 3×3 grid around you.','あしもとを まんなかに、3×3マスから えらぼう。'):
   groupReady?L('選んだマスをまとめて編集できます。','All selected tiles are ready.','えらんだ マスを まとめて かえられるよ。'):
   groupPreview?.code==='need-energy'?L('選んだマス全部を編集するエネルギーが足りません。','Not enough energy for all selected tiles.','ぜんぶの マスを かえる エネルギーが たりないよ。'):
   groupPreview?.code==='no-material'?L('選んだマス全部を編集する材料が足りません。','Not enough material for all selected tiles.','ぜんぶの マスを かえる ざいりょうが たりないよ。'):
   L('編集できないマスが含まれています。何も消費しません。','Some selected tiles cannot change. Nothing is spent.','かえられない マスが あるよ。なにも つかわないよ。');
 const material=tool==='remove'?null:PATH_STYLES[tool].material;
 return <div className="island-path-panel" data-path-preview={outdoor?'outdoor':pond?'pond':preview.code}>
  <p>{L('近くの空いた草地・広場を選びます。道を敷いても通り方は変わりません。','Choose an empty nearby grass or plaza tile. Paths don’t change where you can walk.','ちかくの あいている くさちや ひろばを えらぼう。みちを おいても あるきかたは おなじ。')}</p>
  <div className="island-path-tools">
   <button type="button" data-path-stencil-toggle aria-pressed={showStencil} onClick={()=>setShowStencil(v=>!v)}><Clipboard size={16}/>{L('道の型紙','Path stencil','みちの かたがみ')}{stencil.length?' · '+stencil.length:''}</button>
  </div>
  {showStencil?<IslandPathStencilPanel state={state} lang={lang} stencil={stencil} onCopy={onCopy} onPaste={onPaste} onStudy={onStudy}/>:<>
  <div className="island-path-tools" role="group" aria-label={L('道の種類','Path tools','みちの しゅるい')}>
   {PATH_STYLE_IDS.map(t=><button type="button" key={t} data-path-tool={t} aria-pressed={t===tool} disabled={!hasConsultationPath(state.consultation,t)} onClick={()=>onTool(t)}>{PATH_STYLES[t].names[lang]}{!hasConsultationPath(state.consultation,t)&&<small> · {['暮らし相談','Consultation','くらしそうだん'][lang]} {consultationPathRequirement(t)}</small>}</button>)}
   <button type="button" data-path-tool="remove" aria-pressed={tool==='remove'} onClick={()=>onTool('remove')}><Pickaxe size={15}/>{L('はがす','Remove','はがす')}</button>
  </div>
  {tool!=='remove'&&<PathInlayToggle pixels={design} enabled={useDesign} onChange={onDesignToggle} lang={lang}/>}
  <div className="island-path-tools">
   <button type="button" data-path-batch aria-pressed={batch} onClick={()=>{setBatch(!batch);setSelected([]);onTarget(state.position);}}>
    {L('まとめて編集','Edit several tiles','まとめて かえる')}
   </button>
   {batch&&<span>{L(`選択：${selected.length}/9マス`,`Selected: ${selected.length}/9 tiles`,`えらんだ マス：${selected.length}/9`)}</span>}
  </div>
  <div className="island-path-layout">
   <div className="island-path-dirs" role="group" aria-label={L('場所を選ぶ','Choose a tile','ばしょを えらぶ')}>
    {(batch?[...directions,...diagonal].sort((a,b)=>a.place-b.place):directions).map(d=>{
     const p={x:state.position.x+d.x,z:state.position.z+d.z},c=previewIslandPath(state,p,shape,batch,inlay).code;
     return <button type="button" style={{gridArea:`${Math.floor((d.place-1)/3)+1} / ${(d.place-1)%3+1}`}} key={d.place} data-path-target={p.x+','+p.z} data-path-position-ok={!isIslandPondTile(state,p)&&!isIslandChannelTile(state,p)&&!isIslandOutdoorOccupied(state,p)&&!isIslandHighlandTile(state,p)&&(c==='placeable'||c==='removable')} aria-pressed={batch?contains(p):target.x===p.x&&target.z===p.z} onClick={()=>{onTarget(p);if(batch)setSelected(old=>old.some(q=>idOf(q)===idOf(p))?old.filter(q=>idOf(q)!==idOf(p)):[...old,p]);}}><d.Icon size={17}/><small>{d.names[lang]}</small></button>;
    })}
   </div>
   <div className="island-path-detail">{batch?<><p role="status">{batchLabel}</p>
    <small>{L('エネルギー','Energy','エネルギー')} {selected.length}{material?' · '+(material==='stone'?L('石','Stone','いし'):L('木材','Wood','もくざい'))+' '+selected.length:''}</small>
    <button type="button" data-path-batch-confirm disabled={!groupReady} onClick={()=>{if(onBatchConfirm(selected))setSelected([]);}}>
      {tool==='remove'?L('まとめてはがす','Remove selected paths','まとめて はがす'):L('まとめて敷く','Lay selected paths','まとめて つくる')}
    </button>
    {groupPreview?.code==='need-energy'&&<button type="button" onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>}
   </>:<><p>{highland?L('高台のマスには道を敷けません。','You cannot lay a path on a raised tile.','たかだいには みちを つくれないよ。'):label}</p>
    <small>{material?(material==='stone'?L('石','Stone','いし'):L('木材','Wood','もくざい'))+' 1 · ':tool==='dirt'?L('材料なし','No materials','ざいりょう なし')+' · ':''}{L('エネルギー','Energy','エネルギー')} 1</small>
    <button type="button" data-path-confirm disabled={!ready} onClick={onConfirm}>{tool==='remove'?L('道をはがす','Remove path','みちを はがす'):L('道を敷く','Lay path','みちを つくる')}</button>
    {preview.code==='need-energy'&&<button type="button" onClick={onStudy}><BookOpen size={15}/>{L('問題','Study','もんだい')}</button>}
   </>}
   </div>
  </div>
  </>}
  <div className="island-path-tools" role="group" aria-label={L('この島での編集履歴','Path edit history','みちの へんしゅう きろく')}>
   <button data-path-undo type="button" onClick={onUndo} disabled={!canUndo}><Undo2 size={16}/>{L('元に戻す','Undo','もとに もどす')}</button>
   <button data-path-redo type="button" onClick={onRedo} disabled={!canRedo}><Redo2 size={16}/>{L('やり直す','Redo','やりなおす')}</button>
  </div>
  <small>{L('島を出ると編集履歴は消えます。道は保存されます。','Leaving the island clears the edit history. Your paths are saved.','しまを でると きろくは きえるよ。みちは のこるよ。')}</small>
  {notice&&<p className="island-path-notice" role="status">{notice}</p>}
 </div>;
}
