import {FIELD_TOOL_WAVE_TWO} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveTwo(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_TWO,id))return false;
 const brass='#c9a25f',cream='#f2daa2',ink='#3b5362',caseWood='#815b3e';
 switch(id as keyof typeof FIELD_TOOL_WAVE_TWO){
 case 'fieldRouteBoard':
  k.box(caseWood,0,.45,0,.66,.56,.105);k.box('#e8d7ab',0,.46,.066,.593,.494,.031);
  k.pole([-.215,.301,.092],[-.215,.481,.092],.018,'#386a85');
  k.pole([-.215,.481,.092],[.041,.481,.092],.018,'#386a85');
  k.pole([.041,.481,.092],[.041,.616,.092],.018,'#386a85');
  k.pole([.041,.616,.092],[.211,.616,.092],.018,'#386a85');
  k.orb('#509565',-.215,.30,.106,.085,.085,.043);k.orb('#c96954',.21,.616,.105,.088,.088,.047);
  for(const x of [-.26,.26])k.box(brass,x,.737,.009,.109,.062,.137);
  return true;
 case 'fieldLevel':
  k.box(ink,0,.43,0,.73,.196,.16);
  for(const x of [-.304,.304])k.box('#dbc661',x,.43,.006,.105,.227,.175);
  k.cyl('#8bc1a5',[0,.433,.082],.064,.064,.386,16).rotation.z=Math.PI/2;
  k.orb('#e8f1ab',-.035,.448,.135,.078,.051,.046);
  for(const x of [-.108,.108])k.box('#417261',x,.433,.142,.014,.081,.01);
  k.box(brass,0,.304,0,.64,.044,.118);
  return true;
 case 'fieldLoupe':
  k.pole([-.295,.18,.016],[-.081,.408,.018],.054,caseWood);
  k.pole([-.182,.30,.017],[-.058,.435,.019],.061,brass);
  k.ring(brass,[.047,.57,.025],.201,.043);
  k.orb('#93c4c4',.047,.57,.028,.326,.326,.069);
  k.pole([-.012,.628,.06],[.098,.665,.06],.012,'#d1e8d3');
  k.ring(cream,[-.33,.158,.021],.042,.017);
  return true;
 case 'fieldCropLedger':
  k.pole([0,.06,0],[0,.74,0],.046,caseWood);
  k.box('#b88954',0,.578,0,.53,.345,.097);k.box('#e4d3a2',0,.572,.055,.461,.29,.027);
  for(const x of [-.12,0,.12])k.box('#839465',x,.569,.073,.012,.153,.013);
  for(const y of [.524,.596])k.box('#839465',0,y,.073,.361,.012,.013);
  k.orb('#5a8758',.09,.655,.087,.10,.046,.021).rotation.z=.5;
  k.orb('#5a8758',.025,.655,.087,.09,.048,.021).rotation.z=-.5;
  k.box('#975c3e',-.123,.558,.08,.048,.053,.018);return true;
 case 'fieldBinoculars':
  for(const x of [-.173,.173]){
   k.cyl(ink,[x,.468,0],.146,.132,.391,16).rotation.x=Math.PI/2;
   k.cyl('#557972',[x,.468,.124],.154,.154,.146,16).rotation.x=Math.PI/2;
   k.ring(brass,[x,.468,.211],.117,.022);k.orb('#82b5ab',x,.468,.209,.208,.208,.046);
   k.cyl('#d2bd83',[x,.468,-.214],.083,.083,.061,14).rotation.x=Math.PI/2;
   k.pole([x,.57,-.08],[x*1.56,.651,-.03],.018,caseWood);
  }
  k.box('#45666a',0,.476,-.083,.137,.109,.191);k.cyl(brass,[0,.539,-.052],.049,.049,.044);
  return true;
 case 'fieldAbacus':
  for(const y of [.21,.671])k.box(caseWood,0,y,0,.68,.063,.121);
  for(const x of [-.318,.318])k.box(caseWood,x,.44,0,.058,.46,.12);
  for(let row=0;row<3;row++){
   const y=.312+row*.126;k.pole([-.294,y,0],[.294,y,0],.012,brass);
   for(let i=0;i<5;i++){const x=-.222+i*.097+(i>=row+2?.058:0);k.orb(['#b16d52','#6d9383','#d7ad63'][row],x,y,.004,.061,.092,.083);}
  }
  return true;
 }
 return false;
}
