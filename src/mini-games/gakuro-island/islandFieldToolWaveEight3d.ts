import {FIELD_TOOL_WAVE_EIGHT} from './islandFieldToolCatalog';
import type {IslandItemShapeKit} from './islandItemModel3d';
export function buildFieldToolWaveEight(k:IslandItemShapeKit,id:string):boolean{
 if(!Object.hasOwn(FIELD_TOOL_WAVE_EIGHT,id))return false;
 const wood='#ac825f',ink='#455467',teal='#68978c',cream='#ecd7b0',blue='#7497ad',red='#bb747b',gold='#cda971',steel='#acb8ba',green='#a1ae7c';
 switch(id as keyof typeof FIELD_TOOL_WAVE_EIGHT){
 case 'fieldGardenBasket':
  k.box(wood,0,.292,.008,.509,.295,.341);k.box(cream,0,.441,.012,.534,.077,.367);
  for(let i=-2;i<=2;i++)k.box(gold,i*.088,.302,.182,.052,.201,.020);
  k.ring(teal,[.091,.496,.004],.121,.026);
  k.pole([-.154,.300,.216],[-.232,.529,.216],.029,steel);k.pole([-.117,.295,.216],[-.063,.532,.216],.026,steel);
  k.orb(red,-.137,.356,.226,.060,.055,.053);return true;
 case 'fieldLampKey':
  k.ring(gold,[-.104,.548,.020],.128,.030);k.pole([-.045,.469,.020],[.176,.264,.020],.048,gold);
  k.box(gold,.184,.283,.021,.091,.053,.055).rotation.z=-.71;k.box(gold,.147,.334,.021,.088,.041,.055).rotation.z=-.71;
  k.orb(teal,-.183,.575,.120,.072,.076,.044);k.ring(steel,[-.209,.621,.080],.062,.018);
  k.box(wood,.098,.375,.040,.048,.083,.042).rotation.z=.67;return true;
 case 'fieldSalePurse':
  k.orb(red,0,.357,.019,.263,.196,.134);k.box(wood,0,.465,.016,.443,.073,.216);k.box(cream,0,.494,.065,.381,.063,.121);
  k.orb(gold,-.051,.524,.093,.062,.056,.049);k.orb(gold,.061,.524,.093,.063,.056,.049);
  for(let i=0;i<3;i++)k.cyl(i===2?gold:wood,[.244,.188+i*.036,.106],.070,.071,.033,14);
  k.box(teal,-.084,.328,.155,.118,.052,.021).rotation.z=.2;return true;
 case 'fieldReturnPeg':
  k.pole([.032,.113,.020],[-.012,.725,.020],.040,wood);k.cyl(steel,[.027,.156,.019],.056,.051,.066,12).rotation.z=.07;
  k.box(blue,.047,.593,.058,.358,.194,.051).rotation.z=-.04;
  k.box(cream,-.009,.594,.090,.137,.028,.020);k.box(cream,.068,.609,.093,.072,.025,.024).rotation.z=-.59;
  k.box(cream,.068,.578,.093,.072,.025,.024).rotation.z=.59;
  k.orb(red,-.016,.724,.021,.072,.071,.052);k.ring(gold,[.182,.548,.041],.042,.016);return true;
 case 'fieldSitePegs':
  for(const [i,tone] of [red,cream,teal].entries()){
   const x=(i-1)*.151,y=.508-i*.062;
   k.pole([x-.082,.134,.026],[x+.050,y,.026],.031,wood);k.box(tone,x+.065,y-.022,.022,.112,.091,.076).rotation.z=-.21;
  }
  for(let i=0;i<4;i++)k.pole([-.240,.285+i*.031,.071],[.208,.371+i*.025,.071],.017,gold);
  k.box(steel,-.153,.153,.086,.089,.032,.044).rotation.z=-.57;return true;
 case 'fieldSeedWallet':
  k.orb(cream,0,.316,.015,.239,.191,.157);k.box(wood,0,.453,.004,.391,.059,.241);
  k.box(green,0,.475,.075,.243,.078,.142);k.box(teal,0,.361,.161,.185,.091,.024);
  for(const [i,tone] of [gold,teal,red].entries())k.orb(tone,(i-1)*.073,.366,.178,.054,.060,.021);
  k.pole([-.148,.465,.039],[-.211,.568,.039],.020,gold);k.ring(blue,[.157,.554,.029],.074,.019);return true;
 case 'fieldMealBand':
  k.box(wood,0,.318,.001,.513,.244,.331);k.box(cream,0,.432,.008,.520,.089,.348);
  k.box(red,.022,.440,.016,.118,.105,.360);k.box(red,.022,.328,.180,.116,.218,.029);
  k.box(teal,.022,.325,.208,.157,.081,.041);k.box(gold,.022,.324,.235,.066,.047,.024);
  k.pole([-.175,.485,-.117],[-.163,.495,.127],.015,wood);k.pole([-.140,.487,-.117],[-.129,.494,.127],.014,wood);return true;
 case 'fieldPavingRoller':
  k.cyl(red,[.002,.566,-.007],.094,.094,.376,14).rotation.z=Math.PI/2;
  k.cyl(cream,[-.183,.567,-.008],.080,.080,.062,12).rotation.z=Math.PI/2;k.cyl(cream,[.189,.567,-.008],.080,.080,.063,12).rotation.z=Math.PI/2;
  k.pole([.226,.566,-.006],[.227,.440,-.006],.023,steel);k.pole([.227,.440,-.006],[.020,.385,.044],.026,steel);
  k.pole([.020,.385,.044],[-.028,.161,.098],.043,teal);k.ring(gold,[-.028,.153,.099],.055,.019);
  k.box(cream,-.010,.264,.124,.062,.090,.018).rotation.z=-.16;return true;
 case 'fieldShoreRope':
  for(let i=0;i<4;i++)k.ring(wood,[.016,.372+i*.005,.018+i*.048],.202-i*.025,.024);
  k.pole([-.136,.228,.080],[-.157,.166,.135],.025,wood);k.pole([-.157,.166,.135],[-.235,.158,.101],.024,wood);
  k.orb(gold,-.235,.164,.1,.068,.058,.043);k.orb(teal,.142,.477,.166,.066,.067,.053);
  k.pole([.139,.362,.172],[.142,.467,.166],.022,steel);k.box(blue,-.015,.577,.089,.089,.055,.040);return true;
 }
}
