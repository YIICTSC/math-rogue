import type {FossilId,FossilWaveSevenId,FossilWaveEightId,FossilWaveNineId,FossilWaveTenId,FossilWaveElevenId,FossilWaveTwelveId,FossilWaveThirteenId,FossilWaveFourteenId,FossilWaveFifteenId,FossilWaveSixteenId} from './fossilCatalog';
import type {IslandPoint} from './engine';

export const MUSEUM_ENTRY={x:4,z:6};
// Stable, curated positions: the original five cases never move.
const fossilSlots={
 'fossil-ammonite':[1,2],'fossil-trilobite':[3,2],'fossil-shark-tooth':[5,2],'fossil-fern-imprint':[7,2],'fossil-vertebra':[4,4],
 'fossil-belemnite':[.95,3.65],'fossil-crinoid':[7.05,3.65],'fossil-coral':[.95,5.15],'fossil-mammoth-molar':[2.55,5.15],
 'fossil-dinosaur-track':[5.45,5.15],'fossil-bivalve':[7.05,5.15],'fossil-fish-imprint':[1.8,6.22],'fossil-ginkgo':[6.2,6.22],
 // Rear cases and staggered middle aisles keep old cases and the entrance intact.
 'fossil-petrified-wood':[1.6,1.1],'fossil-egg-fragment':[4,1.1],'fossil-echinoid':[6,1.5],
 'fossil-eurypterid':[2.4,3.1],'fossil-dragonfly-wing':[5.2,3.1],'fossil-gastropod':[4,2.7],
} as const satisfies Record<Exclude<FossilId,FossilWaveSevenId|FossilWaveEightId|FossilWaveNineId|FossilWaveTenId|FossilWaveElevenId|FossilWaveTwelveId|FossilWaveThirteenId|FossilWaveFourteenId|FossilWaveFifteenId|FossilWaveSixteenId>,readonly [number,number]>;
// The original single plinths keep their visible specimen at its exact former pose.
export const MUSEUM_FOSSIL_SHOWCASE={
 'fossil-fish-imprint':['fossil-acanthodian-spine','fossil-conulariid','fossil-shell-drill-hole'],
 'fossil-dinosaur-track':['fossil-bisaccate-pollen','fossil-jellyfish-imprint','fossil-radiolarian-test'],
 'fossil-dragonfly-wing':['fossil-fenestrate-bryozoan','fossil-aeger-shrimp','fossil-helicoprion-whorl'],
 'fossil-ginkgo':['fossil-leaf-stomata','fossil-insect-gall','fossil-root-cast'],
 'fossil-bivalve':['fossil-mosasaur-jaw','fossil-centric-diatom','fossil-shark-denticles'],
 'fossil-petrified-wood':['fossil-legume-pod','fossil-sloth-claw','fossil-bird-furcula'],
 'fossil-belemnite':['fossil-crinoid-crown','fossil-belemnite-ink-sac','fossil-whale-ear-bone'],
 'fossil-fern-imprint':['fossil-amber-flower','fossil-palm-segment'],
 'fossil-mammoth-molar':['fossil-three-toed-horse','fossil-moa-foot-bone'],
} as const satisfies Partial<Record<keyof typeof fossilSlots,readonly (FossilWaveThirteenId|FossilWaveFourteenId|FossilWaveFifteenId|FossilWaveSixteenId)[]>>;
export const hasFossilShowcase=(id:string):id is keyof typeof MUSEUM_FOSSIL_SHOWCASE=>Object.hasOwn(MUSEUM_FOSSIL_SHOWCASE,id);
export const MUSEUM_SLOTS=(Object.keys(fossilSlots) as (keyof typeof fossilSlots)[]).map(id=>({id,x:fossilSlots[id][0],z:fossilSlots[id][1]}));
// The two compact trays share the entrance sight line, not a narrow middle aisle.
export const MUSEUM_FOSSIL_TRAYS=[
 {id:'fossil-ocean-tray',x:3.06,z:6.4,label:['海のかたちの標本棚','Shapes from ancient seas','うみの かたちの ひょうほんだな'],
  ids:['fossil-straight-nautiloid','fossil-brachiopod','fossil-ray-tooth-plate','fossil-graptolite','fossil-scaphopod','fossil-horn-coral','fossil-hyolith','fossil-glass-sponge','fossil-placoderm-shield']},
 {id:'fossil-imprint-tray',x:4.94,z:6.4,label:['地層に残る形の標本棚','Shapes preserved in rock','ちそうに のこる かたちの ひょうほんだな'],
  ids:['fossil-radiodont','fossil-cone-imprint','fossil-burrow-cast','fossil-maple-samara','fossil-beetle-elytra','fossil-arthropod-trackway','fossil-cooksonia','fossil-turtle-shell-seam','fossil-pterosaur-wing-digit']},
 // The side-wall shelf leaves the entrance approach open on both sides of the centerline.
 {id:'fossil-strata-stories-tray',x:.75,z:2.82,label:['地層の記録','Stories preserved in strata','ちそうの きろく'],
  ids:['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite','fossil-horsetail-node','fossil-ant-amber','fossil-osteoderm','fossil-chiton-valves','fossil-horseshoe-crab','fossil-leaf-mine']},
 {id:'fossil-minute-shapes-tray',x:7.2,z:2.85,label:['小さな形と羽毛','Tiny shapes and feathers','ちいさな かたちと うもう'],
  ids:['fossil-conodont','fossil-blastoid','fossil-feather-imprint','fossil-brittle-star','fossil-fish-otolith','fossil-foraminifer','fossil-edrioasteroid','fossil-scolecodont','fossil-charophyte-gyrogonite']},
] as const satisfies readonly {id:string;x:number;z:number;label:readonly [string,string,string];ids:readonly (FossilWaveSevenId|FossilWaveEightId|FossilWaveNineId|FossilWaveTenId|FossilWaveElevenId|FossilWaveTwelveId)[]}[];
const FOSSIL_OBSTACLES=[...MUSEUM_SLOTS,...MUSEUM_FOSSIL_TRAYS];
export const museumDistance=(a:IslandPoint,b:IslandPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export type MuseumObstacle=IslandPoint&{span?:number};
export const museumCanStand=(p:IslandPoint,slots:readonly MuseumObstacle[]=FOSSIL_OBSTACLES)=>p.x>=.4&&p.x<=7.6&&p.z>=.85&&p.z<=6.65&&slots.every(s=>!s.span||s.span===.45?museumDistance(s,p)>=.66:Math.abs(s.z-p.z)>=.64||Math.abs(s.x-p.x)>=s.span+.22);
export function museumStep(p:IslandPoint,dx:number,dz:number,slots:readonly MuseumObstacle[]=FOSSIL_OBSTACLES):IslandPoint{
 let next=p;const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));
 for(let i=0;i<count;i++){
  const both={x:next.x+dx/count,z:next.z+dz/count};
  if(museumCanStand(both,slots)){next=both;continue;}
  const x={x:both.x,z:next.z};if(dx&&museumCanStand(x,slots))next=x;
  const z={x:next.x,z:both.z};if(dz&&museumCanStand(z,slots))next=z;
 }
 return next;
}
