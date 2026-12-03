import {useEffect,useId,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {DEFAULT_FANTASIA_CONTROLS,MAX_FANTASIA_SENSITIVITY,MIN_FANTASIA_SENSITIVITY} from './fantasiaControlSettings';
import type {FantasiaControls} from './fantasiaControlSettings';

export default function FantasiaPauseMenu({languageMode,settings,onChange,onResume,saved}:{
 languageMode:LanguageMode;settings:FantasiaControls;onChange:(settings:FantasiaControls)=>void;onResume:()=>void;saved:boolean;
}){
 const L=(ja:string,en:string,hi:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?hi:ja;
 const heading=useId(),mouse=useId(),touch=useId(),dialog=useRef<HTMLDialogElement>(null);
 const resume=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const node=dialog.current;
  if(!node)return;
  node.showModal();resume.current?.focus();
  return ()=>node.close();
 },[]);
 return <dialog ref={dialog} className="gf-pause-menu" aria-labelledby={heading} onCancel={e=>{e.preventDefault();onResume();}}>
  <header className="gf-pause-heading">
   <span>{L('探索中','Exploration','たんけんちゅう')}</span>
   <h2 id={heading}>{L('一時停止','Paused','いちじていし')}</h2>
   <p>{L('好みの視点操作に調整できます。','Tune how looking around feels.','すきな みまわしかたに ちょうせいできます。')}</p>
  </header>
  <fieldset className="gf-look-settings">
   <legend>{L('視点操作','Look controls','してんの そうさ')}</legend>
   <label className="gf-setting-slider" htmlFor={mouse}>
    <span>{L('マウス感度','Mouse sensitivity','マウスの はんのう')}</span><output htmlFor={mouse}>{settings.mouse}%</output>
    <input id={mouse} type="range" min={MIN_FANTASIA_SENSITIVITY} max={MAX_FANTASIA_SENSITIVITY}
     value={settings.mouse} aria-valuetext={settings.mouse+'%'} onChange={e=>onChange({...settings,mouse:e.currentTarget.valueAsNumber})}/>
   </label>
   <label className="gf-setting-slider" htmlFor={touch}>
    <span>{L('タッチ視点感度','Touch look sensitivity','タッチの はんのう')}</span><output htmlFor={touch}>{settings.touch}%</output>
    <input id={touch} type="range" min={MIN_FANTASIA_SENSITIVITY} max={MAX_FANTASIA_SENSITIVITY}
     value={settings.touch} aria-valuetext={settings.touch+'%'} onChange={e=>onChange({...settings,touch:e.currentTarget.valueAsNumber})}/>
   </label>
   <label className="gf-invert-y">
    <input type="checkbox" checked={settings.invertY} onChange={e=>onChange({...settings,invertY:e.currentTarget.checked})}/>
    <span>{L('視点の上下を反転','Invert vertical look','みまわす うえ・したを さかさにする')}</span>
   </label>
  </fieldset>
  {!saved&&<p className="gf-pause-storage" role="status">{L('設定はこの回だけ反映されます。端末に保存できませんでした。','Controls are updated for this session, but could not be saved on this device.','こんかいの そうさにだけ つかいます。このたんまつに ほぞんできませんでした。')}</p>}
  <footer>
   <button type="button" onClick={()=>onChange({...DEFAULT_FANTASIA_CONTROLS})}>{L('設定を初期化','Reset controls','そうさを もとに もどす')}</button>
   <button type="button" ref={resume} className="gf-resume" onClick={onResume}>{L('探索を再開','Resume exploration','たんけんを つづける')}</button>
  </footer>
 </dialog>;
}
