import * as bio from './biology'
import {name, surveyComplete, waterOpen, type Save, type Wild} from './biology'
import type {Place} from './Meadow'

type Tr = (ja:string,en:string)=>string
export type StoryGuidance = {
  stage:'survey'|'report'|'duel'|'forest'|'open'
  step:'observe'|'report'|'member'|'captain'|'forest'|'water'|'puzzle'|'travel'|'nationals'|'complete'
  target?:Wild
  place?:Place
  label:string
  detail:string
}

// Recommend a route, never lock one. Use existing progress even for a return visit.
export function storyGuidance(s:Save,t:Tr):StoryGuidance|null {
  const observe = (target:Wild):StoryGuidance => ({
    stage:s.region==='forest'?'forest':s.region==='school'?'survey':'open',step:'observe',target,
    label:t('観察：','Observe: ')+name(target),
    detail:s.alert.includes(target)
      ? t('見つけたら近くで「観察」。驚かせない方法を選ぼう。','Once found, get close and choose Watch. Try a gentler approach.')
      : t('フィールドで痕跡を探し、見つけたら近くで「観察」しよう。','Look for a trace in the field, then get close and choose Watch.'),
  })
 if(s.region==='dragon'){
  if(!bio.dragonNotes(s))return observe(s.observed.includes('scale')?'fang':'scale')
  if(!s.relic)return {stage:'open',step:'puzzle',place:'relic',label:t('星竜の遺跡を復旧','Repair the sluice'),detail:t('竜星の遺跡へ向かおう。','Go to Star Ruins.')}
  if(!s.wins.includes('dragonMember'))return {stage:'open',step:'member',place:'dragonMember',label:t('竜星部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('dragonCaptain'))return {stage:'open',step:'captain',place:'dragonCaptain',label:t('竜星部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(s.cup===8)return {stage:'open',step:'complete',label:t('全国優勝 ✓','National champion ✓'),detail:''}
  return {stage:'open',step:'nationals',label:t('手帳で全国大会へ','Journal → Nationals')+(' '+(s.cup??0)+'/8'),detail:''}
 }
 if(s.region==='stars'){
  if(!bio.starsNotes(s))return observe(s.observed.includes('wisp')?'veil':'wisp')
  if(!s.runes)return {stage:'open',step:'puzzle',place:'runes',label:t('古代遺跡で魔法陣を解読','Read the circle'),detail:t('古代遺跡へ向かおう。','Go to Ruins.')}
  if(!s.wins.includes('starsMember'))return {stage:'open',step:'member',place:'starsMember',label:t('星詠み部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('starsCaptain'))return {stage:'open',step:'captain',place:'starsCaptain',label:t('星詠み部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から竜星へ','Map → Ryusei'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
 if(s.region==='snow'){
  if(!bio.snowNotes(s))return observe(s.observed.includes('fluff')?'floe':'fluff')
  if(!s.ice)return {stage:'open',step:'puzzle',place:'ice',label:t('氷の洞窟：橋を作って旗へ','Ice cave: make a bridge, reach the flag'),detail:t('氷の洞窟へ向かおう。','Go to Ice Cave.')}
  if(!s.wins.includes('snowMember'))return {stage:'open',step:'member',place:'snowMember',label:t('白銀部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('snowCaptain'))return {stage:'open',step:'captain',place:'snowCaptain',label:t('白銀部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から星詠みへ','Map → Hoshiyomi'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
 if(s.region==='volcano'){
  if(!bio.volcanoNotes(s))return observe(s.observed.includes('spring')?'cinder':'spring')
  if(!s.thermal)return {stage:'open',step:'puzzle',place:'thermal',label:t('観測所で温度調査','Take a thermal survey'),detail:t('観測所へ向かおう。','Go to Station.')}
  if(!s.wins.includes('volcanoMember'))return {stage:'open',step:'member',place:'volcanoMember',label:t('紅蓮部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('volcanoCaptain'))return {stage:'open',step:'captain',place:'volcanoCaptain',label:t('紅蓮部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から白銀学園へ','Map → Shirogane'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
 if(s.region==='city'){
  if(!bio.cityNotes(s))return observe(s.observed.includes('spark')?'coil':'spark')
  if(!s.circuit)return {stage:'open',step:'puzzle',place:'circuit',label:t('回路室で電球を灯す','Light the lamp'),detail:t('回路室へ向かおう。','Go to Circuit lab.')}
  if(!s.wins.includes('cityMember'))return {stage:'open',step:'member',place:'cityMember',label:t('雷明部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('cityCaptain'))return {stage:'open',step:'captain',place:'cityCaptain',label:t('雷明部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から紅蓮学園へ','Map → Guren'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
 if(s.region==='mine'){
  if(!bio.mineNotes(s))return observe(s.observed.includes('geode')?'mole':'geode')
  if(!s.cave)return {stage:'open',step:'puzzle',place:'cave',label:t('洞窟で岩を動かす','Move the rocks'),detail:t('洞窟へ向かおう。','Go to Cave.')}
  if(!s.wins.includes('mineMember'))return {stage:'open',step:'member',place:'mineMember',label:t('岩峰部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('mineCaptain'))return {stage:'open',step:'captain',place:'mineCaptain',label:t('岩峰部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から雷明科学学園へ','Map → Raimei'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
 if(s.region==='water'){
  if(!bio.waterNotes(s))return observe(s.observed.includes('ripple')?'reed':'ripple')
  if(!s.gates)return {stage:'open',step:'puzzle',place:'gate',label:t('水門で水を流す','Set the gates'),detail:t('水門へ向かおう。','Go to Gates.')}
  if(!s.wins.includes('waterMember'))return {stage:'open',step:'member',place:'waterMember',label:t('水鏡部員と対戦','Meet the member'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  if(!s.wins.includes('waterCaptain'))return {stage:'open',step:'captain',place:'waterCaptain',label:t('水鏡部長に挑戦','Face the captain'),detail:t('地図の目印へ向かおう。','Find the marked spot on the map.')}
  return {stage:'open',step:'travel',label:t('地図から岩峰工科学園へ','Map → Iwamine'),detail:t('地図の進むボタンで次の学園へ。','Use the map to travel to the next school.')}
 }
  if(s.region!=='school' && s.region!=='forest') return null
  if(s.region==='forest'){
    if(!waterOpen(s)) return observe(s.observed.includes('glint')?'spore':'glint')
    return {stage:'open',step:'water',label:t('地図から水鏡学園へ','Map → Mikagami'),
      detail:t('森の２種を記録したよ。次は川辺を調べよう。','Both forest notes are in. Explore the river next.')}
  }
  if(!s.dew){
    if(!surveyComplete(s)) return observe(s.observed.includes('silk')?'leaf':'silk')
    return {stage:'report',step:'report',label:t('生物室で報告','Report in lab'),
      detail:t('糸と角に集まるものは何かな？','What gathers on both the silk and the horns?')}
  }
  if(!s.wins.includes('member')) return {stage:'duel',step:'member',label:t('若葉部員と対戦','Meet the member'),
    detail:t('校庭の右下で部員に話しかけよう。','Talk to the member at the lower right of the schoolyard.')}
  if(!s.wins.includes('captain')) return {stage:'duel',step:'captain',label:t('若葉部長に挑戦','Challenge the captain'),
    detail:t('校庭の右上で部長に話しかけよう。','Talk to the captain at the upper right of the schoolyard.')}
  return {stage:waterOpen(s)?'open':'forest',step:'forest',label:t('地図から翠緑の森へ','Map → Forest'),
    detail:waterOpen(s)?t('森の地図から水鏡学園へ進めるよ。','Use the forest map to reach Mikagami.'):
      t('森でくらす２種の仲間を探そう。','Look for two species in the forest.')}
}


// Discovery is session-local and a captured encounter can leave its original tile.
export function fieldObservationHint(story:StoryGuidance|null,site:{revealed:boolean}|null|undefined,t:Tr):string|undefined{
 if(story?.step!=='observe')return story?.detail
 if(site===null)return t('足あとが途切れたよ。少し待ってから、近くの別の場所を探そう。','The trail ends here. Wait a little, then look elsewhere nearby.')
 if(site?.revealed===false)return t('フィールドで痕跡に近づくか「調べる」で見つけよう。見つけたら近くで「観察」。','Approach the trace or choose Inspect in the field. Once found, get close and choose Watch.')
 if(site?.revealed===true)return t('見つけた生きものに近づいて「観察」しよう。','Get close to the creature you found and choose Watch.')
 return story.detail
}
