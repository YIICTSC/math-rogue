import React from 'react';
import {Redo2, Undo2} from 'lucide-react';
import './studioHistory.css';

type Props = {
  language:number; canUndo:boolean; canRedo:boolean; disabled?:boolean;
  onUndo:()=>void; onRedo:()=>void;
};
export default function StudioHistoryButtons({language,canUndo,canRedo,disabled,onUndo,onRedo}:Props) {
  const L = (ja:string,en:string,hi:string)=>[ja,en,hi][language] ?? ja;
  const undo=L('元に戻す','Undo','もとに もどす');
  const redo=L('やり直す','Redo','やりなおす');
  return <div className="ms-history" role="group" aria-label={L('編集履歴','Edit history','へんしゅうの りれき')}>
    <button type="button" aria-keyshortcuts="Control+Z Meta+Z" aria-label={undo} title={undo+' (Ctrl/⌘+Z)'}
      disabled={disabled || !canUndo} onClick={onUndo}><Undo2 size={16} aria-hidden="true"/><span>{undo}</span></button>
    <button type="button" aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" aria-label={redo} title={redo+' (Ctrl/⌘+Shift+Z, Ctrl+Y)'}
      disabled={disabled || !canRedo} onClick={onRedo}><Redo2 size={16} aria-hidden="true"/><span>{redo}</span></button>
  </div>;
}
