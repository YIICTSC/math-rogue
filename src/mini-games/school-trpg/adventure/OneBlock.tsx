import React, { useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Backpack, BookOpen, Check, Cloud, Compass, Hammer, Leaf, Moon, Pickaxe, Sparkles, Wheat } from 'lucide-react';
import AdventureProblemSheet from '../../shared/AdventureProblemSheet';
import type { AnswerMode, AssignmentAnswerResult, AssignmentPayload, GameMode, LanguageMode } from '../../../types';
import type { FrontierBgmScene } from '../frontierSoundtrack';
import { audioService } from '../../../services/audioService';
import { assetUrl } from '../../../utils/assetPaths';
import type { Text } from './content';
import { Portrait, type Local } from './ui';
import { QuarterGroundTile, QuarterMaterialDefs } from './QuarterMaterials';
import { CORE, MATERIAL_NAMES, MATERIALS, FIXTURE_NAMES, FIXTURE_COST, TOOL_COST,
  MAX_ENERGY, hasFixture, coord, xy, near, neighbors, frontierCells,
  milestones, oneBlockTransition, saveOneBlock, stockLimit, tileLimit,
  type OneBlock as Island, type IslandAction, type IslandSave, type Stock, type Tile } from './oneBlockState';
import './oneBlock.css';

