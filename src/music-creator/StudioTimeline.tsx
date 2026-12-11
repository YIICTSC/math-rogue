import React, {useEffect, useRef, useState, type CSSProperties} from 'react';
import {AudioWaveform, Bell, Drum, Guitar, Mic, Piano, Radio, VolumeX, Headphones, Plus} from 'lucide-react';
import {buildMeterTimeline,locateMeterStep} from './meter';
import {stepSeconds, type Instrument, type MusicProject, type Track} from './project';

import RegionActions from './RegionActions';
import TrackQuickMixer, {type MixControl,type TrackMixEdit} from './TrackQuickMixer';
import {noteOctaveValue,noteSlotKey,PITCH_SEMITONES} from './noteGrid';
import {instrumentFamily,isDrumInstrument} from './instrumentVoices';
export const instrumentIcons = {keys:Piano, mallets:Bell, strings:Guitar, bass:Guitar, winds:Radio, synth:AudioWaveform, drums:Drum, recording:Mic};
type Copy = (ja: string, en: string, hi: string) => string;
interface Props {
  project: MusicProject;
  trackId: string;
  bar: number;
  playStep: number;
  working: boolean;
  L: Copy;
  trackName: (instrument: Instrument) => string;
  chooseTrack: (id: string, nextBar?: number) => void;
  chooseBar: (bar: number) => void;
  applyRegionEdit:(id:string,previous:Track,next:Track)=>boolean;
  regionEditLocked:boolean;
  changeTrackMix: (id:string, mix:TrackMixEdit)=>void;
}

