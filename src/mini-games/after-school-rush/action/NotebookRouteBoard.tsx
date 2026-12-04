import { useEffect, useRef, useState } from 'react';
import type { LanguageMode } from '../../../types';
import { gameText } from '../copy';
import type { State } from '../originals/model';
import { edgeGlyph, notebookRoute, ROUTE_START, type Segment } from './notebookRoute';
import { S } from './physics';
import type { ActionSpec } from './types';
import './notebook-route.css';

function Piece({piece}:{piece:Segment}) {
  return <span className="asr-route-piece" aria-hidden="true"><b>{edgeGlyph[piece.from]}</b><i>{piece.low?'▁':'▰'}</i><b>{edgeGlyph[piece.to]}</b></span>;
}

export function NotebookRouteBoard({spec,state,mode,enabled,onDrop}:{
  spec:ActionSpec;state:State;mode:LanguageMode;enabled:boolean;onDrop:(piece:number,slot:number)=>void;
}){
  const root=useRef<HTMLDivElement>(null);
  const held=useRef<{id:number;piece:number}|null>(null);
  const [ghost,setGhost]=useState<{piece:number;x:number;y:number}|null>(null);
  const [select,setSelect]=useState<number|null>(null);
  const slots=useRef<(HTMLButtonElement|null)[]>([]);
  const route=notebookRoute(spec.tier??0,state[S.SEED]);
  const placed=state.slice(ROUTE_START,ROUTE_START+state[S.SCORE]);
  const l=(ja:string,en:string,hira:string)=>gameText(mode,[ja,en,hira]);
  const pieceName=(p:Segment)=>[edgeGlyph[p.from],l('から','to','から'),edgeGlyph[p.to],p.low?l('低い部品','low piece','ひくい ぶひん'):l('高い部品','tall piece','たかい ぶひん')].join(' ');
  const clear=()=>{held.current=null;setGhost(null);setSelect(null);};
  useEffect(()=>{if(!enabled)clear();},[enabled]);
  useEffect(()=>{const blur=()=>clear();window.addEventListener('blur',blur);return ()=>window.removeEventListener('blur',blur);},[]);
  function move(piece:number,x:number,y:number){
    const b=root.current?.getBoundingClientRect();
    if(b)setGhost({piece,x:x-b.x,y:y-b.y});
  }
  const result=state[S.EVENT];
  const note=result===1?l('枠の中に置こう','Drop inside a slot','わくの なかに おこう')
    :result===2?l('左から順に置こう','Fill the slots from left to right','ひだりから じゅんに おこう')
      :result===3?l('つなぎ目の形が違う','The connector shapes do not match','つなぎめの かたちが ちがう')
        :result===4?l('低いアーチには低い部品','Use a low piece under the arch','ひくい アーチには ひくい ぶひん')
          :result===5?l('その部品では出口につながらない','That piece cannot reach the exit','その ぶひんだと でぐちに つながらない')
            :state[S.RESULT]>0?l('ノートが届いた！','Notebook delivered!','ノートが とどいた！')
              :route.difficulty===0?l('枠の見本に合わせよう','Match the silhouettes in the slots','わくの みほんに あわせよう')
                :route.difficulty===1?l('同じ形をつないで出口へ','Connect matching shapes to the exit','おなじ かたちを つないで でぐちへ')
                  :l('真ん中のアーチは低い部品だけ','Only a low piece fits the middle arch','まんなかの アーチは ひくい ぶひんだけ');
  const ghostPart=route.pieces.find(p=>p.id===ghost?.piece);
  return <div ref={root} className="asr-route-build" data-route-tier={route.difficulty} data-route-note={result}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))clear();}}
    onKeyDown={event=>{
      if(event.key==='Escape'&&select!==null){event.preventDefault();event.stopPropagation();clear();}
      if(event.key==='Enter'||event.key===' '){event.stopPropagation();if(event.repeat)event.preventDefault();}
    }}>
    <output role="status" aria-live="polite">{note}</output>
    <div className="asr-route-slots">
      <i aria-label={l('入口','Start','いりぐち')}>{edgeGlyph[route.start]}</i>
      {Array.from({length:route.count},(_,i)=>{
        const part=route.pieces.find(p=>p.id===placed[i]);
        return <button type="button" key={i} ref={el=>{slots.current[i]=el;}} data-route-slot={i} data-filled={!!part}
          data-arch={route.difficulty===2&&i===1||undefined} aria-label={l(`枠 ${i+1}`,`Slot ${i+1}`,`わく ${i+1}`)}
          disabled={!enabled} onClick={ev=>{if(ev.detail===0&&select!==null){onDrop(select,i);setSelect(null);requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>('.asr-route-rack button:not(:disabled)')?.focus());}}}>
          {part?<Piece piece={part}/>:route.difficulty===0?<span className="asr-route-template"><Piece piece={route.pieces[i]}/></span>:
            <span aria-hidden="true">{route.difficulty===2&&i===1?'⌒':'·'}</span>}
        </button>;
      })}
      <i aria-label={l('出口','Exit','でぐち')}>{edgeGlyph[route.finish]}</i>
    </div>
    <div className="asr-route-rack">
      {route.rack.map(piece=><button type="button" key={piece.id} data-route-piece={piece.id} aria-pressed={select===piece.id}
        aria-label={pieceName(piece)} disabled={!enabled||placed.includes(piece.id)}
        onClick={ev=>{if(ev.detail===0&&!held.current){setSelect(piece.id);slots.current[placed.length]?.focus();}}}
        onPointerDown={ev=>{
          if(ev.button!==0||held.current||!enabled)return;
          ev.preventDefault(); setSelect(null);ev.currentTarget.setPointerCapture(ev.pointerId);
          held.current={id:ev.pointerId,piece:piece.id}; move(piece.id,ev.clientX,ev.clientY);
        }}
        onPointerMove={ev=>{if(held.current?.id===ev.pointerId)move(piece.id,ev.clientX,ev.clientY);}}
        onPointerUp={ev=>{
          const active=held.current;if(!enabled||active?.id!==ev.pointerId)return;
          const dst=document.elementFromPoint(ev.clientX,ev.clientY)?.closest<HTMLElement>('[data-route-slot]');
          clear(); onDrop(active.piece,dst&&root.current?.contains(dst)?Number(dst.dataset.routeSlot):-1);
        }}
        onPointerCancel={ev=>{if(held.current?.id===ev.pointerId)clear();}}
        onLostPointerCapture={ev=>{if(held.current?.id===ev.pointerId)clear();}}><Piece piece={piece}/></button>)}
    </div>
    <small>{l('つかんで移動 · キー操作はTab＋Enter','Drag to a slot · Keyboard: Tab + Enter','つかんで いどう · キーは Tab ＋ Enter')}</small>
    {ghost&&ghostPart&&<span className="asr-route-ghost" style={{left:ghost.x,top:ghost.y}}><Piece piece={ghostPart}/></span>}
  </div>;
}
