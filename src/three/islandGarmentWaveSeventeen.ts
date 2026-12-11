import type {IslandWaveSeventeenCut,IslandWaveSeventeenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveSeventeen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesSeventeen:Readonly<Record<IslandWaveSeventeenCut,Profile>>={
 lanternRigHanten:{fit:[1.074,1.029,1.090],sleeve:[1.143,1.040,1.158],cuff:.162,bevel:.051},
 floatMarshalGilet:{fit:[1.062,1.017,1.074],sleeve:[1.036,1.022,1.032],cuff:.088,bevel:.066},
 vernalSurveyKneeCoat:{fit:[1.096,1.032,1.110],sleeve:[1.106,1.035,1.086],cuff:.183,bevel:.075},
 aquariumFeedingWrap:{fit:[1.055,1.028,1.073],sleeve:[1.063,1.022,1.051],cuff:.137,bevel:.049},
 aquariumIntakeOvershirt:{fit:[1.081,1.033,1.090],sleeve:[1.119,1.031,1.103],cuff:.206,bevel:.072},
};
export function draftTailoredWaveSeventeen(cut:IslandWaveSeventeenCut,feature:IslandWaveSeventeenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'lanternRigHanten':
  // Wide straight jacket, crossed narrow front facing and running seam on the back.
  for(const x of [-.342,.342]){
   f(x,.103,.085,.246,.625,.157,tone,Math.sign(x)*.064,.038);
   b(x,.232,.075,.277,.344,.173,tone,-Math.sign(x)*.191,.050);
   h(x*.82,-.134,.483,.389,.269,.121,tone,Math.sign(x)*.065,.041);
   h(x*.81,-.258,.498,.376,.067,.134,lining,Math.sign(x)*.064,.041);
  }
  f(-.176,.189,.169,.114,.551,.104,lining,-.391,.039);
  f(.160,.178,.169,.107,.492,.106,trim,.364,.038);
  f(.060,-.129,.212,.436,.085,.078,lining,-.172,.042);
  b(0,.163,.124,.071,.531,.101,trim,.033,.045);
  break;
 case 'floatMarshalGilet':
  // A tabard fits behind the arms; the open chest and three tabs read clearly at walking distance.
  for(const x of [-.325,.325]){
   f(x,.162,.093,.258,.540,.156,tone,-Math.sign(x)*.064,.069);
   f(x,.306,.189,.233,.094,.088,trim,-Math.sign(x)*.167,.045);
   b(x,.215,.076,.242,.441,.137,lining,Math.sign(x)*.217,.055);
   h(x*.84,-.059,.486,.306,.133,.113,lining,-Math.sign(x)*.091,.044);
  }
  for(const y of [.099,-.030,-.156])f(0,y,.116,.486,.053,.131,lining,.021,.054);
  b(0,.206,.176,.337,.179,.081,trim,0,.058);
  f(.289,-.119,.195,.176,.178,.095,tone,.067,.059);
  f(.297,-.056,.251,.163,.047,.097,trim,.071,.041);
  break;
 case 'vernalSurveyKneeCoat':
  // The split knee-length rear hem frees the walk pose instead of wrapping the legs in a tube.
  f(0,.292,.103,.589,.184,.168,lining,0,.081);
  b(.084,.323,.100,.654,.259,.202,lining,-.111,.079);
  f(.120,.149,.163,.116,.432,.123,trim,.118,.057);
  for(const x of [-.229,.229]){
   h(x,-.207,-.398,.397,.468,.317,tone,Math.sign(x)*.088,.069);
   h(x*1.11,-.172,.399,.363,.401,.286,lining,-Math.sign(x)*.195,.062);
   f(x*1.28,-.161,.143,.243,.164,.159,tone,-Math.sign(x)*.160,.064);
   f(x*1.26,-.085,.254,.212,.040,.075,trim,-Math.sign(x)*.153,.039);
  }
  h(0,-.058,0,1.079,.118,1.135,tone,0,.059);
  break;
 case 'aquariumFeedingWrap':
  // Deep crossed facing with a detachable apron panel, separate from the underlying worker sleeves.
  f(-.159,.219,.105,.555,.166,.153,lining,-.583,.048);
  f(.158,.141,.178,.590,.138,.115,tone,.646,.052);
  f(.076,.130,.228,.504,.060,.082,trim,.645,.047);
  f(0,-.128,.157,.862,.106,.142,lining,0,.047);
  h(.041,-.156,.487,.659,.337,.187,tone,.079,.054);
  h(.095,-.272,.595,.435,.096,.090,trim,.077,.046);
  b(.187,-.096,.143,.310,.152,.163,lining,.291,.073);
  b(.086,-.172,.193,.093,.207,.113,tone,-.377,.071);
  break;
 case 'aquariumIntakeOvershirt':
  // Vented yoke, horizontal shoulder flap, high tool pocket and offset front placket.
  f(0,.271,.112,.793,.174,.177,lining,.037,.062);
  b(0,.256,.094,.769,.244,.189,lining,0,.072);
  for(const x of [-.238,-.072,.116,.291])b(x,.237,.216,.094,.058,.066,trim,-.016,.041);
  f(-.057,.091,.152,.076,.563,.068,trim,-.121,.039);
  f(.275,.023,.165,.261,.273,.124,tone,.088,.050);
  f(.277,.154,.218,.245,.079,.099,lining,.094,.049);
  h(0,-.067,0,1.059,.146,1.111,tone,0,.068);
  h(-.296,-.147,.507,.259,.120,.106,trim,-.105,.040);
  break;
 }
 switch(feature){
 case 'ticketStampCase':
  f(-.230,.147,.108,.174,.211,.215,lining,.217,.061);
  f(-.214,.202,.241,.155,.096,.088,tone,.225,.069);
  f(-.231,.140,.258,.082,.061,.038,trim,.221,.073);
  f(-.246,.085,.234,.111,.035,.067,trim,.214,.048);
  break;
 case 'foldingSampleCard':
  f(-.220,.141,.101,.256,.134,.197,lining,-.131,.051);
  f(-.281,.172,.221,.137,.095,.086,tone,-.200,.036);
  f(-.142,.153,.245,.134,.112,.087,trim,.133,.039);
  f(-.211,.157,.242,.038,.105,.027,lining,-.067,.041);
  break;
 case 'brassShutterTab':
  f(-.201,.159,.111,.209,.147,.217,tone,.272,.060);
  for(const x of [-.275,-.126])f(x,.147+(x+.2)*.28,.223,.055,.132,.101,trim,.244,.067);
  f(-.200,.155,.263,.182,.069,.088,lining,.231,.062);
  f(-.222,.147,.305,.075,.049,.033,trim,.246,.064);
  break;
 case 'galleryTagHook':
  f(-.201,.209,.104,.081,.157,.214,lining,-.260,.061);
  for(const [x,y,a] of [[-.168,.181,.72],[-.127,.124,-.06],[-.155,.074,-.72],[-.205,.077,.62]])f(x,y,.235,.087,.044,.061,trim,a,.102);
  f(-.229,.027,.205,.087,.104,.101,tone,-.302,.073);
  f(-.230,.039,.263,.049,.041,.028,trim,-.305,.064);
  break;
 }
}
