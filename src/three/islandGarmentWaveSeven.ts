import type {IslandWaveSevenCut,IslandWaveSevenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveSeven';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesSeven:Readonly<Record<IslandWaveSevenCut,Profile>>={
 kimonoJacket:{fit:[.99,1.026,1.046],sleeve:[1.21,1.025,1.16],cuff:0,bevel:0.044},
 deckSlicker:{fit:[1.074,1.03,1.067],sleeve:[1.082,1.023,1.109],cuff:0.17,bevel:0.034},
 choirSurcoat:{fit:[1.003,1.035,1.045],sleeve:[1.027,1.019,1.035],cuff:0.07,bevel:0.057},
 apronCoat:{fit:[1.048,1.013,1.067],sleeve:[1.046,1.018,1.048],cuff:0.24,bevel:0.045},
 visorParkCoat:{fit:[1.085,1.034,1.086],sleeve:[1.097,1.03,1.091],cuff:0.17,bevel:0.075},
 scoutCapelet:{fit:[1.009,1.022,1.048],sleeve:[1.016,1.025,1.034],cuff:0.11,bevel:0.053},
 shortFieldCoat:{fit:[.99,1.02,1.051],sleeve:[1.106,1.035,1.14],cuff:0.21,bevel:0.066},
 pleatedFestivalCoat:{fit:[1.026,1.019,1.05],sleeve:[1.061,1.023,1.087],cuff:0.125,bevel:0.055},
};
export function draftTailoredWaveSeven(cut:IslandWaveSevenCut,feature:IslandWaveSevenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'kimonoJacket':
  for(const x of [-.35,.35]){
   f(x,.08,.046,.24,.801,.116,tone,-Math.sign(x)*.205,.047);
   h(x*.8,-.115,.485,.285,.302,.112,tone,Math.sign(x)*.087,.04);
   h(x*.8,-.115,-.485,.285,.302,.112,tone,-Math.sign(x)*.087,.04);
  }
  f(0,-.039,.098,.33,.095,.091,trim,0,.08);
  b(0,-.286,.064,.87,.105,.115,lining,0,.05);
  break;
 case 'deckSlicker':
  f(.138,.293,.071,.763,.282,.157,tone,-.113,.05);
  f(-.299,-.216,.075,.218,.155,.107,lining,.114,.042);
  f(.303,-.216,.075,.214,.155,.107,lining,-.114,.042);
  h(0,-.12,0,.953,.333,1.18,tone,0,.04);
  b(.124,.228,.105,.701,.357,.255,lining,.11,.087);
  break;
 case 'choirSurcoat':
  for(const x of [-.271,.271]){
   f(x,.317,.055,.303,.231,.115,lining,Math.sign(x)*.29,.073);
   h(x,-.182,.479,.311,.449,.162,tone,Math.sign(x)*.105,.05);
   h(x,-.19,-.439,.329,.466,.193,tone,-Math.sign(x)*.105,.04);
  }
  f(0,-.142,.057,.109,.552,.125,trim,0,.039);
  h(0,-.037,0,.814,.19,1.114,lining,0,.039);
  break;
 case 'apronCoat':
  f(.117,.028,.075,.554,.748,.161,lining,.092,.046);
  f(-.234,.234,.052,.132,.414,.121,trim,.268,.04);
  f(.278,.262,.052,.135,.409,.12,trim,-.30,.04);
  h(.108,-.125,.531,.558,.379,.15,lining,.093,.036);
  h(.26,-.210,.618,.174,.13,.122,tone,.104,.044);
  b(0,-.177,.045,.828,.112,.12,trim,0,.07);
  break;
 case 'visorParkCoat':
  f(0,.393,.079,.646,.135,.193,lining,.033,.091);
  for(const x of [-.339,.339]){
   f(x,.22,.053,.306,.374,.134,tone,-Math.sign(x)*.48,.047);
   h(x*.68,-.055,.513,.294,.235,.157,tone,Math.sign(x)*.12,.05);
  }
  b(0,.33,.087,.67,.243,.216,tone,0,.096);
  f(0,-.275,.087,.786,.069,.091,trim,0,.07);
  break;
 case 'scoutCapelet':
  for(const x of [-.407,.407]){
   f(x,.281,.074,.31,.366,.145,tone,-Math.sign(x)*.37,.056);
   b(x,.258,.054,.285,.416,.188,tone,Math.sign(x)*.426,.065);
  }
  b(0,.097,.092,.921,.321,.17,lining,0,.058);
  f(0,-.224,.044,.806,.129,.109,lining,0,.073);
  f(.31,-.277,.092,.186,.201,.119,trim,.214,.04);
  break;
 case 'shortFieldCoat':
  f(0,-.383,.07,.966,.133,.131,lining,0,.079);
  b(0,-.332,.069,.944,.145,.149,lining,0,.075);
  f(-.244,.162,.077,.348,.137,.114,tone,-.045,.041);
  f(.24,.163,.08,.347,.138,.115,tone,.08,.041);
  f(0,.319,.047,.357,.195,.118,trim,0,.062);
  b(0,.283,.063,.872,.239,.139,tone,0,.064);
  break;
 case 'pleatedFestivalCoat':
  f(0,-.285,.067,.893,.15,.123,trim,0,.054);
  for(let i=-2;i<=2;i++){
   h(i*.178,-.14,.505,.174,.365+Math.abs(i)*.039,.174,i%2?tone:lining,i*.070,.036);
   h(i*.176,-.14,-.505,.177,.357+Math.abs(i)*.031,.162,tone,-i*.071,.04);
  }
  f(-.276,.288,.067,.303,.197,.117,lining,-.18,.066);
  f(.276,.288,.067,.303,.197,.117,lining,.18,.066);
  break;

 }
 switch(feature){
 case 'toggleRing':
  for (let i=0;i<7;i++){
   const a=i*2*Math.PI/7;
   f(-.225+.075*Math.cos(a),.137+.074*Math.sin(a),.141,.089,.059,.077,trim,a+Math.PI/2,.17);
  }
  f(-.126,.135,.138,.124,.038,.069,lining,.08,.15);
  break;
 case 'sailRib':
  f(.076,.127,.164,.057,.318,.095,trim,.032,.10);
  for(const [x,y,w,a] of [[-.052,.206,.21,-.47],[.155,.167,.163,.40],[-.036,.103,.182,-.55],[.144,.077,.124,.47]]){
   f(x,y,.130,w,.044,.081,lining,a,.12);
  }
  break;
 case 'constellation':
  for (const [x,y,w] of [[-.312,.186,.072],[-.155,.097,.054],[.036,.155,.080],[.233,.081,.052]]){
   f(x,y,.141,w,w*.35,.069,trim,.13,.15);
   f(x,y,.141,w*.36,w,.072,trim,.13,.15);
  }
  f(-.235,.141,.119,.16,.022,.064,lining,-.45,.12);
  f(-.058,.127,.119,.179,.022,.064,lining,.24,.12);
  f(.129,.118,.119,.188,.022,.064,lining,-.33,.12);
  break;
 }
}
