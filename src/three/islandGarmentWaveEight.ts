import type {IslandWaveEightCut,IslandWaveEightDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveEight';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesEight:Readonly<Record<IslandWaveEightCut,Profile>>={
 ranchDuster:{fit:[1.032,1.024,1.064],sleeve:[1.031,1.014,1.038],cuff:0.12,bevel:0.052},
 wrapSweater:{fit:[1.042,1.015,1.068],sleeve:[1.058,1.027,1.062],cuff:0.25,bevel:0.086},
 rescueShell:{fit:[1.081,1.03,1.084],sleeve:[1.119,1.025,1.113],cuff:0.19,bevel:0.052},
 skaterBlazer:{fit:[1.054,1.025,1.066],sleeve:[1.041,1.031,1.053],cuff:0.094,bevel:0.048},
 springPinafore:{fit:[1.009,1.018,1.058],sleeve:[1.012,1.016,1.042],cuff:0.125,bevel:0.053},
 stargazerAnorak:{fit:[1.09,1.029,1.09],sleeve:[1.103,1.027,1.101],cuff:0.174,bevel:0.067},
};
export function draftTailoredWaveEight(cut:IslandWaveEightCut,feature:IslandWaveEightDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'ranchDuster':
   for(const s of [-1,1]){
    h(s*.29,-.22,.49,.356,.55,.158,tone,s*.116,.045);
    h(s*.29,-.22,-.50,.370,.548,.164,tone,-s*.116,.045);
    f(s*.246,.205,.049,.236,.416,.121,lining,-s*.39,.048);
   }
   b(0,-.322,.09,.758,.095,.15,trim,0,.06);
   break;
 case 'wrapSweater':
   f(-.16,.143,.055,.60,.478,.156,tone,-.29,.08);
   f(.106,-.076,.074,.668,.443,.16,lining,.357,.067);
   f(-.193,-.163,.141,.32,.105,.11,trim,.17,.079);
   f(0,-.390,.059,.922,.126,.14,lining,-.059,.075);
   b(0,-.33,.056,.905,.158,.129,lining,.056,.084);
   break;
 case 'rescueShell':
   f(-.169,.172,.068,.618,.523,.166,tone,-.156,.05);
   f(.32,.02,.097,.252,.338,.162,lining,.075,.039);
   f(.32,.205,.162,.230,.102,.094,trim,0,.046);
   f(-.378,.26,.074,.223,.206,.129,lining,.166,.044);
   b(0,.079,.095,.812,.437,.215,lining,0,.055);
   b(0,.094,.192,.674,.067,.078,trim,0,.045);
   break;
 case 'skaterBlazer':
   f(-.25,.28,.07,.312,.37,.124,lining,.36,.048);
   f(.285,.261,.053,.247,.393,.13,tone,-.44,.053);
   f(.224,-.162,.071,.234,.159,.128,lining,.172,.038);
   h(-.255,-.076,.503,.354,.228,.174,tone,-.091,.038);
   h(.242,-.048,-.494,.407,.147,.134,lining,.07,.044);
   b(0,-.238,.068,.721,.16,.12,tone,0,.04);
   break;
 case 'springPinafore':
   f(0,.071,.07,.612,.601,.143,tone,0,.096);
   for(const x of [-.235,.235]){
    f(x,.305,.055,.121,.437,.114,trim,-Math.sign(x)*.116,.099);
    h(x,-.12,.469,.397,.382,.175,tone,Math.sign(x)*.093,.059);
    h(x,-.115,-.474,.382,.372,.184,tone,-Math.sign(x)*.093,.059);
   }
   h(0,-.059,0,.806,.254,1.12,lining,0,.085);
   break;
 case 'stargazerAnorak':
   b(0,.322,.12,.723,.376,.266,lining,0,.089);
   f(0,.361,.069,.574,.178,.174,lining,0,.086);
   f(.015,-.181,.082,.697,.236,.154,tone,.018,.078);
   f(0,-.109,.149,.359,.064,.084,trim,0,.074);
   h(0,-.036,0,1.004,.172,1.16,tone,0,.061);
   b(0,-.32,.081,.937,.117,.133,lining,0,.073);
   break;

 }
 switch(feature){
 case 'mapFlap':
  f(-.231,.058,.136,.218,.173,.112,lining,-.12,.07);
  f(-.222,.141,.173,.231,.064,.090,trim,-.12,.068);
  f(-.246,.076,.207,.054,.043,.052,tone,-.12,.17);
  break;
 case 'wovenDiamond':
  for(const [x,y] of [[-.273,.131],[-.126,.11],[.029,.089]]){
   f(x,y,.126,.098,.098,.09,lining,Math.PI*.25,.084);
   f(x,y,.181,.056,.056,.035,trim,Math.PI*.25,.09);
  }
  break;
 case 'claspBar':
  f(.071,.124,.145,.319,.044,.088,trim,.075,.19);
  for(const x of [-.087,.231])f(x,.133+(x-.071)*.075,.149,.074,.090,.101,lining,.08,.14);
  f(.071,.127,.199,.075,.069,.043,trim,0,.12);
  break;
 case 'sprigBrooch':
  f(-.159,.109,.141,.04,.264,.075,trim,-.59,.17);
  for(const [x,y,a] of [[-.230,.203,.61],[-.141,.178,-1.31],[-.099,.112,.29],[-.040,.083,-1.13]]){
   f(x,y,.166,.063,.096,.083,lining,a,.23);
  }
  break;
 }
}
