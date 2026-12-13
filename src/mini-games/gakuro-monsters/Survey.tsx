import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import Stage from './MonstersStage3D'
import type {Save,Wild} from './biology'

type Tr=(ja:string,en:string)=>string
type Study={cue:string;choices:[string,string];safe:0|1;finding:string}
const notes:Record<Wild,Study>={
 silk:{cue:'葉の裏で、糸を張ったままじっとしている。',choices:['糸を引いてみる','葉の下から見守る'],safe:1,finding:'細い糸が夜露を集めていた。丸い粒が虹色に光る。'},
 leaf:{cue:'朝の草むらで、角を葉にそっと当てている。',choices:['風下に座って待つ','走って正面に回る'],safe:0,finding:'角に集めた朝露を、乾いた芽に一滴ずつ落としていた。'},
 aqua:{cue:'水面に大きな影がかかると、泡の奥へ潜る。',choices:['岸からそっと眺める','水面に顔を近づける'],safe:0,finding:'川の流れに逆らわず、丸い泡の中で眠っている。'},
 ember:{cue:'足踏みの音に合わせ、しっぽに火花が散る。',choices:['手拍子で音を消す','静かにリズムを数える'],safe:1,finding:'三度の足踏みのあと、遠くの岩場から火花の返事が届いた。'},
 glint:{cue:'お腹の光が、点いては消えている。',choices:['明かりを消して待つ','ライトで照らす'],safe:0,finding:'暗くすると、となりの木の下からも光が返った。'},
 spore:{cue:'落ち葉が鳴るたびに、脚を引っこめる。',choices:['落ち葉を踏んで近づく','足を止めて見守る'],safe:1,finding:'足元が静まると、小さな爪で葉をどけ、横歩きを始めた。'},
}
export function observationNote(s:Save,id:bio.Id){
 const species=s.observed.find(k=>k===id)
 return species?notes[species].finding:null
}
export function quest(s:Save,t:Tr){
 if(s.region==='forest')return t('森の観察','Forest notes')+' '+Number(s.observed.includes('glint')&&s.observed.includes('spore')?2:s.observed.includes('glint')||s.observed.includes('spore'))+'/2'
 if(!s.dew){
  if(bio.surveyComplete(s))return t('生物室で報告','Report in lab')
  return t('観察：','Observe: ')+bio.name(s.observed.includes('silk')?'leaf':'silk')
 }
 if(!s.wins.includes('member'))return t('若葉部員と対戦','Meet the member')
 return !s.wins.includes('captain')?t('若葉部長に挑戦','Challenge the captain'):t('地図から翠緑の森へ','Map → Forest')
}
export function Observer({s,id,t,low,onAction,onWatch,onClose}:{
 s:Save;id:Wild;t:Tr;low:boolean;onAction:(net:boolean)=>void;onWatch:(ok:boolean)=>void;onClose:()=>void
}){
 const {cue,choices,safe,finding}=notes[id]
 const [success,show]=useState(false)
 const alert=s.alert.includes(id)
 return <section className="gm-page gm-observer">
 <header className="gm-strip"><button onClick={onClose}>{t('‹ 戻る','‹ Back')}</button><strong>{t('観察','Observe')} · {bio.name(id)}</strong>
 <span>{alert?t('警戒中','Alert'):s.observed.includes(id)?t('記録済み','Recorded'):t('未調査','New')}</span></header>
 <div className="gm-pair">
 <div className="gm-view"><Stage monsterId={id} name={bio.name(id)} mode="partner" action={success?'win':alert?'hit':'idle'} forest={s.region==='forest'} lowPower={low} english={t('','en')==='en'}/></div>
 <div className="gm-copy" aria-live="polite">{success?<><small>{t('研究ノートに記録 ✓','Recorded ✓')}</small><h2>{finding}</h2></>:<>
 {alert&&<p>{t('びっくりしたみたい。落ち着ける方法を試そう。','Startled! Approach quietly.')}</p>}<h2>{cue}</h2></>}</div></div>
 {!success&&<div className="gm-actions">{choices.map((choice,i)=><button key={choice} onClick={()=>{onWatch(i===safe);show(i===safe)}}>{choice}</button>)}</div>}
 <div className="gm-actions"><button onClick={()=>onAction(true)}>{t('捕獲網','Net')} · {bio.fieldRate(s,id)}%</button>
 <button onClick={()=>onAction(false)}>{t('バトル','Battle')}</button>
 <button className="gm-cta" onClick={onClose}>{t('フィールドへ','Back to field')}</button></div>
 </section>
}
export function SurveyCard({s,t,lab,submit}:{s:Save;t:Tr;lab:boolean;submit:()=>void}){
 const [miss,wrong]=useState(false)
 return <section className="gm-survey">
 <img src={assetUrl('sprites/gakuro-monsters/dew-survey.webp')} alt=""/>
 <div><small>FIELD STUDY · 01</small>
 <h2>{t('小さな粒のひみつ','Tiny droplets')}</h2>
 {!bio.surveyComplete(s)&&<p>{t('野生の仲間をタップするか、近くで「観察」。相手を驚かせずに、様子を記録しよう。','Tap a creature or choose Watch nearby. Observe quietly.')}</p>}
 {(['silk','leaf'] as const).map(k=><p key={k}>{s.observed.includes(k)?'✓':'○'} {bio.name(k)} · {observationNote(s,k)||t('未調査','New')}</p>)}
 {bio.surveyComplete(s)&&!s.dew&&(lab?<><p>{t('イトマユの糸とコノハネの角。どちらにも集まるのは？','What gathers on both the silk and the horns?')}</p>
 <div className="gm-actions"><button onClick={()=>wrong(true)}>{t('花粉','Pollen')}</button><button onClick={submit}>{t('露（水のしずく）','Dew')}</button><button onClick={()=>wrong(true)}>{t('砂','Sand')}</button></div>
 {miss&&<p role="status">{t('朝と夜の観察メモを読み返そう。','Read both observations again.')}</p>}</>:<p>{t('学園の生物室で調査を報告しよう！','Report in the school lab!')}</p>)}
 {s.dew&&<p role="status">{t('調査完了！ 露糸網を獲得・捕獲率＋10ポイント、研究資金＋25','Complete! Dew net +10 capture points, +25 coins.')}</p>}
 </div></section>
}

