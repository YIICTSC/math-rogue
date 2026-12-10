import type {IslandWaveSixCut,IslandWaveSixDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveSix';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesSix:Readonly<Record<IslandWaveSixCut,Profile>>={
 frock:{fit:[1.041,1.015,1.066],sleeve:[1.041,1.017,1.064],cuff:.133,bevel:.041},
 poncho:{fit:[1.012,1.003,1.047],sleeve:[1.003,1.012,1.035],cuff:0,bevel:.035},
 cardigan:{fit:[1.052,1.008,1.054],sleeve:[1.020,1.023,1.032],cuff:.21,bevel:.063},
 fencingJacket:{fit:[.991,1.023,1.059],sleeve:[1.013,1.022,1.027],cuff:.122,bevel:.025},
 boxJacket:{fit:[1.127,1.013,1.122],sleeve:[1.103,1.025,1.11],cuff:.202,bevel:.02},
 ridingHabit:{fit:[1.037,1.02,1.058],sleeve:[1.023,1.025,1.043],cuff:.105,bevel:.046},
};
export function draftTailoredWaveSix(cut:IslandWaveSixCut,feature:IslandWaveSixDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'frock':
  for(const x of [-.341,.341]){
   f(x,.297,.056,.230,.293,.127,tone,-Math.sign(x)*.246,.09);
   h(x,-.139,.357,.263,.421,.216,tone,Math.sign(x)*.16,.073);
   h(x,-.139,-.392,.278,.421,.164,tone,-Math.sign(x)*.15,.073);
  }
  h(0,-.092,0,.793,.252,1.068,tone,0,.09);
  b(0,-.306,.038,.856,.138,.123,lining);
  break;
 case 'poncho':
  for(const x of [-.429,.429]){
   f(x,.240,.053,.248,.539,.152,tone,-Math.sign(x)*.32,.05);
   b(x*.991,.203,.043,.281,.575,.165,tone,Math.sign(x)*.38,.05);
   h(x*.65,-.049,-.49,.326,.209,.11,lining,-Math.sign(x)*.205);
  }
  f(0,.327,.048,.791,.266,.144,tone,0,.045);
  b(0,.266,.055,.929,.365,.154,lining,0,.050);
  break;
 case 'cardigan':
  for(const x of [-.297,.297]){
   f(x,.019,.029,.367,.782,.126,tone,-Math.sign(x)*.046,.06);
   f(x*.53,.081,.090,.092,.693,.065,trim,-Math.sign(x)*.064,.11);
   f(x,-.260,.083,.227,.192,.097,lining,0,.07);
  }
  f(0,-.390,.042,.902,.106,.12,lining,0,.076);
  b(0,-.320,.049,.836,.088,.123,lining,0,.047);
  break;
 case 'fencingJacket':
  f(.107,.173,.052,.758,.517,.153,tone,.169,.046);
  f(.224,.024,.096,.079,.742,.104,trim,-.462,.045);
  f(-.281,.286,.066,.297,.311,.132,lining,-.275,.051);
  f(0,.424,.048,.583,.092,.138,lining,0,.08);
  b(.183,.067,.039,.624,.491,.126,lining,.153,.082);
  break;
 case 'boxJacket':
  f(0,.181,.053,1.012,.501,.127,tone,0,.03);
  b(0,.212,.069,1.063,.413,.169,lining,0,.045);
  for(const x of [-.311,.311]){
   f(x,-.186,.047,.288,.284,.139,lining,.045,.022);
   f(x,-.042,.102,.302,.069,.073,trim,0,.038);
   h(x,-.038,.453,.302,.162,.119,tone,0,.035);
  }
  break;
 case 'ridingHabit':
  f(-.303,.221,.043,.298,.491,.131,lining,.304,.055);
  f(.251,.255,.032,.251,.439,.135,tone,-.364,.055);
  h(-.335,-.185,-.49,.351,.481,.151,tone,-.145,.055);
  h(.270,-.112,-.50,.363,.314,.149,tone,.116,.042);
  h(.292,-.081,.490,.286,.241,.148,lining,.203,.045);
  b(-.089,-.15,.049,.811,.177,.127,trim,-.202,.041);
  break;
 }
 switch(feature){
 case 'flowerBadge':
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4,x=-.22+.078*Math.cos(a),y=.112+.078*Math.sin(a);
   f(x,y,.137,.083,.106,.079,trim,a+.2,.19);
  }
  f(-.220,.112,.179,.079,.066,.063,lining,0,.22);
  f(-.209,.035,.118,.041,.123,.077,trim,.141,.067);
  break;
 case 'wingPatch':
  for(let i=0;i<4;i++)f(-.344+i*.064,.216-i*.054,.12+i*.01,.140+i*.012,.059,.080,trim,.45+i*.165,.095);
  f(-.158,.079,.169,.113,.055,.107,lining,.476,.105);
  break;
 case 'soutacheWave':
  for(const [dx,dy,turn] of [[-.308,.191,-.46],[-.171,.139,-.15],[-.024,.143,.31],[.131,.198,.43],[.269,.218,-.22]]){
   f(dx,dy,.124,.166,.061,.083,trim,turn,.111);
  }
  f(.276,.115,.145,.079,.083,.084,lining,.648,.14);
  break;
 case 'ropeLoops':
  for(const x of [-.31,-.119,.072]){
   f(x,.193,.128,.147,.037,.073,trim,.18,.17);
   f(x,.097,.127,.147,.037,.073,trim,.18,.17);
   f(x-.064,.132,.133,.036,.104,.070,trim,.143,.18);
   f(x+.058,.152,.134,.039,.105,.061,trim,.163,.18);
  }
  f(.187,.158,.159,.087,.089,.076,lining,.61,.142);
  break;
 }
}
