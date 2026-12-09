import type {Group} from 'three';

/** Original sculpted silhouettes for the salon. Names/IDs are independent of palette values. */
export const SALON_HAIR_WAVE_TWO_NAMES={
 pixie:['ピクシーカット','Textured pixie','ピクシー カット'],
 undercut:['刈り上げサイド','Side undercut','かりあげ サイド'],
 centerPart:['センター分け','Center-part curtains','センター わけ'],
 bluntLob:['切りそろえロブ','Blunt long bob','きりそろえ ロブ'],
 twinBraids:['二つ編みおさげ','Twin braids','みつあみの おさげ'],
 crownBraid:['編みこみクラウン','Braided crown','あみこみ クラウン'],
 lowChignon:['低めシニヨン','Low chignon','ひくめ シニヨン'],
 coilyRound:['ふんわりカール','Rounded coils','ふんわり カール'],
 highQuiff:['立ち上げクイッフ','Sculpted quiff','たちあげ クイッフ'],
 sideTail:['横結び','Side ponytail','よこむすび'],
} as const;
export type SalonHairWaveTwoId=keyof typeof SALON_HAIR_WAVE_TWO_NAMES;
type Strand='base'|'accent';
type AddPart=(g:Group,strand:Strand,x:number,y:number,z:number,w:number,h:number,d:number,rotation?:number,rounded?:boolean)=>unknown;

/** Positions are in uncovered head bounds: origin at the face center, +Z is forward.
 * Geometry and materials are shared and disposed by the caller. A style gets its own
 * scalp layer so a clip, braid or freshly cut side never depends on a previous style. */
