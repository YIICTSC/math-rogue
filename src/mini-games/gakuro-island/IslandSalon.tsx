import {IslandFacilityMenu,IslandFacilityNotes} from './IslandFacilityMenu';
import {useIslandIndoorDoor} from './IslandDoorwayContext';
import {useEffect,useRef,useState} from 'react';
import {Check,Clock3,Dices,Music2,Palette,RotateCcw,Scissors,Sparkles} from 'lucide-react';
import {IslandRetailRoom3d} from './IslandRetailRoom3d';
import {IslandIndoorMarker} from './IslandIndoorMarker';
import IslandStick from './IslandStick';
import {limitMoveVector,sweepFreeMovement} from './freeMovement';
import type {IslandPoint,IslandState} from './engine';
import {atRetailStand,retailWalkable,RETAIL_ENTRY} from './islandRetailActions';
import {SALON_NAME,SALON_EVENTS,HAIR_SHAPES,HAIR_TONES,HAIR_SHAPE_IDS,SALON_TONE_GROUPS,HAIR_STYLES,HAIR_STYLE_IDS,MAKEUP_LOOKS,MAKEUP_LOOK_IDS,salonMakeupRecipe,SALON_NATURAL,readHairLook,sameHairLook,salonLookSummary,type HairLook} from './islandSalonData';
import {salonRound,type SalonResult} from './islandSalonActions';
import './islandMuseumDinosaur.css';
import './islandSalon.css';
import {IslandSalonMirror} from './IslandSalonMirror';
const keys:Record<string,readonly [number,number]>={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
export function IslandSalon({state,lang,paused,lowQuality,sound,onSave}:{
 state:IslandState;lang:0|1|2;paused:boolean;lowQuality?:boolean;sound:boolean;
 onSave:(p:IslandPoint,key:string,look:HairLook|undefined)=>SalonResult;
}){

 const exitThroughDoor=useIslandIndoorDoor(RETAIL_ENTRY); const L=(a:string,b:string,c:string)=>[a,b,c][lang];
 const section=useRef<HTMLElement>(null);
 const [point,setPoint]=useState<IslandPoint>(RETAIL_ENTRY),pos=useRef<IslandPoint>(RETAIL_ENTRY);
 const stick=useRef({x:0,z:0}),held=useRef(new Set<string>());
 const round=salonRound(state),active=[0,1,2].find(i=>atRetailStand(point,i))??-1;
 const current=state.salonStyle?.look,event=SALON_EVENTS[round.season];
 const [draft,setDraft]=useState<{key:string;look?:HairLook}>(),[notice,setNotice]=useState<SalonResult>();
 const edit=draft?.key===round.key&&round.open&&active===1&&!paused?draft:undefined;
 const [angle,setAngle]=useState(0);
 const [comparison,setComparison]=useState<'before'|'after'>('after');
 const [tab,setTab]=useState<'style'|'tone'|'makeup'|'accessory'>('style');
 const selected=edit?edit.look:current;
 const preview=edit&&comparison==='before'?current:selected;
 const picking=selected??SALON_NATURAL;
 const changed=!!edit&&!sameHairLook(current,selected);
 const icons={style:Scissors,tone:Palette,makeup:Sparkles,accessory:Check};
 const choices={
  style:L('髪型','Hairstyle','かみがた'),tone:L('髪色','Hair color','かみいろ'),
  makeup:L('メイク','Makeup','メイク'),accessory:L('髪飾り','Accessory','かみかざり'),
 };

 const status:Record<SalonResult,string>={
  styled:L('スタイルを保存しました。','Look saved.','すがたを ほぞんしたよ。'),
  removed:L('元のスタイルに戻しました。','Original look restored.','もとの すがたに もどしたよ。'),
  unchanged:L('今と同じスタイルです。','This is your current look.','いまと おなじ すがただよ。'),
  'too-far':L('中央の席の前まで歩いてください。','Walk to the center styling station.','まんなかの せきの まえへ あるこう。'),
  closed:L('営業時間は10:00〜20:00です。','Open 10:00–20:00.','10じから 20じまで あいているよ。'),
  stale:L('島の状態が変わりました。もう一度選んでください。','The island changed. Choose again.','しまが かわったよ。もういちど えらぼう。'),
  unavailable:L('今はスタイルを変えられません。','Styling is unavailable.','いまは すがたを かえられないよ。'),
  'save-failed':L('保存できませんでした。元のスタイルはそのままです。','Save failed. Your previous look is unchanged.','ほぞん できなかったよ。まえの すがたは そのまま。'),
 };
 useEffect(()=>{setDraft(undefined);setNotice(undefined);},[active,paused,round.open]);
 useEffect(()=>{
  const dialog=section.current?.querySelector('[data-island-service-dialog]');
  if(!dialog)return;
  const abandon=()=>{setDraft(undefined);setComparison('after');setAngle(0);};
  dialog.addEventListener('close',abandon);
  return()=>dialog.removeEventListener('close',abandon);
 },[]);

 function choose(look?:HairLook){
  const normalized=readHairLook(look);
  setDraft({key:round.key,look:sameHairLook(normalized,undefined)?undefined:normalized});
  setComparison('after');setNotice(undefined);
 }
 function patch(changes:Partial<HairLook>){choose({...picking,...changes});}
 function randomize(){
  const random=<T,>(values:readonly T[])=>values[Math.floor(Math.random()*values.length)];
  const style=random(HAIR_STYLE_IDS.filter(id=>id!=='original'&&id!==picking.style));
  const tone=random(SALON_TONE_GROUPS[0].ids.filter(id=>id!=='original'));
  const makeup=random(MAKEUP_LOOK_IDS);
  choose({...picking,style,tone,dye:true,makeup});
 }
 function apply(){
  if(!edit)return;
  const code=onSave(pos.current,edit.key,edit.look);setNotice(code);
  if(code!=='save-failed'){setDraft(undefined);setComparison('after');}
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


 return <section ref={section} className="island-dino-wing island-camp island-salon" data-island-salon data-salon-pose={point.x.toFixed(3)+','+point.z.toFixed(3)} data-salon-station={active} data-salon-view={edit?comparison:'saved'} data-salon-style={preview?.style??'original'} data-salon-makeup={preview?.makeup??'none'}>
  <div className="island-dino-stage"><b>{SALON_NAME[lang]}</b>
   <IslandRetailRoom3d kind="salon" owner={state} avatar={state.avatar} wear={state.wardrobe?.wear} look={state.clothesWardrobe?.wear} hair={preview} point={point} active={active} lowQuality={lowQuality}
    label={L('鏡と美容台のある3D店内','3D salon with styling mirrors','かがみと びようだいが ある おみせ')}
    fallback={<svg viewBox="0 0 350 270" role="img" aria-label={L('美容室の平面図','Salon floor plan','びようしつの ちず')}>
     <rect width="350" height="270" rx="14" fill="#edd5cf"/>
     {[1,3,5].map((x,i)=><g key={x}><rect x={x*50} y={43} width="50" height="59" rx="13" fill={active===i?'#f3cd78':'#98677f'}/><text x={x*50+25} y={81} textAnchor="middle" fill="#fff7e3">◇</text></g>)}
     <IslandIndoorMarker avatar={state.avatar} lang={lang} x={point.x*50+25} z={point.z*45+23}/>
     {preview&&<g data-salon-fallback={preview.shape+'-'+preview.tone}>
      {preview.shape!=='none'&&<ellipse cx={point.x*50+35} cy={point.z*45+10} rx="7" ry="4" stroke={HAIR_TONES[preview.tone].tip} fill={HAIR_TONES[preview.tone].hue}/>}
      {preview.shape==='none'&&<circle cx={point.x*50+36} cy={point.z*45+11} r="4.5" stroke="#fff" fill={HAIR_TONES[preview.tone].hue}/>}
     </g>}
    </svg>}/>
   <IslandStick disabled={paused} label={L('美容室を歩く','Walk around the salon','びようしつを あるく')} onVector={(x,z)=>{stick.current={x,z};}}/>
  </div>
  <div className="island-dino-content">
   <IslandFacilityNotes><div className="island-dino-count"><b><Clock3 size={15}/>10:00–20:00</b><b><Sparkles size={16}/>{event.names[lang]}</b></div>
   <p>{L('美容師のひまり：髪型・髪色・メイクを組み合わせて、新しいスタイルを見つけよう。','Himari: Mix hairstyles, hair colors and makeup to find a new look.','ひまり：かみがた、かみいろ、メイクで あたらしい すがたを みつけよう。')}</p></IslandFacilityNotes>
   {!round.open?<p data-salon-closed>{status.closed}</p>:null}
   <IslandFacilityMenu status={notice&&<p data-salon-result={notice} role="status">{status[notice]}</p>} lang={lang} rows={[{id:'styling',label:L('髪型・髪色・メイクを選ぶ','Choose hair and makeup','かみがたと メイクを えらぶ'),icon:<Sparkles size={16}/>}]} closed={!(round.open)}>{()=>
   !round.open?null:active!==1?<p data-salon-far>{status['too-far']}</p>:<div className="island-dino-card salon-studio">
    <header className="salon-studio-heading">
     <div><small>{L('ひまりの美容室','HIMARI’S SALON','ひまりの びようしつ')}</small><h3>{L('スタイルブック','Lookbook','すがたを えらぼう')}</h3></div>
     <button type="button" data-salon-random onClick={randomize}><Dices size={17} aria-hidden="true"/>{L('おまかせ','Surprise me','おまかせ')}</button>
    </header>
    <div className="salon-studio-layout">
     <div className="salon-fitting" data-salon-preview={edit?'draft':'saved'}>
      <IslandSalonMirror state={state} look={preview} lang={lang} lowQuality={lowQuality} angle={angle}
       label={comparison==='before'||!edit?L('今の姿','Current look','いまの すがた'):L('試着中','Preview look','おためしの すがた')}/>
      <div className="salon-tabs salon-compare-tabs" role="group" aria-label={L('変更前後を見比べる','Compare before and after','まえと あとを くらべる')}>
       <button type="button" data-salon-compare="before" disabled={!changed} aria-pressed={comparison==='before'||!changed} onClick={()=>setComparison('before')}>{L('変更前を見る','Show before','まえを みる')}</button>
       <button type="button" data-salon-compare="after" disabled={!changed} aria-pressed={comparison==='after'&&changed} onClick={()=>setComparison('after')}>{L('変更後を見る','Show after','あとを みる')}</button>
      </div>
      <div className="salon-view-controls">
       <button type="button" data-salon-angle aria-label={L('鏡の角度を切り替える','Change mirror angle','かがみの むきを かえる')} onClick={()=>setAngle(value=>value===0?.8:value===.8?-.8:0)}><RotateCcw size={16} aria-hidden="true"/>{L('角度','Angle','むき')}</button>
       <p className="salon-look-summary">{salonLookSummary(preview,lang)}</p></div>
     </div>
     <div className="salon-editor">
    <div className="salon-tabs" role="group" aria-label={L('スタイルの種類','Look categories','すがたの しゅるい')}>
     {(Object.keys(choices) as (keyof typeof choices)[]).map(id=>{const Icon=icons[id];return <button type="button" key={id} data-salon-tab={id} aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={16} aria-hidden="true"/>{choices[id]}</button>;})}
    </div>
    <div key={tab} className="salon-picks salon-catalog-picks" role="group" aria-label={choices[tab]}>
     {tab==='style'&&HAIR_STYLE_IDS.map(style=><button type="button" key={style} data-salon-style-pick={style} aria-pressed={(picking.style??'original')===style} onClick={()=>patch({style})}>{HAIR_STYLES[style][lang]}</button>)}
          {tab==='tone'&&SALON_TONE_GROUPS.map(group=><section className="salon-palette-group" key={group.ids[0]} aria-label={group.names[lang]}>
      <h4>{group.names[lang]}</h4><div className="salon-palette-options">
       {group.ids.map(tone=><button type="button" key={tone} data-salon-tone={tone} aria-pressed={(picking.dye||picking.style?picking.tone:'original')===tone} onClick={()=>patch({tone,dye:tone==='original'?undefined:true})}>
        <span aria-hidden="true" style={{background:HAIR_TONES[tone].hue}}/> {HAIR_TONES[tone].names[lang]}{tone===event.tone&&L('（おすすめ）',' (seasonal pick)','（おすすめ）')}
       </button>)}
      </div>
     </section>)}
     {tab==='makeup'&&MAKEUP_LOOK_IDS.map(makeup=>{
      const recipe=salonMakeupRecipe(makeup),swatch=recipe.cheek??recipe.lip??recipe.eye??recipe.detail;
      return <button type="button" key={makeup} data-salon-makeup-pick={makeup} aria-pressed={(picking.makeup??'none')===makeup} onClick={()=>patch({makeup})}>
       {swatch&&<span aria-hidden="true" style={{background:swatch}}/>} {MAKEUP_LOOKS[makeup].names[lang]}
      </button>;
     })}
     {tab==='accessory'&&HAIR_SHAPE_IDS.map(shape=><button type="button" key={shape} data-salon-shape={shape} aria-pressed={picking.shape===shape} onClick={()=>patch({shape,...(!selected&&shape!=='none'?{tone:event.tone}:{})})}>{HAIR_SHAPES[shape][lang]}</button>)}
    </div>
     </div>
    </div>
    <footer className="salon-studio-footer">
     {current&&<button type="button" data-salon-reset onClick={()=>choose()}><RotateCcw size={16} aria-hidden="true"/>{L('元の姿に戻す','Restore original look','もとの すがたに もどす')}</button>}
     <button type="button" data-salon-cancel disabled={!edit} onClick={()=>{setDraft(undefined);setComparison('after');setNotice(undefined);}}>{L('試すのをやめる','Cancel preview','ためすのを やめる')}</button>
     <button type="button" data-salon-confirm disabled={!changed} onClick={apply}><Check size={17} aria-hidden="true"/>{L('この姿にする（無料）','Apply this look (free)','この すがたに する（むりょう）')}</button>
    </footer>

   </div>
   }</IslandFacilityMenu>


   <button type="button" data-salon-music disabled={!round.open||!sound||paused} aria-pressed={playing} onClick={theme}><Music2 size={15}/>{playing?L('音楽を止める','Stop music','おんがくを とめる'):L('美容室の曲を聴く','Play the salon theme','びようしつの おんがくを きく')}</button>
  </div>
 </section>;
}
