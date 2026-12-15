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
 ripple:{cue:'二本のひもが、水の中でゆれている。',choices:['岸で波の数をかぞえる','手で水をかきまぜる'],safe:0,finding:'流れのゆるい所でだけ、水の輪に合わせてかさが鳴った。'},
 reed:{cue:'白いしぶきのそばで、羽が笛のように鳴る。',choices:['大声で鳴きまねをする','草のかげで耳をすます'],safe:1,finding:'流れのはやい所で、長いあしをふんばってえさを待っていた。'},
 geode:{cue:'石のしま模様の間で、つぶが光る。',choices:['少し離れて光を追う','石をたたいてみる'],safe:0,finding:'かべのしま模様をたどると、こはく色に光る浅い穴があった！'},
 mole:{cue:'青いつめで土をかき、時々、鼻を動かす。',choices:['すぐ後ろを歩く','足を止めて地面を見る'],safe:1,finding:'土に残った三本のつめあとの下に、もう一つの穴を見つけた！'},
 spark:{cue:'ほおが光ると、床の線が順番に光った。',choices:['光の先を目で追う','大声でよぶ'],safe:0,finding:'光は電球を通ったよ。電球を通らない近道では、電球はつかなかった。'},
 coil:{cue:'丸いからを回しながら、線の上をゆっくり進む。',choices:['手で進む道をふさぐ','もどる先まで見守る'],safe:1,finding:'電池の反対がわまで、切れ目のない道を通ってもどった。'},
 spring:{cue:'湯けむりから出て、ひんやりした岩でひと休み。',choices:['岩のかげから待つ','すぐそばで声を出す'],safe:0,finding:'保温箱の目盛りが２か３になると、ひれを振った！'},
 cinder:{cue:'しっぽの灯りが岩にゆれている。',choices:['大声で呼ぶ','灯りを遠くから追う'],safe:1,finding:'保温箱の目盛りが５か６のとき、足あとが光った！'},
 fluff:{cue:'ふわふわの足で氷をすべっている。',choices:['足あとをたどる','前に飛び出す'],safe:0,finding:'雪だまりの上でぴたり！ 岩の前でも止まれるね。'},
 floe:{cue:'川から拾った青い石を抱えている。',choices:['川に飛びこむ','岸から見守る'],safe:1,finding:'左岸から浅瀬に石をあてると、氷の橋ができた！'},
 wisp:{cue:'羽の光が古い石板に３つの形を描いている。',choices:['花びらを観察する','羽をつかむ'],safe:0,finding:'△は芽、◇は星、○は月のしるし。手帳に写したよ！'},
 veil:{cue:'羽を広げて川と石を指している。',choices:['石板をゆする','羽の模様を写す'],safe:1,finding:'□は石、▽は水。ホタルメの三角とは向きが逆だね。'},
 scale:{cue:'水の引いた道に渦巻きの跡がある。',choices:['石の跡を調べる','目の前をふさぐ'],safe:0,finding:'□の道に水がないときだけ、岩を押していた。'},
 fang:{cue:'額の星と遺跡の門が同時に光っている。',choices:['すぐに手をのばす','星の光を追う'],safe:1,finding:'◇の水車が急流で回ると、門の星が光るんだ。'},
}
const findingsEn:Record<Wild,string>={
 silk:'Fine silk caught the night dew. Round droplets shimmered in rainbow colors.',
 leaf:'It carried morning dew on its horns and dripped it onto dry sprouts, one drop at a time.',
 aqua:'It slept inside a round bubble, drifting with the current.',
 ember:'After three footfalls, sparks flashed back from distant rocks.',
 glint:'When the light went out, a glow answered from beneath the next tree.',
 spore:'When the footsteps stopped, it brushed leaves aside with tiny claws and walked sideways.',
 ripple:'Its cap chimed in time with the ripples only in slow water.',
 reed:'It braced its long legs in fast water and waited for food.',
 geode:'Following stripes in the wall led to a shallow hole glowing amber.',
 mole:'Under three claw marks in the soil, I found another hole.',
 spark:'Light passed through the bulb. The bulb stayed dark on a shortcut that bypassed it.',
 coil:'It followed an unbroken path back to the other end of the battery.',
 spring:'It flicked its fins when the warmth dial read 2 or 3.',
 cinder:'Its footprints glowed when the warmth dial read 5 or 6.',
 fluff:'It stopped on a snowdrift. It could stop in front of rocks, too.',
 floe:'A stone thrown from the left bank into the shallows formed an ice bridge.',
 wisp:'I copied the symbols: △ for a sprout, ◇ for a star and ○ for the moon.',
 veil:'□ means stone and ▽ means water. The triangle points the opposite way from △.',
 scale:'It pushed rocks only when the path marked □ was dry.',
 fang:'The star on the gate lit up when fast water turned the wheel marked ◇.'
}
export function observationNote(s:Save,id:bio.Id,t?:Tr){
 const species=s.observed.find(k=>k===id)
 if(!species)return null
 return t?t(notes[species].finding,findingsEn[species]):notes[species].finding
}
export function quest(s:Save,t:Tr){
 if(s.region==='dragon'){
  if(!bio.dragonNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('scale')?'fang':'scale')
  if(!s.relic)return t('星竜の遺跡を復旧','Repair the sluice')
  if(!s.wins.includes('dragonMember'))return t('竜星部員と対戦','Meet the member')
  if(!s.wins.includes('dragonCaptain'))return t('竜星部長に挑戦','Face the captain')
  if(s.cup===8)return t('全国優勝 ✓','National champion ✓')
  return t('手帳で全国大会へ','Journal → Nationals')+(' '+(s.cup??0)+'/8')
 }
 if(s.region==='stars'){
  if(!bio.starsNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('wisp')?'veil':'wisp')
  if(!s.runes)return t('古代遺跡で魔法陣を解読','Read the circle')
  if(!s.wins.includes('starsMember'))return t('星詠み部員と対戦','Meet the member')
  if(!s.wins.includes('starsCaptain'))return t('星詠み部長に挑戦','Face the captain')
  return t('地図から竜星へ','Map → Ryusei')
 }
 if(s.region==='snow'){
  if(!bio.snowNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('fluff')?'floe':'fluff')
  if(!s.ice)return t('氷の洞窟：橋を作って旗へ','Ice cave: make a bridge, reach the flag')
  if(!s.wins.includes('snowMember'))return t('白銀部員と対戦','Meet the member')
  if(!s.wins.includes('snowCaptain'))return t('白銀部長に挑戦','Face the captain')
  return t('地図から星詠みへ','Map → Hoshiyomi')
 }
 if(s.region==='volcano'){
  if(!bio.volcanoNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('spring')?'cinder':'spring')
  if(!s.thermal)return t('観測所で温度調査','Take a thermal survey')
  if(!s.wins.includes('volcanoMember'))return t('紅蓮部員と対戦','Meet the member')
  if(!s.wins.includes('volcanoCaptain'))return t('紅蓮部長に挑戦','Face the captain')
  return t('地図から白銀学園へ','Map → Shirogane')
 }
 if(s.region==='city'){
  if(!bio.cityNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('spark')?'coil':'spark')
  if(!s.circuit)return t('回路室で電球を灯す','Light the lamp')
  if(!s.wins.includes('cityMember'))return t('雷明部員と対戦','Meet the member')
  if(!s.wins.includes('cityCaptain'))return t('雷明部長に挑戦','Face the captain')
  return t('地図から紅蓮学園へ','Map → Guren')
 }
 if(s.region==='mine'){
  if(!bio.mineNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('geode')?'mole':'geode')
  if(!s.cave)return t('洞窟で岩を動かす','Move the rocks')
  if(!s.wins.includes('mineMember'))return t('岩峰部員と対戦','Meet the member')
  if(!s.wins.includes('mineCaptain'))return t('岩峰部長に挑戦','Face the captain')
  return t('地図から雷明科学学園へ','Map → Raimei')
 }
 if(s.region==='water'){
  if(!bio.waterNotes(s))return t('観察：','Observe: ')+bio.name(s.observed.includes('ripple')?'reed':'ripple')
  if(!s.gates)return t('水門で水を流す','Set the gates')
  if(!s.wins.includes('waterMember'))return t('水鏡部員と対戦','Meet the member')
  if(!s.wins.includes('waterCaptain'))return t('水鏡部長に挑戦','Face the captain')
  return t('地図から岩峰工科学園へ','Map → Iwamine')
 }
 if(s.region==='forest'&&bio.waterOpen(s))return t('地図から水鏡学園へ','Map → Mikagami')
 if(s.region==='forest')return t('森の観察','Forest notes')+' '+Number(s.observed.includes('glint')&&s.observed.includes('spore')?2:s.observed.includes('glint')||s.observed.includes('spore'))+'/2'
 if(!s.dew){
  if(bio.surveyComplete(s))return t('生物室で報告','Report in lab')
  return t('観察：','Observe: ')+bio.name(s.observed.includes('silk')?'leaf':'silk')
 }
 if(!s.wins.includes('member'))return t('若葉部員と対戦','Meet the member')
 return !s.wins.includes('captain')?t('若葉部長に挑戦','Challenge the captain'):t('地図から翠緑の森へ','Map → Forest')
}
export function Observer({s,id,t,low,onAction,onWatch,onClose,onAim}:{
 s:Save;id:Wild;t:Tr;low:boolean;onAim?:()=>void;onAction:(net:boolean)=>void;onWatch:(ok:boolean)=>void;onClose:()=>void
}){
 const {cue,choices,safe,finding}=notes[id]
 const [success,show]=useState(false)
 const alert=s.alert.includes(id)
 return <section className="gm-page gm-observer">
 <header className="gm-strip"><button onClick={onClose}>{t('‹ 戻る','‹ Back')}</button><strong>{t('観察','Observe')} · {bio.name(id)}</strong>
 <span>{alert?t('警戒中','Alert'):s.observed.includes(id)?t('記録済み','Recorded'):t('未調査','New')}</span></header>
 <div className="gm-pair">
 <div className="gm-view"><Stage monsterId={id} name={bio.name(id)} mode="partner" action={success?'win':alert?'hit':'idle'} forest={s.region==='forest'} water={s.region==='water'} mine={s.region==='mine'} city={s.region==='city'} volcano={s.region==='volcano'} snow={s.region==='snow'} stars={s.region==='stars'} dragon={s.region==='dragon'} lowPower={low} english={t('','en')==='en'}/></div>
 <div className="gm-copy" aria-live="polite">{success?<><small>{t('研究ノートに記録 ✓','Recorded ✓')}</small><h2>{t(finding,findingsEn[id])}</h2></>:<>
 {alert&&<p>{t('びっくりしたみたい。落ち着ける方法を試そう。','Startled! Approach quietly.')}</p>}<h2>{cue}</h2></>}</div></div>
 {!success&&<div className="gm-actions">{choices.map((choice,i)=><button key={choice} onClick={()=>{onWatch(i===safe);show(i===safe)}}>{choice}</button>)}</div>}
 {onAim&&<button className="gm-ready-net" onClick={onAim}>{t('網を構える','Aim the net')}</button>}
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
 {(['silk','leaf'] as const).map(k=><p key={k}>{s.observed.includes(k)?'✓':'○'} {bio.name(k)} · {observationNote(s,k,t)||t('未調査','New')}</p>)}
 {bio.surveyComplete(s)&&!s.dew&&(lab?<><p>{t('イトマユの糸とコノハネの角。どちらにも集まるのは？','What gathers on both the silk and the horns?')}</p>
 <div className="gm-actions"><button onClick={()=>wrong(true)}>{t('花粉','Pollen')}</button><button onClick={submit}>{t('露（水のしずく）','Dew')}</button><button onClick={()=>wrong(true)}>{t('砂','Sand')}</button></div>
 {miss&&<p role="status">{t('朝と夜の観察メモを読み返そう。','Read both observations again.')}</p>}</>:<p>{t('学園の生物室で調査を報告しよう！','Report in the school lab!')}</p>)}
 {s.dew&&<p role="status">{t('調査完了！ 露糸網を獲得・捕獲率＋10ポイント、研究資金＋25','Complete! Dew net +10 capture points, +25 coins.')}</p>}
 </div></section>
}

