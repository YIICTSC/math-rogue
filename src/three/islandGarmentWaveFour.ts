import type {IslandTailoredCut,IslandTailoredFeature} from '../mini-games/gakuro-island/islandTailoredLooksWaveFour';

type Scale=readonly [number,number,number];
type Profile=Readonly<{fit:Scale;sleeve:Scale;cuff:number;bevel:number}>;
export const tailoredProfiles:Readonly<Record<IslandTailoredCut,Profile>>={
 blouson:{fit:[1.115,1.005,1.115],sleeve:[1.08,1.025,1.12],cuff:.20,bevel:.09},
 vest:{fit:[1.065,1.005,1.1],sleeve:[.983,1.019,.985],cuff:0,bevel:.03},
 wrap:{fit:[1.03,1.01,1.04],sleeve:[1.12,1.02,1.09],cuff:.25,bevel:.02},
 duster:{fit:[1.045,1.01,1.065],sleeve:[1.02,1.025,1.04],cuff:.105,bevel:.035},
 tunic:{fit:[1.005,1.005,1.02],sleeve:[.985,1.019,1.025],cuff:.105,bevel:.045},
 pinafore:{fit:[1.035,1.00,1.08],sleeve:[.988,1.019,1.0],cuff:0,bevel:.015},
 cloak:{fit:[1.085,1.005,1.115],sleeve:[1.025,1.02,1.045],cuff:0,bevel:.03},
 jersey:{fit:[.985,1.005,1.005],sleeve:[.965,1.021,.975],cuff:.16,bevel:.018},
 utility:{fit:[1.047,1.025,1.048],sleeve:[1.03,1.025,1.04],cuff:.145,bevel:.025},
 field:{fit:[1.076,1.02,1.076],sleeve:[1.06,1.025,1.08],cuff:.185,bevel:.05},
};

