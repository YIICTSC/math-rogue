import {useEffect,useState} from 'react';
import type {LanguageMode} from '../../types';
import {BINDING_ACTIONS,bindingFor,changeChronicleBinding,defaultInputProfile,keyMark,type BindingAction,type ChronicleInputProfile,type SoundChoice} from './chronicleInputs';
import './chronicleInputSettings.css';
type Tri=readonly [string,string,string];
const labels={
 fold:['紙片','かみへん','Fold form'],hook:['織糸','おりいと','Thread hook'],
 impulse:['反響','はんきょう','Echo plate'],protection:['防護具','ぼうごぐ','Protective gear'],
 left:['左へ','ひだり','Left'],right:['右へ','みぎ','Right'],jump:['ジャンプ','ジャンプ','Jump'],dive:['下へ／潜る','した／もぐる','Down / Dive'],
 attack:['攻撃','こうげき','Attack'],dash:['ダッシュ','ダッシュ','Dash'],interact:['調べる','しらべる','Interact'],swap:['交代','こうたい','Quick swap'],
 cast:['術・技','じゅつ・わざ','Technique'],map:['地図','ちず','Map'],equipment:['装備','そうび','Equipment'],guide:['技の手引き','わざの てびき','Technique guide'],
 study:['問題','もんだい','Study'],party:['仲間','なかま','Party members'],
} as const satisfies Record<BindingAction,Tri>;
const words={
 title:['操作とアクセシビリティ','そうさの せってい','Controls & accessibility'],close:['閉じる','とじる','Close'],
 touch:['タッチ配置','タッチ はいち','Touch layout'],right:['標準：移動が左','ひだりで いどう','Default: movement on left'],
 left:['左手アクション：移動が右','みぎで いどう','Left-hand actions: movement on right'],
 jump:['ジャンプの長押し軽減','ジャンプの ながおしを へらす','Reduce jump holds'],
 jumpHelp:['短く押しても少し長く押した扱いにします。','みじかく おしても すこし ながく おした ことに。','A short press briefly counts as a hold.'],
 contrast:['高コントラスト表示','はっきりした いろ','High contrast'],
 sound:['ゲーム内の声と効果音','こえと おと','In-game voices and sound effects'],
 both:['声と効果音','こえと おと','Voices and effects'],voice:['声だけ','こえだけ','Voices only'],
 effects:['効果音だけ','おとだけ','Effects only'],none:['両方を止める','どちらも なし','Mute both'],
 keyboard:['キーボードの割り当て','キーの わりあて','Keyboard bindings'],
 prompt:['新しいキーを押す（Escで取消）','あたらしい キーを おす（Escで とりけし）','Press a new key (Esc to cancel)'],
 tip:['使用中のキーを選ぶと、二つの操作のキーが入れ替わります。','つかっている キーなら、ふたつを いれかえます。','Choosing an assigned key swaps the two actions.'],
 invalid:['そのキーは使えません。文字・数字・矢印・Space・Shiftを選んでください。','もじ・すうじ・やじるし・Space・Shiftを おしてね。','Choose a letter, number, arrow, Space or Shift.'],
 stored:['設定を適用しました。','せっていを かえたよ。','Settings applied.'],
 notStored:['今回は適用しましたが、端末には保存できませんでした。','いまは つかえるけど、きろくは できなかったよ。','Applied for this visit, but device storage was unavailable.'],
 reset:['既定に戻す','はじめの せっていに','Restore defaults'],
} as const satisfies Record<string,Tri>;
export const controlSettingsHeading=(language:LanguageMode)=>words.title[language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
export function ChronicleInputSettings({profile,language,setProfile,close}:{
 profile:ChronicleInputProfile;language:LanguageMode;setProfile:(profile:ChronicleInputProfile)=>boolean;close:()=>void
}){
 const i=language==='ENGLISH'?2:language==='HIRAGANA'?1:0,t=(key:keyof typeof words)=>words[key][i];
 const [awaiting,setAwaiting]=useState<BindingAction|null>(null);
 const [status,setStatus]=useState<'invalid'|'stored'|'notStored'|null>(null);
 const update=(value:ChronicleInputProfile)=>setStatus(setProfile(value)?'stored':'notStored');
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{
   if(e.repeat)return;
   if(awaiting){
    if(e.code==='Tab')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.code==='Escape'){setAwaiting(null);return;}
    const result=e.ctrlKey||e.altKey||e.metaKey?null:changeChronicleBinding(profile,awaiting,e.code);
    if(!result){setStatus('invalid');return;}
    setAwaiting(null);update(result);
   } else if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
  };
  window.addEventListener('keydown',onKey,true);
  return ()=>window.removeEventListener('keydown',onKey,true);
 },[awaiting,profile,setProfile,close]);
 return <section className="rc-controller-sheet" role="dialog" aria-modal="true" aria-label={t('title')} data-gamepad-modal>
   <div className="rc-controller-card">
    <header><h2>{t('title')}</h2><button data-gamepad-autofocus autoFocus data-gamepad-back type="button" onClick={close}>{t('close')}</button></header>
    <div className="rc-device-settings">
      <label>{t('touch')}<select data-rc-pref="hand" value={profile.hand} onChange={e=>update({...profile,hand:e.target.value==='left'?'left':'right'})}>
        <option value="right">{t('right')}</option><option value="left">{t('left')}</option>
      </select></label>
      <label>{t('sound')}<select data-rc-pref="sound" value={profile.sound} onChange={e=>update({...profile,sound:e.target.value as SoundChoice})}>
       {(['both','voice','effects','none'] as const).map(k=><option key={k} value={k}>{t(k)}</option>)}
      </select></label>
      <label><span><input data-rc-pref="jump-assist" type="checkbox" checked={profile.jumpAssist} onChange={e=>update({...profile,jumpAssist:e.target.checked})}/>{t('jump')}</span><small>{t('jumpHelp')}</small></label>
      <label><span><input data-rc-pref="contrast" type="checkbox" checked={profile.contrast} onChange={e=>update({...profile,contrast:e.target.checked})}/>{t('contrast')}</span></label>
    </div>
    <h3>{t('keyboard')}</h3>
    <p role="status">{awaiting?t('prompt'):status?t(status):t('tip')}</p>
    <div className="rc-key-list">
      {BINDING_ACTIONS.map(action=><button type="button" key={action} data-rc-bind={action}
        aria-pressed={awaiting===action} onClick={()=>{setAwaiting(awaiting===action?null:action);setStatus(null);}}>
        <span>{labels[action][i]}</span><kbd>{keyMark(bindingFor(profile,action))}</kbd>
      </button>)}
    </div>
    <button type="button" data-rc-pref="reset" onClick={()=>{setAwaiting(null);update(defaultInputProfile());}}>{t('reset')}</button>
   </div>
 </section>;
}
