import React,{useState} from 'react'
import {assetUrl} from '../../utils/assetPaths'
import * as bio from './biology'
import type {Battle,Save,LightTrail} from './biology'
import Stage from './MonstersStage3D'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;t:Tr;low:boolean;english:boolean;update:(fn:(s:Save)=>void)=>void;start:()=>void;guide:()=>void;partner:()=>void}
const art=(file:string)=>assetUrl('sprites/gakuro-monsters/'+file+'.webp')

function Tracks({s,t,update}:Pick<Props,'s'|'t'|'update'>){
 const [trail,setTrail]=useState<LightTrail>('river'),[wrong,choose]=useState(0)
 const river=trail==='river'
 const by=(id:bio.Wild,person:string)=>s.observed.includes(id)?t('自分の記録','Your notes'):person
 return <div className="gm-body">
  <div className="gm-note">
   <img className="gm-ridge" alt={t('石門の前で小川に照明が反射し、ひづめの跡が続く。','Light reflects off the creek near hoofprints and a stone gate.')} src={art('lost-lights')}/>
   <h2>{t('どこへ消えたの？','Where did the lights go?')}</h2>
   <p>{t('人工進化研究機構の観測所ができた夜、森の灯が消えた。','The forest went dark the night a new research station opened.')}</p>
   <p>{by('glint',t('澪の観察','Mio'))} · {t('コモレッコは、明るい所で光るのをやめるよ。','Glints stop glowing in bright places.')}</p>
  </div>
  <div className="gm-note gm-paper">
   <div className="gm-signs">{(['river','ridge'] as const).map(k=><button key={k} data-trail={k} aria-pressed={k===trail}
    onClick={()=>{setTrail(k);choose(0)}}>{k==='river'?t('小川をたどる','Creek'):t('岩場をたどる','Ridge')}</button>)}</div>
   <p>{river?by('ripple',t('朔の観察','Saku'))+t('：水面に２回ずつ白い光。ツユオトのかさは、波が来ても静かなまま。',': White flashes come in pairs over the quiet water.'):
    by('cinder',t('朔の観察','Saku'))+t('：薄い足跡に１回ずつ白い光。スミイモリのしっぽは赤い光だから違う。',': Single white flashes on the tracks, not Cinder’s red glow.')}</p>
   <p>{by('spark',t('律の解析','Ritsu'))+t('：照明の番号と、点滅の回数が同じだ。',': Each lamp flashes its own number.')}</p>
   <strong>{t('どの照明から調べる？','Which lamp is the source?')}</strong>
   <div className="gm-signs">{[1,2,3].map(n=><button key={n} data-beacon={n} onClick={()=>{
    if(n===(river?2:1))update(d=>{bio.traceLight(d,trail,n)})
    else choose(n)
   }}>{n+t('番','')+' '+'✦'.repeat(n)}</button>)}</div>
   <p role="status">{wrong?t('白い光が何回続いたか数えてみよう。','Count the flashes of white light.'):t('手がかりを比べよう。','Compare your findings.')}</p>
  </div>
 </div>
}

