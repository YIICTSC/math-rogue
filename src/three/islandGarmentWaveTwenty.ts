import type {IslandWaveTwentyCut,IslandWaveTwentyDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveTwenty';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesTwenty:Readonly<Record<IslandWaveTwentyCut,Profile>>={
 streetTailorGussetCoat:{fit:[1.084,1.031,1.096],sleeve:[1.087,1.023,1.084],cuff:.197,bevel:.058},
 needleCircleWrapBib:{fit:[1.057,1.019,1.071],sleeve:[1.035,1.017,1.056],cuff:.101,bevel:.055},
 patchworkFoldCardigan:{fit:[1.104,1.029,1.079],sleeve:[1.076,1.035,1.126],cuff:.153,bevel:.047},
 glassStudioBeadPocketShirt:{fit:[1.042,1.014,1.082],sleeve:[1.041,1.019,1.074],cuff:.117,bevel:.063},
 leadlightWindowLongVest:{fit:[1.069,1.043,1.126],sleeve:[1.026,1.019,1.069],cuff:.082,bevel:.075},
};
export function draftTailoredWaveTwenty(cut:IslandWaveTwentyCut,feature:IslandWaveTwentyDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'streetTailorGussetCoat':
  for(const i of [-1,1]){
   f(i*.33,.032,.093,.188,.653,.179,lining,i*.205,.043);
   b(i*.361,.016,.086,.184,.619,.174,tone,-i*.161,.048);
   h(i*.293,-.183,.475,.376,.279,.164,tone,i*.113,.054);
   f(i*.286,-.221,.212,.183,.07,.107,trim,i*.08,.05);
  }
  f(.036,.125,.109,.075,.48,.11,trim,-.11,.058);
  b(0,.255,.102,.645,.137,.168,lining,0,.061);break;
 case 'needleCircleWrapBib':
  f(-.174,.19,.099,.583,.19,.125,lining,-.57,.047);
  f(.043,.06,.177,.615,.215,.112,tone,.478,.057);
  f(.022,-.177,.143,.671,.08,.112,trim,.235,.051);
  h(.214,-.132,.47,.425,.268,.16,lining,-.188,.061);
  h(-.228,-.073,.437,.389,.173,.151,tone,.226,.053);
  b(.11,.115,.098,.768,.106,.148,lining,.52,.061);
  f(-.307,-.041,.24,.113,.176,.102,lining,-.192,.071);break;
 case 'patchworkFoldCardigan':
  for(let y=0;y<3;y++)for(let x=0;x<3;x++){
   if(x===1&&y===0)continue;
   const xx=(x-1)*.231, yy=.241-y*.211;
   f(xx,yy,.103,.227,.205,.141,(x+y)%3===0?trim:(x+y)%3===1?lining:tone,xx*.16,.051);
  }
  h(0,-.104,0,1.08,.205,1.116,tone,0,.063);
  for(const i of [-1,1])b(i*.242,.236,.102,.34,.253,.116,lining,i*.19,.044);
  f(.242,-.148,.239,.253,.184,.076,lining,-.053,.045);break;
 case 'glassStudioBeadPocketShirt':
  f(.061,.205,.092,.065,.294,.121,trim,.109,.052);
  f(-.276,.125,.127,.234,.235,.176,lining,-.093,.067);
  f(-.273,.167,.236,.204,.055,.099,trim,-.093,.051);
  for(let i=0;i<4;i++)
   f(.058+i*.067,-.084+(i%2)*.049,.172,.067,.061,.134,i%2?trim:lining,-.16+i*.079,.037);
  b(.022,.247,.125,.681,.136,.137,lining,.043,.061);
  h(.124,-.069,.469,.628,.106,.118,trim,-.044,.045);break;
 case 'leadlightWindowLongVest':
  for(const i of [-1,1]){
   f(i*.292,.061,.108,.285,.653,.156,tone,i*.067,.05);
   for(let k=0;k<3;k++)
    f(i*(.271+k*.015),.209-k*.145,.216,.193,.127,.088,k%2?trim:lining,i*(.037-k*.057),.048);
   h(i*.24,-.203,.478,.47,.355,.15,tone,i*.135,.051);
   b(i*.259,.126,.096,.259,.52,.156,lining,-i*.211,.061);
  }
  h(0,-.286,0,1.074,.066,1.136,trim,0,.037);break;
 }
 switch(feature){
 case 'selvedgeRoll':
  f(-.197,.124,.096,.09,.241,.201,lining,.537,.053);
  f(-.181,.148,.239,.268,.087,.123,trim,.458,.044);
  for(const i of [-1,1])f(-.184+i*.096,.154+i*.043,.261,.065,.098,.081,tone,.458,.045);
  break;
 case 'petalHoopPin':
  f(-.187,.147,.092,.084,.211,.188,lining,-.29,.049);
  for(let j=0;j<7;j++){const a=j*Math.PI*2/7;
   f(-.194+.074*Math.cos(a),.138+.079*Math.sin(a),.214,.075,.062,.109,trim,a,.066);
  }
  f(-.191,.137,.235,.075,.071,.091,tone,0,.068);break;
 case 'foldingGaugeTab':
  f(-.19,.146,.116,.08,.227,.166,lining,.04,.056);
  f(-.203,.19,.222,.25,.056,.085,trim,-.165,.042);
  f(-.155,.103,.229,.232,.05,.094,trim,.249,.048);
  f(-.291,.141,.259,.054,.137,.06,tone,-.17,.046);break;
 case 'fusedGlassFlake':
  f(-.188,.164,.108,.071,.188,.195,lining,-.11,.053);
  f(-.233,.167,.228,.109,.121,.122,trim,.327,.08);
  f(-.13,.141,.242,.121,.075,.103,tone,-.463,.07);
  f(-.158,.225,.239,.078,.119,.09,trim,.71,.07);break;
 case 'tripleWindowPin':
  f(-.193,.151,.128,.237,.113,.185,tone,.083,.044);
  for(let i=0;i<3;i++)f(-.263+i*.073,.151+(i%2)*.027,.246,.061,.108+(i%2)*.036,.123,i%2?lining:trim,-.085+i*.061,.047);
  break;
 }
}
