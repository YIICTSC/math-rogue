import * as bio from './biology'
import {published,topics,type Topic} from './clubReports'
import {page,subject,type Tr} from './reportPages'

export type ResearchAction='motion'|'redPen'|'route'|'diel'|'echo'|'gate'|'field'
type Slot='motion'|'forest'|'river'
export type ResearchRow={id:Slot;title:string;steps:{text:string;done:boolean}[];hint:string;action:ResearchAction;label:string}
export type Seminar={cards:{id:string;text:string}[];prompt:string;summary:string}
type Link=Pick<ResearchRow,'action'|'hint'>
const order:Slot[]=['motion','forest','river']

// A presentation must be from a completed observation. The two lab animals
// share a single notebook page, even when both studies have been completed.
function motionTopic(s:bio.Save){
 return bio.labIds.find(k=>published(s,k))??bio.labIds.find(k=>s.lab?.[k]===2)??
  bio.labIds.find(k=>s.lab?.[k]===1)??'hornet'
}
function records(s:bio.Save){
 const entries:Record<Slot,Topic>={motion:motionTopic(s),forest:'forest',river:'river'}
 return order.map(id=>{
  const topic=entries[id]
  return {id,topic,printed:published(s,topic)}
 })
}

function fieldLink(s:bio.Save,id:'forest'|'river',t:Tr):Link{
 const back=(hint:string):Link=>({action:'field',hint})
 const map=(hint:string):Link=>({action:'route',hint})
 if(!bio.forestOpen(s)){
  if(!bio.surveyComplete(s))return back(t('若葉でイトマユとコノハネを観察しよう。','Observe Silk and Leaf at Wakaba.'))
  if(!s.dew)return back(t('若葉の生物室に入り、露の調査を報告しよう。','Report the dew survey in the Wakaba lab.'))
  return back(s.wins.includes('member')?t('若葉の部長に勝って認定証をもらおう。','Defeat the Wakaba captain.'):t('若葉の部員、次に部長に挑戦しよう。','Challenge the Wakaba member, then the captain.'))
 }
 if(id==='forest'){
  if(s.region!=='forest')return map(t('地図で隣の地域へ進み、翠緑の森へ。','Travel one stop at a time to Jade Forest.'))
  if(bio.echoOpen(s))return {action:'echo',hint:t('夜霧の隠れ道で光を追おう。','Follow the lights in the mist.')+' '+(s.echo??0)+'/6'}
  if(bio.dielVisitor(s)!=='lantern')return {action:'diel',hint:t('森の時間を夜、天気を霧にしよう。','Choose Night and Fog in the forest.')}
  const [x,y]=bio.dielOrders.lantern.spot
  return back(t('✧の光に近づき、観察を記録しよう。','Approach ✧ and log the observation.')+' ('+(x+1)+', '+(y+1)+')')
 }
 if(!bio.waterOpen(s)){
  if(s.region!=='forest')return map(t('まず翠緑の森へ向かおう。','Go to Jade Forest first.'))
  return back(t('森で２種類を観察して水鏡への道を開こう。','Observe both forest species to open Mikagami.'))
 }
 if(s.region!=='water')return map(t('地図で隣の地域へ進み、水鏡学園へ。','Travel one stop at a time to Mikagami.'))
 if(!bio.waterNotes(s))return back(t('水鏡で水辺の２種類を観察しよう。','Observe the two waterside species at Mikagami.'))
 if(bio.atRiver(s))return {action:'gate',hint:t('「川底の小さな建築家」で共生の記録を完成させよう。','Complete the shared field note in Little River Architects.')}
 const [x,y]=bio.gatePoint
 return back((s.gates?t('水門に近づき、川底を調べよう。','Approach the gates and study the riverbed.'):t('水門で水を流そう。','Set the water gates.'))+' ('+(x+1)+', '+(y+1)+')')
}

export function researchDesk(s:bio.Save,t:Tr):{rows:ResearchRow[];published:number;finale?:Seminar}{
 const labels:Record<ResearchAction,string>={
  motion:t('動きラボへ','Motion lab'),redPen:t('先輩の赤ペンへ','Senior review'),route:t('地図へ','Map'),
  diel:t('生き物の一日へ','Wildlife clock'),echo:t('森の光を追う','Forest signals'),gate:t('水門へ','Water gates'),field:t('野外へ戻る','Back to field')
 }
 const available=topics(s)
 const rows=records(s).map(({id,topic,printed}):ResearchRow=>{
  const ready=available.includes(topic)
  const first=id==='motion'?!!s.lab?.hornet||!!s.lab?.goldfish:id==='forest'?!!s.diel?.logs.includes('lantern'):!!s.river
  const title=id==='motion'?t('動きラボ','Motion lab'):subject(topic,t)
  const a=id==='motion'?t('最長区間','Longest interval'):id==='forest'?t('夜霧の観察','Night fog'):t('根のかげ','Roots')
  const b=id==='motion'?t('動きの記録','Motion evidence'):id==='forest'?t('隠れ道','Hidden path'):t('共生の記録','Shared note')
  const steps=[{text:a,done:first||ready},{text:b,done:ready},{text:t('発表','Report'),done:!!printed}]
  const link:Link=ready?{action:'redPen',hint:subject(topic,t)+(printed?t('の発表を読み返そう。',' · Read your report.'):t('を選び、事実と考えを２行で発表しよう。',' · Choose this topic and present a fact and an idea.'))}:
   id==='motion'?{action:'motion',hint:first?subject(topic,t)+t('で映像から分かることを選ぼう。',' · Pick what the film shows.'):t('ハチか金魚の４コマで、一番進んだ区間を探そう。','Find the longest interval in the hornet or goldfish film.')}:
   fieldLink(s,id,t)
  return {id,title,steps,...link,label:labels[link.action]}
 })
 const count=rows.filter(r=>r.steps[2].done).length
 return {rows,published:count,finale:seminar(s,t)}
}

// The closing talk uses only facts actually published, not every possible finding.
function seminar(s:bio.Save,t:Tr):Seminar|undefined{
 const cards:{id:Slot;text:string}[]=[],ideas:string[]=[]
 for(const {id,topic,printed} of records(s)){
  if(!printed)return
  const report=page(topic,t)
  cards.push({id,text:report.facts[printed]})
  ideas.push(report.ideas[printed])
 }
 return {cards:[cards[2],cards[0],cards[1]],prompt:t('発表の順は「４コマの動き → 森の光 → 川底の共生」。対応する観察記録を順に選ぼう。','Pick the evidence in order: four frames → forest lights → river partners.'),
  summary:t('ゲーム内の記録から考えたこと：','Ideas from our simulated observations: ')+ideas.join(' ')}
}
export function reviewSeminar(s:bio.Save,ids:string[],t:Tr):{ok:boolean;feedback:string}{
 if(!seminar(s,t))return {ok:false,feedback:t('先に３つの発表をそろえよう。','Publish all three reports first.')}
 if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||!order.every(id=>ids.includes(id)))return {ok:false,feedback:t('３枚を１回ずつ選ぼう。','Use each card once.')}
 const i=order.findIndex((id,index)=>id!==ids[index])
 if(i<0)return {ok:true,feedback:t('３つの証拠がそろったよ！','All three pieces of evidence are in order!')}
 return {ok:false,feedback:i===0?t('最初はコマや位置の数字を探そう。','Look for frames or positions first.'):t('２番目は森で光や明かりを見たときの記録だよ。','Second, find the light observation in the forest.')}
}
