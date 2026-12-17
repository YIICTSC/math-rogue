import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {fantasiaDiscoveryTotal,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {waterDividerWords} from './fantasiaWaterDivider';
import {discoveryCopy} from './fantasiaDiscoveryPoints';
import {ruinInscriptionCopy} from './fantasiaRuinInscription';
import {requestWords} from './fantasiaVillageRequestData';

export const fieldJournalTitle=['探索手帳','Field journal','たんけんてちょう'] as const;
export function FantasiaFieldJournal({lang,discoveries,allowCourt,onClose,onExpedition}:{
  lang:LanguageMode; discoveries:readonly FantasiaDiscovery[]; allowCourt:boolean; onClose:()=>void; onExpedition?:()=>void;
}){
  const ref=useRef<HTMLDialogElement>(null);
 const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    const dialog=ref.current;
    if(dialog&&!dialog.open){dialog.showModal();heading.current?.focus({preventScroll:true});}
    return ()=>{if(dialog?.open)dialog.close();};
  },[]);
  const text=(copy:readonly [string,string,string])=>requestWords(copy,lang);
  return <dialog ref={ref} className="gf-request-dialog gf-field-journal" aria-labelledby="gf-field-journal-title"
    data-fantasia-journal="" onCancel={event=>{event.preventDefault();onClose();}}>
    <header>
    <h2 ref={heading} id="gf-field-journal-title" tabIndex={-1}>{text(fieldJournalTitle)}</h2>
    <p className="gf-request-kicker">{text(['発見','Discoveries','はっけん'])} <span data-fantasia-journal-count="">{discoveries.length}/{fantasiaDiscoveryTotal(discoveries,allowCourt)}</span></p>
    </header>
    {discoveries.length===0 ? <p className="gf-request-body">{text(['まだ記録はありません。探索で見つけて調べたことが、ここに残ります。',
      'No notes yet. Discoveries you read while exploring will appear here.',
      'まだ きろくは ありません。たんけんで みつけて しらべたことが、ここに のこります。'])}</p> :
      <ul tabIndex={0} data-fantasia-journal-list="" aria-label={text(['発見の一覧','Discovery list','はっけんの いちらん'])}>{discoveries.map(id=><li key={id} data-fantasia-journal-entry={id}>
        <strong>{text(discoveryCopy(id).title)}</strong>
        <p>{text(id==='inscription'?ruinInscriptionCopy.clue:id==='courtRelief'?waterDividerWords.trail:discoveryCopy(id).text)}</p>
      </li>)}</ul>}
    <footer>{onExpedition&&<button type="button" data-fantasia-open-expedition="" onClick={onExpedition}>{text(['旅の支度','Expedition','たびの したく'])}</button>}<button type="button" data-fantasia-close-journal="" onClick={onClose}>{text(ruinInscriptionCopy.back)}</button></footer>
  </dialog>;
}
