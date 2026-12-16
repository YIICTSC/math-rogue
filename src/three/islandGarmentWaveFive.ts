import type {IslandWaveFiveClosure,IslandWaveFiveCut} from '../mini-games/gakuro-island/islandTailoredLooksWaveFive';
import type {IslandTailoredDraft} from './islandGarmentWaveFour';

type Scale=readonly [number,number,number];
type Profile=Readonly<{fit:Scale;sleeve:Scale;cuff:number;bevel:number}>;
export const tailoredProfilesFive:Readonly<Record<IslandWaveFiveCut,Profile>>={
 bolero:{fit:[1.01,1.01,1.018],sleeve:[1.015,1.020,1.085],cuff:.19,bevel:.045},
 tabard:{fit:[1.023,1.01,1.045],sleeve:[.989,1.019,1.009],cuff:0,bevel:.015},
 trench:{fit:[1.083,1.014,1.102],sleeve:[1.063,1.025,1.09],cuff:.143,bevel:.042},
 kimono:{fit:[1.065,1.017,1.074],sleeve:[1.122,1.021,1.111],cuff:.195,bevel:.02},
 bomber:{fit:[1.104,1.01,1.107],sleeve:[1.074,1.026,1.142],cuff:.226,bevel:.105},
 gilet:{fit:[1.066,1.02,1.115],sleeve:[.975,1.020,1.005],cuff:0,bevel:.046},
 doublet:{fit:[1.073,1.017,1.085],sleeve:[1.041,1.022,1.113],cuff:.114,bevel:.034},
 splitApron:{fit:[1.028,1.012,1.029],sleeve:[1.034,1.016,1.041],cuff:.136,bevel:.012},
};

export function draftTailoredWaveFive(cut:IslandWaveFiveCut,feature:IslandWaveFiveClosure,{tone,lining,trim}:{tone:string;lining:string;trim:string},{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
 case 'bolero':
  for(const x of [-.33,.33])f(x,.207,.037,.314,.542,.123,tone,-Math.sign(x)*.194,.075);
  b(0,.247,.047,.936,.491,.148,tone,0,.077);
  b(0,-.043,.048,.741,.075,.14,trim);
  break;
 case 'tabard':
  f(0,.02,.045,.644,.841,.13,tone,0,.05);
  b(0,.012,.045,.703,.844,.128,tone,0,.04);
  for(const side of [-1,1]){
   h(side*.194,-.098,.482,.343,.266,.133,tone,side*.069);
   f(side*.273,.340,.084,.086,.247,.091,trim,-side*.146);
  }
  break;
 case 'trench':
  b(0,.234,.044,.962,.354,.164,lining,0,.074);
  for(const side of [-1,1]){
   h(side*.311,-.149,-.521,.334,.404,.174,tone,side*.102);
   f(side*.271,.222,.042,.248,.461,.119,lining,-side*.30);
  }
  f(0,-.308,.048,.886,.085,.134,trim);
  break;
 case 'kimono':
  f(-.162,.165,.041,.145,.638,.109,lining,.527);
  f(.154,.153,.046,.127,.674,.131,trim,-.490);
  h(0,-.057,0,1.064,.179,1.142,tone);
  b(0,-.283,.036,.91,.110,.119,lining);
  break;
 case 'bomber':
  f(0,-.393,.031,.954,.134,.126,lining,0,.10);
  b(0,.257,.047,.886,.261,.145,lining,0,.10);
  for(const side of [-1,1])f(side*.387,-.219,.045,.171,.202,.094,lining,side*.32,.07);
  f(0,.422,.029,.479,.115,.083,lining,0,.07);
  break;
 case 'gilet':
  f(-.304,.390,.044,.283,.194,.159,lining,.143,.10);
  f(.305,.375,.038,.283,.181,.146,lining,-.139,.10);
  b(0,.345,.045,.754,.253,.145,lining,0,.10);
  f(.219,.018,.025,.080,.752,.085,trim,.165,.07);
  break;
 case 'doublet':
  for(const side of [-1,1]){
   f(side*.397,.272,.048,.201,.332,.192,lining,-side*.213,.095);
   h(side*.260,-.088,.401,.337,.254,.246,tone,side*.151);
   h(side*.260,-.087,-.401,.337,.246,.196,tone,-side*.149);
  }
  b(0,-.217,.047,.782,.205,.157,lining);
  f(0,-.221,.045,.598,.131,.135,trim);
  break;
 case 'splitApron':
  for(const side of [-1,1]){
   h(side*.251,-.151,.515,.438,.370,.152,tone,side*.133);
   b(side*.111,.003,.041,.095,.756,.115,trim,side*.375);
  }
  f(0,-.176,.034,.702,.472,.107,lining);
  break;
 }
 // Small raised fabric and metal closures, not recolored versions of a single panel model.
 switch(feature){
 case 'lanternHook':
  f(-.256,.191,.106,.134,.050,.113,trim,-.125,.09);
  f(-.254,.094,.143,.155,.142,.115,lining,0,.13);
  f(-.256,.093,.193,.102,.070,.034,trim,0,.06);
  f(-.256,.006,.139,.170,.036,.108,trim);
  break;
 case 'tileMosaic':
  for(const [x,y,w,s] of [[-.254,.17,.148,.107],[-.139,.06,.107,.11],[-.025,-.05,.136,.117],[.08,-.164,.085,.125]]){
   f(x,y,s,w,w*.94,.065,trim,.785,.09);
  }
  break;
 case 'toggleKnots':
  for(const y of [.238,.08,-.074]){
   f(-.043,y,.104,.374,.073,.075,lining,.13,.08);
   f(-.207,y-.016,.138,.085,.087,.092,trim,.42,.14);
   f(.119,y+.017,.137,.081,.091,.089,trim,-.36,.14);
  }
  break;
 case 'badgeChain':
  for(let i=0;i<5;i++){
   const x=-.289+i*.105,y=.213-(1-(i-2)**2*.25)*.113;
   f(x,y,.113,.080,.066,.091,trim,i%2===0?.31:-.28,.16);
  }
  f(-.080,.026,.142,.121,.128,.104,trim,.785,.095);
  f(-.081,.022,.196,.057,.055,.024,lining,.785,.08);
  break;
 }
}
