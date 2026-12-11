import React,{useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import PerformancePanel from '../../src/music-creator/PerformancePanel';
import {auditionNote} from '../../src/music-creator/audio';
import {makeTrack} from '../../src/music-creator/project';
import type {Instrument} from '../../src/music-creator/instrumentVoices';
import '../../src/music-creator/musicCreator.css';

function Harness(){
  const [instrument,setInstrument]=useState<Instrument>('grand-piano');
  const [enabled,setEnabled]=useState(true);
  const [visible,setVisible]=useState(true);
  const context=useRef<AudioContext|undefined>(undefined);
  const meter=useRef<AnalyserNode|undefined>(undefined);
  const notes=useRef<{pitch:number;velocity:number;octave:number;instrument:Instrument}[]>([]);
  const getContext=async()=>{
    const ctx=context.current??=new AudioContext();
    if(!meter.current){
      const analyser=ctx.createAnalyser();analyser.fftSize=1024;
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(this:AudioNode,...args:unknown[]){
        const fn=connect as unknown as (...values:unknown[])=>unknown;
        const output=fn.apply(this,args);
        if(this.context===ctx&&args[0]===ctx.destination)connect.call(this,analyser);
        return output;
      } as typeof connect;
      meter.current=analyser;
    }
    if(ctx.state!=='running')await ctx.resume();
    return ctx;
  };
  Object.assign(window,{
    performanceNotes:notes.current,
    performanceIsAudible:()=>{
      if(!meter.current)return false;
      const samples=new Float32Array(meter.current.fftSize);
      meter.current.getFloatTimeDomainData(samples);
      return samples.some(value=>Math.abs(value)>.005);
    },
  });
  return <div className="music-studio" style={{height:'100dvh',fontSize:13,gridTemplateRows:'auto minmax(0,1fr)'}}>
    <form style={{display:'flex',flexWrap:'wrap',gap:4,padding:5}}>
      <input aria-label="Text entry" />
      <select aria-label="Voice under test" value={instrument} onChange={e=>setInstrument(e.currentTarget.value as Instrument)}>
        <option value="grand-piano">Piano</option><option value="acoustic-kit">Drum kit</option><option value="recording">Recording</option>
      </select>
      <button type="button" onClick={()=>setEnabled(!enabled)}>Toggle input</button>
      <button type="button" onClick={()=>setVisible(!visible)}>Toggle panel</button>
    </form>
    {visible&&<PerformancePanel L={(ja)=>ja} instrument={instrument} disabled={!enabled}
      onPrepareAudio={()=>{void getContext().catch(()=>{});}}
      onNote={(pitch,velocity,octave)=>{
        notes.current.push({pitch,velocity,octave,instrument});
        void getContext().then(ctx=>auditionNote(ctx,makeTrack(instrument,instrument),{pitch,velocity,octave,step:0},110));
      }}/>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<Harness/>);
