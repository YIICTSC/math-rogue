import {useState} from 'react'
import {bridgePortrait} from '../../components/PaperPlaneBridge'
import {albumFeats,albumPilots,allPostcards,featPostcard,pilotPostcard,postcardsFor,type AlbumFeat,type Postcard} from './endingAlbum'
import {albumArtwork} from './albumArtwork'
import './album.css'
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


export type AlbumPhoto=Ending|Postcard
type Tab='legacy'|'pilots'|'feats'
type PilotName=(id:string)=>string
const isLegacy=(id:AlbumPhoto):id is Ending=>endings.some(k=>k===id)
const allPhotoCount=endings.length+allPostcards.length
function featCards(t:Say):Record<AlbumFeat,[string,string]>{
  return {
    starlight:[t('ほしあかりの パーティー','Starlight party'),t('ほしを 40こ あつめて クリア','Collect 40 stars and clear')],
    cartographer:[t('ほしずカフェ','Star-map café'),t('たんさを きろくした ４つの みちを とおって クリア','Clear via 4 routes with recorded surveys')],
    ace:[t('せいびしつの きゅうじつ','Hangar holiday'),t('むずかしいで クリア','Clear on Hard')],
    extreme:[t('さいこうの かんぱい','Celebration among the stars'),t('エクストリームで クリア','Clear on Extreme')],
    mixed:[t('うちゅうの ゲームかい','Orbital game night'),t('４つの けいさんを いれた ミックスの みちを ふくめて クリア','Clear with a Mix route including all 4 operations')],
    secret:[t('ひみつの てんぼうだい','The secret observatory'),t('ひみつの みちを １つ とおって クリア','Clear via a secret route')]
  }
}
function photoTitle(id:AlbumPhoto,t:Say,name:PilotName,locked=false){
  if(isLegacy(id))return cards(t,true)[id][locked?1:0]
  if(id.startsWith('pilot:')){
    const pilot=name(id.slice(6))
    return locked?t(pilot+'で クリア','Clear with '+pilot):t(pilot+'の うちゅうきゅうじつ',pilot+'’s space holiday')
  }
  return featCards(t)[id.slice(5) as AlbumFeat][locked?1:0]
}
function Photo({id,t,pilotName,ending=false,thumb=false}:{id:AlbumPhoto;t:Say;pilotName:PilotName;ending?:boolean;thumb?:boolean}){
  const [broken,setBroken]=useState(false)
  const legacy=isLegacy(id)
  const key=legacy?id:id.replace(/^pilot:/,'').replace(/^feat:/,'feat-')
  const pilot=!legacy&&id.startsWith('pilot:')
  const native=legacy||(!broken&&albumArtwork.has(id as Postcard))
  const src=legacy?image(id):native?assetUrl('images/star-rescue/album/'+key+'.webp'):
    pilot?bridgePortrait(id.slice(6),'win'):image('dawn')
  return <img data-picture={ending?undefined:id} data-ending={ending?id:undefined}
    data-postcard-fallback={!native&&pilot||undefined}
    src={src} alt={thumb?'':photoTitle(id,t,pilotName)} loading={thumb?'lazy':'eager'} decoding="async"
    onError={legacy?undefined:()=>setBroken(true)}/>
}
type BookProps={t:Say;pilotName:PilotName;pages:Ending[];postcards:Postcard[];initial:Tab;initialPilot:string;close:()=>void;show:(id:AlbumPhoto)=>void;detail:AlbumPhoto|null}
export function Gallery({t,pilotName,pages,postcards,initial,initialPilot,close,show,detail}:BookProps){
  const [tab,setTab]=useState<Tab>(initial)
  const [chapter,setChapter]=useState<'high-school'|'magic'>(initialPilot.startsWith('magic-')?'magic':'high-school')
  const owned=[...pages,...postcards]
  const got=new Set<AlbumPhoto>(owned)
  if(detail&&got.has(detail)){
    const i=owned.indexOf(detail)
    return <section className="sr-print">
      <Photo key={detail} id={detail} t={t} pilotName={pilotName}/>
      <div className="sr-row">
        <button data-first="" data-book-back="" onClick={close}>‹ {t('もどる','Back')}</button>
        <span>{photoTitle(detail,t,pilotName)}<small>{i+1} / {owned.length}</small></span>
        {owned.length>1&&<button onClick={()=>show(owned[(i+1)%owned.length])}>{t('つぎ','Next')} ›</button>}
      </div>
    </section>
  }
  const tabs:[Tab,string,string][]=[['pilots','うちゅうきゅうじつ','Pilot holidays'],['feats','とくべつな しゃしん','Milestones'],['legacy','こうかいの きろく','Flight memories']]
  const pool:readonly AlbumPhoto[]=tab==='legacy'?endings:tab==='feats'?albumFeats.map(featPostcard):albumPilots.filter(h=>h.id.startsWith(chapter+'-')).map(h=>pilotPostcard(h.id))
  return <section className="sr-book" data-sr-album="" data-album-category={tab}>
    <div className="sr-hud">
      <button data-first="" data-book-back="" onClick={close}>‹ {t('もどる','Back')}</button>
      <h2>{t('ほしの アルバム','Star album')}　{owned.length} / {allPhotoCount}</h2>
    </div>
    <div className="sr-album-tabs" aria-label={t('しゃしんの しゅるい','Photo categories')}>
      {tabs.map(([k,ja,en])=><button key={k} data-album-tab={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{t(ja,en)}</button>)}
    </div>
    {tab==='pilots'&&<div className="sr-album-tabs" aria-label={t('しゅじんこうの へん','Pilot chapters')}>
      <button aria-pressed={chapter==='high-school'} onClick={()=>setChapter('high-school')}>{t('こうこう','School')}</button>
      <button aria-pressed={chapter==='magic'} onClick={()=>setChapter('magic')}>{t('まほう','Magic')}</button>
    </div>}
    <p className="sr-album-count">{pool.filter(id=>got.has(id)).length} / {pool.length}</p>
    <div className="sr-photos">
      {pool.map(id=>{
        const available=got.has(id)
        return <button data-page={isLegacy(id)?id:undefined} data-postcard={isLegacy(id)?undefined:id} key={id} disabled={!available} onClick={()=>show(id)}>
          {available?<Photo key={id} id={id} t={t} pilotName={pilotName} thumb/>:<b aria-hidden="true">?</b>}
          <span>{photoTitle(id,t,pilotName,!available)}</span>
        </button>
      })}
    </div>
  </section>
}

type FinishProps={t:Say;pilotName:PilotName;flight:Flight;restart:(mode:Replay)=>void;back:()=>void;view:()=>void;switchPilot:()=>void;radio:string}
export function Finish({t,pilotName,flight:r,restart,back,view,switchPilot,radio}:FinishProps){
  const [index,select]=useState(0)
  const owned=r.book.album??[]
  const fresh=new Set<AlbumPhoto>([...r.book.fresh,...(r.book.albumFresh??[])])
  const pilot=pilotPostcard(r.pilot)
  const list=[...new Set<AlbumPhoto>([...(owned.includes(pilot)?[pilot]:[]),...(r.book.albumFresh??[]),
    ...postcardsFor(r).filter(id=>owned.includes(id)),...(r.book.fresh.length?[...r.book.fresh]:qualify(r).filter(k=>r.book.pages.includes(k))).reverse()])]
  const id=list[index]??'dawn'
  return <section className="sr-finale">
    <figure>
      <Photo key={id} id={id} t={t} pilotName={pilotName} ending/>
      <figcaption>
        <span>{fresh.has(id)?'NEW · ':''}{photoTitle(id,t,pilotName)}</span>
        {list.length>1&&<button data-next-print="" onClick={()=>select((index+1)%list.length)}>{index+1}/{list.length} ›</button>}
      </figcaption>
    </figure>
    <div>
      <h2>{t('だいせいこう！','Mission clear!')}　★ {r.stars}</h2>
      <small role="status">{radio||t('たおした かず ','Cleared ')+r.down}</small>
      <button data-gallery="" onClick={view}>{t('アルバム','Album')} {r.book.pages.length+owned.length}/{allPhotoCount}</button>
      <button data-first="" data-again="" className="sr-go" onClick={()=>restart('again')}>▶ {t('もう いっかい','Fly again')}</button>
      <button data-switch-pilot="" onClick={switchPilot}>{t('べつの ひとで とぶ','Try another pilot')}</button>
      <div className="sr-row">
        <button data-practice="" onClick={()=>restart('practice')}>{t('おなじ もんだい','Same course')}</button>
        <button data-random="" onClick={()=>restart('surprise')}>{t('みち おまかせ','Shuffle routes')}</button>
      </div>
      <button data-home="" onClick={back}>‹ {t('タイトルへ','Title')}</button>
    </div>
  </section>
}
