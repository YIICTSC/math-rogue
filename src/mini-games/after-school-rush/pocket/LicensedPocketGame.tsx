import { PocketDeviceFrame } from '../../arduboy/PocketDeviceFrame';
import { HollowPilot } from './hollow/HollowPilot';
import { BreakoutVPilot } from './breakout-v/BreakoutVPilot';
import { BREAKOUT_KEY, HOLLOW_TRIAL_SCORE, type WavePocketKey } from './licensedEntries';
import './licensedPocket.css';

type Props={id:WavePocketKey;onBack?:()=>void;seed?:number;embedded?:boolean;paused?:boolean;
 onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onScore?:(score:number)=>void;language?:'ja'|'en'};

export function LicensedPocketGame({id,onBack,embedded=false,paused,seed,onPlayable,onTrialEnd,onScore,language}:Props) {
 return <div className="asr-licensed-pocket" data-licensed-pocket={id} data-licensed-embedded={embedded||undefined}>
  {id===BREAKOUT_KEY?
    <BreakoutVPilot onBack={onBack} embedded={embedded} paused={paused} onPlayable={onPlayable} onTrialEnd={onTrialEnd} onScore={onScore} language={language}/>:
    <HollowPilot onBack={onBack} embedded={embedded} paused={paused} seed={seed} goalScore={embedded?HOLLOW_TRIAL_SCORE:undefined}
     onPlayable={onPlayable} onEnd={onTrialEnd} onScore={onScore} renderDevice={props=><PocketDeviceFrame {...props}/>}/>
  }
 </div>;
}
