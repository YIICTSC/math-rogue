import {selectDiscipline,unchosenDisciplines} from './combatDiscipline';
import {applyHomestead,observeHomestead,homesteadActive} from './homestead';
import {startBusiness,recordBusiness,pruneBusiness} from './businessAccounts';
import {applyRegionalStory} from './regionalStories';
import {heroVoiceFor,sameFrontierHeroVoice,validFrontierHeroVoice} from './heroVoiceSettings';
import {applyOutpost} from './roadsideOutposts';
import {enrollApprenticeship,observeApprenticeship} from './callingApprenticeship';
import {applyCompanionTravel,observeCompanionTravel} from './companionTravel';
import {shopAllowsEdit} from './homeShop';
import {lodgingAllowsEdit} from './homeLodging';
import {applyTutorial,observeTutorial,tutorialActive} from './clearingTutorialModel';
import {applyWildlife} from './wildlifeWatch';
import {applyWeatherBulletin} from './weatherBulletin';
import {applyWeatherStudy} from './weatherStudy';
import {applyRiver,riverTrailHere} from './riverCrossing';
import {applyBardStage} from './bardStage';
import {exhibitSpecimen,observeMuseumSample} from './specimenMuseum';
import { annotateJournal } from './journalRecords';
import {applyRegion} from './expeditionRegions';
import {applyTrailFreight,expireFreights} from './trailFreight';
import {applyRareHarvest} from './rareHarvest';
import {applySubregion} from './subregions';
import {applyRouteSurvey} from './routeSurvey';
import {applyCache} from './cacheTrail';
import { applyDelveAction, enterSurface } from './delve';
import {applyShelter,shelterTrailHere,consumeShelterRoute} from './shelter';
import {addressKey} from './world';
import {applyTraveler,travelerTrailHere} from './traveler';
import {applyEcology,dailyEcology,ecologyTrailHere} from './ecology';
import { applyLandmark, landmarkTrailHere } from './landmarks';
import { surfaceKey, surfaceTripHere } from './outdoor';
import type { BattleEvent } from './battleFeedback';
import { ADVANCED_IDS } from './advancedTechniques';
import { meetsTechniqueUnlock, techniqueFor } from './battleTechniques';
import { applyTownAction } from './life';
import { claimBadge } from './guild';
import { applyExpeditionAction, observeExpedition } from './expeditions';
import { mediateFactions, pledgeHelp } from './factions';
import { applyField } from './frontierActions';
import {applyRegionalExchange} from './regionalExchange';
import { FORMATIONS } from './journeyState';
import { fileHistory, traceHistory } from './ruinSystems';
import { finishDefeat, note, type Action, type Adventure } from './state';
import {pruneMappedRecon} from './dungeonRecon';
import {advanceYardHistory,restoreYardEdit} from './yardHistory';

