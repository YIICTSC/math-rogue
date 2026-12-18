import type {Phase} from './insideMatch';

/** Stock Learning Rogue cues; keep paired phases on one uninterrupted loop. */
export function insideMusicCue(phase:Phase|'entry',found=false){
 switch(phase){
  case 'entry':return 'paper_plane_setup';
  case 'lobby':return 'rest';
  case 'topic':
  case 'insider':return 'event';
  case 'question':
  case 'answer':return 'math';
  case 'judge':
  case 'suspect':return 'poker_play';
  case 'result':return found?'victory':'reward';
 }
}
