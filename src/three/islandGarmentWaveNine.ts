import type {IslandWaveNineCut,IslandWaveNineDecoration} from '../mini-games/gakuro-island/islandTailoredLooksWaveNine';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly[number,number,number];
type Profile={fit:Scale;sleeve:Scale;cuff:number;bevel:number};
export const tailoredProfilesNine:Readonly<Record<IslandWaveNineCut,Profile>>={
 workSamue:{fit:[1.063,1.019,1.067],sleeve:[1.155,1.036,1.092],cuff:0.19,bevel:0.047},
 warmupTrack:{fit:[1.021,1.017,1.059],sleeve:[1.068,1.024,1.073],cuff:0.24,bevel:0.082},
 reefHoodie:{fit:[1.087,1.033,1.096],sleeve:[1.111,1.032,1.126],cuff:0.10,bevel:0.071},
 dinnerTailcoat:{fit:[1.038,1.022,1.062],sleeve:[1.019,1.019,1.043],cuff:0.14,bevel:0.04},
 resortWrap:{fit:[1.033,1.015,1.071],sleeve:[1.036,1.026,1.068],cuff:0.08,bevel:0.061},
 sprintVest:{fit:[1.019,1.024,1.067],sleeve:[1.014,1.012,1.028],cuff:0,bevel:0.042},
};
export function draftTailoredWaveNine(cut:IslandWaveNineCut,feature:IslandWaveNineDecoration,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'workSamue':
   f(-.239,.173,.038,.487,.652,.145,tone,.284,.038);
   f(.288,.141,.063,.327,.635,.122,lining,-.326,.042);
   f(-.18,-.283,.085,.55,.129,.102,trim,-.057,.079);
   for(const x of [-.27,.27]){
    h(x,-.056,.481,.331,.239,.117,tone,-Math.sign(x)*.091,.041);
    h(x,-.049,-.465,.396,.196,.149,tone,Math.sign(x)*.08,.041);
   }
   break;
 case 'warmupTrack':
   f(0,.27,.068,.859,.272,.157,lining,0,.067);
   f(0,.389,.037,.492,.131,.149,tone,0,.077);
   f(.022,.021,.109,.054,.716,.070,trim,0,.067);
   for(const x of [-.339,.339])f(x,-.170,.087,.206,.137,.107,tone,-Math.sign(x)*.363,.065);
   b(0,.227,.073,.86,.288,.156,lining,0,.073);
   break;
 case 'reefHoodie':
   b(0,.278,.133,.77,.466,.299,lining,0,.128);
   f(0,.341,.070,.668,.211,.178,lining,0,.099);
   f(0,-.118,.106,.736,.279,.162,tone,0,.087);
   for(const x of [-.280,.280])f(x,-.080,.171,.154,.068,.068,trim,Math.sign(x)*.56,.15);
   h(0,-.012,0,1.067,.142,1.14,lining,0,.091);
   break;
 case 'dinnerTailcoat':
   for(const x of [-.267,.267]){
    f(x,.237,.073,.256,.494,.141,lining,-Math.sign(x)*.311,.049);
    h(x,-.211,-.505,.333,.571,.165,tone,Math.sign(x)*.14,.051);
   }
   f(0,.318,.095,.381,.129,.133,trim,0,.099);
   f(0,-.258,.058,.673,.193,.157,tone,.059,.037);
   b(0,-.172,.069,.876,.224,.129,lining,0,.05);
   break;
 case 'resortWrap':
   f(-.160,.107,.038,.696,.662,.138,tone,.455,.08);
   f(.258,-.01,.06,.417,.659,.155,lining,-.359,.06);
   h(-.213,-.163,.501,.546,.366,.174,lining,-.122,.058);
   h(.293,-.05,-.512,.467,.272,.171,tone,.2,.062);
   f(.206,-.201,.137,.289,.093,.106,trim,-.16,.07);
   break;
 case 'sprintVest':
   for(const x of [-.362,.362]){
    f(x,.19,.069,.278,.543,.133,lining,-Math.sign(x)*.192,.05);
    b(x,.204,.068,.270,.517,.129,lining,Math.sign(x)*.17,.05);
   }
   f(0,-.293,.097,.785,.14,.104,trim,.035,.055);
   b(0,.202,.102,.621,.341,.121,tone,0,.071);
   f(0,.243,.048,.414,.231,.103,tone,0,.074);
   break;
 }
 switch(feature){
 case 'knotTab':
  for(const x of [-.19,-.02]){
   f(x,.128,.141,.117,.051,.079,trim,.60,.19);
   f(x,.127,.141,.111,.047,.075,trim,-.62,.19);
  }
  f(-.102,.127,.165,.097,.071,.078,lining,0,.18);
  break;
 case 'speedChevron':
  for(const y of [.081,.207]){
   f(-.132,y,.136,.163,.050,.077,trim,-.47,.1);
   f(.013,y,.136,.163,.050,.077,trim,.47,.1);
  }
  break;
 case 'shellFan':
  for(let i=-2;i<=2;i++)
   f(-.224+i*.040,.179-Math.abs(i)*.025,.151,.057,.156,.087,trim,-i*.28,.20);
  f(-.224,.099,.166,.076,.057,.078,lining,0,.18);
  break;
 case 'enamelPins':
  for(const [x,y,w] of [[-.297,.209,.117],[-.18,.133,.077],[-.057,.177,.095]]){
   f(x,y,.183,w,w*.64,.071,lining,.52,.22);
   f(x,y,.218,w*.47,w*.33,.040,trim,.52,.20);
  }
  break;
 }
}
