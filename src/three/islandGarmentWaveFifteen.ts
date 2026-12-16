import type {IslandWaveFifteenCut,IslandWaveFifteenDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveFifteen';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';
type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesFifteen:Readonly<Record<IslandWaveFifteenCut,Profile>>={
 potteryGuard:{fit:[1.039,1.021,1.083],sleeve:[1.047,1.017,1.067],cuff:0.14,bevel:0.064},
 sawdustChore:{fit:[1.062,1.027,1.066],sleeve:[1.092,1.03,1.083],cuff:0.182,bevel:0.049},
 solderBib:{fit:[1.06,1.025,1.078],sleeve:[1.085,1.025,1.081],cuff:0.161,bevel:0.055},
 weaverCanvas:{fit:[1.054,1.021,1.068],sleeve:[1.1,1.034,1.087],cuff:0.154,bevel:0.073},
 frostfieldBib:{fit:[1.104,1.031,1.107],sleeve:[1.098,1.025,1.102],cuff:0.188,bevel:0.089},
 woodlotQuilt:{fit:[1.091,1.031,1.103],sleeve:[1.112,1.03,1.11],cuff:0.215,bevel:0.087},
 slopeLead:{fit:[1.061,1.023,1.094],sleeve:[1.078,1.03,1.111],cuff:0.18,bevel:0.064},
 warmBenchWrap:{fit:[1.046,1.021,1.07],sleeve:[1.075,1.024,1.072],cuff:0.177,bevel:0.073},
};
export function draftTailoredWaveFifteen(cut:IslandWaveFifteenCut,feature:IslandWaveFifteenDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'potteryGuard':
   f(.110,.079,.086,.629,.588,.189,lining,-.086,.061);
   f(.14,-.16,.202,.54,.135,.122,tone,.045,.068);
   f(.141,-.116,.267,.522,.064,.067,trim,.042,.082);
   h(.13,-.076,.503,.639,.279,.139,lining,.076,.057);
   f(-.278,.273,.08,.137,.427,.115,trim,.42,.072);
   break;
 case 'sawdustChore':
   for(const x of [-.296,.296]){
    f(x,-.100,.10,.290,.285,.167,tone,.055,.043);
    f(x,.026,.171,.295,.073,.108,lining,.061,.042);
   }
   f(-.293,.270,.068,.322,.267,.149,trim,-.13,.05);
   b(0,.246,.076,.91,.311,.173,lining,0,.058);
   f(0,-.314,.084,.909,.096,.128,tone,0,.063);
   break;
 case 'solderBib':
   f(0,.010,.083,.62,.667,.152,tone,.065,.069);
   f(-.2,.157,.159,.112,.618,.084,trim,.423,.066);
   f(.262,.143,.13,.10,.594,.089,lining,-.378,.064);
   h(.238,-.114,.500,.352,.269,.188,lining,.104,.076);
   for(const x of [-.28,.28])b(x,.138,.089,.096,.591,.111,trim,Math.sign(x)*.272,.067);
   break;
 case 'weaverCanvas':
   for(const x of [-.373,.373]){
    f(x,.135,.074,.332,.506,.16,tone,-Math.sign(x)*.418,.071);
    b(x,.164,.084,.376,.453,.173,lining,Math.sign(x)*.375,.063);
   }
   f(0,.218,.082,.567,.315,.139,lining,.125,.071);
   f(0,-.261,.092,.857,.146,.139,trim,-.069,.067);
   h(0,-.044,0,.925,.168,1.064,tone,0,.069);
   break;
 case 'frostfieldBib':
   f(0,.062,.111,.661,.646,.201,tone,0,.089);
   for(const x of [-.263,.263]){
    f(x,.294,.152,.110,.321,.108,trim,-Math.sign(x)*.091,.071);
    h(x,-.131,.476,.386,.344,.181,tone,Math.sign(x)*.041,.074);
   }
   for(const y of [.194,.032,-.122])b(0,y,.095,.863,.101,.19,lining,0,.113);
   f(0,-.245,.162,.626,.093,.107,lining,0,.092);
   break;
 case 'woodlotQuilt':
   for(const x of [-.29,.29]){
    f(x,.168,.091,.391,.516,.201,lining,-Math.sign(x)*.183,.09);
    f(x,-.169,.151,.247,.195,.146,tone,Math.sign(x)*.115,.079);
   }
   h(0,-.111,0,1.042,.335,1.172,lining,0,.097);
   b(0,.156,.106,.932,.397,.213,tone,0,.09);
   f(0,-.294,.149,.849,.100,.124,trim,.035,.075);
   break;
 case 'slopeLead':
   for(const [x,y,w,a] of [[-.313,.278,.434,.36],[.109,.14,.538,.35],[.290,-.014,.379,.27]]){
    f(x,y,.094,w,.204,.161,lining,a,.059);
   }
   b(0,.113,.093,.906,.487,.194,tone,0,.073);
   b(0,.276,.229,.707,.136,.090,trim,0,.089);
   f(0,-.282,.111,.862,.124,.126,trim,0,.062);
   break;
 case 'warmBenchWrap':
   f(-.194,.106,.065,.659,.626,.160,lining,-.293,.086);
   f(.265,.15,.061,.410,.501,.156,tone,.318,.074);
   h(-.252,-.072,.482,.487,.23,.145,tone,-.117,.061);
   f(.169,-.235,.108,.492,.109,.117,trim,.212,.088);
   b(0,-.161,.077,.842,.244,.155,lining,0,.078);
   break;

 }
 switch(feature){
 case 'kilnButton':
  for(const [x,y,turn] of [[-.28,.18,.14],[-.117,.128,-.086],[.028,.168,.27]]){
   f(x,y,.196,.104,.104,.086,lining,turn,.232);
   f(x,y,.246,.067,.062,.046,trim,turn,.21);
  }
  break;
 case 'iceHook':
  for(const [x,y,a] of [[-.25,.19,.19],[-.091,.119,.28]]){
   f(x,y,.193,.053,.14,.081,trim,a,.173);
   f(x+.047,y-.045,.193,.093,.055,.086,trim,-.211,.168);
   f(x+.083,y-.012,.211,.05,.069,.082,lining,-.211,.184);
  }
  break;
 case 'toolRack':
  f(-.13,.153,.181,.333,.108,.106,lining,.11,.12);
  for(const [x,y,w,h] of [[-.238,.165,.06,.097],[-.136,.157,.07,.109],[-.026,.151,.063,.093]]){
   f(x,y,.248,w,h,.075,trim,.12,.10);
  }
  break;
 case 'warpLoop':
  for(let i=0;i<5;i++){
   const x=-.31+i*.078,y=.157+(i%2?.021:-.021);
   f(x,y,.180,.090,.049,.092,i%2?trim:lining,i%2?.52:-.54,.157);
   f(x+.02,y-.032,.192,.073,.049,.077,i%2?lining:trim,i%2?-.61:.49,.154);
  }
  break;
 }
}
