import type {IslandWaveTwelveCut,IslandWaveTwelveDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveTwelve';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesTwelve:Readonly<Record<IslandWaveTwelveCut,Profile>>={
 fjordYoke:{fit:[1.027,1.017,1.057],sleeve:[1.079,1.033,1.078],cuff:0.191,bevel:0.088},
 archivistBasque:{fit:[1.031,1.023,1.067],sleeve:[1.04,1.024,1.052],cuff:0.102,bevel:0.044},
 cryoCourier:{fit:[1.08,1.032,1.098],sleeve:[1.092,1.029,1.106],cuff:0.146,bevel:0.052},
 snowSleeper:{fit:[1.109,1.039,1.129],sleeve:[1.114,1.041,1.097],cuff:0.223,bevel:0.082},
 loomFestivalCoat:{fit:[1.056,1.021,1.064],sleeve:[1.079,1.021,1.082],cuff:0.185,bevel:0.071},
 antiqueSurveyCape:{fit:[1.025,1.02,1.062],sleeve:[1.038,1.026,1.034],cuff:0.126,bevel:0.055},
 orbitalMechanic:{fit:[1.049,1.022,1.079],sleeve:[1.08,1.028,1.079],cuff:0.159,bevel:0.058},
 glacierSherpa:{fit:[1.098,1.034,1.111],sleeve:[1.131,1.029,1.116],cuff:0.216,bevel:0.094},
};
export function draftTailoredWaveTwelve(cut:IslandWaveTwelveCut,feature:IslandWaveTwelveDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'fjordYoke':
   for(const x of [-.334,.334]){
    f(x,.243,.071,.347,.339,.155,lining,-Math.sign(x)*.56,.080);
    b(x,.202,.068,.359,.348,.158,lining,Math.sign(x)*.509,.076);
   }
   f(0,-.066,.071,.864,.099,.126,trim,0,.087);
   f(0,-.327,.068,.911,.133,.14,tone,0,.093);
   b(0,-.276,.071,.906,.146,.129,tone,0,.084);
   break;
 case 'archivistBasque':
   f(-.271,.261,.063,.331,.448,.139,lining,.318,.043);
   f(.308,.252,.071,.299,.397,.148,tone,-.32,.047);
   for(const x of [-.278,.278]){
    h(x,-.144,.474,.321,.328,.163,tone,Math.sign(x)*.213,.047);
    h(x,-.093,-.492,.299,.286,.147,lining,-Math.sign(x)*.177,.055);
   }
   f(0,-.289,.098,.735,.103,.124,trim,0,.053);
   break;
 case 'cryoCourier':
   f(-.248,.197,.082,.469,.533,.167,tone,.183,.044);
   f(.309,.130,.089,.308,.632,.157,lining,-.076,.048);
   f(.287,.093,.185,.242,.252,.139,tone,.078,.056);
   f(.284,.175,.249,.232,.059,.092,trim,.078,.072);
   b(0,.187,.091,.775,.531,.221,lining,0,.056);
   b(.007,.185,.223,.472,.208,.145,tone,0,.05);
   break;
 case 'snowSleeper':
   b(0,.273,.136,.696,.451,.263,lining,0,.102);
   h(0,-.199,0,1.064,.466,1.186,tone,0,.093);
   for(const x of [-.284,.284]){
    f(x,.165,.100,.319,.475,.171,tone,-Math.sign(x)*.225,.084);
    f(x,-.169,.178,.245,.144,.107,lining,Math.sign(x)*.076,.073);
   }
   f(0,.311,.129,.514,.182,.189,trim,0,.095);
   break;
 case 'loomFestivalCoat':
   f(-.335,.220,.060,.353,.376,.147,lining,-.258,.070);
   f(.328,.218,.064,.346,.359,.147,lining,.242,.067);
   h(0,-.12,0,1.018,.294,1.111,tone,0,.085);
   h(0,-.234,0,1.065,.111,1.165,lining,0,.082);
   for(const x of [-.348,.348])h(x,-.134,.486,.264,.239,.114,trim,Math.sign(x)*.139,.047);
   f(0,-.281,.098,.843,.094,.121,trim,0,.071);
   break;
 case 'antiqueSurveyCape':
   f(-.327,.204,.079,.467,.512,.178,tone,-.408,.067);
   b(-.341,.197,.082,.476,.486,.170,tone,.407,.071);
   f(.329,.328,.085,.404,.209,.151,lining,-.277,.055);
   b(0,-.031,.071,.857,.264,.126,lining,.139,.059);
   h(.155,-.057,-.487,.518,.171,.138,tone,-.099,.04);
   f(-.144,.039,.133,.595,.068,.107,trim,.455,.081);
   break;
 case 'orbitalMechanic':
   f(0,.125,.083,.653,.555,.174,tone,0,.066);
   f(0,.27,.178,.609,.168,.132,lining,0,.075);
   for(const x of [-.362,.362]){
    f(x,-.11,.104,.244,.225,.114,trim,Math.sign(x)*.128,.057);
    h(x*.67,-.079,.496,.385,.228,.174,tone,Math.sign(x)*.03,.052);
    b(x,.238,.087,.222,.37,.153,lining,-Math.sign(x)*.17,.058);
   }
   b(0,-.037,.121,.495,.278,.183,tone,0,.065);
   break;
 case 'glacierSherpa':
   f(0,.293,.105,.658,.249,.223,lining,0,.108);
   f(-.292,.116,.118,.197,.405,.162,lining,.17,.12);
   f(.294,.115,.113,.192,.399,.171,lining,-.16,.115);
   f(0,-.283,.123,.886,.133,.178,trim,0,.095);
   b(0,.296,.113,.718,.232,.279,lining,0,.095);
   h(0,-.059,0,1.043,.196,1.178,tone,0,.089);
   break;

 }
 switch(feature){
 case 'weaveMedallion':
  for(const [x,y,a] of [[-.273,.143,-.24],[-.179,.22,.25],[-.095,.132,-.22],[-.179,.065,.28]]){
   f(x,y,.183,.091,.085,.071,trim,a,.13);
  }
  f(-.179,.137,.218,.089,.077,.066,lining,.69,.18);
  break;
 case 'brassLink':
  for(const [x,y] of [[-.278,.143],[-.083,.117]]){
   f(x,y+.053,.180,.115,.043,.076,trim,.11,.17);
   f(x,y-.053,.179,.115,.043,.071,trim,.11,.17);
   f(x-.063,y,.178,.038,.107,.080,trim,.11,.17);
   f(x+.063,y,.179,.038,.107,.08,trim,.11,.17);
  }
  f(-.176,.131,.219,.106,.045,.088,lining,-.135,.16);
  break;
 case 'coolantTabs':
  for(const [x,y,d] of [[-.280,.173,.165],[-.118,.117,.199],[.051,.153,.175]]){
   f(x,y,d,.124,.134,.105,lining,.30,.106);
   f(x+.015,y+.020,d+.06,.104,.047,.047,trim,.30,.102);
  }
  break;
 case 'alpineLoop':
  for(const [x,y,a] of [[-.265,.202,.48],[-.178,.106,-.54],[-.071,.177,.59]]){
   f(x,y,.174,.140,.048,.098,lining,a,.176);
   f(x+.025,y-.038,.186,.109,.047,.088,trim,a-.18,.159);
  }
  break;
 }
}
