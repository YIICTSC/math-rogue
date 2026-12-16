import type {FossilId,FossilWaveSevenId,FossilWaveEightId,FossilWaveNineId,FossilWaveTenId,FossilWaveElevenId,FossilWaveTwelveId,FossilWaveThirteenId,FossilWaveFourteenId,FossilWaveFifteenId,FossilWaveSixteenId} from './fossilCatalog';
import type {IslandPoint} from './engine';
import {fossilExhibitPoint,museumExhibitFloor,type MuseumExhibitFloor} from './museumExhibitFloor';

export const MUSEUM_ENTRY={x:4,z:6};
// IDs and shelf order keep the catalogue, donations and descriptions stable.
const fossilSlots=[
 'fossil-ammonite','fossil-trilobite','fossil-shark-tooth','fossil-fern-imprint','fossil-vertebra',
 'fossil-belemnite','fossil-crinoid','fossil-coral','fossil-mammoth-molar','fossil-dinosaur-track','fossil-bivalve',
 'fossil-fish-imprint','fossil-ginkgo','fossil-petrified-wood','fossil-egg-fragment','fossil-echinoid',
 'fossil-eurypterid','fossil-dragonfly-wing','fossil-gastropod',
] as const satisfies readonly Exclude<FossilId,FossilWaveSevenId|FossilWaveEightId|FossilWaveNineId|FossilWaveTenId|FossilWaveElevenId|FossilWaveTwelveId|FossilWaveThirteenId|FossilWaveFourteenId|FossilWaveFifteenId|FossilWaveSixteenId>[];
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
} as const satisfies Partial<Record<(typeof fossilSlots)[number],readonly (FossilWaveThirteenId|FossilWaveFourteenId|FossilWaveFifteenId|FossilWaveSixteenId)[]>>;
export const hasFossilShowcase=(id:string):id is keyof typeof MUSEUM_FOSSIL_SHOWCASE=>Object.hasOwn(MUSEUM_FOSSIL_SHOWCASE,id);
export const MUSEUM_SLOTS=fossilSlots.map(id=>({id,...fossilExhibitPoint(id)}));
// Existing trays keep their ID, label, and entire specimen list in their new zone.
const fossilTrays=[
 {id:'fossil-ocean-tray',label:['海のかたちの標本棚','Shapes from ancient seas','うみの かたちの ひょうほんだな'],
  ids:['fossil-straight-nautiloid','fossil-brachiopod','fossil-ray-tooth-plate','fossil-graptolite','fossil-scaphopod','fossil-horn-coral','fossil-hyolith','fossil-glass-sponge','fossil-placoderm-shield']},
 {id:'fossil-imprint-tray',label:['地層に残る形の標本棚','Shapes preserved in rock','ちそうに のこる かたちの ひょうほんだな'],
  ids:['fossil-radiodont','fossil-cone-imprint','fossil-burrow-cast','fossil-maple-samara','fossil-beetle-elytra','fossil-arthropod-trackway','fossil-cooksonia','fossil-turtle-shell-seam','fossil-pterosaur-wing-digit']},
 {id:'fossil-strata-stories-tray',label:['地層の記録','Stories preserved in strata','ちそうの きろく'],
  ids:['fossil-stromatolite','fossil-scale-tree-bark','fossil-coprolite','fossil-horsetail-node','fossil-ant-amber','fossil-osteoderm','fossil-chiton-valves','fossil-horseshoe-crab','fossil-leaf-mine']},
 {id:'fossil-minute-shapes-tray',label:['小さな形と羽毛','Tiny shapes and feathers','ちいさな かたちと うもう'],
  ids:['fossil-conodont','fossil-blastoid','fossil-feather-imprint','fossil-brittle-star','fossil-fish-otolith','fossil-foraminifer','fossil-edrioasteroid','fossil-scolecodont','fossil-charophyte-gyrogonite']},
] as const satisfies readonly {id:string;label:readonly [string,string,string];ids:readonly (FossilWaveSevenId|FossilWaveEightId|FossilWaveNineId|FossilWaveTenId|FossilWaveElevenId|FossilWaveTwelveId)[]}[];
export const MUSEUM_FOSSIL_TRAYS=fossilTrays.map(tray=>({...tray,...fossilExhibitPoint(tray.id)}));
const FOSSIL_OBSTACLES=[...MUSEUM_SLOTS,...MUSEUM_FOSSIL_TRAYS];
export const museumDistance=(a:IslandPoint,b:IslandPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export type MuseumObstacle=IslandPoint&{span?:number};
export const museumCanStand=(p:IslandPoint,slots:readonly MuseumObstacle[]=FOSSIL_OBSTACLES,floor:MuseumExhibitFloor=museumExhibitFloor(slots===FOSSIL_OBSTACLES?'fossil':'fish'))=>p.x>=(floor.left??0)+.4&&p.x<=(floor.left??0)+floor.width-.4&&p.z>=(floor.top??0)+(floor.northWalkInset??.85)&&p.z<=(floor.top??0)+floor.depth-.35&&slots.every(s=>!s.span||s.span===.45?museumDistance(s,p)>=.66:Math.abs(s.z-p.z)>=.64||Math.abs(s.x-p.x)>=s.span+.22);
export function museumStep(p:IslandPoint,dx:number,dz:number,slots:readonly MuseumObstacle[]=FOSSIL_OBSTACLES,floor:MuseumExhibitFloor=museumExhibitFloor(slots===FOSSIL_OBSTACLES?'fossil':'fish')):IslandPoint{
 let next=p;const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));
 for(let i=0;i<count;i++){
  const both={x:next.x+dx/count,z:next.z+dz/count};
  if(museumCanStand(both,slots,floor)){next=both;continue;}
  const x={x:both.x,z:next.z};if(dx&&museumCanStand(x,slots,floor))next=x;
  const z={x:next.x,z:both.z};if(dz&&museumCanStand(z,slots,floor))next=z;
 }
 return next;
}
