import type { Aircraft } from './courses.ts';

export type FlightTrack='rest'|'math'|'victory'|'paper_plane_vacation'|'star_tide_sky'|'paper_plane_battle'|'map'|'paper_plane_setup';
export type FlightTheme='elementary'|'high-school'|'star-tide';
export type FlightAceCue='01-title'|'02-study'|'03-parachute'|'04-glider'|'05-jetpack'|'06-airplane'|'07-results'|'08-training';
export type FlightAceAsset=`bgm-new/flight-school/ace/${FlightAceCue}.mp3`;
export type FlightMusicSelection={track:FlightTrack;theme:FlightTheme;asset:FlightAceAsset};
export type FlightPlaybackOptions={theme:FlightTheme;newModeAsset?:FlightAceAsset};
export type FlightMusicMode='NEW'|'OLD'|'OSCILLATOR'|'STUDY';
export type FlightSchoolStage='hangar'|'log'|'quiz'|'flight'|'result'|'combat'|'routes';
export type RouteMusicStage='quiz'|'planning'|'loading'|'flight'|'result'|'error';
export type TrainingMusicStage='brief'|'quiz'|'loading'|'error'|'play'|'result';

const selection=(track:FlightTrack,theme:FlightTheme,cue:FlightAceCue):FlightMusicSelection=>
 ({track,theme,asset:`bgm-new/flight-school/ace/${cue}.mp3`});
const flightTracks={parachute:'paper_plane_vacation',glider:'star_tide_sky',jetpack:'paper_plane_battle',plane:'map'} as const;
const flightCues={parachute:'03-parachute',glider:'04-glider',jetpack:'05-jetpack',plane:'06-airplane'} as const;

/** Preserve every old stage's track and theme; dedicate ACE only to global NEW. */
export function mainFlightMusic(stage:FlightSchoolStage,aircraft:Aircraft,medal:boolean):FlightMusicSelection{
 if(stage==='flight'){
   const track=flightTracks[aircraft];
   return selection(track,track==='map'?'high-school':'elementary',flightCues[aircraft]);
 }
 if(stage==='quiz')return selection('math','high-school','02-study');
 if(stage==='result')return selection(medal?'victory':'rest','elementary','07-results');
 // The nested route/training scope will override this parent while open.
 return selection('rest',stage==='hangar'||stage==='log'?'high-school':'elementary','01-title');
}
export function routeFlightMusic(stage:RouteMusicStage,medal:boolean):FlightMusicSelection{
 if(stage==='quiz')return selection('math','high-school','02-study');
 if(stage==='flight')return selection('map','high-school','06-airplane');
 if(stage==='result')return selection(medal?'victory':'rest','elementary','07-results');
 return selection('rest','high-school','02-study');
}
export function trainingFlightMusic(stage:TrainingMusicStage,passed:boolean):FlightMusicSelection{
 if(stage==='play')return selection('paper_plane_battle','elementary','08-training');
 if(stage==='quiz')return selection('math','elementary','02-study');
 if(stage==='result')return selection(passed?'victory':'paper_plane_setup','elementary','07-results');
 return selection('paper_plane_setup','elementary','02-study');
}
/** The glider's OLD mode intentionally retains the pre-existing vacation cue. */
export function legacyFlightMusic(selection:FlightMusicSelection,mode:FlightMusicMode){
 const track=selection.track==='star_tide_sky'&&mode==='OLD'?'paper_plane_vacation':selection.track;
 const theme=track==='star_tide_sky'?'star-tide':selection.theme;
 return {track,theme};
}

type Lease=(()=>void)&{update:(track:FlightTrack,options:FlightPlaybackOptions)=>void};
type Playback={track:FlightTrack;theme:FlightTheme;asset:FlightAceAsset};
export function createFlightMusicSession(acquire:(track:FlightTrack,options:FlightPlaybackOptions,priority:number)=>Lease,readMode:()=>FlightMusicMode,priority=25){
 let lease:Lease|undefined,requested:FlightMusicSelection|undefined,applied:Playback|undefined;
 function refresh(){
   if(!requested)return;
   const mode=readMode(),next={...legacyFlightMusic(requested,mode),asset:requested.asset};
   // Legacy mode must not restart a shared cue solely because NEW's asset
   // changes. Keep the requested selection to restore it on NEW.
   if(lease&&applied?.track===next.track&&applied?.theme===next.theme&&
       (applied.asset===next.asset||mode!=='NEW'))return;
   const options:FlightPlaybackOptions={theme:next.theme,newModeAsset:next.asset};
   if(lease)lease.update(next.track,options);
   else lease=acquire(next.track,options,priority);
   applied=next;
 }
 return {
  set(selection:FlightMusicSelection){requested=selection;refresh();},
  refresh,
  dispose(){const owned=lease;lease=undefined;applied=undefined;requested=undefined;owned?.();},
 };
}
