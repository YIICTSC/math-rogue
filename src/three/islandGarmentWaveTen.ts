import type {IslandWaveTenCut,IslandWaveTenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveTen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesTen:Readonly<Record<IslandWaveTenCut,Profile>>={
 danceFlounce:{fit:[1.035,1.015,1.072],sleeve:[1.023,1.02,1.054],cuff:0.075,bevel:0.065},
 waterwatchVest:{fit:[1.016,1.027,1.061],sleeve:[1.022,1.019,1.041],cuff:0.0,bevel:0.052},
 benchOveralls:{fit:[1.044,1.018,1.072],sleeve:[1.033,1.023,1.053],cuff:0.17,bevel:0.044},
 snowWrapCoat:{fit:[1.122,1.034,1.105],sleeve:[1.119,1.029,1.098],cuff:0.21,bevel:0.081},
 loomDolman:{fit:[1.069,1.024,1.057],sleeve:[1.167,1.035,1.096],cuff:0.145,bevel:0.066},
 skatePractice:{fit:[1.001,1.023,1.058],sleeve:[1.014,1.021,1.040],cuff:0.086,bevel:0.051},
};
export function draftTailoredWaveTen(cut:IslandWaveTenCut,feature:IslandWaveTenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'danceFlounce':
   f(-.24,.198,.070,.377,.531,.140,lining,-.21,.073);
   f(.267,.303,.036,.299,.281,.128,tone,.28,.058);
   f(.064,-.268,.092,.855,.119,.125,trim,-.097,.057);
   for(const [x,y,w,a] of [[-.31,-.224,.37,-.31],[.028,-.170,.36,-.18],[.322,-.084,.33,-.09]]){
    h(x,y,.439,w,.33,.244,tone,a,.06);
    h(x,y,-.455,w,.30,.211,lining,-a,.05);
   }
   break;
 case 'waterwatchVest':
   for(const x of [-.284,.284]){
    f(x,.117,.117,.393,.738,.268,tone,Math.sign(x)*.066,.112);
    f(x,-.163,.263,.320,.101,.107,trim,0,.09);
    b(x,.176,.068,.321,.678,.222,lining,-Math.sign(x)*.036,.093);
   }
   f(0,-.071,.167,.632,.137,.082,lining,0,.059);
   f(0,-.071,.229,.159,.164,.112,trim,0,.082);
   break;
 case 'benchOveralls':
   f(0,.085,.089,.592,.602,.153,tone,0,.042);
   for(const x of [-.225,.225]){
    f(x,.301,.093,.122,.380,.105,trim,-Math.sign(x)*.08,.041);
    h(x,-.075,.480,.355,.269,.171,tone,Math.sign(x)*.027,.05);
   }
   f(.047,-.053,.175,.304,.250,.137,lining,.029,.044);
   b(0,.041,.071,.547,.619,.123,tone,.017,.043);
   break;
 case 'snowWrapCoat':
   f(-.207,.204,.079,.468,.579,.188,tone,.213,.074);
   f(.292,.204,.076,.401,.600,.18,lining,-.197,.083);
   for(const y of [.177,.028,-.138])b(0,y,.089,.942,.142,.198,tone,0,.112);
   h(0,-.117,0,1.103,.337,1.210,tone,0,.091);
   h(0,-.250,0,1.124,.085,1.238,lining,0,.093);
   f(0,.380,.095,.576,.205,.188,trim,.025,.089);
   break;
 case 'loomDolman':
   for(const x of [-.380,.380]){
    f(x,.186,.054,.389,.444,.136,tone,-Math.sign(x)*.51,.083);
    b(x,.152,.061,.408,.488,.150,tone,Math.sign(x)*.49,.083);
    f(x*.7,-.087,.077,.139,.448,.126,lining,-Math.sign(x)*.19,.076);
   }
   b(0,.232,.057,.789,.233,.144,lining,0,.056);
   f(0,-.328,.071,.919,.147,.144,trim,0,.051);
   break;
 case 'skatePractice':
   f(.114,.219,.076,.721,.439,.151,tone,.29,.064);
   f(0,-.068,.089,.681,.179,.148,lining,-.12,.066);
   for(const x of [-.321,.321]){
    h(x,-.061,.487,.305,.257,.179,tone,Math.sign(x)*.18,.047);
    h(x,-.085,-.495,.318,.291,.174,tone,-Math.sign(x)*.185,.062);
   }
   h(0,-.043,0,.808,.205,1.109,lining,0,.087);
   b(0,.316,.063,.696,.222,.125,trim,.047,.055);
   break;
 }
 switch(feature){
 case 'pinwheel':
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2;
   f(-.205+.064*Math.cos(a),.159+.068*Math.sin(a),.162,.119,.048,.086,trim,a+.43,.15);
  }
  f(-.205,.159,.205,.051,.058,.071,lining,.30,.15);
  break;
 case 'buoyRail':
  for(const x of [-.283,-.131,.017]){
   f(x,.120,.164,.112,.112,.078,trim,.12,.15);
   f(x,.120,.219,.050,.050,.039,lining,.12,.16);
  }
  f(-.131,.120,.124,.357,.040,.098,lining,0,.12);
  break;
 case 'braidedLoom':
  for(let i=0;i<6;i++){
   f(-.289+i*.061,.150+(i%2?.032:-.021),.165,.126,.049,.069,i%2?trim:lining,i%2?.62:-.53,.17);
  }
  break;
 case 'frostHex':
  for(let i=0;i<3;i++)
   f(-.207,.137,.179,.172,.035,.068,trim,i*Math.PI/3,.17);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   f(-.207+.077*Math.cos(a),.137+.077*Math.sin(a),.212,.043,.042,.046,lining,a+.5,.14);
  }
  break;
 }
}
