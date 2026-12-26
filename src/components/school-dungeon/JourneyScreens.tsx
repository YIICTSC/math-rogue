import ConversationStage,{ReactionPortrait} from '../dialogue/ConversationStage';
import {chronicleHero,chronicleBackground} from './chronicles/story';
import {SupplyCollection,type SupplyChoice} from './SupplyCollection';
import {studentSpriteUrl,studentDirection} from './student/sprites';
import {HeroActionSprite} from './dungeons2/HeroActionSprite';
import ResponsiveTitleArt from '../../mini-games/shared/ResponsiveTitleArt';
import {D2_BUILDINGS,d2ArtPath} from './dungeons2/pixelWorld';
import {AbilityDetails} from './student/AbilityDetails';
import {AbyssHeroPicker} from './dungeons2/HeroPicker';
import {availableExpeditions} from './expeditions';
import React,{useEffect,useRef,useState} from 'react';
import {assetUrl} from '../../utils/assetPaths';
import {PROTAGONISTS,CHAPTER_LABELS,studentChapter,type StudentChapter} from './student/content';
import type {SchoolAdventure} from './useSchoolAdventure';
import {ROUTE_ORDER} from './journey';
import {MODES} from './adventure';
import {SchoolSupplyIcon,TravelerCompanionIcon} from './sprites';
import './journey.css';
export function TravelerSprite({id,back=false,direction,transformed=false,animated=false}:{id:string;back?:boolean;direction?:{x:number;y:number};transformed?:boolean;animated?:boolean}){if(animated||id.startsWith('dungeons2-'))return <HeroActionSprite id={id} direction={direction||{x:0,y:back?-1:1}} transformed={transformed}/>;const frame=direction?studentDirection(direction):back?1:0;return <span aria-hidden="true" data-facing={frame} className="traveler-sprite" style={{backgroundImage:`url(${studentSpriteUrl(id,transformed)})`,backgroundPosition:`${frame%4*100/3}% ${Math.floor(frame/4)*100}%`}}/>;}
export function WandererTitle({adventure:a,creating,hasSave,onCreate,onContinue,onChoose,onBack,onExit}:{adventure:SchoolAdventure;creating:boolean;hasSave:boolean;three?:boolean;onToggle?:()=>void;onCreate:()=>void;onContinue:()=>void;onChoose:()=>void;onBack:()=>void;onExit:()=>void}){
 const l=a.text,[chapter,setChapter]=useState<StudentChapter>(studentChapter(a.selectedHero.id));
 return <section className={`wanderer-title ${creating?'choosing':''}`} aria-label={l('学習ローグダンジョンズ タイトル','Learning Rogue Dungeons title')} data-gamepad-modal>
 <ResponsiveTitleArt game={a.series===2?"dungeons2":"dungeons"} className="wanderer-title-art"/>
 <div className="wanderer-title-shade"/>
 {!creating?<div className="wanderer-title-copy"><p className="wanderer-eyebrow">LEARNING ROGUE · DUNGEONS</p><h1><span className="sr-only">{a.series===2?l('学習ローグダンジョンズ 2','Learning Rogue Dungeons 2'):l('学習ローグダンジョンズ','Learning Rogue Dungeons')}</span><img className="dungeons-title-logo" src={assetUrl(`sprites/wandering-student/journey/${a.series===2?'dungeons-2-logo.webp':'dungeons-logo.webp'}`)} alt=""/></h1>{a.series===2&&<p className="dungeons-subtitle">{l('更なる深淵','Deeper into the Abyss')}</p>}<p>{l('帰り道の先に、まだ知らない冒険を。','Beyond the road home, another adventure awaits.')}</p><nav><button autoFocus disabled={!hasSave} onClick={onContinue}>{l('続きから','Continue')}</button><button onClick={onChoose}>{l('ニューゲーム','New game')}</button><button className="quiet" onClick={onExit}>{l('ゲーム一覧へ','Back to games')}</button></nav><small>{l('街道を歩き、人と出会い、迷宮の先へ。','Walk the road. Meet your companions. Discover the labyrinth.')}</small></div>:
 a.series===2?<AbyssHeroPicker adventure={a} onBack={onBack} onCreate={onCreate}/>:<div className="wanderer-picker"><header><div><p className="wanderer-eyebrow">A NEW JOURNEY</p><h2>{l('旅する主人公','Choose your traveler')}</h2></div><button className="quiet" onClick={onBack}>{l('タイトルへ','Title')}</button></header><nav className="wanderer-chapters">{(Object.keys(CHAPTER_LABELS)as StudentChapter[]).map(c=><button key={c} aria-pressed={c===chapter} onClick={()=>setChapter(c)}>{l(CHAPTER_LABELS[c][0],CHAPTER_LABELS[c][1])}</button>)}</nav><div className="wanderer-selection"><div className="wanderer-hero-grid">{PROTAGONISTS.filter(p=>studentChapter(p.id)===chapter).map(p=><button key={p.id} aria-pressed={a.selectedHero.id===p.id} onClick={()=>a.setHero(p.id)}><TravelerSprite id={p.id}/><span>{l(p.name,p.name)}</span></button>)}</div><aside><TravelerSprite id={a.selectedHero.id}/><strong>{l(a.selectedHero.name,a.selectedHero.name)}</strong><AbilityDetails heroId={a.selectedHero.id} text={l}/><button className="primary" onClick={onCreate}>{l('この主人公で旅立つ','Begin this journey')}</button></aside></div></div>}
 </section>;
}
export function WandererTown({adventure:a,onTitle}:{adventure:SchoolAdventure;onTitle:()=>void;three?:boolean;onToggle?:()=>void}){
 const l=a.text,viewport=useRef<HTMLDivElement>(null),[width,setWidth]=useState(900),[target,setTarget]=useState<number|null>(null);
 const camp=a.state.place==='RELAY';
 const buildings=a.townBuildings;
 const x=a.state.townX??2,unit=38,worldWidth=(a.state.place==='HOME'?56:84)*unit,offset=Math.min(Math.max(x*unit-width*.36,0),Math.max(0,worldWidth-width));
 const nearest=[...buildings].sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x)).find(v=>Math.abs(v.x-x)<=2);
 useEffect(()=>{if(!viewport.current)return;const observer=new ResizeObserver(entries=>setWidth(entries[0].contentRect.width));observer.observe(viewport.current);return()=>observer.disconnect();},[]);
 // A manual input or auto move supersedes a previously tapped building.
 useEffect(()=>{
  if(target===null)return;
  const cancel=()=>setTarget(null);
  window.addEventListener('pointerdown',cancel,true);
  window.addEventListener('keydown',cancel,true);
  window.addEventListener('blur',cancel);
  return ()=>{
   window.removeEventListener('pointerdown',cancel,true);
   window.removeEventListener('keydown',cancel,true);
   window.removeEventListener('blur',cancel);
  };
 },[target]);
 useEffect(()=>{if(a.panel){setTarget(null);return;}if(target===null)return;const timer=setInterval(()=>{const current=a.state.townX??2;if(Math.abs(target-current)<=1){setTarget(null);const building=buildings.find(v=>v.x===target);if(building)a.enterTown(building.kind);}else a.moveTown(Math.sign(target-current));},90);return()=>clearInterval(timer);},[target,a.panel,a.revision]);
 return <section className={`wanderer-town town-in-board d2-pixel-town ${camp?"relay-camp":""}`} style={{inset:a.series===2?0:'53px 0 0'}} aria-label={l('街道の町','Roadside town')}><div className="town-board-toolbar"><strong>{a.state.place==='HOME'?l('はじまりの町','Firstlight Town'):l('地下の野営地','Underground camp')}</strong><button onClick={onTitle}>{l('セーブしてタイトルへ','Save and title')}</button></div>
 <div className="wanderer-town-view" ref={viewport}><div className="town-mountains" style={{backgroundImage:`url(${d2ArtPath(camp?'camp-depths':'town-backdrop')})`}}/><div className="town-world" style={{width:worldWidth,transform:`translateX(${-offset}px)`}}><div className="town-road"/>{buildings.map((v,index)=><button key={v.kind} className={`town-building ${v.npc?'town-npc':''} ${v.kind==='GATE'?'town-gate':''}`} style={{left:v.x*unit,'--house-color':['#8b583e','#375c55','#7f4646','#566b82'][index%4]} as React.CSSProperties} aria-label={l(v.name,v.en)} data-town-actor={v.actorId} onClick={()=>setTarget(v.x)}>{v.actorId?v.portrait?<img className="town-event-portrait" src={assetUrl(v.portrait)} alt=""/>:v.kind==='STORY_GUIDE'?<div className="town-event-portrait"><ReactionPortrait actor={{id:v.actorId,name:l(v.name,v.en)}}/></div>:<TravelerSprite id={v.actorId}/>:<><i className="town-facade" style={{backgroundImage:`url(${d2ArtPath(camp?'camp-stalls':'buildings')})`,backgroundSize:'400% 200%',backgroundPosition:`${(D2_BUILDINGS[v.kind]||0)%4*100/3}% ${Math.floor((D2_BUILDINGS[v.kind]||0)/4)*100}%`}}/><i className="town-roof"/><i className="town-window"/><i className="town-door"/></>}<span>{l(v.name,v.en)}</span></button>)}<div className={`town-walker ${target!==null?'walking':''}`} style={{left:x*unit-30}}><TravelerSprite animated id={a.hero.id} direction={a.townDirection} transformed={Boolean(a.state.transformed)}/></div></div></div>
 <div className="town-board-hint" aria-live="polite">{nearest?`${l(nearest.name,nearest.en)} · ${l('A／↑：話す・入る','A / ↑: Talk / Enter')}`:l('十字キー：移動　A：話す・入る　B：冒険手帳','D-pad: Walk · A: Talk / Enter · B: Notebook')}</div></section>;

}
const CampGames=React.lazy(()=>import('./CampGames'));
export function JourneyFacility({adventure:a,inventory,player,itemName,onClose}:{adventure:SchoolAdventure;inventory:any[];player:any;itemName:(i:any)=>string;onClose?:()=>void}){
 const l=a.text,kind=a.panel?.replace('FACILITY_','');const [selling,setSelling]=useState(false);
 const choice=(i:any,actions:SupplyChoice['actions'],extra:Partial<SupplyChoice>={}):SupplyChoice=>({id:i.id||i.type,type:a.known(i)?i.type:'UNKNOWN',name:itemName(i),description:a.known(i)?l(i.desc||'',i.englishDesc||i.desc||''):l('まだ識別されていない道具です。','This supply has not been identified.'),actions,...extra});
 if(kind==='GATE')return <div className="route-list"><p>{a.state.place==='RELAY'?l('門の先は次の階です。算数の試練を終えたら探索を再開します。','The gate leads to the next floor. Finish the math trial to resume exploring.'):l('踏破した迷宮の先に、新しいルートが開かれます。','Clearing a labyrinth opens the next route.')}</p>{a.state.place==='RELAY'?<button className="primary" onClick={a.leaveRelay}>{l('算数の試練を越えて次の階へ','Take the math trial and continue')}</button>:[...ROUTE_ORDER,...availableExpeditions(a.series).map(v=>v.id),...(a.base.rescue?['RESCUE' as const]:[])].map(mode=>{const m=MODES.find(v=>v.id===mode)!;return <button key={mode} disabled={!a.modeUnlocked(mode)} onClick={()=>a.departRoute(mode)}><strong>{a.modeUnlocked(mode)?'◇':'🔒'} {l(m.ja,m.en)}</strong><small>{l(m.desc,m.english)} · {m.floors}F</small></button>;})}</div>;
 if(kind==='FESTIVAL')return <React.Suspense fallback={<p>{l('遊びの準備中…','Setting up…')}</p>}><CampGames adventure={a} full={inventory.length>=20}/></React.Suspense>;
 if(kind==='GUIDE'||kind==='SCOUT'||kind==='STORY_GUIDE')return <TownConversation key={kind} adventure={a} kind={kind} onClose={onClose}/>;
 if(kind==='WAREHOUSE')return <><p>{l('持ち物と倉庫の間で道具を移します。装備中の道具は先に外してください。','Move supplies between your pack and storehouse. Unequip worn items first.')}</p><SupplyCollection choices={[
 ...inventory.map(i=>choice(i,[{label:l('預ける','Store'),run:()=>a.storeSupply(i.id)}],{id:'pack-'+i.id,badge:l('持ち物','Pack')})),
 ...a.base.warehouse.map(i=>choice(i,[{label:l('取り出す','Take out'),disabled:inventory.length>=20,run:()=>a.withdrawSupply(i.id)}],{id:'warehouse-'+i.id,badge:l('倉庫','Storehouse')}))]}/></>;
 if(kind==='BANK')return <><p>{l('所持金','Coins')} {player.gold} · {l('貯金','Savings')} {a.base.bank}</p><button onClick={()=>a.bank(player.gold)}>{l('全額預ける','Deposit all')}</button><button onClick={()=>a.bank(-a.base.bank)}>{l('全額引き出す','Withdraw all')}</button></>;
 return <><p>{l('所持金','Coins')} {player.gold}</p>{kind==='SHOP'?<><nav><button aria-pressed={!selling} onClick={()=>setSelling(false)}>{l('買う','Buy')}</button><button aria-pressed={selling} onClick={()=>setSelling(true)}>{l('売る','Sell')}</button></nav><SupplyCollection key={selling?'sell':'buy'} choices={selling?inventory.map(i=>choice(i,[{label:l('売る','Sell'),disabled:Boolean(i.shopOwner),run:()=>a.sellSupply(i.id)}],{count:Math.max(1,Math.floor((i.value||100)/2))})):a.townStock.map(i=>choice(i,[{label:l('買う','Buy'),disabled:player.gold<(i.value||0)||inventory.length>=20,run:()=>a.townAction('SHOP',i.type)}],{count:i.value}))}/>
</>:<button className="primary" disabled={Boolean(kind==='SMITH'&&a.state.townUsed?.includes(kind))} onClick={()=>a.townAction(kind||'INN')}>{kind==='INN'?a.state.place==='HOME'?l('旅立ちの宿で休む：無料','Rest before departure: free'):l('泊まる・全回復：80','Stay and fully recover: 80'):l('装備の手入れ：150','Improve equipment: 150')}</button>}</>;
}
export {AdventureNotebook as CompactNotebook} from './AdventureNotebook';

