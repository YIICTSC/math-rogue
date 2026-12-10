import {FIELD_TOOL_WAVE_SEVEN} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveSeven(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_SEVEN,id))return false;
 const wood='#a47d5f',dark='#455a69',blue='#779aac',teal='#6b9d93',green='#a9b785',cream='#f4dfb5',red='#c9767e',gold='#d0a677',steel='#a1aeb6',violet='#9e90b0';
 switch(id as keyof typeof FIELD_TOOL_WAVE_SEVEN){
 case 'fieldLanternPatrol':
  k.cyl(dark,[0,.426,.004],.227,.232,.18,16).rotation.x=Math.PI/2;
  k.cyl(cream,[0,.425,.097],.188,.188,.022,16).rotation.x=Math.PI/2;
  k.ring(gold,[0,.425,.123],.188,.015);
  for(let i=0;i<7;i++){
   const a=(i-3)*.6;
   k.orb(i%2?teal:gold,Math.sin(a)*.145,.426+Math.cos(a)*.145,.133,.033,.032,.026);
  }
  k.box(red,.019,.450,.143,.031,.183,.019).rotation.z=-.1;
  k.orb(steel,0,.426,.16,.053,.052,.038);
  k.box(wood,.205,.286,-.022,.16,.077,.102).rotation.z=.59;
  k.ring(dark,[.259,.230,.023],.053,.016);return true;
 case 'fieldRoomGrid':
  k.box(wood,.021,.426,-.013,.590,.555,.076).rotation.z=.07;
  k.box(green,.015,.426,.042,.521,.489,.052).rotation.z=.07;
  for(let i=-2;i<=2;i++){
   k.box(cream,i*.084,.427,.074,.014,.458,.016).rotation.z=.07;
   k.box(cream,.014,.423+i*.076,.075,.492,.015,.014).rotation.z=.07;
  }
  k.box(teal,-.125,.473,.097,.128,.106,.051).rotation.z=.07;
  k.box(teal,.108,.515,.099,.083,.189,.054).rotation.z=.07;
  k.box(gold,.014,.208,.097,.063,.071,.050).rotation.z=.07;
  k.box(dark,.304,.439,.029,.069,.410,.069).rotation.z=.13;return true;
 case 'fieldLabArchive':
  k.box(blue,0,.362,-.021,.492,.595,.124);
  k.box(dark,0,.352,.061,.428,.513,.083);
  k.box(cream,0,.373,.117,.358,.471,.025);
  k.box(blue,-.14,.402,.140,.063,.105,.034);
  for(let i=0;i<3;i++){
   k.box(i===2?violet:i===1?blue:teal,-.045+i*.096,.344+i*.031,.146,.064,.081+i*.059,.036);
   k.box(steel,-.162,.249+i*.103,.153,.032,.021,.021);
  }
  k.box(gold,0,.685,.030,.242,.076,.110);
  k.ring(steel,[-.151,.598,.112],.038,.016);return true;
 case 'fieldCafeOrderPad':
  k.box(red,-.019,.380,-.009,.440,.510,.131).rotation.z=-.18;
  k.box(cream,-.01,.387,.078,.375,.459,.055).rotation.z=-.18;
  k.box(gold,-.055,.617,.100,.208,.069,.067).rotation.z=-.18;
  for(let i=0;i<3;i++){
   k.box(teal,-.115,.446-i*.078,.116,.036,.034,.022).rotation.z=-.18;
   k.box(wood,.028,.435-i*.078,.115,.224,.021,.018).rotation.z=-.18;
  }
  k.cyl(steel,[.199,.268,.116],.062,.056,.055,13).rotation.x=Math.PI/2;
  k.pole([.221,.195,.119],[.259,.137,.112],.026,wood);return true;
 case 'fieldCampStampRoll':
  k.cyl(teal,[0,.368,.022],.172,.176,.422,14).rotation.z=.81;
  k.cyl(cream,[.161,.227,.022],.132,.132,.048,15).rotation.z=.81;
  k.cyl(cream,[-.159,.519,.022],.133,.133,.043,15).rotation.z=.81;
  k.box(wood,.053,.385,.047,.403,.068,.101).rotation.z=-.76;
  for(const [i,tone] of [red,gold,violet,blue].entries()){
   const x=-.137+i*.085,y=.376+i*.042;
   k.cyl(tone,[x,y,.157],.045,.052,.041,10).rotation.x=Math.PI/2;
  }
  k.ring(gold,[.208,.454,.040],.053,.016);
  k.pole([.149,.417,.032],[.216,.465,.035],.017,teal);return true;
 case 'fieldAirPostcardCase':
  k.box(blue,0,.277,-.038,.622,.318,.287);
  k.box(dark,0,.290,.110,.575,.265,.036);
  k.box(gold,.202,.263,.135,.083,.056,.028);
  for(const [i,tone] of [cream,green,violet].entries()){
   const x=-.071+i*.084,y=.467+i*.041,z=-.052+i*.105;
   k.box(tone,x,y,z,.386,.249,.043).rotation.z=-.17+i*.16;
   k.box(red,x+.136,y+.056,z+.030,.053,.050,.015).rotation.z=-.17+i*.16;
   k.box(blue,x-.06,y-.022,z+.030,.136,.029,.013).rotation.z=-.17+i*.16;
  }
  k.pole([-.18,.175,.148],[.177,.175,.148],.011,steel);return true;
 }
}
