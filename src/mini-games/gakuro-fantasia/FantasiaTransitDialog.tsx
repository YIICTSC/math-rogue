import {useEffect,useId,useRef} from 'react';
import type {LanguageMode} from '../../types';
import {fantasiaClockText} from './fantasiaTime';
import {TRANSIT_FARE,TRANSIT_TRAVEL_MINUTES,transitQuote} from './fantasiaTransit';
import type {FantasiaRegion} from './fantasiaRegions';
import './fantasiaHousingHud.css';

export function FantasiaTransitDialog({lang,region,minute,coins,notice,onConfirm,onClose}:{
  lang:LanguageMode;region:FantasiaRegion;minute:number;coins:number;notice:string;onConfirm:()=>void;onClose:()=>void;
}) {
  const dialog=useRef<HTMLDialogElement>(null), cancel=useRef<HTMLButtonElement>(null), id=useId();
  useEffect(()=>{
    const el=dialog.current;
    if(!el)return;
    if(!el.open)el.showModal();
    cancel.current?.focus();
    return ()=>{if(el.open)el.close();};
  },[]);
  const t=(ja:string,en:string,hi:string)=>lang==='ENGLISH'?en:lang==='HIRAGANA'?hi:ja;
  const quote=transitQuote(region,minute);
  if(!quote)return null;
  const dest=quote.destination==='heartland'?t('中央平原','Heartland','ちゅうおう へいげん'):t('潮鳴り湿原','Saltwind Marsh','しおなり しつげん');
  return <dialog ref={dialog} className="gf-housing-dialog" aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose();}}>
    <div className="gf-housing-panel">
      <header><div>{t('風路の定期便','Windway Coach','かざみちの ていきびん')}</div><h2 id={id}>{t(dest+' 行き','To '+dest,dest+' いき')}</h2></header>
      <div className="gf-housing-body">
        <dl className="gf-housing-weights">
          <div><dt>{t('次の出発','Next departure','つぎの しゅっぱつ')}</dt><dd>{quote.tomorrow?t('翌日 ','Tomorrow ','あした '):''}<time>{fantasiaClockText(quote.departure)}</time></dd></div>
          <div><dt>{t('到着予定','Arrival','つく じこく')}</dt><dd><time>{fantasiaClockText(quote.arrival)}</time></dd></div>
          <div><dt>{t('片道料金／所持','Fare / your coins','りょうきん／もちもの')}</dt><dd>{TRANSIT_FARE} / {coins}</dd></div>
        </dl>
        <p>{t('乗車すると出発まで待ち、'+TRANSIT_TRAVEL_MINUTES+'分の旅を進めます（ゲーム内時間）。','Boarding advances in-game time to the next departure and through the '+TRANSIT_TRAVEL_MINUTES+'-minute ride.','のると ゲームの じかんが すすみます。')}</p>
        <p data-fantasia-transit-notice="" role="status" className="gf-housing-feedback">{notice||(coins<TRANSIT_FARE?t('コインが足りません。','Not enough coins.','コインが たりません。'):'')}</p>
      </div>
      <footer><div>
        <button type="button" ref={cancel} data-fantasia-transit-cancel="" onClick={onClose}>{t('やめる','Cancel','やめる')}</button>
        <button type="button" data-fantasia-transit-confirm="" disabled={coins<TRANSIT_FARE} onClick={onConfirm}>{t('8コインで乗る','Board for 8 coins','8コインで のる')}</button>
      </div></footer>
    </div>
  </dialog>;
}
