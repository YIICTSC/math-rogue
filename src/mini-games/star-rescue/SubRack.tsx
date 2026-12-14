import React from 'react'
import {type Flight} from './flight'
import {charge,seconds,type Sub} from './auxiliary'
import './sub.css'

type Props={r:Flight;t:(ja:string,en:string)=>string;art:(id:string)=>string}
const names:Record<Sub,[string,string,string,string]>={
  novaBomb:['スペースボム','Space bomb','てきと たまを けす','Clear enemies and energy orbs'],
  waveRay:['はどうほう','Wave ray','まえを つらぬく','Pierce the lane ahead'],
  seekers:['ホーミング','Seekers','３つを おいかける','Follow up to three targets'],
  pulse:['まもりのわ','Pulse','ちかくの たまを けし ３びょう まもる','Clear nearby orbs and guard for 3 s'],
  chain:['かみなり','Chain','５つまで つないで うつ','Link up to five targets'],
  stasis:['スロー','Slow field','５びょう てきと たまを おそく','Slow drones and orbs for 5 s']
}

export function DropLabel({r,t}:Pick<Props,'r'|'t'>){
  const o=r.orbit
  const k=o?.aux?.owned.at(-1)
  if(k&&o?.drop!==undefined&&o.tick-o.drop<126)
    return <b data-sub-drop={k} role="status">＋{t(names[k][0],names[k][1])}</b>
  return <b>★ +{o?.stars}</b>
}

export function SubButton({r,t,art,launch}:Props&{launch:()=>void}){
  const a=r.orbit?.aux,k=a?.active
  const n=a?charge(a,r.step):0
  const label=k?t(names[k][0],names[k][1]):t('サブなし','Empty')
  const ready=r.orbit?.fx&&!n?t('まって','Wait'):n<0?t('つかった','Used'):n>0?Math.ceil(n/60)+t('びょう',' s'):k==='novaBomb'?t('のこり １','1 left'):t('つかえる','Ready')
  return <button data-sub-fire="" data-sub={k??''} data-charge={n} disabled={!k||!!n||!!r.orbit?.fx}
    onPointerDown={e=>{if(!e.button){e.preventDefault();launch()}}}
    onClick={e=>{if(!e.detail)launch()}} aria-keyshortcuts="X" aria-label={k?label+' · '+ready+' · X / Y':label}>
    {k?<><strong>{label}</strong><img key={k} src={art('sub/'+k)} alt="" draggable={false}/><span>{ready}</span></>:
      <><span>＋ {label}</span><strong>{r.voyage===6?t('★を とろう','Find stars'):t('つぎの たび','Next run')}</strong></>}
  </button>
}

export function SubRack({r,t,art,choose,back}:Props&{choose:(k:Sub)=>void;back:()=>void}){
  const a=r.orbit?.aux??r.aux
  return <section data-sub-rack="">
    <div className="sr-hud"><button data-first="" data-sub-back="" onClick={back}>‹ {t('もどる','Back')}</button>
      <h2>{t('サブウェポン','Specials')} · {a?.owned.length??0}/6</h2>
    </div>
    <p>{t('とびながら ボタン・キー X・パッド Y','In flight: tap, press X or pad Y')}</p>
    {!a?<p>{t('★をとる、てきをたおす、しるしにさわる。１くかんで １つ もらえるよ！','Collect a star, clear a target or scan a signal. Earn one per flight!')}</p>:
      <div>{a.owned.map(k=>{
        const [ja,en,effect,description]=names[k]
        const selected=a.active===k
        return <button key={k} data-sub-select={k} aria-pressed={selected} onClick={()=>choose(k)}>
          <img src={art('sub/'+k)} alt=""/>
          <span><strong>{selected?'✓ ':''}{t(ja,en)}</strong><small>{t(effect,description)}</small>
            <em>{seconds[k]?seconds[k]+t('びょう ごと',' s cooldown'):t('１ステージ１かい','Once per stage')}</em></span>
        </button>
      })}</div>}
  </section>
}
