import type {CSSProperties, PointerEvent} from 'react';
import {noteSlotKey} from './noteGrid';
import {locateMeterStep,type MeterTimeline} from './meter';
import {MAX_NOTE_LENGTH,MIN_NOTE_LENGTH,type Note} from './project';
export type LengthGesture={pointerId:number;note:Note;x:number;stepWidth:number;layout:string};
export const lengthNoteKey=noteSlotKey;
type Props={
  windowStart:number;count:number;layout:'full'|'half';notes:Note[];
  rowByPitch:Map<number,number>;labelsByPitch:Map<number,string>;totalSteps:number;timing:MeterTimeline;
  draft:{key:string;length:number;layout:string}|null;locked:boolean;L:(ja:string,en:string,hi:string)=>string;
  onDown:(e:PointerEvent<HTMLSpanElement>,n:Note,layout:string)=>void;
  onMove:(e:PointerEvent<HTMLSpanElement>)=>void;
  onEnd:(e:PointerEvent<HTMLSpanElement>,cancel?:boolean)=>void;
  onCommit:(n:Note,length:number)=>void;
};

export default function NoteLengthOverlay({windowStart,count,layout,notes,rowByPitch,labelsByPitch,totalSteps,timing,draft,locked,L,onDown,onMove,onEnd,onCommit}:Props) {
  return notes.map(note=>{
    const row=rowByPitch.get(note.pitch);
    if(row===undefined)return null;
    const key=lengthNoteKey(note), resizing=draft?.key===key&&draft.layout===layout;
    const length=draft?.key===key?draft.length:note.length??1;
    const start=Math.max(0,note.step-windowStart);
    const end=Math.min(count,Math.max(resizing?start+.25:0,note.step+length-windowStart));
    if(end<=start||start>=count)return null;
    // Absolute placement keeps blocks out of the flow of step buttons.
    const span=Math.ceil(end)-start;
    const style={gridRow:`${row+2} / span 1`,gridColumn:`${start+2} / span ${span}`,'--ms-note-fill':(end-start)/span} as CSSProperties;
    const max=Math.min(MAX_NOTE_LENGTH,totalSteps-note.step);
    const at=locateMeterStep(timing,note.step);
    const name=`${labelsByPitch.get(note.pitch)} ${(at?.bar??0)+1}:${(at?.stepInBar??0)+1}`;
    return <div key={key} className="ms-note-block" data-length-layout={layout} data-note-key={key} data-note-length={length} data-resizing={resizing||undefined} style={style}>
      <i aria-hidden="true"/>
      {(resizing||note.step+length<=windowStart+count)&&<span className="ms-note-end" role="slider" tabIndex={locked?-1:0}
        aria-disabled={locked||undefined} aria-label={L('音の長さ：','Note length: ','おとの ながさ：')+name}
        aria-valuenow={length} aria-valuemin={MIN_NOTE_LENGTH} aria-valuemax={max}
        aria-valuetext={L(`${length}マス`,`${length} steps`,`${length}マス`)}
        onPointerDown={e=>onDown(e,note,layout)} onPointerMove={onMove} onPointerUp={e=>onEnd(e)}
        onPointerCancel={e=>onEnd(e,true)} onLostPointerCapture={e=>onEnd(e,true)}
        onKeyDown={e=>{
          if(locked)return;
          const next=e.key==='ArrowLeft'||e.key==='ArrowDown'?length-.25:e.key==='ArrowRight'||e.key==='ArrowUp'?length+.25:
            e.key==='Home'?MIN_NOTE_LENGTH:e.key==='End'?max:null;
          if(next===null)return;
          e.preventDefault();e.stopPropagation();onCommit(note,next);
        }}/>}
    </div>;
  });
}
