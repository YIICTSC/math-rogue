import {useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {endings,qualify} from './flight'
import type {Ending,Flight,Replay} from './flight'

type Say=(ja:string,en:string)=>string
const image=(id:Ending)=>assetUrl('images/star-rescue/ending-'+id+'.webp')
function cards(t:Say,exploring=false):Record<Ending,[string,string]>{
  return {
    dawn:[t('あさやけの きかん','Home at dawn'),t('さいごまで とぶ','Finish a flight')],
    escort:[t('いっしょに とぼう','Wingmates'),t('ごほうびで おともか バリアを とり クリア','Finish with Scout or Barrier from a reward')],
    trail:[t('ほしの ちず','Star chart'),t('３つの ちがうみちを とんで クリア','Use 3 different routes in one run')],
    stars:[t('ながれぼしの よる','Meteor shower'),t('ほしを 32こ あつめて クリア','Finish with at least 32 stars')],
    storm:[t('いなずまの むこう','After the storm'),exploring?t('いなずまを とんで クリア','Finish a trip via Storm'):t('いなずまを ２かい とんで クリア','Use Storm twice in one run')],
    ice:[t('こおりの ひかり','Crystal lights'),exploring?t('すいしょうを とんで クリア','Finish a trip via Crystal'):t('すいしょうを ２かい とんで クリア','Use Crystal twice in one run')]
  }
}

type BookProps={t:Say;pages:Ending[];close:()=>void;show:(id:Ending)=>void;detail:Ending|null}
export function Gallery({t,pages,close,show,detail}:BookProps){
  const labels=cards(t,true)
  if(detail&&pages.includes(detail)){
    const i=pages.indexOf(detail)
    return <section className="sr-print">
      <img data-picture={detail} src={image(detail)} alt={labels[detail][0]}/>
      <div className="sr-row">
        <button data-first="" data-book-back="" onClick={close}>‹ {t('もどる','Back')}</button>
        <span>{labels[detail][0]}<small>{i+1} / {pages.length}</small></span>
        {pages.length>1&&<button onClick={()=>show(pages[(i+1)%pages.length])}>{t('つぎ','Next')} ›</button>}
      </div>
    </section>
  }
  return <section className="sr-book">
    <div className="sr-hud">
      <button data-first="" data-book-back="" onClick={close}>‹ {t('もどる','Back')}</button>
      <h2>{t('ほしの アルバム','Star album')}　{pages.length} / {endings.length}</h2>
    </div>
    <div className="sr-photos">{endings.map(id=>{
      const owned=pages.includes(id)
      return <button data-page={id} key={id} disabled={!owned} onClick={()=>show(id)}>
        {owned?<img src={image(id)} alt=""/>:<b aria-hidden="true">?</b>}
        <span>{labels[id][owned?0:1]}</span>
      </button>
    })}</div>
  </section>
}

type FinishProps={t:Say;flight:Flight;restart:(mode:Replay)=>void;back:()=>void;view:()=>void;radio:string}
export function Finish({t,flight:r,restart,back,view,radio}:FinishProps){
  const [index,select]=useState(0)
  const labels=cards(t,r.voyage===6)
  // Lead with a picture from this route, even when the album is already full.
  const list=(r.book.fresh.length?[...r.book.fresh]:qualify(r).filter(k=>r.book.pages.includes(k))).reverse()
  const id=list[index]??'dawn'
  return <section className="sr-finale">
    <figure>
      <img data-ending={id} src={image(id)} alt={labels[id][0]}/>
      <figcaption>
        <span>{r.book.fresh.length>0?'NEW · ':''}{labels[id][0]}</span>
        {list.length>1&&<button data-next-print="" onClick={()=>select((index+1)%list.length)}>{index+1}/{list.length} ›</button>}
      </figcaption>
    </figure>
    <div>
      <h2>{t('だいせいこう！','Mission clear!')}　★ {r.stars}</h2>
      <small role="status">{radio||t('たおした かず ','Cleared ')+r.down}</small>
      <button data-gallery="" onClick={view}>{t('アルバム','Album')} {r.book.pages.length}/6</button>
      <button data-first="" data-again="" className="sr-go" onClick={()=>restart('again')}>▶ {t('もう いっかい','Fly again')}</button>
      <div className="sr-row">
        <button data-practice="" onClick={()=>restart('practice')}>{t('おなじ もんだい','Same course')}</button>
        <button data-random="" onClick={()=>restart('surprise')}>{t('みち おまかせ','Shuffle routes')}</button>
      </div>
      <button data-home="" onClick={back}>‹ {t('タイトルへ','Title')}</button>
    </div>
  </section>
}