export default function StudioTimeline({project, trackId, bar, playStep, working, L, trackName, chooseTrack, chooseBar, changeTrackMix, applyRegionEdit, regionEditLocked}: Props) {
  const [openMix,setOpenMix]=useState<{id:string; control:MixControl}>();
  const ruler = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!openMix) return;
    document.getElementById('ms-quick-mix-'+openMix.id)?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[openMix]);
  const timing=React.useMemo(()=>buildMeterTimeline(project),[project.bars,project.meter,project.barMeters]);
  const percent=(step:number)=>{
    if(step>=timing.totalSteps)return 100;
    const at=locateMeterStep(timing,Math.max(0,step));
    if(!at)return 0;
    const measure=timing.bars[at.bar];
    return 100*(at.bar+at.stepInBar/(measure.endStep-measure.startStep))/timing.bars.length;
  };
  const playingBar=locateMeterStep(timing,playStep)?.bar??-1;
  const cursor=Math.max(0,Math.min(timing.totalSteps-1,playStep<0?(timing.bars[bar]?.startStep??0):playStep));
  const bars = Array.from({length: project.bars}, (_, i)=>i);
  useEffect(() => {
    if (playingBar < 0) return;
    const scroller = ruler.current?.parentElement;
    const measure = ruler.current?.querySelector<HTMLElement>(`[data-bar="${playingBar}"]`);
    const label = ruler.current?.firstElementChild;
    if (!scroller || !measure || !label) return;
    const left = measure.getBoundingClientRect().left, right = measure.getBoundingClientRect().right;
    if (left < label.getBoundingClientRect().right) scroller.scrollLeft += left - label.getBoundingClientRect().right;
    else if (right > scroller.getBoundingClientRect().right) scroller.scrollLeft += right - scroller.getBoundingClientRect().right;
  }, [playingBar]);
  const playhead = <span aria-hidden="true" className="ms-playhead" data-live={playStep >= 0} style={{left:`calc(${percent(cursor)}% + 1px)`}}/>;
  return <RegionActions project={project} disabled={regionEditLocked} L={L} apply={applyRegionEdit}>
    <div className="ms-lanes-scroll" role="group" aria-label={L('トラックと小節','Tracks and bars','トラックと しょうせつ')}>
    <div className="ms-ruler ms-lane-row" ref={ruler} style={{'--ms-bars':project.bars} as CSSProperties}>
      <span className="ms-lane-label ms-ruler-label">{L('トラック','Tracks','トラック')}</span>
      <div className="ms-measures">
        {bars.map(index=><button type="button" data-bar={index} aria-label={L(`小節 ${index+1}`,`Bar ${index+1}`,`しょうせつ ${index+1}`)}
          aria-pressed={index===bar} disabled={working} key={index} onClick={()=>chooseBar(index)}>{String(index+1).padStart(2,'0')}</button>)}
        {playhead}
      </div>
    </div>
    {project.tracks.map((track,i)=>{
      const family=instrumentFamily(track.instrument), Icon=instrumentIcons[family];
      const drums=isDrumInstrument(track.instrument);
      const noteHeight=(note:Track['notes'][number])=>(PITCH_SEMITONES[note.pitch]??0)+12*noteOctaveValue(note.octave);
      let low=0,high=12;
      if(!drums)for(const note of track.notes){
        if(note.step<0||note.step>=timing.totalSteps)continue;
        const pitch=noteHeight(note);low=Math.min(low,pitch);high=Math.max(high,pitch);
      }
      const scheduledNotes=new Map<number,typeof track.notes>();
      for(const note of track.notes) {
        const index=locateMeterStep(timing,note.step)?.bar;
        if(index===undefined)continue;
        const notes=scheduledNotes.get(index);
        if(notes) notes.push(note); else scheduledNotes.set(index,[note]);
      }
      return <div className="ms-lane-row" data-family={family} data-selected={track.id===trackId}
        data-muted={track.muted} key={track.id} style={{'--ms-bars':project.bars} as CSSProperties}>
        <div className="ms-lane-label ms-track-card">
          <button type="button" className="ms-track-label" aria-pressed={track.id===trackId} disabled={working}
            title={track.name || trackName(track.instrument)} onClick={()=>chooseTrack(track.id)}>
            <Icon size={16} aria-hidden="true"/><span><strong>{track.name || trackName(track.instrument)}</strong>
              <small>{String(i+1).padStart(2,'0')} · {trackName(track.instrument)}</small></span>
            {track.muted?<VolumeX size={13} aria-label={L('消音中','Muted','おとを けしています')}/>:track.solo?<Headphones size={13} aria-label={L('ソロ','Solo','ソロ')}/>:null}
          </button>
          <TrackQuickMixer track={track} label={track.name || trackName(track.instrument)} disabled={working}
            open={openMix?.id===track.id?openMix.control:undefined}
            onOpen={control=>setOpenMix(current=>current?.id===track.id&&current.control===control?undefined:{id:track.id,control})}
            onChange={mix=>changeTrackMix(track.id,mix)} L={L}/>
        </div>
        <div className="ms-lane-strip">
          <div className="ms-measures ms-lane-cells">
            {bars.map(index=>{
              const notes=scheduledNotes.get(index), measure=timing.bars[index];
              const size=measure.endStep-measure.startStep;
              return <button type="button" className={notes?'ms-note-region':undefined} key={index} disabled={working}
                data-region-track={track.id} data-region-bar={index} aria-haspopup={regionEditLocked?undefined:'dialog'}
                title={regionEditLocked?undefined:L('長押しでブロック編集','Press and hold to edit region','ながおしで へんしゅう')}
                aria-label={L(`${track.name} · 小節 ${index+1}`,`${track.name} · bar ${index+1}`,`${track.name} · しょうせつ ${index+1}`)}
                onClick={()=>chooseTrack(track.id,index)}>
                {notes ? <span aria-hidden="true" className="ms-mini-notes">{notes.map(note=><i key={noteSlotKey(note)} data-mini-note={noteSlotKey(note)}
                  style={{left:`${100*(note.step-measure.startStep)/size}%`,bottom:`${(drums?note.pitch*10:70*(noteHeight(note)-low)/(high-low))}%`,width:`${Math.min(24,100*(note.length??1)/size)}%`}}/>)}</span>
                : track.id===trackId&&index===bar ? <Plus size={12} aria-hidden="true"/>:null}
              </button>;
            })}
          </div>
          {track.clips.map((clip,index)=>{
            const left=percent(clip.start*4), width=percent(clip.start*4+(clip.trimEnd-clip.trimStart)/stepSeconds(project.bpm))-left;
            if (left>=100 || width<=0) return null;
            return <button className="ms-audio-region" type="button" disabled={working} key={clip.id}
              data-region-track={track.id} data-region-bar={locateMeterStep(timing,clip.start*4)?.bar??0} data-region-clip={clip.id}
              aria-haspopup={regionEditLocked?undefined:'dialog'} title={regionEditLocked?undefined:L('長押しで録音を編集','Press and hold to edit recording','ながおしで ろくおんを へんしゅう')}
              aria-label={L(`${track.name} · テイク ${index+1}`,`${track.name} · take ${index+1}`,`${track.name} · テイク ${index+1}`)}
              onClick={()=>chooseTrack(track.id,locateMeterStep(timing,clip.start*4)?.bar??0)}
              style={{left:`calc(${left}% + 2px)`,width:`max(16px, calc(${Math.min(width,100-left)}% - 4px))`}}>
              <Mic size={12} aria-hidden="true"/><span aria-hidden="true"> {index+1}</span>
            </button>;
          })}
          {playhead}
        </div>
      </div>;
    })}
    </div>
  </RegionActions>;
}
