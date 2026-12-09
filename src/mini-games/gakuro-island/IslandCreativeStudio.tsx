import {lazy,Suspense,useEffect,useId,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {addIsland,brush,copyArea,createIsland,exportPlan,forkIsland,importPlan,loadWorkshop,paint,pasteArea,reclaim,rect,removeIsland,saveWorkshop,
 GROUNDS,ISLAND_LIMIT,MAX_PLAN_SIZE,OBJECTS,PLAN_EXTENSION,SEASONS,SIZES,WEATHER,type Area,type Island,type Point,type Tile} from './islandCreativeStudioData';
import './islandCreativeStudio.css';

type Lang=0|1|2;
const WorkshopPreview=lazy(()=>import('./IslandCreativeStudioPreview'));
const WorkshopCoedit=lazy(()=>import('./IslandCreativeStudioCoedit'));
const labels={
 water:['水面','Water','みず'],grass:['草地','Grass','くさ'],sand:['砂浜','Sand','すな'],path:['小道','Path','こみち'],hill:['高台','Hill','たかだい'],bridge:['橋','Bridge','はし'],
 none:['回収','Remove','かいしゅう'],house:['家','House','いえ'],shop:['商店','Shop','おみせ'],museum:['博物館','Museum','はくぶつかん'],bench:['ベンチ','Bench','ベンチ'],
 lamp:['街灯','Lamp','がいとう'],flowers:['花壇','Flowers','かだん'],tree:['木','Tree','き'],komugi:['こむぎ','Komugi','こむぎ'],yuzuha:['ゆずは','Yuzuha','ゆずは'],
 mameta:['まめた','Mameta','まめた'],shion:['しおん','Shion','しおん'],spring:['春','Spring','はる'],summer:['夏','Summer','なつ'],
 autumn:['秋','Autumn','あき'],winter:['冬','Winter','ふゆ'],clear:['晴れ','Clear','はれ'],rain:['雨','Rain','あめ'],snow:['雪','Snow','ゆき'],
} as const;
export const tileColors={water:'#439ba4',grass:'#83b56c',sand:'#e8ca8c',path:'#aa815e',hill:'#588e65',bridge:'#986447'};
export const seasonGrass={spring:'#83b56c',summer:'#6aa35c',autumn:'#c19c5d',winter:'#dce8e6'};
const objects={none:'',house:'⌂',shop:'▤',museum:'▥',bench:'▰',lamp:'✦',flowers:'✿',tree:'♠',komugi:'こ',yuzuha:'ゆ',mameta:'ま',shion:'し'};
const load=()=>{try{return loadWorkshop(localStorage);}catch{return {code:'unavailable',raw:null,save:null} as const;}};
const ranges={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]} as const;
type Range={a:Point;b:Point;done:boolean};
type History={past:Island[];future:Island[]};
const blankHistory=():History=>({past:[],future:[]});
export function WorkshopMap({island,cursor,selection,onStart,onMove,onEnd,onKey}:{
 island:Island;cursor?:Point;selection?:Range;onStart?:(e:PointerEvent<HTMLCanvasElement>)=>void;onMove?:(e:PointerEvent<HTMLCanvasElement>)=>void;
 onEnd?:(e:PointerEvent<HTMLCanvasElement>,cancel:boolean)=>void;onKey?:(e:KeyboardEvent<HTMLCanvasElement>)=>void;
}){
 const ref=useRef<HTMLCanvasElement>(null),d=24;
 useEffect(()=>{
  const c=ref.current?.getContext('2d');if(!c)return;
  const n=island.size;
  for(const [i,t] of island.tiles.entries()){
   const x=(i%n)*d,z=Math.floor(i/n)*d;
   c.fillStyle=t.ground==='grass'?seasonGrass[island.season]:tileColors[t.ground];c.fillRect(x,z,d,d);
   c.lineWidth=.8;c.strokeStyle='#233f3435';c.strokeRect(x+.5,z+.5,d-1,d-1);
   c.fillStyle=t.ground==='water'?'#ffffff29':'#263b3929';
   if(t.ground==='water')c.fillRect(x+i%10,z+4+i%14,9,1);
   if(t.ground==='bridge')for(let i=4;i<d;i+=5)c.fillRect(x,z+i,d,1);
   if(t.ground==='hill')c.fillRect(x,z+d-5,d,5);
   if(t.prop==='none')continue;
   if(t.prop==='house'||t.prop==='shop'||t.prop==='museum'){
    c.fillStyle='#f8e6c8';c.fillRect(x+4,z+8,16,14);c.fillStyle=t.prop==='house'?'#b9584e':t.prop==='shop'?'#3c668b':'#865ca3';
    c.beginPath();c.moveTo(x+2,z+10);c.lineTo(x+12,z+2);c.lineTo(x+22,z+10);c.fill();c.fillStyle='#483b47';c.fillRect(x+10,z+14,4,8);
   }else{
    c.fillStyle=t.prop==='tree'?'#285f45':t.prop==='flowers'?'#a14b81':t.prop==='lamp'?'#846739':'#46546b';
    c.beginPath();c.arc(x+12,z+12,8,0,2*Math.PI);c.fill();
    c.fillStyle='#fff2d3';c.font='bold 14px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(objects[t.prop],x+12,z+12);
   }
  }
  if(island.weather!=='clear'){
   c.fillStyle=island.weather==='rain'?'#344b872b':'#e9fbfb40';c.fillRect(0,0,n*d,n*d);
   c.fillStyle='#f0ffff8a';for(let i=0;i<n*3;i++)c.fillRect((i*137+54)%(n*d),(i*59+35)%(n*d),1,island.weather==='rain'?5:2);
  }
  if(island.hour<6||island.hour>=19){c.fillStyle='#20214b55';c.fillRect(0,0,n*d,n*d);}
  if(selection){
   const r=rect(selection.a,selection.b);c.fillStyle='#ffe87b50';c.fillRect(r.x*d,r.z*d,r.width*d,r.height*d);
   c.strokeStyle='#fff3a3';c.lineWidth=3;c.strokeRect(r.x*d+1.5,r.z*d+1.5,r.width*d-3,r.height*d-3);
  }
  if(cursor){c.lineWidth=3;c.strokeStyle='#123332';c.strokeRect(cursor.x*d+1.5,cursor.z*d+1.5,d-3,d-3);
   c.lineWidth=2;c.strokeStyle='#fff7d8';c.strokeRect(cursor.x*d+3,cursor.z*d+3,d-6,d-6);}
 },[island,cursor,selection]);
 return <canvas ref={ref} width={island.size*d} height={island.size*d} tabIndex={onKey?0:undefined} data-workshop-map={onKey?'editor':'preview'}
   aria-label={island.name+' '+island.size+'×'+island.size} onPointerDown={onStart} onPointerMove={onMove}
   onPointerUp={onEnd?e=>onEnd(e,false):undefined} onPointerCancel={onEnd?e=>onEnd(e,true):undefined}
   onLostPointerCapture={onEnd?e=>onEnd(e,true):undefined} onKeyDown={onKey}/>;
}
export function IslandCreativeStudio({lang,onClose}:{lang:Lang;onClose:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],t=(v:keyof typeof labels)=>labels[v][lang];
 const [loaded,setLoaded]=useState(load),[save,setSave]=useState(loaded.save);
 const [tab,setTab]=useState<'islands'|'build'|'exchange'|'preview'|'coedit'>(save?.selected?'build':'islands');
 const [startedCoedit,setStartedCoedit]=useState(false);
 const [name,setName]=useState(''),[size,setSize]=useState<Island['size']>(16),[notice,setNotice]=useState('');
 const [tool,setTool]=useState<'terrain'|'objects'|'area'|'paste'>('terrain');
 const [ground,setGround]=useState<Tile['ground']>('grass'),[object,setObject]=useState<Tile['prop']>('house');
 const [cursor,setCursor]=useState<Point>({x:0,z:0}),[selection,setSelection]=useState<Range>(),[buffer,setBuffer]=useState<Area>();
 const [history,setHistory]=useState(blankHistory),[draft,setDraft]=useState<Island>();
 const [confirm,setConfirm]=useState<'exit'|'delete'|'reload'>();
 const [incoming,setIncoming]=useState<Island>(),[copyName,setCopyName]=useState('');
 const title=useId(),root=useRef<HTMLDivElement>(null),upload=useRef<HTMLInputElement>(null),readSerial=useRef(0);
 const stroke=useRef<{id:number;start:Island;current:Island;last:Point;part:Partial<Tile>}|null>(null);
 const island=save?.islands.find(i=>i.id===save.selected),shown=draft??island,dirty=save!==loaded.save;
 useEffect(()=>{root.current?.querySelector('button')?.focus();return()=>{readSerial.current++;};},[]);
 function reset(){stroke.current=null;setCursor({x:0,z:0});setSelection(undefined);setHistory(blankHistory());setDraft(undefined);}
 function choose(saveNext:NonNullable<typeof save>){setSave(saveNext);reset();setTab('build');setNotice('');}
 function amend(next:Island,from=island){
  if(!save||!from||next===from)return;
  setSave({...save,islands:save.islands.map(i=>i.id===next.id?next:i)});
  setHistory({past:[...history.past,from].slice(-24),future:[]});setNotice('');
 }
 function undo(redo:boolean){
  const next=redo?history.future[0]:history.past.at(-1);
  if(!save||!island||!next||stroke.current)return;
  setSave({...save,islands:save.islands.map(i=>i.id===island.id?next:i)});
  setHistory(redo?{past:[...history.past,island],future:history.future.slice(1)}:{past:history.past.slice(0,-1),future:[island,...history.future]});
 }
 function persist(){
  if(!save||stroke.current)return;
  let result:ReturnType<typeof saveWorkshop>;try{result=saveWorkshop(localStorage,save,loaded.raw);}catch{result={code:'failed'};}
  if(result.code==='saved'){setLoaded({code:'ready',raw:result.raw,save:result.save});setSave(result.save);setNotice(L('アトリエに保存しました。','Workshop saved.','アトリエに ほぞんしたよ。'));}
  else setNotice(result.code==='stale'?L('別のタブで更新されました。上書きしていません。','Another tab saved first; nothing was overwritten.','べつの タブで ほぞんしたよ。うわがき していないよ。'):
   L('保存できません。空き容量を確認してください。','Save failed. Check available storage and retry.','ほぞん できなかったよ。あきようりょうを かくにんしてね。'));
 }
 function reload(){const r=load();setLoaded(r);setSave(r.save);reset();setTab(r.save?.selected?'build':'islands');setNotice('');setConfirm(undefined);}
 function close(){if(dirty)setConfirm('exit');else onClose();}
 function clamp(v:number){return Math.max(0,Math.min((island?.size??1)-1,Math.floor(v)));}
 function point(e:PointerEvent<HTMLCanvasElement>){const b=e.currentTarget.getBoundingClientRect(),n=island?.size??1;return {x:clamp((e.clientX-b.left)/b.width*n),z:clamp((e.clientY-b.top)/b.height*n)};}
 function apply(p:Point){
  if(!island)return;setCursor(p);
  if(tool==='area'){setSelection(s=>!s||s.done?{a:p,b:p,done:false}:{a:s.a,b:p,done:true});return;}
  if(tool==='paste'&&buffer){
   const next=pasteArea(island,p,buffer);if(next===island)setNotice(L('範囲がはみ出します。','The copied area does not fit here.','はんいが はみだすよ。'));else amend(next);return;
  }
  if(tool==='terrain'||tool==='objects')amend(paint(island,p,tool==='terrain'?{ground}:{prop:object}));
 }
 function pointerDown(e:PointerEvent<HTMLCanvasElement>){
  if(!island||stroke.current||e.button!==0||confirm)return;const at=point(e);e.preventDefault();e.currentTarget.focus();
  if(tool==='area'||tool==='paste'){apply(at);return;}
  const part=tool==='terrain'?{ground}:{prop:object};
  e.currentTarget.setPointerCapture(e.pointerId);const next=paint(island,at,part);
  stroke.current={id:e.pointerId,start:island,current:next,last:at,part};setCursor(at);setDraft(next);
 }
 function pointerMove(e:PointerEvent<HTMLCanvasElement>){
  const s=stroke.current;if(s?.id!==e.pointerId)return;
  const p=point(e);s.current=brush(s.current,s.last,p,s.part);s.last=p;setDraft(s.current);setCursor(p);
 }
 function pointerEnd(e:PointerEvent<HTMLCanvasElement>,cancel:boolean){
  const s=stroke.current;if(s?.id!==e.pointerId)return;
  if(!cancel){pointerMove(e);amend(s.current,s.start);}stroke.current=null;setDraft(undefined);
 }
 function boardKey(e:KeyboardEvent<HTMLCanvasElement>){
  const delta=ranges[e.key as keyof typeof ranges];
  if(delta){e.preventDefault();setCursor({x:clamp(cursor.x+delta[0]),z:clamp(cursor.z+delta[1])});}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();apply(cursor);}
 }
 function dialogKey(e:KeyboardEvent<HTMLDivElement>){
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(confirm)setConfirm(undefined);else close();}
  if(e.key==='Tab'){
   const stops=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),canvas[tabindex="0"]'))
    .filter(el=>el.getClientRects().length&&!el.closest('[inert]'));
   if(!stops.length)return;
   if(e.shiftKey&&document.activeElement===stops[0]||!e.shiftKey&&document.activeElement===stops.at(-1)){e.preventDefault();(e.shiftKey?stops.at(-1):stops[0])?.focus();}
  }
 }
 function download(){
  if(!island)return;const content=exportPlan(island);if(!content)return;
  try{
   const url=URL.createObjectURL(new Blob([content],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='gakuro-workshop'+PLAN_EXTENSION;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   setNotice(L('ファイルを用意しました。相手に手動で渡してください。','Plan downloaded. Send the file yourself.','ファイルを わたしてね。'));
  }catch{setNotice(L('ファイルを出力できません。','Download unavailable.','かきだせなかったよ。'));}
 }
 async function read(file:File){
  const serial=++readSerial.current;setIncoming(undefined);setCopyName('');setNotice('');
  try{
   const result=file.size>MAX_PLAN_SIZE?{code:'size' as const}:importPlan(await file.text());if(serial!==readSerial.current)return;
   if(result.code==='ready'){setIncoming(result.island);setCopyName(result.island.name);return;}
   setNotice(result.code==='version'?L('未対応の島案バージョンです。','Unsupported plan version.','よめない バージョンだよ。'):
    result.code==='size'?L('島案は64KBまでです。','Plans must be 64 KB or smaller.','64KBまでだよ。'):
    L('自由開拓の島案ではありません。通常のセーブは取り込みません。','This is not a workshop plan. Regular saves are never imported.','いつもの しまの ほぞんは よまないよ。'));
  }catch{if(serial===readSerial.current)setNotice(L('ファイルを読めませんでした。','Could not read the file.','ファイルを よめなかったよ。'));}
 }
 return <div className="island-creative" ref={root} role="dialog" aria-modal="true" aria-labelledby={title} data-gamepad-modal onKeyDown={dialogKey}>
  <header inert={Boolean(confirm)}><div><small>ISLAND CREATIVE WORKSHOP</small><h2 id={title}>{L('自由開拓アトリエ','Island workshop','じゆう かいたく アトリエ')}</h2></div>
   <button data-workshop-close onClick={close}>{L('島へ戻る','Back to island','しまへ もどる')}</button></header>
  <p className="workshop-note">{L('アトリエの島は別保存。通常の島に持ち物・コイン・実績は移りません。','Workshop islands are saved separately. Items, coins and achievements never transfer.','アトリエは べつに ほぞんするよ。もちもの・コイン・きろくは うつらないよ。')}</p>
  {!save&&<p role="alert">{L('保存を開けません。元のデータは保持しています。','The save cannot be opened. Original data is preserved.','ほぞんを よめないよ。もとの きろくは のこるよ。')}</p>}
  <div className="workshop-buttons" inert={Boolean(confirm)}>
   <button data-workshop-islands disabled={!save} aria-pressed={tab==='islands'} onClick={()=>setTab('islands')}>{L('島の一覧','My islands','しまの いちらん')} {save?.islands.length??0}/{ISLAND_LIMIT}</button>
   <button data-workshop-build disabled={!island} aria-pressed={tab==='build'} onClick={()=>setTab('build')}>{L('島を編集','Edit island','しまを へんしゅう')}</button>
   {island&&tab!=='preview'&&<button data-workshop-preview onClick={()=>setTab('preview')}>{L('3Dで歩いて見る','Walk around in 3D','3Dで あるいて みる')}</button>}
   <button data-workshop-exchange disabled={!save} aria-pressed={tab==='exchange'} onClick={()=>setTab('exchange')}>{L('島案を渡す','Exchange plans','あんを わたす')}</button>
   <button data-workshop-coedit aria-pressed={tab==='coedit'} disabled={!save} onClick={()=>{setStartedCoedit(true);setTab('coedit');}}>{L('共同制作','Build together','きょうどう せいさく')}</button>
   <button data-workshop-save disabled={!save||!dirty} onClick={persist}>{L('アトリエを保存','Save workshop','アトリエを ほぞん')}</button>
   <button onClick={()=>dirty?setConfirm('reload'):reload()}>{L('読み直す','Reload save','よみなおす')}</button>
  </div>
  {notice&&<p className="workshop-note" role="status">{notice}</p>}
  {tab==='islands'&&save&&<section className="workshop-shelf" inert={Boolean(confirm)}>
   <ul>{save.islands.map(i=><li key={i.id}><button data-workshop-island={i.id} onClick={()=>choose({...save,selected:i.id})}>{i.name} <small>{i.size}×{i.size} · {t(i.season)}</small></button></li>)}</ul>
   <div className="workshop-buttons"><label>{L('島の名前','Island name','しまの なまえ')}<input data-workshop-name maxLength={28} value={name} onChange={e=>setName(e.target.value)}/></label>
   <label>{L('広さ','Size','ひろさ')}<select data-workshop-size value={size} onChange={e=>setSize(Number(e.target.value) as Island['size'])}>{SIZES.map(n=><option key={n} value={n}>{n}×{n}</option>)}</select></label></div>
   <div className="workshop-buttons">
    <button data-workshop-new disabled={!name.trim()||save.islands.length>=ISLAND_LIMIT} onClick={()=>{choose(addIsland(save,createIsland(name,size)));setName('');}}>{L('新しい島を作る','Create island','あたらしい しま')}</button>
    <button data-workshop-duplicate disabled={!island||!name.trim()||save.islands.length>=ISLAND_LIMIT} onClick={()=>{if(island)choose(forkIsland(save,island,name));setName('');}}>{L('選んだ島を複製','Duplicate island','しまを ふくせい')}</button>
    <button disabled={!island||!name.trim()} onClick={()=>{if(island)amend({...island,name:name.trim()});setName('');}}>{L('名前を変更','Rename island','なまえを かえる')}</button>
    <button data-workshop-delete disabled={!island} onClick={()=>setConfirm('delete')}>{L('選んだ島を削除','Delete selected island','しまを けす')}</button>
   </div>
  </section>}
  {tab==='build'&&island&&shown&&<div className="workshop-layout" inert={Boolean(confirm)}>
   <div className="workshop-board"><WorkshopMap island={shown} cursor={cursor} selection={selection} onStart={pointerDown} onMove={pointerMove} onEnd={pointerEnd} onKey={boardKey}/>
    <small>{shown.name} · {cursor.x+1}, {cursor.z+1} · {t(shown.tiles[cursor.z*shown.size+cursor.x].ground)}</small></div>
   <aside className="workshop-tools">
    <div className="workshop-buttons">{(['terrain','objects','area','paste'] as const).map((item,index)=><button key={item} data-workshop-tool={item} disabled={item==='paste'&&!buffer} aria-pressed={tool===item} onClick={()=>setTool(item)}>
     {[L('地形','Terrain','ちけい'),L('建物・住人','Objects','たてもの・じゅうにん'),L('範囲','Area','はんい'),L('貼り付け','Paste','はりつけ')][index]}</button>)}</div>
    <div className="workshop-buttons">
     {tool==='terrain'&&GROUNDS.map(g=><button key={g} data-workshop-ground={g} aria-pressed={ground===g} onClick={()=>setGround(g)}><i style={{background:tileColors[g]}}/>{t(g)}</button>)}
     {tool==='objects'&&OBJECTS.map(o=><button key={o} data-workshop-object={o} aria-pressed={object===o} onClick={()=>setObject(o)}>{objects[o]} {t(o)}</button>)}
     {tool==='area'&&<><p>{L('範囲の両端を順番に選択。','Select two opposite corners.','はしを ふたつ えらぶ。')}</p>
      <button data-workshop-copy disabled={!selection?.done} onClick={()=>{if(selection){setBuffer(copyArea(island,selection.a,selection.b));setSelection(undefined);setTool('paste');}}}>{L('範囲をコピー','Copy area','はんいを コピー')}</button>
      <button data-workshop-clear disabled={!selection?.done} onClick={()=>{if(selection)amend(reclaim(island,selection.a,selection.b));setSelection(undefined);}}>{L('一括回収','Clear objects','まとめて かいしゅう')}</button></>}
     {tool==='paste'&&buffer&&<small>{buffer.width}×{buffer.height} · {L('左上の位置を選択。','Pick the upper-left tile.','ひだりうえを えらぶ。')}</small>}
    </div>
    <div className="workshop-buttons">
     <label>{L('季節','Season','きせつ')}<select data-workshop-season value={island.season} onChange={e=>amend({...island,season:e.target.value as Island['season']})}>{SEASONS.map(v=><option key={v} value={v}>{t(v)}</option>)}</select></label>
     <label>{L('天気','Weather','てんき')}<select data-workshop-weather value={island.weather} onChange={e=>amend({...island,weather:e.target.value as Island['weather']})}>{WEATHER.map(v=><option key={v} value={v}>{t(v)}</option>)}</select></label>
     <label>{L('時刻','Time','じこく')}<select data-workshop-hour value={island.hour} onChange={e=>amend({...island,hour:Number(e.target.value)})}>{Array.from({length:24},(_,n)=><option key={n} value={n}>{String(n).padStart(2,'0')}:00</option>)}</select></label>
    </div>
    <div className="workshop-buttons"><button data-workshop-undo disabled={!history.past.length} onClick={()=>undo(false)}>{L('元に戻す','Undo','もとに もどす')}</button>
     <button data-workshop-redo disabled={!history.future.length} onClick={()=>undo(true)}>{L('やり直す','Redo','やりなおす')}</button></div>
   </aside>
  </div>}
  {startedCoedit&&save&&<div hidden={tab!=='coedit'} inert={Boolean(confirm)}><Suspense fallback={<p role="status">{L('接続画面を準備中…','Preparing invitations…','しょうたいの がめんを じゅんびちゅう…')}</p>}>
    <WorkshopCoedit lang={lang} island={island} Map={WorkshopMap} labels={t} canCopy={save.islands.length<ISLAND_LIMIT}
      onCopy={(result,name)=>{const next=forkIsland(save,result,name);if(next!==save){choose(next);setNotice(L('別の島に複製しました。残すにはアトリエを保存してください。','Copied as a separate island. Save the workshop to keep it.','べつの しまに うつしたよ。のこすには ほぞんしてね。'));}}}/>
  </Suspense></div>}
  {tab==='preview'&&island&&<div inert={Boolean(confirm)}><Suspense fallback={<p role="status">{L('3Dの島を準備中…','Loading the 3D island…','3Dの しまの じゅんびちゅう…')}</p>}><WorkshopPreview key={island.id} island={island} lang={lang} onBack={()=>setTab('build')} onAtmosphere={changes=>amend({...island,...changes})}/></Suspense></div>}
  {tab==='exchange'&&save&&<section className="workshop-exchange" inert={Boolean(confirm)}>
   <h3>{L('島案ファイルの受け渡し','Exchange island plans','あんの やりとり')}</h3>
   <p>{L('ファイルを手動で渡し、別の島として編集を引き継げます。同時編集ではありません。','Send a file so someone else can edit a separate copy. This is not live editing.','ファイルを わたすと、べつの しまに うつせるよ。どうじ へんしゅうでは ないよ。')}</p>
   <div className="workshop-buttons"><button data-workshop-export disabled={!island} onClick={download}>{L('選んだ島案を出力','Download selected plan','あんを かきだす')}</button>
    <button onClick={()=>upload.current?.click()}>{L('島案ファイルを選ぶ','Choose plan file','あんを えらぶ')}</button>
    <input ref={upload} data-workshop-file type="file" accept={PLAN_EXTENSION+',.json,application/json'} hidden onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void read(file);}}/></div>
   {incoming&&<div className="workshop-import" data-workshop-import-preview><WorkshopMap island={incoming}/><div><strong>{incoming.name}</strong>
    <p>{incoming.size}×{incoming.size} · {t(incoming.season)} · {t(incoming.weather)} · {String(incoming.hour).padStart(2,'0')}:00</p>
    <p>{L('元の島や同名の島は上書きしません。','Nothing is overwritten, including islands with the same name.','おなじ なまえの しまも かわらないよ。')}</p>
    <label>{L('コピーの名前','Name of the copy','うつしの なまえ')}<input data-workshop-import-name maxLength={28} value={copyName} onChange={e=>setCopyName(e.target.value)}/></label>
    <button data-workshop-import disabled={!copyName.trim()||save.islands.length>=ISLAND_LIMIT} onClick={()=>{const next=forkIsland(save,incoming,copyName);if(next===save)return;choose(next);setIncoming(undefined);setNotice(L('別の島として取り込みました。残すには保存してください。','Imported as a separate island. Save to keep it.','べつの しまに とりこんだよ。のこすなら ほぞんしてね。'));}}>{L('別の島として取り込む','Import as separate island','べつの しまに とりこむ')}</button>
   </div></div>}
  </section>}
  {confirm&&<section className="workshop-confirm" role="alertdialog" aria-modal="true" aria-label={L('確認','Confirm','かくにん')}>
   <p>{confirm==='delete'?L('このアトリエ島を削除しますか？ 通常の島は変わりません。','Delete this workshop island? Your regular save is unaffected.','この しまを けす？ いつもの しまは かわらないよ。'):
    L('保存していない編集を破棄しますか？','Discard unsaved changes?','ほぞんしていない へんしゅうを すてる？')}</p>
   <button ref={node=>node?.focus()} onClick={()=>setConfirm(undefined)}>{L('キャンセル','Cancel','やめる')}</button>
   <button data-workshop-confirm onClick={()=>{if(confirm==='exit')onClose();else if(confirm==='reload')reload();else if(save&&island){setSave(removeIsland(save,island.id));reset();setConfirm(undefined);}}}>{confirm==='delete'?L('削除する','Delete','けす'):L('破棄する','Discard','すてる')}</button>
  </section>}
 </div>;
}