export function adventureTransition(state: Adventure, action: Action, events?: BattleEvent[]) {
  // Presentation-only voice preference is not a game turn. It must not tick
  // time, consume resources, change RNG, journal, tutorial or battle state.
  if(action.type==='hero-voice'){
    if(state.fallenAt!==null||action.revision!==state.revision||!validFrontierHeroVoice(action.voice))return state;
    if(state.character.voice&&sameFrontierHeroVoice(heroVoiceFor(state.character),action.voice))return state;
    return {...state,revision:state.revision+1,character:{...state.character,voice:heroVoiceFor({portrait:state.character.portrait,voice:action.voice})}};
  }
  if(action.type==='business-start'){
    if(homesteadActive(state))return state;
    const next=structuredClone(state);
    if(!startBusiness(next,action))return state;
    next.revision++;return next;
  }
  if(state.outpostVisit?.room!==undefined&&action.type!=='combat-discipline'&&action.type!=='road-outpost'&&!(action.type==='regional-story'&&action.operation==='choose'))return state;
  if (state.fallenAt !== null || state.regionExpedition && action.type!=='combat-discipline' && !action.type.startsWith('region-')) return state;
  if(homesteadActive(state)&&action.type!=='combat-discipline'&&action.type!=='combat-preparation'){
    if(!state.delve&&action.type!=='homestead')return state;
    if(state.delve&&!['combat','auto-combat','tactical-step','tactical-aim','field','use','leave-delve'].includes(action.type))return state;
  }
  if(tutorialActive(state)&&action.type!=='combat-discipline'&&action.type!=='combat-preparation'){
    if(!state.delve&&action.type!=='tutorial-step'&&action.type!=='tutorial-act')return state;
    if(state.delve&&!['combat','auto-combat','tactical-step','tactical-aim','field','use','leave-delve'].includes(action.type))return state;
  }
  const next = structuredClone(state);
  const priorJournal = new Set(next.journal);
  let changed: boolean;
  switch (action.type) {
    case 'combat-discipline': changed=selectDiscipline(next,action.id,action.revision); break;
    case 'road-outpost': changed=applyOutpost(next,action);break;
    case 'regional-story': changed=applyRegionalStory(next,action);break;
    case 'regional-exchange': changed=applyRegionalExchange(next,action);break;
    case 'calling-apprentice': changed=enrollApprenticeship(next,action.revision);break;
    case 'homestead': changed=applyHomestead(next,action);break;
    case 'tutorial-step':
    case 'tutorial-act': changed=applyTutorial(next,action);break;
    case 'bard-rehearse':
    case 'bard-show': changed=applyBardStage(next,action);break;
    case 'museum-exhibit': changed=exhibitSpecimen(next,action);break;
    case 'companion-travel': changed=applyCompanionTravel(next,action);break;
    case 'region-followup-survey':
    case 'region-followup-publish':
    case 'region-report':
    case 'region-improve':
    case 'region-use-work':
    case 'region-enter':
    case 'region-step':
    case 'region-gather':
    case 'region-rest':
    case 'region-refill':
    case 'region-secure':
    case 'region-observe':
    case 'region-camp':
    case 'region-wait':
    case 'region-return':
      changed=applyRegion(next,action);
      break;
    case 'yard-undo':
    case 'yard-redo':
      changed = restoreYardEdit(state,next,action);
      break;
    case 'surface-encounter':
      changed = !next.delve && enterSurface(next,action.cell,action.event);
      break;
    case 'landmark':
      changed=applyLandmark(next,action);
      if(changed){delete next.surfaceTrip;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'ecology':
      changed=applyEcology(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'traveler':
      changed=applyTraveler(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.shelterTrail}
      break;
    case 'trail-freight':
    case 'trail-freight-step':
      changed=applyTrailFreight(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'wildlife-track':
    case 'wildlife-observe':
    case 'wildlife-file':
      changed=applyWildlife(next,action);
      break;
    case 'weather-bulletin':
      changed=applyWeatherBulletin(next,action);
      break;
    case 'weather-study':
      changed=applyWeatherStudy(next,action);
      break;
    case 'river-cross':
    case 'leave-river':
      changed=applyRiver(next,action);
      if(changed&&action.type==='river-cross'){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'subregion-harvest':
      changed=applySubregion(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'rare-harvest':
      changed=applyRareHarvest(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'route-survey':
      changed=applyRouteSurvey(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'cache-trail':
      changed=applyCache(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail;delete next.shelterTrail}
      break;
    case 'shelter':
      changed=applyShelter(next,action);
      if(changed){delete next.surfaceTrip;delete next.landmarkTrail;delete next.ecologyTrail;delete next.travelerTrail}
      break;
    case 'leave-shelter':
      changed=!next.delve&&Boolean(next.shelterTrail);
      if(changed)delete next.shelterTrail;
      break;
    case 'leave-traveler':
      changed=!next.delve&&Boolean(next.travelerTrail);
      if(changed)delete next.travelerTrail;
      break;
    case 'leave-ecology':
      changed=!next.delve&&Boolean(next.ecologyTrail);
      if(changed)delete next.ecologyTrail;
      break;
    case 'leave-landmark':
      changed=!next.delve&&Boolean(next.landmarkTrail);
      if(changed)delete next.landmarkTrail;
      break;
    case 'leave-surface':
      changed = !next.delve && Boolean(next.surfaceTrip);
      if(changed) delete next.surfaceTrip;
      break;
    case 'field':
      changed = next.delve ? applyDelveAction(next, action, events) : applyField(next, action.operation);
      break;
    case 'trace-history':
      changed=traceHistory(next,action.key,action.operation);
      break;
    case 'file-history':
      changed = fileHistory(next, action.key, action.choice);
      break;
    case 'faction-mediation':
      changed = mediateFactions(next,action.resident,action.revision);
      break;
    case 'faction-favor':
      changed = !next.delve && pledgeHelp(next, action.resident);
      break;
    case 'expedition-start':
    case 'expedition-scout':
    case 'expedition-finish':
    case 'expedition-abandon':
    case 'equip-relic':
    case 'equip-guardian-relic':
      changed = applyExpeditionAction(next, action);
      break;
    case 'formation':
      if (!Object.hasOwn(FORMATIONS, action.id) || next.journey.formation === action.id) return state;
      next.journey.formation = action.id;
      changed = true;
      break;
    case 'badge':
      changed = !next.delve?.encounter && claimBadge(next, action.id);
      break;
    case 'goal': {
      const value = action.text.trim().slice(0, 100);
      if (!value) return state;
      next.goals.push({ id: 'goal-' + state.revision, text: value, complete: false });
      changed = true;
      break;
    }
    case 'complete-goal': {
      const goal = next.goals.find((entry) => entry.id === action.id);
      if (!goal || goal.complete) return state;
      goal.complete = true;
      note(next, [`「${goal.text}」を達成した。`, `Completed your goal “${goal.text}”.`], 'good');
      changed = true;
      break;
    }
    default:
      changed =
        next.delve || action.type === 'enter'
          ? applyDelveAction(next, action, events)
          : applyTownAction(next, action);
  }
  if (!changed||!lodgingAllowsEdit(state,next,action)||!shopAllowsEdit(state,next,action)) return state;
  recordBusiness(state,next,action);
  if(finishDefeat(next)){delete next.regionExpedition;delete next.outpostVisit;}
  if(next.outpostVisit&&(addressKey(next.location)!==addressKey(next.outpostVisit.place)||next.delve||next.regionExpedition||next.surfaceTrip||next.landmarkTrail||next.ecologyTrail||next.travelerTrail||next.shelterTrail||next.riverTrail))delete next.outpostVisit;
  observeTutorial(state,next);
  observeHomestead(state,next);
  expireFreights(next,next.defeats>state.defeats||next.fallenAt!==null);
  if(state.delve?.surface && state.surfaceTrip && !next.delve)
    delete next.frontier.alterations[surfaceKey(state.surfaceTrip)];
  if(next.surfaceTrip && (!surfaceTripHere(next) || next.fallenAt !== null || next.defeats>state.defeats || next.delve && !next.delve.surface))
    delete next.surfaceTrip;
  if(next.landmarkTrail&&(!landmarkTrailHere(next)||next.fallenAt!==null||next.defeats>state.defeats||next.delve))delete next.landmarkTrail;
  if(next.ecologyTrail&&(!ecologyTrailHere(next)||next.fallenAt!==null||next.defeats>state.defeats||next.delve))delete next.ecologyTrail;
  if(next.travelerTrail&&(!travelerTrailHere(next)||next.fallenAt!==null||next.defeats>state.defeats||next.delve))delete next.travelerTrail;
  if(next.riverTrail&&(!riverTrailHere(next)||next.fallenAt!==null||next.defeats>state.defeats||next.delve||next.regionExpedition||next.surfaceTrip||next.landmarkTrail||next.ecologyTrail||next.travelerTrail||next.shelterTrail))delete next.riverTrail;
  if(next.shelterTrail&&(!shelterTrailHere(next)||next.fallenAt!==null||next.defeats>state.defeats||next.delve))delete next.shelterTrail;
  if(addressKey(state.location)!==addressKey(next.location)||next.defeats>state.defeats){
    consumeShelterRoute(next,state.location);
  }
  const gathered=action.type==='ecology'&&action.choice==='harvest'?dailyEcology(state)?.resource.activity:undefined;
  observeExpedition(state, next, gathered?{type:'life',activity:gathered}:action);
  observeMuseumSample(state,next,action);
  observeCompanionTravel(state,next,action);
  observeApprenticeship(state,next,action);
  const learned = ADVANCED_IDS.map((id) => techniqueFor(id)!).filter((tech) =>
    tech.unlock?.kind !== 'equipment' && !meetsTechniqueUnlock(state, tech) && meetsTechniqueUnlock(next, tech),
  );
  if (learned.length) note(next, [
    learned.map((tech) => tech.name[0]).join('、') + 'を習得した。',
    'You learned ' + learned.map((tech) => tech.name[1]).join(', ') + '.',
    learned.map((tech) => tech.name[2] ?? tech.name[0]).join('、') + 'を おぼえた。',
  ], 'good');
  if(unchosenDisciplines(next).length>unchosenDisciplines(state).length) note(next,['戦術技能の選択が解放された。能力・戦闘技から選ぼう。','A combat discipline choice is unlocked. Choose one in character techniques.','せんじゅつ ぎのうを えらべるように なった。のうりょく・せんとうわざから えらぼう。'],'good');
  annotateJournal(state,next,priorJournal,action);
  pruneBusiness(next);
  pruneMappedRecon(next);
  next.revision++;
  advanceYardHistory(state,next,action);
  return next;
}
