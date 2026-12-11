import React,{useEffect,useState} from 'react';
import type {Meter} from './meter';
type Copy=(ja:string,en:string,hi:string)=>string;
type Props={
  song:Meter;measure:Meter;override:boolean;bar:number;bars:number;
  scope:'song'|'bar';onScope:(scope:'song'|'bar')=>void;onBar:(bar:number)=>void;
  onApply:(scope:'song'|'bar',meter:Meter)=>void;onReset:()=>void;locked:boolean;L:Copy;
};
const PRESETS=['2/4','3/4','4/4','5/4','7/4','3/8','5/8','6/8','7/8','9/8','11/8','12/8'];
export default function MeterSettings({song,measure,override,bar,bars,scope,onScope,onBar,onApply,onReset,locked,L}:Props){
  const active=scope==='song'?song:measure;
  const [numerator,setNumerator]=useState(active.numerator);
  const [denominator,setDenominator]=useState<Meter['denominator']>(active.denominator);
  useEffect(()=>{setNumerator(active.numerator);setDenominator(active.denominator);},[scope,bar,active.numerator,active.denominator]);
  const current=numerator+'/'+denominator;
  return <fieldset className="ms-meter-settings" disabled={locked} data-meter-settings>
    <legend>{L('拍子','Time signature','ひょうし')}</legend>
    <div className="ms-meter-choices" role="group" aria-label={L('拍子の適用範囲','Time signature scope','ひょうしを かえる ところ')}>
      <button type="button" aria-pressed={scope==='song'} onClick={()=>onScope('song')}>{L('曲全体の基本','Song default','きょく ぜんたい')}</button>
      <button type="button" aria-pressed={scope==='bar'} onClick={()=>onScope('bar')}>{L('小節ごと','Per bar','しょうせつ ごと')}</button>
    </div>
    {scope==='bar'&&<div className="ms-meter-bar-field">
      <strong>{L('対象の小節','Target bar','しょうせつ')}</strong>
      <div className="ms-meter-bars" role="group" aria-label={L('拍子を変える小節','Bar to change','ひょうしを かえる しょうせつ')}>
        {Array.from({length:bars},(_,i)=><button key={i} type="button" data-meter-bar={i} aria-pressed={bar===i}
          onClick={()=>onBar(i)}>{i+1}</button>)}
      </div>
    </div>}
    <div className="ms-meter-inputs">
      <label>{L('よく使う拍子','Common meters','よく つかう ひょうし')}<select aria-label={L('よく使う拍子','Common meters','よく つかう ひょうし')} value={PRESETS.includes(current)?current:'custom'}
        onChange={e=>{const [n,d]=e.currentTarget.value.split('/').map(Number);if(n&&d){setNumerator(n);setDenominator(d as Meter['denominator']);}}}>
        <option value="custom" disabled>{L('カスタム','Custom','じぶんで えらぶ')}</option>{PRESETS.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>{L('拍の数（分子）','Beats per bar','はくの かず')}<select aria-label={L('拍の数（分子）','Beats per bar','はくの かず')} value={numerator} onChange={e=>setNumerator(+e.currentTarget.value)}>
        {Array.from({length:32},(_,i)=><option key={i+1}>{i+1}</option>)}
      </select></label>
      <label>{L('1拍の音符（分母）','Beat note (denominator)','1ぱくの おんぷ')}<select aria-label={L('1拍の音符（分母）','Beat note (denominator)','1ぱくの おんぷ')} value={denominator} onChange={e=>setDenominator(+e.currentTarget.value as Meter['denominator'])}>
        {[2,4,8,16].map(d=><option key={d} value={d}>{L(d+'分音符','1/'+d+' note',d+'ぶ おんぷ')}</option>)}
      </select></label>
    </div>
    <div className="ms-meter-actions">
      <button type="button" data-apply-meter onClick={()=>onApply(scope,{numerator,denominator})}
        disabled={(!override&&scope==='bar')?false:(active.numerator===numerator&&active.denominator===denominator)}>
        {L('拍子を適用','Apply time signature','ひょうしを きめる')}</button>
      {scope==='bar'&&<button type="button" disabled={!override} onClick={onReset}>{L('この小節を基本の拍子に戻す','Use the song default for this bar','この しょうせつを きほんに もどす')}</button>}
    </div>
    <p>{scope==='song'
      ? L('個別に設定した小節はそのままです。','Bars with their own time signature keep it.','ひょうしを きめた しょうせつは そのまま。')
      : override?L('この小節は個別設定です。','This bar has its own time signature.','この しょうせつは べつの ひょうし。')
        :L('この小節は曲の基本の拍子を使っています。','This bar uses the song default.','この しょうせつは きほんの ひょうし。')}
      {' '}{L('音符と録音の時刻は変えず、小節の区切りだけを変更します。','Existing notes and recordings stay at the same time; only the bar boundaries move.','おとや ろくおんは そのまま。しょうせつの くぎりが かわるよ。')}</p>
  </fieldset>;
}
