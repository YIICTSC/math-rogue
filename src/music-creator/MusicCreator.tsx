import {drumLabels,drumPitchCount,recordedDrumLanes} from './recordedDrums';
import {loadRecordedSample,recordedVoice} from './recordedSamplePlayer';
import React, {useEffect, useRef, useState} from 'react';
import {AudioLines, ChevronLeft, ChevronRight, Download, FolderOpen, Keyboard, ListMusic, Mic, Piano, Play, Plus,
  Repeat2, Timer, Upload, Save, SlidersHorizontal, Square, StepForward, Volume2, X} from 'lucide-react';
import StudioTimeline, {instrumentIcons} from './StudioTimeline';
import MeterSettings from './MeterSettings';
import {buildMeterTimeline,locateMeterStep,normalizeMeter,type Meter} from './meter';
import BarBlockMenu from './BarBlockMenu';
import {copyBarBlock, planBarPaste, type BarBlock} from './barClipboard';
import {editorNoteMidi, INSTRUMENT_FAMILIES, instrumentFamily, instrumentName, isDrumInstrument} from './instrumentVoices';
import type {LanguageMode} from '../types';
import {audioService} from '../services/audioService';
import {prepareStudioMicrophone} from '../services/nativeMicrophone';
import {captureMicrophone, type MicrophoneRecording} from './microphoneRecording';
import {auditionNote, prepareRecordedProject, renderProject, StudioOfflineRenderLimitError, toWav} from './audio';
import {startLiveSequence, type LiveSequence, type RecordingStem} from './liveSequencer';
import {exportStudioFile, exportWavFile} from './export';
import {barsForImportedAudio,exportMidiData,hasMidiMaterial,inspectAudioFile} from './dawFiles';
import {tapTempo} from './studioTempo';
import StudioHistoryButtons from './StudioHistoryButtons';
import {studioHistoryShortcut,useStudioHistory} from './useStudioHistory';
import PerformancePanel from './PerformancePanel';
import RecordingEffectsPanel from './RecordingEffectsPanel';
import type {TrackMixEdit} from './TrackQuickMixer';
import {connectRecordingEffects, type RecordingEffects} from './recordingEffects';
import * as library from './library';
import {INSTRUMENTS, MAX_BARS, MAX_PROJECTS, MAX_TRACKS, PITCHES, SCENES, hasMaterial, makeProject,
  makeTrack, newId, stepSeconds, toggleNote, type Note, type Clip, type Instrument, type MusicProject, type Scene, type Track} from './project';
import {EDITOR_OCTAVES,MAX_EDITOR_OCTAVE,MIN_EDITOR_OCTAVE,noteMatches,noteOctaveValue} from './noteGrid';
import {useHorizontalPinch} from './useHorizontalPinch';
import NoteLengthOverlay, {lengthNoteKey, type LengthGesture} from './NoteLengthOverlay';
import {MAX_NOTE_LENGTH, MIN_NOTE_LENGTH, quantizeNoteLength} from './project';
import {EDITOR_SCALE_MODES, EDITOR_TONICS, editorScaleId, editorScalePitches, parseEditorScale, type EditorScale} from './editorScale';
import './musicCreator.css';
import ArrangementPanel from './ArrangementPanel';
import SongComposer from './SongComposer';
import type {ArrangementPlan,ArrangementScale} from './arrangement';

const pitchJa = ['ド','レ','ミ','ファ','ソ','ラ','シ','ド↑','ド♯','レ♯','ファ♯','ソ♯','ラ♯'];
const tonicJa=['ド','ド♯','レ','ミ♭','ミ','ファ','ファ♯','ソ','ラ♭','ラ','シ♭','シ'] as const;
const tonicEn=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'] as const;
const MAX_CLIPS = 8;
const MAX_TAKE_SECONDS = 60;
interface Take {
  capture: MicrophoneRecording;
  stream: MediaStream;
  restoreAudio: () => void;
  finish: () => void;
  timeout?: number;
  stopMonitor?: () => void;
  updateMonitor?: (effects:RecordingEffects) => void;
}
type AudioCtxConstructor = new() => AudioContext;
type Panel = 'tracks' | 'edit' | 'perform' | 'mix' | 'song' | 'arrange' | 'export';

