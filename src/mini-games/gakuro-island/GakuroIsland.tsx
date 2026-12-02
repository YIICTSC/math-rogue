import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Bug,Compass,Fish,Leaf,Map,Package,Save,Settings2,Sun,TentTree} from 'lucide-react';
import type {MiniGameComponentProps} from '../../components/MiniGameRouter';
import {assetUrl} from '../../utils/assetPaths';
import {audioService} from '../../services/audioService';
import {PAD,useGameplayGamepad} from '../../hooks/useGameplayGamepad';
import IslandScene from './IslandScene';
import {IslandHeroPicker} from './IslandHeroPicker';
import type {IslandAvatar} from './islandHeroes';
import IslandStick from './IslandStick';
import {FISH_CATALOG,FISH_IDS,type FishId} from './fishCatalog';
import {INSECTS,INSECT_IDS,type InsectId} from './insectCatalog';
import {catchInsect,nearbyInsect} from './insects';
import {castLine,fishingSpot,reelLine,type FishingCast} from './fishing';
import {createIsland,getIsland,getConditions,getResidents,interact,movePlayer,tickIsland,readIslandSave,writeIslandSave,ISLAND_SAVE_KEY,ISLAND_BACKUP_KEY,ISLAND_ITEMS,ISLAND_RECIPES,sellItem,craftItem,type IslandState,type Item} from './engine';
import './island.css';

