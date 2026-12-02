import {Clipboard, ClipboardPaste, Copy} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import type {BarBlock} from './barClipboard';
import './barClipboard.css';

type Translate=(ja:string,en:string,hi:string)=>string;
interface Props {
  L:Translate;
  bar:number;
  block:BarBlock|null;
  locked:boolean;
  hasNotes:boolean;
  onCopy:()=>void;
  onPaste:()=>void;
}
export default function BarBlockMenu({L,bar,block,locked,hasNotes,onCopy,onPaste}:Props) {
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
    window.addEventListener('pointerdown',outside);
    return ()=>window.removeEventListener('pointerdown',outside);
  },[open]);
  const label=L('小節のコピー・貼り付け','Copy or paste a bar','しょうせつの コピー・はりつけ');
  const choose=(action:()=>void)=>{setOpen(false);trigger.current?.focus();action();};
  return <div ref={root} className="ms-block-tools" onKeyDown={e=>{
    if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}
  }}>
    <button ref={trigger} type="button" className="ms-icon ms-block-button" title={label} aria-label={label} aria-expanded={open}
      disabled={locked} onClick={()=>setOpen(current=>!current)}><Clipboard size={16} aria-hidden="true"/>{block&&<i aria-hidden="true"/>}</button>
    {open&&<div className="ms-block-popover" role="group" aria-label={label}>
      <strong>{L(`小節 ${bar+1}`,`Bar ${bar+1}`,`しょうせつ ${bar+1}`)}</strong>
      <p>{block ? L(`コピー済み：${block.trackName}・小節 ${block.sourceBar+1}`,`Copied: ${block.trackName}, bar ${block.sourceBar+1}`,`コピーずみ：${block.trackName}・しょうせつ ${block.sourceBar+1}`)
        : L('音が入った小節をコピーできます。','Copy any bar that contains notes.','おとの ある しょうせつを コピーできるよ。')}</p>
      <div className="ms-block-actions">
        <button type="button" disabled={locked||!hasNotes} onClick={()=>choose(onCopy)}><Copy size={15} aria-hidden="true"/>{L('小節をコピー','Copy bar','しょうせつを コピー')}</button>
        <button type="button" disabled={locked||!block} onClick={()=>choose(onPaste)}><ClipboardPaste size={15} aria-hidden="true"/>{L('小節を貼り付け','Paste bar','しょうせつを はりつけ')}</button>
      </div>
    </div>}
  </div>;
}
