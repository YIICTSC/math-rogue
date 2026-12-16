import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import type { LanguageMode } from '../../types';
import { ARDUBOY_CATALOG, ARDUBOY_CART_BUILDER_URL, type ArduboyCatalogGame } from './arduboyCatalog';
import ArduboyCatalogBrowser from './ArduboyCatalogBrowser';
import { buildCatalogCart, getCatalogFiles, localArduboyFiles, type PlayerFile } from './arduboyFiles';
import {isPocketSave,readPocketSaves,writePocketSave} from './pocketSaves';
import playerShell from './ardensFrame.html?raw';
import './arduboySimulator.css';
import './arduboyDevice.css';

type PlayerJob={id:number;title:string;files:PlayerFile[];isCart:boolean};
type KeyCode='ArrowUp'|'ArrowDown'|'ArrowLeft'|'ArrowRight'|'KeyA'|'KeyB'|'F8';
const KEY_CODES=new Set<KeyCode>(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyB','F8']);
const alias=(code:string)=>code==='KeyZ'?'KeyA':code==='KeyX'||code==='KeyS'?'KeyB':code;
const DOWNLOAD_SAFE=/(?:[<>:"/\\|?*\p{Cc}])/gu;

type Props = {languageMode:LanguageMode;onBack?:()=>void;standalone?:boolean;onPlayingChange?:(playing:boolean)=>void};
export default function ArduboySimulator({languageMode,onBack,standalone=false,onPlayingChange}:Props){
 const en=languageMode==='ENGLISH';
 const nativeTouch=typeof navigator!=='undefined'&&(navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches);
 const t=(ja:string,us:string)=>en?us:ja;
 const [catalogOpen,setCatalogOpen]=useState(false);
 const [toolsOpen,setToolsOpen]=useState(false);
 const [selected,setSelected]=useState<ArduboyCatalogGame>(()=>ARDUBOY_CATALOG[0]);
 const [saveUnavailable,setSaveUnavailable]=useState(false);
 const [job,setJob]=useState<PlayerJob|null>(null);
 const [state,setState]=useState<'idle'|'fetching'|'starting'|'playing'|'error'>('idle');
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  onPlayingChange?.(state==='playing');
  return ()=>onPlayingChange?.(false);
 },[onPlayingChange,state]);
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
  setCatalogOpen(false);setToolsOpen(false);setBusy(false);
  setJob({id:++nextJob.current,title,files,isCart:files[0]?.name==='cart.bin'});setMessage('');setState('starting');
 }
 function resetToCatalog(){
  pending.current?.abort();pending.current=null;
  // Retire all input/messages from the previous job, even if it was still loading.
  ++nextJob.current;
  releaseAll();
  channel.current?.close();channel.current=null;
  setJob(null);setState('idle');setBusy(false);setMessage('');
  setToolsOpen(false);setCatalogOpen(true);
 }
 function connectFrame(){
  if(!job||!frame.current?.contentWindow)return;
  channel.current?.close();
  const local=new MessageChannel(), jobId=job.id;
  channel.current=local.port1;
  let hydrated=false;
  local.port1.onmessage=({data})=>{
   if(!data||jobId!==nextJob.current)return;
   if(data.type==='pocket-save'&&hydrated&&isPocketSave(data.save)){
    void writePocketSave(data.save).catch(()=>{if(jobId===nextJob.current)setSaveUnavailable(true);});
   }else if(data.type==='ready'&&job.files.every(file=>file.bytes.byteLength>0)){
    local.port1.postMessage({type:'load',files:job.files,language:en?'en':'ja'},job.files.map(file=>file.bytes));
   }else if(data.type==='playing'){
    setState('playing');frame.current?.focus({preventScroll:true});
   }else if(data.type==='error'){
    setMessage(data.message==='engine'?'engine':'file');setState('error');
   }
  };
  // The sandbox has an opaque origin; only the precise iframe window receives a newly scoped MessagePort.
  frame.current.contentWindow.postMessage('learning-rogue-ardens-v1','*',[local.port2]);
  setSaveUnavailable(false);
  void readPocketSaves().then(saves=>{
   if(jobId!==nextJob.current||channel.current!==local.port1)return;
   hydrated=true;
   local.port1.postMessage({type:'pocket-bootstrap',saves},saves.map(save=>save.bytes));
  },()=>{
   if(jobId!==nextJob.current||channel.current!==local.port1)return;
   setSaveUnavailable(true);
   local.port1.postMessage({type:'pocket-bootstrap',saves:[]});
  });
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
  const openedInJob=nextJob.current;
  const stillOpen=()=>Boolean(shell.current)&&nextJob.current===openedInJob;
  try{
   const payload=await localArduboyFiles(files);
   if(stillOpen())begin(payload,files.find(f=>/\.hex$/i.test(f.name))?.name??files[0].name);
  }catch(error){if(stillOpen()){setMessage(error instanceof Error&&error.message==='fx-data-only'?'fx-data-only':'file');setState('error');}}
  finally{if(stillOpen())setBusy(false);}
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
   if(e.target instanceof Element&&e.target.closest('#arduboy-catalog')||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.metaKey||e.ctrlKey||e.altKey)return;
   const code=alias(e.code) as KeyCode;
   if(state==='playing'&&KEY_CODES.has(code)){e.preventDefault();if(!e.repeat)sendKey(code,true);}
  }} onKeyUp={e=>{
   const code=alias(e.code) as KeyCode;
   if(state==='playing'&&KEY_CODES.has(code))sendKey(code,false);
  }}>
  <header className="arduboy-header">{!standalone&&<button type="button" onClick={onBack}>{t('← ミニゲーム','← Mini-games')}</button>}
   <div className="arduboy-heading"><p>{standalone?'8-BIT LAB':'DEBUG / 8-BIT LAB'}</p><h1>{standalone?'GAKURO POCKET':t('Arduboy シミュレータ','Arduboy Simulator')}</h1></div>
   <button className="arduboy-catalog-toggle" type="button" onClick={()=>setCatalogOpen(p=>!p)} aria-controls="arduboy-catalog" aria-expanded={catalogOpen}>{catalogOpen?t('一覧を閉じる','Close list'):t('ゲーム一覧','Games')}</button>
   {job&&state==='playing'&&<button type="button" className="arduboy-tools-toggle" aria-expanded={toolsOpen} aria-controls="arduboy-tools" onClick={()=>setToolsOpen(p=>!p)}>{t('操作','Tools')}</button>}
  </header>
  <div className="arduboy-columns">
   <ArduboyCatalogBrowser open={catalogOpen} selectedId={selected.id} t={t}
    onSelect={game=>{setSelected(game);setCatalogOpen(false);setToolsOpen(true);}}/>
   <section className="arduboy-player arduboy-device" aria-label={t('シミュレータ本体','Simulator')}>
    <div id="arduboy-tools" className="arduboy-toolbox">
    <div className="arduboy-panel-head"><div><div className="arduboy-kicker">{selected.isFx?'ARDUBOY FX':'ARDUBOY'} / {t('選択中','SELECTED')}</div>
      <h2>{selected.title}</h2></div>
     <a href={selected.sourceUrl??selected.websiteUrl??ARDUBOY_CART_BUILDER_URL} target="_blank" rel="noreferrer noopener">{t('作品の出典 ↗','Source ↗')}</a>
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
    <button type="button" className="arduboy-case-reset" aria-controls="arduboy-catalog" title={t('ゲームを終了して一覧へ','End game and return to the catalog')} onClick={resetToCatalog}>{t('リセット','Reset')}</button>
    <div className="arduboy-display" data-arduboy-state={state}>
     {job&&<iframe key={job.id} ref={frame} srcDoc={playerShell} sandbox="allow-scripts" allow="autoplay *" referrerPolicy="no-referrer" title={t('Arduboy 実機画面','Arduboy game display')} onLoad={connectFrame}/>}
     {state!=='playing'&&<div className="arduboy-display-label" aria-hidden="true">{state==='fetching'||state==='starting'?'LOADING…':state==='error'?'CHECK FILE':'ARDUBOY READY'}</div>}
    </div>
    <div className="arduboy-controls-row" aria-label={t('ゲーム操作','Game controls')}><div className="arduboy-dpad">
      {control('ArrowUp',t('上','Up'), '')}{control('ArrowLeft',t('左','Left'), '')}{control('ArrowDown',t('下','Down'), '')}{control('ArrowRight',t('右','Right'), '')}
     </div><div className="arduboy-ab">{control('KeyB','B','')}{control('KeyA','A','')}</div></div>
    </div>
    </div>
    {saveUnavailable&&<p className="arduboy-save-status" role="status">{t('このブラウザではセーブを保存できません。','This browser could not save game progress.')}</p>}
    <p className="arduboy-hint" role="status">{error||(state==='playing'?(job?.isCart?t('カート画面では、→でカテゴリ、↓で作品を選び、Aで始めます。','In the cart menu, press → for a category, ↓ for a game, then A to play.'):(job?.title??'')):state==='starting'||state==='fetching'?t('読み込み中…','Loading…'):
     t('フラッシュカート .bin、.arduboy、または .hex ＋ FX用 .bin を開けます。','Open a flashcart .bin, .arduboy, or .hex with FX .bin files.'))}</p>
    <div className="arduboy-footer"><span>{nativeTouch?t('十字キーとA/Bで操作','Use the D-pad and A/B to play'):t('方向キー ＋ A/Z・B/X','Arrows + A/Z and B/X')} · <a href="https://github.com/tiberiusbrown/Ardens" target="_blank" rel="noreferrer noopener">Ardens (MIT)</a></span>
    </div>
   </section>
  </div>
 </main>;
}