type Mode='real'|'play';
type Panel='settings'|'records'|'inventory'|'map'|'residents'|'workshop'|'market'|'fish'|'insects';
const PRESETS=[
 {seed:'sunrise-mile',ja:'あさひ湾',en:'Sunrise Cove',hint:['海辺から歩きやすい入り江','An easygoing coast by the bay','うみべを あるきやすい いりえ']},
 {seed:'ribbon-river',ja:'リボン川',en:'Ribbon River',hint:['橋を渡って川の両岸を探索','Explore both banks across the bridge','はしを わたって かわを たんけん']},
 {seed:'clover-shores',ja:'クローバー浜',en:'Clover Shore',hint:['木立と海の景色を楽しむ島','A shore with woods and open sea','きと うみの けしきを たのしむ しま']},
] as const;
const ART='sprites/mini-game-titles/gakuro-island-hero.webp';
const keys:Record<string,[number,number]>={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const keyFor=(key:string,mode:Mode)=>mode==='real'?key:key+':play';
const LABEL_ITEMS:Record<string,[string,string,string]>={wood:['木材','Wood','もくざい'],stone:['石','Stone','いし'],fruit:['くだもの','Fruit','くだもの'],petal:['花びら','Petal','はなびら'],shell:['貝がら','Shell','かいがら'],twig:['枝','Twig','えだ'],weed:['草','Grass','くさ'],bench:['ベンチ','Bench','ベンチ'],lamp:['ランタン','Lantern','ランタン'],rod:['つりざお','Fishing rod','つりざお'],net:['虫とりあみ','Bug net','むしとりあみ'],flower:['花','Flower','はな'],bouquet:['花束','Bouquet','はなたば'],charm:['お守り','Charm','おまもり']};
const labels:Record<string,[string,string,string]>={spring:['春','Spring','はる'],summer:['夏','Summer','なつ'],autumn:['秋','Autumn','あき'],winter:['冬','Winter','ふゆ'],sunny:['晴れ','Sunny','はれ'],clear:['晴れ','Clear','はれ'],cloudy:['くもり','Cloudy','くもり'],rain:['雨','Rain','あめ'],snow:['雪','Snow','ゆき'],fog:['霧','Fog','きり'],storm:['雷雨','Storm','らいう']};

const residentSchedule:Record<string,[string,string]>={
 '家の前でのんびり':['Relaxing at home','おうちの まえで のんびり'],
 '雨や雪を避けて家の軒下へ':['Sheltering under the eaves','あめや ゆきを よけて おうちへ'],
 '家に帰るところ':['Heading home','おうちへ かえる ところ'],
 '朝の花の見回り':['Checking the morning flowers','あさの はなを みまわり'],
 '広場でひと休み':['Taking a plaza break','ひろばで ひとやすみ'],
 '川辺の散歩':['Walking by the river','かわべを さんぽ'],
 '商店のお手伝い':['Helping at the market','おみせの おてつだい'],
 '道具の点検':['Inspecting tools','どうぐを てんけん'],
 '島の工作のお手伝い':['Helping with island crafts','しまの こうさくを おてつだい'],
 '潮風を観察':['Watching the sea breeze','しおかぜを かんさつ'],
 '海辺を散歩':['Walking along the shore','うみべを さんぽ']
};
const RESULTS:Record<string,[string,string]> = {
 'too-far':['Walk up to something to interact.','ものの そばで しらべてね。'],
 talk:['You chatted with a neighbor.','じゅうみんと おはなししたよ。'],
 'already-gathered':['Come back another day to gather here.','また あした とりに きてね。'],
 full:['Your bag is full.','もちものが いっぱいだよ。'], gathered:['You found a useful material!','そざいを ひろったよ！'],
 shop:['You’re at the island market.','しまの おみせだよ。'],hall:['Welcome to the workshop.','こうさくしつへ ようこそ。'],
 dock:['This is the island pier.','しまの さんばしだよ。'],house:['A neighbor lives here.','じゅうみんの おうちだよ。'],
 'need-shop':['Sell items beside the island market.','おみせの そばで うってね。'],
 'not-enough-items':['You don’t have enough items to sell.','うる ものが たりないよ。'],sold:['Sold! The coins went into your bag.','うれたよ！コインを もらったよ。'],
 'need-hall':['Craft beside the island workshop.','こうさくしつの そばで つくってね。'],
 'unknown-recipe':['This recipe isn’t available.','この レシピは つかえないよ。'],
 'not-enough-materials':['Gather more materials for this recipe.','つくる そざいが たりないよ。'],crafted:['Crafting finished! Check your bag.','できたよ！もちものを みてね。']
};
function loadSlot(mode:Mode) {
  try {
    const saved=localStorage.getItem(keyFor(ISLAND_SAVE_KEY,mode));
    return readIslandSave(saved)??readIslandSave(localStorage.getItem(keyFor(ISLAND_BACKUP_KEY,mode)));
  } catch { return null; }
}
function persistSlot(state:IslandState) {
  const mode=state.mode as Mode, key=keyFor(ISLAND_SAVE_KEY,mode), backup=keyFor(ISLAND_BACKUP_KEY,mode);
  try {
    const next=writeIslandSave(state);
    const current=localStorage.getItem(key);
    if(current===next)return true;
    if(current&&readIslandSave(current))localStorage.setItem(backup,current);
    localStorage.setItem(key,next);
    return true;
  } catch {return false;}
}
type World=ReturnType<typeof getIsland>;
function IslandMap({world,position,title}:{world:World;position?:{x:number;z:number};title:string}) {
 const canvas=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
   const target=canvas.current,ctx=target?.getContext('2d');if(!ctx||!target)return;
   const palette:Record<string,string>={grass:'#7fbb78',sand:'#ead390',sea:'#75bbb9',river:'#59b5cf',bridge:'#99704c',plaza:'#e9af74',path:'#dfbd85'};
   ctx.fillStyle=palette.sea;ctx.fillRect(0,0,target.width,target.height);
   const w=target.width/world.width,h=target.height/world.height;
   for(const t of world.tiles){ctx.fillStyle=palette[t.terrain]??palette.grass;ctx.fillRect(t.x*w,t.z*h,Math.ceil(w),Math.ceil(h));}
   for(const e of world.entities.filter(e=>['hall','shop','house','dock'].includes(e.kind))){
     ctx.fillStyle='#805a43';ctx.fillRect(e.x*w-1,e.z*h-1,w+2,h+2);
   }
   const point=position??world.spawn;
   ctx.beginPath();ctx.arc((point.x+.5)*w,(point.z+.5)*h,Math.max(3,w*.75),0,Math.PI*2);
   ctx.fillStyle='#ff795c';ctx.fill();ctx.strokeStyle='#fff8dd';ctx.lineWidth=2;ctx.stroke();
 },[world,position]);
 return <canvas ref={canvas} width={180} height={140} className="island-map" role="img" aria-label={title}/>;
}

