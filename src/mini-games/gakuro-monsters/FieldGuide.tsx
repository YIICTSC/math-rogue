import {legendResearch} from './legendaryResearch'
import ObservationLab from './ObservationLab'
import {EchoNote} from './EchoTrail'
import React,{useLayoutEffect,useRef,useState} from 'react'
import * as bio from './biology'
import type {Id,Save,Move} from './biology'
import {expansionTraits} from './expansionSpecies'
import {places} from './Meadow'
import {DielEntry} from './Diel'
import {observationNote} from './Survey'
import {guideRows,guideZones,guideFilters,guideFile,guideDeck,type Filter,type Zone} from './guide'

import {guideSurvey,studyKinds,type StudyKind} from './guideSurvey'
import './guideSurvey.css'

type Tr=(ja:string,en:string)=>string
type Props={s:Save;lowPower:boolean;t:Tr;selected:Id;choose:(id:Id)=>void;exit:()=>void;stat:(m:Move)=>string;children:React.ReactNode}
type File=NonNullable<ReturnType<typeof guideFile>>
type Topic='habitat'|'line'|'deck'
// Keep the comparison and its stills off the ordinary guide route.
const HeightStudy=React.lazy<typeof import("./HeightStudy").default>(()=>import('./HeightStudy').catch(()=>({
 default:({t,onClose}:{t:Tr;onClose:()=>void})=><>
  <p role="alert">{t('背くらべを読み込めませんでした。','Height lab could not load.')}</p>
  <button autoFocus onClick={onClose}>{t('‹ 図鑑へ','‹ Guide')}</button>
 </>
})))
const zones=(t:Tr)=>({
 all:t('全地域','All places'),school:t('若葉学園','Wakaba'),forest:t('翠緑の森','Jade Forest'),water:t('水鏡学園','Mikagami'),
 mine:t('岩峰工科学園','Iwamine'),city:t('雷明科学学園','Raimei'),volcano:t('紅蓮学園','Guren'),snow:t('白銀学園','Shirogane'),
 stars:t('星詠み魔法学園','Hoshiyomi'),dragon:t('竜星総合学園','Ryusei'),event:t('手帳の調査','Journal studies')
})
const filterNames=(t:Tr)=>({
 all:t('全記録','All entries'),seen:t('発見済み','Seen'),hidden:t('未発見','Unknown'),
 caught:t('仲間にした姿','Befriended'),observed:t('観察記録あり','Field notes'),variant:t('模様違いあり','Special pattern')
})
function investigation(id:Id,t:Tr){
 if(bio.isCrab(id))return t('潮時計の干潟 · 全国優勝後、潮の違う２地点で記録して中央へ。','Tidal flats · After winning nationals, study both tides, then head to the center.')
 if(bio.isChalk(id))return t('夜の黒板 · 鏡のように絵を完成させ、網で迎えよう。','Night classroom · Reflect the drawing and use the net.')
 if(id==='oak')return t('消えた森の灯 · 手がかりをたどり、森の試練の後で保護網を広げよう。','Lost forest lights · Follow the clues and offer the rescue net after the trial.')
 if(id==='schoolwyrm')return t('校舎のねいき · 夜の黒板で仲間を迎えたら、窓の記録を読み解き、試練に挑もう。','Breathing below · Recruit a classroom friend, study the windows and win the trial.')
 if(bio.yardMate(id))return t('校庭の足あとと羽音 · 記録をコマ送りにして、通り道を調べよう。','Tracks and wings · Step through the footage to trace its route.')
 if(bio.labMate(id))return t('生物部の動きラボ · ゲームの記録映像で、目盛りの変化を比べよう。','Motion lab · Compare the marks on the game recording.')
 return t('きおく装置のなぞ · 記録が初めて変わった段を探し、順番を直そう。','Memory mystery · Find the first changed row and restore the order.')
}
function routeHint(s:Save,zone:Zone,t:Tr){
 if(zone==='event')return null
 if(zone===s.region)return t('現在の地域 · 地図で座標を確認','Here · Compare map coordinates')
 const a=guideZones.indexOf(s.region),b=guideZones.indexOf(zone),next=guideZones[a+(a<b?1:-1)]
 const open={school:()=>true,forest:bio.forestOpen,water:bio.waterOpen,mine:bio.mineOpen,city:bio.cityOpen,
  volcano:bio.volcanoOpen,snow:bio.snowOpen,stars:bio.starsOpen,dragon:bio.dragonOpen}
 if(next==='event')return null
 const instruction=zones(t)[next]
 if(a>b||open[next](s))return t('地図から次は ','Next on map: ')+instruction
 if(next==='forest')return t('森へは若葉の認定証と露糸網が必要。','Earn the Wakaba certificate and Dew Net first.')
 if(next==='water')return t('水鏡へは森で２種を観察しよう。','Observe both forest species to reach Mikagami.')
 return zones(t)[s.region]+t('の部長に勝ち、地図から次の地域へ。',' · Beat the captain to move on.')
}
function englishHabitat(row:NonNullable<ReturnType<typeof expansionTraits>>,t:Tr){return t(row.habitatLabel,row.habitat.replaceAll('-',' '))}
function Habitat({s,id,file,t}:{s:Save;id:Id;file:File;t:Tr}){
 const {zone,wild,checks}=file
 const expansion=expansionTraits(id)
 const legend=legendResearch(id)
 const score=Object.values(checks)
 const note=observationNote(s,id,t)
 const flags:Record<string,string>={seen:t('発見','Seen'),caught:t('仲間','Befriended'),observed:t('観察','Observed'),variant:t('模様違い','Pattern')}
 return <>
  <div className="gm-sheet-note">
   <small>{t('この姿の記録','Records for this form')+' '+score.filter(Boolean).length+'/'+score.length}</small>
   <div className="gm-flags">{Object.entries(checks).map(([key,v])=><span key={key}>{(v?'✓ ':'○ ')+flags[key]}</span>)}</div>
   <h2>{zones(t)[zone]}</h2>
   {legend?<p>{t('地図から「伝説の調査」を開き、地域に残された手がかりを調べよう。','Open Legend expeditions from the map and follow the local clue.')}</p>:expansion?<><p>{englishHabitat(expansion,t)}</p><p>{expansion.stage===1?t('地図の「生息地の調査」から痕跡を探そう。','Follow this trail from Habitat research on the map.'):t('この姿は仲間を育てると進化で出会えるよ。','Raise a partner to discover this evolved form.')}</p></>:bio.glideStudyForm(id)?<>
    <p>{t('星竜の遺跡の水門を解いたら、「風をつかむ前あし」へ。すべるように飛ぶときと着地するときの前あしを比べ、隣の崖でも確かめよう。','After solving the Star Ruins water gate, compare the forelegs during gliding and landing, then check the next cliff.')}</p>
    <p>{id==='glidlet'?t('調査のあと、網で迎えられるよ。','Use the net after the study.'):t('この姿には進化が必要。条件は「系統」へ。','Evolve a partner to obtain this form. See Lineage.')}</p>
    <small>{t('この生き物は架空です。実際に調べられたトビトカゲの一種は、滑空中に前あしを飛膜の前ぶちに添えます。','This creature is fictional. In the study, Draco dussumieri held the leading edges of its gliding membranes with its forelimbs while gliding.')} <cite>Dehling (2017), doi:10.1371/journal.pone.0189573</cite></small>
   </>:bio.skyTraceForm(id)?<>
    <p>{t('星詠みの石板を解き、「星空の道しるべ」で、こけ玉が転がったあとを比べよう。基本の姿は網で迎えられるよ。','Solve the Hoshiyomi tablet and compare moss-ball tracks in the sky study. Net the base form there.')}</p>
    {id==='skybeetle'&&<p>{t('この姿には進化が必要。条件は「系統」へ。','Evolve a partner to obtain this form. See Lineage.')}</p>}
   </>:bio.batForm(id)?<p>{t('岩峰の洞窟を抜け、「ひびきの洞窟」で音が戻るまでの時間を比べよう。基本の姿は網で迎えられるよ。','Clear the Iwamine cave and compare sound travel times in Echo Cave. Net the base form there.')}</p>:bio.coneForm(id)?<p>{t('紅蓮の温度計ルートを終え、「松かさの飛行調査」へ。ぬれた松かさと乾いた松かさを比べ、乾いた条件で出会った基本の姿を網で迎えよう。','Finish the Guren thermometer route and compare wet and dry cones in the flight study. Use the net to befriend the base form in dry conditions.')}</p>:bio.haulerForm(id)?<>
    <p>{t('氷の洞窟を抜けて「雪の上の荷運び」へ。調査の前でもセオイムシを捕獲できるよ。','Clear the ice cave to open Snow delivery. You can net the base form before the study.')}</p>
    {s.snowLoad===2&&<p>{t('✓ ゲーム内模型 · ６個を３マス、８個を４マス。どちらも１マス２個。','✓ In-game model: six over three and eight over four both give two per square.')}</p>}
   </>:bio.sensorForm(id)?<>
    <p>{t('回路室で点灯後、「ふたつの感覚器」へ。調査を終える前でも、基本の姿を戦闘で捕獲できるよ。','Light the circuit and visit Two senses. You can net the base forms before finishing the study.')}</p>
    {s.senses===15&&<p>{t('✓ 羽は光と振動の両方、角はどちらか片方だけで反応。','✓ Wings respond to both signals; horns respond to just one.')}</p>}
   </>:bio.riverForm(id)?<>
    <p>{t('水門を開き、「川底の小さな建築家」へ。基本の姿を戦闘で捕獲できるよ。','Open the water gates and visit Little river architects. Net base forms in battle.')}</p>
    {s.river===2&&<p>{t('✓ 共生 · 根のかげに小石がたまり、石の巣は根もとを守っていた。','✓ Symbiosis · Stones collect behind roots. A stone nest shields them.')}</p>}
   </>:wild?<p>{(wild===id?t('野生の目印','Wild mark'):t('進化前の目印','Base form mark'))+' · '+(places[wild][0]+1)+', '+(places[wild][1]+1)+' · '+t('いつでも','Any time')}</p>:<p>{t('手帳 → ','Journal → ')+investigation(id,t)}</p>}
   {(wild||bio.glideStudyForm(id)||bio.skyTraceForm(id)||bio.batForm(id)||bio.coneForm(id)||bio.haulerForm(id)||bio.sensorForm(id)||bio.riverForm(id))&&<small>{routeHint(s,zone,t)}</small>}
   {wild&&id===wild&&<p>{note||t('目印をタップするか、そばで F キーを押して観察しよう。','Tap the mark or press F nearby to observe.')}</p>}
   {wild&&id!==wild&&<p>{t('仲間にするには進化が必要。条件は「系統」へ。','Evolve a partner to obtain this form. See Lineage.')}</p>}
   <EchoNote id={id} s={s} t={t}/>
   {bio.dielTarget(id)&&<div><DielEntry id={id} s={s} t={t}/><small>{t('✧ 観察のみ','✧ Study only')+' · '+(places[id][0]+1)+', '+(places[id][1]+1)}</small></div>}
   {'variant' in checks&&<p>{t('特別な模様は「小さな保護区」で育てた系統に。強さは同じだよ。','Raise the line in the Sanctuary for a special pattern. Strength is unchanged.')}</p>}
  </div>
  <div className="gm-sheet-note"><strong>{t('ゲームの中の生態','In-game ecology')}</strong><p>{bio.species[id][2]}</p></div>
 </>
}
function Lineage({s,id,file,t,jump}:{s:Save;id:Id;file:File;t:Tr;jump:(id:Id)=>void}){
 const branches=bio.isCrab(id)
 return <div className="gm-sheet-note">
  <strong>{branches?t('潮石で選ぶ２つの道','Two tide stone paths'):file.forms.length>1?t('進化のつながり','Evolution line'):t('この姿のみ','Single form')}</strong>
  {file.forms.map((f,i)=><div key={f.number} className="gm-lineage">
   <small>{!i?t('基本','Base'):branches?(i===1?t('攻め','Attack'):t('守り','Defense')):t('進化','Evolved')}</small>
   <button disabled={!f.id||f.id===id} onClick={()=>f.id&&jump(f.id)}>{'#'+f.number+' '+f.name+(f.caught?' ★':'')}</button>
  </div>)}
  {branches?<p>{t('潮時計の干潟で進化を選ぶよ。最初の進化後の仲間を先頭にして再び中央へ。専用技か切り札を使って勝つと、別の道にも挑める。','Choose on the tidal flats. Return with your evolved friend leading. Use its new move or finisher and win to explore the other path.')}</p>
   :expansionTraits(id)&&file.forms.length>1?<p>{t('仲間を育て、条件を満たしたら手帳から進化できるよ。','Raise your partner and evolve it from the journal once it meets the requirements.')}</p>:file.forms.length>1?<p>{t('進化前の仲間を Lv.3 以上、なつき度 ♥2 以上に育てよう。手帳から仲間を選んで進化。','Reach Lv.3 and bond ♥2 with the base form. Pick it in your journal to evolve.')}</p>:<p>{t('今の図鑑では進化先はないよ。','No evolution in this guide.')}</p>}
  {bio.isChalk(id)&&<p>{t('この進化は学ロモンスターズだけの設定だよ。','This evolution is unique to Gakuro Monsters.')}</p>}
  {file.members.map(index=><p key={index}>{'#'+(index+1)+'  Lv.'+bio.level(s.roster[index])+'  ♥'+s.roster[index].bond+(bio.canEvolve(s.roster[index])?t(' · 進化できる',' · Ready to evolve'):'')}</p>)}
 </div>
}
function CardFile({s,id,file,t,stat}:{s:Save;id:Id;file:File;t:Tr;stat:Props['stat']}){
 const [index,change]=useState(file.members[0])
 if(!file.entry.caught)return <div className="gm-sheet-note">{t('この姿を仲間にすると、固有の技とデッキが読めるよ。','Befriend this form to read its techniques and deck.')}</div>
 const d=guideDeck(s,id,index)
 const label=(n:number)=>{
  const a=s.roster[n],slot=s.squad.indexOf(n)
  return (slot<0?t('控え','Reserve'):t('手持ち','Party')+(slot+1))+' · No.'+(n+1)+' '+(a.variant?'✧ ':'')+bio.nature[a.nature]+' Lv.'+bio.level(a)+' ♥'+a.bond
 }
 if(!d)return <div className="gm-sheet-note"><strong>{t('今いる個体なし · この姿の技','Archived form · No current member')}</strong>
  {bio.formMoves(id).map((m,i)=><p key={i}>{m.name+' · ⚡'+m.cost+(i===4?' · Lv.2':'')}</p>)}
 </div>
 return <>
  <div className="gm-sheet-note">
   <select aria-label={t('個体を選ぶ','Select individual')} value={index} onChange={e=>change(Number(e.target.value))}>{file.members.map(n=><option key={n} value={n}>{label(n)}</option>)}</select>
   <b>{bio.species[id][3]+' · '+d.order.length+t('枚',' cards')}</b>
   <p>{t('選択した３枠','Chosen slots')+' · '+d.chosen.map(n=>bio.catalog(s.roster[index])[n].name).join(' / ')}</p>
   <small>{t('数値は技の基本値。実戦では相性や状態で変わるよ。','Base values only. Types and battle conditions affect the outcome.')}</small>
  </div>
  <div className="gm-card-file">{d.cards.map(c=>{
   const gate=c.slot===6?t('なつき度 ♥2','Bond ♥2'):c.slot===7?t('学習で１問正解','One study answer'):'Lv.2'
   return <article key={c.slot} data-card-slot={c.slot}>
    <strong>{c.card.name+' · ⚡'+c.card.cost}</strong>
    <p>{!c.learned?t('習得条件 ','Learn at ')+gate:c.copies?t('デッキ内 ','In deck ')+'×'+c.copies+(c.slot===5?t(' · 切り札',' · Finisher'):''):t('習得済み · 未編成','Learned · Not equipped')}</p>
    <small>{stat(c.card)}</small>
   </article>
  })}</div>
 </>
}
export default function Guide({s,selected:id,t,choose,children,exit,stat,lowPower}:Props){
 const [query,search]=useState(''),[filter,show]=useState<Filter>('all'),[zone,area]=useState<Zone|'all'>('all')
 const [survey,toggle]=useState(false),[kind,target]=useState<'all'|StudyKind>('all')
 const [topic,open]=useState<Topic|null>(null)
 const header=useRef<HTMLElement>(null)
 const button=useRef<HTMLButtonElement>(null),restore=useRef(false)
 const [compare,view]=useState(false)
 useLayoutEffect(()=>{
  if(compare||!restore.current)return
  restore.current=false
  button.current?.focus({preventScroll:true})
  button.current?.scrollIntoView({block:'center',inline:'nearest'})
 },[compare])
 function closeHeight(){restore.current=true;view(false)}
 const rows=guideRows(s,query,filter,zone),file=guideFile(s,id)
 const pending=survey?guideSurvey(s,query,zone):[]
 const tasks=pending.filter(task=>kind==='all'||task.goals.includes(kind))
 const goals={befriend:t('仲間にする','Befriend'),observe:t('観察する','Observe'),pattern:t('模様違い','Special pattern')}
 const jump=(next:Id)=>{choose(next);open(null)}
 useLayoutEffect(()=>{
  header.current?.closest('.gm-game')?.scrollTo({top:0})
  if(!document.activeElement?.closest('.gm-file-tabs'))header.current?.focus({preventScroll:true})
 },[topic,id])
 const labels={habitat:t('生息地','Habitat'),line:t('系統','Lineage'),deck:t('固有デッキ','Deck')}
 if(compare)return <div className="gm-height-host" onKeyDown={e=>{
  if(e.key==='Escape'&&!e.nativeEvent.isComposing){e.preventDefault();closeHeight()}
 }}>
  <React.Suspense fallback={<button autoFocus onClick={closeHeight}>{t('準備中 · 図鑑へ戻る','Loading · Back to guide')}</button>}>
   <HeightStudy seen={s.seen} lowPower={lowPower} t={t} onClose={closeHeight}/>
  </React.Suspense>
 </div>
 if(topic&&file)return <section data-research-file={id} className="gm-research-file" onKeyDown={e=>{if(e.key==='Escape')open(null)}}>
  <header className="gm-strip" ref={header} tabIndex={-1}><button onClick={()=>open(null)}>{t('‹ 図鑑へ','‹ Guide')}</button><strong>{'#'+file.entry.number+' '+file.entry.name+' · '+bio.species[id][1]}</strong></header>
  <div className="gm-file-tabs">{(['habitat','line','deck'] as const).map(k=><button key={k} aria-pressed={topic===k} onClick={()=>open(k)}>{labels[k]}</button>)}</div>
  {topic==='habitat'?<Habitat s={s} id={id} file={file} t={t}/>:topic==='line'?<Lineage id={id} file={file} t={t} s={s} jump={jump}/>:<CardFile id={id} file={file} t={t} s={s} stat={stat}/>}
 </section>
 return <>
  <header className="gm-strip" ref={header} tabIndex={-1}><button onClick={exit}>{t('‹ 戻る','‹ Back')}</button>
   <strong>{t('生物図鑑','Field guide')}</strong>
   {file&&<button className="gm-cta" onClick={()=>open('habitat')}>{t('研究ファイル','Research file')}</button>}
  </header>
  {!!file&&children}
  <ObservationLab s={s} t={t}/>
  <div className="gm-guide-tools">
   <input type="search" aria-label={t('名前・番号','Name or number')} placeholder={t('名前・番号で検索','Name or number')} maxLength={32} value={query} onChange={e=>search(e.target.value)}/>
   {survey?<select aria-label={t('調査の目的','Study goal')} value={kind} onChange={e=>target(e.target.value as typeof kind)}>
    <option value="all">{t('すべての目的','All goals')}</option>
    {studyKinds.map(k=><option key={k} value={k}>{goals[k]}</option>)}
   </select>:<select aria-label={t('記録で絞る','Filter records')} value={filter} onChange={e=>show(e.target.value as Filter)}>{guideFilters.map(k=><option key={k} value={k}>{filterNames(t)[k]}</option>)}</select>}
   <select aria-label={t('生息地で絞る','Filter habitat')} value={zone} onChange={e=>area(e.target.value as Zone|'all')}>{(['all',...guideZones] as const).map(k=><option key={k} value={k}>{zones(t)[k]}</option>)}</select>
   <span role="status">{survey?t('調査対象 '+tasks.length+' 種','To study: '+tasks.length):rows.length+' / '+bio.ids.length+(rows.length>0&&rows.length<bio.ids.length?t(' ↓ 選ぼう',' ↓ Pick'):'')}</span>
   <button onClick={()=>{search('');show('all');area('all');target('all')}}>{t('絞り込み解除','Clear filters')}</button>
   <button ref={button} data-height-study-open="" onClick={()=>view(true)}>{t('生物室の背くらべ','Height lab')}</button>
   <button className="gm-survey-toggle" aria-pressed={survey} onClick={()=>toggle(!survey)}>
    {survey?t('図鑑の一覧に戻る','Back to entries'):t('調査リスト · 発見した姿の次の目標','Study list · Next steps for known forms')}
   </button>
  </div>
  {survey?<section className="gm-survey-list" aria-label={t('調査リスト','Study list')}>
   {!tasks.length&&<p>{query||kind!=='all'||zone!=='all'?t('この条件の調査はないよ。絞り込みを解除してみよう。','No tasks match. Try clearing filters.'):t('発見した姿の記録はそろったよ！ 次の出会いを探そう。','All known forms are documented!')}</p>}
   {tasks.map(task=><article key={task.id}>
    <small>{(task.zone===s.region?t('現在地 · ','Here · '):'')+zones(t)[task.zone]}</small>
    <strong>{'#'+task.number+' '+task.name}</strong>
    <div>{task.goals.filter(k=>kind==='all'||kind===k).map(k=>{
     const evolve=k==='befriend'&&task.evolve
     return <button key={k} onClick={()=>{choose(task.id);open(evolve?'line':'habitat')}}>
      {evolve?t('進化条件','Evolution'):goals[k]} ›
     </button>
    })}</div>
   </article>)}
  </section>:<>
  {!rows.length&&<p>{t('一致する記録なし。未発見の姿は番号だけで探せるよ。','No matches. Unknown forms are only searchable by number.')}</p>}
  <div className="gm-grid">{rows.map(r=><button key={r.number} disabled={!r.id} className={r.id===id?'gm-cta':''} onClick={()=>{if(r.id){jump(r.id);header.current?.closest('.gm-game')?.scrollTo({top:0});header.current?.focus({preventScroll:true})}}}>{'#'+r.number+' '+r.name+(r.caught?' ★':'')+(r.observed?' ✓':'')+(r.variant?' ✧':'')}</button>)}</div>
  </>}
 </>
}
