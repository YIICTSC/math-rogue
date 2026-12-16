import type {IslandWaveSixteenCut,IslandWaveSixteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveSixteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesSixteen:Readonly<Record<IslandWaveSixteenCut,Profile>>={
 harborSignalSmock:{fit:[1.078,1.035,1.091],sleeve:[1.126,1.031,1.100],cuff:.173,bevel:.077},
 beachRegattaTunic:{fit:[1.040,1.023,1.059],sleeve:[1.042,1.018,1.053],cuff:.098,bevel:.061},
 rockpoolRangerBib:{fit:[1.060,1.025,1.067],sleeve:[1.054,1.024,1.057],cuff:.124,bevel:.049},
 astronomyClubAnorak:{fit:[1.101,1.033,1.108],sleeve:[1.108,1.036,1.094],cuff:.223,bevel:.084},
 modelClubCoverall:{fit:[1.050,1.020,1.074],sleeve:[1.064,1.030,1.061],cuff:.157,bevel:.058},
 badmintonClubBlazer:{fit:[1.033,1.023,1.066],sleeve:[1.049,1.021,1.043],cuff:.114,bevel:.062},
 sceneShiftVest:{fit:[1.066,1.016,1.083],sleeve:[1.029,1.021,1.034],cuff:.088,bevel:.050},
 followspotHalfCoat:{fit:[1.091,1.031,1.088],sleeve:[1.094,1.034,1.113],cuff:.201,bevel:.067},
};
export function draftTailoredWaveSixteen(cut:IslandWaveSixteenCut,feature:IslandWaveSixteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'harborSignalSmock':
  for(const x of [-.294,.294]){
   f(x,.268,.073,.292,.278,.149,lining,-Math.sign(x)*.297,.052);
   b(x,.233,.068,.341,.303,.159,lining,Math.sign(x)*.235,.050);
  }
  f(0,.313,.150,.489,.120,.109,trim,0,.081);
  f(.010,-.145,.092,.478,.310,.179,tone,-.015,.055);
  f(.006,-.012,.179,.444,.070,.098,lining,-.017,.043);
  h(0,-.090,0,1.079,.189,1.092,tone,0,.050);
  h(0,-.171,0,1.076,.059,1.121,trim,0,.032);
  break;
 case 'beachRegattaTunic':
  f(-.143,.211,.099,.713,.081,.113,lining,-.428,.042);
  f(.020,.087,.114,.841,.087,.120,trim,-.181,.043);
  b(.089,.173,.093,.679,.099,.122,lining,.406,.045);
  b(.013,.043,.079,.813,.076,.114,trim,.209,.036);
  h(-.241,-.128,.486,.442,.267,.126,tone,-.175,.048);
  h(.288,-.073,.488,.333,.154,.112,lining,.075,.059);
  f(.312,-.250,.120,.110,.197,.092,trim,.107,.034);
  break;
 case 'rockpoolRangerBib':
  for(const x of [-.325,.325]){
   f(x,.258,.085,.123,.395,.137,lining,Math.sign(x)*.147,.039);
   f(x*.88,.124,.172,.115,.076,.084,trim,Math.sign(x)*.119,.064);
   b(x,.178,.068,.127,.447,.113,lining,Math.sign(x)*.375,.037);
   h(x*.89,-.116,.485,.256,.238,.139,tone,Math.sign(x)*.145,.049);
  }
  f(0,-.073,.108,.619,.414,.157,tone,0,.081);
  f(.065,-.206,.218,.312,.135,.132,lining,.064,.067);
  f(.066,-.151,.278,.261,.046,.074,trim,.064,.040);
  break;
 case 'astronomyClubAnorak':
  f(0,.288,.105,.687,.184,.194,lining,0,.098);
  f(0,.349,.224,.513,.062,.114,trim,0,.075);
  b(0,.325,.137,.507,.288,.262,lining,0,.095);
  b(0,.372,.264,.402,.114,.113,tone,0,.071);
  for(const x of [-.266,.266])f(x,-.145,.123,.223,.163,.150,lining,Math.sign(x)*.315,.063);
  h(0,-.106,0,1.052,.218,1.132,tone,0,.090);
  f(-.054,.046,.164,.050,.272,.070,trim,.010,.039);
  break;
 case 'modelClubCoverall':
  f(-.274,.197,.099,.361,.391,.159,lining,.184,.059);
  f(.293,.109,.102,.321,.456,.144,tone,-.071,.041);
  f(-.289,.212,.204,.265,.174,.153,tone,.138,.047);
  f(-.285,.287,.274,.234,.053,.074,trim,.116,.041);
  for(const x of [-.215,.246])h(x,-.114,.475,.325,.245,.167,lining,Math.sign(x)*.115,.064);
  b(.074,.252,.061,.729,.094,.113,trim,.124,.043);
  f(0,-.077,.134,.058,.443,.071,trim,.049,.037);
  break;
 case 'badmintonClubBlazer':
  f(-.271,.244,.077,.239,.425,.110,lining,.447,.049);
  f(.273,.240,.083,.241,.429,.115,lining,-.437,.051);
  f(.005,.019,.100,.084,.489,.113,trim,0,.047);
  for(const x of [-.287,.287]){
   f(x,-.170,.124,.272,.131,.137,tone,Math.sign(x)*.163,.050);
   f(x,-.121,.196,.245,.038,.071,lining,Math.sign(x)*.162,.036);
   h(x*.80,-.081,-.492,.316,.190,.095,lining,-Math.sign(x)*.091,.045);
  }
  b(0,.247,.081,.743,.178,.141,tone,0,.063);
  break;
 case 'sceneShiftVest':
  for(const x of [-.320,.320]){
   f(x,.142,.105,.251,.590,.158,tone,Math.sign(x)*.155,.048);
   b(x,.152,.103,.218,.487,.138,lining,-Math.sign(x)*.189,.054);
  }
  f(-.260,-.114,.218,.236,.214,.163,lining,.051,.073);
  f(-.257,-.036,.287,.213,.058,.078,trim,.039,.043);
  f(.282,-.085,.201,.203,.143,.119,tone,-.120,.054);
  b(0,.207,.079,.686,.272,.159,tone,0,.045);
  f(.018,-.221,.128,.787,.070,.106,trim,0,.047);
  break;
 case 'followspotHalfCoat':
  f(-.318,.203,.091,.369,.469,.180,tone,-.264,.057);
  f(.301,.230,.105,.305,.437,.162,lining,.237,.060);
  f(.079,.192,.218,.381,.095,.117,trim,-.397,.049);
  b(-.076,.230,.094,.771,.312,.178,lining,-.152,.064);
  h(0,-.189,0,1.083,.401,1.140,tone,0,.079);
  h(0,-.330,0,1.102,.072,1.168,lining,0,.044);
  for(const x of [-.279,.279])h(x,-.178,.493,.246,.204,.161,lining,Math.sign(x)*.099,.061);
  break;
 }
 // Fasteners are deliberately shaped and anchored through the cloth, not recolored badges.
 switch(feature){
 case 'semaphoreClip':
  f(-.212,.170,.104,.081,.189,.209,lining,.360,.078);
  f(-.169,.230,.214,.159,.077,.102,trim,.32,.041);
  f(-.097,.186,.231,.115,.067,.077,tone,-.28,.044);
  f(-.258,.115,.203,.076,.065,.077,trim,.27,.077);
  break;
 case 'lanyardWhistle':
  f(-.272,.234,.079,.052,.238,.156,trim,.53,.056);
  f(-.144,.236,.096,.051,.236,.182,trim,-.58,.056);
  f(-.208,.108,.167,.059,.127,.117,lining,.038,.087);
  f(-.174,.024,.186,.133,.071,.180,trim,-.13,.092);
  f(-.105,.021,.204,.057,.048,.158,tone,-.13,.049);
  break;
 case 'cueCardCase':
  f(-.215,.137,.113,.228,.194,.226,lining,-.102,.048);
  f(-.212,.142,.248,.177,.127,.055,tone,-.103,.035);
  f(-.188,.225,.225,.159,.073,.075,trim,-.052,.032);
  f(-.195,.173,.282,.111,.033,.029,trim,-.104,.035);
  break;
 case 'gafferRoll':
  f(-.185,.150,.102,.088,.205,.204,lining,.109,.050);
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7;
   f(-.188+Math.cos(a)*.081,.095+Math.sin(a)*.075,.206,.080,.079,.098,trim,a,.108);
  }
  f(-.184,.090,.188,.078,.067,.094,tone,.091,.081);
  break;
 }
}
