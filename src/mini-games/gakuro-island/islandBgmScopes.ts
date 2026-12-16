type IslandTrack='rest'|'star_tide_sky'|'dungeon_library'|'dungeon_gym'|'shop'|'math';
type IslandBgmOptions={theme?:'elementary';mode?:'STUDY'};
type Scope=Readonly<{track:IslandTrack;options:IslandBgmOptions;priority:number}>;
type Lease=(()=>void)&{update:(track:IslandTrack,options:IslandBgmOptions)=>void};
type Acquire=(track:IslandTrack,options:IslandBgmOptions,priority:number)=>Lease;

const elementary={theme:'elementary'} as const;
const island:Scope={track:'rest',options:elementary,priority:25};
// A scoped STUDY override creates no BGM source while leaving the global preferences untouched.
const silentIsland:Scope={track:'rest',options:{theme:'elementary',mode:'STUDY'},priority:island.priority};
const sky:Scope={track:'star_tide_sky',options:elementary,priority:32};
const library:Scope={track:'dungeon_library',options:elementary,priority:32};
const gym:Scope={track:'dungeon_gym',options:elementary,priority:32};
const dining:Scope={track:'shop',options:elementary,priority:30};
const study:Scope={track:'math',options:{},priority:40};

function activeScopes(sound:boolean,panel:string|null,museumStudy:boolean):Scope[]{
 if(!sound)return [silentIsland];
 if(panel==='sky')return [island,sky];
 if(panel==='museum')return museumStudy?[island,library,study]:[island,library];
 if(panel==='library'||panel==='school')return [island,library];
 if(panel==='gym')return [island,gym];
 if(panel==='cafe'||panel==='bakery'||panel==='lunch')return [island,dining];
 return [island];
}

/** Keep Island's leases nested; the last release must be the pre-island lease owner. */
export function createIslandBgmScopes(acquire:Acquire){
 const owned:{scope:Scope;release:Lease}[]=[];
 function update(sound:boolean,panel:string|null,museumStudy:boolean){
  const next=activeScopes(sound,panel,museumStudy);
  // Retune the base lease in place so its pre-island snapshot survives mute/unmute.
  const base=owned[0],nextBase=next[0];
  if(base&&base.scope!==nextBase){
   base.release.update(nextBase.track,nextBase.options);
   base.scope=nextBase;
  }
  // Silence outgoing upper leases first; releasing study must not briefly start the room track.
  if(!sound)for(const {scope,release} of owned.slice(1))release.update(scope.track,{...scope.options,mode:'STUDY'});
  let keep=0;
  while(keep<owned.length&&owned[keep].scope===next[keep])keep++;
  while(owned.length>keep)owned.pop()!.release();
  for(const scope of next.slice(keep))owned.push({scope,release:acquire(scope.track,scope.options,scope.priority)});
 }
 return {update,dispose:()=>{while(owned.length)owned.pop()!.release();}};
}
