import {name, surveyComplete, waterOpen, type Save} from './biology'

type Tr = (ja:string,en:string)=>string
type Observation = 'silk'|'leaf'|'glint'|'spore'
export type StoryGuidance = {
  stage:'survey'|'report'|'duel'|'forest'|'open'
  step:'observe'|'report'|'member'|'captain'|'forest'|'water'
  target?:Observation
  label:string
  detail:string
}

// Recommend a route, never lock one. Use existing progress even for a return visit.
export function storyGuidance(s:Save,t:Tr):StoryGuidance|null {
  if(s.region!=='school' && s.region!=='forest') return null
  const observe = (target:Observation):StoryGuidance => ({
    stage:s.region==='forest'?'forest':'survey',step:'observe',target,
    label:t('観察：','Observe: ')+name(target),
    detail:s.alert.includes(target)
      ? t('もう一度タップして、驚かせない方法を選ぼう。','Tap again and try a gentler approach.')
      : {
          silk:t('校庭の中央より少し左。イトマユをタップしよう。','Tap Silk just left of center in the schoolyard.'),
          leaf:t('校庭の左下でコノハネをタップしよう。','Tap Leaf at the lower left of the schoolyard.'),
          glint:t('森の左上でコモレッコをタップしよう。','Tap Glint at the upper left of the forest.'),
          spore:t('森の右側でキノコモリをタップしよう。','Tap Spore on the right side of the forest.'),
        }[target],
  })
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
