import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, Feather, Flag, Heart, Sword, Zap } from 'lucide-react';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import { PAD, useGameplayGamepad } from '../../hooks/useGameplayGamepad';
import { audioService } from '../../services/audioService';
import type { LanguageMode } from '../../types';
import AdventureProblemSheet from '../shared/AdventureProblemSheet';
import titleArt from './art/title.webp';
import twilightArt from './art/twilight.webp';
import { openSchool } from './renderSchool';
import { createChronicle, FULL_HEALTH, interactionAt, setChronicleView, stepChronicle, studyMemory,
  TICK_RATE, VIEW_HEIGHT, VIEW_WIDTH, PORTRAIT_WIDTH,
  type Command, type Game } from './simulation';
import { newChronicleProgress, readChronicleSave, writeChronicleSave, type ChronicleProgress } from './save';
import './reChronicle.css';

type Text = readonly [japanese: string, hiragana: string, english: string];
const message = {
  back: ['戻る','もどる','Back'],
  subtitle: ['失われた世界の記憶','うしなわれた せかいの きおく','Memories of a Lost World'],
  new: ['はじめから','はじめから','New Game'],
  continue: ['つづきから','つづきから','Continue'],
  hall: ['黄昏の学園・渡り廊下','たそがれの がくえん・わたりろうか','Twilight Academy · Gallery'],
  court: ['黄昏の学園・天文中庭','たそがれの がくえん・てんもん なかにわ','Twilight Academy · Observatory Court'],
  find: ['中庭の記憶を探す','なかにわの きおくを さがす','Find the memory in the courtyard'],
  recover: ['廊下の高い足場に戻る','ろうかの たかい あしばに もどる','Return to the high ledge in the gallery'],
  complete: ['学園の記憶を回収した','がくえんの きおくを かいしゅうした','Academy memory recovered'],
  leap: ['残響跳躍を習得。空中でもう一度跳べる。','くうちゅうで もういちど とべるように なった。','Echo Leap learned. Jump again in mid-air.'],
  memory: ['「帰りの鐘が鳴るまで、ここで待ってる」','「かえりの かねが なるまで、ここで まってる」','“I’ll wait here until the last bell.”'],
  defeat: ['灯火のもとで目を覚ました。','ともしびの もとで めを さました。','You wake beside the lantern.'],
  guardian: ['番人が砕けた。奥の結晶を調べよう。','ばんにんが くだけた。おくの けっしょうを しらべよう。','The guardian shatters. Examine the crystal beyond it.'],
  insight: ['学びの灯火が体力を回復した。','まなびの ともしびで たいりょくが かいふくした。','The lantern’s lesson restores your health.'],
  saved: ['灯火で回復して記録した。','ともしびで かいふくして きろくした。','Rested and saved at the lantern.'],
  locked: ['結晶はまだ反応しない。','けっしょうは まだ はんのうしない。','The crystal is dormant.'],
  rest: ['灯火で休む','ともしびで やすむ','Rest at the lantern'],
  passage: ['通路を進む','つうろを すすむ','Take the passage'],
  takeLeap: ['結晶に触れる','けっしょうに ふれる','Touch the crystal'],
  takeMemory: ['記憶を開く','きおくを ひらく','Recover the memory'],
  study: ['学びの灯火','まなびの ともしび','Lantern Lesson'],
  move: ['移動','いどう','Move'],
  jump: ['ジャンプ','ジャンプ','Jump'],
  slash: ['斬撃','ざんげき','Slash'],
  dash: ['ダッシュ','ダッシュ','Dash'],
  examine: ['調べる','しらべる','Examine'],
  controls: ['← → 移動　Z ジャンプ　X 斬撃　C ダッシュ　E 調べる　F 学び','← → いどう　Z ジャンプ　X ざんげき　C ダッシュ　E しらべる　F まなび','← → Move · Z Jump · X Slash · C Dash · E Examine · F Lesson'],
  unavailable: ['この端末では描画を開始できませんでした。','この たんまつでは がめんを ひょうじ できませんでした。','The graphics renderer could not start on this device.'],
  unsaved: ['この端末では冒険を記録できませんでした。','この たんまつでは ぼうけんを きろくできませんでした。','This device could not save your adventure.'],
} satisfies Record<string, Text>;

