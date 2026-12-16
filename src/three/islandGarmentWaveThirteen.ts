import type {IslandWaveThirteenCut,IslandWaveThirteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveThirteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesThirteen:Readonly<Record<IslandWaveThirteenCut,Profile>>={
 seedSatchelSmock:{fit:[1.032,1.019,1.064],sleeve:[1.025,1.024,1.063],cuff:0.162,bevel:0.076},
 drizzleDolman:{fit:[1.061,1.018,1.071],sleeve:[1.117,1.023,1.094],cuff:0.093,bevel:0.065},
 gardenTwineApron:{fit:[1.028,1.017,1.057],sleeve:[1.035,1.02,1.062],cuff:0.171,bevel:0.046},
 libraryKnitVest:{fit:[1.016,1.021,1.058],sleeve:[1.018,1.014,1.041],cuff:0.138,bevel:0.086},
 fogRainHood:{fit:[1.075,1.028,1.081],sleeve:[1.079,1.032,1.089],cuff:0.15,bevel:0.075},
 bookshopOvershirt:{fit:[1.055,1.021,1.072],sleeve:[1.076,1.026,1.055],cuff:0.157,bevel:0.044},
 pearOrchardJumper:{fit:[1.034,1.02,1.065],sleeve:[1.035,1.02,1.06],cuff:0.1,bevel:0.054},
 eveningTerraceSet:{fit:[1.027,1.02,1.06],sleeve:[1.037,1.023,1.065],cuff:0.143,bevel:0.076},
};
export function draftTailoredWaveThirteen(cut:IslandWaveThirteenCut,feature:IslandWaveThirteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'seedSatchelSmock':
   f(-.13,.196,.075,.572,.349,.161,tone,-.18,.079);
   f(.263,-.058,.189,.302,.312,.211,lining,.209,.081);
   f(.257,.038,.268,.299,.091,.102,trim,.209,.064);
   f(-.126,.129,.102,.095,.575,.109,trim,.62,.074);
   h(0,-.098,0,.965,.317,1.121,tone,0,.087);
   break;
 case 'drizzleDolman':
   for(const x of [-.426,.426]){
    f(x,.194,.066,.354,.48,.183,tone,-Math.sign(x)*.559,.081);
    b(x,.173,.076,.336,.426,.181,lining,Math.sign(x)*.474,.079);
   }
   b(0,.281,.102,.614,.396,.232,tone,0,.092);
   f(.117,.071,.109,.075,.653,.119,trim,-.21,.062);
   f(0,-.328,.074,.919,.097,.124,lining,0,.074);
   break;
 case 'gardenTwineApron':
   f(0,-.099,.084,.694,.413,.164,lining,0,.054);
   f(0,-.127,.213,.509,.197,.109,tone,-.045,.053);
   for(const x of [-.29,.29]){
    f(x,.203,.077,.103,.558,.090,trim,-Math.sign(x)*.158,.047);
    h(x*.77,-.143,.465,.363,.323,.152,lining,Math.sign(x)*.082,.044);
   }
   b(.199,-.174,.09,.464,.106,.109,trim,-.092,.073);
   break;
 case 'libraryKnitVest':
   for(const x of [-.282,.282]){
    f(x,.289,.075,.244,.350,.134,trim,-Math.sign(x)*.48,.099);
    f(x,.025,.059,.258,.504,.117,tone,Math.sign(x)*.058,.083);
   }
   f(0,-.321,.073,.888,.158,.141,lining,0,.116);
   b(0,-.294,.084,.892,.166,.154,lining,0,.098);
   f(0,-.195,.089,.752,.053,.109,trim,0,.083);
   break;
 case 'fogRainHood':
   b(0,.300,.145,.728,.388,.279,lining,0,.11);
   f(0,.342,.092,.583,.194,.188,lining,0,.096);
   f(-.203,.047,.099,.486,.483,.161,tone,-.215,.064);
   f(.337,-.141,.122,.249,.234,.155,tone,.20,.069);
   h(-.18,-.056,.439,.493,.183,.137,lining,-.091,.046);
   f(-.021,-.088,.121,.089,.495,.085,trim,.31,.057);
   break;
 case 'bookshopOvershirt':
   f(-.307,.294,.073,.368,.23,.142,lining,.283,.039);
   f(.279,.277,.071,.348,.238,.141,lining,-.285,.039);
   for(const x of [-.283,.283]){
    f(x,-.069,.110,.280,.235,.137,tone,.025,.046);
    f(x,.049,.175,.295,.059,.093,trim,0,.037);
   }
   b(0,.192,.081,.853,.249,.174,tone,0,.041);
   f(0,-.292,.124,.059,.436,.060,lining,0,.041);
   break;
 case 'pearOrchardJumper':
   f(0,.07,.075,.538,.607,.157,tone,0,.074);
   for(const x of [-.241,.241]){
    f(x,.31,.108,.119,.423,.116,trim,-Math.sign(x)*.156,.066);
    h(x,-.123,.468,.419,.385,.167,tone,Math.sign(x)*.15,.071);
    h(x,-.132,-.457,.415,.398,.172,tone,-Math.sign(x)*.142,.071);
   }
   f(.082,-.218,.171,.193,.139,.093,lining,.16,.076);
   h(0,-.202,0,.878,.138,1.122,lining,0,.068);
   break;
 case 'eveningTerraceSet':
   f(-.177,.059,.077,.660,.631,.156,lining,-.256,.088);
   f(.257,.138,.068,.408,.516,.148,tone,.287,.081);
   f(.075,-.255,.117,.713,.091,.106,trim,.132,.087);
   h(-.209,-.057,.494,.515,.242,.155,lining,-.127,.073);
   b(0,-.236,.080,.857,.176,.153,tone,0,.088);
   break;

 }
 switch(feature){
 case 'wateringLoop':
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   f(-.231+.069*Math.cos(a),.149+.072*Math.sin(a),.176,.073,.048,.080,trim,a+Math.PI/2,.185);
  }
  f(-.116,.149,.210,.129,.052,.069,lining,.23,.149);
  break;
 case 'rainFastener':
  for(const [x,y,roll] of [[-.292,.171,.137],[-.140,.110,-.068],[.016,.176,.1]]){
   f(x,y,.201,.098,.144,.089,lining,roll,.26);
   f(x,y-.021,.255,.066,.060,.044,trim,roll,.21);
  }
  break;
 case 'linenPatch':
  f(-.154,.146,.170,.300,.162,.081,lining,.13,.09);
  for(const y of [.093,.198])f(-.154,y,.222,.274,.026,.046,trim,.13,.1);
  for(const x of [-.258,-.152,-.046])f(x,.148,.226,.035,.073,.048,trim,.12,.12);
  break;
 case 'glassLeaf':
  f(-.157,.131,.180,.040,.287,.079,trim,-.73,.181);
  f(-.230,.176,.204,.074,.117,.095,lining,.63,.242);
  f(-.101,.133,.206,.075,.123,.098,lining,-.93,.242);
  f(-.047,.071,.225,.064,.080,.083,trim,-.97,.218);
  break;
 }
}
