import {FIELD_TOOL_WAVE_FIVE} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveFive(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_FIVE,id))return false;
 const wood='#a77b56',ink='#425169',steel='#98adb0',teal='#61978d',cream='#f2deb3',red='#c57379',gold='#d1a05d',purple='#8d7fad';
 switch(id as keyof typeof FIELD_TOOL_WAVE_FIVE){
 case 'fieldStepSampler':
  k.box(wood,0,.492,0,.585,.521,.087);
  k.box(cream,0,.494,.052,.501,.437,.035);
  for(let i=0;i<9;i++){
   const x=(i%3-1)*.128,y=.505+(Math.floor(i/3)-1)*.11;
   k.box([teal,'#adbd7d','#9cb4b1',red][i%4],x,y,.079,.107,.093,.027);
  }
  k.ring(ink,[.194,.38,.097],.072,.018);
  k.pole([.192,.326,.112],[.274,.263,.111],.023,ink);
  k.ring(gold,[0,.794,0],.043,.015);return true;
 case 'fieldBridgeLedger':
  k.box(wood,0,.467,0,.603,.469,.134);
  k.box(cream,0,.468,.078,.534,.381,.037);
  for(const x of [-.196,.196]){
   k.box(ink,x,.434,.133,.067,.213,.065);
   k.box(steel,x,.552,.13,.092,.051,.066);
  }
  k.pole([-.267,.572,.127],[.267,.572,.127],.02,gold);
  for(let j=-2;j<=2;j++)k.box(teal,j*.065,.527,.126,.029,.111,.026);
  k.box(steel,0,.405,.115,.473,.056,.039);
  k.box(gold,.197,.31,.102,.082,.051,.028);return true;
 case 'fieldEnergyBeads':
  k.ring(wood,[0,.43,0],.252,.028);
  for(let i=0;i<15;i++){
   const a=i*Math.PI*2/15;
   k.orb(i%5===0?gold:i%2?red:purple,Math.sin(a)*.243,.43+Math.cos(a)*.251,.014,.086,.085,.08);
  }
  k.pole([0,.22,0],[0,.111,0],.024,gold);
  k.orb(gold,0,.135,.027,.114,.106,.079);
  for(let i=-2;i<=2;i++)k.pole([i*.01,.117,.027],[i*.029,.032,.027],.012,teal);
  return true;
 case 'fieldPortionScale':
  k.box(teal,0,.178,0,.452,.123,.366);
  k.pole([0,.195,0],[0,.691,0],.04,ink);
  k.pole([-.24,.632,.005],[.242,.658,.005],.023,ink);
  for(const [x,y] of [[-.216,.453],[.21,.488]]){
   k.pole([x,.64,.009],[x-.064,y,.067],.01,steel);
   k.pole([x,.64,.009],[x+.066,y,.067],.01,steel);
   k.cyl(gold,[x,y,.011],.106,.075,.05,16);
  }
  k.box(cream,.209,.531,.012,.137,.114,.045);
  k.orb(red,-.22,.504,.02,.103,.102,.105);
  k.box(ink,0,.177,.193,.16,.06,.022);return true;
 case 'fieldResidentClicker':
  k.box(teal,0,.425,0,.394,.512,.171);
  k.box(ink,0,.489,.087,.329,.142,.069);
  for(let i=-1;i<=1;i++){
   k.cyl(cream,[i*.078,.489,.132],.052,.052,.043,12).rotation.x=Math.PI/2;
   k.box(ink,i*.078,.489,.157,.029,.038,.015);
  }
  k.box(gold,0,.710,-.01,.194,.096,.131);
  k.ring(steel,[.274,.386,-.004],.085,.025);
  k.box(red,-.09,.276,.094,.117,.072,.035);
  k.box(cream,.072,.276,.094,.075,.071,.034);
  return true;
 case 'fieldMissionStamps':
  k.box(wood,0,.315,-.095,.584,.102,.411);
  k.box(ink,0,.486,-.231,.571,.311,.075).rotation.x=-.19;
  k.box(cream,0,.48,-.184,.486,.237,.028).rotation.x=-.19;
  for(let i=0;i<5;i++){
   const x=(i-2)*.092,c=[teal,red,purple,steel,gold][i];
   k.box(c,x,.506,-.148,.061,.078,.022).rotation.x=-.19;
   k.cyl(c,[x,.418,.042],.037,.052,.098,10);
   k.orb(cream,x,.479,.042,.064,.054,.06);
  }
  k.box(gold,0,.32,.123,.16,.046,.036);return true;
 }
}
