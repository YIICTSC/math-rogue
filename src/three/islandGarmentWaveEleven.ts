import type {IslandWaveElevenCut,IslandWaveElevenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveEleven';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesEleven:Readonly<Record<IslandWaveElevenCut,Profile>>={
 marqueeHarlequin:{fit:[1.028,1.024,1.089],sleeve:[1.052,1.026,1.084],cuff:0.14,bevel:0.054},
 lanternMummer:{fit:[1.068,1.027,1.065],sleeve:[1.168,1.022,1.09],cuff:0.21,bevel:0.070},
 cityPeaCape:{fit:[1.112,1.038,1.115],sleeve:[1.104,1.035,1.092],cuff:0.17,bevel:0.085},
 marketTrench:{fit:[1.056,1.027,1.079],sleeve:[1.06,1.027,1.073],cuff:0.15,bevel:0.047},
 springKagura:{fit:[1.011,1.023,1.063],sleeve:[1.151,1.029,1.109],cuff:0.09,bevel:0.052},
 petalProcession:{fit:[1.059,1.018,1.059],sleeve:[1.081,1.018,1.08],cuff:0.125,bevel:0.062},
 packetSteward:{fit:[1.042,1.02,1.058],sleeve:[1.028,1.021,1.043],cuff:0.135,bevel:0.049},
 sailCableJersey:{fit:[1.045,1.028,1.076],sleeve:[1.076,1.03,1.066],cuff:0.225,bevel:0.087},
};
export function draftTailoredWaveEleven(cut:IslandWaveElevenCut,feature:IslandWaveElevenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'marqueeHarlequin':
   for(const x of [-.35,.35]){
    f(x,.281,.076,.282,.352,.163,lining,-Math.sign(x)*.354,.052);
    h(x*.81,-.088,.476,.269,.296,.169,tone,-Math.sign(x)*.221,.062);
   }
   f(0,.035,.084,.473,.437,.155,tone,.108,.05);
   f(0,-.276,.092,.728,.076,.135,trim,.081,.054);
   h(.167,-.082,-.483,.468,.222,.167,lining,.21,.05);
   break;
 case 'lanternMummer':
   for(const x of [-.376,.376]){
    f(x,.156,.068,.281,.556,.194,tone,-Math.sign(x)*.321,.084);
    b(x,.201,.065,.302,.505,.201,lining,Math.sign(x)*.264,.093);
   }
   f(0,.346,.073,.602,.193,.189,lining,0,.077);
   h(0,-.084,0,.984,.255,1.095,tone,0,.070);
   h(-.319,-.176,.442,.27,.217,.139,trim,-.124,.045);
   break;
 case 'cityPeaCape':
   b(0,.201,.098,1.050,.442,.261,tone,0,.089);
   for(const x of [-.326,.326]){
    f(x,.282,.079,.326,.311,.173,tone,-Math.sign(x)*.443,.08);
    f(x*.7,.014,.110,.179,.407,.114,lining,Math.sign(x)*.215,.049);
   }
   h(0,-.069,0,1.078,.202,1.155,lining,0,.073);
   f(0,-.291,.097,.899,.114,.132,trim,0,.057);
   break;
 case 'marketTrench':
   f(-.214,.173,.058,.523,.571,.169,tone,.151,.045);
   f(.311,.244,.066,.391,.468,.174,lining,-.319,.05);
   for(const x of [-.259,.259]){
    h(x,-.219,.491,.429,.508,.160,tone,Math.sign(x)*.055,.04);
    h(x,-.197,-.50,.452,.454,.164,tone,-Math.sign(x)*.06,.045);
   }
   f(0,-.289,.119,.898,.095,.101,trim,.012,.052);
   b(0,.221,.076,.886,.205,.152,lining,0,.050);
   break;
 case 'springKagura':
   for(const x of [-.366,.366]){
    f(x,.14,.044,.304,.620,.132,tone,-Math.sign(x)*.298,.052);
    h(x*.72,-.157,.453,.352,.391,.163,lining,Math.sign(x)*.082,.046);
    h(x*.72,-.134,-.473,.36,.349,.162,tone,-Math.sign(x)*.095,.049);
   }
   f(0,-.25,.107,.889,.173,.125,trim,0,.054);
   b(0,-.254,.09,.887,.157,.125,trim,0,.049);
   break;
 case 'petalProcession':
   f(-.249,.184,.058,.486,.512,.154,tone,-.303,.07);
   f(.262,.286,.059,.409,.316,.153,lining,.23,.075);
   for(const [x,y,roll] of [[-.36,-.125,-.22],[0,-.101,0],[.348,-.128,.22]]){
    h(x,y,.454,.37,.343,.158,tone,roll,.064);
    h(x,y,-.471,.364,.337,.148,lining,-roll,.068);
   }
   f(0,-.311,.093,.839,.111,.116,trim,.047,.068);
   break;
 case 'packetSteward':
   f(-.103,.243,.081,.750,.394,.170,lining,-.121,.05);
   f(.205,.129,.115,.206,.462,.128,tone,.33,.052);
   f(.031,-.016,.099,.075,.528,.103,trim,.032,.079);
   for(const x of [-.28,.28]){
    f(x,.368,.161,.208,.074,.074,trim,Math.sign(x)*.103,.058);
    f(x,-.251,.084,.273,.143,.133,tone,Math.sign(x)*.07,.046);
   }
   b(0,.210,.072,.905,.242,.151,lining,0,.049);
   break;
 case 'sailCableJersey':
   f(0,.315,.075,.614,.222,.19,tone,0,.099);
   f(0,-.350,.075,.916,.128,.149,lining,0,.102);
   for(const x of [-.322,.322]){
    f(x,.024,.089,.112,.536,.102,lining,-Math.sign(x)*.089,.07);
    b(x,.065,.077,.116,.545,.129,lining,Math.sign(x)*.044,.072);
   }
   b(0,-.311,.078,.909,.128,.153,lining,0,.098);
   break;
 }
 switch(feature){
 case 'stageBanner':
  f(-.187,.137,.159,.060,.204,.089,trim,-.19,.16);
  f(-.126,.193,.179,.153,.109,.083,lining,-.19,.08);
  f(-.097,.133,.159,.106,.040,.071,trim,.51,.12);
  break;
 case 'ceramicButtons':
  for(const [x,y,w] of [[-.262,.173,.105],[-.113,.118,.087],[.036,.064,.105]]){
   f(x,y,.194,w,w,.086,lining,.2,.24);
   f(x,y,.254,w*.58,w*.45,.044,trim,.2,.2);
  }
  break;
 case 'signalPennants':
  for(const [x,y,a] of [[-.291,.189,.39],[-.102,.143,-.24],[.057,.108,.39]]){
   f(x,y,.161,.13,.081,.073,trim,a,.087);
   f(x+.019,y-.032,.171,.075,.059,.079,lining,a+.52,.085);
  }
  break;
 case 'wovenPetals':
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4+.26;
   f(-.229+.058*Math.cos(a),.152+.062*Math.sin(a),.166,.093,.057,.082,trim,a,.22);
  }
  f(-.229,.152,.219,.057,.058,.055,lining,.22,.16);
  break;
 }
}
