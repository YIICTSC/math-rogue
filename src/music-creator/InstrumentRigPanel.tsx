import React from 'react';
import {AMP_CABINETS, AMP_CONTROLS, AMP_MODELS, normalizeAmpRig,type AmpCabinet,type AmpModel} from './ampRig';
import {normalizeRecordingEffects,RECORDING_EFFECTS,type RecordingEffects} from './recordingEffects';
import './instrumentRig.css';

const pedals=[
 ['compressor','COMP','#388ca9',.42],['drive','DRIVE','#cf8c2a',.48],['fuzz','FUZZ','#be5a5d',.44],
 ['octave','OCTAVE','#956bd0',.38],['tremolo','TREMOLO','#a28345',.36],['chorus','CHORUS','#36a694',.34],['delay','DELAY','#557ccc',.38],
 ['reverb','REVERB','#b66a99',.32],
] as const;
const presets=[
 ['glass-clean','きらめくクリーン','Glass clean','きらめく クリーン',{rig:{model:'glass',cabinet:'open',gain:.22,treble:.64},compressor:.28,chorus:.24,reverb:.18}],
 ['tweed-edge','夕暮れクランチ','Sunset crunch','ゆうぐれ クランチ',{rig:{model:'tweed',cabinet:'combo',gain:.53,mid:.62},drive:.36,reverb:.13}],
 ['stack-lead','稲妻リード','Lightning lead','いなずま リード',{rig:{model:'stack',cabinet:'stack',gain:.77,treble:.63},drive:.54,compressor:.42,delay:.32}],
 ['octave-dream','オクターブ・ドリーム','Octave dream','オクターブ ドリーム',{rig:{model:'tweed',cabinet:'combo',gain:.45},octave:.47,chorus:.39,delay:.33}],
 ['bass-studio','ベース・スタジオ','Studio bass','ベース スタジオ',{rig:{model:'bass',cabinet:'bass',gain:.25,bass:.65},compressor:.42}],
 ['bass-pick','ベース・ピック','Pick bass','ベース ピック',{rig:{model:'bass',cabinet:'bass',gain:.32,mid:.69,treble:.70},compressor:.3,drive:.23}],
 ['bass-grit','ベース・グリット','Grit bass','ベース グリット',{rig:{model:'bass',cabinet:'stack',gain:.49,bass:.73,mid:.59},drive:.44,compressor:.36}],
 ['bass-space','ベース・スペース','Space bass','ベース スペース',{rig:{model:'bass',cabinet:'bass',gain:.22,bass:.69},octave:.22,chorus:.53,tremolo:.28,reverb:.25}],
] as const satisfies readonly (readonly [string,string,string,string,Partial<RecordingEffects>])[];
const models={
 off:['オフ','Off','オフ'],glass:['クリーン','Glass clean','クリーン'],tweed:['ウォーム','Warm combo','ウォーム'],
 stack:['ハイゲイン','High gain','ハイゲイン'],bass:['ベース','Bass preamp','ベース'],
} as const;
const cabs={
 open:['オープンバック','Open-back','ひらいた キャビネット'],combo:['コンボ','Combo','コンボ'],
 stack:['スタック','Stack','スタック'],bass:['ベースキャブ','Bass cab','ベース キャブ'],
} as const;
const dials={
 gain:['ゲイン','Gain','ゲイン'],bass:['低音','Bass','ひくい おと'],mid:['中音','Mid','まんなかの おと'],
 treble:['高音','Treble','たかい おと'],master:['音量','Master','おんりょう'],
} as const;
type Props={effects?:RecordingEffects;disabled:boolean;language:number;onEffects:(fx:RecordingEffects)=>void};
export default function InstrumentRigPanel({effects,disabled,language,onEffects}:Props){
 const L=(text: readonly string[])=>text[language]??text[0];
 const levels=normalizeRecordingEffects(effects);
 const rig=normalizeAmpRig(levels.rig);
 const match=presets.find(([,,,,p])=>{
  const other=normalizeRecordingEffects(p);
  if(!levels.rig||!other.rig)return false;
  const expected=other.rig;
  return levels.rig.model===expected.model&&levels.rig.cabinet===expected.cabinet&&AMP_CONTROLS.every(k=>rig[k]===expected[k])
   &&RECORDING_EFFECTS.every(([k])=>levels[k]===other[k]);
 });
 const renderPedal=([key,stamp,color,suggested]:typeof pedals[number])=>{
  const label=L(RECORDING_EFFECTS.find(([x])=>x===key)!.slice(1));
  const on=levels[key]>0;
  return <li key={key} className="ms-stomp" data-rig-pedal={key} style={{'--stomp':color} as React.CSSProperties}>
   <span className="ms-stomp-title">{stamp}</span>
   <button type="button" aria-label={label} aria-pressed={on} disabled={disabled}
    onClick={()=>onEffects({...levels,[key]:on?0:suggested})}>
    <span aria-hidden="true" className="ms-stomp-led"/><span>{on?'ON':'OFF'}</span>
   </button>
   <label>{L(['量','Amount','りょう'])} <output>{Math.round(levels[key]*100)}%</output>
    <input type="range" min={0} max={1} step={.01} disabled={disabled} value={levels[key]}
      aria-label={label+' '+L(['量','amount','りょう'])} onChange={e=>onEffects({...levels,[key]:e.currentTarget.valueAsNumber})}/>
   </label>
  </li>;
 };
 return <div className="ms-instrument-rig">
  <div className="ms-rig-amp" data-rig-amp={rig.model}>
   <div className="ms-rig-amp-head">
    <strong>GAKURO SOUND LAB</strong>
    <label>{L(['アンプ','Amp','アンプ'])}<select disabled={disabled} value={rig.model}
     onChange={e=>onEffects({...levels,rig:{...rig,model:e.currentTarget.value as AmpModel}})}>
     {AMP_MODELS.map(key=><option key={key} value={key}>{L(models[key])}</option>)}
    </select></label>
    <label>{L(['キャビネット','Cabinet','キャビネット'])}<select disabled={disabled||rig.model==='off'} value={rig.cabinet}
     onChange={e=>onEffects({...levels,rig:{...rig,cabinet:e.currentTarget.value as AmpCabinet}})}>
     {AMP_CABINETS.map(key=><option key={key} value={key}>{L(cabs[key])}</option>)}
    </select></label>
   </div>
   <div className="ms-rig-dials">{AMP_CONTROLS.map(key=><label key={key}>
    <span className="ms-rig-dial" aria-hidden="true" style={{'--angle':`${rig[key]*270-135}deg`} as React.CSSProperties}/>
    <span>{L(dials[key])} <output>{Math.round(rig[key]*100)}</output></span>
    <input type="range" min={0} max={1} step={.01} disabled={disabled||rig.model==='off'} value={rig[key]}
      aria-label={L(dials[key])} onChange={e=>onEffects({...levels,rig:{...rig,[key]:e.currentTarget.valueAsNumber}})}/>
   </label>)}</div>
  </div>
  <div className="ms-rig-order" aria-label={L(['信号の順番','Signal path','おとの じゅんばん'])}>
   {L(['入力 → 前段ペダル → アンプ／キャビネット → 後段ペダル','Input → Pre-amp pedals → Amp / cabinet → Post-amp pedals','にゅうりょく → まえの ペダル → アンプ → あとの ペダル'])}
  </div>
  <ul className="ms-stomps" aria-label={L(['エフェクトペダル','Effect pedals','エフェクト ペダル'])}>{pedals.map(renderPedal)}</ul>
  <label className="ms-rig-presets">{L(['ギター・ベース音色','Guitar & bass sounds','ギター・ベースの おと'])}
   <select aria-label={L(['ギター・ベース音色','Guitar & bass sounds','ギター・ベースの おと'])} disabled={disabled} value={match?.[0]??'custom'} onChange={ev=>{
    const selected=presets.find(([id])=>id===ev.currentTarget.value);
    if(selected)onEffects({...normalizeRecordingEffects(selected[4]),bypass:levels.bypass});
   }}>
    <option disabled value="custom">{L(['カスタム','Custom','じぶんの せってい'])}</option>
    {presets.map(([id,ja,en,hi])=><option key={id} value={id}>{L([ja,en,hi])}</option>)}
   </select>
  </label>
 </div>;
}
