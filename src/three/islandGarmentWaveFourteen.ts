import type {IslandWaveFourteenCut,IslandWaveFourteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveFourteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesFourteen:Readonly<Record<IslandWaveFourteenCut,Profile>>={
 matineeTailcoat:{fit:[1.036,1.020,1.062],sleeve:[1.043,1.025,1.056],cuff:.107,bevel:.054},
 chamberPleats:{fit:[1.027,1.027,1.052],sleeve:[1.083,1.028,1.078],cuff:.186,bevel:.062},
 cottonKosode:{fit:[1.046,1.029,1.066],sleeve:[1.134,1.039,1.126],cuff:.213,bevel:.057},
 libraryHaori:{fit:[1.068,1.031,1.077],sleeve:[1.151,1.042,1.160],cuff:.177,bevel:.058},
 innSamue:{fit:[1.049,1.030,1.082],sleeve:[1.076,1.030,1.072],cuff:.147,bevel:.062},
 riversideYukata:{fit:[1.043,1.030,1.061],sleeve:[1.175,1.046,1.162],cuff:.235,bevel:.058},
 readingJumper:{fit:[1.043,1.020,1.047],sleeve:[1.046,1.018,1.048],cuff:.091,bevel:.047},
 poetryTabard:{fit:[1.051,1.021,1.070],sleeve:[1.036,1.024,1.044],cuff:.127,bevel:.059},
};
export function draftTailoredWaveFourteen(cut:IslandWaveFourteenCut,feature:IslandWaveFourteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'matineeTailcoat':
  for(const x of [-.262,.262]){
   f(x,.258,.077,.231,.426,.124,lining,-Math.sign(x)*.46,.057);
   f(x*.81,.190,.153,.097,.312,.075,trim,-Math.sign(x)*.42,.032);
   h(x*.84,-.214,-.479,.254,.371,.142,tone,Math.sign(x)*.126,.061);
   h(x*.94,-.420,-.487,.209,.185,.118,lining,Math.sign(x)*.241,.068);
  }
  f(0,-.114,.070,.268,.379,.125,trim,0,.055);
  b(0,.215,.084,.525,.238,.114,lining,0,.062);
  break;
 case 'chamberPleats':
  f(0,.251,.072,.594,.179,.092,lining,0,.067);
  f(0,-.204,.069,.755,.087,.140,trim,0,.052);
  h(0,-.181,0,1.015,.448,1.108,tone,0,.074);
  for(const x of [-.357,-.175,0,.175,.357]){
   h(x,-.218,.489,.092,.401,.167,x===0?trim:lining,-x*.39,.045);
   h(x,-.231,-.480,.077,.374,.132,lining,x*.29,.045);
  }
  break;
 case 'cottonKosode':
  f(-.138,.170,.091,.576,.169,.109,lining,-.706,.030);
  f(.141,.137,.098,.587,.158,.111,trim,.695,.037);
  f(0,-.149,.101,.882,.151,.146,lining,0,.048);
  b(0,-.143,.109,.783,.159,.154,lining,0,.046);
  f(.200,-.191,.172,.281,.104,.099,tone,-.084,.044);
  h(.075,-.177,.480,.664,.354,.131,tone,.152,.039);
  h(-.256,-.148,.511,.228,.313,.113,lining,-.156,.045);
  break;
 case 'libraryHaori':
  for(const x of [-.324,.324]){
   f(x,.119,.095,.250,.620,.171,tone,Math.sign(x)*.087,.036);
   f(x*.64,.108,.181,.088,.594,.068,trim,Math.sign(x)*.072,.023);
   b(x,.218,.071,.274,.375,.151,tone,-Math.sign(x)*.118,.045);
   h(x*.92,-.070,.480,.253,.177,.099,lining,Math.sign(x)*.119,.026);
  }
  f(0,.004,.125,.326,.043,.093,lining,-.025,.027);
  break;
 case 'innSamue':
  f(.145,.168,.080,.559,.431,.136,tone,.241,.043);
  f(.146,.263,.177,.602,.084,.077,lining,.537,.030);
  f(-.284,-.128,.107,.259,.246,.117,tone,-.091,.037);
  f(-.278,-.033,.169,.245,.049,.092,trim,-.083,.025);
  f(.321,-.141,.170,.175,.053,.138,lining,-.241,.076);
  b(0,.267,.078,.737,.159,.134,tone,0,.033);
  h(0,-.069,0,.997,.118,1.097,lining,0,.051);
  break;
 case 'riversideYukata':
  f(-.169,.188,.073,.592,.142,.119,lining,-.651,.035);
  f(.167,.174,.086,.591,.112,.132,trim,.659,.039);
  f(0,-.091,.105,.871,.209,.157,lining,0,.044);
  b(0,-.091,.096,.855,.217,.197,lining,0,.044);
  for(const x of [-.164,.164])b(x,-.105,.221,.282,.199,.133,trim,Math.sign(x)*.31,.074);
  h(0,-.223,0,1.041,.478,1.145,tone,0,.061);
  f(.287,-.308,.112,.091,.381,.066,trim,-.142,.026);
  break;
 case 'readingJumper':
  for(const x of [-.306,.306]){
   f(x,.242,.105,.123,.427,.084,lining,Math.sign(x)*.058,.037);
   b(x,.216,.092,.114,.407,.073,lining,-Math.sign(x)*.064,.033);
  }
  f(0,-.039,.094,.719,.398,.163,tone,0,.052);
  f(0,.057,.189,.438,.176,.082,lining,0,.055);
  f(0,.115,.246,.420,.044,.067,trim,0,.027);
  h(0,-.188,0,1.044,.348,1.116,tone,0,.067);
  h(0,-.264,.479,.266,.219,.158,lining,0,.046);
  break;
 case 'poetryTabard':
  f(-.136,.121,.078,.663,.686,.141,tone,-.085,.042);
  b(0,.091,.083,.718,.539,.119,lining,0,.063);
  f(.057,-.057,.166,.502,.109,.074,trim,.178,.050);
  f(-.204,.083,.207,.249,.206,.103,lining,-.163,.050);
  f(-.218,.166,.255,.239,.051,.070,trim,-.153,.042);
  h(-.147,-.169,.493,.474,.264,.137,tone,-.086,.054);
  h(.269,-.101,.505,.226,.128,.115,lining,.087,.052);
  break;
 }
 switch(feature){
 case 'foldedKnot':
  f(-.255,.188,.187,.145,.104,.080,trim,-.513,.081);
  f(-.103,.191,.190,.144,.101,.076,trim,.499,.081);
  f(-.179,.187,.243,.080,.076,.064,lining,0,.102);
  f(-.131,.094,.193,.044,.117,.062,trim,.292,.045);
  break;
 case 'bookCorner':
  f(-.230,.201,.183,.159,.119,.078,lining,.188,.048);
  f(-.190,.244,.230,.092,.028,.051,trim,.180,.029);
  f(-.160,.203,.231,.026,.072,.051,trim,.180,.033);
  f(-.260,.182,.228,.093,.026,.048,trim,.172,.036);
  break;
 case 'noteCluster':
  for(const [x,y,z] of [[-.291,.116,.214],[-.160,.161,.229],[-.046,.129,.194]]){
   f(x,y,z,.081,.051,.052,trim,.21,.122);
   f(x+.033,y+.064,z-.005,.023,.111,.043,trim,-.16,.037);
  }
  f(-.208,.238,.221,.118,.028,.039,lining,.18,.051);
  break;
 case 'roomKeyBraid':
  for(const [x,y,a] of [[-.270,.223,.71],[-.202,.154,-.60],[-.130,.087,.72]])f(x,y,.203,.133,.048,.082,lining,a,.126);
  f(-.084,.060,.230,.084,.087,.065,trim,.17,.124);
  f(-.066,-.014,.222,.037,.093,.058,trim,-.170,.047);
  f(-.043,-.044,.227,.066,.034,.054,trim,.132,.048);
  break;
 }
}
