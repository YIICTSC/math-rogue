import {useRef,useState,type KeyboardEvent} from 'react';
import {Armchair,Hammer,Lamp,LogOut,RotateCw} from 'lucide-react';
import type {IslandPoint} from './engine';
import type {IndoorAppearanceOwner} from './islandIndoorAvatar';
import {IslandHomeView} from './IslandHomeView';
import {IslandVillaBookshelf} from './IslandVillaBookshelf';
import {IslandDesignStudio} from './IslandDesignStudio.tsx';
import {IslandVillaGarden} from './IslandVillaGarden';
import {ISLAND_VILLA_ITEMS,ISLAND_VILLA_ROOM,editVilla,emptyVilla,villaPieceAt,type VillaEdit,type VillaIdentity,type VillaItem,type VillaPlan} from './islandVillaLayout';
import {loadIslandVilla,writeIslandVilla} from './islandVillaStorage';
import './islandHome.css';
import './islandVilla.css';

const directions:Record<string,readonly [number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
export function IslandVilla({identity,avatar,owner,lang,lowQuality,allowAmbience,onBack}:{identity:VillaIdentity;owner?:IndoorAppearanceOwner;avatar?:import("./islandHeroes").IslandAvatar;lang:0|1|2;lowQuality:boolean;allowAmbience:boolean;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [saved,setSaved]=useState(()=>{
  try{return {...loadIslandVilla(localStorage,identity),unavailable:false};}
  catch{return {raw:null,plan:null,damaged:false,unavailable:true};}
 });
 const raw=useRef(saved.raw),latest=useRef(saved.plan),grid=useRef<HTMLDivElement>(null);
 const [room,setRoom]=useState(false),[tile,setTile]=useState<IslandPoint>({x:1,z:1});
 const [garden,setGarden]=useState(false),gardenEntry=useRef<HTMLButtonElement>(null);
 const [moving,setMoving]=useState<VillaItem|null>(null);
 const [notice,setNotice]=useState('');
 const [studio,setStudio]=useState(false);
 const plan=saved.plan, readonly=plan?.phase==='finished';
 const label=(item:VillaItem)=>item==='bench'?L('ベンチ','Bench','ベンチ'):L('ランタン','Lantern','ランタン');
 const icon=(item:VillaItem)=>item==='bench'?<Armchair size={16} aria-hidden="true"/>:<Lamp size={16} aria-hidden="true"/>;
 const focused=plan&&villaPieceAt(plan,tile);
 const persist=(next:VillaPlan)=>{
  let result:string|null=null;
  try{result=writeIslandVilla(localStorage,identity,next,raw.current);}catch{/* Storage can be blocked before lookup. */}
  if(result===null){setNotice(L('保存できなかったため、部屋は変更していません。もう一度開いて試してください。','The room could not be saved. It has not changed. Reopen and try again.','ほぞんできなかったので、へやは かわっていません。ひらきなおして ためしてね。'));return false;}
  raw.current=result;latest.current=next;
  setSaved({raw:result,plan:next,damaged:false,unavailable:false});return true;
 };
 const change=(action:VillaEdit)=>{
  const base=latest.current;if(!base)return;
  const next=editVilla(base,action);
  if(base===next){
   setNotice(L('その場所には置けません。入口と通り道を空けよう。','That spot does not work. Keep the door and paths clear.','そこには おけません。でいりぐちと とおりみちを あけよう。'));
   return;
  }
  if(persist(next)){setMoving(null);setNotice(action.kind==='finish'?L('こむぎの別荘が完成しました。','Komugi’s villa is finished.','こむぎの べっそうが できたよ。'):'');}
 };
 const chooseTile=(point:IslandPoint)=>{
  setTile(point);
  if(moving)change({kind:'move',item:moving,point});
 };
 const arrow=(event:KeyboardEvent<HTMLButtonElement>,point:IslandPoint)=>{
  if(event.altKey||event.ctrlKey||event.metaKey||!Object.hasOwn(directions,event.key))return;
  const [dx,dz]=directions[event.key];event.preventDefault();
  const x=Math.min(4,Math.max(0,point.x+dx)),z=Math.min(4,Math.max(0,point.z+dz));
  setTile({x,z});grid.current?.querySelector<HTMLButtonElement>('[data-villa-tile="'+x+','+z+'"]')?.focus();
 };
 const roomLabel=L('こむぎの別荘','Komugi’s villa','こむぎの べっそう');
 const exit=()=>{setMoving(null);room?setRoom(false):onBack();};
 const closeGarden=()=>{setGarden(false);requestAnimationFrame(()=>gardenEntry.current?.focus());};
 const enterGarden=()=>{
  // Use the same isolated, persisted villa slot that earned completion.
  try{
   const actual=loadIslandVilla(localStorage,identity);
   if(latest.current?.phase==='finished'&&actual.plan?.phase==='finished'&&actual.raw===raw.current){
    setNotice('');setGarden(true);return;
   }
  }catch{/* Old/unavailable storage never opens a room marked only in memory. */}
  setNotice(L('別荘の状態が変わりました。開き直してください。','The villa changed. Reopen it to visit the garden.','べっそうの ようすが かわったよ。ひらきなおしてね。'));
 };
 if(studio)return <IslandDesignStudio allowAmbience={allowAmbience} identity={identity} avatar={avatar} owner={owner} lang={lang} lowQuality={lowQuality} onBack={()=>setStudio(false)}/>;
 if(garden&&readonly)return <IslandVillaGarden lang={lang} lowQuality={lowQuality} onBack={closeGarden}/>;
 return <section className="island-villa" data-island-villa={room&&plan?plan.phase:plan?.phase==='finished'?'welcome':'request'}>
  <header className="island-villa-heading"><h3>{roomLabel}</h3><span>{L('読書の部屋','A reading nook','ほんを よむ へや')}</span></header>
  {!room?<>
   <p>{readonly?L('「ここで本を読むのが楽しみ！」','“I can’t wait to read here!”','「ここで ほんを よむのが たのしみ！」'):
    L('「本をゆっくり読みたいな。ベンチとランタンで、小さな読書の部屋を作ってくれる？」','“I’d love a place to read. Could you set up a little reading nook with a bench and a lantern?”','「ゆっくり ほんを よみたいな。ベンチと ランタンで、ほんを よむ へやを つくってくれる？」')}</p>
   {saved.damaged&&<p role="status">{L('以前の別荘を読み込めませんでした。引き受けると新しい部屋を作ります。','The old villa could not be opened. Accept to start a fresh room.','まえの べっそうを よめませんでした。ひきうけると あたらしい へやに なります。')}</p>}
   {saved.unavailable&&<p role="status">{L('この端末では別荘の保存を利用できません。','Villa storage is unavailable on this device.','この たんまつでは べっそうを ほぞんできません。')}</p>}
   <div className="island-villa-actions">
    <button className="island-primary" type="button" data-villa-open onClick={()=>{
      if(latest.current||persist(emptyVilla())){setNotice('');setRoom(true);}
    }}>{readonly?L('別荘に入る','Visit villa','べっそうに はいる'):plan?L('続きを作る','Continue decorating','つづきを つくる'):L('引き受ける','Accept','ひきうける')}</button>
    <button type="button" data-open-design-studio onClick={()=>setStudio(true)}>{L('島の設計工房','Island design studio','しまの せっけいこうぼう')}</button>
    <button type="button" onClick={onBack}>{plan?L('戻る','Back','もどる'):L('あとで','Later','あとで')}</button>
   </div>
  </>:plan&&<>
   <p>{readonly?L('2つの家具を置いた、こむぎの読書の部屋。','Komugi’s reading nook, furnished with both pieces.','かぐを ふたつ おいた、こむぎの ほんを よむ へや。'):
    L('貸し出し家具を1つずつ置こう。家具は島の持ち物には入りません。','Place one of each loaned piece. Loans do not enter your island bag.','かりた かぐを ひとつずつ おこう。しまの もちものには はいらないよ。')}</p>
   <div className="island-home-layout">
    <IslandHomeView room={ISLAND_VILLA_ROOM} avatar={avatar} owner={owner} furniture={plan.pieces} position={ISLAND_VILLA_ROOM.door} selected={readonly?null:tile} label={roomLabel} lowQuality={lowQuality}/>
    <div ref={grid} className="island-home-grid island-villa-grid" role="group" aria-label={L('別荘のマス','Villa tiles','べっそうの マス')}>
     {Array.from({length:25},(_,i)=>{
      const x=i%5,z=Math.floor(i/5);
      const piece=villaPieceAt(plan,{x,z}),door=x===ISLAND_VILLA_ROOM.door.x&&z===ISLAND_VILLA_ROOM.door.z,active=x===tile.x&&z===tile.z;
      const text=piece?label(piece.item):door?L('入口','Door','いりぐち'):L('空き','Empty','あき');
      const content=piece?icon(piece.item):door?<LogOut size={16} aria-hidden="true"/>:'·';
      return readonly?<span key={i} title={text} data-villa-door={door?true:undefined}>{content}</span>:
       <button key={i} type="button" data-villa-tile={x+','+z} data-villa-piece={piece?.item} data-villa-door={door?true:undefined} tabIndex={active?0:-1} aria-pressed={active}
        aria-label={(x+1)+' / '+(z+1)+' '+text} onKeyDown={e=>arrow(e,{x,z})} onClick={()=>chooseTile({x,z})}>{content}</button>;
     })}
    </div>
   </div>
   {readonly&&<IslandVillaBookshelf lang={lang} lowQuality={lowQuality}/>}
   <div className="island-villa-actions">
    {readonly&&<button type="button" data-villa-garden-open ref={gardenEntry} onClick={enterGarden}>
     {L('読書の庭へ','Visit the reading garden','ほんを よむ にわへ')}</button>}
    {readonly?<button type="button" data-villa-remodel onClick={()=>change({kind:'remodel'})}><Hammer size={16}/>{L('模様替え','Remodel','もようがえ')}</button>:
     moving?<><p>{L('移動先を選ぼう。','Choose a destination tile.','うごかす さきを えらぼう。')}</p><button type="button" onClick={()=>setMoving(null)}>{L('移動をやめる','Cancel move','いどうを やめる')}</button></>:
     focused?<><button type="button" data-villa-rotate onClick={()=>change({kind:'rotate',item:focused.item})}><RotateCw size={16}/>{L('回す','Rotate','まわす')}</button>
      <button type="button" data-villa-move onClick={()=>setMoving(focused.item)}>{L('移動','Move','いどう')}</button>
      <button type="button" data-villa-remove onClick={()=>change({kind:'remove',item:focused.item})}>{L('貸し出しに戻す','Return to loans','かしだしに もどす')}</button></>:
     ISLAND_VILLA_ITEMS.map(item=><button type="button" key={item} data-villa-place={item} disabled={plan.pieces.some(p=>p.item===item)}
      onClick={()=>change({kind:'place',item,point:tile})}>{icon(item)}{label(item)} · {L('置く','Place','おく')}</button>)}
    {!readonly&&<button className="island-primary" type="button" data-villa-finish disabled={plan.pieces.length<2||Boolean(moving)}
     onClick={()=>change({kind:'finish'})}>{L('完成','Finish','かんせい')}</button>}
    <button type="button" data-villa-leave onClick={exit}>{L('部屋を出る','Leave room','へやを でる')}</button>
   </div>
  </>}
  {!!notice&&<p role="status">{notice}</p>}
 </section>;
}
