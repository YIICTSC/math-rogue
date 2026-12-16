import type {IslandWaveNineteenCut,IslandWaveNineteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveNineteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly [number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesNineteen:Readonly<Record<IslandWaveNineteenCut,Profile>>={
 barreWrapJacket:{fit:[1.046,1.019,1.064],sleeve:[1.034,1.015,1.047],cuff:.079,bevel:.069},
 rehearsalSplitTunic:{fit:[1.065,1.027,1.048],sleeve:[1.060,1.025,1.035],cuff:.121,bevel:.054},
 storytellerSideCoat:{fit:[1.084,1.022,1.098],sleeve:[1.074,1.022,1.104],cuff:.182,bevel:.078},
 ribbonBearerMantlet:{fit:[1.062,1.032,1.109],sleeve:[1.049,1.023,1.061],cuff:.131,bevel:.084},
 receptionPleatJacket:{fit:[1.051,1.033,1.083],sleeve:[1.068,1.026,1.087],cuff:.164,bevel:.056},
};
export const tailoredMarkDepthNineteen={
 mirrorPearl:.274,
 foldRosette:.293,
 cadenceFan:.274,
 ceremonyCord:.257,
} as const satisfies Record<IslandWaveNineteenDecoration,number>;
export function draftTailoredWaveNineteen(cut:IslandWaveNineteenCut,feature:IslandWaveNineteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'barreWrapJacket':
  f(-.183,.114,.081,.673,.133,.170,lining,-.686,.053);
  f(.103,.130,.112,.520,.087,.149,tone,.382,.048);
  f(.151,-.115,.174,.412,.085,.113,trim,-.244,.042);
  f(.303,-.163,.194,.177,.156,.131,lining,.295,.069);
  h(.223,-.132,.487,.178,.237,.083,lining,.214,.044);
  b(0,-.140,.060,.809,.081,.126,trim,-.121,.040);
  break;
 case 'rehearsalSplitTunic':
  f(.005,.274,.089,.631,.117,.156,lining,-.092,.055);
  for(const [x,r] of [[-.263,-.133],[.266,.177]] as const){
   h(x,-.160,0,.433,.385,1.098,tone,r,.074);
   h(x*1.05,-.302,.451,.380,.057,.219,lining,r,.044);
   f(x,-.064,.112,.251,.098,.142,trim,r,.040);
  }
  b(.014,.181,.084,.607,.102,.134,trim,.094,.047);
  break;
 case 'storytellerSideCoat':
  f(-.270,.149,.125,.375,.424,.182,tone,.464,.067);
  f(-.142,.230,.204,.432,.084,.094,trim,.538,.045);
  f(.190,-.107,.124,.342,.308,.162,lining,-.263,.062);
  h(.289,-.171,.012,.449,.379,1.108,tone,.207,.077);
  h(.294,-.328,.403,.413,.068,.340,trim,.177,.043);
  b(.159,.109,.097,.591,.271,.171,lining,-.329,.075);
  b(.151,-.072,.152,.425,.054,.089,trim,-.266,.037);
  break;
 case 'ribbonBearerMantlet':
  for(const [x,a] of [[-.297,-1],[.297,1]] as const){
   f(x,.291,.091,.394,.237,.165,lining,a*.318,.084);
   f(x,.228,.188,.362,.054,.095,trim,a*.303,.049);
   b(x,.218,.088,.404,.351,.161,tone,-a*.148,.069);
  }
  f(.017,.235,.135,.103,.277,.125,trim,.215,.064);
  h(-.272,-.169,-.478,.275,.301,.128,lining,-.248,.061);
  h(.244,-.083,-.469,.265,.176,.111,lining,.167,.051);
  break;
 case 'receptionPleatJacket':
  f(-.22,.258,.089,.318,.124,.128,lining,-.612,.055);
  f(.23,.247,.102,.318,.119,.141,lining,.661,.054);
  f(.001,.035,.103,.066,.370,.124,trim,-.023,.046);
  for(let i=0;i<4;i++){
   const x=-.312+i*.21,r=(i-1.5)*.157;
   h(x,-.132,.209,.158,.275+i*.023,.580,tone,r,.061);
   h(x,-.160,.474,.093,.296+i*.015,.187,lining,r,.052);
  }
  b(.020,.140,.078,.604,.107,.137,trim,.107,.047);
  break;
 }
 // Hardware and textile decorations: four separate, genuinely volumetric constructions.
 switch(feature){
 case 'mirrorPearl':
  f(-.223,.188,.124,.079,.178,.188,lining,-.284,.071);
  f(-.175,.189,.224,.126,.120,.073,trim,.438,.200);
  f(-.165,.193,.269,.075,.063,.059,'#dce7e8',.438,.246);
  f(-.129,.231,.260,.034,.027,.028,'#f5f2e9',.214,.067);
  break;
 case 'foldRosette':
  f(-.201,.183,.108,.095,.202,.193,lining,.118,.066);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   f(-.189+Math.cos(a)*.086,.146+Math.sin(a)*.071,.214+i*.007,.122,.064,.084,i%2?tone:trim,a,.037);
  }
  f(-.187,.149,.269,.066,.063,.071,lining,.431,.086);
  break;
 case 'cadenceFan':
  f(-.218,.185,.115,.074,.185,.192,lining,.230,.061);
  for(let i=0;i<4;i++){
   const a=-.65+i*.41;
   f(-.177+Math.sin(a)*.085,.195+Math.cos(a)*.039,.213,.055,.141-i*.010,.077,[trim,tone,trim,lining][i],-a,.051);
  }
  f(-.188,.143,.263,.078,.049,.054,trim,.307,.084);
  break;
 case 'ceremonyCord':
  f(-.271,.262,.112,.060,.239,.187,trim,.674,.059);
  f(-.147,.247,.113,.061,.236,.176,trim,-.630,.060);
  f(-.210,.157,.215,.086,.073,.074,lining,-.275,.090);
  f(-.205,.078,.224,.052,.155,.076,trim,.146,.047);
  for(let i=0;i<3;i++)f(-.240+i*.033,.026-i*.018,.236,.032,.091+i*.009,.051,lining,-.302+i*.249,.048);
  break;
 }
}
