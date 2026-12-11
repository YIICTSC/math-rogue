import {useRef,useState,type KeyboardEvent} from 'react';
import {House,MessageCircleHeart} from 'lucide-react';
import {IslandDesignStudio} from './IslandDesignStudio.tsx';
import {IslandStudioView} from './IslandStudioView';
import {IslandVacationPhoto} from './IslandVacationPhoto';
import {studioClimateLabels} from './islandStudioClimate';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {STUDIO_DOOR,publishedStudio,studioArrival,studioWalk} from './islandDesignStudio.ts';
import {VACATION_VILLAS,emptyVacationVilla,type VacationVillaId} from './islandVacationVillas';
import type {IslandState} from './engine';

export function IslandVacationVilla({state,id,lang,lowQuality,allowAmbience,paused,onExit}:{state:IslandState;id:VacationVillaId;lang:0|1|2;lowQuality:boolean;allowAmbience:boolean;paused:boolean;onExit:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang],villa=VACATION_VILLAS[id];
 const scene=useRef<HTMLDivElement>(null);
 const [closeAvatar,setCloseAvatar]=useState(false);
 const [editor,setEditor]=useState(false),[reaction,setReaction]=useState(false);
 const [published,setPublished]=useState(()=>publishedStudio(state,villa.job));
 const plan=published??emptyVacationVilla(id);
 const [visit,setVisit]=useState(()=>studioArrival(plan,true));
 const exit=useIslandIndoorDoor({x:2,z:4},onExit);
 const walk=(dx:number,dz:number)=>{
  if(paused||editor)return;
  if(visit.inside&&visit.tile===STUDIO_DOOR&&dz===1&&exit({x:2,z:4},0,1))return;
  if(!visit.inside&&Math.floor(visit.tile/5)===4&&dz===1){onExit();return;}
  setVisit(studioWalk(plan,visit,dx,dz));
 };
 const onKeyDown=(e:KeyboardEvent)=>{
  const d=({ArrowUp:[0,-1],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]} as Record<string,[number,number]>)[e.key];
  if(!d||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();e.stopPropagation();walk(...d);
 };
 if(editor)return <IslandDesignStudio allowAmbience={allowAmbience} key={id} initialJob={villa.job} identity={state} avatar={state.avatar} lang={lang} lowQuality={lowQuality}
  onBack={()=>{const saved=publishedStudio(state,villa.job);setPublished(saved);setVisit(studioArrival(saved??emptyVacationVilla(id),true));setReaction(false);setEditor(false);}}/>;
 return <section className="island-design-studio" data-vacation-villa={id} tabIndex={0} onKeyDown={onKeyDown}>
  <header><House size={19}/><h3>{villa.name[lang]}</h3></header>
  {published&&<p data-studio-visit-climate>{L('別荘の設計：','Villa design: ','べっそうの せっけい：')}{studioClimateLabels(plan,lang).join(' · ')}</p>}
  <div ref={scene} data-villa-published={!!published} data-villa-position={visit.tile}>
   <IslandStudioView job={villa.job} plan={plan} inside={visit.inside} visit={visit} avatar={state.avatar} owner={state} closeAvatar={closeAvatar} lang={lang} lowQuality={lowQuality}/>
  </div>
  <div className="island-studio-row"><button type="button" aria-pressed={visit.inside} onClick={()=>setVisit(studioArrival(plan,true))}>{L('室内','Interior','しつない')}</button>
   <button type="button" aria-pressed={!visit.inside} onClick={()=>setVisit(studioArrival(plan,false))}>{L('庭を見る','Visit the garden','にわを みる')}</button>
   {([[0,-1,'↑','北','North','きた'],[-1,0,'←','西','West','にし'],[0,1,'↓','南','South','みなみ'],[1,0,'→','東','East','ひがし']] as const).map(([dx,dz,icon,...name])=>
    <button type="button" disabled={paused} key={icon} aria-label={name[lang]} onClick={()=>walk(dx,dz)}>{icon}</button>)}
  </div>
  {!lowQuality&&state.avatar!=='islander'&&<button type="button" data-studio-avatar-camera aria-pressed={closeAvatar} disabled={paused} onClick={()=>setCloseAvatar(!closeAvatar)}>{closeAvatar?L('部屋全体を見る','Show the whole scene','へや ぜんたいを みる'):L('主人公に寄る','Zoom in on the protagonist','しゅじんこうに よる')}</button>}
  {!published&&<p>{L('まだ家具のない別荘です。住民の依頼を完成させると、その設計がここに反映されます。','This villa is unfurnished. Finish the resident’s design request to furnish it.','まだ かぐが ありません。おねがいを かんせいさせると かぐが はいります。')}</p>}
  <div className="island-studio-row">
   <button type="button" data-vacation-design disabled={paused} onClick={()=>setEditor(true)}>{published?L('設計を見直す','Review or remodel','せっけいを みなおす'):L('この別荘を設計する','Design this villa','この べっそうを つくる')}</button>
   {published&&<button type="button" data-vacation-reaction disabled={paused} onClick={()=>setReaction(true)}><MessageCircleHeart size={18}/>{L('住民の感想','Resident reaction','じゅうみんの かんそう')}</button>}
  </div>
  <IslandVacationPhoto scene={scene} id={id} inside={visit.inside} lang={lang} paused={paused}/>
  {reaction&&<p role="status">「{villa.reaction[lang]}」</p>}
 </section>;
}
