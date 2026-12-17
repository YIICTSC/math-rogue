import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {fantasiaDiscoveryTotal,type FantasiaDiscovery} from './fantasiaDiscoveryIds';
import {waterDividerWords} from './fantasiaWaterDivider';
import {discoveryCopy} from './fantasiaDiscoveryPoints';
import {ruinInscriptionCopy} from './fantasiaRuinInscription';
import {requestWords} from './fantasiaVillageRequestData';

export const fieldJournalTitle=['探索手帳','Field journal','たんけんてちょう'] as const;
export function FantasiaFieldJournal({lang,discoveries,allowCourt,cavePearl,homeOwned,onClose,onExpedition}:{
  lang:LanguageMode; discoveries:readonly FantasiaDiscovery[]; allowCourt:boolean; cavePearl?:boolean; homeOwned?:boolean; onClose:()=>void; onExpedition?:()=>void;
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
    {discoveries.length===0 && !cavePearl ? <p className="gf-request-body">{text(['まだ記録はありません。探索で見つけて調べたことが、ここに残ります。',
      'No notes yet. Discoveries you read while exploring will appear here.',
      'まだ きろくは ありません。たんけんで みつけて しらべたことが、ここに のこります。'])}</p> :
      <ul tabIndex={0} data-fantasia-journal-list="" aria-label={text(['発見の一覧','Discovery list','はっけんの いちらん'])}>{discoveries.map(id=><li key={id} data-fantasia-journal-entry={id}>
        <strong>{text(discoveryCopy(id).title)}</strong>
        <p>{text(id==='inscription'?ruinInscriptionCopy.clue:id==='courtRelief'?waterDividerWords.trail:discoveryCopy(id).text)}</p>
      </li>)}
        {cavePearl&&<li data-fantasia-journal-entry="cave-pearl"><strong>{text(['潮光の真珠','Tidelight Pearl','しおひかりの しんじゅ'])}</strong>
          <p>{text(['潮光の洞窟で東西の水門を開き、奥の祭壇で発見した。','Found at the altar after opening both sluices in Tidelight Cavern.','しおひかりの どうくつで ふたつの すいもんを あけ、さいだんで みつけた。'])}</p></li>}
      </ul>}
    {homeOwned!==undefined&&<p className="gf-request-body" data-fantasia-journal-home=""><strong>{text(['風待ちの家','Windward Home','かぜまちの いえ'])}</strong><br/>
      {homeOwned?text(['出発地点の北東。家の宝箱に持ち物を預けられます。','Northeast of the starting trailhead. The chest inside holds your stored items.','しゅっぱつちてんの ほくとう。いえの はこに もちものを あずけられます。']):
      text(['出発地点の北東にある、青緑の屋根の家。入口で購入できます。','Look for the teal roof northeast of the starting trailhead. Buy the house at the door.','しゅっぱつちてんの ほくとうに ある あおみどりの やねの いえ。いりぐちで かえます。'])}
    </p>}
    <footer>{onExpedition&&<button type="button" data-fantasia-open-expedition="" onClick={onExpedition}>{text(['旅の支度','Expedition','たびの したく'])}</button>}<button type="button" data-fantasia-close-journal="" onClick={onClose}>{text(ruinInscriptionCopy.back)}</button></footer>
  </dialog>;
}