export default function GakuroIsland({onBack,languageMode='JAPANESE'}:MiniGameComponentProps) {
 const lang=languageMode==='ENGLISH'?1:languageMode==='HIRAGANA'?2:0;
 const L=(ja:string,en:string,hira:string)=>[ja,en,hira][lang];
 const loc=(value:string)=>labels[value]?.[lang]??value;
 const scheduleLabel=(value:string)=>lang===0?value:residentSchedule[value]?.[lang-1]??value;
 const fishName=(id:FishId)=>FISH_CATALOG[id].names[lang];
 const bugName=(id:InsectId)=>INSECTS[id].names[lang];
 const item=(value:string)=>Object.hasOwn(INSECTS,value)?bugName(value as InsectId):Object.hasOwn(FISH_CATALOG,value)?fishName(value as FishId):LABEL_ITEMS[value]?.[lang]??value;
 const title=L('ひろがれ学ロアイランド','Gakuro Island','ひろがれ がくロアイランド');
 const [phase,setPhase]=useState<'title'|'setup'|'field'>('title');
 const [mode,setMode]=useState<Mode>('real');
 const [seed,setSeed]=useState<string>(PRESETS[0].seed);
 const [islandName,setIslandName]=useState('');
 const [playerName,setPlayerName]=useState('');
 const [avatar,setAvatar]=useState<IslandAvatar>('islander');
 const [saved,setSaved]=useState<IslandState|null>(()=>loadSlot('real'));
 const [sandbox,setSandbox]=useState<IslandState|null>(()=>loadSlot('play'));
 const [state,setState]=useState<IslandState|null>(null);
 const current=useRef(state);current.current=state;
 const [panel,setPanel]=useState<Panel|null>(null);
 const [message,setMessage]=useState('');
 const [cast,setCast]=useState<FishingCast|null>(null),castRef=useRef<FishingCast|null>(null);
 const [biting,setBiting]=useState(false);
 const [saveFailure,setSaveFailure]=useState(false);
 const [lowQuality,setLowQuality]=useState(()=>{try{return localStorage.getItem('learning-rogue:gakuro-island:quality')!=='normal';}catch{return true;}});
 const [sound,setSound]=useState(true);
 const [confirmReset,setConfirmReset]=useState(false);
 const pressed=useRef<[number,number]|null>(null),padAt=useRef(0);
 const world=useMemo(()=>getIsland(state?.seed??seed),[state?.seed,seed]);
 const conditions=state?getConditions(state):null,residents=state?getResidents(state):[];
 const update=useCallback((next:IslandState)=>{
   current.current=next;setState(next);
 },[]);
 const walk=useCallback((dx:number,dz:number)=>{
   const existing=current.current;if(!existing||castRef.current)return false;
   const next=movePlayer(existing,dx,dz);if(next===existing)return false;
   update(next);return true;
 },[update]);
 const changeCast=(next:FishingCast|null)=>{
   castRef.current=next;setCast(next);setBiting(false);
 };
 const startFishing=()=>{
   if(!current.current||panel||castRef.current)return;
   const next=castLine(current.current,performance.now(),Math.random(),Math.random());
   if(!next)return;
   pressed.current=null;setMessage('');changeCast(next);
   if(sound)audioService.playSound('select');
 };
 const scoopInsect=()=>{
   if(!current.current||castRef.current||panel)return;
   const result=catchInsect(current.current);
   if(result.code==='caught'){
     update(result.state);setSaveFailure(!persistSlot(result.state));
     setMessage(L('つかまえた！','Caught one!','つかまえたよ！')+' '+bugName(result.insect));
     if(sound)audioService.playSound('select');
   }else if(result.code==='need-net'){
     setMessage(L('案内所の工作台で虫とりあみを作ろう。','Craft a bug net at the workshop.','あんないじょで むしとりあみを つくろう。'));
   }else if(result.code==='full'){
     setMessage(L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'));
   }
 };
 const reelFishing=()=>{
   const active=castRef.current,base=current.current;
   if(!active||!base)return;
   changeCast(null);
   const result=reelLine(base,active,performance.now());
   if(result.code==='caught'){
     update(result.state);setSaveFailure(!persistSlot(result.state));
     setMessage(L('つれた！','Caught it!','つれたよ！')+' '+fishName(result.fish));
     if(sound)audioService.playSound('select');
   }else if(result.code==='early'){
     setMessage(L('早すぎた！ウキが沈むまで待とう。','Too early! Wait for the float to dip.','はやかった！ ウキが しずむまで まとう。'));
   }else if(result.code==='full'){
     setMessage(L('これ以上は持てません。','Your bag is full.','これいじょうは もてないよ。'));
   }else if(result.code==='late'){
     setMessage(L('魚が逃げた。もう一度つってみよう。','The fish got away. Try another cast.','さかなが にげたよ。もういちど つってみよう。'));
   }
 };
 useEffect(()=>{
   if(!cast)return;
   if(phase!=='field'||panel){changeCast(null);return;}
   const wait=window.setTimeout(()=>{if(castRef.current===cast)setBiting(true);},Math.max(0,cast.biteAt-performance.now()));
   const expire=window.setTimeout(()=>{
     if(castRef.current!==cast)return;
     changeCast(null);
     setMessage(lang===1?'The fish got away. Try another cast.':lang===2?'さかなが にげたよ。もういちど つってみよう。':'魚が逃げた。もう一度つってみよう。');
   },Math.max(0,cast.endsAt-performance.now()));
   const cancel=()=>changeCast(null);
   const visibility=()=>{if(document.hidden)cancel();};
   window.addEventListener('blur',cancel);window.addEventListener('pagehide',cancel);document.addEventListener('visibilitychange',visibility);
   return()=>{clearTimeout(wait);clearTimeout(expire);window.removeEventListener('blur',cancel);window.removeEventListener('pagehide',cancel);document.removeEventListener('visibilitychange',visibility);};
 },[cast,phase,panel,lang]);
 const useResult=(result:ReturnType<typeof interact>)=>{
   update(result.state);
   const copy=RESULTS[result.code];
   setMessage(lang===0||!copy?result.message:copy[lang-1]);
 };
 const useNearby=()=>{
   if(castRef.current){reelFishing();return;}
   const base=current.current;if(!base)return;
   const result=interact(base);useResult(result);
   if(result.code==='shop')setPanel('market');
   if(result.code==='hall')setPanel('workshop');
   if(sound)audioService.playSound('select');
 };
 const resume=(next:IslandState)=>{
   setConfirmReset(false);setPanel(null);setMessage('');update(tickIsland(next));
   setPhase('field');if(sound)void audioService.unlockAudio();
 };
 const newGame=(islandMode:Mode)=>{
   setMode(islandMode);setPanel(null);setConfirmReset(false);setPhase('setup');
 };
 const begin=()=>{
   const occupied=mode==='play'?sandbox:saved;
   if(occupied&&!confirmReset){setConfirmReset(true);return;}
   const next=createIsland({name:islandName.trim()||L('こもれび島','Sunbeam Isle','こもれびしま'),playerName:playerName.trim()||L('旅人','Traveler','たびびと'),seed,mode,avatar});
   if(!persistSlot(next))setSaveFailure(true);
   if(mode==='play')setSandbox(next);else setSaved(next);
   resume(next);
 };
 const save=()=>{
   const s=current.current;if(!s)return;
   const ok=persistSlot(s);setSaveFailure(!ok);
   if(ok){if(s.mode==='play')setSandbox(s);else setSaved(s);}
   return ok;
 };
 const leave=()=>{
   if(phase==='field'&&!save()&&!window.confirm(L('保存できませんでした。島を出ますか？','Could not save. Leave the island?','ほぞんできなかったよ。しまを でる？')))return;
   changeCast(null);pressed.current=null;setPanel(null);setMessage('');setPhase('title');
 };
 useEffect(()=>{
   if(!sound)return;
   return audioService.acquireBgmScene('rest',{theme:'elementary'},25);
 },[sound]);
 useEffect(()=>{
   if(phase!=='field')return;
   let last=Date.now();
   const second=window.setInterval(()=>{
     const now=Date.now();const delta=now-last;last=now;
     if(current.current&&!document.hidden)update(tickIsland(current.current,now,delta));
   },1000);
   const move=window.setInterval(()=>{if(pressed.current&&!panel&&!document.hidden)walk(...pressed.current);},145);
   const autosave=window.setInterval(()=>{if(current.current&&!document.hidden&&!persistSlot(current.current))setSaveFailure(true);},3500);
   const clear=()=>{pressed.current=null;};
   const flush=()=>{clear();if(current.current)persistSlot(current.current);};
   window.addEventListener('pagehide',flush);window.addEventListener('blur',clear);
   document.addEventListener('visibilitychange',flush);
   return()=>{clearInterval(second);clearInterval(move);clearInterval(autosave);
     window.removeEventListener('pagehide',flush);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',flush);
   };
 },[phase,panel,update,walk]);
 useEffect(()=>{
   const down=(e:KeyboardEvent)=>{
     if(e.target instanceof HTMLElement&&e.target.closest('input,select,textarea'))return;
     if(e.key==='Escape'){if(castRef.current){e.preventDefault();changeCast(null);}else if(panel){e.preventDefault();setPanel(null);}else if(phase==='field'||phase==='setup'){e.preventDefault();leave();}return;}
     if(phase!=='field'||panel||e.altKey||e.ctrlKey||e.metaKey)return;
     const direction=keys[e.code];
     if(direction){e.preventDefault();if(!e.repeat){pressed.current=direction;walk(...direction);}return;}
     if(e.code==='KeyR'&&!e.repeat){e.preventDefault();scoopInsect();}
     if(e.code==='KeyF'&&!e.repeat){e.preventDefault();startFishing();}
     if(e.code==='KeyE'&&!e.repeat){e.preventDefault();useNearby();}
     if(e.code==='KeyI'&&!e.repeat){e.preventDefault();setPanel('inventory');}
   };
   const up=(e:KeyboardEvent)=>{if(keys[e.code])pressed.current=null;};
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);
   return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
 });
 useGameplayGamepad('gakuro-island',pad=>{
   if(phase!=='field'||panel||!pad.active)return;
   padAt.current-=pad.dt;
   if(padAt.current<=0&&Math.hypot(pad.x,pad.y)>.23){
     if(Math.abs(pad.x)>Math.abs(pad.y))walk(Math.sign(pad.x),0);else walk(0,Math.sign(pad.y));
     padAt.current=.14;
   }
   if(pad.pressed[PAD.LB])scoopInsect();
   if(pad.pressed[PAD.X])startFishing();
   if(pad.pressed[PAD.A])useNearby();if(pad.pressed[PAD.Y])setPanel('inventory');
 });
 const panelTitle=(p:Panel)=>({settings:L('設定','Settings','せってい'),records:L('島の記録','Island records','しまの きろく'),inventory:L('持ち物','Inventory','もちもの'),map:L('島の地図','Island map','しまの ちず'),residents:L('住民の名簿','Residents','じゅうみんの めいぼ'),workshop:L('工作台','Workshop','こうさくだい'),market:L('島の商店','Island market','しまの おみせ'),fish:L('魚図鑑','Fish guide','さかな ずかん'),insects:L('虫図鑑','Bug guide','むし ずかん')})[p];
 const known=state??saved??sandbox;
 const spot=state&&fishingSpot(state);
 const besideHall=state&&world.entities.some(e=>e.id==='hall'&&Math.abs(e.x-state.position.x)+Math.abs(e.z-state.position.z)<=1);
 const insect=state&&!cast?nearbyInsect(state,2):null;
 const fishingText=biting?L('今だ！','Now!','いまだ！'):L('ウキを見て待とう…','Watch the float…','ウキを みて まとう…');
 return <section className="gakuro-island" data-gakuro-island data-island-phase={phase} data-island-position={state?state.position.x+','+state.position.z:undefined} data-gamepad-live={phase==='field'?'gakuro-island':undefined}>
   {phase!=='field'&&<><img className="island-hero" alt="" src={assetUrl(ART)}/><div className="island-hero-shade"/></>}
   {phase==='title'&&<main className="island-title">
    <button className="island-back" onClick={onBack}><ArrowLeft size={17}/>{L('ミニゲームへ戻る','Back to mini-games','ミニゲームへ もどる')}</button>
    <div className="island-title-copy"><p className="island-eyebrow">LEARNING ROGUE · ISLAND LIFE</p><h1 aria-label={title}>{lang===1?title:<><span>{L('ひろがれ','Grow','ひろがれ')}</span><span>{lang===2?'がくロアイランド':'学ロアイランド'}</span></>}</h1><p>{L('まなびが育つ、ぼくだけの島。','A little island to learn and grow.','まなびが そだつ、ぼくだけの しま。')}</p></div>
    <nav aria-label={title} className="island-title-menu">
      {saved&&<button className="island-primary" onClick={()=>resume(saved)}><Leaf size={18}/>{L('つづきから','Continue','つづきから')} <small>{saved.name}</small></button>}
      <button className={saved?'':'island-primary'} onClick={()=>newGame('real')}><TentTree size={18}/>{L('はじめから','Start a new island','はじめから')}</button>
      <button onClick={()=>sandbox?resume(sandbox):newGame('play')}><Compass size={18}/>{L('練習の島','Practice island','れんしゅうの しま')}</button>
      <button onClick={()=>setPanel('records')}><BookOpen size={18}/>{panelTitle('records')}</button>
      <button onClick={()=>setPanel('settings')}><Settings2 size={18}/>{panelTitle('settings')}</button>
    </nav>
   </main>}
   {phase==='setup'&&<main className="island-setup">
    <div className="island-setup-card">
     <button className="island-back" onClick={leave}><ArrowLeft size={17}/>{L('タイトルへ','Back to title','タイトルへ')}</button>
     <h1>{L('住む島をえらぼう','Choose an island','すむ しまを えらぼう')}</h1>
     <div className="island-presets" role="group" aria-label={L('島候補','Island choices','しまの こうほ')}>
      {PRESETS.map(c=><button key={c.seed} aria-pressed={seed===c.seed} onClick={()=>{setSeed(c.seed);setConfirmReset(false);}}>
       <IslandMap world={getIsland(c.seed)} title={lang===1?c.en:c.ja}/><strong>{lang===1?c.en:c.ja}</strong><small>{c.hint[lang]}</small>
      </button>)}
     </div>
     <div className="island-names">
      <label>{L('島の名前','Island name','しまの なまえ')}<input maxLength={24} value={islandName} placeholder={L('まなび島','Learning Isle','まなびしま')} onChange={e=>setIslandName(e.target.value)}/></label>
      <label>{L('プレイヤーの名前','Player name','プレイヤーの なまえ')}<input maxLength={20} value={playerName} placeholder={L('旅人','Traveler','たびびと')} onChange={e=>setPlayerName(e.target.value)}/></label>
     </div>
     <IslandHeroPicker lang={lang} value={avatar} onChange={id=>{setAvatar(id);setConfirmReset(false);}}/>
     {confirmReset&&<p role="alert">{L('この島のセーブを置き換えます。もう一度押すと確定します。','This replaces the save for this mode. Press again to confirm.','この モードの きろくを おきかえるよ。もういちど おしてね。')}</p>}
     <button className="island-primary" onClick={begin}>{confirmReset?L('新しい島に置き換える','Replace with new island','あたらしい しまに おきかえる'):L('島へ出発','Travel to the island','しまへ しゅっぱつ')}</button>
    </div>
   </main>}
   {phase==='field'&&state&&conditions&&<>
      <IslandScene world={world} state={state} residents={residents} conditions={conditions} lowQuality={lowQuality} label={L('島の風景','Island scenery','しまの ふうけい')}
        nearbyBug={insect?{...insect,color:INSECTS[insect.insect].color,winged:INSECTS[insect.insect].winged}:undefined}
        fishingFloat={cast?{...cast.spot,biting}:undefined}
        onTileSelect={(x,z)=>{if(!panel&&Math.abs(x-state.position.x)+Math.abs(z-state.position.z)===1)walk(x-state.position.x,z-state.position.z);}}/>
      <header className="island-hud">
       <button onClick={leave} aria-label={L('島のタイトルへ','Island title','しまの タイトルへ')}><ArrowLeft size={18}/></button>
       <div className="island-hud-card"><strong>{state.name}</strong><small><Sun size={13}/>{loc(conditions.season)} · {loc(conditions.weather)} · {String(conditions.hour).padStart(2,'0')}:{String(conditions.minute).padStart(2,'0')}</small></div>
       <div className="island-hud-actions"><button onClick={()=>{pressed.current=null;setPanel('map');}} aria-label={panelTitle('map')}><Map size={19}/></button>
        <button onClick={()=>{pressed.current=null;setPanel('inventory');}} aria-label={L('アイランドノート','Island notebook','アイランドノート')}><BookOpen size={20}/></button></div>
      </header>
      <div className="island-bottom">
       <IslandStick label={L('移動','Movement','いどう')} disabled={Boolean(panel||cast)} walk={walk}/>
       {cast&&<p className="island-fishing-signal" role="status" data-island-fishing={biting?'bite':'waiting'}><Fish size={18}/>{fishingText}</p>}
       {!cast&&<p className="island-message" role="status">{message||L('矢印・WASDで移動、Eでしらべる','Move with arrows or WASD. Press E to interact.','やじるし・WASDで いどう、Eで しらべる')}</p>}
       <div className="island-field-actions">
        {cast?<button onClick={()=>changeCast(null)}>{L('やめる','Cancel','やめる')}</button>:spot&&<button onClick={state.inventory.rod?startFishing:()=>setMessage(L('案内所の工作台でつりざおを作ろう。','Craft a fishing rod at the workshop.','あんないじょで つりざおを つくろう。'))}><Fish size={16}/>{L('つりをする','Cast line','つりを する')}</button>}
        {!cast&&besideHall&&<button onClick={()=>{pressed.current=null;setPanel('workshop');}}>{L('工作台を開く','Open workshop','こうさくだいを ひらく')}</button>}
        {insect&&insect.distance<=1&&<button onClick={scoopInsect}><Bug size={16}/>{L('虫をとる','Catch bug','むしを とる')}</button>}
        <button className="island-primary island-use" onClick={useNearby}>{cast?<><Fish size={17}/>{L('ひきあげる','Reel in','ひきあげる')}</>:<><Leaf size={17}/>{L('しらべる','Interact','しらべる')}</>}</button>
       </div>
      </div>
   </>}
   {saveFailure&&<p className="island-save-warning" role="alert">{L('島を保存できません。空き容量を確認してください。','Island save failed. Check device storage.','しまを ほぞんできなかったよ。あきようりょうを かくにんしてね。')}</p>}
   {panel&&<div className="island-sheet-overlay" onClick={e=>{if(e.target===e.currentTarget)setPanel(null);}}>
    <section className="island-sheet" role="dialog" aria-modal="true" aria-label={panelTitle(panel)} data-gamepad-modal>
      <header><p className="island-eyebrow">ISLAND NOTEBOOK</p><h2>{panelTitle(panel)}</h2><button autoFocus onClick={()=>setPanel(null)} aria-label={L('閉じる','Close','とじる')}>×</button></header>
      {phase==='field'&&<nav aria-label="Island notebook">{(['inventory','map','residents','fish','insects','records','settings'] as const).map(p=><button key={p} aria-pressed={p===panel} onClick={()=>setPanel(p)}>{panelTitle(p)}</button>)}</nav>}
      {panel==='inventory'&&<>
       <p><Package size={16}/> {L('島コイン','Island coins','しまコイン')} <strong>{state?.coins??0}</strong></p>
       <ul className="island-list">{Object.entries(state?.inventory??{}).filter(([,n])=>Number(n)>0).map(([k,n])=><li key={k}>{item(k)}<b>{String(n)}</b></li>)}</ul>
       {!Object.values(state?.inventory??{}).some(n=>Number(n)>0)&&<p>{L('島で見つけたものがここに入ります。','Things you find on the island appear here.','しまの もちものは ここに はいるよ。')}</p>}
      </>}
      {panel==='fish'&&state&&<>
       <p className="island-fish-count"><Fish size={16}/>{Object.keys(state.fishLog).length} / {FISH_IDS.length}</p>
       <ul className="island-fish-list">{FISH_IDS.map(id=>{
         const fish=FISH_CATALOG[id],n=state.fishLog[id]??0;
         return <li key={id} data-fish-discovered={n>0}><Fish size={21} color={n?fish.color:undefined}/><span><strong>{n?fishName(id):'???'}</strong><small>{fish.water==='sea'?L('海','Sea','うみ'):L('川','River','かわ')}</small></span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
      </>}
      {panel==='insects'&&state&&<>
       <p className="island-fish-count"><Bug size={16}/>{Object.keys(state.insectLog).length} / {INSECT_IDS.length}</p>
       <ul className="island-fish-list">{INSECT_IDS.map(id=>{
         const bug=INSECTS[id],n=state.insectLog[id]??0;
         const place=bug.habitat==='rock'?L('岩のそば','Near rocks','いわの そば'):bug.habitat==='tree'?L('木のそば','Near trees','きの そば'):L('花のそば','Near flowers','はなの そば');
         return <li key={id} data-island-bug-found={n>0}><Bug size={21} color={n?bug.color:undefined}/><span><strong>{n?bugName(id):'???'}</strong><small>{place}</small></span>{n>0&&<b>× {n}</b>}</li>;
       })}</ul>
      </>}
      {panel==='market'&&<>
       <p>{L('島コイン','Island coins','しまコイン')} <strong>{state?.coins??0}</strong></p>
       <p role="status">{message}</p>
       <ul className="island-list">{Object.entries(ISLAND_ITEMS).map(([id,meta])=>{
        const count=state?.inventory[id as Item]??0;if(count<=0)return null;
        return <li key={id}>{item(id)} × {count}<button onClick={()=>{if(current.current)useResult(sellItem(current.current,id as Item));}}>{L('1個売る','Sell one','ひとつ うる')} · {meta.price}</button></li>;
       })}</ul>
      </>}
      {panel==='workshop'&&<>
       <p role="status">{message}</p>
       <ul className="island-list">{Object.entries(ISLAND_RECIPES).map(([id,r])=><li key={id}><span>{item(r.output)}<br/><small>{Object.entries(r.cost).map(([k,n])=>item(k)+' × '+n).join(' / ')}</small></span>
        <button onClick={()=>{if(current.current)useResult(craftItem(current.current,id as Parameters<typeof craftItem>[1]));}}>{L('作る','Craft','つくる')}</button></li>)}</ul>
      </>}
      {panel==='map'&&<><IslandMap world={world} position={state?.position} title={panelTitle('map')}/><p>{L('オレンジの点が現在地です。','The orange dot is your position.','オレンジの てんが いまの ばしょだよ。')}</p></>}
      {panel==='residents'&&<ul className="island-list">{residents.map(r=><li key={r.id}><span>{r.name}</span><small>{scheduleLabel(r.schedule)}</small></li>)}</ul>}
      {panel==='records'&&<>{known?<><p>{known.name} · {known.playerName}</p><p>{L('島コイン','Island coins','しまコイン')} {known.coins}</p></>:<p>{L('島で暮らし始めると、ここに記録が残ります。','Your records appear after you start island life.','しまに すむと きろくが のこるよ。')}</p>}
       {phase==='field'&&<button onClick={()=>{if(save())setMessage(L('島を保存しました。','Island saved.','しまを ほぞんしたよ。'));}}><Save size={16}/>{L('島を保存する','Save island','しまを ほぞん')}</button>}</>}
      {panel==='settings'&&<div className="island-settings">
       {phase==='field'&&state&&<IslandHeroPicker lang={lang} value={state.avatar} onChange={avatar=>{
         if(!current.current)return;
         const next={...current.current,avatar};
         update(next);setSaveFailure(!persistSlot(next));
       }}/>}
       <label><input type="checkbox" checked={lowQuality} onChange={e=>{setLowQuality(e.target.checked);try{localStorage.setItem('learning-rogue:gakuro-island:quality',e.target.checked?'low':'normal');}catch{}}}/>{L('軽い画質にする','Performance mode','かるい がしつ')}</label>
       <label><input type="checkbox" checked={sound} onChange={e=>{if(e.target.checked)void audioService.unlockAudio();setSound(e.target.checked);}}/>{L('音楽と効果音','Music and sounds','おんがくと こうかおん')}</label>
       <p>{L('島の記録はこの端末に保存します。','The island is saved on this device.','しまの きろくは この たんまつに ほぞんします。')}</p>
      </div>}
    </section>
   </div>}
 </section>;
}
