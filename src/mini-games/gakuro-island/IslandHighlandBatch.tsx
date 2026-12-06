import {useEffect,useMemo,useState} from 'react';
import {Mountain,Shovel} from 'lucide-react';
import type {IslandPoint,IslandState} from './engine';
import {applyIslandHighlandEdit,ISLAND_HIGHLAND_EDIT_ENERGY,type IslandHighlandAction} from './islandHighlandEdit';
import {createIslandHighlandHistory,editIslandHighlands} from './islandHighlandHistory';
import {highlandFailure} from './IslandHighlandPanel';
import {isIslandHighlandTile} from './islandHighlandTopology';
import './islandPathPanel.css';

type Kind=IslandHighlandAction['kind'];
export type HighlandBatchPreview={points:readonly IslandPoint[];kind:Kind;valid:boolean};
type Props={state:IslandState;lang:0|1|2;blocked:boolean;onCommit:(points:readonly IslandPoint[],kind:Kind)=>boolean;onStudy:()=>void;onPreview:(value:HighlandBatchPreview|undefined)=>void};
const offsets=[-1,0,1].flatMap(z=>[-1,0,1].map(x=>({x,z})));
const id=({x,z}:IslandPoint)=>x+','+z;
export function IslandHighlandBatch({state,lang,blocked,onCommit,onStudy,onPreview}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [open,setOpen]=useState(false),[kind,setKind]=useState<Kind>('raise'),[selected,setSelected]=useState<IslandPoint[]>([]);
 const preview=useMemo(()=>selected.length?editIslandHighlands(state,createIslandHighlandHistory(),selected,kind):null,[state,selected,kind]);
 const success=preview?.code===(kind==='raise'?'raised':'lowered');
 useEffect(()=>{onPreview(open&&selected.length?{points:selected,kind,valid:success}:undefined);},[open,selected,kind,success,onPreview]);
 useEffect(()=>()=>onPreview(undefined),[onPreview]);
 return <section className="island-highland-batch">
  <button type="button" data-highland-batch aria-expanded={open} onClick={()=>{setOpen(v=>!v);setSelected([]);}}>
   <Mountain size={17}/>{L('まとめて地形を変える','Edit several terrain tiles','じめんを まとめて かえる')}
  </button>
  {open&&<div className="island-path-stencil" data-highland-batch-panel>
   <div className="island-path-tools">
    <button type="button" data-highland-batch-tool="raise" aria-pressed={kind==='raise'} onClick={()=>{setKind('raise');setSelected([]);}}>{L('一段上げる','Raise','いちだん あげる')}</button>
    <button type="button" data-highland-batch-tool="lower" aria-pressed={kind==='lower'} onClick={()=>{setKind('lower');setSelected([]);}}>{L('平らに戻す','Lower','たいらに もどす')}</button>
   </div>
   <div className="island-path-stencil-body">
    <div className="island-path-stencil-tiles" role="group" aria-label={L('工事するマス','Construction tiles','こうじする マス')}>
     {offsets.map(({x,z})=>{
      const foot=x===0&&z===0,point={x:state.position.x+x,z:state.position.z+z},key=id(point);
      const tile=foot?null:applyIslandHighlandEdit(state,{point,kind},true),raised=isIslandHighlandTile(state,point);
      const active=selected.some(p=>id(p)===key);
      const valid=tile?.code===(kind==='raise'?'raised':'lowered');
      return <button type="button" data-path-stencil-cell={key} data-path-stencil-selected={active} data-highland-batch-cell={key} data-highland-batch-eligible={valid}
       key={key} aria-pressed={active} disabled={foot||blocked} onClick={()=>setSelected(old=>old.some(p=>id(p)===key)?old.filter(p=>id(p)!==key):[...old,point])}>
       <span className="island-path-stencil-swatch" style={{background:foot?'#fed18b':raised?'#86ad74':valid?'#d7eabb':'#ded7ca'}}/>
       <small>{foot?L('足元','Here','あしもと'):`${point.x+1}, ${point.z+1}`}</small><small>{!foot&&(raised?L('高台','Raised','たかだい'):L('地面','Ground','じめん'))}</small>
      </button>;
     })}
    </div>
    <div className="island-path-detail">
     <p data-highland-batch-status={preview?.code??'empty'}>{!preview?L('足元以外のマスを選べます。通り道をふさぐ工事はできません。','Select nearby tiles. Edits that block routes cannot be applied.','あしもと いがいを えらぼう。みちを ふさぐ こうじは できないよ。'):
      success?L('選んだマスをまとめて変更できます。確定するまでは何も変わりません。','All selected tiles are ready. The terrain changes only after confirmation.','まとめて こうじ できるよ。きめるまでは なにも かわらないよ。'):highlandFailure(preview.code,lang)}</p>
     <small>{L(`${selected.length}マス · エネルギー ${selected.length*ISLAND_HIGHLAND_EDIT_ENERGY}`,`${selected.length} tiles · Energy ${selected.length*ISLAND_HIGHLAND_EDIT_ENERGY}`,`${selected.length}マス · エネルギー ${selected.length*ISLAND_HIGHLAND_EDIT_ENERGY}`)}</small>
     <button type="button" data-highland-batch-confirm disabled={blocked||!success} onClick={()=>{if(onCommit(selected,kind))setSelected([]);}}><Shovel size={16}/>{L('まとめて確定','Confirm terrain edit','まとめて こうじ')}</button>
     {preview?.code==='need-energy'&&<button type="button" onClick={onStudy}>{L('問題','Study','もんだい')}</button>}
    </div>
   </div>
  </div>}
 </section>;
}
