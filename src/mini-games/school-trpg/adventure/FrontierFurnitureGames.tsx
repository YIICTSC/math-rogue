import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import HobbyGamesPanel from '../../gakuro-craft/HobbyGamesPanel';
import {gameCommand,gameOf,tickGames,type GameCommand,type HomeGameWorld} from '../../gakuro-craft/homeGames';
import {GAME_BGM} from '../../gakuro-craft/gameBgm';
import type {LessonSelection} from '../../gakuro-kart/questions';
import {audioService} from '../../../services/audioService';
import {trans} from '../../../utils/textUtils';
import type {LanguageMode} from '../../../types';
import {FRONTIER_FURNITURE_GAMES} from './frontierRecreationCatalog';
import type {Biome} from './content';
import type {Local} from './ui';
import './frontierFurnitureGames.css';

export function createFrontierFurnitureWorld(biome:Biome,name:string,selection?:LessonSelection):HomeGameWorld{
 const home={tile:0,level:3,furniture:FRONTIER_FURNITURE_GAMES[biome].games.map((item,slot)=>({item,slot}))};
 return {tiles:[{homeOwner:'frontier-guest'}],players:{'frontier-guest':{id:'frontier-guest',name,indoors:true,homeTile:0,progress:{home}}},time:0,paused:false,games:{},learningSelection:selection};
}

/** Local guest of the existing furniture engine. No inventory, town time or Adventure save writes. */
export default function FrontierFurnitureGames({biome,name,selection,t,close,host}:{biome:Biome;name:string;selection?:LessonSelection;t:Local;close:()=>void;host:HTMLElement|null}){
 const [world]=useState(()=>createFrontierFurnitureWorld(biome,name,selection));
 const [,refresh]=useState(0),root=useRef<HTMLDivElement>(null),closeRef=useRef(close);
 closeRef.current=close;
 const me=world.players['frontier-guest'],game=gameOf(world,me.id),track=game?.phase==='playing'?GAME_BGM[game.kind]:null;
 const language=t(['JAPANESE','ENGLISH','HIRAGANA']) as LanguageMode;
 const label=(s:string)=>trans(s,language);
 // Frontier already has a priority-24 music lease. Override only during the
 // shared game's live phase; release reveals the exact previous Frontier scene.
 useLayoutEffect(()=>track?audioService.acquireBgmScene(track,{},30):undefined,[track,game?.key]);
 useLayoutEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,wasInert=host?.inert;
  if(host)host.inert=true;
  root.current?.focus();
  return ()=>{
   if(host)host.inert=wasInert??false;
   queueMicrotask(()=>{if(previous?.isConnected)previous.focus()});
  };
 },[host]);
 useEffect(()=>{
  world.paused=false;
  let last=performance.now();
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=Math.min(.2,(now-last)/1000);
   last=now;
   if(document.hidden||!gameOf(world,me.id))return;
   for(let left=dt;left>0;left-=.025){const step=Math.min(left,.025);world.time+=step;tickGames(world,step);}
   refresh(v=>v+1);
  },50);
  return ()=>{clearInterval(timer);world.paused=true;};
 },[world,me.id]);
 const send=(c:GameCommand)=>{
  gameCommand(world,me,c);
  if(c.type==='game_leave'&&!gameOf(world,me.id)){closeRef.current();return;}
  refresh(v=>v+1);
 };
 useEffect(()=>{
  const key=(event:KeyboardEvent)=>{
   if(event.key!=='Escape')return;
   event.preventDefault();event.stopImmediatePropagation();
   const g=gameOf(world,me.id);
   if(g)gameCommand(world,me,{type:'game_leave',key:g.key});
   closeRef.current();
  };
  window.addEventListener('keydown',key,true);
  return ()=>window.removeEventListener('keydown',key,true);
 },[world,me]);
 return createPortal(<div ref={root} className="sa-furniture-game-room" role="dialog" aria-modal="true" aria-label={t(FRONTIER_FURNITURE_GAMES[biome].name)} tabIndex={-1} data-gamepad-navigation-root data-frontier-furniture-room={biome} data-frontier-furniture-kind={game?.kind} data-frontier-furniture-phase={game?.phase}>
  <header><div><h2>{t(FRONTIER_FURNITURE_GAMES[biome].name)}</h2><p>{t(['町の遊び場。材料も時間も使わず、ひとりで楽しめます。','Local recreation. Play solo without spending materials or town time.','まちの あそびば。ざいりょうも じかんも つかわず、ひとりで あそべます。'])}</p></div><button type="button" data-frontier-furniture-close onClick={close}>{t(['広場へ戻る','Return to the square','ひろばへ もどる'])}</button></header>
  <HobbyGamesPanel world={world} me={me} home={me.progress.home} t={label} send={send} rpgMusic={false}/>
 </div>,document.body);
}
