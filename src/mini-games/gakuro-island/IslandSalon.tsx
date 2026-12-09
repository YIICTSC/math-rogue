import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Clock3,Music2,Sparkles} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {SALON_NAME,SALON_EVENTS,HAIR_SHAPES,HAIR_TONES,HAIR_SHAPE_IDS,HAIR_TONE_IDS,type HairLook} from './islandSalonData';
import {salonRound,type SalonResult} from './islandSalonActions';
import './islandMuseumDinosaur.css';
import './islandSalon.css';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
export function IslandSalon({state,lang,paused,lowQuality,sound,onSave}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onSave:(p:IslandPoint,key:string,look:HairLook|undefined)=>SalonResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=salonRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const current=state.salonStyle?.look,event=SALON_EVENTS[round.season];
 const [draft,setDraft]=useState<{key:string;look?:HairLook}>(),[notice,setNotice]=useState<SalonResult>();
 const edit=draft?.key===round.key&&round.open&&active===1&&!paused?draft:undefined;
 const preview=edit?edit.look:current;
 const status:Record<SalonResult,string>={
  styled:L('髪飾りをつけました。','Hair accessory applied.','かみかざりを つけたよ。'),
  removed:L('髪飾りを外しました。','Hair accessory removed.','かみかざりを はずしたよ。'),
  unchanged:L('同じ髪飾りです。','Already wearing this style.','もう おなじ かみかざりだよ。'),
  'too-far':L('中央の席の前まで歩いてください。','Walk to the center styling station.','まんなかの せきの まえへ あるこう。'),
  closed:L('営業時間は10:00〜20:00です。','Open 10:00–20:00.','10じから 20じまで あいているよ。'),
  stale:L('島の状態が変わりました。もう一度選んでください。','The island changed. Choose again.','しまが かわったよ。もういちど えらぼう。'),
  unavailable:L('今は髪飾りをつけられません。','Styling is unavailable.','いまは かみかざりを つけられないよ。'),
  'save-failed':L('保存できませんでした。元の髪飾りはそのままです。','Save failed. Your previous accessory is unchanged.','ほぞん できなかったよ。まえの かみかざりは そのまま。'),
 };
 useEffect(()=>{setDraft(undefined);setNotice(undefined);},[active,paused,round.open]);
 function choose(look?:HairLook){setDraft({key:round.key,look});setNotice(undefined);}
 function apply(){
  if(!edit)return;
  const code=onSave(pos.current,edit.key,edit.look);setNotice(code);
  if(code!=='save-failed')setDraft(undefined);
 }
 const [playing,setPlaying]=useState(false),audio=useRef<AudioContext|null>(null);
 const stopTheme=()=>{const c=audio.current;audio.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(paused||!sound||!round.open){stopTheme();setPlaying(false);}return stopTheme;},[paused,sound,round.open]);
 function theme(){
  if(playing){stopTheme();setPlaying(false);return;} if(!sound||paused||!round.open)return;
  try{
   const ctx=new AudioContext();audio.current=ctx;setPlaying(true);
   const notes=[64,67,71,76,74,71,69,67,64],start=ctx.currentTime+.06;
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*.34;
    o.type=i%3===0?'triangle':'sine';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.042,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.48);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.50);
    if(i===notes.length-1)o.onended=()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(audio.current===ctx){stopTheme();setPlaying(false);}});
  }catch{stopTheme();setPlaying(false);}
 }
 useEffect(()=>{
  const clear=()=>{held.current.clear();stick.current={x:0,z:0};};clear();if(paused)return;
  let frame=0,last=performance.now();
  const down=(e:KeyboardEvent)=>{if(!Object.hasOwn(keys,e.code)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();held.current.add(e.code);};
  const up=(e:KeyboardEvent)=>held.current.delete(e.code);
  const loop=(time:number)=>{
   const dt=Math.min(.045,(time-last)/1000);last=time;let x=0,z=0;
   for(const k of held.current){x+=keys[k][0];z+=keys[k][1];}
   const v=limitMoveVector(Math.sign(x)+stick.current.x,Math.sign(z)+stick.current.z);
   if(v.x||v.z){if(exitThroughDoor(pos.current,v.x*dt*3.05,v.z*dt*3.05))return;const next=sweepFreeMovement(pos.current,v.x*dt*3.05,v.z*dt*3.05,retailWalkable);if(next!==pos.current){pos.current=next;setPoint(next);}}
   frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);window.addEventListener('keydown',down);window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);clear();};
 },[paused]);


 return <section className="island-dino-wing island-camp island-salon" data-island-salon data-salon-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-salon-station={active}>
  <div className="island-dino-stage"><b>{SALON_NAME[lang]}</b>
   <IslandRetailRoom3d kind="salon" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={preview} point={point} active={active} lowQuality={lowQuality}
    label={L('鏡と美容台のある3D店内','3D salon with styling mirrors','かがみと びようだいが ある おみせ')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('美容室の平面図','Salon floor plan','びようしつの ちず')}>
     <rect width="350" height="270" rx="14" fill="#edd5cf"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={43} width="50" height="59" rx="13" fill={active===i?'#f3cd78':'#98677f'}/><text x={x*50+25} y={81} textAnchor="middle" fill="#fff7e3">◇</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
     {preview&&<ellipse data-salon-fallback={preview.shape+'-'+preview.tone} cx={point.x*50+35} cy={point.z*45+10} rx="7" ry="4" stroke={HAIR_TONES[preview.tone].tip} fill={HAIR_TONES[preview.tone].hue}/>}
    </svg>}/>
   <IslandStick disabled={paused} label={L('美容室を歩く','Walk around the salon','びようしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>10:00–20:00</b><b><Sparkles size={16}/>{event.names[lang]}</b></div>
   <p>{L('美容師のひまり：髪型はそのままで、髪飾りと色を自由に組み合わせてみよう。','Himari: Mix accessory shapes and colors without changing your hairstyle.','ひまり：かみがたは そのまま。かみかざりと いろを くみあわせよう。')}</p></IslandFacilityNotes>
   {!round.open?<p data-salon-closed>{status.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-salon-result={notice} role="status">{status[notice]}</p>} lang={lang} rows={[{id:'styling',label:L('髪飾りと色を選ぶ','Choose an accessory and color','かみかざりと いろを えらぶ'),icon:<Sparkles size={16}/>}]} closed={!(round.open)}>{()=>
   !round.open?null:active!==1?<p data-salon-far>{status['too-far']}</p>:<div className="island-dino-card">
    <h3>{L('髪飾りと色','Accessory and color','かみかざりと いろ')}</h3>
    <div className="salon-picks" role="group" aria-label={L('髪飾り','Accessory','かみかざり')}>
     {HAIR_SHAPE_IDS.map(shape=><button type="button" key={shape} data-salon-shape={shape} disabled={paused} aria-pressed={preview?.shape===shape} onClick={()=>choose({shape,tone:preview?.tone??event.tone})}>{HAIR_SHAPES[shape][lang]}</button>)}
     {current&&<button type="button" data-salon-shape="none" aria-pressed={!!edit&&!preview} onClick={()=>choose()}>{L('外す','Remove','はずす')}</button>}
    </div>
    <div className="salon-picks" role="group" aria-label={L('色','Color','いろ')}>
     {HAIR_TONE_IDS.map(tone=><button type="button" key={tone} data-salon-tone={tone} disabled={paused} aria-pressed={preview?.tone===tone}
      onClick={()=>choose({shape:preview?.shape??'clip',tone})}>
      <span aria-hidden="true" style={{background:HAIR_TONES[tone].hue}}/> {HAIR_TONES[tone].names[lang]}{tone===event.tone&&L('（今季のおすすめ）',' (seasonal pick)','（おすすめ）')}
     </button>)}
    </div>
    {edit&&<div className="salon-picks" data-salon-preview>
     <p>{preview?`${HAIR_SHAPES[preview.shape][lang]} · ${HAIR_TONES[preview.tone].names[lang]}`:L('髪飾りなし','No accessory','かみかざり なし')} · {L('無料','Free','むりょう')}</p>
     <button type="button" data-salon-confirm onClick={apply}>{L('この姿にする','Apply this look','この すがたに する')}</button>
     <button type="button" data-salon-cancel onClick={()=>{setDraft(undefined);setNotice(undefined);}}>{L('試すのをやめる','Cancel preview','ためすのを やめる')}</button>
    </div>}
   </div>
   }</IslandFacilityMenu>


   <button type="button" data-salon-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('美容室の曲を聴く','Play the salon theme','びようしつの おんがくを きく')}</button>
  </div>
 </section>;
}