const TITLE:Text=['ワンブロック','One Block','ワンブロック'];
const JOURNEY: Text[]=[['星核から資材を採取','Gather from the star core','ほしの かくから ざいりょうを とる'],['足場を4マスに拡張','Expand to four tiles','あしばを 4マスに ひろげる'],['作業台を設置','Place a workbench','さぎょうだいを おく'],['収納箱を設置','Place a storage chest','しゅうのうばこを おく'],['菜園で初収穫','Harvest the first crop','さいえんで はつしゅうかく']];
const SAVE_TEXT: Record<IslandSave,Text>={saved:['保存済み','Saved','ほぞんずみ'],changed:['別の画面の記録が更新されました。ここでは一時的に遊べます。','The save changed in another window. This progress is temporary.','べつの がめんで きろくが かわりました。'],unavailable:['保存できません。再試行してください。','Could not save. Please retry.','ほぞんできません。もういちど ためしてね。']};
const DIRECTIONS=['↘','↙','↖','↗'];
const DIRECTION_DESCRIPTIONS: Text[]=[['南東へ','Southeast','なんとうへ'],['南西へ','Southwest','なんせいへ'],['北西へ','Northwest','ほくせいへ'],['北東へ','Northeast','ほくとうへ']];
const displayPoint = (cell: string) => {const [x,y]=xy(cell);return {x:40*(x-y),y:20*(x+y)};};
const fixtureArt = {workbench:{file:'wt-000005',size:88,anchor:.766},chest:{file:'wt-000032',size:78,anchor:.781},garden:{file:'revisions/wt-000014-v2',size:82,anchor:.686}} as const;
const costCopy=(cost: Partial<Stock>,t:Local)=>MATERIALS.filter(k=>cost[k]).map(k=>`${t(MATERIAL_NAMES[k])} ${cost[k]}`).join(' · ');
function Fixture({tile,time}:{tile:Tile;time:number}) {
 const kind=tile.fixture!;
 const {file,size,anchor}=fixtureArt[kind];
 return <g pointerEvents="none">
  <svg x={-size/2} y={-size*anchor} width={size} height={size} viewBox="0 0 1 1" overflow="hidden">
   <image width={2} height={2} href={assetUrl(`sprites/frontier-quarter/codex/webp/wataame/${file}.webp`)}/>
  </svg>
  {kind==='garden'&&tile.readyAt!==undefined&&<g transform="translate(22 -21)"><circle r="10" fill={tile.readyAt<=time?'#ffe5a0':'#a7d3bc'} stroke="#536e50"/><path d="M-4 3v-5m4 6v-9m4 6v-5" stroke="#517542" strokeWidth="1.7" strokeLinecap="round"/></g>}
 </g>;
}
function IslandMap({s,selected,select,t}:{s:Island;selected:string;select:(cell:string)=>void;t:Local}){
 const prefix='sky'+useId().replace(/[^a-zA-Z0-9]/g,'');
 const edges=useMemo(()=>frontierCells(s),[s.tiles]);
 const visible=Object.keys(s.tiles);
 const positions=[...visible,...edges].map(displayPoint);
 const left=Math.min(...positions.map(p=>p.x))-48,right=Math.max(...positions.map(p=>p.x))+48;
 const top=Math.min(...positions.map(p=>p.y))-82,bottom=Math.max(...positions.map(p=>p.y))+64;
 const x=(left+right)/2,y=(top+bottom)/2;
 const width=Math.max(290,right-left+16),height=Math.max(230,bottom-top+16);
 const drawCells=[...visible,...edges].sort((a,b)=>displayPoint(a).y-displayPoint(b).y || displayPoint(a).x-displayPoint(b).x);
 const skyId=prefix+'-sun';
 const playerFrame=[0,1,2,3][s.facing];
 return <div className="ob-sky" aria-label={t(['天空の島','Sky island','てんくうの しま'])}>
  <div className="ob-map-badge"><Cloud size={17}/><b>{t(['空の拠点','Sky settlement','そらの きょてん'])}</b><span>{visible.length}/{tileLimit(s)}</span></div>
  <svg data-ob-map viewBox={`${x-width/2} ${y-height/2} ${width} ${height}`} aria-label={t(['島の区画','Island tiles','しまの くかく'])}>
   <defs>
    <radialGradient id={skyId}><stop offset="0" stopColor="#fff6c9" stopOpacity=".85"/><stop offset="1" stopColor="#ffedbc" stopOpacity="0"/></radialGradient>
   </defs>
   <QuarterMaterialDefs prefix={prefix}/>
   <circle cx={left+24} cy={top+35} r="65" fill={`url(#${skyId})`} pointerEvents="none"/>
   {drawCells.map(cell=>{
    const p=displayPoint(cell),tile=s.tiles[cell];
    const chosen=selected===cell,possible=near(s.player,cell),[cx,cy]=xy(cell);
    const label=cell===CORE?t(['星核','Star core','ほしの かく']):tile?.fixture?t(FIXTURE_NAMES[tile.fixture]):tile?t(['足場','Platform','あしば']):t(['空き区画','Empty tile','あき くかく']);
    return <g key={cell} transform={`translate(${p.x} ${p.y})`} data-ob-cell={cell} data-ob-floor={tile?.surface??'air'}>
      {tile?<QuarterGroundTile prefix={prefix} material={tile.surface==='soil'?'grass':'timber'} depthLeft={s.tiles[coord(cx,cy+1)]?0:25} depthRight={s.tiles[coord(cx+1,cy)]?0:25}/>:null}
      {!tile&&<polygon points="-40,0 0,-20 40,0 0,20" fill={chosen?'#eadcaa60':'#8ec3b933'} stroke={chosen?'#fff0a7':'#608984'} strokeWidth={chosen?'2.1':'.8'} strokeDasharray={chosen?undefined:'3 3'} pointerEvents="none"/>}
      {tile&&cell===CORE&&<g pointerEvents="none" transform={s.player===CORE?'translate(-17 3)':undefined}>
       <ellipse cy="1" rx="28" ry="12" fill="#fff0bd" opacity=".34"/>
       <svg x="-28" y="-43" width="56" height="48" viewBox="326 291 283 279" preserveAspectRatio="xMidYMid meet" overflow="hidden"><image href={assetUrl('sprites/frontier-quarter/ruins.webp')} width={1254} height={1254}/></svg>
       <path d="M-29 0l5-5 5 5-5 5zM24 -17l3-5 3 5-3 5z" fill="#fff0c8"/>
      </g>}
      {tile?.fixture&&<Fixture tile={tile} time={s.time}/>}
      {tile&&<polygon points="-40,0 0,-20 40,0 0,20" fill="none" stroke={chosen?'#ffe091':'transparent'} strokeWidth="1.8" pointerEvents="none"/>}
      {s.player===cell&&<g pointerEvents="none" data-ob-player={cell}>
       <ellipse cy="2" rx="16" ry="7" fill="#203d3a" opacity=".55"/>
       <svg x={s.player===CORE?-25:-34} y="-61" width="68" height="68" viewBox={`${playerFrame%2*256} ${Math.floor(playerFrame/2)*256} 256 256`} overflow="hidden">
        <image href={assetUrl(`sprites/frontier-quarter/${s.character.portrait}.webp`)} width={512} height={512}/>
       </svg>
      </g>}
      <polygon data-ob-select={cell} aria-label={`${label} ${cell}`} aria-pressed={chosen} role="button" tabIndex={0} points="-40,0 0,-20 40,0 0,20" fill="transparent" stroke="transparent" className={possible?'ob-reachable':'ob-far'} onClick={()=>select(cell)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(cell);}}} />
    </g>;
   })}
  </svg>
  <div className="ob-map-legend"><span>{t(['実線・足場','Solid · platform','じっせん・あしば'])}</span><span>{t(['点線・拡張候補','Dotted · expansion','てんせん・ひろげる'])}</span></div>
 </div>;
}
type IslandProps={initial:Island;initialResult:IslandSave;t:Local;back:()=>void;
 language:LanguageMode;mode:GameMode;modePool?:string[];answerMode?:AnswerMode;assignment?:AssignmentPayload|null;
 onAnswerResult?:(result:AssignmentAnswerResult)=>void;onMusicScene:(scene:FrontierBgmScene)=>void};
