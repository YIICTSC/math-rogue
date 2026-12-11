import React from 'react';
import InstrumentRigPanel from './InstrumentRigPanel';
import {AudioLines} from 'lucide-react';
import './recordingEffects.css';
import {normalizeRecordingEffects, RECORDING_EFFECTS, RECORDING_PRESETS, type RecordingEffects} from './recordingEffects';

type Props = {
  effects?: RecordingEffects;
  monitor: boolean;
  disabled: boolean;
  monitorLocked?:boolean;
  language: number;
  onEffects: (settings: RecordingEffects) => void;
  onMonitor: (monitor: boolean) => void;
};

export default function RecordingEffectsPanel({effects,monitor,disabled,monitorLocked,language,onEffects,onMonitor}:Props) {
  const L = (ja:string,en:string,hi:string) => [ja,en,hi][language];
  const [view,setView]=React.useState<'rig'|'voice'>(()=>effects?.rig||!effects?'rig':'voice');
  const levels = normalizeRecordingEffects(effects);
  const groups = [
    [L('ギター系','Guitar','ギター'), ['drive','fuzz','cabinet']],
    [L('声を変える','Voice transform','こえを かえる'), ['robot','synth','arcade','radio']],
    [L('響き・動き','Space & movement','ひびき・ゆれ'), ['delay','reverb','chorus','tremolo']],
    [L('音量を整える','Dynamics','おとを ととのえる'), ['compressor']],
  ] as const;
  const matching = RECORDING_PRESETS.find(entry => {
    const preset = normalizeRecordingEffects(entry[4]);
    return (!levels.rig||levels.rig.model==='off')&&RECORDING_EFFECTS.every(([key]) => levels[key] === preset[key]);
  });
  return <section className="ms-record-fx" aria-label={L('録音エフェクト','Recording effects','ろくおん エフェクト')}>
    <h3><AudioLines size={16} aria-hidden="true"/>{L('録音エフェクト','Recording effects','ろくおん エフェクト')}</h3>
    <div className="ms-fx-top">
      {view==='voice'&&<label>{L('プリセット','Effect preset','エフェクトの くみあわせ')}
        <select aria-label={L('プリセット','Effect preset','エフェクトの くみあわせ')} disabled={disabled} value={matching?.[0] ?? 'custom'} onChange={event => {
          const next = RECORDING_PRESETS.find(entry => entry[0] === event.currentTarget.value);
          if(next) onEffects({...normalizeRecordingEffects(next[4]),bypass:levels.bypass});
        }}>
          {!matching && <option value="custom" disabled>{L('自分で調整','Custom','じぶんで せってい')}</option>}
          {RECORDING_PRESETS.map(([id,ja,en,hi])=><option key={id} value={id}>{L(ja,en,hi)}</option>)}
        </select>
      </label>}
      <label className="ms-check">
        <input type="checkbox" checked={levels.bypass} disabled={disabled} onChange={event=>onEffects({...levels,bypass:event.currentTarget.checked})}/>
        {L('バイパス（原音）','Bypass (dry)','もとの おとで きく')}
      </label>
      <label className="ms-check">
        <input type="checkbox" checked={monitor} disabled={disabled||monitorLocked&&!monitor} onChange={event=>onMonitor(event.currentTarget.checked)}/>
        {L('ヘッドホンで録音中に聴く','Monitor during recording (headphones)','ヘッドホンで ろくおんを きく')}
      </label>
    </div>
    <p>{monitor
      ? L('スピーカーを切り、ヘッドホンを使ってください。録音には原音だけを保存します。','Turn off speakers and use headphones to prevent feedback. Only the dry input is recorded.','スピーカーを きって ヘッドホンを つかってね。もとの おとだけを ろくおんするよ。')
      : L('元の録音はそのまま。効果はあとから変えられます。','The original recording stays dry. Change the effects any time.','もとの おとは そのまま。あとで エフェクトを かえられるよ。')}</p>
    <div className="ms-fx-rig-views">
      <button type="button" aria-pressed={view==='rig'} onClick={()=>setView('rig')}>{L('ギター・ベース','Guitar & bass','ギター・ベース')}</button>
      <button type="button" aria-pressed={view==='voice'} onClick={()=>setView('voice')}>{L('ボイス・そのほか','Voice & other effects','こえ・そのほか')}</button>
    </div>
    {view==='rig'?<InstrumentRigPanel effects={effects} disabled={disabled} language={language} onEffects={onEffects}/>:<details>
      <summary>{L('エフェクトを調整','Adjust effects','エフェクトを ちょうせい')}</summary>
      <div className="ms-fx-groups">
        {groups.map(([label, keys])=><fieldset key={keys[0]} className="ms-fx-group">
          <legend>{label}</legend>
          <div className="ms-fx-sliders">{keys.map(key => {
            const [,ja,en,hi] = RECORDING_EFFECTS.find(effect=>effect[0] === key)!;
            const name = L(ja,en,hi);
            return <label key={key}>
              <span>{name}<output aria-hidden="true">{Math.round(levels[key]*100)}%</output></span>
              <input type="range" min={0} max={1} step={0.01} value={levels[key]} disabled={disabled}
                aria-label={name} aria-valuetext={`${Math.round(levels[key]*100)}%`}
                onChange={event=>onEffects({...levels,[key]:event.currentTarget.valueAsNumber})}/>
            </label>;
          })}</div>
        </fieldset>)}
      </div>
      <p>{L('0%でオフ。ディレイは曲のテンポに合わせて響きます。','0% turns an effect off. Delay echoes in time with the song.','0%で オフ。やまびこは きょくの はやさに あうよ。')}</p>
    </details>}
  </section>;
}
