import { useEffect, useRef, useState } from 'react';
import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import type { State } from '../originals/model';
import { S } from './physics';
import { MAX_TRACE_POINTS, rocketTrace, TRACE_HEIGHT, TRACE_WIDTH, traceAdvance, traceStart, type TraceFailure, type TracePoint } from './rocketTrace';
import type { ActionSpec } from './types';
import './rocket-trace.css';

const keyDelta:Record<string,TracePoint>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}};
type Active={source:number|'key';points:TracePoint[];next:number};
type Message=TraceFailure|'ready'|'tracing'|'lift'|'canceled'|'complete';
export function RocketTraceBoard({spec,state,mode,enabled,onSubmit}:{
  spec:ActionSpec;state:State;mode:LanguageMode;enabled:boolean;onSubmit:(points:readonly TracePoint[])=>void;
}){
  const c=rocketTrace(spec.tier??0,state[S.SEED]);
  const [message,setMessage]=useState<Message>('ready');
  const [view,setView]=useState<{points:readonly TracePoint[];next:number}>({points:[],next:0});
  const surface=useRef<HTMLDivElement>(null), active=useRef<Active|null>(null);
  const l=(ja:string,en:string,hira:string)=>gameText(mode,[ja,en,hira]);
  function cancel(note:Message='canceled'){
    if(!active.current)return;
    active.current=null;setView({points:[],next:0});setMessage(note);
  }
  useEffect(()=>{if(!enabled)cancel();},[enabled]);
  useEffect(()=>{
    const clear=()=>cancel();
    window.addEventListener('blur',clear);
    return ()=>window.removeEventListener('blur',clear);
  },[]);
  const coords=(x:number,y:number)=>{
    const rect=surface.current!.getBoundingClientRect();
    return {x:(x-rect.left)/rect.width*TRACE_WIDTH,y:(y-rect.top)/rect.height*TRACE_HEIGHT};
  };
  function begin(source:Active['source'],p:TracePoint){
    if(active.current||!enabled)return false;
    const start=traceStart(c,p);
    if(start.error){setMessage(start.error);return false;}
    active.current={source,points:[p],next:start.next};
    setView({points:[p],next:1});setMessage('tracing');return true;
  }
  function move(p:TracePoint){
    const a=active.current;if(!enabled||!a)return;
    if(a.points.length>=MAX_TRACE_POINTS){cancel('limit');return;}
    const last=a.points[a.points.length-1];
    if(p.x===last.x&&p.y===last.y)return;
    const next=traceAdvance(c,{next:a.next},last,p);
    if(next.error){cancel(next.error);return;}
    a.points.push(p);a.next=next.next;
    setView({points:[...a.points],next:a.next});
    if(a.next===c.gates.length){
      active.current=null;setMessage('complete');onSubmit(a.points);
    }
  }
  const labels:Record<Message,string>={
    ready:l('★からなぞる／キーボードは Enter → 矢印','Trace from ★ / Keyboard: Enter → arrows','★から なぞる／キーは Enter → やじるし'),
    tracing:c.difficulty===2?l('番号順に進み、×枠は避ける','Follow the numbers and avoid × zones','ばんごうじゅん。×の わくは よける'):l('番号順に、指を離さずつなぐ','Connect the numbers in order without lifting','ばんごうじゅんに、ゆびを はなさず つなぐ'),
    outside:l('枠から外れた。★からやり直そう','Left the board. Restart at ★','わくから はずれた。★から やりなおそう'),
    order:l('順番が違う。★からやり直そう','Wrong order. Restart at ★','じゅんばんが ちがう。★から やりなおそう'),
    wall:l('×枠に触れた。★から回り道を','Touched an × zone. Take a detour from ★','×に ふれた。★から まわりみちを'),
    start:l('始める位置は★','Start at ★','★から はじめよう'),
    limit:l('長すぎる。★からやり直そう','Trace too long. Restart at ★','ながすぎる。★から やりなおそう'),
    lift:l('途中で離した。★からやり直そう','Lifted early. Restart at ★','とちゅうで はなした。★から やりなおそう'),
    canceled:l('取り消し。★からやり直せる','Canceled. Restart at ★','とりけし。★から やりなおせる'),
    complete:l('航跡がつながった！','Trail complete!','こうせきが つながった！'),
  };
  const sequence=c.gates.length;
  const pointString=(points:readonly TracePoint[])=>points.map(p=>`${p.x},${p.y}`).join(' ');
  return <div className="asr-trace-board" data-trace-message={message} data-trace-next={view.next}>
    <output role="status" aria-live="polite">{labels[message]}</output>
    <div className="asr-trace-surface" tabIndex={enabled?0:-1} ref={surface}
      aria-label={l('ロケットの航跡。Enterで開始、矢印で進む','Rocket trail. Enter starts, arrows move','ロケットの こうせき。Enterで はじめて、やじるしで すすむ')}
      onBlur={()=>cancel()}
      onKeyDown={ev=>{
        const d=keyDelta[ev.key];
        if(!d&&!['Enter',' ','Escape'].includes(ev.key))return;
        if(ev.key==='Escape'&&!active.current)return;
        ev.preventDefault();ev.stopPropagation();if(ev.repeat)return;
        if(ev.key==='Escape'){cancel();return;}
        if(ev.key==='Enter'||ev.key===' '){if(active.current?.source==='key')cancel('lift');else begin('key',c.gates[0]);return;}
        const a=active.current;if(!d||a?.source!=='key')return;
        const p=a.points[a.points.length-1];move({x:p.x+d.x,y:p.y+d.y});
      }}
      onPointerDown={ev=>{
        if(ev.button!==0||!enabled||active.current)return;
        ev.preventDefault();
        if(begin(ev.pointerId,coords(ev.clientX,ev.clientY)))ev.currentTarget.setPointerCapture(ev.pointerId);
      }}
      onPointerMove={ev=>{
        if(active.current?.source!==ev.pointerId)return;
        const events=ev.nativeEvent.getCoalescedEvents?.()??[];
        for(const e of events)move(coords(e.clientX,e.clientY));
        move(coords(ev.clientX,ev.clientY));
      }}
      onPointerUp={ev=>{
        if(active.current?.source!==ev.pointerId)return;
        move(coords(ev.clientX,ev.clientY));
        if(active.current?.source===ev.pointerId)cancel('lift');
      }}
      onPointerCancel={ev=>{if(active.current?.source===ev.pointerId)cancel();}}
      onLostPointerCapture={ev=>{if(active.current?.source===ev.pointerId)cancel();}}>
      <svg viewBox={`0 0 ${TRACE_WIDTH} ${TRACE_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <defs><pattern id="rush-trace-grid" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" /></pattern></defs>
        <rect width={TRACE_WIDTH} height={TRACE_HEIGHT} fill="url(#rush-trace-grid)"/>
        {c.difficulty===0&&<polyline className="asr-trace-guide" points={pointString(c.gates)}/>}
        {c.walls.map(w=><g key={w.x} className="asr-trace-wall"><rect x={w.x} y={w.y} width="1" height="1"/>
          <text x={w.x+.5} y={w.y+.53}>×</text></g>)}
        {view.points.length>1&&<polyline className="asr-trace-line" points={pointString(view.points)}/>}
        {c.gates.map((g,i)=><g key={i} data-trace-gate={i} data-visited={view.next>i} className="asr-trace-gate">
          <circle cx={g.x} cy={g.y} r=".31"/><text x={g.x} y={g.y+.025}>{i===0?'★':i===sequence-1?'⚑':i}</text></g>)}
      </svg>
    </div>
  </div>;
}
