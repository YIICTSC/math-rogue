import { PocketDeviceFrame } from '../../arduboy/PocketDeviceFrame';
import { HollowPilot } from './hollow/HollowPilot';
import BreakoutVPilot from './breakout-v/BreakoutVPilot';
import { BREAKOUT_KEY, HOLLOW_TRIAL_SCORE, type WavePocketKey } from './licensedEntries';
import type {LanguageMode} from '../../../types';
import { gameText } from '../copy';
import type {PocketPalette} from './appearance';
import './licensedPocket.css';

type Props={id:WavePocketKey;onBack?:()=>void;seed?:number;embedded?:boolean;paused?:boolean;palette?:PocketPalette;
 onPlayable?:()=>void;onTrialEnd?:(success:boolean)=>void;onScore?:(score:number)=>void;languageMode?:LanguageMode};

export function LicensedPocketGame({id,onBack,embedded=false,paused,seed,palette='original',onPlayable,onTrialEnd,onScore,languageMode='JAPANESE'}:Props) {
 return <div className="asr-licensed-pocket" data-licensed-pocket={id} data-pocket-palette={palette} data-licensed-embedded={embedded||undefined}>
  {id===BREAKOUT_KEY?
    <BreakoutVPilot onBack={onBack} embedded={embedded} paused={paused} onPlayable={onPlayable} onTrialEnd={onTrialEnd} onScore={onScore} language={languageMode==='ENGLISH'?'en':'ja'}/>:
    <HollowPilot onBack={onBack} languageMode={languageMode} palette={palette} embedded={embedded} paused={paused} seed={seed} goalScore={embedded?HOLLOW_TRIAL_SCORE:undefined}
     onPlayable={onPlayable} onEnd={onTrialEnd} onScore={onScore} renderDevice={props=><PocketDeviceFrame {...props} controlsLabel={gameText(languageMode,['ゲーム操作','Game controls','ゲームそうさ'])}/>}/>
  }
 </div>;
}
