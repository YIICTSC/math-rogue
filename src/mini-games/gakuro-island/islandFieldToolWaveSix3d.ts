import {FIELD_TOOL_WAVE_SIX} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveSix(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_SIX,id))return false;
 const dark='#44536c',wood='#a47a57',beige='#efdeb7',metal='#a5afb8',teal='#6a9c91',lime='#a8b485',blue='#6a8fa9',rose='#c67476',gold='#d0aa72';
 switch(id as keyof typeof FIELD_TOOL_WAVE_SIX){
 case 'fieldPavingSwatches':
  k.box(dark,-.075,.396,-.022,.391,.642,.108).rotation.z=.16;
  k.box(beige,-.071,.398,.044,.340,.592,.069).rotation.z=.16;
  for(const [i,tone] of [rose,lime,blue,gold].entries()){
   const angle=.16-i*.23,x=.13+i*.055,y=.46-i*.034,z=.076+i*.035;
   const tile=k.box(tone,x,y,z,.192,.469,.075);tile.rotation.z=angle;
   for(let j=-1;j<=1;j++)k.box(beige,x+j*.042,y+j*angle*.04,z+.043,.019,.194,.015).rotation.z=angle;
  }
  k.ring(metal,[-.095,.658,.174],.057,.019);return true;
 case 'fieldGreenhouseRack':
  k.box(wood,0,.122,-.026,.596,.101,.326);
  k.box(teal,0,.179,.006,.540,.064,.269);
  for(const [i,tone] of [lime,blue,rose].entries()){
   const x=(i-1)*.160,height=.598-i*.056;
   k.pole([x,.184,.013],[x,height,.013],.023,wood);
   k.box(tone,x,height,.036,.135,.191,.042).rotation.z=(i-1)*.13;
   k.cyl(beige,[x,height,.068],.038,.032,.021,10).rotation.x=Math.PI/2;
   k.pole([x-.026,height-.045,.066],[x+.031,height-.045,.066],.008,dark);
  }
  return true;
 case 'fieldFossilCase':
  k.box(dark,0,.356,0,.618,.423,.258);
  k.box(metal,0,.390,.139,.568,.351,.039);
  k.box(beige,0,.393,.171,.495,.285,.027);
  for(let i=0;i<11;i++){
   const t=i*.44,r=.117-i*.007;
   k.orb(i%2?wood:gold,-.027+r*Math.cos(t),.391+r*Math.sin(t),.202,.051-i*.002,.051-i*.002,.046);
  }
  k.box(gold,.203,.435,.166,.061,.096,.062);k.box(gold,-.211,.435,.166,.056,.096,.062);
  k.ring(metal,[0,.625,-.027],.080,.019);return true;
 case 'fieldConstructionPermit':
  k.box(teal,0,.460,-.047,.471,.658,.111);
  k.box(beige,.007,.444,.029,.420,.605,.060);
  k.box(blue,0,.527,.070,.336,.363,.033);
  for(const [x,y,z,w,h] of [[-.099,.546,.109,.018,.195],[.091,.546,.109,.018,.195],[0,.446,.109,.21,.018],[0,.646,.109,.21,.018],[0,.555,.109,.113,.017]] as const)k.box(beige,x,y,z,w,h,.018);
  k.box(rose,.075,.317,.098,.151,.103,.054).rotation.z=-.16;
  k.box(gold,-.194,.463,.037,.058,.619,.096);
  k.box(wood,.219,.345,.123,.031,.379,.026).rotation.z=.20;return true;
 case 'fieldShippingSlip':
  k.box(gold,0,.419,0,.440,.483,.161).rotation.z=-.23;
  k.box(beige,0,.417,.093,.364,.438,.035).rotation.z=-.23;
  k.box(rose,-.058,.377,.122,.124,.096,.026).rotation.z=-.23;
  for(let i=0;i<3;i++)k.box(dark,.057,.33+i*.048,.123,.100,.017,.018).rotation.z=-.23;
  k.ring(metal,[.022,.622,.101],.049,.015);
  for(let i=0;i<7;i++){
   const t=i*.51;k.orb(teal,.101+Math.sin(t)*.105,.666+Math.cos(t)*.103,.059,.047,.044,.042);
  }
  k.pole([.042,.649,.063],[-.125,.563,.014],.017,teal);return true;
 case 'fieldBankPassbook':
  k.box(wood,-.072,.352,.017,.424,.449,.144).rotation.z=-.22;
  k.box(dark,-.06,.397,.085,.397,.478,.064).rotation.z=-.22;
  k.box(teal,-.046,.418,.128,.321,.373,.025).rotation.z=-.22;
  k.ring(gold,[-.036,.455,.153],.065,.019);
  k.box(beige,-.077,.347,.154,.151,.023,.024).rotation.z=-.22;
  for(let i=0;i<5;i++)k.cyl(i===4?gold:'#bd8c59',[.206,.174+i*.037,.070],.081,.081,.03,14);
  k.cyl(beige,[.206,.347,.070],.054,.054,.019,14);
  return true;
 }
}