const label=(value:Text,language:LanguageMode)=>value[language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
const keyboard: Readonly<Partial<Record<string,Command>>> = {
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
  ArrowUp:'jump',KeyZ:'jump',Space:'jump',KeyX:'attack',KeyC:'dash',ShiftLeft:'dash',KeyE:'interact',
};
type Controls={ held: Map<string,Command>; taps: Set<Command> };
const getHud=(game:Game)=>({
  ...game.progress, hearts:game.player.hearts, notice:game.notice, interaction:interactionAt(game),
});

async function loadPanorama():Promise<ImageData|null>{
  try{
    const image=new Image();
    image.src=twilightArt;
    await image.decode();
    const pixels=document.createElement('canvas');
    pixels.width=image.naturalWidth;pixels.height=image.naturalHeight;
    const ctx=pixels.getContext('2d');
    if(!ctx)return null;
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,pixels.width,pixels.height);
  }catch{return null;}
}

function syncSave(game:Game):boolean{
  game.saveNeeded=false;
  return writeChronicleSave(game.progress);
}

export default function ReChronicle({onBack,languageMode='JAPANESE',...challenge}:MiniGameComponentProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const game=useRef<Game|undefined>(undefined);
  const input=useRef<Controls>({held:new Map(),taps:new Set()});
  const shown=useRef<ReturnType<typeof getHud>|undefined>(undefined);
  const lessonOpen=useRef(false);
  const [hud,setHud]=useState<ReturnType<typeof getHud>>();
  const [hasSave,setHasSave]=useState(()=>!!readChronicleSave());
  const [lesson,setLesson]=useState(false);
  const [error,setError]=useState(false);
  const [viewWidth,setViewWidth]=useState(()=>window.matchMedia('(orientation: portrait)').matches?PORTRAIT_WIDTH:VIEW_WIDTH);
  useEffect(()=>{
    const orientation=window.matchMedia('(orientation: portrait)');
    const resize=()=>setViewWidth(orientation.matches?PORTRAIT_WIDTH:VIEW_WIDTH);
    orientation.addEventListener('change',resize);
    return ()=>orientation.removeEventListener('change',resize);
  },[]);
  const [saveError,setSaveError]=useState(false);
  const playing=!!hud;
  const t=(key:keyof typeof message)=>label(message[key],languageMode);
  const press=(id:string,command:Command)=>{
    if(!input.current.held.has(id))input.current.taps.add(command);
    input.current.held.set(id,command);
  };
  const tap=(command:Command)=>input.current.taps.add(command);
  const resetInput=()=>{ input.current.held.clear(); input.current.taps.clear(); };
  const dismissLesson=()=>{ resetInput();lessonOpen.current=false;setLesson(false); };
  const beginLesson=()=>{
    const current=game.current;
    if(!current||lessonOpen.current||current.progress.studied||interactionAt(current)!=='rest')return;
    resetInput();lessonOpen.current=true;setLesson(true);
  };
  const start=(progress:ChronicleProgress)=>{
    const next=createChronicle(progress,viewWidth);
    game.current=next; resetInput();
    shown.current=getHud(next);
    setHud(shown.current);setError(false);setSaveError(!syncSave(next));setHasSave(true);
  };
  const returnToTitle=()=>{
    resetInput();game.current=undefined;shown.current=undefined;
    setHud(undefined);setError(false);setHasSave(!!readChronicleSave());
  };

  useGameplayGamepad('re-chronicle', pad=>{
    if(!playing||error||lessonOpen.current)return;
    input.current.held.delete('stick');
    input.current.held.delete('padJump');
    if(!pad.active)return;
    if(Math.abs(pad.x)>.24)input.current.held.set('stick',pad.x<0?'left':'right');
    if(pad.buttons[PAD.A])input.current.held.set('padJump','jump');
    if(pad.pressed[PAD.A])tap('jump');
    if(pad.pressed[PAD.X])tap('attack');
    if(pad.pressed[PAD.B])tap('dash');
    if(pad.pressed[PAD.Y])tap('interact');
    if(pad.pressed[PAD.RB])beginLesson();
  });

  useEffect(()=>{
    if(!playing||!canvas.current)return;
    const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped=false, frame=0, last=0, accumulator=0, lastDraw=-1;
    let school:ReturnType<typeof openSchool>|undefined;
    const activeCanvas=canvas.current;
    const tickMs=1000/TICK_RATE;
    function draw(now:number){
      const current=game.current;
      if(!current||!school||stopped)return;
      try{
        if(!lessonOpen.current&&!document.hidden){
          accumulator+=last?Math.min(90,now-last):0;
          while(accumulator>=tickMs){
            const {held,taps}=input.current;
            const commands=[...held.values()];
            const direction=(Number(commands.includes('right'))-Number(commands.includes('left'))) as -1|0|1;
            const hp=current.player.hearts, enemy=current.guardian?.hp, attack=current.player.attack;
            stepChronicle(current,{direction,heldJump:commands.includes('jump'),jump:taps.has('jump'),
              attack:taps.has('attack'),dash:taps.has('dash'),interact:taps.has('interact')});
            taps.clear();
            if(!attack&&current.player.attack)audioService.playAttackEffectSound('slash');
            if(enemy!==undefined&&current.guardian&&enemy>current.guardian.hp)audioService.playAttackEffectSound('impact');
            if(hp>current.player.hearts || (current.notice==='defeat'&&shown.current?.notice!=='defeat'))audioService.playSound('damage');
            if(current.saveNeeded){
              setSaveError(!syncSave(current));
              if(current.notice==='leap'||current.notice==='memory'||current.notice==='guardian')audioService.playSound('correct');
            }
            accumulator-=tickMs;
          }
        }else accumulator=0;
        last=now;
        const view=getHud(current), old=shown.current;
        if(!old||Object.keys(view).some((key)=>view[key as keyof typeof view]!==old[key as keyof typeof view])){
          shown.current=view;
          setHud(view);
        }
        if(lastDraw!==current.tick&&!document.hidden){
          school.draw(current);
          activeCanvas.dataset.reChroniclePlayerX=String(Math.round(current.player.x));
          activeCanvas.dataset.reChroniclePlayerY=String(Math.round(current.player.y));
          lastDraw=current.tick;
        }
        frame=requestAnimationFrame(draw);
      }catch(error){
        console.error('[RE:CHRONICLE]',error);
        setError(true);
      }
    }
    void loadPanorama().then(panorama=>{
      if(stopped)return;
      try{
        if(!game.current)return;
        setChronicleView(game.current,viewWidth);
        school=openSchool(activeCanvas,panorama,!reduceMotion,viewWidth);
        frame=requestAnimationFrame(draw);
      }catch(error){
        console.error('[RE:CHRONICLE]',error);
        setError(true);
      }
    });
    const down=(event:KeyboardEvent)=>{
      if(lessonOpen.current||event.altKey||event.ctrlKey||event.metaKey||event.target instanceof HTMLInputElement)return;
      if(event.code==='Space'&&event.target instanceof HTMLButtonElement)return;
      if(event.code==='KeyF'){if(!event.repeat)beginLesson();return;}
      const command=keyboard[event.code];
      if(!command)return;
      event.preventDefault();press(event.code,command);
    };
    const up=(event:KeyboardEvent)=>{input.current.held.delete(event.code);};
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',resetInput);
    document.addEventListener('visibilitychange',resetInput);
    return ()=>{
      stopped=true;cancelAnimationFrame(frame);school?.dispose();
      window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
      window.removeEventListener('blur',resetInput);document.removeEventListener('visibilitychange',resetInput);
      resetInput();
    };
  },[playing,viewWidth]);

  const bind=(command:Command)=>({
    onPointerDown:(event:PointerEvent<HTMLButtonElement>)=>{
      if(event.button!==0)return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      press(`pointer:${event.pointerId}`,command);
    },
    onLostPointerCapture:(event:PointerEvent)=>{input.current.held.delete(`pointer:${event.pointerId}`);},
    onClick:(event:React.MouseEvent<HTMLButtonElement>)=>{if(event.detail===0)tap(command);},
  });

  const interactionLabel=hud?.interaction==='leap'?'takeLeap':hud?.interaction==='memory'?'takeMemory':
    hud?.interaction==='locked'?'examine':hud?.interaction??'examine';
  return <main className="re-chronicle" data-adventure-screen data-gamepad-navigation-root
    lang={languageMode==='ENGLISH'?'en':'ja'}>
    {!hud ? <section className="rc-title" style={{backgroundImage:`linear-gradient(90deg,#10111ce8,#10111c35 68%,#10111c04),url("${titleArt}")`}}>
      <button className="rc-back" onClick={onBack} data-gamepad-back><ArrowLeft size={18}/>{t('back')}</button>
      <div className="rc-title-copy">
        <h1><span>GAKURO</span>RE:CHRONICLE</h1>
        <p>{t('subtitle')}</p>
        <div className="rc-title-actions">
          {hasSave&&<button className="rc-primary" data-gamepad-autofocus onClick={()=>start(readChronicleSave()??newChronicleProgress())}>{t('continue')}</button>}
          <button className={hasSave?undefined:'rc-primary'} onClick={()=>start(newChronicleProgress())} data-gamepad-autofocus={hasSave?undefined:true}>{t('new')}</button>
        </div>
      </div>
    </section> : <section className="rc-field" data-re-chronicle-room={hud.room}
      data-gamepad-live={error||lesson?undefined:'re-chronicle'}>
      <header className="rc-hud">
        <button className="rc-back" onClick={returnToTitle} data-gamepad-back aria-label={t('back')}><ArrowLeft size={19}/></button>
        <div className="rc-location"><h2>{t(hud.room)}</h2><p><Flag size={13}/>{t(hud.recovered?'complete':hud.leap?'recover':'find')}</p></div>
        <div className="rc-vitals" aria-label={`HP ${hud.hearts}/${FULL_HEALTH}`}>
          {Array.from({length:FULL_HEALTH},(_,i)=><Heart size={15} key={i} className={i<hud.hearts?'rc-full-heart':''}/>)}
          {hud.leap&&<Feather className="rc-leap-icon" aria-label={t('leap')} size={16}/>}
        </div>
      </header>
      <div className="rc-view">
        <canvas ref={canvas} width={viewWidth} height={VIEW_HEIGHT} aria-label={t(hud.room)}/>
        {error&&<p className="rc-render-error" role="alert">{t('unavailable')}</p>}
        {(hud.notice||saveError)&&<p className="rc-notice" role="status">{t(saveError?'unsaved':hud.notice!)}</p>}
      </div>
      <div className="rc-controls" aria-label={t('controls')}>
        <div className="rc-movement" aria-label={t('move')}>
          <button aria-label="←" {...bind('left')} disabled={error}><ArrowLeft/></button>
          <button aria-label="→" {...bind('right')} disabled={error}><ArrowRight/></button>
        </div>
        <div className="rc-context">
          {hud.interaction&&<button className="rc-interact" onClick={()=>tap('interact')} disabled={error}>{t(interactionLabel)} <kbd>E</kbd></button>}
          {hud.interaction==='rest'&&!hud.studied&&<button onClick={beginLesson} disabled={error}><BookOpen size={16}/>{t('study')} <kbd>F</kbd></button>}
        </div>
        <div className="rc-actions">
          <button {...bind('dash')} disabled={error}><Zap/>{t('dash')}</button>
          <button {...bind('attack')} disabled={error}><Sword/>{t('slash')}</button>
          <button className="rc-primary" {...bind('jump')} disabled={error}><ArrowUp/>{t('jump')}</button>
        </div>
      </div>
      <p className="rc-keyboard">{t('controls')}</p>
      {lesson&&<AdventureProblemSheet
        heading={t('study')} mode={challenge.problemMode} modePool={challenge.problemModePool} languageMode={languageMode}
        answerMode={challenge.answerMode} assignment={challenge.assignment} isChallenge onClose={dismissLesson}
        onAnswerResult={challenge.onAnswerResult} onComplete={score=>{
          if(score>0&&game.current){studyMemory(game.current);setSaveError(!syncSave(game.current));}
          dismissLesson();
        }}/>}
    </section>}
  </main>;
}
