import React from 'react'
import * as bio from './biology'

type Tr=(ja:string,en:string)=>string
type Props={s:bio.Save;t:Tr;onTower:()=>void;relay?:React.ReactNode}

// The record and the active floor are independent on repeat climbs.
export function towerLabel(s:bio.Save,t:Tr):string{
 if(!bio.towerOpen(s)||!bio.valid(s))return ''
 const tower=s.tower, floor=tower?.run?.floor, best=tower?.best??0
 const title=t('研究塔・第一棟','First Research Tower')
 const action=floor?t('続きから '+floor+'階','Resume on floor '+floor):
  best?t('再挑戦','Try again'):t('挑戦する','Start')
 return title+' · '+action+(best?t(' · 最高 ',' · Best ')+best+'/5':'')
}

export default function ChampionNext({s,t,onTower,relay}:Props){
 const label=towerLabel(s,t)
 if(!label)return null
 return <div className="gm-actions" data-champion-next="" role="group" aria-label={t('優勝後の挑戦','Champion challenges')}>
  <button type="button" data-champion-tower="" onClick={onTower}>{label}</button>
  {relay}
 </div>
}