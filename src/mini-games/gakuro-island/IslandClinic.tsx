import {useState,type KeyboardEvent} from 'react';
import {Circle,Leaf,PackageCheck,Star,Triangle} from 'lucide-react';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import type {IslandState} from './engine';
import {IslandStudioView} from './IslandStudioView';
import {studioClimateLabels} from './islandStudioClimate';
import {CLINIC_NAME,CLINIC_ROUNDS,clinicHasSticker,clinicRoom,clinicVisitPlan,nearClinicDesk,nextClinicRound,saveClinicSticker} from './islandClinic.ts';
import {studioArrival,studioWalk,STUDIO_DOOR} from './islandDesignStudio.ts';
import './islandDesignStudio.css';
const choices=[['circle',Circle,['丸','Circle','まる']],['star',Star,['星','Star','ほし']],['leaf',Leaf,['葉っぱ','Leaf','はっぱ']],['triangle',Triangle,['三角','Triangle','さんかく']]] as const;
export function IslandClinic({state,lang,lowQuality,paused}:{state:IslandState;lang:0|1|2;lowQuality:boolean;paused:boolean}){
 const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [visit,setVisit]=useState(()=>studioArrival(clinicRoom,true)),[round,setRound]=useState<number|null>(null),[message,setMessage]=useState(''),[sticker,setSticker]=useState(()=>clinicHasSticker(state));
 const [closeAvatar,setCloseAvatar]=useState(false);
 const [appearance]=useState(()=>clinicVisitPlan(state));
 const exit=useIslandIndoorDoor({x:2,z:4});
 const move=(dx:number,dz:number)=>{
  if(paused||round!==null)return;
  if(visit.tile===STUDIO_DOOR&&dz===1&&exit({x:2,z:4},0,1))return;
  const next=studioWalk(clinicRoom,visit,dx,dz);if(next.inside)setVisit(next);
 };
 const onKeyDown=(e:KeyboardEvent<HTMLElement>)=>{
  const dir=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]} as Record<string,[number,number]>)[e.key];if(!dir||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();e.stopPropagation();move(...dir);
 };
 const finish=()=>{if(!saveClinicSticker(state)){setMessage(L('保存できませんでした。もう一度お試しください。','Could not save; please try again.','ほぞん できませんでした。もういちど ためしてね。'));return;}setSticker(true);setRound(null);setMessage(L('仕分け完了！ おてつだいシールを受け取りました。','Sorting complete! You earned a helper sticker.','しわけ かんりょう！ おてつだい シールを もらったよ。'));};
 return <section className="island-design-studio" data-island-clinic data-clinic-position={visit.tile} tabIndex={0} onKeyDown={onKeyDown}>
  <h3>{CLINIC_NAME[lang]}</h3>
  <p data-studio-visit-climate>{L('診療所の設計：','Clinic design: ','しんりょうじょの せっけい：')}{studioClimateLabels(appearance,lang).join(' · ')}</p>
  <IslandStudioView job="clinic" plan={appearance} inside visit={visit} avatar={state.avatar} owner={state} closeAvatar={closeAvatar} lang={lang} lowQuality={lowQuality}/>
  <div className="island-studio-row">
   {([[0,-1,'↑','北','North','きた'],[-1,0,'←','西','West','にし'],[0,1,'↓','南','South','みなみ'],[1,0,'→','東','East','ひがし']] as const).map(([dx,dz,icon,...names])=>
    <button type="button" key={icon} aria-label={names[lang]} disabled={paused||round!==null} onClick={()=>move(dx,dz)}>{icon}</button>)}
   <small>{L('受付に近づこう。南の入口から外に出られます。','Walk to reception. Leave through the south door.','うけつけに ちかづこう。みなみの いりぐちから でられるよ。')}</small>
  </div>
  {!lowQuality&&state.avatar!=='islander'&&<button type="button" data-studio-avatar-camera aria-pressed={closeAvatar} disabled={paused} onClick={()=>setCloseAvatar(!closeAvatar)}>{closeAvatar?L('部屋全体を見る','Show the whole scene','へや ぜんたいを みる'):L('主人公に寄る','Zoom in on the protagonist','しゅじんこうに よる')}</button>}
  {sticker&&<p data-clinic-sticker><PackageCheck size={17}/>{L('おてつだいシール取得済み','Helper sticker earned','おてつだい シールを もらったよ')}</p>}
  {round===null?<button type="button" disabled={paused||!nearClinicDesk(visit.tile)} data-clinic-start onClick={()=>{setRound(0);setMessage('');}}>{L('受付のおてつだい','Help at reception','うけつけの おてつだい')}</button>:
   <div className="island-studio-row" aria-label={L('備品カードの仕分け','Sort the supply cards','びひんカードの しわけ')}>
    <p>{CLINIC_ROUNDS[round]?.prompt[lang]??L('三枚そろいました！','All three cards sorted!','カードが 3まい そろったよ！')}</p>
    {round<CLINIC_ROUNDS.length?choices.map(([id,Icon,names])=><button type="button" key={id} disabled={paused} data-clinic-answer={id} onClick={()=>{
     const next=nextClinicRound(round,id);setRound(next);
     setMessage(next===round?L('ラベルをよく見て選んでね。','Check the labels and try again.','ラベルを よく みてね。'):'');
    }}><Icon size={19}/>{names[lang]}</button>):<button type="button" disabled={paused} data-clinic-finish onClick={finish}>{L('受付に渡す','Hand over the cards','うけつけに わたす')}</button>}
    <button type="button" onClick={()=>{setRound(null);setMessage('');}}>{L('いったんやめる','Stop sorting','いったん やめる')}</button>
   </div>}
  {message&&<p role="status">{message}</p>}
 </section>;
}
