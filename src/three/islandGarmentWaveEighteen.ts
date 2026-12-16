import type {IslandWaveEighteenCut,IslandWaveEighteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveEighteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesEighteen:Readonly<Record<IslandWaveEighteenCut,Profile>>={
 relayClubTabard:{fit:[1.048,1.016,1.087],sleeve:[1.018,1.023,1.041],cuff:0.09,bevel:0.056},
 courtRallyTop:{fit:[1.055,1.031,1.079],sleeve:[1.086,1.025,1.086],cuff:0.201,bevel:0.061},
 tidelineScoutVest:{fit:[1.039,1.025,1.09],sleeve:[1.016,1.018,1.044],cuff:0.108,bevel:0.068},
 beachPicnicShirt:{fit:[1.05,1.023,1.068],sleeve:[1.059,1.02,1.076],cuff:0.113,bevel:0.073},
 snowShovelParka:{fit:[1.111,1.033,1.113],sleeve:[1.132,1.038,1.129],cuff:0.234,bevel:0.085},
};
export function draftTailoredWaveEighteen(cut:IslandWaveEighteenCut,feature:IslandWaveEighteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'relayClubTabard':
   f(-.28,.235,.078,.289,.452,.141,tone,.178,.052);
   f(.282,.233,.074,.294,.432,.138,tone,-.187,.055);
   f(-.10,.156,.141,.105,.623,.085,trim,.481,.073);
   h(-.26,-.061,.477,.330,.201,.145,tone,-.102,.039);
   h(.243,-.076,.475,.332,.232,.144,lining,.127,.041);
   b(0,-.136,.085,.765,.164,.171,lining,.075,.049);
   break;
 case 'courtRallyTop':
   f(0,.31,.088,.585,.214,.168,lining,0,.084);
   f(0,.037,.093,.665,.381,.155,tone,.022,.077);
   for(const x of [-.359,.359]){
    f(x,.154,.117,.190,.469,.122,trim,Math.sign(x)*.20,.069);
    b(x,.204,.088,.230,.393,.149,lining,-Math.sign(x)*.169,.074);
   }
   f(0,-.283,.125,.884,.085,.116,trim,.018,.085);
   break;
 case 'tidelineScoutVest':
   for(const x of [-.296,.296]){
    f(x,.097,.112,.321,.608,.174,tone,-Math.sign(x)*.091,.075);
    f(x,.190,.193,.123,.431,.103,trim,-Math.sign(x)*.128,.074);
   }
   b(0,.174,.204,.715,.506,.331,lining,0,.112);
   b(0,.306,.361,.673,.194,.125,tone,.011,.108);
   b(.022,.037,.372,.336,.179,.147,trim,0,.082);
   f(0,-.224,.152,.708,.096,.118,lining,0,.073);
   break;
 case 'beachPicnicShirt':
   f(-.24,.136,.061,.560,.605,.169,tone,.248,.080);
   f(.316,.207,.062,.411,.425,.152,lining,-.314,.066);
   f(-.276,-.146,.149,.294,.184,.127,trim,.156,.074);
   h(-.185,-.052,.472,.629,.204,.163,tone,-.112,.067);
   b(0,-.114,.083,.845,.312,.165,lining,0,.076);
   break;
 case 'snowShovelParka':
   b(0,.303,.147,.798,.449,.324,lining,0,.12);
   f(0,.318,.113,.643,.216,.192,lining,0,.099);
   for(const y of [.074,-.07,-.232]){
    f(0,y,.112,.906,.091,.176,tone,0,.114);
    b(0,y,.116,.932,.094,.187,tone,0,.105);
   }
   for(const x of [-.330,.330])f(x,-.177,.189,.213,.195,.147,trim,Math.sign(x)*.146,.083);
   h(0,-.114,0,1.100,.344,1.183,tone,0,.102);
   break;

 }
 switch(feature){
 case 'splitBuckle':
  for(const x of [-.282,-.114]){
   f(x,.160,.193,.121,.042,.076,trim,.122,.155);
   f(x,.083,.193,.121,.042,.076,trim,.122,.155);
   f(x-.052,.122,.195,.043,.104,.075,trim,.122,.151);
   f(x+.052,.122,.195,.043,.104,.075,trim,.122,.151);
  }
  f(-.197,.122,.254,.078,.055,.065,lining,.12,.164);
  break;
 case 'beachTag':
  for(const [x,y,a] of [[-.247,.168,.247],[-.083,.128,-.184]]){
   f(x,y,.190,.119,.161,.087,lining,a,.119);
   f(x,y+.06,.244,.052,.045,.042,trim,a,.146);
   f(x+.007,y-.022,.245,.065,.032,.044,trim,a,.139);
  }
  break;
 case 'practiceStrap':
  for(const x of [-.28,-.136,.009]){
   f(x,.156,.179,.082,.156,.106,trim,.363,.133);
   f(x+.024,.101,.231,.067,.061,.080,lining,.363,.138);
  }
  f(-.14,.181,.154,.308,.036,.075,lining,.074,.159);
  break;
 case 'snowPocketPin':
  for(let i=0;i<3;i++)f(-.204,.139,.202,.175,.041,.078,trim,Math.PI*i/3,.179);
  f(-.204,.139,.257,.070,.071,.052,lining,Math.PI/4,.191);
  f(-.068,.096,.197,.045,.043,.063,trim,.22,.137);
  break;
 }
}
