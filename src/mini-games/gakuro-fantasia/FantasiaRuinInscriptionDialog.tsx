import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {requestWords} from './fantasiaVillageRequestData';
import {ruinInscriptionCopy} from './fantasiaRuinInscription';
import {waterDividerWords} from './fantasiaWaterDivider';
import {discoveryCopy} from './fantasiaDiscoveryPoints';
import type {FantasiaDiscovery} from './fantasiaDiscoveryIds';

export function FantasiaRuinInscriptionDialog({lang,onClose,target,saveFailed=false}:{lang:LanguageMode;onClose:()=>void;target:FantasiaDiscovery;saveFailed?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=ref.current;
  if(dialog&&!dialog.open)dialog.showModal();
  return ()=>{if(dialog?.open)dialog.close();};
 },[]);
 const words=discoveryCopy(target);
 const text=(copy:readonly [string,string,string])=>requestWords(copy,lang);
 return <dialog ref={ref} className="gf-request-dialog gf-ruin-inscription" data-fantasia-inscription={target==='inscription'?'':undefined} data-fantasia-ridge={target==='lookout'?'':undefined}
  data-fantasia-north-overlook={target==='northOverlook'?'':undefined} data-fantasia-court-relief={target==='courtRelief'?'':undefined}
  data-fantasia-water-divider={target==='waterDivider'?'':undefined}
  aria-labelledby="gf-ruin-inscription-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <p className="gf-request-kicker">{text(words.context)}</p>
  <h2 id="gf-ruin-inscription-title">{text(words.title)}</h2>
  <p className="gf-request-body">{text(words.text)}</p>
  {target==='inscription'&&<p className="gf-request-title">{text(ruinInscriptionCopy.hint)}</p>}
  <p className="gf-request-body">{text(words.clue)}</p>
  {target==='courtRelief'&&!saveFailed&&<p className="gf-request-body" data-fantasia-divider-hint="">{text(waterDividerWords.trail)}</p>}
  {saveFailed&&<p className="gf-request-save-error" role="status" data-fantasia-discovery-save-error="">
    {text(['探索手帳に保存できませんでした。保存設定を確かめて、もう一度調べてください。',
      'Could not save to the field journal. Check storage settings, then read this again.',
      'たんけんてちょうに ほぞんできませんでした。ほぞんの せっていを たしかめて、もういちど しらべてください。'])}
  </p>}
  <footer><button type="button" data-fantasia-close-inscription={target==='inscription'?'':undefined} data-fantasia-close-ridge={target==='lookout'?'':undefined}
    data-fantasia-close-north-overlook={target==='northOverlook'?'':undefined} autoFocus onClick={onClose}>{text(ruinInscriptionCopy.back)}</button></footer>
 </dialog>;
}
