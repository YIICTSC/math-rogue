import {useEffect,useId,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {commitDesignStroke,createDesignHistory,DESIGN_PALETTE,DESIGN_SIZE,designSize,drawDesignLine,drawDesignShape,enlargeDesign,EMPTY_DESIGN,fillDesign,isBlankDesign,mirrorDesign,islandDesignCanvasKey,loadIslandDesign,redoDesignStroke,saveIslandDesign,undoDesignStroke,
 type DesignIdentity,type DesignPixel,type DesignPoint} from './islandDesignCanvasData';
import {loadIslandDesignFlag,updateIslandDesignFlag,type DesignFlagAction,type DesignFlagResult,type IslandDesignFlag} from './islandDesignFlagData';
import './islandDesignCanvas.css';

type Props={identity:DesignIdentity;lang:0|1|2;onClose:()=>void;onFlagChange?:(pixels:string|null)=>void};
type Tool='pen'|'eraser'|'fill'|'line'|'rectangle';
type Stroke={pointer:number;pixels:string;anchor:DesignPoint;last:DesignPoint;ink:DesignPixel;tool:Tool};
const isShape=(tool:Tool):tool is 'line'|'rectangle'=>tool==='line'||tool==='rectangle';
const paintLabels=[
 ['紺','Navy','こん'],['赤','Red','あか'],['橙','Orange','だいだい'],['黄','Yellow','きいろ'],
 ['緑','Green','みどり'],['青','Blue','あお'],['紫','Purple','むらさき'],['白','Cream','しろ'],
] as const;
const deltas={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]} as const;
const designLoad=(id:DesignIdentity)=>{
 try{return loadIslandDesign(window.localStorage,id);}
 catch{return {code:'unavailable',pixels:EMPTY_DESIGN,raw:null} as const;}
};

