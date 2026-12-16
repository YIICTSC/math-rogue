import {FIELD_TOOL_WAVE_THREE} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveThree(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_THREE,id))return false;
 const brass='#d2a960',dark='#38545e',paper='#eee0ba',oak='#916747';
 switch(id as keyof typeof FIELD_TOOL_WAVE_THREE){
 case 'fieldAnglingGuide':
  k.box('#40767d',0,.462,0,.506,.641,.117);
  k.box('#d9ba83',0,.462,.066,.444,.567,.037);
  k.box(paper,0,.469,.089,.392,.541,.016);
  k.orb('#4f9291',-.034,.497,.108,.207,.099,.026);
  k.box('#4f9291',.085,.493,.109,.064,.050,.023).rotation.z=.76;k.box('#4f9291',.085,.502,.109,.063,.050,.023).rotation.z=-.76;
  k.orb(dark,-.093,.507,.124,.023,.022,.01);
  for(const y of [.274,.384,.622])k.box('#b28a5f',.023,y,.106,.252,.019,.012);
  k.box('#df916b',.11,.195,.052,.066,.132,.035);return true;
 case 'fieldFossilBrush':
  k.pole([-.234,.237,0],[.176,.632,0],.046,oak);
  k.pole([.114,.574,0],[.218,.669,0],.069,brass);
  for(let i=0;i<7;i++){
   const x=.208+i*.019,z=(i-3)*.019;
   k.pole([x,.660,z*.62],[x+.048,.764+(i%2)*.023,z],.019,i%2?'#ebcf9e':'#bc9b66');
  }
  k.cyl('#e7b86e',[-.231,.237,0],.055,.050,.048).rotation.z=-.81;
  k.ring(dark,[-.275,.197,0],.045,.015);return true;
 case 'fieldDeliveryBoard':
  k.box(oak,0,.453,0,.492,.66,.086);
  k.box(paper,0,.429,.061,.412,.527,.029);
  k.box(brass,0,.733,.060,.226,.095,.053);
  k.ring(dark,[0,.77,.061],.042,.012);
  for(const y of [.305,.426,.548]){
   k.box('#6e9a79',-.128,y,.079,.062,.061,.012);
   k.box('#c7af82',.075,y,.079,.234,.025,.013);
  }
  return true;
 case 'fieldDonationCrate':
  k.box(oak,0,.205,0,.69,.198,.47);
  for(const x of [-.310,.310])k.box('#bc8c59',x,.342,0,.068,.196,.48);
  for(const z of [-.216,.216])k.box('#ba8954',0,.342,z,.618,.198,.058);
  k.box('#dfb879',0,.365,0,.042,.182,.40);
  k.orb('#83b697',-.154,.31,.045,.209,.161,.252);
  k.orb('#a68769',.151,.316,-.042,.247,.173,.212);
  for(const x of [-.211,.211])k.box(brass,x,.338,.25,.045,.075,.018);return true;
 case 'fieldWorkshopBox':
  k.box('#62707f',0,.308,0,.638,.285,.386);
  k.box('#89a7ad',0,.444,0,.663,.062,.414);
  k.box(dark,0,.526,-.025,.214,.060,.073);
  for(const x of [-.103,.103])k.box(dark,x,.480,-.025,.055,.101,.075);
  for(const x of [-.206,.206])k.box(brass,x,.442,.216,.086,.108,.043);
  k.box('#c7b16e',0,.303,.209,.204,.067,.014);
  for(let i=0;i<3;i++)k.box(dark,(i-1)*.041,.302,.220,.013,.029,.009);return true;
 case 'fieldDiveBell':
  k.cyl(brass,[0,.450,0],.113,.212,.303,20);
  k.cyl('#ecc67b',[0,.307,0],.202,.230,.075,20);
  k.cyl(dark,[0,.277,0],.179,.154,.025,20);
  k.orb('#d4a052',0,.253,0,.072,.102,.080);
  k.ring('#48766e',[0,.679,0],.084,.022);
  k.box('#4d8980',0,.584,.013,.084,.084,.083);
  k.pole([-.050,.728,0],[-.205,.794,-.044],.023,oak);return true;
 }
 return false;
}