// Three linked dials project onto one of three targets. Both trails use
// different stone marks. The effect is visible before committing the report.
function Lamps({s,t,update}:Pick<Props,'s'|'t'|'update'>){
 const [angles,set]=useState([0,0,0]),[attempt,tryAgain]=useState(false)
 const river=s.incident?.trail==='river'
 const marks=bio.trailMarks[river?'river':'ridge']
 const choices=['↖','↑','↗']
 const way=[t('左','Left'),t('中央','Center'),t('右','Right')]
 const lit=angles.map((n,i)=>n===marks[i])
 const status=lit.every(Boolean)?t('点検路だけに光が届いた！','Only the service path is lit!'):
  attempt?t('左から順に合わせてね。右の照明を回しても左は動かないよ。','Start at the left. Moving a lamp never affects those on its left.'):
  t('森や小川にまだ光が届いているよ。','Light still spills onto the habitats.')
 return <div className="gm-body">
  <div className="gm-note">
   <img className="gm-ridge" src={art('lost-lights')} alt=""/>
   <h2>{river?t('水に映った２番の照明','Lamp 2 at the creek'):t('足跡を照らす１番の照明','Lamp 1 on the ridge')}</h2>
   <p>{t('光をたどると古い石門があった。点検路を示す石の印は、','Ancient marks at the gate trace the service path: ')}</p>
   <strong className="gm-code">{marks.map((n,i)=><span key={i}>{i+1+' '+choices[n]+way[n]}</span>)}</strong>
  </div>
  <div className="gm-note gm-paper">
   <p>{t('律「点検路だけを照らそう。つまみを回すと、すぐ右の照明も回るよ。」','Ritsu: Light just the path. Turning a dial turns the next one to its right too.')}</p>
   <div className="gm-lamps">{angles.map((n,i)=><button key={i} data-lamp={i+1} aria-label={t('照明','Lamp ')+(i+1)+' '+way[n]} onClick={()=>{
    const next=[...angles];bio.shiftLamp(next,i);set(next);tryAgain(false)
   }}>{i+1}<strong>{choices[n]}</strong>{way[n]}
    <small>{lit[i]?t('✓ 点検路','✓ Path'):t('× 生息地','× Habitat')}</small></button>)}</div>
   <p role="status">{status}</p>
   <div className="gm-actions"><button onClick={()=>{set([0,0,0]);tryAgain(false)}}>{t('初期位置','Reset')}</button>
   <button className="gm-cta" onClick={()=>{
    if(!lit.every(Boolean))tryAgain(true)
    else update(d=>{bio.openGrove(d,angles)})
   }}>{t('照明を切り替える','Redirect lights')}</button></div>
  </div>
 </div>
}
export default function LostLights(props:Props){
 const {s,t,low,english,update,start,partner,guide}=props,g=s.incident
 if(!g)return <Tracks {...props}/>
 if(g.phase==='traced')return <Lamps {...props}/>
 const found=g.phase==='found',joined=g.phase==='joined',inSquad=s.squad.some(i=>s.roster[i].id==='oak')
 return <section className="gm-body">
  <div className="gm-note">
   <div className="gm-view"><Stage monsterId="oak" name={bio.name('oak')} grove mode={joined?'partner':'dex'} english={english} lowPower={low}/></div>
   <h2>{bio.name('oak')+' · '+t('古代の守り手','Ancient guardian')}</h2>
  </div>
  <div className="gm-note gm-paper">
   <p role="status">{joined?t('朝。観測所は夜の光を弱めた。小川のほとりで、コモレッコが次々と光を返す。','At dawn the station agrees to dim the night lights. Glints answer each other across the creek.'):
   found?t('森に小さな灯が戻り、石門がひらいた。番人と力を合わせるため、腕くらべに挑もう！','The forest lights return and a stone gate opens. Earn the guardian’s trust in a friendly trial.'):
   g.misses?t('まだそわそわしている。網は減らないよ。静かに待って、もう一度。','Still nervous. You keep the net. Give it a moment and try again.'):
   t('安心してそばに来た。保護網で迎えて仲間になろう。','It approaches you. Welcome it with the net.')}</p>
   {found?<><p>{t('種は３つまで。樹冠の光は種１つで威力＋３。防御の札を残そう。','Each of up to 3 seeds adds 3 to Canopy Light. Save a guard card.')}</p>
    <button className="gm-cta" onClick={start}>{t('試練に挑む','Take the trial')}</button></>:
   joined?<><p>{inSquad?t('仲間に加わった！','In your party!'):t('保護センターにいるよ。仲間の画面で交代できるよ。','In the reserve. Open the partner page to swap.')}</p>
    <button className="gm-cta" onClick={partner}>{t('仲間の画面へ','View partner')}</button>
    <button onClick={guide}>{t('図鑑で見る','Field guide')}</button></>:
   <><strong>{g.misses===2?t('次は必ず成功！','Guaranteed next try!'):t('あと最大','At most ')+(3-g.misses)+t('回で成功',' tries')}</strong>
    <button className="gm-cta" data-oak-net="" onClick={()=>update(d=>{bio.befriend(d)})}>{t('そっと網を広げる','Open the net')+' · '+bio.trust(s)+'%'}</button></>}
  </div>
 </section>
}
export function GroveOpening({t}:{t:Tr}){
 return <div className="gm-cup-intro gm-oak-cut" aria-hidden="true"><img src={art('oak-awake')} alt=""/><strong>{t('森の灯 · 守り手の試練','Trial of the Forest Guardian')}</strong></div>
}
export function GroveResult({t,b,back}:{t:Tr;b:Battle;back:()=>void}){
 return <section className="gm-review">
  <h2>{b.outcome==='victory'?t('トコヨジカが心をひらいた！','You earned its trust!'):t('試練は何度でも挑戦できるよ','Try as often as you like')}</h2>
  <p>{b.outcome==='victory'?t('この出会いを記録した。網を使って仲間にしよう。','You recorded your encounter. Use the net to befriend the guardian.'):
   t('木が実をつけたら防御の札を用意。次の攻撃を受け止めよう。','When the tree bears fruit, prepare a guard.')}</p>
  <button className="gm-cta" onClick={back}>{t('森の遺跡に戻る','Go back to the ruins')}</button>
 </section>
}