export default function OneBlock({initial,initialResult,t,back,language,mode,modePool,answerMode,assignment,onAnswerResult,onMusicScene}:IslandProps){
 const [s,setIsland]=useState(initial);
 // New islands are first persisted by the entry before opening this screen.
 const revision=useRef<number|null>(initialResult==='saved'?initial.revision:null);
 const current=useRef(initial);
 const [result,setResult]=useState<IslandSave>(initialResult);
 const [selected,select]=useState(initial.player);
 const [tab,setTab]=useState<'actions'|'stock'|'goals'>('actions');
 const [leave,setLeave]=useState(false);
 const [lesson,setLesson]=useState(false);
 const study=(open:boolean)=>{setLesson(open);onMusicScene(open?'study':'town');};
 const [floor,setFloor]=useState<Tile['surface']>('soil');
 function persist(next:Island) {const value=saveOneBlock(next,revision.current); if(value==='saved')revision.current=next.revision;setResult(value);return value;}
 function send(action:IslandAction){const prior=current.current,next=oneBlockTransition(prior,action);if(next===prior)return false;
  current.current=next;setIsland(next);persist(next);
  if(action.type==='move')select(next.player);
  audioService.playSound(action.type==='harvest'?'correct':'select');return true;
 }
 const act=(a:IslandAction)=>send(a);
 const allowed=(a:IslandAction)=>oneBlockTransition(s,a)!==s;
 const chosen=s.tiles[selected];
 const progress=milestones(s);
 return <main className="ob-app" data-one-block data-ob-count={Object.keys(s.tiles).length}>
  <header className="ob-top">
   <button type="button" onClick={()=>result==='saved'?back():setLeave(true)} data-gamepad-back><ArrowLeft size={17}/>{t(['タイトルへ','Title','タイトルへ'])}</button>
   <div className="ob-avatar"><Portrait id={s.character.portrait}/><span><strong>{s.character.name}</strong><small>{t(TITLE)}</small></span></div>
   <div className="ob-status"><span>{t(['日','Day','にち'])} {Math.floor(s.time/24)+1} · {String(s.time%24).padStart(2,'0')}:00</span><span><Sparkles size={15}/>{t(['体力','Energy','たいりょく'])} {s.energy}/{MAX_ENERGY}<progress value={s.energy} max={MAX_ENERGY}/></span></div>
  </header>
  {result!=='saved'&&<p role="alert" className="ob-alert">{t(SAVE_TEXT[result])} <button onClick={()=>persist(current.current)}>{t(['保存を再試行','Retry saving','ほぞんを もういちど'])}</button></p>}
  <div className="ob-workspace">
   <section className="ob-scene"><IslandMap s={s} selected={selected} select={select} t={t}/>
    <div className="ob-notice" aria-live="polite"><Sparkles size={17}/>{t(s.log)}</div>
    <div className="ob-move"><div><b>{t(['移動','Move','いどう'])}</b><small>{t(['空中には移動できません','Cannot walk into the sky','そらには あるけない'])}</small></div><div className="ob-directions">{neighbors(s.player).map((cell,i)=><button type="button" key={i} data-ob-move={i} aria-label={t(DIRECTION_DESCRIPTIONS[i])} disabled={!allowed({type:'move',cell})} onClick={()=>act({type:'move',cell})}>{DIRECTIONS[i]}</button>)}</div></div>
   </section>
   <aside className="ob-controls">
    <nav>{(['actions','stock','goals'] as const).map(id=><button type="button" key={id} data-ob-tab={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{id==='actions'?<Hammer size={17}/>:id==='stock'?<Backpack size={17}/>:<Compass size={17}/>} {t(id==='actions'?['作業','Actions','さぎょう']:id==='stock'?['持ち物','Materials','もちもの']:['目標','Goals','もくひょう'])}{id==='goals'&&<small>{progress.filter(Boolean).length}/5</small>}</button>)}</nav>
    {tab==='actions'&&<div className="ob-control-body">
     <section className="ob-task"><h2><Pickaxe size={18}/>{t(['星核を調べる','Gather from star core','ほしの かくを しらべる'])}</h2><small>{t(['星核のそばで採取すると一時間を使い、資材を得ます。','Gather beside the core; each harvest takes one hour and yields materials.','ほしの かくで 1じかん かけて ざいりょうを とる。'])}</small>
      <button className="sa-primary" data-ob-action="gather" type="button" disabled={!allowed({type:'gather'})} onClick={()=>act({type:'gather'})}><Pickaxe size={17}/>{t(['資材を採取','Gather materials','ざいりょうを とる'])} · 1h</button>
     </section>
     <section className="ob-task"><h2><Hammer size={18}/>{t(['足場と施設','Platforms & facilities','あしばと しせつ'])}</h2><div className="ob-target">{t(['選択区画','Selected tile','えらんだ くかく'])} · {selected} · {selected===CORE?t(['星核','Star core','ほしの かく']):chosen?.fixture?t(FIXTURE_NAMES[chosen.fixture]):chosen?t(['足場','Platform','あしば']):t(['空き','Empty','あき'])}</div>
      {!chosen?<><div className="ob-segment">{(['soil','plank'] as const).map(kind=><button type="button" key={kind} data-ob-floor-kind={kind} aria-pressed={floor===kind} onClick={()=>setFloor(kind)}>{t(MATERIAL_NAMES[kind])} {s.stock[kind]}</button>)}</div>
       <button type="button" data-ob-action="expand" disabled={!allowed({type:'floor',cell:selected,surface:floor})} onClick={()=>act({type:'floor',cell:selected,surface:floor})}>{t(['足場を設置','Place platform','あしばを おく'])} · {t(MATERIAL_NAMES[floor])} 1</button><small>{t(['隣の空き区画を選んで広げよう。','Select an adjoining empty tile to expand.','となりの あきくかくを えらぼう。'])}</small></>:chosen.fixture==='garden'?<>
       {chosen.readyAt===undefined?<button data-ob-action="plant" type="button" disabled={!allowed({type:'plant',cell:selected})} onClick={()=>act({type:'plant',cell:selected})}><Leaf size={17}/>{t(['種まき','Plant seed','たねまき'])} · {s.stock.seed}</button>:<button data-ob-action="harvest" type="button" disabled={!allowed({type:'harvest',cell:selected})} onClick={()=>act({type:'harvest',cell:selected})}><Wheat size={17}/>{t(['収穫','Harvest','しゅうかく'])} {Math.max(0,chosen.readyAt-s.time)?`· ${Math.max(0,chosen.readyAt-s.time)}h`:''}</button>}
      </>:!chosen.fixture&&selected!==CORE?<>
       <button type="button" data-ob-action="walk" disabled={!allowed({type:'move',cell:selected})} onClick={()=>act({type:'move',cell:selected})}>{t(['ここへ移動','Walk here','ここへ いどう'])}</button>
       {(['workbench','chest','garden'] as const).filter(f=>!hasFixture(s,f)||f==='garden').map(f=><button type="button" key={f} data-ob-action={f} disabled={!allowed({type:'fixture',cell:selected,fixture:f})} onClick={()=>act({type:'fixture',cell:selected,fixture:f})}>{t(FIXTURE_NAMES[f])} · {costCopy(FIXTURE_COST[f],t)}</button>)}
       {!hasFixture(s,'workbench')&&<small>{t(['作業台は足場4マス以上で解禁。通路を塞がない場所に設置しよう。','Workbench unlocks at four tiles. Keep the path to the core open.','あしば4マスから さぎょうだい。みちを ふさがない ように。'])}</small>}
      </>:<small>{t(['施設を置くには別の足場を選んでください。','Choose a different platform to place a facility.','ほかの あしばを えらんでね。'])}</small>}
     </section>
     {hasFixture(s,'workbench')&&<section className="ob-task"><h2><Hammer size={18}/>{t(['工作','Crafting','こうさく'])}</h2><small>{t(['作業台の隣で加工できます。','Craft beside the workbench.','さぎょうだいの となりで つくれる。'])}</small><button type="button" data-ob-action="planks" disabled={!allowed({type:'make-planks'})} onClick={()=>act({type:'make-planks'})}>{t(['板材を作る','Make boards','いたを つくる'])} ×2 · {costCopy({wood:1},t)}</button><button type="button" data-ob-action="tool" disabled={!allowed({type:'make-tool'})} onClick={()=>act({type:'make-tool'})}>{s.improvedTool?t(['採取道具は改良済み','Gathering tool improved','どうぐは かいりょうずみ']):t(['採取道具を改良','Improve gathering tool','どうぐを かいりょう'])} · {costCopy(TOOL_COST,t)}</button></section>}
     {s.gathers>0&&<section className="ob-task"><h2><BookOpen size={18}/>{t(['復習','Study','ふくしゅう'])}</h2><button type="button" data-ob-action="study" onClick={()=>study(true)}>{t(['問題に挑戦','Practice questions','もんだいに ちょうせん'])}</button><small>{s.studyDay===Math.floor(s.time/24)+1?t(['今日の資材ボーナス受取済み。復習は何度でもできます。','Today’s resource bonus has been claimed. Study as often as you like.','きょうの ボーナスは うけとりずみ。ふくしゅうは なんどでも。']):t(['1日1回、正解で土を1つ獲得。','Once per day, a correct answer grants one soil.','1にち1かい、せいかいで つちを ひとつ。'])}</small></section>}
     <section className="ob-task"><h2><Moon size={18}/>{t(['休息・食事','Rest & meals','きゅうそく・しょくじ'])}</h2><div className="ob-segment"><button type="button" data-ob-action="rest" disabled={!allowed({type:'rest'})} onClick={()=>act({type:'rest'})}>{t(['休む','Rest','やすむ'])} · +4 / 2h</button><button data-ob-action="eat" type="button" disabled={!allowed({type:'eat'})} onClick={()=>act({type:'eat'})}>{t(['食べる','Eat','たべる'])} · +5</button></div></section>
    </div>}
    {tab==='stock'&&<section className="ob-control-body ob-inventory"><h2>{t(['島の資材','Island inventory','しまの もちもの'])}</h2><p>{t(['保管上限','Capacity','ほかん じょうげん'])} · {stockLimit(s)}</p><dl>{MATERIALS.map(k=><div key={k}><dt>{t(MATERIAL_NAMES[k])}</dt><dd data-ob-stock={k}>{s.stock[k]}</dd></div>)}</dl></section>}
    {tab==='goals'&&<section className="ob-control-body ob-goals"><h2>{t(['空の開拓記録','Sky settlement milestones','そらの かいたく きろく'])}</h2><ol>{JOURNEY.map((goal,i)=><li key={i} data-ob-goal={i} data-done={progress[i]||undefined}><span>{progress[i]?<Check size={18}/>:i+1}</span>{t(goal)}</li>)}</ol></section>}
    <footer className="ob-save">{t(SAVE_TEXT[result])} · {t(['空の拠点の記録','Separate island save','そらの きょてんの きろく'])}</footer>
   </aside>
  </div>
  {lesson&&<AdventureProblemSheet heading={t(['復習','Study','ふくしゅう'])} onClose={()=>study(false)}
    mode={mode} modePool={modePool} answerMode={answerMode} assignment={assignment} languageMode={language}
    onAnswerResult={onAnswerResult} onComplete={correct=>{send({type:'lesson',correct});study(false);}}
    isChallenge rewardHint={t(['正解で土を獲得（1日1回）','Correct answers grant soil once per day','せいかいで つちを てにいれる（1にち1かい）'])}/>}
  {leave&&<div className="ob-leave" role="dialog" aria-modal="true"><div><h2>{t(['未保存の記録があります','Unsaved progress','ほぞんしていない きろくが ある'])}</h2><p>{t(['タイトルへ戻ると未保存の進行は失われます。','Returning to title loses unsaved progress.','タイトルに もどると ほぞんしていない きろくは きえる。'])}</p><button onClick={()=>setLeave(false)}>{t(['続ける','Keep playing','つづける'])}</button><button onClick={back}>{t(['タイトルへ','Title','タイトルへ'])}</button></div></div>}
 </main>;
}
