import React,{useEffect,useRef,useState} from 'react';
import {createMiniLabWorld} from '../../rpg/MiniGameLab';
import HobbyGamesPanel from '../../mini-games/gakuro-craft/HobbyGamesPanel';
import {gameCommand,gameOf,tickGames,type GameCommand} from '../../mini-games/gakuro-craft/homeGames';
import {GAME_LABELS} from '../../mini-games/gakuro-craft/partyGames';
import {trans} from '../../utils/textUtils';
import type {LanguageMode} from '../../types';
import type {SchoolAdventure} from './useSchoolAdventure';

const games=['reversi','connectfour','memory','darts','reaction','rhythm'] as const;
type Kind=typeof games[number];
function draw(exclude?:Kind){
 const pool=games.filter(k=>k!==exclude);
 return pool[Math.floor(Math.random()*pool.length)];
}
function start(kind:Kind){
 const w=createMiniLabWorld(),p=w.players.practice;
 w.time=Math.random()*100;
 const slot=p.progress.home.furniture.find(f=>f.item===kind)!.slot;
 gameCommand(w,p,{type:'game_join',slot});
 const game=gameOf(w,p.id)!;
 game.arranged=kind==='darts';
 if(game.rhythm){
  game.rhythm.length='short';
  return w;
 }
 gameCommand(w,p,{type:'game_start',key:game.key});
 return w;
}

export default function CampGames({adventure:a,full}:{adventure:SchoolAdventure;full:boolean}){
 const [kind,setKind]=useState<Kind>(()=>draw());
 const [world,setWorld]=useState<ReturnType<typeof start>|null>(null);
 const [result,setResult]=useState('');
 const [,update]=useState(0);
 const run=world?gameOf(world,"practice")?.rhythm?.run:undefined;
 const latest=useRef(a);latest.current=a;
 const l=a.text,used=a.state.townUsed?.includes('FESTIVAL');
 const rule=kind==='rhythm'?l('好きな曲で50万点以上、ゲージを残してクリア！','Clear any song with 500,000 points and gauge remaining.'):
  kind==='memory'?l('120秒以内に12組をそろえよう','Match all 12 pairs in 120 seconds'):
  kind==='reaction'?l('12回の合計で600点を目指そう','Score 600 points in 12 rounds'):
  kind==='darts'?l('15投で180点を目指そう','Score 180 in 15 throws'):
  l('CPUに勝とう','Beat the CPU');
 useEffect(()=>{
  if(!world)return;
  let last=performance.now(),elapsed=0;
  const timer=window.setInterval(()=>{
   const now=performance.now(),dt=Math.min(.2,(now-last)/1000);
   last=now;
   if(document.hidden)return;
   const g=gameOf(world,'practice');
   if(!g)return;
   for(let left=dt;left>0&&g.phase==='playing';left-=.025){
    const step=Math.min(left,.025);
    elapsed+=step;world.time+=step;tickGames(world,step);
   }
   if(g.phase==='finished'){
    clearInterval(timer);
    const score=g.scores[0]||0;
    const won=g.rhythm?score>=500000&&g.rhythm.results[0].gauge>0:kind==='memory'?elapsed<=120:kind==='reaction'?score>=600:
     kind==='darts'?score>=180:g.winner.includes(0)&&!g.message.includes('引き分け');
    const prize=latest.current.claimCampPrize(won);
    const detail=kind==='memory'?Math.ceil(elapsed)+'s':kind==='darts'||kind==='reaction'||g.rhythm?String(score):g.message;
    const text=latest.current.text;
    setResult((won?text('成功！','Success!'):text('挑戦終了','Challenge over'))+' · '+text(detail,detail)+(prize?' · '+text('獲得','Received')+' '+prize:''));
    if(!g.rhythm)setWorld(null);
    else update(n=>n+1);
   }else update(n=>n+1);
  },40);
  return ()=>clearInterval(timer);
 },[world,kind,run]);
 if(world){
  const me=world.players.practice;
  const send=(command:GameCommand)=>{
   if(command.type==='game_leave'){setWorld(null);return;}
   if(command.type==='game_rhythm_select')setWorld({...world});
   gameCommand(world,me,command);
   update(n=>n+1);
  };
  return <HobbyGamesPanel camp world={world} me={me} home={me.progress.home}
   t={s=>trans(s,a.language as LanguageMode)} send={send}/>;
 }
 return <>
  {result&&<h3 role="status">{result}</h3>}
  <h3>{kind==='darts'?l('ダーツ・得点戦','Darts · Score challenge'):l(GAME_LABELS[kind],GAME_LABELS[kind])}</h3>
  <p>{rule}</p>
  <p>{used?l('景品は受け取り済み。自由に遊べます。','Prize claimed. Enjoy free play.'):
    full?l('持ち物を1枠空けてください。','Make room for one supply.'):
    l('この野営地で最初の1戦は景品つき。成功で強化・回復用品、失敗でも食料か回復用品がもらえます。','First completed game per camp earns a prize. Win a boost or healing item, or get a snack or healing item for trying.')}</p>
  <button className="primary" disabled={!used&&full} onClick={()=>{setResult('');setWorld(start(kind));}}>{l('無料で遊ぶ','Play free')}</button>
  <button onClick={()=>setKind(draw(kind))}>{l('別のゲームを抽選','Draw another game')}</button>
 </>;
}
