import {drumLabels,recordedDrumLanes} from './recordedDrums';
import {Drum, Keyboard, Piano, Unplug, Volume2} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {instrumentName, isDrumInstrument, type Instrument} from './instrumentVoices';
import {CHROMATIC_PITCH_ORDER,PITCHES,PITCH_SOLFEGE} from './noteGrid';
import {useHorizontalPinch} from './useHorizontalPinch';
import {KEY_CODES,MELODIC_KEY_CODES,keyPitch,midiNote,pressureVelocity, type PerformanceNote} from './performanceInput';
import './performancePanel.css';

type Translate=(ja:string,en:string,hi:string)=>string;
interface Props {
  L:Translate;
  instrument:Instrument;
  onNote:(pitch:number,velocity:number,octave:number)=>void;
  disabled?:boolean;
  /** Called in the connect-button gesture to unlock Web Audio for later hardware events. */
  onPrepareAudio?:()=>void;
}
type MidiState='off'|'pending'|'connected'|'unavailable'|'denied';
const typingSelector='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"]';

export default function PerformancePanel({L,instrument,onNote,onPrepareAudio,disabled=false}:Props) {
  const language=L('ja','en','hi'), en=language==='en';
  const lang=en?1:language==='hi'?2:0;
  const drums=isDrumInstrument(instrument);
  const locked=disabled||instrument==='recording';
  const labels=drums?drumLabels(instrument,lang):(en?PITCHES:PITCH_SOLFEGE);
  const zoom=useHorizontalPinch();
  const touchSequence=useRef(0);
  const touches=useRef(new Map<number,{pitch:number;strength:number;played:boolean}>());
  const [octave,setOctave]=useState(0);
  const [velocity,setVelocity]=useState(.8);
  const [active,setActive]=useState(new Set<number>());
  const [midi,setMidi]=useState<MidiState>('off');
  const [midiCount,setMidiCount]=useState(0);
  const [midiStatus,setMidiStatus]=useState('');
  const panel=useRef<HTMLDivElement>(null);
  const sounding=useRef(new Map<string,number>());
  const life=useRef(false);
  const midiCleanup=useRef<(()=>void)|null>(null);
  const inputs=useRef({instrument,octave,velocity,locked,onNote});
  inputs.current={instrument,octave,velocity,locked,onNote};

  const redraw=()=>setActive(new Set(sounding.current.values()));
  const release=(source:string)=>{
    if(sounding.current.delete(source))redraw();
  };
  const releaseAll=()=>{
    touches.current.clear();
    if(sounding.current.size){sounding.current.clear();redraw();}
  };
  const emit=(source:string,note:PerformanceNote)=>{
    if(!panel.current?.getClientRects().length||inputs.current.locked||sounding.current.get(source)===note.pitch)return;
    sounding.current.set(source,note.pitch);redraw();
    inputs.current.onNote(note.pitch,note.velocity,note.octave);
  };
  const play=(source:string,pitch:number,strength=inputs.current.velocity)=>
    emit(source,{pitch,velocity:strength,octave:isDrumInstrument(inputs.current.instrument)?0:inputs.current.octave});

  useEffect(()=>{
    life.current=true;
    const editable=(e:KeyboardEvent)=>e.composedPath().some(node=>node instanceof Element&&node.matches(typingSelector));
    const down=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||inputs.current.locked||editable(e))return;
      const containingDialog=panel.current?.closest('dialog');
      if(!panel.current?.getClientRects().length||containingDialog&&!containingDialog.open)return;
      const pitch=keyPitch(e.code,inputs.current.instrument);
      if(pitch===null)return;
      e.preventDefault(); play('key:'+e.code,pitch);
    };
    const up=(e:KeyboardEvent)=>release('key:'+e.code);
    const hidden=()=>{if(document.hidden)releaseAll();};
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',releaseAll);
    document.addEventListener('visibilitychange',hidden);
    return ()=>{
      life.current=false;
      midiCleanup.current?.();midiCleanup.current=null;sounding.current.clear();
      window.removeEventListener('keydown',down);
      window.removeEventListener('keyup',up);
      window.removeEventListener('blur',releaseAll);
      document.removeEventListener('visibilitychange',hidden);
    };
  },[]);
  useEffect(()=>{releaseAll();},[locked,instrument]);
  const finishTouch=(id:number,commit:boolean)=>{
    const note=touches.current.get(id);
    if(!note)return;
    if(commit&&!zoom.didManipulate()&&!note.played){
      // A touch starts as a possible pinch. Commit the tap, or stationary
      // fingers as a chord, on release; moving two-finger gestures play nothing.
      for(const event of touches.current.values())if(!event.played){
        event.played=true;
        const source='touch:'+ ++touchSequence.current;
        play(source,event.pitch,event.strength);
        window.setTimeout(()=>{if(life.current)release(source);},100);
      }
    }
    touches.current.delete(id);
  };

  const connectMidi=async()=>{
    if(midi==='connected'){
      midiCleanup.current?.();midiCleanup.current=null;
      for(const source of sounding.current.keys())if(source.startsWith('midi:'))sounding.current.delete(source);
      redraw();setMidiCount(0);setMidi('off');return;
    }
    setMidiStatus('');
    if(!navigator.requestMIDIAccess){setMidi('unavailable');return;}
    setMidi('pending');
    try{onPrepareAudio?.();}catch{/* MIDI input may still work without Web Audio. */}
    try{
      const access=await navigator.requestMIDIAccess({sysex:false});
      if(!life.current)return;
      const listeners=new Map<MIDIInput,(event:Event)=>void>();
      const opened=new Set<MIDIInput>();
      const detach=(input:MIDIInput,listener:(event:Event)=>void)=>{
        input.removeEventListener('midimessage',listener);
        if(opened.delete(input))void input.close().catch(()=>{});
      };
      const attach=()=>{
        const available=new Set(Array.from(access.inputs.values()).filter(input=>input.state==='connected'));
        for(const [input,listener] of listeners)if(!available.has(input)){
          listeners.delete(input);detach(input,listener);
          for(const source of sounding.current.keys())if(source.startsWith('midi:'+input.id+':'))sounding.current.delete(source);
          redraw();
        }
        for(const input of available)if(!listeners.has(input)){
          const listener=(event:Event)=>{
            const data=(event as MIDIMessageEvent).data;
            if(!data||data.length<3)return;
            const op=data[0]&0xf0, channel='midi:'+input.id+':'+(data[0]&0x0f)+':', source=channel+data[1];
            if(op===0xb0&&(data[1]===120||data[1]===123)){
              for(const active of sounding.current.keys())if(active.startsWith(channel))sounding.current.delete(active);
              redraw();return;
            }
            if(op===0x80||op===0x90&&data[2]===0){release(source);return;}
            if(op!==0x90||inputs.current.locked||document.hidden)return;
            const note=midiNote(data[1],data[2],inputs.current.instrument);
            if(note){setMidiStatus('');emit(source,note);}
            else setMidiStatus(L('このMIDIノートは現在の音域・パッドでは使えません。',
              'That MIDI note is outside the supported keys or pads.','この MIDIのおとは、いまの けんばん・パッドでは つかえません。'));
          };
          listeners.set(input,listener);
          const previouslyClosed=input.connection==='closed';
          input.addEventListener('midimessage',listener);
          if(previouslyClosed){opened.add(input);void input.open().catch(()=>opened.delete(input));}
        }
        setMidiCount(available.size);
      };
      attach();
      access.addEventListener('statechange',attach);
      midiCleanup.current=()=>{
        access.removeEventListener('statechange',attach);
        for(const [input,listener] of listeners)detach(input,listener);
      };
      setMidi('connected');
    }catch{if(life.current)setMidi('denied');}
  };

  const Icon=drums?Drum:Piano;
  const extended=Boolean(recordedDrumLanes(instrument));
  const help=extended?L('8つのパッドか A〜K の表示キーで演奏できます。','Play the eight pads or the labeled A–K keys.','8つの パッドか A〜K の キーで えんそうできるよ。'):drums
    ? L('パッドをタップ、または A・S・D・F で演奏できます。','Tap the pads or play with A, S, D and F.','パッドを タップするか、A・S・D・F を おしてね。')
    : L('白鍵や黒鍵をタップ、または表示のPCキーで演奏。2本指で鍵盤の幅を変えられます。','Tap any key or use its PC shortcut. Pinch with two fingers to resize the keyboard.','しろい けんばんも くろい けんばんも ならせるよ。ゆび2ほんで はばを かえられます。');
  return <div className="ms-performance" ref={panel}>
    <div className="ms-performance-toolbar">
      <div className="ms-performance-voice"><Icon size={17} aria-hidden="true"/><strong>{instrumentName(instrument,lang)}</strong></div>
      {!drums&&<label className="ms-performance-octave">{L('オクターブ','Octave','オクターブ')}
        <select aria-label={L('オクターブ','Octave','オクターブ')} value={octave} disabled={locked} onChange={e=>setOctave(+e.currentTarget.value)}>
          <option value={-1}>−1</option><option value={0}>0</option><option value={1}>+1</option>
        </select>
      </label>}
      <label className="ms-performance-velocity"><Volume2 size={15} aria-hidden="true"/><span>{L('強さ','Strength','つよさ')}</span>
        <input aria-label={L('演奏の強さ','Performance strength','えんそうの つよさ')} type="range" min={.15} max={1} step={.05}
          value={velocity} disabled={locked} onChange={e=>setVelocity(e.currentTarget.valueAsNumber)}/><output>{Math.round(velocity*100)}%</output>
      </label>
      {!drums&&instrument!=='recording'&&<div className="ms-performance-zoom" role="group" aria-label={L('鍵盤の表示幅','Keyboard width','けんばんの はば')}>
        <button type="button" onClick={()=>zoom.zoomBy(.8)} disabled={zoom.scale<=1} aria-label={L('鍵盤を縮小','Zoom keyboard out','けんばんを ちぢめる')}>−</button>
        <button type="button" onClick={zoom.reset} aria-label={L('鍵盤を等倍に戻す','Reset keyboard zoom','けんばんの はばを もどす')}>{Math.round(zoom.scale*100)}%</button>
        <button type="button" onClick={()=>zoom.zoomBy(1.25)} disabled={zoom.scale>=3} aria-label={L('鍵盤を拡大','Zoom keyboard in','けんばんを ひろげる')}>＋</button>
      </div>}
    </div>
    {instrument==='recording' ? <p className="ms-performance-note">{L('演奏するには、鍵盤やドラムなどの楽器トラックを選んでください。',
      'Select an instrument track to play keys or drums.','えんそうするには、けんばんや ドラムの トラックを えらんでね。')}</p>
      : <>
      <div className="ms-performance-viewport" data-drums={drums} data-performance-scale={drums?1:zoom.scale}
        ref={zoom.ref} {...(!drums?zoom.handlers:{})}>
      <div className="ms-performance-keys" data-drums={drums}
        style={{width:drums?'100%':`${zoom.scale*100}%`,'--performance-columns':drums?labels.length:8} as React.CSSProperties}
        role="group" aria-label={drums?L('ドラムパッド','Drum pads','ドラムパッド'):L('演奏鍵盤','Performance keyboard','えんそう けんばん')}>
        {(drums?labels.map((_,pitch)=>pitch):CHROMATIC_PITCH_ORDER).map(pitch=>{
          const black=!drums&&pitch>=8;
          const key=(drums?KEY_CODES:MELODIC_KEY_CODES)[pitch].slice(3);
          return <button key={pitch} type="button" className="ms-performance-key" data-active={active.has(pitch)}
            data-key-color={black?'black':'white'} data-performance-pitch={pitch}
            style={black?{left:`${[1,2,4,5,6][pitch-8]*12.5}%`}:undefined}
            aria-label={`${labels[pitch]} · ${key}`} aria-keyshortcuts={key} disabled={locked}
            onPointerDown={e=>{
              if(e.button!==0)return;
              try{e.currentTarget.setPointerCapture(e.pointerId);}catch{/* optional on older browsers */}
              const strength=pressureVelocity(inputs.current.velocity,e.pressure,e.pointerType);
              if(e.pointerType==='touch'&&!drums){
                onPrepareAudio?.();
                touches.current.set(e.pointerId,{pitch,strength,played:false});
              }else play('pointer:'+e.pointerId,pitch,strength);
            }}
            onPointerMove={e=>{
              const id='pointer:'+e.pointerId;
              const staged=touches.current.get(e.pointerId);
              if(!staged&&!sounding.current.has(id))return;
              const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-performance-pitch]');
              if(target&&panel.current?.contains(target)){
                const next=Number(target.dataset.performancePitch);
                const strength=pressureVelocity(inputs.current.velocity,e.pressure,e.pointerType);
                if(staged){if(!zoom.gestureActive()){staged.pitch=next;staged.strength=strength;}}
                else play(id,next,strength);
              }
            }}
            onPointerUp={e=>{finishTouch(e.pointerId,true);release('pointer:'+e.pointerId);}}
            onPointerCancel={e=>{finishTouch(e.pointerId,false);release('pointer:'+e.pointerId);}}
            onLostPointerCapture={e=>{finishTouch(e.pointerId,false);release('pointer:'+e.pointerId);}}
            onClick={e=>{
              if(e.detail!==0)return;
              play('activate:'+pitch,pitch);
              window.setTimeout(()=>{if(life.current)release('activate:'+pitch);},100);
            }}><strong>{labels[pitch]}</strong><kbd>{key}</kbd></button>;
        })}
      </div></div></>}
    <div className="ms-performance-foot">
      <p><Keyboard size={15} aria-hidden="true"/>{help}</p>
      <button type="button" onClick={()=>void connectMidi()} disabled={locked||midi==='pending'} aria-pressed={midi==='connected'}>
        <Unplug size={15} aria-hidden="true"/>{midi==='connected'?L('MIDIを切断','Disconnect MIDI','MIDIを きる'):L('MIDIを接続','Connect MIDI','MIDIを つなぐ')}
      </button>
    </div>
    {midi!=='off'&&<p className="ms-performance-note" role="status">{midiStatus||(midi==='pending'?L('MIDIの使用を確認中…','Requesting MIDI access…','MIDIが つかえるか かくにんちゅう…')
      :midi==='unavailable'?L('このブラウザーではWeb MIDIを使えません。画面の鍵盤やPCキーで演奏できます。',
        'This browser does not support Web MIDI. The screen and PC keys still work.','この ブラウザーでは MIDIは つかえません。がめんや PCの キーで えんそうできます。')
      :midi==='denied'?L('MIDIを接続できませんでした。ブラウザーの権限を確認してください。',
        'MIDI could not connect. Check browser permissions.','MIDIを つなげませんでした。ブラウザーの きょかを かくにんしてね。')
      :midiCount===0?L('MIDI機器が見つかりません。接続後に自動で検出します。',
        'No MIDI input found. A connected device will be detected automatically.','MIDIききが みつからないよ。つなぐと じどうで みつけるよ。')
      :extended?L('標準MIDIのスネア、タム、シンバルなどに対応。','Supports General MIDI snares, toms and cymbals.','MIDIで スネア、タム、シンバルなどを ならせるよ。')
      :drums?L(`MIDI入力：${midiCount}台。標準ドラムのキック・スネア・ハイハット・クラップに対応。`,
        `MIDI inputs: ${midiCount}. Standard kick, snare, hi-hat and clap supported.`,`MIDIにゅうりょく：${midiCount}だい。キック・スネア・ハイハット・クラップが ならせるよ。`)
      :L(`MIDI入力：${midiCount}台。黒鍵を含むC3〜C6に対応。`,`MIDI inputs: ${midiCount}. All semitones C3–C6 supported.`,`MIDIにゅうりょく：${midiCount}だい。C3〜C6の くろい けんばんも つかえるよ。`))}</p>}
  </div>;
}
