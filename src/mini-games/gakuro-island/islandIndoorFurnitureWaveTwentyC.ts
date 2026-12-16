import type {IndoorFurnitureWaveTwentyC} from './islandIndoorFurnitureWaveTwentyCData';
export {INDOOR_FURNITURE_WAVE_TWENTY_C,isIndoorFurnitureWaveTwentyC} from './islandIndoorFurnitureWaveTwentyCData';
type P=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly[number,number,number];
export function buildIndoorFurnitureWaveTwentyC(id:IndoorFurnitureWaveTwentyC,b:P,o:P){
 const ash='#c4a27b', cedar='#a16e54', oak='#82614a', bark='#594942', straw='#d6bd86', wool='#dfd2ae', iron='#596367', slate='#819197',
 moss='#78917a', glaze='#839ea1', clay='#a26455', glass='#a2c5c5', orange='#cc8759', berry='#9a6684', fire='#ecc481', dark='#384449';
 const rail=(c:string,[x,y,z]:V,[X,Y,Z]:V,w=.031)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz),p=b(c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,len,w);
  p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/len);return p;
 };
 const frame=(c:string,x:number,y:number,z:number,rx:number,ry:number,n=10,w=.027)=>{
  const pts=Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n),z] as const);
  for(let i=0;i<n;i++)rail(c,pts[i],pts[(i+1)%n],w);
 };
 const feet=(c:string,x:number,z:number,h:number,w=.063)=>{for(const X of [-x,x])for(const Z of [-z,z])b(c,X,h*.5,Z,w,h,w);};
 switch(id){
 case 'farmRootDrawer':
  feet(oak,.276,.156,.081);b(ash,0,.378,0,.625,.605,.386);
  for(let i=0;i<3;i++){const y=.221+i*.158;
   b(cedar,0,y,.210,.531,.127,.057).rotation.x=-.09;
   b(iron,0,y+.024,.247,.124,.022,.016);
   for(const x of [-.192,-.137,.137,.192])o(bark,x,y-.022,.245,.030,.026,.012);
  }
  b(oak,0,.717,.016,.676,.062,.428);return;
 case 'farmDriedHerbRail':
  for(const x of [-.291,.291]){b(ash,x,.419,-.015,.054,.828,.068);b(oak,x,.034,.031,.124,.068,.350);}
  rail(ash,[-.32,.826,.005],[.32,.826,.005],.058);rail(oak,[-.29,.493,-.016],[.29,.493,-.016],.039);
  for(const [x,y,c] of [[-.21,.632,moss],[-.07,.682,straw],[.1,.616,'#9b9c6d'], [.235,.662,moss]] as const){
   rail(straw,[x,.803,.022],[x,y+.074,.042],.018);
   for(const d of [-1,1])o(c,x+d*.031,y,.049,.079,.196,.058).rotation.z=d*.31;
   o(wool,x,y+.073,.049,.065,.034,.064);
  }return;
 case 'farmPreserveWindowCabinet':
  feet(oak,.264,.152,.092);b(ash,0,.446,-.154,.625,.734,.074);b(oak,0,.820,0,.681,.064,.396);
  for(const x of [-.292,.292])b(ash,x,.446,0,.058,.734,.364);
  for(const y of [.173,.375,.579])b(ash,0,y,0,.571,.045,.345);
  for(const [x,y,c] of [[-.17,.242,orange],[.092,.242,berry],[-.105,.465,orange],[.154,.465,moss]] as const){
   o(c,x,y,0,.117,.119,.109);o(iron,x,y+.066,0,.119,.030,.111);
  }
  for(const x of [-.133,.133]){b(glass,x,.465,.189,.258,.592,.022);b(oak,x,.762,.191,.261,.033,.036);o(iron,x*.21,.465,.208,.040,.059,.027);}
  return;
 case 'farmAiringTrugTower':
  for(const x of [-.221,.221]){rail(oak,[x,.052,.173],[x,.879,-.129],.050);rail(oak,[x,.043,-.157],[x,.879,-.129],.035);}
  for(let i=0;i<3;i++){
   const y=.197+i*.243,z=.095-i*.061;
   o(straw,0,y,z,.469-i*.052,.139,.451-i*.046).rotation.x=-.19;
   o(oak,0,y+.060,z,.389-i*.052,.039,.359-i*.04).rotation.x=-.19;
   rail(ash,[-.223,y-.044,z],[.223,y-.044,z],.040);
  }
  b(ash,0,.879,-.122,.540,.051,.086);return;
 case 'farmShovelLockRack':
  b(oak,0,.051,0,.595,.102,.364);b(ash,0,.432,-.148,.559,.772,.049);
  for(const x of [-.236,.236])b(iron,x,.436,-.101,.032,.744,.041);
  b(ash,0,.656,-.048,.555,.072,.168);
  for(const [x,y,z] of [[-.151,.821,.048],[.122,.706,.117]] as const){
   rail(cedar,[x-.025,.241,z],[x,y,z],.034);o(slate,x-.03,.192,z,.142,.205,.039);
   b(iron,x,y,z,.099,.050,.046);b(clay,x,.512,z,.072,.039,.061);
  }return;
 case 'farmHandleBrushBootBay':
  b(ash,0,.057,0,.552,.113,.385);b(iron,0,.117,0,.479,.031,.306);
  for(const x of [-.178,.178]){b(cedar,x,.190,0,.088,.146,.324);
   for(let i=0;i<6;i++)b(dark,x*.74,.192,i*.043-.109,.081,.082,.018).rotation.z=x<0?-.55:.55;
  }
  rail(iron,[.219,.090,-.13],[.256,.681,-.172],.037);rail(iron,[.256,.681,-.172],[.060,.706,-.172],.039);
  b(slate,.070,.720,-.172,.165,.053,.050);return;
 case 'farmPrunerWrapLocker':
  feet(iron,.252,.140,.118);b(oak,0,.405,-.041,.542,.589,.337);
  b(ash,-.15,.393,.144,.237,.526,.055);b(slate,.13,.390,.131,.256,.526,.040);
  for(let i=0;i<5;i++){const x=.026+i*.050,y=.331+i*.031;
   o(wool,x,y,.169,.045,.194,.047).rotation.z=-.18;
   b(orange,x+.015,y+.098,.168,.026,.073,.037).rotation.z=-.18;
  }
  o(iron,-.21,.437,.183,.044,.062,.031);b(ash,0,.721,0,.599,.063,.404);return;
 case 'farmHoseDryingDrum':
  b(slate,0,.051,0,.474,.101,.420);
  for(const x of [-.137,.137]){rail(iron,[x,.066,.113],[x,.629,-.096],.053);rail(iron,[x,.07,-.166],[x,.629,-.096],.033);}
  o(oak,0,.394,-.035,.437,.436,.170);o(moss,0,.394,.049,.339,.337,.141);
  for(const z of [.092,.110,.128])frame(moss,0,.393,z,.155,.153,9,.028);
  rail(iron,[0,.394,.151],[.126,.345,.160],.036);b(orange,.129,.345,.180,.061,.073,.049);return;
 case 'farmBerrySortingBench':
  feet(oak,.272,.154,.431);b(ash,0,.463,0,.647,.070,.411);
  for(const x of [-.184,0,.184]){b(cedar,x,.511,-.028,.140,.035,.301).rotation.x=-.15;for(const X of [x-.066,x+.066])b(ash,X,.540,-.025,.025,.053,.312).rotation.x=-.15;}
  for(const [x,y,z] of [[-.176,.552,.018],[-.193,.537,.066],[.012,.560,-.014],[.199,.555,-.060]] as const)o(berry,x,y,z,.044,.044,.045);
  b(slate,0,.477,.212,.214,.086,.068);return;
 case 'farmMelonPaddedTrestle':
  for(const x of [-.254,.254]){rail(oak,[x,.052,-.168],[x,.484,.010],.053);rail(oak,[x,.052,.173],[x,.484,.010],.053);}
  b(ash,0,.478,0,.621,.068,.451);b(oak,0,.216,0,.547,.055,.088);
  for(const x of [-.177,.177]){
   o(wool,x,.551,-.097,.301,.139,.148);o(wool,x,.551,.097,.301,.139,.148);
   o(moss,x,.644,-.016,.191,.156,.169);b(straw,x,.730,-.019,.025,.030,.026);
  }return;
 case 'farmLeafBatchTray':
  feet(iron,.265,.167,.478);b(slate,0,.515,0,.612,.062,.413);
  for(const [x,y,z,w] of [[-.153,.578,.001,.275],[.138,.625,-.030,.235],[.105,.698,-.102,.175]] as const){
   b(ash,x,y,z,w,.057,.288);
   o(moss,x-.019,y+.051,z,.139,.070,.194).rotation.y=.18;
   o(moss,x+.036,y+.067,z,.092,.048,.199).rotation.y=-.39;
  }
  b(straw,-.154,.630,.118,.133,.024,.028);return;
 case 'farmGrainSieveStation':
  feet(cedar,.281,.170,.519);b(ash,0,.558,0,.661,.080,.420);b(oak,0,.398,.094,.569,.087,.352);
  b(iron,0,.415,.292,.594,.058,.039);
  for(const x of [-.242,.242])b(iron,x,.449,.164,.032,.035,.399);
  for(let i=0;i<8;i++)b(straw,-.208+i*.059,.457,.163,.016,.012,.324);
  o(wool,-.161,.624,-.095,.150,.112,.143);o(orange,.119,.625,-.125,.145,.041,.121);return;
 case 'farmDryApronRest':
  feet(cedar,.198,.140,.377);o(ash,0,.416,0,.461,.112,.403);
  for(const x of [-.171,.171])rail(cedar,[x,.400,-.141],[x,.794,-.164],.048);
  o(oak,0,.783,-.151,.447,.123,.070);
  b(straw,0,.619,-.110,.250,.233,.026).rotation.z=.09;
  b(wool,.001,.484,-.091,.324,.113,.029).rotation.z=.09;
  o(orange,.053,.527,-.068,.097,.061,.022);return;
 case 'farmBootWarmingPipe':
  o(iron,0,.048,0,.434,.092,.409);o(slate,0,.159,-.054,.230,.166,.218);
  rail(iron,[0,.196,-.053],[0,.323,-.053],.071);
  for(const x of [-.129,.129]){
   rail(slate,[0,.296,-.054],[x,.353,.026],.066);
   rail(slate,[x,.353,.026],[x,.573,.116],.066);
   o(fire,x,.583,.122,.070,.028,.069);b(iron,x,.092,.151,.133,.039,.125);
  }return;
 case 'farmTinMilkDropTable':
  b(oak,-.204,.213,-.071,.101,.426,.293);b(ash,-.097,.445,0,.448,.063,.421);b(ash,.218,.415,0,.198,.063,.417).rotation.z=-.29;
  rail(cedar,[-.17,.121,-.098],[.286,.398,-.073],.034);
  o(iron,-.084,.495,.005,.218,.044,.222);o(slate,-.084,.641,.008,.144,.255,.149);
  o(iron,-.084,.779,.007,.114,.047,.114);
  frame(iron,-.084,.788,.002,.084,.064,8,.015);return;
 case 'farmLoftQuiltBench':
  feet(oak,.286,.165,.337);b(ash,0,.366,0,.662,.075,.435);
  o(wool,0,.447,-.007,.637,.122,.391);b(cedar,0,.608,-.184,.670,.290,.056).rotation.x=-.10;
  for(let i=0;i<6;i++)o(i%2?orange:berry,-.232+i*.092,.492,.077,.110,.064,.191);
  b(moss,.180,.603,-.132,.178,.189,.071).rotation.z=-.14;return;
 case 'mountainFreezeBox':
  feet(bark,.257,.164,.077);b(oak,0,.257,0,.611,.359,.434);b(glass,0,.234,.225,.522,.196,.027);
  b(cedar,0,.453,0,.656,.061,.473).rotation.x=.07;
  for(const x of [-.203,.203])b(iron,x,.431,.238,.038,.078,.029);
  o(slate,0,.501,.027,.156,.043,.117);return;
 case 'mountainSaltStoneRack':
  feet(cedar,.264,.167,.525);b(ash,0,.553,0,.614,.069,.411);b(ash,0,.260,0,.561,.054,.393);
  for(const [x,y,z,w] of [[-.156,.617,.027,.208],[.083,.622,.039,.211],[.127,.329,-.038,.291]] as const){
   o(slate,x,y,z,w,.078,w*.84).rotation.z=x*.75;o(iron,x,y+.048,z,.064,.044,.052);
  }return;
 case 'mountainNutVentWall':
  b(oak,0,.058,0,.496,.116,.375);b(ash,0,.415,-.13,.555,.733,.055).rotation.x=-.07;
  for(const [x,y] of [[-.143,.583],[.127,.603],[-.071,.350],[.170,.342]] as const){
   o(straw,x,y,.015,.175,.212,.100).rotation.z=x;
   for(let i=0;i<4;i++)rail(oak,[x-.061,y-.055+i*.033,.074],[x+.059,y-.043+i*.033,.075],.011);
   b(iron,x,y+.103,.003,.027,.046,.066);o(cedar,x-.028,y-.038,.072,.055,.031,.024);
  }return;
 case 'mountainSmokeProofCrock':
  o(straw,0,.126,0,.476,.239,.451);o(clay,0,.309,0,.332,.401,.321);
  o(oak,0,.526,0,.362,.063,.341);o(iron,0,.579,0,.136,.051,.105);
  for(const x of [-.213,.213])o(straw,x,.198,0,.076,.089,.173);
  for(let i=0;i<9;i++){const a=i*2*Math.PI/9;b(cedar,.212*Math.cos(a),.140,.200*Math.sin(a),.036,.123,.025).rotation.y=-a;}
  return;
 case 'mountainAxeGuardMast':
  b(bark,0,.055,0,.423,.109,.365);rail(oak,[0,.070,-.09],[.021,.957,-.091],.086);
  rail(oak,[-.133,.432,-.07],[.172,.437,-.07],.054);rail(oak,[-.145,.714,-.069],[.208,.717,-.069],.067);
  rail(cedar,[-.135,.229,.035],[.155,.817,.042],.049);o(iron,.097,.758,.041,.170,.137,.045).rotation.z=-.47;
  b(clay,.069,.757,.070,.113,.134,.062).rotation.z=-.47;b(straw,.122,.704,.084,.102,.025,.021).rotation.z=-.47;return;
 case 'mountainSnowShoeDock':
  b(bark,0,.062,0,.573,.121,.399);b(cedar,0,.418,-.155,.475,.092,.075);
  for(const x of [-.215,.215])rail(oak,[x,.077,-.099],[x,.657,-.155],.045);
  for(const [x,y] of [[-.135,.419],[.140,.482]] as const){
   frame(ash,x,y,.036,.104,.294,10,.030);
   for(let i=0;i<4;i++)rail(straw,[x-.074,y-.116+i*.077,.039],[x+.074,y-.080+i*.077,.041],.017);
   b(oak,x,y,.061,.107,.052,.034);
  }return;
 case 'mountainPackFrameRail':
  for(const x of [-.246,.246]){b(oak,x,.308,-.082,.067,.611,.058);b(bark,x,.029,-.008,.099,.057,.319);}
  b(ash,0,.622,-.082,.587,.089,.073);b(ash,0,.174,-.081,.544,.061,.079);
  for(const x of [-.147,.149]){
   for(const Dx of [-.071,.071])rail(cedar,[x+Dx,.236,.057],[x+Dx,.546,.047],.030);
   for(const y of [.271,.373,.476])b(ash,x,y,.048,.180,.030,.035);
   for(const Dx of [-.038,.038])o(wool,x+Dx,.411,.086,.047,.234,.036).rotation.z=-Dx*3;
  }return;
 case 'mountainRopeDryHorn':
  o(bark,0,.053,0,.396,.102,.374);b(oak,0,.371,-.03,.081,.631,.086);
  for(const x of [-.211,.211]){
   rail(cedar,[0,.581,-.025],[x,.598,-.025],.054);rail(cedar,[x,.585,-.025],[x,.693,-.025],.054);
   for(const z of [.013,.049])frame(straw,x*.70,.466,z,.075,.163,7,.026);
  }
  b(iron,0,.681,-.024,.099,.059,.102);return;
 case 'mountainMushroomTrimLog':
  for(const x of [-.211,.211])o(bark,x,.131,0,.117,.264,.366);
  o(oak,0,.298,0,.568,.208,.382);b(ash,0,.403,0,.503,.057,.261);
  for(const [x,z,s] of [[-.179,.054,1],[-.043,-.052,.71],[.131,.024,.84]] as const){
   o(wool,x,.467,z,.038*s,.096*s,.039*s);
   o(clay,x,.511,z,.104*s,.058*s,.105*s);
  }
  b(slate,.171,.44,-.086,.156,.020,.045).rotation.y=-.28;return;
 case 'mountainAcornCrackPedestal':
  o(bark,0,.059,0,.391,.112,.368);o(slate,0,.208,0,.345,.246,.334);
  o(iron,0,.371,0,.411,.142,.390);o(dark,0,.446,0,.276,.032,.245);
  for(const [x,z] of [[-.083,.058],[.061,-.051],[-.024,.014]] as const)o(cedar,x,.475,z,.076,.061,.048).rotation.y=x*4;
  rail(ash,[.140,.481,-.068],[.231,.575,.132],.043);o(bark,.242,.583,.156,.109,.078,.078);return;
 case 'mountainSpringWashTrough':
  feet(ash,.281,.157,.376);b(oak,0,.413,0,.632,.069,.403);
  b(glaze,0,.489,-.023,.639,.061,.288).rotation.z=-.13;
  for(const z of [-.168,.122])rail(oak,[-.301,.532,z],[.305,.457,z],.055);
  b(oak,-.299,.537,-.023,.063,.077,.297);b(slate,.314,.454,.025,.067,.041,.127);
  for(const x of [-.131,-.014,.106])o(moss,x,.507-x*.13,-.007,.127,.025,.170).rotation.y=x*5;
  return;
 case 'mountainCiderBagRack':
  feet(bark,.254,.153,.178);b(ash,0,.215,0,.617,.079,.429);
  for(const x of [-.254,.254])b(oak,x,.528,-.033,.056,.657,.061);
  b(cedar,0,.847,-.033,.587,.068,.083);o(wool,-.025,.519,.042,.288,.316,.230);
  rail(straw,[-.022,.669,.042],[0,.822,-.033],.023);b(iron,0,.626,.069,.118,.031,.036);
  o(clay,0,.309,.017,.298,.113,.280);o(orange,.013,.367,.038,.232,.026,.220);return;
 case 'mountainBlanketHoodChair':
  feet(bark,.237,.162,.195);b(cedar,0,.280,0,.548,.170,.400);
  o(wool,0,.393,.018,.454,.112,.347);o(berry,0,.585,-.148,.494,.437,.156);
  for(const x of [-.215,.215]){
   o(berry,x,.646,-.078,.159,.410,.306).rotation.z=x<0?-.24:.24;
   b(ash,x,.425,.045,.085,.052,.325).rotation.y=x*.19;
  }
  o(wool,0,.776,-.061,.438,.138,.284);b(straw,.127,.383,.153,.127,.104,.060);return;
 case 'mountainSlateFeetHearth':
  feet(bark,.263,.151,.121);b(oak,0,.201,0,.621,.158,.410);b(iron,0,.293,0,.578,.038,.356);
  for(let i=0;i<4;i++)b(slate,-.205+i*.136,.369,.028,.111,.126,.274).rotation.x=.18;
  b(ash,0,.271,.216,.575,.046,.046);
  for(const x of [-.143,.143])o(fire,x,.261,.225,.076,.024,.031);return;
 case 'mountainSplitOilLamp':
  b(oak,-.042,.091,0,.329,.182,.291).rotation.z=-.13;
  b(cedar,.135,.163,0,.129,.289,.226).rotation.z=-.24;
  o(iron,-.059,.201,0,.235,.084,.204);o(glass,-.061,.360,0,.167,.251,.171);
  o(fire,-.053,.326,.004,.055,.122,.059);o(iron,-.061,.490,0,.203,.045,.187);
  frame(ash,-.061,.487,-.023,.090,.085,8,.019);return;
 case 'mountainSteamKettleHob':
  feet(iron,.216,.155,.133);b(oak,0,.307,0,.546,.389,.391);b(iron,0,.523,0,.589,.061,.415);
  b(dark,0,.305,.205,.289,.214,.041);o(fire,-.030,.281,.236,.080,.114,.030);o(orange,.040,.270,.237,.056,.091,.028);
  o(slate,0,.639,0,.253,.163,.241);o(iron,0,.721,0,.190,.039,.185);
  rail(iron,[.104,.635,.044],[.191,.709,.021],.058);
  frame(iron,0,.713,-.007,.112,.116,9,.019);return;
 }
}