export default function MusicCreator({languageMode, onClose}: {languageMode: LanguageMode; onClose: () => void}) {
  const language = languageMode === 'ENGLISH' ? 1 : languageMode === 'HIRAGANA' ? 2 : 0;
  const L = (ja: string, en: string, hi: string) => [ja, en, hi][language];
  const title = L('学習ローグ ミュージッククリエイター','Learning Rogue Music Creator','がくしゅうローグ ミュージッククリエイター');
  const trackName = (instrument: Instrument) => instrumentName(instrument, language);
  const instrumentOptions = (allowed: (instrument: Instrument)=>boolean = ()=>true) =>
    Object.entries(INSTRUMENT_FAMILIES).map(([id,label])=>{
      const options=INSTRUMENTS.filter(voice=>allowed(voice)&&instrumentFamily(voice)===id);
      return options.length?<optgroup key={id} label={label[language]}>
        {options.map(voice=><option key={voice} value={voice}>{trackName(voice)}</option>)}
      </optgroup>:null;
    });
  const blank = () => makeProject(L('新しい曲','New song','あたらしい きょく'), trackName('keys'));
  const history = useStudioHistory(blank);
  const {project}=history;
  const [saved, setSaved] = useState<MusicProject[]>([]);
  const [sceneLabels, setSceneLabels] = useState<library.AssignmentLabels>({});
  const [trackId, setTrackId] = useState(project.tracks[0].id);
  const [instrument, setInstrument] = useState<Instrument>('drums');
  const [barIndex,setBar]=useState(0);
  const bar=Math.min(barIndex,Math.max(0,project.bars-1));
  const [panel, setPanel] = useState<Panel>('tracks');
  const [arrangeMode,setArrangeMode]=useState<'arrange'|'compose'>('arrange');
  const [recordPerformance,setRecordPerformance]=useState(false);
  const [performanceStep,setPerformanceStep]=useState(0);
  const perfCursor=useRef({step:0,previous:0,last:0});
  const [gridHalf, setGridHalf] = useState(0);
  const [meterScope,setMeterScope]=useState<'song'|'bar'>('song');
  const [meterBarIndex,setMeterBar]=useState(0);
  const meterBar=Math.min(meterBarIndex,Math.max(0,project.bars-1));
  const timing=React.useMemo(()=>buildMeterTimeline(project),[project.bars,project.meter,project.barMeters]);
  const measure=timing.bars[Math.min(bar,timing.bars.length-1)]!;
  const barStart=measure.startStep, barEnd=measure.endStep, barSize=barEnd-barStart;
  const pageCount=Math.ceil(barSize/8), gridPage=Math.min(gridHalf,pageCount-1);
  const [barClipboard,setBarClipboard]=useState<BarBlock|null>(null);
  const [pendingPaste,setPendingPaste]=useState<{trackId:string;bar:number;block:BarBlock;replaceCount:number;crossing:boolean}|null>(null);
  const [noteLength, setNoteLength] = useState(1);
  const [noteOctave, setNoteOctave] = useState(0);
  const octaveDrag=useRef<{pointerId:number;y:number;start:number}|null>(null);
  const octaveText=noteOctave>0?'+'+noteOctave:String(noteOctave);
  const octaveDescription=L('オクターブ '+octaveText,'Octave '+octaveText,'オクターブ '+octaveText);
  const [noteVelocity, setNoteVelocity] = useState(0.85);
  const [scene, setScene] = useState<Scene>('menu');
  const [message, setMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [backing, setBacking] = useState(false);
  const [monitor, setMonitor] = useState(false);
  const [playStep, setPlayStep] = useState(-1);
  const [loop, setLoop] = useState(false);
  const [metronome,setMetronome]=useState(false);
  const metronomeRef=useRef(false);
  const tempoTaps=useRef<number[]>([]);
  const audioPicker=useRef<HTMLInputElement>(null);
  const [removeConfirm, setRemoveConfirm] = useState<'track' | 'project' | null>(null);
  const [pendingProject, setPendingProject] = useState<MusicProject | undefined>();
  const alive = useRef(false);
  const context = useRef<AudioContext | undefined>(undefined);
  const source = useRef<AudioBufferSourceNode | undefined>(undefined);
  const live = useRef<LiveSequence | undefined>(undefined);
  const [editorScaleChoices,setEditorScaleChoices]=useState<Record<string,EditorScale>>({});
  const editorScale=editorScaleChoices[project.id]??'all';
  const [lengthDraft,setLengthDraft]=useState<{key:string;length:number;layout:string}|null>(null);
  const lengthGesture=useRef<LengthGesture|null>(null);
  const cancelLength=()=>{lengthGesture.current=null;setLengthDraft(null);};
  const changeEditorOctave=(next:number)=>{
    cancelLength();setNoteOctave(noteOctaveValue(next));
  };
  const octaveKey=(e:React.KeyboardEvent<HTMLSpanElement>)=>{
    const next=e.key==='ArrowUp'||e.key==='ArrowRight'?noteOctave+1:e.key==='ArrowDown'||e.key==='ArrowLeft'?noteOctave-1:
      e.key==='Home'?MIN_EDITOR_OCTAVE:e.key==='End'?MAX_EDITOR_OCTAVE:null;
    if(next===null)return;
    e.preventDefault();e.stopPropagation();changeEditorOctave(next);
  };
  const octaveRail:React.HTMLAttributes<HTMLSpanElement>={
    onPointerDown:e=>{
      if(e.button!==0||!e.isPrimary||octaveDrag.current)return;
      e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);
      octaveDrag.current={pointerId:e.pointerId,y:e.clientY,start:noteOctave};
    },
    onPointerMove:e=>{
      const drag=octaveDrag.current;
      if(!drag||drag.pointerId!==e.pointerId)return;
      e.stopPropagation();
      const distance=(drag.y-e.clientY)/26;
      const next=noteOctaveValue(drag.start+Math.sign(distance)*Math.floor(Math.abs(distance)));
      if(next!==noteOctave)changeEditorOctave(next);
    },
    onPointerUp:e=>{if(octaveDrag.current?.pointerId===e.pointerId){e.stopPropagation();octaveDrag.current=null;}},
    onPointerCancel:e=>{if(octaveDrag.current?.pointerId===e.pointerId)octaveDrag.current=null;},
    onLostPointerCapture:e=>{if(octaveDrag.current?.pointerId===e.pointerId)octaveDrag.current=null;},
  };
  const gridZoom=useHorizontalPinch({cellSelector:'[data-note-cell]',onMultiTouch:()=>{octaveDrag.current=null;cancelLength();},
    shouldPan:target=>!(target instanceof Element&&target.closest('.ms-note-end,[data-pitch-rail]'))});
  const gridScroll=gridZoom.ref;
  const latestProject = useRef(project);
  latestProject.current=project;
  const animation = useRef(0);
  const generation = useRef(0);
  const take = useRef<Take | undefined>(undefined);
  const recordingAttempt = useRef(0);
  const track = project.tracks.find(t => t.id === trackId) ?? project.tracks[0];
  const working = busy || playing || recording;
  const sequenceLocked = busy || recording;
  useEffect(() => {
    const grid = gridScroll.current;
    if (grid && window.matchMedia('(max-width: 350px)').matches) {
      grid.scrollTop = 0;
      grid.scrollLeft = 0;
    }
  }, [gridPage,bar,trackId,panel]);
  useEffect(()=>{cancelLength();},[gridPage,bar,barStart,barSize,trackId,panel,sequenceLocked]);
  const trimMax = (c: Clip) => Math.floor(c.duration * 100) / 100;

  const refresh = async () => {
    const [projects, assignments] = await Promise.all([library.loadProjects(), library.loadAssignmentLabels()]);
    if (alive.current) { setSaved(projects); setSceneLabels(assignments); }
  };
  const fail = (error?: unknown) => {
    if (!alive.current) return;
    if(error instanceof StudioOfflineRenderLimitError){
      setMessage(L(`音声への書き出しは、端末を守るため約${Math.floor(error.maxSeconds/60)}分までです。ノートはMIDIで書き出せます。`,
        `Audio rendering is limited to about ${Math.floor(error.maxSeconds/60)} minutes to protect your device. You can export the notes as MIDI.`,
        `おとにするのは やく ${Math.floor(error.maxSeconds/60)}ふんまで。おんぷは MIDIで かきだせるよ。`));
      return;
    }
    const denied = (error as {name?: string; code?: string} | undefined)?.name === 'NotAllowedError' ||
      (error as {code?: string} | undefined)?.code === 'not-allowed';
    setMessage(denied
      ? L('録音するには、ブラウザーや端末の設定でマイクを許可してください。','Allow microphone access in your browser or device settings to record.','ろくおんするには マイクを きょかしてね。')
      : L('うまくいきませんでした。音声機能や端末の空き容量を確認してください。','Something went wrong. Check audio support and device storage.','うまくいかなかったよ。おとの せっていと あきようりょうを かくにんしてね。'));
  };
  const stopPreview = () => {
    generation.current++;
    cancelAnimationFrame(animation.current);
    live.current?.stop(); live.current=undefined;
    const playingSource = source.current;
    source.current = undefined;
    if (playingSource) { playingSource.onended = null; try { playingSource.stop(); } catch { /* already stopped */ } playingSource.disconnect(); }
    if (alive.current) { setPlaying(false); setPlayStep(-1); }
  };
  const releaseTake = () => {
    const current = take.current;
    take.current = undefined;
    if (current) {
      window.clearTimeout(current.timeout);
      current.stopMonitor?.();
      current.capture.dispose();
      current.stream.getTracks().forEach(t => t.stop());
      current.restoreAudio();
    }
  };
  useEffect(() => {
    alive.current = true;
    const release = audioService.acquireBgmScene('menu', {mode:'STUDY'}, 100);
    void Promise.all([refresh(), library.loadDraft()]).then(([, draft]) => {
      if (alive.current && draft) {
        history.reset(draft); setTrackId(draft.tracks[0].id); setDirty(true);
      }
    }).catch(fail).finally(() => { if (alive.current) setBusy(false); });
    const handleHidden = () => {
      if (!document.hidden) return;
      recordingAttempt.current++;
      if (take.current) take.current.finish();
      else stopPreview();
    };
    document.addEventListener('visibilitychange', handleHidden);
    return () => {
      document.removeEventListener('visibilitychange', handleHidden);
      alive.current = false;
      recordingAttempt.current++;
      releaseTake();
      stopPreview();
      void context.current?.close().catch(() => {});
      context.current = undefined;
      release();
    };
  }, []);

  useEffect(() => {
    if (dirty) void library.saveDraft(project).catch(fail);
  }, [project, dirty]);

  const patch = (update: (value: MusicProject) => MusicProject,group?:string) => {
    history.edit(update,group);
    setDirty(true);
  };
  const patchTrack = (id: string, update: (value: Track) => Track,group?:string) => patch(current => ({
    ...current, tracks: current.tracks.map(t => t.id === id ? update(t) : t),
  }),group && id+':'+group);
  const historyLocked=sequenceLocked||!!(pendingProject||pendingPaste||removeConfirm);
  const navigateHistory=(direction:'undo'|'redo')=>{
    if(historyLocked||!(direction==='undo'?history.canUndo:history.canRedo))return false;
    if(playing)stopPreview();
    setRecordPerformance(false);
    direction==='undo'?history.undo():history.redo();
    setDirty(true);
    return true;
  };
  useEffect(()=>{
    if(!project.tracks.some(t=>t.id===trackId))setTrackId(project.tracks[0].id);
    if(bar>=project.bars)setBar(project.bars-1);
  },[project,trackId,bar]);
  const changeTrackMix = (id:string,mix:TrackMixEdit) => {
    const selected=latestProject.current.tracks.find(t=>t.id===id);
    if (!selected || sequenceLocked) return;
    const next={...selected,...mix};
    latestProject.current={...latestProject.current,tracks:latestProject.current.tracks.map(t=>t.id===id?next:t)};
    live.current?.updateMix();
    patchTrack(id,t=>({...t,...mix}),mix.pan!==undefined?'pan':mix.gain!==undefined?'gain':undefined);
  };
  const patchClip = (clipId: string, update: (value: Clip) => Clip, group?:string) => patchTrack(track.id, t => ({
    ...t, clips: t.clips.map(c => c.id === clipId ? update(c) : c),
  }),group&&clipId+':'+group);
  const useProject = (next: MusicProject) => {
    setPendingProject(undefined); setMessage(''); setDirty(false);
    void library.deleteDraft().catch(fail);
    setRecordPerformance(false);
    history.reset(next); setTrackId(next.tracks[0].id); setBar(0); setGridHalf(0);
  };
  const changeProject = (next: MusicProject) => {
    if (next.id === project.id) return;
    if (dirty) setPendingProject(next); else useProject(next);
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMessage('');
    try { await fn(); } catch (error) { fail(error); }
    finally { if (alive.current) setBusy(false); }
  };
  const arrangementScale:ArrangementScale|null=parseEditorScale(editorScale);
  const openCreatedSong=(next:MusicProject,kind:'arrange'|'compose')=>{
    if(working)return;
    void run(async()=>{
      const preserve=dirty||project.tracks.some(t=>t.notes.length>0||t.clips.length>0);
      const original=preserve?{...project,name:project.name.trim()?project.name:L('名前のない曲','Untitled song','なまえの ない きょく')}:undefined;
      const completed=await library.startArrangementDraft(original,next);
      if(!alive.current)return;
      if(completed==='full'){
        setMessage(L('元の曲と編曲を残すには、保存枠を空けてください。どちらの曲も変更していません。','Make room for the original and the arrangement. No songs have been changed.','もとの きょくと へんきょくを のこすため、ほぞんの あきを つくってね。きょくは かえていないよ。'));
        return;
      }
      setPendingProject(undefined);setRecordPerformance(false);
      if(kind==='arrange'&&editorScale!=='all')setEditorScaleChoices(values=>({...values,[next.id]:editorScale}));
      history.reset(next);setTrackId(next.tracks[0].id);
      setBar(0);setGridHalf(0);setPanel('tracks');setDirty(true);
      setMessage(kind==='compose'?L('新しい曲を作りました。再生・編集してから保存できます。','A new song is ready to play, edit, and save.','あたらしい きょくが できたよ。きいたり なおしたり してから ほぞん できるよ。'):L('編曲を別の曲として開きました。再生・編集してから保存できます。','Opened the arrangement as a new song. Play, edit and then save it.','べつの きょくを ひらいたよ。きいたり なおしたり してから ほぞん できるよ。'));
      void refresh().catch(()=>{});
    });
  };
  const openArrangement=(plan:ArrangementPlan)=>openCreatedSong(plan.project,'arrange');
  const save = async () => {
    const name = project.name.trim();
    if (!name) { setMessage(L('曲に名前をつけてね。','Give your song a name.','きょくの なまえを つけてね。')); return; }
    if (!saved.some(p => p.id === project.id) && saved.length >= MAX_PROJECTS) {
      setMessage(L('保存できる曲は12曲までです。','You can save up to 12 songs.','ほぞんできる きょくは 12きょくまで。')); return;
    }
    await library.saveProject({...project, name, updatedAt: Date.now()});
    await library.deleteDraft();
    await refresh();
    setDirty(false); setMessage(L('この端末に保存しました。','Saved on this device.','この たんまつに ほぞんしたよ。'));
  };
  const getContext = async () => {
    const AudioCtor = window.AudioContext || (window as Window & {webkitAudioContext?: AudioCtxConstructor}).webkitAudioContext;
    if (!AudioCtor) throw Error('AudioContext unsupported');
    const ctx = context.current ??= new AudioCtor();
    if (ctx.state !== 'running') await ctx.resume();
    return ctx;
  };
  const startPreview = (ctx: AudioContext, buffer: AudioBuffer, fromBar: number, repeat: boolean) => {
    stopPreview();
    const playingSource = ctx.createBufferSource();
    playingSource.buffer = buffer;
    playingSource.loop = repeat;
    playingSource.connect(ctx.destination);
    source.current = playingSource;
    playingSource.onended = () => { if (source.current === playingSource) stopPreview(); };
    const start = ctx.currentTime + 0.02;
    playingSource.start(start);
    setPlaying(true);
    const tick = () => {
      if (source.current !== playingSource) return;
      const elapsed = Math.max(0, ctx.currentTime - start) % buffer.duration;
      setPlayStep(timing.bars[fromBar].startStep + Math.floor(elapsed / stepSeconds(project.bpm)));
      animation.current = requestAnimationFrame(tick);
    };
    tick();
  };
  const preview = (fromBar: number, toBar: number) => run(async () => {
    const token = generation.current;
    const ctx = await getContext();
    await prepareRecordedProject(ctx,project);
    const recordingStems: RecordingStem[] = [];
    let deferredRecordings=false;
    // Separate only recording stems; instruments remain live Web Audio notes.
    // Keep the stems dry of volume/pan so those controls work without a re-render.
    for(const track of project.tracks) {
      if(track.instrument!=='recording'||!track.clips.length) continue;
      try {
        const buffer=await renderProject({...project,tracks:[{...track,muted:false,solo:false}]},fromBar,toBar,
          {masterCompression:false,trackMix:false,sampleRate:24000});
        if (!alive.current || generation.current!==token) return;
        recordingStems.push({trackId:track.id,buffer});
      } catch(error) {
        if(!(error instanceof StudioOfflineRenderLimitError))throw error;
        deferredRecordings=true;
        break;
      }
    }
    if (!alive.current || generation.current!==token) return;
    stopPreview();
    setPlaying(true);
    live.current=startLiveSequence({ctx,readProject:()=>latestProject.current,fromBar,toBar,loop,recordingStems,metronome:()=>metronomeRef.current,
      onStep:setPlayStep,onEnd:stopPreview});
    if(deferredRecordings)setMessage(L('長い曲のため楽器のノートだけ再生しています。録音も聴くには、小節単位で再生してください。',
      'Only instrument notes are playing because the song is long. Play a single bar to hear recordings too.',
      'ながい きょくなので、おんぷだけ さいせいするよ。ろくおんは しょうせつごとに きけるよ。'));
  });
  const exportWav = () => run(async () => {
    const wav = toWav(await renderProject(project));
    if (!alive.current) return;
    const destination = await exportWavFile(wav, project.name);
    if (!alive.current) return;
    setMessage(destination === 'documents'
      ? L('ファイルアプリで「Learning Rogue Music」フォルダを開いてください。','Open the Learning Rogue Music folder in your Files app.','ファイルアプリで Learning Rogue Music フォルダを ひらいてね。')
      : L('WAVを書き出しました。','WAV export is ready.','WAVを かきだしたよ。'));
  });
  const exportMidi = () => run(async () => {
    const bytes=exportMidiData(project);
    const where=await exportStudioFile(new Blob([bytes],{type:'audio/midi'}),project.name,'mid');
    if(alive.current)setMessage(where==='documents'
      ? L('ファイルアプリの「Learning Rogue Music」にMIDIを保存しました。','MIDI saved in the Learning Rogue Music folder.','ファイルアプリの Learning Rogue Music に MIDI を ほぞんしたよ。')
      : L('MIDIを書き出しました。','MIDI export is ready.','MIDI を かきだしたよ。'));
  });
  const addAudioFile = (file:File) => run(async () => {
    if(track.instrument!=='recording'||track.clips.length>=MAX_CLIPS)return;
    const root=await getContext();
    const checked=await inspectAudioFile(file,root);
    if(!alive.current)return;
    if('error' in checked){
      setMessage(checked.error==='invalid'
        ? L('この音声形式はこの端末では読み込めません。WAV、MP3などでお試しください。','This device cannot open that audio format. Try a WAV or MP3 file.','この おとは ひらけないよ。WAV や MP3 を つかってね。')
        : L('音声ファイルは60秒・15MB以下にしてください。','Use audio up to 60 seconds and 15 MB.','おとは 60びょう・15MB までだよ。'));
      return;
    }
    const bars=barsForImportedAudio(project,bar,checked.duration);
    if(bars===null){
      setMessage(L('この小節からは24小節に収まりません。開始位置を前に移してください。','This clip exceeds 24 bars here. Choose an earlier bar.','この ばしょでは 24しょうせつに はいらないよ。まえの しょうせつを えらんでね。'));
      return;
    }
    const clip:Clip={id:newId(),audio:file,start:barStart/4,duration:checked.duration,trimStart:0,trimEnd:checked.duration};
    patch(p=>({...p,bars:Math.max(p.bars,bars),tracks:p.tracks.map(t=>t.id===track.id?{...t,clips:[...t.clips,clip]}:t)}));
    setMessage(L('音声ファイルをこの小節に追加しました。','Audio file added at this bar.','この しょうせつに おとを いれたよ。'));
  });
  const tapBpm = () => {
    const result=tapTempo(tempoTaps.current,performance.now());tempoTaps.current=result.taps;
    if(result.bpm!==undefined&&result.bpm!==project.bpm)patch(p=>({...p,bpm:result.bpm!}),'tap-tempo');
  };
  const startRecording = () => run(async () => {
    if (take.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage(L('録音にはHTTPSで開いた対応ブラウザーかアプリが必要です。','Open the game over HTTPS in a supported browser, or use the app to record.','ろくおんは HTTPSの ブラウザーか アプリで つかえるよ。'));
      return;
    }
    const newTrack = track.instrument !== 'recording';
    const target = newTrack ? makeTrack('recording', trackName('recording') + ' ' + (project.tracks.length + 1)) : track;
    const fromBar = bar;
    const attempt = ++recordingAttempt.current;
    const abandoned = () => !alive.current || document.hidden || recordingAttempt.current !== attempt;
    const ctxPromise = getContext();
    const mixPromise = backing ? renderProject(project, fromBar) : undefined;
    // Permission prompts may outlast a rejected audio initialization.
    void ctxPromise.catch(() => {});
    void mixPromise?.catch(() => {});
    const restoreAudio = await prepareStudioMicrophone();
    let stream: MediaStream | undefined;
    let capture: MicrophoneRecording | undefined;
    let current: Take | undefined;
    try {
      if (abandoned()) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation: !backing && !monitor, autoGainControl: false, noiseSuppression: false},
      });
      if (abandoned()) return;
      const [ctx, mix] = await Promise.all([ctxPromise, mixPromise]);
      if (abandoned()) return;
      if (ctx.state !== 'running') await ctx.resume();
      const maxSeconds = Math.min(MAX_TAKE_SECONDS, (timing.totalSteps-timing.bars[fromBar].startStep) * stepSeconds(project.bpm));
      capture = await captureMicrophone(ctx, stream, maxSeconds, () => {
        if (!current || take.current !== current) return;
        releaseTake(); stopPreview(); setRecording(false); fail();
      });
      if (abandoned()) return;
      const finish = () => {
        if (take.current !== current || !current) return;
        let result: ReturnType<MicrophoneRecording['finish']>;
        try {
          result = current.capture.finish();
        } catch (error) {
          fail(error);
          return;
        } finally {
          releaseTake(); stopPreview(); setRecording(false);
        }
        if (!result) {
          setMessage(L('録音できる音声がありませんでした。マイクを確認してもう一度お試しください。','No audio was captured. Check your microphone and try again.','おとが とれなかったよ。マイクを かくにんして もういちど ためしてね。'));
          return;
        }
        const clip: Clip = {id: newId(), ...result, start: timing.bars[fromBar].startStep/4,
          trimStart: 0, trimEnd: Math.floor(result.duration * 100) / 100};
        if (newTrack) {
          patch(p => ({...p, tracks: [...p.tracks, {...target, clips: [clip]}]}));
          setTrackId(target.id);
        } else {
          patchTrack(target.id, t => ({...t, clips: [...t.clips, clip]}));
        }
        setMessage(L('録音をトラックに追加しました。','Recording added to the track.','ろくおんを トラックに いれたよ。'));
      };
      current = {capture, stream, restoreAudio, finish};
      take.current = current;
      if (monitor) {
        const mic = capture.input;
        const output = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value=-13;limiter.knee.value=0;limiter.ratio.value=20;
        limiter.attack.value=.003;limiter.release.value=.09;
        output.gain.value=.16;
        // Monitoring uses its own effects chain. Recorded takes stay dry.
        let processed = connectRecordingEffects(ctx, output, target.effects, project.bpm);
        let frame = 0;
        current.updateMonitor = effects => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const next = connectRecordingEffects(ctx, output, effects, project.bpm);
            mic.disconnect(processed.input); processed.dispose(); processed = next; mic.connect(processed.input);
          });
        };
        current.stopMonitor = () => {
          cancelAnimationFrame(frame); mic.disconnect(processed.input); processed.dispose(); output.disconnect(); limiter.disconnect();
        };
        mic.connect(processed.input);
        output.connect(limiter).connect(ctx.destination);
      }
      if (mix) startPreview(ctx, mix, fromBar, false);
      setRecording(true);
      current.timeout = window.setTimeout(finish, maxSeconds * 1000);
      stream.getAudioTracks().forEach(input => input.addEventListener('ended', finish, {once: true}));
      if (!stream.active) finish();
    } catch (error) {
      if (current && take.current === current) {
        releaseTake();
        stopPreview();
      }
      throw error;
    } finally {
      if (!current) {
        capture?.dispose();
        stream?.getTracks().forEach(input => input.stop());
        restoreAudio();
      }
    }
  });
  const add = () => {
    const t = makeTrack(instrument, trackName(instrument) + ' ' + (project.tracks.length + 1));
    patch(p => ({...p, tracks: [...p.tracks, t]})); setTrackId(t.id); setPanel('edit');
  };
  const remove = () => {
    if (removeConfirm === 'track') {
      const remaining = project.tracks.filter(t => t.id !== track.id);
      if (remaining.length) { patch(p => ({...p, tracks: remaining})); setTrackId(remaining[0].id); }
    } else if (removeConfirm === 'project') void run(async () => {
      await library.deleteProject(project.id); await refresh(); useProject(blank());
    });
    setRemoveConfirm(null);
  };
  const audition = async (voice: Track, note: Omit<Note,'step'>) => {
    const token = generation.current;
    try {
      const ctx=await getContext();
      const sample=recordedVoice(voice.instrument,note.pitch,note.octave);if(sample)await loadRecordedSample(ctx,sample.path);
      if (alive.current && token===generation.current) auditionNote(ctx,voice,{...note,step:0},project.bpm);
    } catch { /* Editing remains available when audio output is not available. */ }
  };
  const limitLength=(step:number,value:number)=>Math.min(timing.totalSteps-step,quantizeNoteLength(value));
  const commitLength=(original:Note,value:number)=>{
    if(sequenceLocked)return;
    const current=track.notes.find(n=>noteMatches(n,original.step,original.pitch,original.octave));
    if(!current)return;
    const length=limitLength(current.step,value);
    if(length===(current.length??1))return;
    const next={...current,length};
    live.current?.updateNote(track,next.step,next.pitch,next);
    patchTrack(track.id,t=>({...t,notes:t.notes.map(n=>noteMatches(n,next.step,next.pitch,next.octave)?next:n)}));
  };
  const beginLength=(e:React.PointerEvent<HTMLSpanElement>,note:Note,layout:string)=>{
    if(sequenceLocked||e.button!==0||gridZoom.gestureActive()||lengthGesture.current)return;
    const grid=e.currentTarget.closest('.ms-grid');
    const cell=grid&&Array.from(grid.querySelectorAll<HTMLElement>('[data-note-cell]')).find(el=>el.offsetWidth>0);
    if(!grid||!cell)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const stepWidth=cell.getBoundingClientRect().width+parseFloat(getComputedStyle(grid).columnGap);
    lengthGesture.current={pointerId:e.pointerId,note,x:e.clientX,stepWidth,layout};
  };
  const resizeValue=(e:React.PointerEvent<HTMLSpanElement>,drag:LengthGesture)=>
    limitLength(drag.note.step,(drag.note.length??1)+(e.clientX-drag.x)/drag.stepWidth);
  const moveLength=(e:React.PointerEvent<HTMLSpanElement>)=>{
    const drag=lengthGesture.current;
    if(!drag||drag.pointerId!==e.pointerId||gridZoom.gestureActive())return;
    setLengthDraft({key:lengthNoteKey(drag.note),length:resizeValue(e,drag),layout:drag.layout});
  };
  const finishLength=(e:React.PointerEvent<HTMLSpanElement>,cancel=false)=>{
    const drag=lengthGesture.current;
    if(!drag||drag.pointerId!==e.pointerId)return;
    cancelLength();
    if(!cancel&&!gridZoom.gestureActive())commitLength(drag.note,resizeValue(e,drag));
  };
  const editNote = (step: number, pitch: number) => {
    if(sequenceLocked)return;
    const drums=isDrumInstrument(track.instrument),octave=drums?0:noteOctave;
    const matches=(n:Note)=>drums?n.step===step&&n.pitch===pitch:noteMatches(n,step,pitch,octave);
    const existing=track.notes.some(matches);
    if(!existing&&!drums&&editorNoteMidi(track.instrument,pitch,octave)===undefined)return;
    const length=drums?1:limitLength(step,noteLength);
    const note={step,pitch,length,velocity:noteVelocity,octave};
    if(!existing) void audition(track,note);
    live.current?.updateNote(track,step,pitch,existing?undefined:note,octave);
    patchTrack(track.id,t=>({...t, notes:drums?(existing?t.notes.filter(n=>!matches(n)):[...t.notes,note]):
      toggleNote(t.notes,step,pitch,length,noteVelocity,octave)}));
  };
  const copySelectedBar = () => {
    const block=copyBarBlock(track,bar,timing);
    if(sequenceLocked||!block)return;
    setBarClipboard(block);
    setMessage(L(`小節 ${bar+1} をコピーしました。他の小節を選んで貼り付けられます。`,
      `Bar ${bar+1} copied. Select another bar to paste it.`,`しょうせつ ${bar+1} を コピーしたよ。べつの しょうせつに はりつけられるよ。`));
  };
  const commitBarPaste = (target:Track,targetBar:number,block:BarBlock,confirmed=false) => {
    if(sequenceLocked||targetBar>=project.bars)return;
    const plan=planBarPaste(target,targetBar,block,timing);
    if(plan.status==='out-of-range'){
      setMessage(isDrumInstrument(target.instrument)?L('ドラムは4行です。使えない音があるため、貼り付けませんでした。',
        'Drums have four rows. Some notes do not fit, so nothing was pasted.',
        'ドラムは 4ぎょうです。はいらない おとが あるので、はりつけなかったよ。'):
        L('貼り付け先の楽器で鳴らせない音があるため、変更しませんでした。',
          'Some notes are outside the destination instrument’s range. Nothing was changed.',
          'はりつける がっきで ならない おとが あるので、そのままに したよ。'));
      return;
    }
    if(plan.status==='too-long'){
      setMessage(L('貼り付け先の小節が短いため、変更しませんでした。','The destination bar is too short. Nothing was changed.','はりつける しょうせつが みじかいので、そのままに したよ。'));
      return;
    }
    if(plan.status!=='ready')return;
    if(!plan.removed.length&&!plan.added.length){
      setMessage(L('この小節には同じ内容が入っています。','This bar already contains the same notes.','この しょうせつには おなじ おとが はいっているよ。'));
      return;
    }
    if(!confirmed&&(plan.replaceCount>0||plan.crossing)){
      setPendingPaste({trackId:target.id,bar:targetBar,block,replaceCount:plan.replaceCount,crossing:plan.crossing});
      return;
    }
    // Cancel replaced notes first, including those already queued in the audio lookahead.
    for(const n of plan.removed) live.current?.updateNote(target,n.step,n.pitch,undefined,n.octave);
    for(const n of plan.added) live.current?.updateNote(target,n.step,n.pitch,n);
    patchTrack(target.id,t=>({...t,notes:plan.notes}));
    setMessage(L(`小節 ${targetBar+1} に貼り付けました。`,`Pasted into bar ${targetBar+1}.`,`しょうせつ ${targetBar+1} に はりつけたよ。`));
  };
  const confirmBarPaste = () => {
    if(!pendingPaste)return;
    const target=project.tracks.find(t=>t.id===pendingPaste.trackId);
    if(target)commitBarPaste(target,pendingPaste.bar,pendingPaste.block,true);
    setPendingPaste(null);
  };
  const playableTrack=track.instrument==='recording' ? project.tracks.find(t=>t.instrument!=='recording') : track;
  useEffect(()=>{
    perfCursor.current={step:0,previous:0,last:0};
    setPerformanceStep(0);
  },[playableTrack?.id,bar,barStart,barSize,recordPerformance]);
  const performNote=(pitch:number,velocity:number,octave:number)=>{
    if(!playableTrack||historyLocked)return;
    const drums=isDrumInstrument(playableTrack.instrument);
    octave=drums?0:noteOctaveValue(octave);
    if(!drums&&editorNoteMidi(playableTrack.instrument,pitch,octave)===undefined)return;
    void audition(playableTrack,{pitch,velocity,octave,length:noteLength});
    if(!recordPerformance)return;
    const {step,previous,last}=perfCursor.current;
    const now=performance.now();
    // Nearly simultaneous keys are one chord in step-record mode.
    const chord=step>0&&now-last<85;
    if(!live.current&&step>=barSize&&!chord)return;
    const position=live.current?.currentStep() ?? (barStart+(chord?previous:step));
    if(!live.current&&!chord){
      perfCursor.current={step:step+1,previous:step,last:now};
      setPerformanceStep(step+1);
    }
    const note={step:position,pitch,velocity,octave,length:isDrumInstrument(playableTrack.instrument)?1:limitLength(position,noteLength)};
    live.current?.updateNote(playableTrack,position,pitch,undefined,octave);
    live.current?.updateNote(playableTrack,position,pitch,note);
    patchTrack(playableTrack.id,t=>({...t,notes:[...t.notes.filter(n=>drums?n.step!==position||n.pitch!==pitch:!noteMatches(n,position,pitch,octave)),note]}),'performance');
  };
  const drumTrack=isDrumInstrument(track.instrument);
  useEffect(()=>{
    const ctx=context.current;if(!ctx)return;
    const rows=recordedDrumLanes(track.instrument)?.length??1;
    for(let pitch=0;pitch<rows;pitch++){
      const sample=recordedVoice(track.instrument,pitch);
      if(sample)void loadRecordedSample(ctx,sample.path).catch(()=>{});
    }
  },[track.instrument]);
  const pitchNames=language===1?PITCHES:pitchJa;
  const pitches=drumTrack?drumLabels(track.instrument,language).map((name,pitch)=>({name:String(name),pitch})):
    [...editorScalePitches(editorScale)].reverse().map(pitch=>({name:pitchNames[pitch],pitch}));
  const outOfRangeText=L('この楽器の音域外','Outside this instrument’s range','この がっきでは ならない おと');
  const anyUnavailable=!drumTrack&&pitches.some(({pitch})=>editorNoteMidi(track.instrument,pitch,noteOctave)===undefined);
  const rowByPitch=new Map(pitches.map(({pitch},index)=>[pitch,index]));
  const labelsByPitch=new Map(pitches.map(({name,pitch})=>[pitch,name]));
  const barNotes=track.notes.filter(n=>n.step<barEnd&&n.step+(n.length??1)>barStart);
  const octaveBarNotes=drumTrack?barNotes:barNotes.filter(n=>noteOctaveValue(n.octave)===noteOctave);
  const hiddenBarNotes=drumTrack||editorScale==='all'?0:octaveBarNotes.filter(n=>!rowByPitch.has(n.pitch)).length;
  const overlayProps={notes:octaveBarNotes,rowByPitch,labelsByPitch,totalSteps:timing.totalSteps,timing,draft:lengthDraft,
    locked:sequenceLocked,L,onDown:beginLength,onMove:moveLength,onEnd:finishLength,onCommit:commitLength};
  const goBar = (next: number) => {
    setBar(Math.max(0, Math.min(project.bars-1, next))); setGridHalf(0);
  };
  const chooseTrack = (id: string, targetBar?: number) => {
    setTrackId(id); if (targetBar !== undefined) goBar(targetBar); setPanel('edit');
  };
  const tabs = [
    ['tracks', ListMusic, L('トラック','Tracks','トラック')],
    ['edit', Piano, L('エディター','Editor','エディター')],
    ['perform', Keyboard, L('演奏','Play instruments','えんそう')],
    ['mix', SlidersHorizontal, L('ミックス','Mixer','ミックス')],
    ['song', FolderOpen, L('曲の管理','Song','きょく')],
    ['arrange', AudioLines, L('編曲','Arrange','へんきょく')],
    ['export', Download, L('出力・BGM','Export','かきだし')],
  ] as const;
  const saveLabel=L('曲を保存','Save song','きょくを ほぞん');
  const recordLabel=recording ? L('■ 録音を終了','■ Finish recording','■ ろくおんを とめる') : L('● マイクで録音','● Record microphone','● マイクで ろくおん');
  const closeLabel=L('閉じる','Close','とじる');
  const family=instrumentFamily(track.instrument);
  const TrackIcon=instrumentIcons[family];
  const location=locateMeterStep(timing,Math.max(0,playStep));
  const niceName=project.name.trim() || L('タイトル未設定','Untitled','なまえなし');
  const hasSong=hasMaterial(project);
  return <section className="music-studio" aria-label={title} data-panel={panel} data-recording={recording} onKeyDown={e=>{
    const action=studioHistoryShortcut(e.nativeEvent);
    if(action&&navigateHistory(action))e.preventDefault();
  }}>
    <header className="ms-top">
      <div className="ms-brand"><span className="ms-logo"><AudioLines size={20} aria-hidden="true"/></span>
        <div><small>LEARNING ROGUE</small><h2 title={title}>{L('ミュージッククリエイター','Music Creator','ミュージッククリエイター')}</h2></div>
      </div>
      <div className="ms-current" title={niceName}><strong>{niceName}</strong>{dirty && <i aria-label={L('未保存','Unsaved','ほぞんしていません')}/>}</div>
      <div className="ms-actions">
        <StudioHistoryButtons language={language} canUndo={history.canUndo} canRedo={history.canRedo}
          disabled={historyLocked} onUndo={()=>navigateHistory('undo')} onRedo={()=>navigateHistory('redo')}/>
        <button type="button" className="ms-save" title={saveLabel} aria-label={saveLabel} disabled={working} onClick={() => void run(save)}>
          <Save size={17} aria-hidden="true"/><span>{L('保存','Save','ほぞん')}</span>
        </button>
        <button type="button" className="ms-icon" data-gamepad-back title={closeLabel} aria-label={closeLabel} onClick={onClose}><X size={19} aria-hidden="true"/></button>
      </div>
    </header>
    <div className="ms-transport" role="group" aria-label={L('再生と録音','Playback and recording','さいせいと ろくおん')}>
      <div className="ms-transport-buttons">
        <button type="button" className="ms-icon ms-play" aria-label={L('▶ 曲を再生','▶ Play song','▶ きょくを きく')}
          title={L('曲を再生','Play song','きょくを きく')} disabled={working} onClick={() => void preview(0,project.bars)}><Play size={18} aria-hidden="true"/></button>
        <button type="button" className="ms-icon" aria-label={L('▶ この小節','▶ Play bar','▶ この しょうせつ')}
          title={L('選んだ小節を再生','Play selected bar','この しょうせつを きく')} disabled={working} onClick={() => void preview(bar,bar+1)}><StepForward size={18} aria-hidden="true"/></button>
        <button type="button" className="ms-icon" aria-label={L('■ 停止','■ Stop','■ とめる')}
          title={L('停止','Stop','とめる')} disabled={!playing || recording} onClick={stopPreview}><Square size={16} aria-hidden="true"/></button>
        <button type="button" className="ms-icon ms-record" aria-label={recordLabel} title={recordLabel}
          data-active={recording} disabled={!recording && (working || (track.instrument==='recording' ? track.clips.length>=MAX_CLIPS : project.tracks.length>=MAX_TRACKS))} onClick={()=>{
            if(recording) take.current?.finish();
            else { setPanel('edit'); void startRecording(); }
          }}>{recording?<Square size={16} aria-hidden="true"/>:<Mic size={17} aria-hidden="true"/>}</button>
        <button type="button" className="ms-icon" aria-label={L('くり返し','Loop','くりかえし')} title={L('くり返し','Loop','くりかえし')}
          aria-pressed={loop} disabled={working} onClick={()=>setLoop(!loop)}><Repeat2 size={18} aria-hidden="true"/></button>
      </div>
      <div className="ms-readout" aria-label={L('小節とテンポ','Bar and tempo','しょうせつと はやさ')}>
        <span><strong>{String((playing?(location?.bar??bar):bar)+1).padStart(2,'0')}</strong><small>BAR</small></span>
        <span><strong>{String(playing?(location?.beat??0)+1:1).padStart(2,'0')}</strong><small>BEAT</small></span>
        <button type="button" className="ms-tempo" title={L('曲の管理でテンポを変更','Edit tempo in Song','きょくで はやさを かえる')} onClick={()=>setPanel('song')}>
          <strong>{project.bpm}</strong><small>BPM</small></button>
      </div>
    </div>
    <nav className="ms-nav ms-nav-arrangement" aria-label={L('スタジオのパネル','Studio panels','スタジオの パネル')}>
      {tabs.map(([id,Icon,label])=><button type="button" key={id} aria-pressed={id===panel}
        data-gamepad-initial-choice={id==='tracks'||undefined} aria-controls={id==='tracks'?'ms-panel-tracks':'ms-control-pane'} onClick={()=>{if(id==='song')setMeterBar(bar);setPanel(id);}}><Icon size={16} aria-hidden="true"/><span>{label}</span></button>)}
    </nav>
    <div className="ms-work">
      <div id="ms-panel-tracks" className="ms-arrangement">
        <StudioTimeline project={project} trackId={track.id} bar={bar} playStep={playStep} working={sequenceLocked}
          trackName={trackName} L={L} chooseTrack={chooseTrack} chooseBar={goBar} changeTrackMix={changeTrackMix}
          regionEditLocked={historyLocked||playing}
          applyRegionEdit={(id,previous,next)=>{
            if(historyLocked||playing||latestProject.current.tracks.find(t=>t.id===id)!==previous)return false;
            patchTrack(id,t=>t===previous?next:t);
            return true;
          }}/>
        <div className="ms-add">
          <select aria-label={L('追加する楽器','New track instrument','ついかする がっき')} value={instrument} disabled={working} onChange={e=>setInstrument(e.currentTarget.value as Instrument)}>
            {instrumentOptions()}
          </select>
          <button type="button" className="ms-icon ms-preview-voice" disabled={working||instrument==='recording'}
            aria-label={L('追加する音色を試聴','Preview selected sound','えらんだ おとを きく')} title={L('追加する音色を試聴','Preview selected sound','えらんだ おとを きく')}
            onClick={()=>void audition({...track,instrument,gain:.75},{pitch:0,length:2,velocity:.85})}>
            <Volume2 size={16} aria-hidden="true"/>
          </button>
          <button type="button" className="ms-add-button" aria-label={L('＋ トラックを追加','＋ Add track','＋ トラックを たす')}
            disabled={working||project.tracks.length>=MAX_TRACKS} onClick={add}><Plus size={15} aria-hidden="true"/>{L('トラックを追加','Add track','トラックを たす')}</button>
          <span aria-hidden="true">{project.tracks.length} / {MAX_TRACKS}</span>
        </div>
      </div>
      <section className="ms-detail" id="ms-control-pane" data-detail={panel}>
        {(panel==='edit'||panel==='tracks')&&<>
          <header className="ms-detailbar">
            <div data-family={family} className="ms-focus-track"><TrackIcon size={16} aria-hidden="true"/><strong>{track.name || trackName(track.instrument)}</strong></div>
            <div className="ms-bar-selector">
              <button type="button" className="ms-icon" aria-label={L('前の小節','Previous bar','まえの しょうせつ')} disabled={sequenceLocked||bar===0} onClick={()=>goBar(bar-1)}><ChevronLeft size={16} aria-hidden="true"/></button>
              <select aria-label={L('小節','Bar','しょうせつ')} value={bar} disabled={sequenceLocked} onChange={e=>goBar(+e.currentTarget.value)}>
                {Array.from({length:project.bars},(_,i)=><option key={i} value={i}>{String(i+1).padStart(2,'0')}</option>)}
              </select>
              <button type="button" className="ms-icon" aria-label={L('次の小節','Next bar','つぎの しょうせつ')} disabled={sequenceLocked||bar===project.bars-1} onClick={()=>goBar(bar+1)}><ChevronRight size={16} aria-hidden="true"/></button>
            </div>
            <button type="button" className="ms-meter-chip" aria-label={L(`小節 ${bar+1} の拍子：${measure.meter.numerator}/${measure.meter.denominator}`,
                `Time signature for bar ${bar+1}: ${measure.meter.numerator}/${measure.meter.denominator}`,`しょうせつ ${bar+1} の ひょうし`)}
              disabled={working} onClick={()=>{setMeterBar(bar);setMeterScope('bar');setPanel('song');}}>
              {measure.meter.numerator}/{measure.meter.denominator}</button>
            {track.instrument!=='recording'&&pageCount>1&&<div className="ms-half" aria-label={L('拍の表示','Visible steps','はくの ひょうじ')} role="group">
              {pageCount===2?Array.from({length:2},(_,i)=><button key={i} type="button" aria-pressed={gridPage===i}
                aria-label={barSize===16 ? (i ? L('後半の8ステップ','Last 8 steps','あとの 8 ステップ') : L('前半の8ステップ','First 8 steps','はじめの 8 ステップ'))
                  : L(`ステップ ${i*8+1}–${Math.min(barSize,(i+1)*8)}`,`Steps ${i*8+1}–${Math.min(barSize,(i+1)*8)}`,`ステップ ${i*8+1}–${Math.min(barSize,(i+1)*8)}`)}
                onClick={()=>setGridHalf(i)}>{i*8+1}–{Math.min(barSize,(i+1)*8)}</button>):<select
                  aria-label={L('表示するステップ','Visible steps','ひょうじする ステップ')} value={gridPage} onChange={e=>setGridHalf(+e.currentTarget.value)}>
                  {Array.from({length:pageCount},(_,i)=><option value={i} key={i}>{i*8+1}–{Math.min(barSize,(i+1)*8)}</option>)}
                </select>}
            </div>}
            {track.instrument!=='recording'&&<BarBlockMenu key={track.id+':'+bar} L={L} bar={bar} block={barClipboard}
              locked={sequenceLocked} hasNotes={track.notes.some(note=>note.step>=barStart&&note.step<barEnd)}
              onCopy={copySelectedBar} onPaste={()=>{if(barClipboard)commitBarPaste(track,bar,barClipboard);}}/>}
          </header>
          <div className="ms-edit-body" data-record-editor={track.instrument==='recording'}>
            {track.instrument !== 'recording' ? <>
              <div className="ms-note-controls">
              {!drumTrack && <div className="ms-note-settings">
                <label>{L('置く音の長さ','New note length','おく おとの ながさ')}<select aria-label={L('置く音の長さ','New note length','おく おとの ながさ')} disabled={sequenceLocked} value={noteLength} onChange={e=>setNoteLength(+e.currentTarget.value)}>
                  {Array.from({length:MAX_NOTE_LENGTH/MIN_NOTE_LENGTH},(_,i)=>{
                    const value=(i+1)*MIN_NOTE_LENGTH;
                    return <option value={value} key={value}>{L(value+' マス',value+' steps',value+' マス')}</option>;
                  })}
                </select></label>
                <label>{L('置く音の高さ','New note octave','おく おとの たかさ')}<select aria-label={L('置く音の高さ','New note octave','おく おとの たかさ')} disabled={sequenceLocked} value={noteOctave} onChange={e=>changeEditorOctave(+e.currentTarget.value)}>
                  {[...EDITOR_OCTAVES].reverse().map(octave=><option key={octave} value={octave}>{octave>0?'+'+octave:octave===0?L('0（ふつう）','0 (default)','0（ふつう）'):octave}</option>)}
                </select></label>
                <div className="ms-octave-controls" role="group" aria-label={L('音階表示の移動','Move visible pitches','みえる おとの いどう')}>
                  <button type="button" aria-label={L('オクターブを下げる','Lower octave','オクターブを さげる')} disabled={noteOctave<=MIN_EDITOR_OCTAVE} onClick={()=>changeEditorOctave(noteOctave-1)}>↓</button>
                  <output data-visible-octave={noteOctave} aria-label={octaveDescription}>{octaveText}</output>
                  <button type="button" aria-label={L('オクターブを上げる','Raise octave','オクターブを あげる')} disabled={noteOctave>=MAX_EDITOR_OCTAVE} onClick={()=>changeEditorOctave(noteOctave+1)}>↑</button>
                </div>
                {anyUnavailable&&<small className="ms-octave-range">{outOfRangeText}</small>}
              </div>}
              <div className="ms-editor-options">
                {!drumTrack&&<label className="ms-editor-scale">{L('調・スケール','Key / scale','ちょう・スケール')}
                  <select data-editor-scale aria-label={L('調・スケール','Key / scale','ちょう・スケール')}
                    title={L('表示する音だけを絞ります。範囲外の音も再生・保存されます。','Filters visible rows only. All notes still play and save.','みえる おとだけを えらびます。ほかの おとも なり、ほぞんされます。')}
                    value={editorScale} onChange={event=>{
                      const next=event.currentTarget.value;
                      const key=parseEditorScale(next);
                      cancelLength();
                      setEditorScaleChoices(values=>({...values,[project.id]:key?editorScaleId(key.tonic,key.mode):'all'}));
                    }}>
                    <option value="all">{L('全音（半音を含む）','All notes (chromatic)','ぜんおん（はんおんも）')}</option>
                    {EDITOR_SCALE_MODES.map(mode=><optgroup key={mode} label={mode==='major'?L('長調','Major','ちょうちょう'):L('短調','Minor','たんちょう')}>
                      {EDITOR_TONICS.map(tonic=><option key={tonic} value={editorScaleId(tonic,mode)}>
                        {language===1?tonicEn[tonic]+(mode==='major'?' major':' minor'):tonicJa[tonic]+(mode==='major'?L('長調','','ちょうちょう'):L('短調','','たんちょう'))}
                      </option>)}
                    </optgroup>)}
                  </select>
                  {hiddenBarNotes>0&&<small className="ms-hidden-scale-notes" data-hidden-scale-notes={hiddenBarNotes}>
                    {L('表示外 '+hiddenBarNotes+'音（再生されます）',hiddenBarNotes+' hidden (still play)', 'みえない おと '+hiddenBarNotes+'こ（なります）')}
                  </small>}
                </label>}
                <div className="ms-editor-zoom" role="group" aria-label={L('エディターの表示幅','Editor width','エディターの ひょうじはば')}>
                  <button type="button" aria-label={L('エディターを縮小','Zoom editor out','エディターを ちいさく')} disabled={gridZoom.scale<=1} onClick={()=>gridZoom.zoomBy(.8)}>−</button>
                  <button type="button" aria-label={L('エディターを拡大','Zoom editor in','エディターを おおきく')} disabled={gridZoom.scale>=3} onClick={()=>gridZoom.zoomBy(1.25)}>+</button>
                </div>
              </div>
              <label className="ms-note-velocity">{L('置く音の強さ','New note strength','おく おとの つよさ')}<input aria-label={L('置く音の強さ','New note strength','おく おとの つよさ')} type="range" min={0.15} max={1} step={0.05} disabled={sequenceLocked} value={noteVelocity} onChange={e=>setNoteVelocity(e.currentTarget.valueAsNumber)} /></label>
              </div>
              <div className="ms-grid-scroll" ref={gridScroll} {...gridZoom.handlers}><div className="ms-grid" data-half={gridPage} data-editor-octave={drumTrack?undefined:noteOctave} data-length-blocks={!drumTrack||undefined} style={{width:`${gridZoom.scale*100}%`,'--ms-steps':barSize,'--ms-visible-steps':Math.min(8,barSize-gridPage*8)} as React.CSSProperties}>
                {drumTrack?<span/>:<span data-pitch-rail className="ms-pitch-rail-head" role="slider" tabIndex={0} aria-orientation="vertical"
                  aria-label={L('音階表示のオクターブ','Pitch display octave','みえる おとの オクターブ')} aria-valuemin={MIN_EDITOR_OCTAVE} aria-valuemax={MAX_EDITOR_OCTAVE}
                  aria-valuenow={noteOctave} aria-valuetext={octaveDescription}
                  title={L('音階欄を上へスライド：高く、下へ：低く','Slide pitch labels up for higher notes or down for lower notes','おとの なまえを うえへ：たかく、したへ：ひくく')}
                  {...octaveRail} onKeyDown={octaveKey}>↕ {octaveText}</span>}{Array.from({length:barSize},(_,i)=><small data-grid-half={Math.floor(i/8)} data-grid-hidden={Math.floor(i/8)!==gridPage||undefined} className={i%measure.beatSteps===0?'ms-beat':''} key={i}>{i%measure.beatSteps===0 ? i/measure.beatSteps+1 : '·'}</small>)}
                {pitches.map(({name,pitch})=><React.Fragment key={pitch}><span data-note-label data-note-pitch={pitch} data-pitch-rail={!drumTrack||undefined}
                  data-semitone={!drumTrack&&pitch>=8||undefined}
                  title={drumTrack?name:name+' · '+octaveDescription} {...(drumTrack?{}:octaveRail)}>{name}</span>{Array.from({length:barSize},(_,i) => {
                  const step = barStart + i;
                  const present=track.notes.some(n=>drumTrack?n.step===step&&n.pitch===pitch:noteMatches(n,step,pitch,noteOctave));
                  const unavailable=!drumTrack&&editorNoteMidi(track.instrument,pitch,noteOctave)===undefined;
                  return <button type="button" key={i} disabled={sequenceLocked||unavailable&&!present} data-note-cell data-pitch-unavailable={unavailable||undefined}
                    data-note-octave={drumTrack?undefined:noteOctave} title={unavailable?outOfRangeText:undefined} data-semitone={!drumTrack&&pitch>=8||undefined} data-grid-half={Math.floor(i/8)} data-grid-hidden={Math.floor(i/8)!==gridPage||undefined} className={i%measure.beatSteps===0?'ms-beat':''} data-playing={playStep===step||undefined}
                    aria-label={name+' '+(bar+1)+':'+(i+1)+(drumTrack||noteOctave===0?'':' · '+octaveDescription)} aria-pressed={present}
                    onClick={()=>editNote(step,pitch)} />;
                })}</React.Fragment>)}
                {!drumTrack&&<>
                  <NoteLengthOverlay {...overlayProps} windowStart={barStart} count={barSize} layout="full"/>
                  <NoteLengthOverlay {...overlayProps} windowStart={barStart+gridPage*8} count={Math.min(8,barSize-gridPage*8)} layout="half"/>
                </>}
              </div></div>
            </> : <div className="ms-recording">
              <p>{L('この小節からマイクで歌声や楽器を録音します。録音は端末内に保存され、送信されません。重ね録りにはヘッドホンを使ってね。','Record vocals or instruments from this bar. Audio stays on this device. Use headphones when recording over the mix.','この しょうせつから うたや がっきを ろくおんするよ。おとは この たんまつだけに のこるよ。かさねどりには ヘッドホンを つかってね。')}</p>
              <div className="ms-tools"><label className="ms-check"><input type="checkbox" checked={backing} disabled={working} onChange={e=>setBacking(e.currentTarget.checked)} />{L('他の音を聴きながら録音','Record over the mix','おとを ききながら ろくおん')}</label>
              </div>
              <div className="ms-tools">
                <input hidden ref={audioPicker} type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac" onChange={event=>{
                  const file=event.currentTarget.files?.[0];event.currentTarget.value='';
                  if(file&&!working)void addAudioFile(file);
                }}/>
                <button type="button" disabled={working||track.clips.length>=MAX_CLIPS} onClick={()=>audioPicker.current?.click()}>
                  <Upload size={14} aria-hidden="true"/> {L('音声を読み込む','Import audio','おとを よみこむ')}
                </button>
              </div>
              <RecordingEffectsPanel effects={track.effects} monitor={monitor} disabled={busy||playing&&!recording} monitorLocked={recording} language={language}
                onEffects={effects=>{take.current?.updateMonitor?.(effects);patchTrack(track.id,t=>({...t,effects}),'recording-effects');}} onMonitor={enabled=>{
                  if(!enabled&&take.current){take.current.stopMonitor?.();take.current.stopMonitor=undefined;take.current.updateMonitor=undefined;}
                  setMonitor(enabled);
                }}/>
              {track.clips.map((clip,i)=><div className="ms-tools ms-clip" key={clip.id}>
                <strong>{L('テイク','Take','テイク')} {i+1}</strong>
                <label>{L('開始位置（拍）','Start (beats)','はじまり（はく）')}<input aria-label={L('開始位置（拍）','Start (beats)','はじまり（はく）')} type="range" min={0} max={timing.totalSteps/4-0.25} step={0.25} value={clip.start} disabled={working} onChange={e=>{const start=e.currentTarget.valueAsNumber;patchClip(clip.id,c=>({...c,start}),'start');}} /> {clip.start}</label>
                <label>{L('切り出し開始（秒）','Trim start (s)','きりだし はじめ')}<input aria-label={L('切り出し開始（秒）','Trim start (s)','きりだし はじめ')} type="range" min={0} max={Math.max(0,Math.floor((clip.trimEnd-0.09)*100)/100)} step={0.01} value={clip.trimStart} disabled={working} onChange={e=>{const trimStart=e.currentTarget.valueAsNumber;patchClip(clip.id,c=>({...c,trimStart}),'trimStart');}} /> {clip.trimStart.toFixed(2)}</label>
                <label>{L('切り出し終了（秒）','Trim end (s)','きりだし おわり')}<input aria-label={L('切り出し終了（秒）','Trim end (s)','きりだし おわり')} type="range" min={Math.min(trimMax(clip),clip.trimStart+0.09)} max={trimMax(clip)} step={0.01} value={clip.trimEnd} disabled={working} onChange={e=>{const trimEnd=e.currentTarget.valueAsNumber;patchClip(clip.id,c=>({...c,trimEnd}),'trimEnd');}} /> {clip.trimEnd.toFixed(2)}</label>
                <button type="button" disabled={working} onClick={()=>patchTrack(track.id,t=>({...t, clips:t.clips.filter(c=>c.id!==clip.id)}))}>{L('テイクを削除','Remove take','テイクを けす')}</button>
              </div>)}
            </div>}
          </div>
        </>}
        {panel==='perform'&&<div className="ms-form ms-perform">
          <h3>{L('デジタル楽器','Digital instruments','デジタル がっき')}</h3>
          {playableTrack?<><div className="ms-tools">
            <label>{L('演奏するトラック','Performance track','えんそうする トラック')}<select value={playableTrack.id}
              disabled={sequenceLocked} onChange={e=>setTrackId(e.currentTarget.value)}>
              {project.tracks.filter(t=>t.instrument!=='recording').map(t=><option value={t.id} key={t.id}>{t.name || trackName(t.instrument)}</option>)}
            </select></label>
            <button type="button" aria-pressed={recordPerformance} disabled={historyLocked} onClick={()=>{
              history.endGroup();setRecordPerformance(!recordPerformance);
            }}>{L('演奏を記録','Record played notes','えんそうを きろく')}</button>
            {recordPerformance&&<span role="status">{playing
              ? L('再生位置に記録中','Recording at playhead','さいせい いちに きろくちゅう')
              : performanceStep<barSize ? L(`小節 ${bar+1} · ステップ ${performanceStep+1}`,`Bar ${bar+1} · Step ${performanceStep+1}`,`しょうせつ ${bar+1} · ステップ ${performanceStep+1}`)
              : L('この小節の記録は完了しました。','This bar is full.','この しょうせつの きろくは おわりです。')}</span>}
          </div>
          <PerformancePanel L={L} instrument={playableTrack.instrument} onNote={performNote} disabled={historyLocked}
            onPrepareAudio={()=>{void getContext().catch(()=>{});}}/></>
          : <p>{L('演奏するには楽器トラックを追加してください。','Add an instrument track to play.','えんそうするには がっきトラックを たしてね。')}</p>}
        </div>}
        {panel==='song'&&<div className="ms-form">
          <h3>{L('曲の管理','Song settings','きょくの かんり')}</h3>
          <p>{L('曲名、テンポ、小節数を設定し、この端末に保存できます。','Name your song, set the tempo and length, and save it on this device.','きょくの なまえ、はやさ、ながさを きめて、この たんまつに ほぞんできるよ。')}</p>
    <div className="ms-fields">
      <label>{L('曲名','Song name','きょくの なまえ')}<input aria-label={L('曲名','Song name','きょくの なまえ')} disabled={working} maxLength={80} value={project.name} onChange={e => {const name=e.currentTarget.value; patch(p => ({...p,name}));}} /></label>
      <label>{L('保存した曲','Saved songs','ほぞんした きょく')}<select aria-label={L('保存した曲','Saved songs','ほぞんした きょく')} disabled={working} value={saved.some(p => p.id === project.id) ? project.id : ''} onChange={e => {
        const next = saved.find(p => p.id === e.currentTarget.value); if (next) changeProject(next);
      }}><option value="">{L('曲を選ぶ','Choose a song','きょくを えらぶ')}</option>{saved.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <button type="button" disabled={working} onClick={() => changeProject(blank())}>{L('＋ 新しい曲','＋ New song','＋ あたらしい きょく')}</button>
      <button type="button" disabled={working || !saved.some(p => p.id === project.id)} onClick={() => setRemoveConfirm('project')}>{L('曲を削除','Delete song','きょくを けす')}</button>
    </div>

          <div className="ms-tools ms-tempo-tools">
            <button type="button" aria-pressed={metronome} disabled={recording} onClick={()=>{
              metronomeRef.current=!metronomeRef.current;setMetronome(metronomeRef.current);
            }}><Timer size={14} aria-hidden="true"/> {L('メトロノーム','Metronome','メトロノーム')}</button>
            <button type="button" disabled={working} onClick={tapBpm}>{L('タップでテンポ','Tap tempo','たたいて はやさを きめる')}</button>
          </div>
          <div className="ms-fields">
      <label>{L('速さ BPM','Tempo BPM','はやさ BPM')}<input aria-label={L('速さ BPM','Tempo BPM','はやさ BPM')} type="range" min={60} max={180} disabled={working} value={project.bpm} onChange={e => {const bpm=e.currentTarget.valueAsNumber;patch(p => ({...p,bpm}),'tempo-slider');}} />{project.bpm}</label>
      <label>{L('曲の長さ（小節）','Length (bars)','きょくの ながさ')}<select aria-label={L('曲の長さ（小節）','Length (bars)','きょくの ながさ')} disabled={working} value={project.bars} onChange={e => {
        const bars=+e.currentTarget.value;setBar(b => Math.min(b,bars-1));setGridHalf(0);patch(p => ({...p,bars}));
      }}>{Array.from({length: MAX_BARS}, (_,i) => i + 1).map(n => <option key={n}>{n}</option>)}</select></label>

          </div>
          <MeterSettings song={normalizeMeter(project.meter)} measure={timing.bars[meterBar].meter} override={Boolean(project.barMeters?.[meterBar])}
            scope={meterScope} onScope={setMeterScope} bar={meterBar} bars={project.bars} onBar={setMeterBar} locked={working} L={L}
            onApply={(scope,meter)=>{
              if(working)return;
              setGridHalf(0);
              if(scope==='bar')setBar(meterBar);
              patch(p=>scope==='song'?{...p,meter}:{...p,barMeters:{...p.barMeters,[meterBar]:meter}});
            }}
            onReset={()=>{
              if(working)return;
              setGridHalf(0);
              setBar(meterBar);
              patch(p=>{const barMeters={...p.barMeters};delete barMeters[meterBar];return {...p,barMeters};});
            }}/>
        </div>}
        {panel==='mix'&&<div className="ms-form">
          <h3>{L('トラックのミックス','Track mixer','トラックの ミックス')}</h3>
          <label>{L('選択するトラック','Selected track','えらぶ トラック')}
            <select aria-label={L('選択するトラック','Selected track','えらぶ トラック')} value={track.id} disabled={working} onChange={e=>setTrackId(e.currentTarget.value)}>
              {project.tracks.map(t=><option key={t.id} value={t.id}>{t.name || trackName(t.instrument)}</option>)}
            </select>
          </label>
      <div className="ms-fields">
        <label>{L('トラック名','Track name','トラックの なまえ')}<input aria-label={L('トラック名','Track name','トラックの なまえ')} maxLength={48} disabled={working} value={track.name} onChange={e => {const name=e.currentTarget.value;patchTrack(track.id,t=>({...t,name}),'name');}} /></label>
        {track.instrument!=='recording'&&<label>{L('音色','Sound','おと')}
          <select aria-label={L('音色','Sound','おと')} disabled={working} value={track.instrument} onChange={e=>{
            const next=e.currentTarget.value as Instrument;
            if(drumTrack&&track.notes.some(note=>note.pitch>=drumPitchCount(next)))setMessage(L(
              'このキットにない行は鳴りません。音符は消えず、元のキットに戻すと鳴ります。',
              'Rows unavailable in this kit are silent. Switch back to recover their sound.',
              'この キットに ない ぎょうは なりません。もとの キットに もどすと なります。'));
            patchTrack(track.id,t=>{
              const before=trackName(t.instrument), tail=t.name.slice(before.length);
              const automatic=t.name===before||t.name.startsWith(before)&&/^ \d+$/.test(tail);
              return {...t,instrument:next,name:automatic?trackName(next)+tail:t.name};
            });
          }}>{instrumentOptions(i=>i!=='recording'&&isDrumInstrument(i)===drumTrack)}</select>
        </label>}
        <label>{L('音量','Volume','おんりょう')}<input aria-label={L('音量','Volume','おんりょう')} type="range" min={0} max={1} step={0.01} disabled={working} value={track.gain} onChange={e => {const gain=e.currentTarget.valueAsNumber;patchTrack(track.id,t=>({...t,gain}),'gain');}} /></label>
        <label>{L('音の左右','Stereo pan','おとの ひだり・みぎ')}<input aria-label={L('音の左右','Stereo pan','おとの ひだり・みぎ')} type="range" min={-1} max={1} step={0.01} disabled={working} value={track.pan} onChange={e => {const pan=e.currentTarget.valueAsNumber;patchTrack(track.id,t=>({...t,pan}),'pan');}} /></label>
        <button type="button" disabled={working} aria-pressed={track.muted} onClick={() => patchTrack(track.id,t=>({...t,muted:!t.muted}))}>{L('消音','Mute','おとを けす')}</button>
        <button type="button" disabled={working} aria-pressed={track.solo} onClick={() => patchTrack(track.id,t=>({...t,solo:!t.solo}))}>{L('この音だけ','Solo','この おとだけ')}</button>
        <button type="button" disabled={working || project.tracks.length === 1} onClick={() => setRemoveConfirm('track')}>{L('トラックを削除','Delete track','トラックを けす')}</button>
      </div>

        </div>}
        {panel==='arrange'&&<div className="ms-arrange-workspace">
          <div className="ms-arrange-mode" role="group" aria-label={L('曲の作り方','Ways to create','きょくの つくりかた')}>
            <button type="button" aria-pressed={arrangeMode==='arrange'} onClick={()=>setArrangeMode('arrange')}>{L('メロディーを編曲','Arrange a melody','メロディを へんきょく')}</button>
            <button type="button" aria-pressed={arrangeMode==='compose'} onClick={()=>setArrangeMode('compose')}>{L('ジャンルから作曲','Compose by genre','ジャンルから さっきょく')}</button>
          </div>
          {arrangeMode==='arrange'?<ArrangementPanel project={project} language={language} trackId={trackId} scale={arrangementScale} working={working} onCreate={openArrangement}/>
          :<SongComposer language={language} working={working} onCreate={next=>openCreatedSong(next,'compose')}/>}
        </div>}
      {panel==='export'&&<div className="ms-form ms-export">
      <h3>{L('書き出し・ゲームのBGM','Export and game BGM','かきだし・ゲームの BGM')}</h3>
      <div className="ms-tools"><button type="button" disabled={working || !hasSong} onClick={()=>void exportWav()}>{L('WAVを書き出す','Export WAV','WAVを かきだす')}</button>
        <button type="button" disabled={working||!hasMidiMaterial(project)} onClick={()=>void exportMidi()}>{L('MIDIを書き出す','Export MIDI','MIDI を かきだす')}</button>
        <label>{L('本編の場面','Game scene','ほんぺんの ばめん')}<select aria-label={L('本編の場面','Game scene','ほんぺんの ばめん')} value={scene} disabled={working} onChange={e=>setScene(e.currentTarget.value as Scene)}>{SCENES.map(([id,...name])=><option key={id} value={id}>{name[language]}</option>)}</select></label>
        <button type="button" disabled={working || !hasSong} onClick={()=>void run(async()=>{
          const wav=toWav(await renderProject(project));
          if (!alive.current) return;
          await library.setScene(scene, project.name.trim() || title, wav); await refresh();
          setMessage(L('選んだ場面のBGMに設定しました。','Assigned to the selected scene.','えらんだ ばめんの BGMに したよ。'));
        })}>{L('この曲をBGMにする','Use this song','この きょくを BGMに する')}</button>
        <button type="button" disabled={working || !sceneLabels[scene]} onClick={()=>void run(async()=>{await library.resetScene(scene);await refresh();})}>{L('標準BGMに戻す','Restore default','もとの BGMに もどす')}</button>
      </div>
      <p>{L('使用中のBGM','Current BGM','つかっている BGM')}: {sceneLabels[scene] ?? L('標準曲','Default','もとの きょく')}</p>
    </div>}
      </section>
    </div>
    <footer className="ms-status" role="status" title={message}>
      <i data-live={recording||playing} aria-hidden="true"/>
      <span>{recording ? L('録音中…','Recording…','ろくおんちゅう…') : busy ? L('処理中…','Working…','しょりちゅう…') : message || (playing ? L('再生中','Playing','さいせいちゅう') : L('準備完了','Ready','じゅんび OK'))}</span>
    </footer>
    {pendingPaste&&<div className="ms-alert-layer"><div className="ms-alert" role="alertdialog" aria-modal="true"
      aria-labelledby="ms-paste-title" aria-describedby="ms-paste-warning" onKeyDown={e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setPendingPaste(null);}
        if(e.key==='Tab'){e.preventDefault();const actions=e.currentTarget.querySelectorAll('button');(document.activeElement===actions[0]?actions[1]:actions[0])?.focus();}
      }}>
      <h3 id="ms-paste-title">{L('小節の貼り付け','Paste bar','しょうせつの はりつけ')}</h3>
      <div id="ms-paste-warning">
        {pendingPaste.replaceCount>0&&<p>{L(`小節 ${pendingPaste.bar+1} の音を置き換えます。よろしいですか？`,
          `Replace the notes in bar ${pendingPaste.bar+1}?`,`しょうせつ ${pendingPaste.bar+1} の おとを おきかえる？`)}</p>}
        {pendingPaste.crossing&&<p>{L('メロディとドラムでは、同じ行でも鳴る音が変わります。行の位置はそのまま貼り付けます。',
          'Melody and drums sound different on the same row. Notes will be pasted at the same row positions.',
          'メロディと ドラムは、おなじ ぎょうでも おとが かわるよ。ぎょうの いちは そのまま はりつけるよ。')}</p>}
      </div>
      <button type="button" autoFocus onClick={()=>setPendingPaste(null)}>{L('やめる','Cancel','やめる')}</button>
      <button type="button" disabled={sequenceLocked} onClick={confirmBarPaste}>{L('貼り付ける','Paste','はりつける')}</button>
    </div></div>}
    {(pendingProject||removeConfirm)&&<div className="ms-alert-layer">
    {pendingProject && <div className="ms-alert" role="alert">{L('保存していない変更があります。保存せずに別の曲を開きますか？','You have unsaved edits. Open the other song without saving?','ほぞんしていない へんこうが あるよ。ほぞんせずに べつの きょくを ひらく？')}
      <button onClick={() => useProject(pendingProject)}>{L('切り替える','Switch','きりかえる')}</button><button onClick={() => setPendingProject(undefined)}>{L('編集に戻る','Keep editing','へんしゅうに もどる')}</button></div>}
    {removeConfirm && <div className="ms-alert" role="alert">{removeConfirm === 'project' ? L('保存した曲を削除しますか？ 割り当て済みのBGMは残ります。','Delete this saved song? Assigned BGM stays.','ほぞんした きょくを けす？ BGMに した きょくは のこるよ。') : L('音や録音ごと、このトラックを削除しますか？','Delete this track and its notes or recordings?','この トラックの おとや ろくおんを けす？')}
      <button onClick={remove}>{L('削除する','Delete','けす')}</button><button onClick={() => setRemoveConfirm(null)}>{L('やめる','Cancel','やめる')}</button></div>}

    </div>}
  </section>;
}
