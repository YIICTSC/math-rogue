import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import type {LanguageMode} from '../../types';
import {mountFantasiaScene} from './fantasiaScene';
import type {FantasiaRuntime, FantasiaSnapshot} from './fantasiaScene';
import {readFantasiaSave, writeFantasiaSave} from './fantasiaSave';
import type {FantasiaSave} from './fantasiaSave';
import titleArt from './gakurodia-title-world.webp';
import {readFantasiaControls,normalizeFantasiaControls,writeFantasiaControls,type FantasiaControls} from './fantasiaControlSettings';
import FantasiaPauseMenu from './FantasiaPauseMenu';
import {fantasiaClockText} from './fantasiaTime';
import {FANTASIA_HEROES,normalizeFantasiaHero,type FantasiaHero} from './fantasiaHeroes';
import './gakuroFantasia.css';

const Training = lazy(() => import('./FantasiaTraining').catch(() => ({default: ({languageMode,onExit}:{languageMode:LanguageMode;onExit:()=>void}) => {
  const L=choose(languageMode);
  return <section className="gf-screen gf-title"><p role="status">{L('訓練場を開けませんでした。','Training could not open.','くんれんじょうを ひらけませんでした。')}</p>
    <button type="button" onClick={onExit}>{L('タイトルへ戻る','Return to title','タイトルへ もどる')}</button></section>;
}})));

const choose = (lang: LanguageMode) => (ja: string, en: string, hi: string) =>
  lang === 'ENGLISH' ? en : lang === 'HIRAGANA' ? hi : ja;