type Swatches={tone:string;lining:string;trim:string};
type Block=(x:number,y:number,z:number,w:number,h:number,d:number,c:string,turn?:number,round?:number)=>void;
export type IslandTailoredDraft={front:Block;back:Block;hem:Block};
/** Shape coefficients are relative to the original rig's torso. Every block is anchored either to the torso or pelvis. */
export function draftTailoredWaveFour(cut:IslandTailoredCut,feature:IslandTailoredFeature,{tone,lining,trim}:Swatches,{front:f,back:b,hem:h}:IslandTailoredDraft){
 switch(cut){
  case 'blouson':
   f(0,-.435,.022,.93,.122,.10,lining,0,.08);
   for(const x of [-.37,.37])f(x,-.26,.009,.141,.11,.04,trim,Math.sign(x)*.28);
   b(0,.246,.01,.84,.24,.052,tone,0,.08);break;
  case 'vest':
   for(const x of [-.415,.415])f(x,.22,.013,.132,.42,.073,lining,Math.sign(x)*.085);
   for(const x of [-.192,.192])h(x,-.043,.492,.323,.184,.103,tone,Math.sign(x)*.11);
   b(0,-.16,.02,.60,.072,.08,lining);break;
  case 'wrap':
   h(0,-.04,0,1.10,.175,1.038,tone);
   f(-.149,.02,.025,.56,.123,.089,lining,-.5);
   b(0,-.331,.02,.91,.093,.09,lining);break;
  case 'duster':
   for(const x of [-.383,.383])h(x,-.152,-.515,.233,.384,.15,tone,Math.sign(x)*.085);
   h(0,-.03,-.478,.755,.174,.093,tone);
   b(0,.19,.015,.84,.21,.078,lining);break;
  case 'tunic':
   h(-.04,-.076,.468,.76,.239,.102,tone,-.08);
   f(.15,-.303,.014,.54,.066,.067,lining,-.16);
   b(-.057,-.325,.012,.726,.084,.074,tone);break;
  case 'pinafore':
   for(const x of [-.285,0,.285])h(x,-.108,.475,.294,.287,.111,tone,x*.48);
   b(0,.09,.014,.645,.23,.073,lining);
   for(const x of [-.279,.279])f(x,.269,.014,.112,.381,.061,lining);break;
  case 'cloak':
   b(0,.206,.07,1.087,.38,.169,tone,0,.06);
   h(0,-.105,-.529,.899,.288,.131,tone);
   h(0,-.209,-.55,.818,.083,.083,lining);
   for(const x of [-.373,.373])f(x,.135,.042,.166,.411,.118,tone,Math.sign(x)*.35);break;
  case 'jersey':
   for(const x of [-.349,.349])f(x,-.13,.009,.111,.56,.043,lining,Math.sign(x)*.08);
   b(0,.224,.008,.663,.19,.046,tone);break;
  case 'utility':
   h(0,-.026,.469,.83,.12,.128,lining);
   for(const x of [-.361,.361])h(x,-.095,.433,.235,.208,.189,tone);
   b(0,-.273,.009,.844,.13,.083,lining);break;
  case 'field':
   h(0,-.035,0,1.065,.139,1.027,tone);
   f(0,.227,.019,.895,.196,.099,lining,0,.04);
   b(0,.185,.021,.815,.242,.107,lining,0,.09);break;
 }
 switch(feature){
  case 'lapels':
   for(const x of [-.166,.166])f(x,.226,.035,.131,.46,.105,trim,-Math.sign(x)*.42);
   for(const y of [-.294,-.156,-.018])f(0,y,.008,.049,.052,.05,trim,.25,.09);break;
  case 'panels':
   for(const x of [-.231,.231]){f(x,-.13,.028,.287,.263,.111,lining,0,.08);f(x,-.01,.077,.262,.068,.061,trim);}
   b(0,.017,.015,.48,.149,.065,trim);break;
  case 'apron':
   f(0,-.088,.037,.74,.593,.12,lining,0,.06);
   f(.184,-.208,.098,.281,.192,.064,trim,0,.08);
   h(0,-.073,.547,.62,.147,.081,lining);
   for(const x of [-.114,.114])b(x,.073,.018,.078,.642,.056,trim,Math.sign(x)*.34);break;
  case 'straps':
   for(const x of [-.281,.281]){f(x,.069,.021,.108,.68,.077,trim,Math.sign(x)*.135);b(x,.035,.018,.087,.579,.064,trim,Math.sign(x)*.42);}
   f(0,.113,.073,.556,.073,.068,lining);
   f(0,.113,.106,.124,.121,.063,trim,.21,.09);break;
  case 'storm':
   f(0,.395,.052,.821,.142,.134,lining,0,.09);
   f(.193,-.025,.029,.105,.745,.087,trim,-.075);
   b(0,.267,.042,.689,.291,.147,tone,0,.10);break;
  case 'cross':
   f(-.112,.113,.02,.116,.748,.074,trim,.49);
   f(.105,.164,.037,.117,.671,.083,lining,-.40);
   f(0,-.275,.054,.618,.116,.096,tone,0,.05);
   f(.044,-.274,.099,.135,.134,.07,trim,.78,.05);break;
  case 'ribs':
   for(const x of [-.301,-.151,0,.151,.301])f(x,-.002,.016,.055,.57,.066,trim,0,.22);
   f(0,-.315,.039,.775,.066,.06,lining);
   b(0,-.318,.015,.72,.082,.062,lining);break;
  case 'sash':
   f(0,.044,.053,.829,.147,.12,lining,.55);
   f(.187,-.102,.104,.132,.131,.085,trim,.78,.07);
   h(.197,-.044,.546,.17,.201,.065,trim,.14);break;
  case 'cargo':
   f(-.249,-.161,.036,.31,.27,.155,tone,.11,.09);
   f(-.258,-.034,.099,.296,.07,.073,trim,.11);
   f(.247,.096,.03,.29,.24,.10,lining,-.13,.05);
   f(.237,.182,.073,.268,.078,.05,trim,-.13);
   h(.389,-.071,.368,.193,.196,.165,lining);break;
  case 'bib':
   f(0,.066,.049,.499,.489,.133,lining,0,.08);
   f(0,.137,.118,.349,.208,.058,trim,0,.08);
   f(0,-.159,.093,.413,.078,.084,tone);break;
 }
}
