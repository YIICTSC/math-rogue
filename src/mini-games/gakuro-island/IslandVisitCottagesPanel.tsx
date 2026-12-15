import React,{useState} from 'react';
import {COTTAGE_DIRECTIONS,COTTAGE_STYLES,type CottageCommand,type CottageView} from './islandVisitCottages';
import type {IslandVisitPreview} from './islandVisitPreview';
import {VISIT_TERRAIN_COLORS} from './islandVisitPanelState';
const roofs={cedar:'#bb7440',mint:'#227765',navy:'#304f84'} as const;

export function IslandVisitCottagesPanel({lang,map,state,command}:{
 lang:0|1|2;map:IslandVisitPreview;state:CottageView;command:(c:CottageCommand)=>void;
}){
 const [selected,select]=useState<number[]>([]),[style,setStyle]=useState<(typeof COTTAGE_STYLES)[number]>('cedar');
 const L=(ja:string,en:string,easy:string)=>[ja,en,easy][lang];
 const host=state.seat===0;
 if(!host&&!state.plots.length)return null;
 const sender=state.revision;
 const myPosition=state.positions.find(p=>p.seat===state.seat);
 const arrows={up:'↑',down:'↓',left:'←',right:'→'};
 const labels={up:L('上','Up','うえ'),down:L('下','Down','した'),left:L('左','Left','ひだり'),right:L('右','Right','みぎ')};
 const move=(direction:(typeof COTTAGE_DIRECTIONS)[number])=>command({type:'cottages-step',revision:sender,direction});
 return <section aria-label={L('共同の家','Shared cottages','いっしょに すむ いえ')} style={{padding:'0.75rem'}}>
  <h3>{L('共同の家','Shared cottages','いっしょに すむ いえ')}</h3>
  <p>{L('この通信中の体験です。島のセーブは変わりません。','For this visit only. Island saves are not changed.','つうしんの あいだだけ。しまの セーブは かわりません。')}</p>
  {!state.plots.length&&<p>{L('草地か砂地を3区画まで選んでください。','Choose up to three grassy or sandy plots.','くさちか すなちを 3つまで えらぼう。')}</p>}
  <svg viewBox={`0 0 ${map.width} ${map.height}`} aria-hidden="true" style={{maxHeight:'14rem',width:'100%',display:'block'}}>
   {Object.entries(VISIT_TERRAIN_COLORS).map(([t,color])=><path key={t} fill={color} d={map.terrain.map((v,i)=>v===t?`M${i%map.width} ${Math.floor(i/map.width)}h1v1h-1z`:'').join('')}/>)}
   {[...state.plots,...(!state.plots.length?selected.map(tile=>({tile,seat:null,style:'cedar' as const})):[])].map(p=>
    <g key={p.tile} transform={`translate(${p.tile%map.width} ${Math.floor(p.tile/map.width)})`}>
     <rect x=".1" y=".1" width=".8" height=".8" rx=".1" fill={p.seat===null?'#ffe380':'#fbedd6'} stroke="#2b3445" strokeWidth=".07"/>
     {p.seat!==null&&<path fill={roofs[p.style]} d="M.08 .52L.5 .11L.92 .52H.77V.86H.23V.52Z"/>}
    </g>)}
   {state.positions.map(p=><circle data-cottage-walker={p.seat} key={p.seat} cx={p.tile%map.width+.5} cy={Math.floor(p.tile/map.width)+.5}
    r=".24" fill={p.seat===state.seat?'#263fb1':'#8e344a'} stroke="#fff" strokeWidth=".08"/>)}
  </svg>
  {state.plots.length>0&&<div role="group" aria-label={L('共同区画の移動','Walk the shared area','いっしょに あるく')} tabIndex={0}
   onKeyDown={e=>{
    const direction=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'} as const)[e.key as 'ArrowUp'];
    if(!direction||e.repeat||e.nativeEvent.isComposing)return;
    e.preventDefault();move(direction);
   }}>
   {COTTAGE_DIRECTIONS.map(direction=><button key={direction} type="button" aria-label={labels[direction]} onClick={()=>move(direction)}>{arrows[direction]}</button>)}
   {myPosition&&<output data-cottage-position={state.seat}>{myPosition.tile%map.width+1}, {Math.floor(myPosition.tile/map.width)+1}</output>}
  </div>}
  {host&&!state.plots.length&&<>
   <select aria-label={L('区画を選ぶ','Select a plot','ばしょを えらぶ')} value="" onChange={e=>{
    if(e.target.value==='')return;const id=Number(e.target.value);
    select(list=>list.includes(id)?list.filter(x=>x!==id):list.length<3?[...list,id]:list);
   }}>
    <option value="">{L('区画の位置','Plot location','ばしょ')}</option>
    {map.terrain.map((t,i)=>t==='grass'||t==='sand'?<option key={i} value={i}>{selected.includes(i)?'✓ ':''}{i%map.width+1}, {Math.floor(i/map.width)+1}</option>:null)}
   </select>
   <button type="button" disabled={!selected.length} onClick={()=>command({type:'cottages-open',revision:sender,tiles:selected})}>{L('参加者に区画を開く','Open plots to visitors','ばしょを あける')}</button>
  </>}
  {host&&state.plots.length>0&&<button type="button" onClick={()=>{select([]);command({type:'cottages-close',revision:sender});}}>{L('共同区画を閉じる','Close all cottage plots','いえの ばしょを とじる')}</button>}
  {!host&&<select aria-label={L('屋根の色','Roof color','やねの いろ')} value={style} onChange={e=>{const next=COTTAGE_STYLES.find(s=>s===e.target.value);if(next)setStyle(next);}}>
   {COTTAGE_STYLES.map((s,i)=><option key={s} value={s}>{[L('木の色','Cedar','ちゃいろ'),L('ミント','Mint','みどり'),L('紺','Navy','こんいろ')][i]}</option>)}
  </select>}
  {state.plots.length>0&&<ul>{state.plots.map(p=><li key={p.tile}>
   <span>{p.tile%map.width+1}, {Math.floor(p.tile/map.width)+1} · {p.seat===null?L('空き','Available','あいている'):p.seat===state.seat?L('自分の家','Your cottage','じぶんの いえ'):L('入居中','Occupied','だれかの いえ')}</span>
   {!host&&(p.seat===state.seat||p.seat===null&&!state.plots.some(q=>q.seat===state.seat))&&<button type="button" onClick={()=>command({type:'cottage-place',revision:sender,tile:p.tile,style})}>{p.seat===null?L('家を建てる','Build cottage','いえを たてる'):L('屋根色を変える','Change roof','やねの いろを かえる')}</button>}
   {!host&&p.seat===state.seat&&<button type="button" onClick={()=>command({type:'cottage-remove',revision:sender,tile:p.tile})}>{L('家を片づける','Remove cottage','いえを かたづける')}</button>}
  </li>)}</ul>}
 </section>;
}
