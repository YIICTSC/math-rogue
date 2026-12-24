type IslandTrack='rest'|'star_tide_sky'|'dungeon_library'|'dungeon_gym'|'shop'|'math';
type IslandAceCue='01-title'|'02-day'|'03-night'|'04-facility';
type IslandBgmOptions={theme?:'elementary';mode?:'STUDY';newModeAsset?:`bgm-new/${string}.mp3`};
type Scope=Readonly<{track:IslandTrack;options:IslandBgmOptions;priority:number}>;
type Lease=(()=>void)&{update:(track:IslandTrack,options:IslandBgmOptions)=>void};
type Acquire=(track:IslandTrack,options:IslandBgmOptions,priority:number)=>Lease;
type IslandBgmContext=Readonly<{phase:'title'|'setup'|'field';night:boolean;facility:boolean}>;

// The NEW soundtrack follows the same clock cutoffs as both IslandScene renderers.
// The legacy tracks below stay in place for OLD mode and playable fallbacks.
const withAce=(cue:IslandAceCue):IslandBgmOptions=>({theme:'elementary',newModeAsset:`bgm-new/island/ace/${cue}.mp3`});
const title:Scope={track:'rest',options:withAce('01-title'),priority:25};
const island:Scope={track:'rest',options:withAce('02-day'),priority:25};
const islandNight:Scope={track:'rest',options:withAce('03-night'),priority:25};
const facilityOptions=withAce('04-facility');
const interior:Scope={track:'rest',options:facilityOptions,priority:30};
// Never retain the dedicated file on a silent lease; it must not start a new source.
const silentIsland:Scope={track:'rest',options:{theme:'elementary',mode:'STUDY'},priority:island.priority};
const sky:Scope={track:'star_tide_sky',options:facilityOptions,priority:32};
const library:Scope={track:'dungeon_library',options:facilityOptions,priority:32};
const gym:Scope={track:'dungeon_gym',options:facilityOptions,priority:32};
const dining:Scope={track:'shop',options:facilityOptions,priority:30};
// Preserve the dedicated learning flow in the museum and its priority.
const study:Scope={track:'math',options:{},priority:40};
const defaultContext:IslandBgmContext={phase:'field',night:false,facility:false};

export const islandBgmNight=(hour:number)=>hour<5||hour>=20;

function activeScopes(sound:boolean,panel:string|null,museumStudy:boolean,context:IslandBgmContext):Scope[]{
 if(!sound)return [silentIsland];
 if(context.phase!=='field')return [title];
 const field=context.night?islandNight:island;
 if(panel==='sky')return [field,sky];
 if(panel==='museum')return museumStudy?[field,library,study]:[field,library];
 if(panel==='library'||panel==='school')return [field,library];
 if(panel==='gym')return [field,gym];
 if(panel==='cafe'||panel==='bakery'||panel==='lunch')return [field,dining];
 if(context.facility)return [field,interior];
 return [field];
}

/** Keep Island's leases nested; the last release must be the pre-island lease owner. */
export function createIslandBgmScopes(acquire:Acquire){
 const owned:{scope:Scope;release:Lease}[]=[];
 function update(sound:boolean,panel:string|null,museumStudy:boolean,context:IslandBgmContext=defaultContext){
  const next=activeScopes(sound,panel,museumStudy,context);
  // Retune the base lease in place so its pre-island snapshot survives day to
  // night, title transitions and mute/unmute.
  const base=owned[0],nextBase=next[0];
  if(base&&base.scope!==nextBase){
   base.release.update(nextBase.track,nextBase.options);
   base.scope=nextBase;
  }
  // Silence outgoing upper leases first; releasing study must not briefly start the room track.
  if(!sound)for(const {scope,release} of owned.slice(1))release.update(scope.track,{...scope.options,mode:'STUDY',newModeAsset:undefined});
  let keep=0;
  while(keep<owned.length&&owned[keep].scope===next[keep])keep++;
  while(owned.length>keep)owned.pop()!.release();
  for(const scope of next.slice(keep))owned.push({scope,release:acquire(scope.track,scope.options,scope.priority)});
 }
 return {update,dispose:()=>{while(owned.length)owned.pop()!.release();}};
}