export function buildSalonHairWaveTwo(makeGroup:(id:SalonHairWaveTwoId)=>Group,part:AddPart){
 const piece=(g:Group,x:number,y:number,z:number,w:number,h:number,d:number,r=0,round=false,shade:Strand='base')=>
  part(g,shade,x,y,z,w,h,d,r,round);
 // Covers the scalp at the top and back but leaves the face clear below the hairline.
 const scalp=(g:Group,top=.416,width=1.075,back=.27,backHeight=.48)=>{
  piece(g,0,top,-.025,width,.265,1.12);
  piece(g,0,back,-.46,width,backHeight,.204);
 };
 const pixie=makeGroup('pixie');scalp(pixie,.425,1.057,.24,.44);
 for(const x of [-.499,.499])piece(pixie,x,.213,-.05,.14,.395,.82);
 for(const [x,y,r,i] of [[-.354,.51,-.38,0],[-.165,.57,-.24,1],[.065,.546,.23,0],[.273,.482,.36,0],[.411,.382,.42,1]] as const)
  piece(pixie,x,y,.442,.205,.236,.23,r,false,i?'accent':'base');
 piece(pixie,-.12,.583,.105,.59,.105,.47,.13);

 const undercut=makeGroup('undercut');scalp(undercut,.43,1.054,.33,.329);
 piece(undercut,-.452,.09,-.087,.167,.311,.72);
 piece(undercut,.492,.196,-.06,.066,.335,.81);
 piece(undercut,.513,.196,.182,.042,.161,.245,0,false,'accent');
 piece(undercut,-.133,.566,-.069,.739,.269,.916,-.195);
 piece(undercut,-.279,.409,.469,.413,.307,.238,-.41);
 piece(undercut,-.209,.626,.24,.587,.115,.389,-.2,false,'accent');
 piece(undercut,.11,.542,.398,.434,.205,.31,-.32);
 piece(undercut,-.447,.286,.392,.161,.286,.193,-.20);

 const curtains=makeGroup('centerPart');scalp(curtains,.417,1.073,.165,.64);
 for(const k of [-1,1]){
  piece(curtains,k*.276,.519,-.013,.454,.194,.913,k*.109,false,'accent');
  piece(curtains,k*.255,.369,.481,.476,.207,.2,k*.29);
  piece(curtains,k*.414,.237,.486,.249,.338,.206,k*.28);
  piece(curtains,k*.508,.027,.312,.16,.405,.34,k*.08);
  piece(curtains,k*.48,-.145,.182,.19,.246,.432,-k*.19,true);
 }
 piece(curtains,0,.417,.436,.15,.188,.12);

 const lob=makeGroup('bluntLob');scalp(lob,.419,1.084,.144,.69);
 piece(lob,0,-.205,-.429,1.08,.62,.281);
 piece(lob,0,.347,.487,.95,.237,.188);
 piece(lob,-.20,.254,.539,.461,.088,.121,0,false,'accent');
 for(const k of [-1,1]){
  piece(lob,k*.505,-.075,.032,.205,.91,.957);
  piece(lob,k*.495,-.495,.045,.22,.131,.90,0,false,'accent');
  piece(lob,k*.423,-.339,.458,.175,.442,.185);
 }

 const braids=makeGroup('twinBraids');scalp(braids,.418,1.062,.208,.47);
 for(const k of [-1,1]){
  piece(braids,k*.28,.39,.477,.46,.24,.19,k*.36);
  piece(braids,k*.504,.159,.238,.191,.55,.507,k*.05);
  for(let i=0;i<6;i++){
   const x=k*(.497+(i%2?.052:-.033)-i*.012),y=-.203-i*.096,z=.333+i*.029;
   piece(braids,x,y,z,.188-i*.01,.171,.183-i*.007,k*(i%2?-.44:.39),true,i%3===1?'accent':'base');
  }
  piece(braids,k*.424,-.74,.46,.102,.105,.132,k*.12,false,'accent');
  piece(braids,k*.417,-.804,.466,.128,.153,.144,k*.14);
 }

 const crown=makeGroup('crownBraid');scalp(crown,.401,1.067,.249,.432);
 piece(crown,0,.335,.46,.974,.199,.139);
 for(let i=0;i<15;i++){
  const a=(i/15)*Math.PI*2,x=.465*Math.cos(a),z=.451*Math.sin(a);
  const y=.545+Math.sin(a)*.122+(i%2?.025:-.025);
  piece(crown,x,y,z,.273,.205,.243,Math.sin(a)*.53,true,i%3===0?'accent':'base');
 }
 piece(crown,-.471,.275,.33,.167,.246,.233,.25);
 piece(crown,.459,.33,.275,.143,.187,.231,-.25);

 const chignon=makeGroup('lowChignon');scalp(chignon,.422,1.06,.196,.535);
 piece(chignon,-.19,.353,.468,.593,.243,.177,-.25);
 piece(chignon,.276,.384,.459,.451,.214,.168,.22);
 piece(chignon,-.481,.117,.014,.148,.405,.732);
 piece(chignon,.478,.115,-.022,.153,.43,.71);
 piece(chignon,.271,-.144,-.578,.573,.471,.433,-.26,true);
 piece(chignon,.451,-.190,-.57,.50,.358,.387,.30,true);
 piece(chignon,.308,-.226,-.634,.39,.224,.306,.31,true,'accent');
 piece(chignon,.5,-.025,-.466,.304,.318,.33,-.25,true);

 const coils=makeGroup('coilyRound');
 piece(coils,0,.401,-.093,1.134,.509,1.169,0,true);
 piece(coils,0,.192,-.42,1.109,.654,.403,0,true);
 for(let i=0;i<12;i++){
  const a=(i/12)*Math.PI*2,x=.459*Math.cos(a),z=.471*Math.sin(a);
  piece(coils,x,.441+(i%3)*.054+Math.sin(a)*.015,z,.39,.327,.371,Math.sin(a)*.37,true,i%5===0?'accent':'base');
 }
 for(let i=0;i<5;i++)piece(coils,-.36+i*.18,.664+(i%2)*.059,-.05,.36,.27,.44,.18,true,i===2?'accent':'base');
 for(const k of [-1,1])piece(coils,k*.487,.175,-.24,.341,.386,.46,k*.18,true);

 const quiff=makeGroup('highQuiff');scalp(quiff,.428,1.056,.285,.417);
 piece(quiff,-.476,.197,.039,.143,.365,.847);
 piece(quiff,.476,.197,.039,.143,.365,.847);
 piece(quiff,.024,.604,.159,.867,.234,.757,-.119);
 piece(quiff,.076,.718,.264,.771,.223,.503,-.095);
 piece(quiff,.165,.778,.194,.529,.165,.391,-.062,false,'accent');
 piece(quiff,-.195,.685,.383,.426,.202,.301,-.185);
 piece(quiff,.001,.526,.505,.832,.262,.202,-.105);
 piece(quiff,.196,.644,.477,.44,.117,.167,-.08,false,'accent');

 const side=makeGroup('sideTail');scalp(side,.423,1.061,.225,.471);
 piece(side,-.238,.382,.459,.557,.213,.183,-.15);
 piece(side,.187,.301,.482,.423,.275,.21,-.38);
 piece(side,.437,.181,.178,.269,.419,.58,-.31);
 piece(side,.479,-.009,-.083,.241,.278,.342,-.15,true,'accent');
 piece(side,.568,-.177,.132,.277,.363,.451,-.32,true);
 piece(side,.617,-.405,.282,.302,.368,.385,-.11);
 piece(side,.592,-.644,.405,.252,.332,.319,.2,true);
 piece(side,.526,-.79,.444,.208,.176,.217,.37);
}
