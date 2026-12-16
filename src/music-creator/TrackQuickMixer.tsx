import React from 'react';
import {MoveHorizontal,Volume2,VolumeX} from 'lucide-react';
import type {Track} from './project';

export type TrackMixEdit=Partial<Pick<Track,'gain'|'pan'|'muted'>>;
export type MixControl='pan'|'gain';
type Copy=(ja:string,en:string,hi:string)=>string;

export default function TrackQuickMixer({track,label,open,disabled,onOpen,onChange,L}:{
  track:Track; label:string; open?:MixControl; disabled:boolean;
  onOpen:(control:MixControl)=>void; onChange:(mix:TrackMixEdit)=>void;L:Copy;
}) {
  const mute=L('ミュート','Mute','おとを けす'), pan=L('パン','Pan','おとの ひだり・みぎ'), gain=L('音量','Volume','おんりょう');
  const MuteIcon=track.muted?VolumeX:Volume2;
  const trackControl=(name:string)=>label+' · '+name;
  const panelId='ms-quick-mix-'+track.id;
  const panValue=track.pan===0?L('中央','Center','まんなか'):
    (track.pan<0?L('左','Left','ひだり'):L('右','Right','みぎ'))+' '+Math.round(Math.abs(track.pan)*100);
  return <>
    <div className="ms-quick-mix" role="group" aria-label={trackControl(L('ミックス','Mixer','ミックス'))}>
      <button type="button" disabled={disabled} title={mute} aria-label={trackControl(mute)}
        aria-pressed={track.muted} onClick={()=>onChange({muted:!track.muted})}><MuteIcon size={15} aria-hidden="true"/></button>
      <button type="button" disabled={disabled} title={pan} aria-label={trackControl(pan)}
        aria-expanded={open==='pan'} aria-controls={open==='pan'?panelId:undefined} onClick={()=>onOpen('pan')}><MoveHorizontal size={15} aria-hidden="true"/></button>
      <button type="button" disabled={disabled} title={gain} aria-label={trackControl(gain)}
        aria-expanded={open==='gain'} aria-controls={open==='gain'?panelId:undefined} onClick={()=>onOpen('gain')}><Volume2 size={14} aria-hidden="true"/><small aria-hidden="true">{Math.round(track.gain*100)}</small></button>
    </div>
    {open&&<label id={panelId} className="ms-quick-slider" key={open}>
      <span><strong>{open==='pan'?pan:gain}</strong><output aria-hidden="true">{open==='pan'?panValue:Math.round(track.gain*100)+'%'}</output></span>
      <input aria-label={trackControl(open==='pan'?pan:gain)} aria-valuetext={open==='pan'?panValue:Math.round(track.gain*100)+'%'}
        type="range" min={open==='pan'?-1:0} max={1} step={.01} value={track[open]}
        disabled={disabled} onChange={event=>onChange({[open]:event.currentTarget.valueAsNumber})}/>
    </label>}
  </>;
}
