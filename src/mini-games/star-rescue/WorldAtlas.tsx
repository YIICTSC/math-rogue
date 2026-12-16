import React from 'react'
import {visited,outer,destinations,hidden,wave,type Flight,type Route,type Kit} from './flight'
import {loan} from './orbitPhysics'
import {assetUrl} from '../../utils/assetPaths'
import './atlas.css'

type Names<T extends string>=Record<T,[string,string]>
type Props={
  pilot:Flight;route:Route;select:(k:Route)=>void
  worlds:Names<Route>;names:Names<Kit>;combo:boolean;pair:()=>void
  t:(ja:string,en:string)=>string
}
const color={calm:'#75bdff',storm:'#c384ff',vein:'#ffc348',ice:'#8af3ff',mist:'#60faba',flare:'#ff7452',garden:'#93ff87',ruins:'#e3b77b',rings:'#ffd586',forge:'#ff5b23'}
function planet(k:Route,unknown=false){
  return <i aria-hidden="true" className="sr-planet" style={{color:unknown?'#ffcefe':color[k]}}>{unknown?'?':''}</i>
}

export default function WorldAtlas({pilot,route,select,worlds,names,combo,pair,t}:Props){
  const {book}=pilot
  const deep=outer.some(k=>k===route)
  const stations:readonly Route[]=deep?outer:destinations(book)
  const target=(deep?destinations(book):outer).find(k=>!visited(pilot,k))
  const count=Math.ceil(stations.length/2)
  const leg=wave(pilot)
  const previous=book.path.at(-1)?.route
  const message=!book.secrets.includes('mist')?t('？のわに はいる','Enter the ? ring'):
    !book.secrets.includes('flare')?t('★に ふれる','Pick up a star'):t('ひみつの みち 2/2','Hidden paths 2/2')
  return <div className="sr-atlas" data-atlas="">
    <div className="sr-bearings">
      <button className="sr-atlas-turn" data-sector={deep?'outer':'inner'}
        aria-label={deep?t('ちかくの ちずへ','View near map'):t('とおくの ちずへ','View deep map')}
        disabled={!target} onClick={()=>target&&select(target)}>{deep?t('‹ ちかくへ','‹ Near'):t('とおくへ ›','Deep ›')}</button>
      <small>{message}</small>
    </div>
    <div className="sr-log" data-itinerary="" aria-label={t('たどった みち','Journey')}>
      {Array.from({length:4},(_,i)=>{
        const past=book.path[i-(leg-book.path.length)]?.route
        const current=i===leg
        const k=current?route:past
        return <span key={i} data-leg={i+1} aria-current={current?'step':undefined}>
          {k?planet(k):<i aria-hidden="true"/>}
          {k?worlds[k][0]:i===3?'BOSS':'0'+(i+1)}
        </span>
      })}
    </div>
    <div className="sr-chart" style={{gridTemplateRows:'repeat('+count+', 1fr)'}}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {stations.map((k,i)=>{
          const y=100*(Math.floor(i/2)+.5)/count
          return <path key={k} d={'M50,50 L'+(i%2?66:34)+','+y} fill="none"
            vectorEffect="non-scaling-stroke" stroke={route===k?'#fff098':'#c8eaff'} strokeWidth={route===k?3:1.5}
            strokeDasharray={route===k?'':'4 3'}/>
        })}
      </svg>
      <span className="sr-navship" aria-label={previous?worlds[previous][0]:t('きち','Base')}>
        <img src={assetUrl('images/star-rescue/ship.webp')} alt=""/>
      </span>
      {stations.map((k,i)=>{
        const unknown=route!==k&&hidden.some(s=>s===k)&&!book.path.some(p=>p.route===k)
        return <button key={k} data-route={k} disabled={visited(pilot,k)} aria-pressed={route===k}
          style={{gridColumn:i%2===0?1:3,gridRow:Math.floor(i/2)+1}} onClick={()=>select(k)}>
          {planet(k,unknown)}
          <span>{unknown?'？？？':(book.finds?.includes(k)?'◇':'')+worlds[k][0]}<small>{visited(pilot,k)?t('クリア済','Cleared'):unknown?t('あたらしい','NEW'):names[loan(k)][0]}</small></span>
        </button>
      })}
    </div>
    <div className="sr-map-footer"><small className="sr-path-detail" role="status">{worlds[route][1]} · {names[loan(route)][1]}</small>
    <button className="sr-guide-link" data-recipes="" data-armory-open="" onClick={pair}>
      {t('そうび','Gear')} {pilot.kit.length} ›
    </button></div>
  </div>
}
