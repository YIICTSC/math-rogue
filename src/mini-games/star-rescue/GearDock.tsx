import React,{useRef,useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import {offer,type Flight,type Kit} from './flight'
import './gear.css'

type Props={
  run:Flight
  t:(jp:string,en:string)=>string
  names:Record<Kit,[string,string]>
  accept:(kit:Kit,e:React.MouseEvent)=>void
  caption:string
}

const hue:Record<Kit,number>={wing:199,magnet:336,prism:266,scout:169,shield:207,pierce:19,cool:48,frost:181,
  seeker:143,burst:15,orb:229,ricochet:204,nova:44,drill:34,medic:134,net:165,veil:213,beacon:292,turbo:45,twin:188}

// An offer is derived from the saved wave. Highlighting a card is local to
// this sheet: pause, cancel and reload never grant or re-roll an upgrade.
export default function GearDock({run,t,names,accept,caption}:Props){
  const [chosen,pick]=useState<Kit>()
  const committed=useRef(false)
  const items=offer(run)
  const previous=run.book.picks[run.kit.length]
  const apply=useRef<HTMLButtonElement>(null)
  const panel=useRef<HTMLElement>(null)
  function cancel(){
    const card=panel.current?.querySelector<HTMLButtonElement>('[data-gear="'+chosen+'"]')
    pick(undefined);card?.focus({preventScroll:true})
  }
  return <section className="sr-dock" ref={panel} aria-labelledby="sr-upgrades">
    <div className="sr-rack">
      <h2 id="sr-upgrades">{t('そうびを ひとつ えらぼう','Choose one upgrade')}</h2>
      <div className="sr-rewards">
        {items.map((k,i)=>{
          const [title,effect]=names[k]
          return <button key={k} type="button" data-aim="" data-gear={k}
            style={{'--h':hue[k],'--i':i} as React.CSSProperties}
            aria-pressed={chosen===k} onClick={e=>{
              if(k===chosen){cancel();return}
              pick(k)
              if(e.detail===0)requestAnimationFrame(()=>apply.current?.focus({preventScroll:true}))
            }}>
            <span className="sr-holo">
              <img draggable={false} alt="" src={assetUrl('images/star-rescue/gear/'+k+'.webp')}/>
              <b aria-hidden="true">{chosen===k?'✓':'0'+(i+1)}</b>
              {previous===k&&<span>{t('まえの そうび','Previous')}</span>}
            </span>
            <span className="sr-caption"><strong>{title}</strong><small>{effect}</small></span>
          </button>
        })}
      </div>
      {/* Keep the controls in fixed positions while switching choices. */}
      <div className="sr-confirm">
        <button data-gear-cancel="" disabled={!chosen} onClick={cancel}>{t('とりけし','Cancel')}</button>
        <button ref={apply} data-gear-apply="" disabled={!chosen} onClick={e=>{
          if(chosen&&!committed.current){committed.current=true;accept(chosen,e)}
        }}>
          {chosen?names[chosen][0]+t(' にする',' · Equip'):t('カードを えらんでね','Select a card')}
        </button>
      </div>
      {caption&&<div className="sr-gear-radio" role="status">{caption}</div>}
    </div>
  </section>
}
