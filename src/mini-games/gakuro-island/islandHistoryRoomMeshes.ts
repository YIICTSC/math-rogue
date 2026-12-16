import type * as T from 'three';
import {HISTORY_CASES,HISTORY_ENTRY,HISTORY_SOURCES_IDS,HISTORY_TABLE} from './museumIslandHistoryData';

type Box=T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>;
type Shapes={
 box:(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>Box;
 roll:(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>Box;
 retain:(mesh:T.Object3D)=>void;
 paint:(mesh:Box,color:string)=>void;
};

export function buildHistoryRoom({box,roll,retain,paint}:Shapes) {
 const wood='#90705a',trim='#d9b688',ink='#617568',paper='#fae9bc',gold='#d9a56a';
 // Door mat and wall panorama: a coast scene made from simple relief shapes.
 box('#819488',HISTORY_ENTRY.x,.014,HISTORY_ENTRY.z,.87,.027,.66);
 box(wood,3,.12,-.43,7,.23,.10);
 box('#e0bea0',3,.79,-.53,7,1.57,.15);
 box(wood,3,1.18,-.39,4.6,.61,.11);
 box('#9bb5a7',3,1.18,-.327,4.42,.45,.03);
 box('#74a1aa',3,1.075,-.305,4.40,.17,.03);
 for(const x of [1.27,4.71]) {
  box('#dfbd86',x,1.14,-.27,.54,.19,.045);
  box('#ad8066',x,1.26,-.258,.34,.10,.044);
 }
 box('#e1cea4',3,1.12,-.276,2.6,.061,.045);
 for(const x of [1.81,2.54,3.27,4.01])box(wood,x,1.054,-.25,.077,.19,.04);

 const markers=HISTORY_SOURCES_IDS.map(id=>{
  const {x,z}=HISTORY_CASES[id];
  box(wood,x,.29,z,.91,.58,.85);
  box(trim,x,.59,z,1,.13,.93);
  box('#b3c8ba',x,.811,z-.35,.94,.38,.068);
  box('#d0d9b5',x,.697,z,.88,.063,.75);
  // Low transparent-looking framing keeps all of the props readable.
  for(const xx of [x-.43,x+.43]) {
   box('#94b7ae',xx,.794,z,.048,.234,.75);
   box('#f6e4bd',xx,.914,z,.059,.036,.79);
  }
  if(id==='ferry'){
   const token=box('#a17853',x,.873,z-.045,.39,.32,.116);
   token.rotation.x=-.21;
   box(paper,x,.815,z+.022,.206,.036,.036);
   box(paper,x,.867,z+.021,.022,.109,.034);
   box(paper,x+.051,.884,z+.021,.094,.063,.035).rotation.z=-.38;
   roll('#624a40',x,.989,z+.012,.055,.035,.058).rotation.x=Math.PI/2;
  }else if(id==='bridge'){
   box(ink,x,.773,z-.035,.43,.116,.32);
   box(paper,x+.018,.829,z-.035,.37,.043,.287);
   box(ink,x,.854,z-.043,.41,.018,.31);
   for(const aspect of [-1,1])box('#b8cc9c',x+aspect*.101,.868,z-.051,.13,.012,.023);
   box(wood,x-.202,.829,z-.043,.036,.057,.32);
  }else{
   box('#9d6171',x,.828,z-.118,.55,.305,.071);
   box(paper,x,.831,z-.074,.49,.25,.026);
   box('#b58388',x,.876,z-.058,.41,.057,.021);
   for(const xx of [x-.155,x,x+.155])box('#c97885',xx,.881,z-.042,.071,.048,.017);
   box(gold,x,.775,z-.056,.37,.026,.02);
  }
  const marker=box('#c7b396',x,.662,z+.34,.46,.022,.117);retain(marker);return marker;
 });
 const {x,z}=HISTORY_TABLE;
 for(const dx of [-.34,.34])for(const dz of [-.3,.3])box(wood,x+dx,.282,z+dz,.12,.56,.13);
 box(wood,x,.56,z,.98,.155,.88);
 box(trim,x,.653,z,1.04,.085,.94);
 box(ink,x,.707,z,.85,.025,.61);
 box(paper,x,.729,z,.76,.029,.51);
 box(wood,x,.75,z,.65,.014,.03);
 for(const dx of [-.205,0,.205])roll(gold,x+dx,.772,z,.079,.015,.079);
 const tableMarker=box('#bcac8e',x,.710,z+.369,.44,.021,.103);retain(tableMarker);
 return (active:number,progress:number)=>{
  markers.forEach((m,i)=>paint(m,active===i?'#ffdf73':progress&(1<<i)?'#719982':'#c7b396'));
  paint(tableMarker,active===markers.length?'#ffdf73':progress&8?'#719982':'#bcac8e');
 };
}