export function WaterSurvey({s,t,submit}:{s:Save;t:Tr;submit?:(left:bio.Flow,right:bio.Flow)=>void}){
 const [flow,set]=useState<Partial<Record<'ripple'|'reed',bio.Flow>>>({})
 const [miss,hint]=useState(false)
 const ready=bio.waterNotes(s)&&!s.gates&&!!submit
 const left=flow.ripple,right=flow.reed
 return <section className="gm-survey gm-water">
 <img src={assetUrl('sprites/gakuro-monsters/water-gate.webp')} alt={t('左のツユオトは静かな波紋、右のアシブエは急流のしぶきのそばにいる。','Left: ripples around Tsuyuoto. Right: Ashibue by the rapids.')}/>
 <div><small>FIELD STUDY · 02</small>
 <h2>{t('ふたつの水そうに、川の水を','Feed two tanks with river water')}</h2>
 <p>{s.gates?t('水門が開いた！ 同じ川でも、場所によって流れの速さが違うよ。','Open! The current varies along the same river.'):
 !bio.waterNotes(s)?t('川辺の２種を観察してから、水門（すいもん）に来てね。','Observe both species before visiting the gates.'):
 submit?t('それぞれが好む流れを選んで、水門を開こう。','Set each gate to match the habitat.'):t('川の中央にある水門で流れを変えよう。','Go to the gates in the river.')}</p>
 <div className="gm-tanks">{(['ripple','reed'] as const).map((id,i)=><section key={id}>
 <strong>{i===0?t('左','Left'):t('右','Right')} · {bio.name(id)}</strong>
 <p>{observationNote(s,id,t)||t('未調査','New')}</p>
 {ready&&<div role="group" aria-label={bio.name(id)}>{(['slow','fast'] as const).map(rate=><button key={rate}
 aria-pressed={flow[id]===rate} onClick={()=>{set({...flow,[id]:rate});hint(false)}}>
 {rate==='slow'?t('ゆるやか','Slow'):t('はやい','Fast')}</button>)}</div>}
 </section>)}</div>
 {ready&&<button className="gm-cta" disabled={!left||!right} onClick={()=>{
  if(!left||!right)return
  if(left==='slow'&&right==='fast')submit(left,right)
  else hint(true)
 }}>{t('水門を開く','Open the gates')}</button>}
 {miss&&<p role="status">{t('水の輪と白いしぶき。どちらがどこにいたかな？','Ripples and spray. Which animal lived where?')}</p>}
 {s.gates&&<p role="status">{quest(s,t)}</p>}
 </div></section>
}
