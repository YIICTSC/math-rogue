import { PocketDeviceFrame } from '../../arduboy/PocketDeviceFrame';
import { HollowPilot } from './hollow/HollowPilot';
import FlappyBallPilot from './flappy-ball/FlappyBallPilot';
import BreakoutVPilot from './breakout-v/BreakoutVPilot';
import { BREAKOUT_KEY, FLAPPY_KEY, FLAPPY_TRIAL_SEED, HOLLOW_TRIAL_SCORE, type WavePocketKey } from './licensedEntries';
import type {PocketPalette} from './appearance';
import './licensedPocket.css';

type Props={id:WavePocketKey;onBack?:()=>void;seed?:number;embedded?:boolean;paused?:boolean;palette?:PocketPalette;
 onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onScore?:(score:number)=>void;language?:'ja'|'en'};

export function LicensedPocketGame({id,onBack,embedded=false,paused,seed,palette='original',onPlayable,onTrialEnd,onScore,language}:Props) {
 return <div className="asr-licensed-pocket" data-licensed-pocket={id} data-pocket-palette={palette} data-licensed-embedded={embedded||undefined}>
  {id===BREAKOUT_KEY?
    <BreakoutVPilot onBack={onBack} embedded={embedded} paused={paused} onPlayable={onPlayable} onTrialEnd={onTrialEnd} onScore={onScore} language={language}/>:
   id===FLAPPY_KEY?
    <FlappyBallPilot onBack={onBack} embedded={embedded} paused={paused} seed={embedded?FLAPPY_TRIAL_SEED:undefined} palette={palette}
     onPlayable={onPlayable} onTrialEnd={onTrialEnd} onScore={onScore} language={language}/>:
    <HollowPilot onBack={onBack} palette={palette} embedded={embedded} paused={paused} seed={seed} goalScore={embedded?HOLLOW_TRIAL_SCORE:undefined}
     onPlayable={onPlayable} onEnd={onTrialEnd} onScore={onScore} renderDevice={props=><PocketDeviceFrame {...props}/>}/>
  }
 </div>;
}
