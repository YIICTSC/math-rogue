import {FIELD_TOOL_WAVE_FOUR} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';

export function buildFieldToolWaveFour(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_FOUR,id))return false;
 const wood='#92653f',brass='#d6ad63',ivory='#f2e2b6',teal='#4b847e',navy='#435657';
 switch(id as keyof typeof FIELD_TOOL_WAVE_FOUR){
 case 'fieldMailFlag':
  k.box(wood,0,.19,0,.50,.094,.33);
  k.pole([-.14,.222,0],[-.14,.785,0],.031,navy);
  k.orb(brass,-.14,.795,0,.096,.096,.096);
  k.box('#ce5b53',.07,.67,0,.376,.214,.038);
  k.box(ivory,.084,.668,.028,.218,.125,.021);
  k.pole([-.018,.717,.042],[.084,.651,.042],.011,wood);
  k.pole([.084,.651,.042],[.184,.717,.042],.011,wood);return true;
 case 'fieldFestivalDial':
  k.cyl(navy,[0,.465,0],.316,.316,.12,16).rotation.x=Math.PI/2;
  k.cyl(ivory,[0,.465,.071],.275,.275,.032,20).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;k.orb(i%3===0?'#be654d':teal,Math.sin(a)*.228,.465+Math.cos(a)*.228,.096,.037,.046,.02);}
  k.pole([0,.418,.108],[.104,.601,.108],.020,'#ce6d54');
  k.orb(brass,0,.465,.117,.068,.068,.052);
  k.ring(teal,[0,.819,0],.054,.016);return true;
 case 'fieldBloomLens':
  k.cyl('#ad6c54',[0,.26,0],.24,.17,.191,14);
  k.cyl(wood,[0,.365,0],.217,.20,.039,16);
  k.pole([0,.369,0],[0,.630,0],.029,'#5c8f56');
  for(let i=0;i<6;i++){const a=i*Math.PI/3;k.orb('#e892ad',Math.cos(a)*.116,.643+Math.sin(a)*.116,.011,.126,.112,.08);}
  k.cyl('#f1c76f',[0,.642,.056],.072,.072,.023,15).rotation.x=Math.PI/2;
  k.pole([-.024,.62,.076],[.014,.684,.076],.009,navy);return true;
 case 'fieldFruitGauge':
  k.box(wood,0,.484,0,.156,.60,.084).rotation.z=-.37;
  for(let i=0;i<5;i++){const y=.272+i*.091,x=(y-.484)*.388;k.box(ivory,x-.024,y,.051,i%2?.043:.08,.015,.019).rotation.z=-.37;}
  k.ring(brass,[.111,.794,0],.053,.014);
  k.orb('#d76850',-.187,.481,.019,.210,.162,.136);
  k.pole([-.19,.543,.019],[-.174,.61,.019],.017,wood);
  k.orb('#86a859',-.222,.584,.015,.091,.061,.038);return true;
 case 'fieldLibrarySleeve':
  k.box('#536f92',0,.444,0,.526,.41,.112);
  k.box('#b38b6a',.047,.575,.014,.26,.30,.081);
  k.box(ivory,.047,.602,.055,.225,.233,.023);
  k.box('#c97657',.128,.577,.074,.048,.225,.022);
  k.box('#7694b1',0,.413,.082,.511,.32,.07);
  k.box(brass,0,.49,.126,.197,.068,.03);
  k.box(ivory,0,.49,.145,.108,.018,.009);return true;
 case 'fieldBagGauge':
  k.box(teal,0,.45,0,.619,.326,.183);
  k.box(navy,0,.475,.112,.493,.150,.062);
  for(let i=0;i<3;i++){
   const x=(i-1)*.133;
   k.cyl('#9a603f',[x,.477,.147],.048,.048,.036,12).rotation.x=Math.PI/2;
   k.box(ivory,x,.478,.17,.044,.022,.018);
  }
  k.box(brass,0,.633,-.021,.343,.055,.080);
  k.ring(wood,[-.334,.48,0],.045,.016);return true;
 }
 return false;
}