export function IslandDesignCanvas(props:Props){
 return <DesignEditor key={islandDesignCanvasKey(props.identity)} {...props}/>;
}
function DesignEditor({identity,lang,onClose,onFlagChange}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const id=useId(),canvas=useRef<HTMLCanvasElement>(null),confirmCancel=useRef<HTMLButtonElement>(null);
 const closeButton=useRef<HTMLButtonElement>(null);
 const [loaded,setLoaded]=useState(()=>designLoad(identity));
 const [flag,setFlag]=useState<IslandDesignFlag>(()=>{
  try{return loadIslandDesignFlag(window.localStorage,identity);}
  catch{return {code:'unavailable',pixels:null,raw:null};}
 });
 const [flagNotice,setFlagNotice]=useState<DesignFlagResult['code']|null>(null);
 const [history,setHistory]=useState(()=>createDesignHistory(loaded.pixels));
 const [rawCursor,setCursor]=useState<DesignPoint>({x:0,z:0}),[color,setColor]=useState(0),[tool,setTool]=useState<Tool>('pen');
 const [anchor,setAnchor]=useState<DesignPoint|null>(null);
 const [draft,setDraft]=useState<string|null>(null),stroke=useRef<Stroke|null>(null);
 const [confirmClose,setConfirmClose]=useState(false);
 const [notice,setNotice]=useState<'saved'|'stale'|'save-failed'|null>(null);
 const pixels=draft??history.pixels,dirty=pixels!==loaded.pixels,grid=designSize(pixels);
 const clamp=(n:number)=>Math.min(grid-1,Math.max(0,n));
 const cursor={x:clamp(rawCursor.x),z:clamp(rawCursor.z)};
 const ink:DesignPixel=tool==='eraser'?'.':String(color) as DesignPixel;
 useEffect(()=>{canvas.current?.focus();},[]);
 useEffect(()=>{if(confirmClose)confirmCancel.current?.focus();},[confirmClose]);
 useEffect(()=>{
  const c=canvas.current?.getContext('2d');if(!c)return;
  const size=10;
  for(let i=0;i<pixels.length;i++){
   const x=i%grid,z=Math.floor(i/grid);
   c.fillStyle=pixels[i]==='.'?(x+z)%2?'#e4e6e9':'#f8f8fa':DESIGN_PALETTE[Number(pixels[i])];
   c.fillRect(x*size,z*size,size,size);
  }
  if(anchor){c.strokeStyle='#7055a8';c.lineWidth=2;c.strokeRect(anchor.x*size+1,anchor.z*size+1,size-2,size-2);}
  c.strokeStyle='#20273d';c.lineWidth=1.5;
  c.strokeRect(cursor.x*size+.75,cursor.z*size+.75,size-1.5,size-1.5);
  c.strokeStyle='#fff';c.lineWidth=1;
  c.strokeRect(cursor.x*size+2,cursor.z*size+2,size-4,size-4);
 },[pixels,cursor.x,cursor.z,grid,anchor]);
 const applyAtCursor=()=>{
  if(stroke.current||confirmClose)return;
  if(isShape(tool)){
   if(!anchor){setAnchor(cursor);return;}
   setHistory(h=>commitDesignStroke(h,drawDesignShape(h.pixels,anchor,cursor,ink,tool)));
   setAnchor(null);
  }else setHistory(h=>commitDesignStroke(h,tool==='fill'?fillDesign(h.pixels,cursor,ink):drawDesignLine(h.pixels,cursor,cursor,ink)));
  setNotice(null);
 };
 const point=(event:PointerEvent<HTMLCanvasElement>):DesignPoint|null=>{
  const bounds=event.currentTarget.getBoundingClientRect();
  if(!bounds.width||!bounds.height)return null;
  return {x:clamp(Math.floor((event.clientX-bounds.left)*grid/bounds.width)),z:clamp(Math.floor((event.clientY-bounds.top)*grid/bounds.height))};
 };
 const start=(event:PointerEvent<HTMLCanvasElement>)=>{
  if(stroke.current||confirmClose||event.button!==0)return;
  const at=point(event);if(!at)return;
  event.preventDefault();event.currentTarget.focus();event.currentTarget.setPointerCapture(event.pointerId);
  const next=tool==='fill'?fillDesign(history.pixels,at,ink):drawDesignLine(history.pixels,at,at,ink);
  stroke.current={pointer:event.pointerId,pixels:next,anchor:at,last:at,ink,tool};setDraft(next);setCursor(at);setAnchor(null);setNotice(null);
 };
 const advance=(event:PointerEvent<HTMLCanvasElement>)=>{
  const active=stroke.current;if(!active||event.pointerId!==active.pointer)return;
  const now=point(event);if(!now)return;
  if(isShape(active.tool))active.pixels=drawDesignShape(history.pixels,active.anchor,now,active.ink,active.tool);
  else if(active.tool!=='fill')active.pixels=drawDesignLine(active.pixels,active.last,now,active.ink);
  active.last=now;
  setDraft(active.pixels);setCursor(now);
 };
 const finish=(event:PointerEvent<HTMLCanvasElement>,cancel=false)=>{
  const active=stroke.current;if(!active||event.pointerId!==active.pointer)return;
  if(!cancel){advance(event);setHistory(h=>commitDesignStroke(h,active.pixels));}
  stroke.current=null;setDraft(null);
 };
 const close=()=>{if(dirty)setConfirmClose(true);else onClose();};
 const cancelClose=()=>{setConfirmClose(false);requestAnimationFrame(()=>closeButton.current?.focus());};
 const save=()=>{
  if(stroke.current||confirmClose)return;
  try{
   const result=saveIslandDesign(window.localStorage,identity,history.pixels,loaded.raw);
   if(result.code==='saved'){setLoaded({code:'loaded',raw:result.raw,pixels:history.pixels});setNotice('saved');}
   else setNotice(result.code==='stale'?'stale':'save-failed');
  }catch{setNotice('save-failed');}
 };
 const updateFlag=(action:DesignFlagAction)=>{
  if(stroke.current||confirmClose)return;
  let result:DesignFlagResult;
  try{result=updateIslandDesignFlag(window.localStorage,identity,flag.raw,action);}
  catch{result={code:'save-failed'};}
  setFlagNotice(result.code);
  if('flag' in result){setFlag(result.flag);onFlagChange?.(result.flag.pixels);}
 };
 const flagStatus=flagNotice??flag.code;
 const flagText:Partial<Record<typeof flagStatus,string>>={
  posted:L('保存済みの絵を島の旗にしました。','The saved design is now your island flag.','ほぞんした えを しまの はたに したよ。'),
  removed:L('島の旗を外しました。','The island flag was removed.','しまの はたを はずしたよ。'),
  'save-failed':L('保存できませんでした。旗は変えていません。','Could not save. The flag did not change.','ほぞん できなかったよ。はたは かえていないよ。'),
  stale:L('別の画面で更新されました。旗は上書きしていません。','Another tab changed the flag or design. Nothing was overwritten.','べつの がめんで かわったよ。はたは うわがき していないよ。'),
  damaged:L('旗の記録が壊れています。外すまでは上書きしません。','The flag record is damaged. Remove it explicitly before posting a new one.','はたの きろくが こわれているよ。はずすまで うわがきは しないよ。'),
  'no-design':L('旗にするには、先に絵を保存してください。','Save a design before using it as the island flag.','はたに するまえに、えを ほぞんしてね。'),
  unavailable:L('この端末では旗の保存を使えません。','Flag storage is not available on this device.','この たんまつでは はたを ほぞん できないよ。'),
 };
 const undo=()=>{if(!stroke.current&&!confirmClose){setAnchor(null);setNotice(null);setHistory(undoDesignStroke);}};
 const redo=()=>{if(!stroke.current&&!confirmClose){setAnchor(null);setNotice(null);setHistory(redoDesignStroke);}};
 const chooseTool=(next:Tool)=>{if(!stroke.current){setTool(next);setAnchor(null);}};
 const keys=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(confirmClose)cancelClose();else if(anchor)setAnchor(null);else close();return;}
  if(confirmClose||stroke.current)return;
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&['z','y'].includes(e.key.toLowerCase())){
   e.preventDefault();e.stopPropagation();if(e.shiftKey||e.key.toLowerCase()==='y')redo();else undo();return;
  }
  if(e.target!==canvas.current||e.altKey||e.ctrlKey||e.metaKey)return;
  if(Object.hasOwn(deltas,e.key)){
   e.preventDefault();e.stopPropagation();const [dx,dz]=deltas[e.key as keyof typeof deltas];
   setCursor({x:clamp(cursor.x+dx),z:clamp(cursor.z+dz)});return;
  }
  if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)applyAtCursor();}
 };
 return <section data-island-design className="island-design" aria-labelledby={id} onKeyDown={keys}>
  <header><h3 id={id}>{L('マイデザイン','My design','マイデザイン')}</h3>
   <button ref={closeButton} type="button" data-island-design-close onClick={close}>{L('閉じる','Close','とじる')}</button>
  </header>
  <div inert={confirmClose}>
   <p id={id+'-help'}>{grid} × {grid}. {L('なぞって描くか、矢印キーで移動してスペースで描けます。',
    'Draw by dragging, or move with the arrow keys and paint with Space.',
    'なぞって えがくか、やじるしキーで うごいて スペースで えがけるよ。')}</p>
   <div className="island-design-board">
    <canvas ref={canvas} tabIndex={0} width={grid*10} height={grid*10} style={{touchAction:'none'}} role="application" aria-label={L('デザインのキャンバス','Design canvas','デザインを えがく ところ')}
      aria-describedby={id+'-help'} data-island-design-grid data-island-design-resolution={grid} data-island-design-cursor={cursor.x+','+cursor.z}
      onPointerDown={start} onPointerMove={advance} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}/>
    <div className="island-design-sidebar">
     <div role="group" aria-label={L('道具','Tools','どうぐ')} className="island-design-actions">
      <button type="button" data-island-design-tool="pen" aria-pressed={tool==='pen'} onClick={()=>chooseTool('pen')}>{L('ペン','Pen','ペン')}</button>
      <button type="button" data-island-design-tool="eraser" aria-pressed={tool==='eraser'} onClick={()=>chooseTool('eraser')}>{L('消しゴム','Eraser','けしゴム')}</button>
      {(['fill','line','rectangle'] as const).map((value,i)=><button key={value} type="button" data-island-design-tool={value}
       aria-pressed={tool===value} onClick={()=>chooseTool(value)}>{[
        L('塗りつぶし','Fill','ぬりつぶし'),L('直線','Line','ちょくせん'),L('四角','Rectangle','しかく')][i]}</button>)}
      <button type="button" data-island-design-mirror disabled={draft!==null} onClick={()=>{
       setAnchor(null);setNotice(null);setHistory(h=>commitDesignStroke(h,mirrorDesign(h.pixels)));
      }}>{L('左右反転','Flip horizontally','さゆう はんてん')}</button>
      {grid===DESIGN_SIZE&&<button type="button" data-island-design-enlarge disabled={draft!==null} onClick={()=>{
       setAnchor(null);setNotice(null);setHistory(h=>commitDesignStroke(h,enlargeDesign(h.pixels)));
       setCursor({x:cursor.x*2,z:cursor.z*2});
      }}>{L('64 × 64 に拡大','Enlarge to 64 × 64','64 × 64 に おおきくする')}</button>}
     </div>
     <div className="island-design-palette" role="group" aria-label={L('色','Colors','いろ')}>
      {DESIGN_PALETTE.map((value,i)=><button key={value} type="button" data-island-design-color={i} aria-label={paintLabels[i][lang]}
       title={paintLabels[i][lang]} aria-pressed={color===i&&tool!=='eraser'} style={{borderColor:value}}
       onClick={()=>{setColor(i);if(tool==='eraser')chooseTool('pen');}}><span style={{backgroundColor:value}} aria-hidden="true"/>{paintLabels[i][lang]}</button>)}
     </div>
     <p data-island-design-position>{L('位置','Position','ばしょ')} {cursor.x+1} / {cursor.z+1}</p>
     <div role="group" className="island-design-actions" aria-label={L('カーソルの操作','Cursor controls','カーソルの そうさ')}>
      {Object.entries(deltas).map(([direction,[dx,dz]],i)=><button key={direction} type="button"
       aria-label={[L('上','Up','うえ'),L('右','Right','みぎ'),L('下','Down','した'),L('左','Left','ひだり')][i]}
       onClick={()=>setCursor({x:clamp(cursor.x+dx),z:clamp(cursor.z+dz)})}>{['↑','→','↓','←'][i]}</button>)}
      <button type="button" data-island-design-paint onClick={applyAtCursor}>{tool==='eraser'?L('消す','Erase','けす'):isShape(tool)?(anchor?L('終点を決める','Set end point','おわりを きめる'):L('始点を決める','Set start point','はじめを きめる')):L('描く','Paint','えがく')}</button>
     </div>
     <div className="island-design-actions">
      <button type="button" data-island-design-undo disabled={!history.past.length||draft!==null} onClick={undo}>{L('元に戻す','Undo','もとに もどす')}</button>
      <button type="button" data-island-design-redo disabled={!history.future.length||draft!==null} onClick={redo}>{L('やり直す','Redo','やりなおす')}</button>
      <button type="button" data-island-design-save disabled={draft!==null} onClick={save}>{L('この端末に保存','Save on this device','この たんまつに ほぞん')}</button>
     </div>
    </div>
   </div>
  </div>
  <section className="island-design-flag" data-island-design-flag={flag.pixels?'posted':'empty'} inert={confirmClose}>
   <h4>{L('島の旗','Island flag','しまの はた')}</h4>
   <p>{flag.pixels?L('島に旗を掲示中です。','Your island flag is displayed.','しまに はたを かかげているよ。'):
    L('マイデザインを旗にできます。','You can use your design as the island flag.','マイデザインを しまの はたに できるよ。')}</p>
   {isBlankDesign(loaded.pixels)&&<p>{L('旗にするには、色を塗った絵を保存してください。','Draw something in color and save it to make a flag.','はたに するには、いろを ぬった えを ほぞんしてね。')}</p>}
   <p>{dirty?L('旗に使うのは最後に保存した絵です。未保存の変更は反映されません。',
     'The flag uses the last saved design, not your unsaved edits.','はたは さいごに ほぞんした えだよ。まだ ほぞんしていない へんこうは つかわないよ。'):
    L('編集や保存だけでは掲示中の旗は変わりません。','Editing or saving alone won’t change the displayed flag.','えを かいたり ほぞんしたり するだけでは、はたは かわらないよ。')}</p>
   <div className="island-design-actions">
    <button type="button" data-island-design-flag-apply disabled={flag.code==='unavailable'||flag.code==='damaged'||loaded.code!=='loaded'||isBlankDesign(loaded.pixels)||draft!==null}
     onClick={()=>updateFlag({kind:'apply',expectedDesign:loaded.raw})}>{L('島の旗にする','Use as island flag','しまの はたに する')}</button>
    <button type="button" data-island-design-flag-remove disabled={flag.raw===null||draft!==null}
     onClick={()=>updateFlag({kind:'remove'})}>{L('旗を外す','Remove flag','はたを はずす')}</button>
   </div>
   <p role="status" data-island-design-flag-status={flagStatus}>{flagText[flagStatus]??''}</p>
  </section>
  {confirmClose&&<div className="island-design-confirm" role="group" aria-label={L('閉じる前の確認','Confirm closing','とじる まえの かくにん')}>
   <p>{L('保存していない変更があります。捨てて閉じますか？','You have unsaved edits. Discard them and close?','まだ ほぞんしていないよ。すてて とじる？')}</p>
   <button ref={confirmCancel} data-island-design-keep type="button" onClick={cancelClose}>{L('編集に戻る','Keep editing','へんしゅうに もどる')}</button>
   <button data-island-design-discard type="button" onClick={onClose}>{L('捨てて閉じる','Discard and close','すてて とじる')}</button>
  </div>}
  <p role="status" data-island-design-status={notice??loaded.code}>{notice==='saved'?L('この端末に保存しました。','Saved on this device.','この たんまつに ほぞんしたよ。'):
   notice==='save-failed'?L('保存できませんでした。編集中の絵は残っています。','The save failed. Your edits are still here.','ほぞんできなかったけど、いまの えは のこっているよ。'):
   notice==='stale'?L('別の画面で保存されました。変更は上書きしていません。','Another tab saved this design. Nothing was overwritten.','べつの がめんで ほぞんされたよ。うわがきは していないよ。'):
   loaded.code==='damaged'?L('前の絵を読み込めません。保存するまで元の記録は残ります。','The old design could not be opened. Its record is kept until you save.','まえの えは ひらけなかったよ。ほぞんするまで まえの きろくは のこるよ。'):
   loaded.code==='unavailable'?L('端末の保存を利用できません。','Device storage is unavailable.','たんまつの ほぞんが つかえないよ。'):dirty?L('未保存の変更があります。','Unsaved edits.','まだ ほぞんしていないよ。'):''}</p>
 </section>;
}
