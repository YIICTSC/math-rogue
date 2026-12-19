import {useEffect,useRef,useState} from 'react';
import type {LanguageMode} from '../../types';
import {BINDING_ACTIONS,bindingFor,changeChronicleBinding,defaultInputProfile,keyMark,type BindingAction,type ChronicleInputProfile,type SoundChoice} from './chronicleInputs';
import {PAD_ACTIONS,REMAPPABLE_PAD_BUTTONS,changePadBinding,padBindingFor,type PadAction,type PadButton} from './chronicleGamepad';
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
const physical={
 0:['下（A）','した（A）','Bottom (A)'],1:['右（B）','みぎ（B）','Right (B)'],
 2:['左（X）','ひだり（X）','Left (X)'],3:['上（Y）','うえ（Y）','Top (Y)'],
 4:['左上ボタン（LB）','ひだりうえ（LB）','Left bumper (LB)'],5:['右上ボタン（RB）','みぎうえ（RB）','Right bumper (RB)'],
 6:['左トリガー（LT）','ひだりトリガー（LT）','Left trigger (LT)'],7:['右トリガー（RT）','みぎトリガー（RT）','Right trigger (RT)'],
 8:['ビューボタン（View）','ビューボタン','View / Select'],
 10:['左スティック押し込み','ひだりスティックを おす','Left stick click (L3)'],
 11:['右スティック押し込み','みぎスティックを おす','Right stick click (R3)'],
} as const satisfies Record<PadButton,Tri>;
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
 gamepad:['ゲームパッド','ゲームパッド','Gamepad'],
 gamepadHelp:['一般的な標準配列に対応。左スティックと十字キーの方向操作、メニュー操作は変わりません。','ひだりスティック・やじるし・メニューは そのまま。','For standard controllers. Stick, D-pad movement and menu controls stay the same.'],
 padPrompt:['割り当てるボタンを選んでください。使用中なら、ふたつの操作が入れ替わります。','ボタンを えらんでね。つかっていたら ふたつを いれかえます。','Choose a button. If it is already assigned, the two actions swap.'],
 padCancel:['選び直す','えらびなおす','Cancel choice'],
 padReset:['ゲームパッドだけ既定に戻す','ゲームパッドだけ もどす','Reset gamepad only'],
 dashSwim:['ダッシュ／潜る','ダッシュ／もぐる','Dash / Dive'],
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
 const [device,setDevice]=useState<'keyboard'|'gamepad'>('keyboard');
 const [padAction,setPadAction]=useState<PadAction|null>(null);
 const padFocus=useRef<HTMLButtonElement>(null);
 const rowFocus=useRef<HTMLButtonElement>(null);
 const actionLabel=(a:BindingAction)=>a==='dash'&&device==='gamepad'?t('dashSwim'):labels[a][i];
 const [status,setStatus]=useState<'invalid'|'stored'|'notStored'|null>(null);
 const update=(value:ChronicleInputProfile)=>setStatus(setProfile(value)?'stored':'notStored');
 const endPadChoice=()=>{setPadAction(null);rowFocus.current?.focus();};
 const switchDevice=(next:'keyboard'|'gamepad')=>{setDevice(next);setAwaiting(null);setPadAction(null);setStatus(null);};
 useEffect(()=>{if(padAction)padFocus.current?.focus();},[padAction]);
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
   } else if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(padAction)endPadChoice();else close();}
  };
  window.addEventListener('keydown',onKey,true);
  return ()=>window.removeEventListener('keydown',onKey,true);
 },[awaiting,padAction,profile,setProfile,close]);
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
    <div className="rc-device-tabs" role="group" aria-label={t('title')}>
      <button type="button" data-rc-bindings-device="keyboard" aria-pressed={device==='keyboard'} onClick={()=>switchDevice('keyboard')}>{t('keyboard')}</button>
      <button type="button" data-rc-bindings-device="gamepad" aria-pressed={device==='gamepad'} onClick={()=>switchDevice('gamepad')}>{t('gamepad')}</button>
    </div>
    {device==='keyboard'?<>
      <p role="status">{awaiting?t('prompt'):status?t(status):t('tip')}</p>
      <div className="rc-key-list">
        {BINDING_ACTIONS.map(action=><button type="button" key={action} data-rc-bind={action}
          aria-pressed={awaiting===action} onClick={()=>{setAwaiting(awaiting===action?null:action);setStatus(null);}}>
          <span>{actionLabel(action)}</span><kbd>{keyMark(bindingFor(profile,action))}</kbd>
        </button>)}
      </div>
    </>:<>
      <p>{t('gamepadHelp')}</p>
      <p role="status">{padAction?t('padPrompt'):status?t(status):''}</p>
      <div className="rc-key-list">
        {PAD_ACTIONS.map(action=><button type="button" key={action} data-rc-pad-bind={action}
          aria-expanded={padAction===action} aria-controls={padAction===action?'rc-pad-choices':undefined}
          onClick={event=>{if(padAction===action){endPadChoice();return;}rowFocus.current=event.currentTarget;setPadAction(action);setStatus(null);}}>
          <span>{actionLabel(action)}</span><kbd>{physical[padBindingFor(profile.pad,action)][i]}</kbd>
        </button>)}
      </div>
      {padAction&&<section id="rc-pad-choices" aria-label={actionLabel(padAction)}>
        <h3>{actionLabel(padAction)}</h3>
        <div className="rc-key-list rc-pad-choice-list">
        {REMAPPABLE_PAD_BUTTONS.map(button=>{
          const selected=padBindingFor(profile.pad,padAction)===button;
          const owner=PAD_ACTIONS.find(action=>padBindingFor(profile.pad,action)===button);
          return <button type="button" key={button} ref={selected?padFocus:undefined} data-rc-pad-choice={button}
            aria-pressed={selected} onClick={()=>{
              const pad=changePadBinding(profile.pad,padAction,button);
              if(pad){update({...profile,pad});endPadChoice();}
            }}>
            <span>{physical[button][i]}</span>{owner&&<small>{actionLabel(owner)}</small>}
          </button>;
        })}
        <button type="button" onClick={endPadChoice}>{t('padCancel')}</button>
        </div>
      </section>}
      <button type="button" data-rc-pref="pad-reset" onClick={()=>{endPadChoice();update({...profile,pad:{}});}}>{t('padReset')}</button>
    </>}
    <button type="button" data-rc-pref="reset" onClick={()=>{setAwaiting(null);setPadAction(null);update(defaultInputProfile());}}>{t('reset')}</button>
   </div>
 </section>;
}
