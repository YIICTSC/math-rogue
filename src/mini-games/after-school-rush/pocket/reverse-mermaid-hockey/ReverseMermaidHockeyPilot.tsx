import { focusPocketCabinet } from '../focusPocketCabinet';
import { useEffect,useRef,useState,type KeyboardEvent,type PointerEvent,type ReactNode } from 'react';
import type { LanguageMode } from '../../../../types';
import { gameText } from '../../copy';
import { PocketDeviceFrame } from '../../../arduboy/PocketDeviceFrame';
import { HockeyPhase,loadHockey,readHockey,type HockeyCore,type HockeyPalette } from './hockeyCore';
import { renderHockey } from './hockeyVisual';
import './reverseMermaidHockey.css';

const strings={
  name:['リバースマーメイドホッケー','Reverse Mermaid Hockey','リバースマーメイドホッケー'],
  edition:['学ロ・四隅リンク','Learning Rogue: Four-Corner Rink','がくロ・よすみ リンク'],
  load:['リンクを準備中…','Preparing the rink…','リンクを じゅんびちゅう…'],
  failed:['リンクを読み込めませんでした。','The rink could not be loaded.','リンクが よみこめませんでした。'],
  retry:['再読み込み','Reload','よみなおす'],
  cover:['AかBで入場。上下左右で移動し、パックを相手の右の角へ。','A or B to enter. Move in four directions and aim for the two right corners.','Aか Bで にゅうじょう。うごいて パックを みぎの かどへ。'],
  courts:['左右でコートを選び、Aで開始。','Left / right selects a court. A starts.','さゆうで コートを えらび、Aで はじめる。'],
  serve:['Bでサーブ。相手側の右の角に入れると得点。','B to serve. Score in either of the two right corners.','Bで サーブ。みぎの かどに いれて とくてん。'],
  play:['上下左右で移動。パックを押し返して右の角へ。','Move in four directions. Redirect the puck into a right corner.','じゅうじキーで うごく。パックを おしかえして みぎの かどへ。'],
  charge:['チャージ満タン。パックが間近で下半分にある時、Bでパワーショット。','Full charge. When the puck is close to your lower half, B fires a power shot.','まんタン！ パックが ちかくで したはんぶんに きたら、Bで パワーショット。'],
  paused:['Aで再開、Bでコート選択へ。','A resumes. B returns to court selection.','Aで さいかい、Bで コートを えらぶ。'],
  won:['勝利！ Aで次へ、Bでコート選択へ。','You won! A continues; B returns to court selection.','かち！ Aで つぎ、Bで コートを えらぶ。'],
  lost:['負け。Bで再戦、Aでコート選択へ。','You lost. B retries; A returns to court selection.','まけ。Bで さいせん、Aで コートを えらぶ。'],
  trialWin:['ゴール！','Goal!','ゴール！'],
  trialLoss:['ゴールできなかった！','No goal this time!','ゴールできなかった！'],
  ending:['4つのコートをすべてクリア！ AかBでコート選択へ。','All four courts cleared! A or B returns to court selection.','4つの コートを ぜんぶ クリア！ Aか Bで コートを えらぶ。'],
  display:['左右の四隅にゴールがあるホッケーリンク','Hockey rink with four corner goals','よすみに ゴールが ある ホッケーリンク'],
  copyright:['原作','Based on','げんさく'],
  source:['出典','Source notice','しゅってん'],
  upstream:['原作コード','Original source','げんさく コード'],
  back:['戻る','Back','もどる'],
  left:['左','Left','ひだり'],right:['右','Right','みぎ'],up:['上','Up','うえ'],down:['下','Down','した'],
} as const;
const courts=[
 ['潮だまりコート','Tidepool Court','しおだまり コート'],
 ['月明かりコート','Moonlight Court','つきあかり コート'],
 ['珊瑚コート','Coral Court','さんご コート'],
 ['深海コート','Abyss Court','しんかい コート'],
] as const;
const original='https://github.com/T-arg/ID-31-RMH/blob/300c97fcbd1a7b34eff0977fb3ebb39f4a6bcd44/RMH_AB/playfield.h';
const storage='learning-rogue:reverse-mermaid-hockey:v1';
const asset=(name:string)=>new URL('arcade/reverse-mermaid-hockey/'+name,new URL(import.meta.env.BASE_URL,document.baseURI)).href;
const L=1,R=2,U=4,D=8,A=16,B=32;
const keys:Readonly<Record<string,number>>={ArrowLeft:L,ArrowRight:R,ArrowUp:U,ArrowDown:D,a:L,d:R,w:U,s:D,z:A,x:B,Enter:A};
const padMask=()=>{
  try{
    for(const p of navigator.getGamepads?.()??[]){
      if(!p?.connected)continue;
      return (p.buttons[14]?.pressed||(p.axes[0]??0)<-.25?L:0)|(p.buttons[15]?.pressed||(p.axes[0]??0)>.25?R:0)|
      (p.buttons[12]?.pressed||(p.axes[1]??0)<-.25?U:0)|(p.buttons[13]?.pressed||(p.axes[1]??0)>.25?D:0)|
      (p.buttons[0]?.pressed?A:0)|(p.buttons[1]?.pressed?B:0);
    }
  }catch{/* Unsupported gamepad API. */}
  return 0;
};
export type HockeySlots={lcd:ReactNode;directions:readonly [ReactNode,ReactNode,ReactNode,ReactNode];actions:ReactNode;menu?:ReactNode;native:true;compact:boolean};
type Props={
  languageMode?:LanguageMode;palette?:HockeyPalette;embedded?:boolean;untimedTrial?:boolean;paused?:boolean;coreUrl?:string;
  renderDevice?:(slots:HockeySlots)=>ReactNode;onBack?:()=>void;onPlayable?:()=>void;onTrialEnd?:(won:boolean)=>void;
  onScore?:(score:number)=>void;onLoadError?:()=>void;
};
type Page='cover'|'courts'|'match'|'ending';
type View={page:Page;phase:number;court:number;unlocked:number;charge:number;delay:number};
const initial:View={page:'cover',phase:0,court:0,unlocked:1,charge:0,delay:0};
export function ReverseMermaidHockeyPilot({languageMode='JAPANESE',palette='original',embedded=false,untimedTrial=false,paused=false,coreUrl,renderDevice,onBack,onPlayable,onTrialEnd,onScore,onLoadError}:Props){
  const trial=embedded&&!!onTrialEnd, scene=useRef<HTMLElement>(null), canvas=useRef<HTMLCanvasElement>(null);
  const held=useRef(new Map<string,number>()), pulse=useRef(0), ending=useRef(false), active=useRef(false);
  const recent=useRef({mask:0,time:-1000});
  const [view,publish]=useState<View>(initial),[loading,setLoading]=useState(true),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
  const live=useRef({languageMode,palette,paused,onPlayable,onTrialEnd,onScore,onLoadError});
  live.current={languageMode,palette,paused,onPlayable,onTrialEnd,onScore,onLoadError};
  const clear=()=>{held.current.clear();pulse.current=0;};
  const press=(id:string,mask:number)=>{
    if(!active.current||live.current.paused||ending.current)return;
    held.current.set(id,mask);pulse.current|=mask;
  };
  useEffect(()=>{
    const stop=new AbortController();let raf=0,last=0,budget=0,prev=0,neutralPad=false,reported=false,snapshot='',lastImage='';
    let page:Page=trial?'match':'cover', selected=0, unlocked=1;
    active.current=false;ending.current=false;clear();setLoading(true);setFailed(false);publish(initial);
    const resetInput=()=>{clear();last=budget=0;neutralPad=true;};
    const newMatch=(c:HockeyCore)=>{
      c.rh_start(selected,trial?(untimedTrial?2:1):0,3);
      // The UI consumes the start press; a new B press serves.
      page='match';
    };
    const blur=()=>{resetInput();};
    document.addEventListener('visibilitychange',blur);
    window.addEventListener('blur',blur);
    const frame=(c:HockeyCore,ms:number)=>{
      if(stop.signal.aborted)return;
      if(document.hidden){resetInput();raf=requestAnimationFrame(t=>frame(c,t));return;}
      const props=live.current;
      if(props.paused){resetInput();prev=0;}
      else if(last&&!ending.current)budget+=Math.min(ms-last,65);
      last=ms;
      while(budget>=1000/60&&!ending.current){
        budget-=1000/60;
        let mask=pulse.current; pulse.current=0;held.current.forEach(bit=>{mask|=bit;});
        const pad=padMask();if(!pad)neutralPad=false;if(!neutralPad)mask|=pad;
        const edge=mask&~prev;prev=mask;
        if(page==='cover'){
          if(edge&(A|B))page='courts';
        } else if(page==='courts'){
          if(edge&L)selected=Math.max(0,selected-1);
          if(edge&R)selected=Math.min(unlocked-1,3,selected+1);
          if(edge&A)newMatch(c);
          else if(edge&B)page='cover';
        } else if(page==='ending'){
          if(edge&(A|B))page='courts';
        } else {
          const before=c.rh_get(2);
          if(!trial&&before===HockeyPhase.Clear){
            if(edge&A){if(selected===3)page='ending';else{selected++;newMatch(c);}}
            else if(edge&B)page='courts';
          } else if(!trial&&before===HockeyPhase.Loss){
            if(edge&B)newMatch(c);
            else if(edge&A)page='courts';
          } else if(!trial&&before===HockeyPhase.Paused&&(edge&B)){
            page='courts';
          } else {
            // Edge-trigger B/A must not leak across a screen transition, but held directions remain live.
            c.rh_step((mask&15)|(edge&(A|B)));
            const phase=c.rh_get(2);
            if(phase===HockeyPhase.Play&&!reported){reported=true;props.onPlayable?.();}
            if(phase===HockeyPhase.Clear||phase===HockeyPhase.Loss){
              if(trial){
                ending.current=true;
                if(phase===HockeyPhase.Clear)props.onScore?.(c.rh_get(11));
                props.onTrialEnd?.(phase===HockeyPhase.Clear);
              }else if(phase===HockeyPhase.Clear){
                props.onScore?.(selected+1);
                const next=Math.max(unlocked,selected+2);
                if(next!==unlocked){unlocked=next;try{localStorage.setItem(storage,String(next));}catch{/* Storage can be disabled. */}}
              }
            }
          }
        }
      }
      const s=page==='match'?readHockey(c):undefined;
      const v:View={page,phase:s?.phase??0,court:selected,unlocked,charge:s?.charge??0,delay:s?.delay??0};
      const key=[v.page,v.phase,v.court,v.unlocked,v.charge,!!v.delay].join('|');
      if(snapshot!==key){snapshot=key;publish(v);}
      if(scene.current){
        const fields={page,phase:v.phase,court:selected,unlocked,px:s?.paddleX,py:s?.paddleY,x:s?.x,y:s?.y,goals:s?.score,rival:s?.rival,ticks:s?.ticks,delay:s?.delay};
        for(const [k,value] of Object.entries(fields)){
          const name='data-hockey-'+k;
          if(value===undefined)scene.current.removeAttribute(name);
          else if(scene.current.getAttribute(name)!==String(value))scene.current.setAttribute(name,String(value));
        }
      }
      const p=[key,props.languageMode,props.palette,s?.ticks,s?.x,s?.y,s?.goal].join('|');
      if(p!==lastImage){
        const ctx=canvas.current?.getContext('2d');
        if(ctx){renderHockey(ctx,page,s,props.palette,props.languageMode!=='ENGLISH',selected,unlocked);lastImage=p;}
      }
      raf=requestAnimationFrame(t=>frame(c,t));
    };
    void loadHockey(coreUrl??asset('core.wasm'),stop.signal).then(c=>{
      if(stop.signal.aborted)return;
      if(!trial)try{
        const sent=Number(localStorage.getItem(storage));if(Number.isInteger(sent)&&sent>=1&&sent<=5)unlocked=sent;
      }catch{/* Storage can be disabled. */}
      if(trial)newMatch(c);
      active.current=true;setLoading(false);
      if(!live.current.paused&&!scene.current?.contains(document.activeElement))focusPocketCabinet(scene.current);
      raf=requestAnimationFrame(t=>frame(c,t));
    }).catch(()=>{
      if(stop.signal.aborted)return;
      setFailed(true);setLoading(false);live.current.onLoadError?.();
    });
    return()=>{stop.abort();cancelAnimationFrame(raf);active.current=false;clear(); document.removeEventListener('visibilitychange',blur);window.removeEventListener('blur',blur);};
  },[coreUrl,trial,untimedTrial,attempt]);

  const keyboard=(e:KeyboardEvent<HTMLElement>,down:boolean)=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||(e.key==='Enter'&&e.target instanceof HTMLButtonElement))return;
    const mask=keys[e.key.length===1?e.key.toLowerCase():e.key];if(!mask)return;
    e.preventDefault();
    if(down){if(!e.repeat)press(e.code,mask);}else held.current.delete(e.code);
  };
  const touch=(e:PointerEvent<HTMLButtonElement>,mask:number)=>{
    if(e.button!==0||!active.current||paused||ending.current)return;
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    recent.current={mask,time:performance.now()};press('p'+e.pointerId,mask);
  };
  const words=(tuple:Parameters<typeof gameText>[1])=>gameText(languageMode,tuple);
  const button=(m:number,label:string)=><button key={m} className="arduboy-control" type="button" data-hockey-button={m}
      aria-label={label} disabled={loading||failed||paused} onPointerDown={e=>touch(e,m)}
      onPointerUp={e=>{held.current.delete('p'+e.pointerId);recent.current={mask:m,time:performance.now()};}}
      onPointerCancel={e=>{held.current.delete('p'+e.pointerId);pulse.current&=~m;}}
      onLostPointerCapture={e=>held.current.delete('p'+e.pointerId)}
      onClick={e=>{
        if(!active.current||paused||ending.current||e.detail!==0)return;
        const n=e.nativeEvent as MouseEvent&{pointerType?:string;sourceCapabilities?:{firesTouchEvents?:boolean}};
        if(!n.pointerType&&!n.sourceCapabilities?.firesTouchEvents&&!(recent.current.mask===m&&performance.now()-recent.current.time<350))
          pulse.current|=m;
      }}>{m===A||m===B?label:null}</button>;
  const directions=[button(U,words(strings.up)),button(L,words(strings.left)),button(D,words(strings.down)),button(R,words(strings.right))] as const;
  const actions=[button(A,'A'),button(B,'B')];
  const lcd=<canvas ref={canvas} width={128} height={64} aria-label={words(strings.display)}/>;
  const slots:HockeySlots={lcd,directions,actions,native:true,compact:embedded};
  const caption=failed?strings.failed:loading?strings.load:view.page==='cover'?strings.cover:view.page==='courts'?strings.courts:view.page==='ending'?strings.ending:
    view.phase===HockeyPhase.Clear?(trial?strings.trialWin:strings.won):
    view.phase===HockeyPhase.Loss?(trial?strings.trialLoss:strings.lost):
    view.phase===HockeyPhase.Paused?strings.paused:view.phase===HockeyPhase.Serve?strings.serve:view.charge===20?strings.charge:strings.play;
  const court=view.page==='courts'&&!loading&&!failed?words(courts[view.court]):null;
  return <section ref={scene} tabIndex={0} lang={languageMode==='ENGLISH'?'en':'ja'} className="reverse-mermaid-hockey arduboy-device"
    data-hockey-trial={trial||undefined} aria-label={words(strings.name)} onKeyDown={e=>keyboard(e,true)}
    onKeyUp={e=>keyboard(e,false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
    {!embedded&&<header>{onBack&&<button type="button" onClick={onBack}>{words(strings.back)}</button>}<h1>{words(strings.name)} <small>{words(strings.edition)}</small></h1></header>}
    <figure>{renderDevice?renderDevice(slots):<PocketDeviceFrame {...slots}/>}
      <figcaption aria-live="polite">{court&&<strong>{court} · </strong>}{words(caption)}</figcaption></figure>
    {failed&&<button type="button" onClick={()=>setAttempt(i=>i+1)}>{words(strings.retry)}</button>}
    {!embedded&&<footer>{words(strings.copyright)}{' '}Reverse Mermaid Hockey © TEAM a.r.g. ·{' '}
      <a href={asset('COPYING.txt')} target="_blank" rel="noopener noreferrer">MIT</a>{' · '}
      <a href={original} target="_blank" rel="noopener noreferrer">{words(strings.upstream)}</a>{' · '}
      <a href={asset('SOURCE.txt')} target="_blank" rel="noopener noreferrer">{words(strings.source)}</a>
    </footer>}
  </section>;
}
export default ReverseMermaidHockeyPilot;