function Player({languageMode, initial, hero, onExit}: {
  languageMode: LanguageMode; initial: FantasiaSave | null; hero: FantasiaHero; onExit: () => void;
}) {
  const L = choose(languageMode);
  const host = useRef<HTMLDivElement>(null);
  const runtime = useRef<FantasiaRuntime | null>(null);
  const latest = useRef<FantasiaSnapshot | null>(null);
  const playLayer = useRef<HTMLDivElement>(null);
  const [settings,setSettings] = useState(readFantasiaControls);
  const settingsRef = useRef(settings);
  const [settingsSaved,setSettingsSaved] = useState(true);
  const pauseRef = useRef(false);
  const [paused,setPaused] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [snapshot, setSnapshot] = useState<Pick<FantasiaSnapshot, 'location' | 'view' | 'worldMinute' | 'phase' | 'weather'> | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'failed' | null>(null);
  const [knob, setKnob] = useState({x: 0, y: 0});
  const stick = useRef<number | null>(null);
  const swipe = useRef<{id: number; x: number; y: number} | null>(null);
  const sprint = useRef<number | null>(null);
  const lastSave = useRef('');
  const failureBack = useRef<HTMLButtonElement>(null);

  const save = () => {
    const s = runtime.current?.getSnapshot() ?? latest.current;
    if (!s) return null;
    const data: FantasiaSave = {version: 1, position: s.position, view: s.view, worldMinute: Math.floor(s.worldMinute), ...(hero === 'traveler' ? {} : {hero})};
    const key = JSON.stringify(data);
    if (key === lastSave.current) return true;
    const ok = writeFantasiaSave(data);
    if (ok) lastSave.current = key;
    return ok;
  };
  const release = () => {
    const captures=[['.gf-stick',stick.current],['.gf-look',swipe.current?.id??null],['.gf-actionpad button',sprint.current]] as const;
    stick.current = null; swipe.current = null; sprint.current = null;
    for(const [selector,id] of captures){
      const target=playLayer.current?.querySelector(selector);
      if(id!==null&&target?.hasPointerCapture(id)) target.releasePointerCapture(id);
    }
    runtime.current?.clearControls();
    setKnob({x: 0, y: 0});
  };
  const setPause = (value: boolean) => {
    const mounted=runtime.current;
    if (!mounted || pauseRef.current === value) return;
    pauseRef.current=value;
    mounted.setPaused(value);
    release();
    if(value){
      save();
      if (document.pointerLockElement === host.current?.querySelector('canvas')) document.exitPointerLock?.();
    }
    setPaused(value);
  };
  const updateControls = (input: FantasiaControls) => {
    const next=normalizeFantasiaControls(input);
    settingsRef.current=next;
    setSettings(next);
    setSettingsSaved(writeFantasiaControls(next));
    runtime.current?.setControls(next);
  };

  useEffect(() => {
    if (!host.current) return;
    const node = host.current;
    let active = true;
    const onState = (s: FantasiaSnapshot) => {
      if (!active) return;
      latest.current = s;
      node.dataset.fantasiaX = String(s.position.x);
      node.dataset.fantasiaZ = String(s.position.z);
      node.dataset.fantasiaYaw = String(s.position.yaw);
      node.dataset.fantasiaTime = String(s.worldMinute);
      node.dataset.fantasiaWeather = s.weather;
      node.dataset.fantasiaPhase = s.phase;
      node.dataset.fantasiaPitch = String(s.position.pitch);
      node.dataset.fantasiaGrounded = String(s.grounded);
      node.dataset.fantasiaSprinting = String(s.sprinting);
      const displayMinute=Math.floor(s.worldMinute/5)*5;
      setSnapshot(old => old?.location===s.location&&old.view===s.view&&old.worldMinute===displayMinute&&
        old.phase===s.phase&&old.weather===s.weather ? old :
        {location:s.location,view:s.view,worldMinute:displayMinute,phase:s.phase,weather:s.weather});
    };
    latest.current = null;
    try {
      const mounted = mountFantasiaScene(node, {
        initial: initial?.position,
        initialView: initial?.view,
        initialWorldMinute: initial?.worldMinute,
        hero,
        controls: settingsRef.current,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onState,
      });
      runtime.current = mounted;
      onState(mounted.getSnapshot());
      setStatus('ready');
    } catch {
      runtime.current?.dispose();
      runtime.current = null;
      latest.current = null;
      setStatus('unavailable');
      return () => { active = false; };
    }
    const pause = () => {
      release();
      save();
    };
    const visibility = () => { if (document.hidden) pause(); };
    const loseContext = () => {
      release();
      active = false;
      latest.current = null;
      runtime.current?.dispose();
      runtime.current = null;
      pauseRef.current=false;
      setPaused(false);
      setStatus('unavailable');
    };
    const canvas=node.querySelector('canvas');
    let lockOwned=!!canvas&&document.pointerLockElement===canvas,lockLostAt=-Infinity;
    const keyboardPause = (event: KeyboardEvent) => {
      if(event.key!=='Escape'||!runtime.current||event.isComposing)return;
      event.preventDefault();
      event.stopPropagation();
      // Some browsers forward the Escape event used to release pointer lock.
      // Treat that first key as pause, not as an immediate resume.
      if(!event.repeat&&performance.now()-lockLostAt>200){
        setPause(lockOwned||!pauseRef.current);
      }
    };
    const pointerLockChanged=()=>{
      const owned=!!canvas&&document.pointerLockElement===canvas;
      if(lockOwned&&!owned){
        lockLostAt=performance.now();
        setPause(true);
      }
      lockOwned=owned;
    };
    document.addEventListener('keydown', keyboardPause, true);
    document.addEventListener('pointerlockchange', pointerLockChanged);
    node.addEventListener('webglcontextlost', loseContext, true);
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    document.addEventListener('visibilitychange', visibility);
    const timer = window.setInterval(save, 5_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('keydown', keyboardPause, true);
      document.removeEventListener('pointerlockchange', pointerLockChanged);
      node.removeEventListener('webglcontextlost', loseContext, true);
      runtime.current?.dispose();
      runtime.current = null;
    };
  }, [initial,hero]);
  useEffect(() => {
    if (status === 'ready' && !paused) host.current?.querySelector('canvas')?.focus({preventScroll: true});
    else if (status === 'unavailable') failureBack.current?.focus();
  }, [status,paused]);

  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const timer = window.setTimeout(() => setSaveStatus(null), 2600);
    return () => window.clearTimeout(timer);
  }, [saveStatus]);

  const movement = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stick.current !== e.pointerId) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const r = bounds.width * .36;
    let x = (e.clientX - bounds.x - bounds.width / 2) / r;
    let y = (e.clientY - bounds.y - bounds.height / 2) / r;
    const amount = Math.hypot(x, y);
    if (amount > 1) { x /= amount; y /= amount; }
    setKnob({x:x*r, y:y*r});
    const speed = Math.max(0, (Math.min(1,amount)-.12)/.88);
    runtime.current?.setMove(amount ? x/Math.hypot(x,y)*speed : 0, amount ? -y/Math.hypot(x,y)*speed : 0);
  };
  const endMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (stick.current !== e.pointerId) return;
    stick.current = null;
    setKnob({x:0,y:0});
    runtime.current?.setMove(0,0);
  };
  const endSwipe = (e: ReactPointerEvent<HTMLDivElement>) => { if (swipe.current?.id === e.pointerId) swipe.current = null; };
  const endSprint = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (sprint.current !== e.pointerId) return;
    sprint.current = null;
    runtime.current?.setSprint(false);
  };
  const returnToTitle = () => { release(); save(); onExit(); };
  const place = {
    village: L('石畳の村','Stoneway village','いしだたみの むら'), woods: L('こだまの森','Echo woods','こだまの もり'),
    ridge: L('風渡りの稜線','Windpass ridge','かぜわたりの おね'), ruin: L('古い遺跡','Ancient ruins','ふるい いせき'),
    field: L('はじまりの野','Firstlight fields','はじまりの のはら'),
  };
  const phaseNames={
    dawn:L('朝','Dawn','あさ'),day:L('昼','Day','ひる'),dusk:L('夕','Dusk','ゆうがた'),night:L('夜','Night','よる'),
  };
  const weatherNames={
    clear:L('晴れ','Clear','はれ'),cloudy:L('曇り','Cloudy','くもり'),mist:L('薄霧','Mist','うすぎり'),
  };
  const view = snapshot?.view === 'first' ? L('一人称','First person','じぶんの め') : L('三人称','Third person','うしろから');
  const back = L('タイトルへ戻る','Return to title','タイトルへ もどる');
  const controls = L('WASD：移動　マウスをドラッグ：視点　Shift：ダッシュ　Space：ジャンプ　F：視点切替　Esc：一時停止',
    'WASD: Move · Drag: Look · Shift: Sprint · Space: Jump · F: Switch view · Esc: Pause',
    'WASD：いどう　マウスをドラッグ：しせん　Shift：ダッシュ　Space：ジャンプ　F：してんきりかえ　Esc：いちじていし');
  return <section className="gf-screen gf-player" data-fantasia-field="" data-fantasia-hero={hero} data-fantasia-paused={String(paused)} data-fantasia-view={snapshot?.view} aria-label={L('Gakurodiaの探索','Gakurodia exploration','Gakurodiaの たんけん')}>
    <div ref={playLayer} className="gf-play-layer" inert={paused}>
    <div ref={host} className="gf-world" />
    {status === 'loading' && <p className="gf-loading" role="status">{L('世界を開いています…','Opening the world…','せかいを ひらいています…')}</p>}
    {status === 'unavailable' && <div className="gf-failure">
      <h2>{L('3D画面を開けませんでした','3D could not start','3Dがめんを ひらけませんでした')}</h2>
      <p>{L('このブラウザでは3D描画を利用できません。ブラウザを開き直すか、別の端末でお試しください。',
        '3D graphics are unavailable in this browser. Reopen the browser or try another device.',
        'このブラウザでは3Dがつかえません。ブラウザをひらきなおすか、べつのたんまつでためしてください。')}</p>
      <button type="button" ref={failureBack} data-fantasia-exit="" onClick={onExit}>{back}</button>
    </div>}
    {status === 'ready' && <>
      <header className="gf-hud"><div className="gf-location"><strong>{snapshot ? place[snapshot.location] : ''}</strong><small>{view}</small>
        {snapshot && <div className="gf-world-clock" data-fantasia-clock="" aria-label={L('ゲーム内時刻と天気','In-game time and weather','ゲームの じかんと てんき')}>
          <time dateTime={fantasiaClockText(snapshot.worldMinute)}>{fantasiaClockText(snapshot.worldMinute)}</time>
          <span>{phaseNames[snapshot.phase]} · {weatherNames[snapshot.weather]}</span>
        </div>}
        </div>
        <div className="gf-hud-actions"><button type="button" onClick={e => {
          setSaveStatus(save() ? 'saved' : 'failed');
          if (e.detail > 0 && matchMedia('(pointer:fine)').matches) host.current?.querySelector('canvas')?.focus({preventScroll:true});
        }}>{L('保存','Save','ほぞん')}</button>
        <button type="button" onClick={()=>setPause(true)}>{L('一時停止','Pause','いちじていし')}</button>
        <button type="button" data-fantasia-exit="" onClick={returnToTitle}>{back}</button></div>
      </header>
      {saveStatus && <p className="gf-notice" role="status">{saveStatus === 'saved' ?
        L('この端末に保存しました','Saved on this device','このたんまつに ほぞんしました') :
        L('保存できません。この端末の保存設定を確認してください。','Could not save. Check this device’s storage settings.','ほぞんできません。たんまつの ほぞんせっていを たしかめてください。')}</p>}
      <p className="gf-keyboard">{controls}</p>
      <div className="gf-touch">
        <div className="gf-look" aria-hidden="true" onPointerDown={e => {
          if (swipe.current || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          swipe.current = {id:e.pointerId,x:e.clientX,y:e.clientY};
        }} onPointerMove={e => {
          const p = swipe.current;
          if (!p || p.id !== e.pointerId) return;
          runtime.current?.look(e.clientX-p.x,e.clientY-p.y,'touch');
          p.x=e.clientX; p.y=e.clientY;
        }} onPointerUp={endSwipe} onPointerCancel={endSwipe} onLostPointerCapture={endSwipe}>
          <span>{L('ここをスワイプして見回す','Swipe here to look','ここをなぞって みまわす')}</span>
        </div>
        <div className="gf-stick" aria-hidden="true" onPointerDown={e => {
          if (stick.current !== null || e.button !== 0) return;
          stick.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          movement(e);
        }} onPointerMove={movement} onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}>
          <span className="gf-knob" style={{transform:`translate(${knob.x}px,${knob.y}px)`}} />
        </div>
        <div className="gf-actionpad">
          <button type="button" onPointerDown={e => {
            if (sprint.current !== null || e.button !== 0) return;
            sprint.current=e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            runtime.current?.setSprint(true);
          }} onPointerUp={endSprint} onPointerCancel={endSprint} onLostPointerCapture={endSprint}>{L('ダッシュ','Sprint','ダッシュ')}</button>
          <button type="button" onClick={() => runtime.current?.jump()}>{L('ジャンプ','Jump','ジャンプ')}</button>
          <button type="button" onClick={() => runtime.current?.toggleView()}>{L('視点切替','Switch view','してんきりかえ')}</button>
        </div>
      </div>
    </>}
    </div>
    {status === 'ready' && paused && <FantasiaPauseMenu languageMode={languageMode} settings={settings}
      onChange={updateControls} onResume={()=>setPause(false)} saved={settingsSaved} />}
  </section>;
}