function TownConversation({adventure:a,kind,onClose}:{adventure:SchoolAdventure;kind:string;onClose?:()=>void}){
 const [line,setLine]=useState(0),l=a.text,lines=a.townLines(kind),current=lines[Math.min(line,lines.length-1)],hero=chronicleHero(a.hero.id),building=a.townBuildings.find(v=>v.kind===kind);
 if(!building?.actorId)return null;
 const npcName=l(building.name,building.en);
 return <ConversationStage title={npcName} eyebrow={a.state.place==='HOME'?l('はじまりの町','Firstlight Town'):l('地下の野営地','Underground camp')} background={chronicleBackground(a.state.mode)} left={{id:a.hero.id,name:l(a.hero.name,hero.en),reaction:line===lines.length-1?'resolve':'neutral'}} right={{id:building.actorId,name:npcName,reaction:line===0?'joy':line===lines.length-1?'resolve':'neutral'}} active="right" speaker={npcName} text={l(current[0],current[1])} lineKey={`${kind}:${line}`} progress={`${line+1} / ${lines.length}`} onClose={onClose||a.resume} closeLabel={l('町へ戻る','Back to town')}>
 {line<lines.length-1?<button autoFocus data-gamepad-initial-choice className="conversation-primary" onClick={()=>setLine(v=>v+1)}>{l('次のことば','Next')} →</button>:<button autoFocus data-gamepad-initial-choice className="conversation-primary" onClick={onClose||a.resume}>{l('町へ戻る','Back to town')}</button>}
 </ConversationStage>;
}
