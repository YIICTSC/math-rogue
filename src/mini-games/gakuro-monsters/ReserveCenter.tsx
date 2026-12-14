import React,{useLayoutEffect,useRef,useState} from 'react'
import {canEvolve,level,name,nicknameLimit,normalizeNickname,species,type Friend,type Save} from './biology'
import {initialReserve,reserveView,type ProfileChange,type ReserveFilters} from './reserve'
import './reserve.css'

type Tr=(ja:string,en:string)=>string
type RosterProps={
 s:Save;t:Tr;filters:ReserveFilters;change:(filters:ReserveFilters)=>void
 choose:(index:number)=>void;restore:React.MutableRefObject<number|null>
}
const tag=(index:number)=>'#'+String(index+1).padStart(3,'0')

export function Reserve({s,t,filters,change,choose,restore}:RosterProps){
 const section=useRef<HTMLElement>(null)
 const {indices,elements,families}=reserveView(s,filters)
 const set=(patch:Partial<ReserveFilters>)=>change({...filters,...patch})
 useLayoutEffect(()=>{
  if(restore.current===null)return
  // A favorite can disappear from the filtered result while viewing its profile.
  const item=section.current?.querySelector<HTMLButtonElement>('[data-care-index="'+restore.current+'"]')
  const focus=item??section.current?.querySelector<HTMLButtonElement>('[data-care-reset]')
  restore.current=null
  focus?.focus({preventScroll:true})
  focus?.scrollIntoView({block:'center'})
 },[restore])
 return <section className="gm-reserve" ref={section} aria-label={t('保護センター','Reserve')}>
  <h2>{t('パーティーと保護センター','Team & reserve')} {s.squad.length}/6</h2>
  <div className="gm-reserve-tools">
   <label>{t('属性','Type')}
    <select value={filters.element} onChange={e=>set({element:e.currentTarget.value})}>
     <option value="">{t('すべて','Any')}</option>
     {elements.map(el=><option key={el} value={el}>{el}</option>)}
    </select>
   </label>
   <label>{t('系統','Family')}
    <select value={filters.root} onChange={e=>set({root:e.currentTarget.value as ReserveFilters['root']})}>
     <option value="">{t('すべて','Any')}</option>
     {families.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}
    </select>
   </label>
   <label>{t('表示順','Order')}
    <select value={filters.order} onChange={e=>set({order:e.currentTarget.value as ReserveFilters['order']})}>
     <option value="party">{t('パーティー順','Team first')}</option>
     <option value="registered">{t('保護番号順','Reserve no.')}</option>
     <option value="highest">{t('レベルが高い順','Highest level')}</option>
     <option value="lowest">{t('レベルが低い順','Lowest level')}</option>
    </select>
   </label>
   <button aria-pressed={filters.favorites} onClick={()=>set({favorites:!filters.favorites})}>{t('♥ お気に入りのみ','♥ Favorites only')}</button>
   <button data-care-reset="" onClick={()=>change(initialReserve)}>{t('条件をリセット','Reset filters')}</button>
  </div>
  <small aria-live="polite">{t('表示','Showing')} {indices.length} / {s.roster.length} · {t('★ パーティー　◇ 預かり　# 保護番号','★ Team  ◇ Reserve  # Individual no.')}</small>
  {!indices.length&&<p>{t('条件に合う仲間がいません。条件をリセットしてね。','No matches. Try resetting the filters.')}</p>}
  <div className="gm-grid">{indices.map(i=>{
   const p=s.roster[i],slot=s.squad.indexOf(i)
   return <button key={i} data-care-index={i} onClick={()=>choose(i)}>
    <span>{slot<0?'◇':'★ '+(slot+1)} {p.variant?'✧ ':''}{name(p.id)} Lv.{level(p)} {canEvolve(p)?t('進化可','Evolve'):''}</span>
    {p.nickname&&<bdi>{p.nickname}</bdi>}
    <small>{tag(i)} · {species[p.id][1]} {p.favorite&&<span aria-label={t('お気に入り','Favorite')}>♥</span>}</small>
   </button>
  })}</div>
 </section>
}

export function Profile({p,index,t,apply}:{p:Friend;index:number;t:Tr;apply:(change:ProfileChange)=>boolean}){
 const [draft,setDraft]=useState(p.nickname??'')
 const [message,announce]=useState('')
 const clean=normalizeNickname(draft)
 const failed=t('保存できません。変更前の記録を残しました。','Save failed. Your previous record is intact.')
 function saveName(){
  if(!apply({nickname:draft})){announce(failed);return}
  setDraft(clean)
  announce(clean?t('ニックネームを保存しました。','Nickname saved.'):t('種族名に戻しました。','Species name restored.'))
 }
 return <section className="gm-profile" aria-label={t('仲間の登録情報','Profile')}>
  <div className="gm-profile-head"><strong>{t('保護番号','Reserve no.')} {tag(index)}</strong>
   <button aria-pressed={!!p.favorite} onClick={()=>{
    const added=!p.favorite
    announce(!apply({favorite:added})?failed:added?t('お気に入りに追加しました。','Favorite added.'):t('お気に入りを外しました。','Favorite removed.'))
   }}>{p.favorite?'♥ ':'♡ '}{t('お気に入り','Favorite')}</button>
  </div>
  <label>{t('ニックネーム','Nickname')} <small>{t('12文字まで・空欄で元の名前へ','Up to 12 characters. Clear to reset.')}</small>
   <input type="text" autoComplete="off" value={draft} maxLength={96} placeholder={name(p.id)}
    onChange={e=>{setDraft(e.currentTarget.value);announce('')}}
    onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();saveName()}}}/>
  </label>
  <div className="gm-profile-foot">
   <small>{t('表示名','Preview')} · <bdi>{clean||name(p.id)}</bdi> ({Array.from(clean).length}/{nicknameLimit})</small>
   <button className="gm-cta" onClick={saveName}>{t('名前を保存','Save name')}</button>
  </div>
  <small role="status">{message}</small>
 </section>
}