export default function GakuroFantasia({languageMode, onBack}: {languageMode: LanguageMode; onBack: () => void}) {
  const L = choose(languageMode);
  const [previous, setPrevious] = useState(readFantasiaSave);
  const [session, setSession] = useState<{save: FantasiaSave | null; hero: FantasiaHero} | null>(null);
  const [hero, setHero] = useState<FantasiaHero>('traveler');
  const [confirm, setConfirm] = useState(false);
  const [training, setTraining] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirm) cancel.current?.focus();
    else if (!session&&!training) start.current?.focus();
  }, [confirm,session,training]);
  if (training) return <Suspense fallback={<section className="gf-screen gf-title"><p role="status">{L('訓練場を開いています…','Opening training…','くんれんじょうを ひらいています…')}</p><button type="button" onClick={()=>setTraining(false)}>{L('タイトルへ戻る','Return to title','タイトルへ もどる')}</button></section>}>
    <Training languageMode={languageMode} onExit={()=>setTraining(false)} />
  </Suspense>;
  if (session) return <Player languageMode={languageMode} initial={session.save} hero={session.hero} onExit={() => {
    setPrevious(readFantasiaSave()); setSession(null);
  }} />;
  const begin = () => { setConfirm(false); setSession({save:null,hero}); };
  return <section className="gf-screen gf-title" data-fantasia-title="">
    <img className="gf-title-art" data-gakurodia-title-art="" src={titleArt} alt="" aria-hidden="true" decoding="async" fetchPriority="high" onError={e => { e.currentTarget.hidden = true; }} />
    <div className="gf-title-content">
      <span className="gf-kicker">{L('開発中 / 操作テスト','Development / controls preview','かいはつちゅう / そうさテスト')}</span>
      <h1>Gakurodia</h1>
      <p className="gf-title-subtitle">{L('古竜と忘れられた大陸','The Ancient Dragon and the Forgotten Continent','こりゅうと わすれられた たいりく')}</p>
      <p>{L('村を出て、森と稜線の先へ。','Beyond the village, woods and mountains await.','むらをでて、もりと やまの むこうへ。')}</p>
      {confirm ? <div className="gf-title-menu">
        <p role="alert">{L('はじめから遊ぶと、この端末に保存した位置が上書きされます。',
          'Starting over replaces your saved position on this device.','はじめから あそぶと、このたんまつに ほぞんした ばしょが うわがきされます。')}</p>
        <button type="button" ref={cancel} onClick={() => setConfirm(false)}>{L('キャンセル','Cancel','やめる')}</button>
        <button type="button" onClick={begin}>{L('新しく始める','Start over','あたらしく はじめる')}</button>
      </div> : <div className="gf-title-menu">
        <button type="button" ref={start} data-fantasia-start="" onClick={() => previous ? setConfirm(true) : begin()}>{L('はじめから','New game','はじめから')}</button>
        <button type="button" disabled={!previous} data-fantasia-continue="" onClick={() => previous && setSession({save:previous,hero:normalizeFantasiaHero(previous.hero)})}>{L('続きから','Continue','つづきから')}</button>
        <details className="gf-hero-menu">
          <summary>{L('主人公を選ぶ','Choose a hero','しゅじんこうを えらぶ')}</summary>
          <fieldset>
            <legend>{L('新しい冒険の主人公','Hero for a new game','あたらしい ぼうけんの しゅじんこう')}</legend>
            {FANTASIA_HEROES.map(option => <label key={option.id}>
              <input type="radio" name="gakurodia-hero" value={option.id} checked={hero === option.id}
                onChange={() => setHero(option.id)} />{L(option.name[0],option.name[1],option.name[2])}
            </label>)}
          </fieldset>
        </details>
        <button type="button" data-fantasia-open-training="" onClick={()=>setTraining(true)}>{L('訓練','Training','くんれん')}</button>
        <button type="button" onClick={onBack}>{L('戻る','Back','もどる')}</button>
      </div>}
    </div>
  </section>;
}
