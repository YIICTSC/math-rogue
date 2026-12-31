import type { Action, Adventure, Journal } from './state'
import type { Text } from './content'

export const JOURNAL_CATEGORIES = {
  battle: ['戦闘', 'Battle', 'せんとう'],
  exploration: ['探索', 'Exploration', 'たんさく'],
  requests: ['依頼・目標', 'Requests & goals', 'いらい・もくひょう'],
  life: ['暮らし・製作', 'Life & crafting', 'くらし・せいさく'],
  study: ['学習・成長', 'Study & growth', 'がくしゅう・せいちょう'],
  social: ['交流', 'Social', 'こうりゅう'],
  other: ['その他', 'Other', 'そのた'],
} satisfies Record<string, Text>
export type JournalCategory = keyof typeof JOURNAL_CATEGORIES
function inferred(entry:Journal): JournalCategory | undefined {
  const n = entry.text?.[1] ?? ''
  if (/\b(?:lesson|correct answers?|experience|learned|level up|trained|training)\b/i.test(n)) return 'study'
  if (/\b(?:goal|commission|request|mission|freight|delivery|orders?)\b/i.test(n)) return 'requests'
  if (/\b(?:attack|battle|enemy|creature|parry|defeat|combat|counterattack|damage|retreat|dodge|evade|victory)\b/i.test(n)) return 'battle'
  if (/\b(?:harvest|crafted|crafting|crop|garden|cook|meal|inn|rested|furniture|build|built|purchased|sold|trade|pantry|livestock|honey|workshop|forge)\b/i.test(n)) return 'life'
  if (/\b(?:friend|trust|gift|bond|conversation|befriend|festival|resident)\b/i.test(n)) return 'social'
  if (/\b(?:floor|trail|landmark|dungeon|ruin|rune|door|survey|travel|explore|discover|gate|terrain|shelter|cave|arrive|path)\b/i.test(n)) return 'exploration'
}
export function journalCategory(entry:Journal):JournalCategory {
  return entry.category && Object.hasOwn(JOURNAL_CATEGORIES, entry.category) ? entry.category : inferred(entry) ?? 'other'
}
function actionCategory(state:Adventure, action:Action):JournalCategory {
  const name = action.type
  if (['lesson','train'].includes(name)) return 'study'
  if (['mission','claim-mission','cancel-mission','resident-wish','artisan-order','trail-freight','trail-freight-step','goal','complete-goal','badge'].includes(name)) return 'requests'
  if (['combat','auto-combat','tactical-aim','rescue-companion'].includes(name) || state.delve?.encounter) return 'battle'
  if (['public-project','community-coop','social','bond','faction-favor','faction-mediation','home-visit'].includes(name)) return 'social'
  if (['travel','gate','enter','move','feature','surface-encounter','landmark','ecology','traveler','shelter','field','route-survey','cache-trail','subregion-harvest','rare-harvest','trace-history','file-history','regional-story','regional-exchange'].includes(name) || name.startsWith('leave-') || name.startsWith('expedition-') || name.startsWith('region-')) return 'exploration'
  if (['life','return-material','cook-dish','eat-dish','rest','trade','plot','terrain','water','edge-wall','build','craft','apiary','livestock','festival','household','pantry','crop','equip','salvage','sell-gear','recover-gear','temper-gear','service-gear','inn-meal','fabricate','build-improvement','set-home','return-home'].includes(name)||name.startsWith('yard-')) return 'life'
  return 'other'
}
/** Only label genuine records added by this reducer transition. No old save migration. */
export function annotateJournal(state:Adventure,next:Adventure,prior:Set<Journal>,action:Action):void {
  const fallback = actionCategory(state,action)
  next.journal.forEach((entry,index)=>{
    if (!prior.has(entry)) {
      entry.category = inferred(entry) ?? fallback
      entry.eventId = state.revision+1+':'+index
    }
  })
}
export function journalRows(journal:Journal[]) {
  const counts = new Map<string,number>()
  return [...journal].reverse().map(entry=>{
    const fingerprint=JSON.stringify([entry.text,entry.dayHour,entry.tone,entry.check])
    const count=(counts.get(fingerprint)??0)+1;counts.set(fingerprint,count)
    return {entry,key:entry.eventId ? 'event:'+entry.eventId : 'legacy:'+fingerprint+':'+count,category:journalCategory(entry)}
  }).reverse()
}
export const normalizeJournalSearch=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().trim()
