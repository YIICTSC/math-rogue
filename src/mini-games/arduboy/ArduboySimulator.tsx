import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import type { LanguageMode } from '../../types';
import { ARDUBOY_CATALOG, ARDUBOY_CART_BUILDER_URL, type ArduboyCatalogGame } from './arduboyCatalog';
import { buildCatalogCart, getCatalogFiles, localArduboyFiles, type PlayerFile } from './arduboyFiles';
import playerShell from './ardensFrame.html?raw';
import './arduboySimulator.css';
import './arduboyDevice.css';

type PlayerJob={id:number;title:string;files:PlayerFile[];isCart:boolean};
type KeyCode='ArrowUp'|'ArrowDown'|'ArrowLeft'|'ArrowRight'|'KeyA'|'KeyB'|'F8';
const KEY_CODES=new Set<KeyCode>(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyB','F8']);
const alias=(code:string)=>code==='KeyZ'?'KeyA':code==='KeyX'||code==='KeyS'?'KeyB':code;
const DOWNLOAD_SAFE=/(?:[<>:"/\\|?*\p{Cc}])/gu;

export default function ArduboySimulator({languageMode,onBack}:{languageMode:LanguageMode;onBack:()=>void}){
 const en=languageMode==='ENGLISH';
 const nativeTouch=typeof navigator!=='undefined'&&(navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches);
 const t=(ja:string,us:string)=>en?us:ja;
 const [filter,setFilter]=useState('');
 const [catalogOpen,setCatalogOpen]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false);
 const [selected,setSelected]=useState<ArduboyCatalogGame>(()=>ARDUBOY_CATALOG[0]);
 const [job,setJob]=useState<PlayerJob|null>(null);
 const [state,setState]=useState<'idle'|'fetching'|'starting'|'playing'|'error'>('idle');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const frame=useRef<HTMLIFrameElement>(null);
 const channel=useRef<MessagePort|null>(null);
 const nextJob=useRef(0);
 const pending=useRef<AbortController|null>(null);
 const shell=useRef<HTMLElement>(null);
 const input=useRef<HTMLInputElement>(null);
 const pressed=useRef(new Map<number,{code:KeyCode;since:number}>());
 const releases=useRef(new Map<KeyCode,number>());
 function clearPads(){
  releases.current.forEach(timer=>window.clearTimeout(timer));releases.current.clear();
  pressed.current.clear();setHeld([]);
 }
 const [held,setHeld]=useState<readonly KeyCode[]>([]);
 const query=filter.trim().toLowerCase();
 const games=ARDUBOY_CATALOG.filter(g=>!query||g.title.toLowerCase().includes(query)||g.developer?.toLowerCase().includes(query)||g.isFx&&query==='fx');
 const releaseAll=()=>{
  channel.current?.postMessage({type:'release'});
  clearPads();
 };
 useEffect(()=>{
  const viewport=window.visualViewport;
  const syncViewport=()=>{
   const root=shell.current;
   if(!root)return;
   if(viewport?.scale===1){
    root.style.setProperty('--arduboy-viewport-height',`${viewport.height}px`);
    root.style.setProperty('--arduboy-viewport-top',`${viewport.offsetTop}px`);
   }else{
    root.style.removeProperty('--arduboy-viewport-height');root.style.removeProperty('--arduboy-viewport-top');
   }
  };
  syncViewport();
  viewport?.addEventListener('resize',syncViewport);
  viewport?.addEventListener('scroll',syncViewport);
  const losingFocus=()=>{channel.current?.postMessage({type:'release'});clearPads();};
  window.addEventListener('blur',losingFocus);
  const orientation=window.matchMedia('(orientation: landscape)');
  orientation.addEventListener('change',losingFocus);
  const hiding=()=>{if(document.hidden)losingFocus();};
  document.addEventListener('visibilitychange',hiding);
  return ()=>{
   pending.current?.abort();channel.current?.close();
   releases.current.forEach(timer=>window.clearTimeout(timer));
   viewport?.removeEventListener('resize',syncViewport);
   viewport?.removeEventListener('scroll',syncViewport);
   window.removeEventListener('blur',losingFocus);
   orientation.removeEventListener('change',losingFocus);
   document.removeEventListener('visibilitychange',hiding);
  };
 },[]);
 useEffect(()=>{
  if(!job)return;
  const timeout=window.setTimeout(()=>setState(prev=>{
   if(prev!=='starting')return prev;
   setMessage('engine');
   return 'error';
  }),25000);
  return ()=>window.clearTimeout(timeout);
 },[job]);
 function begin(files:PlayerFile[],title:string){
  releaseAll();channel.current?.close();channel.current=null;
  setCatalogOpen(false);setToolsOpen(false);
  setJob({id:++nextJob.current,title,files,isCart:files[0]?.name==='cart.bin'});setMessage('');setState('starting');
 }
 function connectFrame(){
  if(!job||!frame.current?.contentWindow)return;
  channel.current?.close();
  const local=new MessageChannel(), jobId=job.id;
  channel.current=local.port1;
  local.port1.onmessage=({data})=>{
   if(!data||jobId!==nextJob.current)return;
   if(data.type==='ready'&&job.files.every(file=>file.bytes.byteLength>0)){
    local.port1.postMessage({type:'load',files:job.files},job.files.map(file=>file.bytes));
   }else if(data.type==='playing'){
    setState('playing');frame.current?.focus({preventScroll:true});
   }else if(data.type==='error'){
    setMessage(data.message==='engine'?'engine':'file');setState('error');
   }
  };
  // The sandbox has an opaque origin; only the precise iframe window receives a newly scoped MessagePort.
  frame.current.contentWindow.postMessage('learning-rogue-ardens-v1','*',[local.port2]);
 }
 async function runGame(game:ArduboyCatalogGame){
  if(busy)return;
  pending.current?.abort();const request=new AbortController();pending.current=request;
  setBusy(true);setMessage('');setState('fetching');
  try{const files=await getCatalogFiles(game,request.signal);if(!request.signal.aborted)begin(files,game.title);}
  catch{if(!request.signal.aborted){setMessage('source');setState('error');}}
  finally{if(!request.signal.aborted){setBusy(false);pending.current=null;}}
 }
 async function downloadCart(game:ArduboyCatalogGame){
  if(busy)return;
  pending.current?.abort();const request=new AbortController();pending.current=request;
  setBusy(true);setMessage('');
  try{
   const bytes=await buildCatalogCart(game,request.signal);
   if(request.signal.aborted)return;
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
   const link=document.createElement('a');link.href=url;link.download=(game.title.replace(DOWNLOAD_SAFE,'_').trim().slice(0,80)||'arduboy-fx')+'.bin';
   link.rel='noopener';document.body.append(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
   setMessage('download');
  }catch{if(!request.signal.aborted)setMessage('cart');}
  finally{if(!request.signal.aborted){setBusy(false);pending.current=null;}}
 }
 async function openFiles(event:ChangeEvent<HTMLInputElement>){
  const files=Array.from(event.currentTarget.files??[]);
  event.currentTarget.value='';
  if(!files.length||busy)return;
  setBusy(true);setMessage('');
  try{
   const payload=await localArduboyFiles(files);
   if(shell.current)begin(payload,files.find(f=>/\.hex$/i.test(f.name))?.name??files[0].name);
  }catch(error){if(shell.current){setMessage(error instanceof Error&&error.message==='fx-data-only'?'fx-data-only':'file');setState('error');}}
  finally{if(shell.current)setBusy(false);}
 }
 function cancelFetch(){
  pending.current?.abort();pending.current=null;setBusy(false);
  setState(prev=>prev==='fetching'?(job?'playing':'idle'):prev);
  setMessage('cancelled');
 }
 function sendKey(code:KeyCode,down:boolean){if(state==='playing')channel.current?.postMessage({type:'input',code,down});}
 function pointerDown(event:PointerEvent<HTMLButtonElement>,code:KeyCode){
  if(state!=='playing'||event.button!==0)return;
  event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);
  const scheduled=releases.current.get(code);
  if(scheduled!==undefined){window.clearTimeout(scheduled);releases.current.delete(code);}
  if(![...pressed.current.values()].some(p=>p.code===code)&&scheduled===undefined)sendKey(code,true);
  pressed.current.set(event.pointerId,{code,since:performance.now()});setHeld([...pressed.current.values()].map(p=>p.code));
 }
 function pointerUp(event:PointerEvent<HTMLButtonElement>){
  const key=pressed.current.get(event.pointerId);
  if(!key)return;
  const {code,since}=key;
  pressed.current.delete(event.pointerId);
  if(![...pressed.current.values()].some(p=>p.code===code)){
   // An ordinary short tap must span multiple emulator frames.
   const timer=window.setTimeout(()=>{releases.current.delete(code);sendKey(code,false);},Math.max(0,115-(performance.now()-since)));
   releases.current.set(code,timer);
  }
  setHeld([...pressed.current.values()].map(p=>p.code));
 }
 function control(code:KeyCode,label:string,visual:string){
  return <button type="button" className="arduboy-control" data-arduboy-key={code} data-held={held.includes(code)||undefined} disabled={state!=='playing'}
   aria-label={label} onPointerDown={e=>pointerDown(e,code)} onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={pointerUp}
   onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();sendKey(code,true);}}}
   onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();sendKey(code,false);}}}>{visual}</button>;
 }
 const error=message==='fx-data-only'?t('この.binはFXデータのみです。対応する.hexと一緒に選んでください。','This .bin contains FX data only. Select it with its matching .hex.')
  :message==='file'?t('このファイルの組み合わせ・形式は開けません。ファイルを確認してください。','These file types or combination cannot be opened.')
  :message==='source'?t('配布元から取得できませんでした。少し待って「遊ぶ」を押すか、手元のファイルを開いてください。','Source files could not be loaded. Retry Play, or open a local file.')
  :message==='engine'?t('シミュレータを起動できませんでした。通信を確認し、「遊ぶ」か「ファイルを開く」をもう一度選んでください。','The engine could not start. Check your connection, then retry Play or Open files.')
  :message==='cart'?t('この作品のBINを作成できませんでした。配布元・ファイル形式・FX容量を確認してください。','Could not build this title’s BIN. Check the source, format and FX capacity.')
  :message==='cancelled'?t('取得を中止しました。','Download cancelled.')
  :message==='download'?t('フラッシュカートを保存しました。「ファイルを開く」で読み込めます。','Flashcart saved. Choose Open files to load it again.'):'';
 return <main className="arduboy-app" ref={shell} data-arduboy-simulator data-arduboy-touch={nativeTouch||undefined} data-arduboy-catalog={catalogOpen||undefined} data-arduboy-playing={Boolean(job)&&state==='playing'||undefined} data-arduboy-tools={toolsOpen||undefined} onKeyDown={e=>{
   if(e.key==='Escape'&&catalogOpen){setCatalogOpen(false);return;}
   if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.metaKey||e.ctrlKey||e.altKey)return;
   const code=alias(e.code) as KeyCode;
   if(state==='playing'&&KEY_CODES.has(code)){e.preventDefault();if(!e.repeat)sendKey(code,true);}
  }} onKeyUp={e=>{
   const code=alias(e.code) as KeyCode;
   if(state==='playing'&&KEY_CODES.has(code))sendKey(code,false);
  }}>
  <header className="arduboy-header"><button type="button" onClick={onBack}>{t('← ミニゲーム','← Mini-games')}</button>
   <div className="arduboy-heading"><p>DEBUG / 8-BIT LAB</p><h1>{t('Arduboy シミュレータ','Arduboy Simulator')}</h1></div>
   <button className="arduboy-catalog-toggle" type="button" onClick={()=>setCatalogOpen(p=>!p)} aria-controls="arduboy-catalog" aria-expanded={catalogOpen}>{catalogOpen?t('一覧を閉じる','Close list'):t('ゲーム一覧','Games')}</button>
   {job&&state==='playing'&&<button type="button" className="arduboy-tools-toggle" aria-expanded={toolsOpen} aria-controls="arduboy-tools" onClick={()=>setToolsOpen(p=>!p)}>{t('操作','Tools')}</button>}
  </header>
  <div className="arduboy-columns">
   <aside id="arduboy-catalog" className="arduboy-library" aria-label={t('カートの先頭列','First cart column')}>
    <div className="arduboy-panel-head"><div><div className="arduboy-kicker">CART 01 / ARDUBOY + FX</div>
     <h2>{t('先頭列のゲーム','Games in the first column')} <span>{ARDUBOY_CATALOG.length}</span></h2></div></div>
    <input className="arduboy-search" type="search" placeholder={t('作品名・作者で検索（FXも可）','Search titles, developers or FX')} aria-label={t('ゲームを検索','Search games')} value={filter} onChange={e=>setFilter(e.target.value)}/>
    <ol className="arduboy-list" aria-label={t('ゲーム一覧','Game list')}>
     {games.map(g=><li key={g.id}><button type="button" className="arduboy-game" data-arduboy-game={g.id} aria-pressed={selected.id===g.id} onClick={()=>{setSelected(g);setCatalogOpen(false);setToolsOpen(true);}}>
      <span><strong>{g.title}</strong>{g.developer&&<small>{g.developer}</small>}</span><b>{g.isFx?'FX':'•'}</b>
     </button></li>)}
     {!games.length&&<li className="arduboy-empty">{t('該当するゲームはありません。','No matching games.')}</li>}
    </ol>
    <a href={ARDUBOY_CART_BUILDER_URL} target="_blank" rel="noreferrer noopener">Cart Builder ↗</a>
   </aside>
   <section className="arduboy-player arduboy-device" aria-label={t('シミュレータ本体','Simulator')}>
    <div id="arduboy-tools" className="arduboy-toolbox">
    <div className="arduboy-panel-head"><div><div className="arduboy-kicker">{selected.isFx?'ARDUBOY FX':'ARDUBOY'} / {t('選択中','SELECTED')}</div>
      <h2>{selected.title}</h2></div>
     {selected.sourceUrl&&<a href={selected.sourceUrl} target="_blank" rel="noreferrer noopener">{t('作品の出典 ↗','Source ↗')}</a>}
    </div>
    <div className="arduboy-actions">
     <button className="arduboy-primary" type="button" disabled={busy} onClick={()=>void runGame(selected)}>{t('▶ 遊ぶ','▶ Play')}</button>
     <button type="button" disabled={busy} onClick={()=>void downloadCart(selected)}>{t('.bin を保存','Save .bin')}</button>
     <button type="button" disabled={busy} onClick={()=>input.current?.click()}>{t('ファイルを開く','Open files')}</button>
     {busy&&pending.current&&<button type="button" onClick={cancelFetch}>{t('中止','Cancel')}</button>}
     <input ref={input} type="file" accept=".bin,.hex,.arduboy" multiple hidden onChange={e=>void openFiles(e)} data-arduboy-input/>
    </div>
    </div>
    <div className="arduboy-case-well"><div className="arduboy-console">
    <div className="arduboy-display" data-arduboy-state={state}>
     {job&&<iframe key={job.id} ref={frame} srcDoc={playerShell} sandbox="allow-scripts" referrerPolicy="no-referrer" title={t('Arduboy 実機画面','Arduboy game display')} onLoad={connectFrame}/>}
     {state!=='playing'&&<div className="arduboy-display-label" aria-hidden="true">{state==='fetching'||state==='starting'?'LOADING…':state==='error'?'CHECK FILE':'ARDUBOY READY'}</div>}
    </div>
    <div className="arduboy-controls-row" aria-label={t('ゲーム操作','Game controls')}><div className="arduboy-dpad">
      {control('ArrowUp',t('上','Up'),'▲')}{control('ArrowLeft',t('左','Left'),'◀')}{control('ArrowDown',t('下','Down'),'▼')}{control('ArrowRight',t('右','Right'),'▶')}
     </div><div className="arduboy-ab">{control('KeyB','B','B')}{control('KeyA','A','A')}</div></div>
    </div>
    </div>
    <p className="arduboy-hint" role="status">{error||(state==='playing'?(job?.isCart?t('→ でカテゴリ、↓ でゲームを選び、A で始めます。','Press → for the category, ↓ for a game, then A to play.'):(job?.title??'')):state==='starting'||state==='fetching'?t('読み込み中…','Loading…'):
     t('フラッシュカート .bin、.arduboy、または .hex ＋ FX用 .bin を開けます。','Open a flashcart .bin, .arduboy, or .hex with FX .bin files.'))}</p>
    <div className="arduboy-footer"><span>{nativeTouch?t('画面の下にある十字キー・A/Bで操作','Use the directions and A/B under the display'):t('方向キー ＋ A/Z・B/X','Arrows + A/Z and B/X')} · <a href="https://github.com/tiberiusbrown/Ardens" target="_blank" rel="noreferrer noopener">Ardens (MIT)</a></span>
     <button type="button" disabled={state!=='playing'} onClick={()=>{sendKey('F8',true);window.setTimeout(()=>sendKey('F8',false),90);}}>{t('リセット','Reset')}</button>
    </div>
   </section>
  </div>
 </main>;
}
