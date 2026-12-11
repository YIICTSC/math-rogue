import type {IndoorFurnitureWaveTwentyTwoC} from './islandIndoorFurnitureWaveTwentyTwoCData';
export {INDOOR_FURNITURE_WAVE_TWENTY_TWO_C,isIndoorFurnitureWaveTwentyTwoC} from './islandIndoorFurnitureWaveTwentyTwoCData';
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly[number,number,number];
export function buildIndoorFurnitureWaveTwentyTwoC(id:IndoorFurnitureWaveTwentyTwoC,b:Piece,o:Piece){
 const wood='#bc9871',olive='#899475',linen='#e6d9bf',indigo='#66738c',oak='#7e6055',iron='#546269',paper='#f3e2be',
 mist='#a1b5b8',rose='#b58087',amber='#d1a460',glass='#a3cad1',dark='#48414c',rush='#bcad7c',glow='#f2c779';
 const rod=(c:string,[x,y,z]:V,[X,Y,Z]:V,w=.026)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz),p=b(c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,len,w);
  p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/len);return p;
 };
 const feet=(c:string,x:number,z:number,h:number,w=.052)=>{for(const X of [-x,x])for(const Z of [-z,z])b(c,X,h*.5,Z,w,h,w);};
 const round=(c:string,x:number,y:number,z:number,rx:number,ry:number,n=10,w=.019)=>{
  const p=Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n),z] as const);
  for(let i=0;i<n;i++)rod(c,p[i],p[(i+1)%n],w);
 };
 switch(id){
 case 'washitsuFoldFutonBay':
  b(oak,0,.051,0,.611,.099,.420);for(const x of [-.281,.281]){b(wood,x,.322,-.035,.061,.544,.331);b(oak,x,.339,.139,.051,.485,.058);}
  for(let i=0;i<3;i++)o(i===1?linen:indigo,-.156+i*.157,.312-.044*i,.065,.159,.356,.231).rotation.x=.44;
  b(wood,0,.182,.217,.590,.053,.034);for(const x of [-.107,.107])b(oak,x,.271,-.043,.023,.305,.297);return;
 case 'washitsuFloorCushionStack':
  for(const x of [-.152,.152])b(wood,x,.035,0,.075,.069,.326);
  for(const [x,y,z,c,r] of [[-.017,.110,.0,olive,.13],[.015,.201,-.022,rose,-.14],[-.041,.285,.037,indigo,.08]] as const){
   o(c,x,y,z,.405,.103,.359).rotation.y=r;b(linen,x+.052,y,z+.164,.066,.031,.027).rotation.y=r;
  }b(oak,0,.073,-.139,.334,.032,.042);return;
 case 'washitsuWashiPocketBureau':
  feet(oak,.233,.121,.124);b(oak,0,.435,-.115,.540,.662,.073);b(wood,0,.747,-.017,.591,.051,.338);
  for(const [x,y,w] of [[.0,.192,.471],[-.104,.363,.254],[.135,.358,.146],[-.137,.563,.199],[.122,.579,.203]] as const){
   b(wood,x,y,.0,w,.132,.260);b(paper,x,y,.139,w*.83,.094,.023);o(iron,x,y,.160,.047,.042,.033);
  }return;
 case 'washitsuFloorSeatArch':
  o(oak,0,.058,0,.541,.115,.449);o(olive,0,.138,.028,.475,.097,.378);
  for(let i=0;i<7;i++){const a=Math.PI*.22+i*Math.PI*.093;
   o(wood,.245*Math.cos(a),.194+.338*Math.sin(a),-.183,.135,.190,.074).rotation.z=a-Math.PI*.5;}
  o(linen,0,.351,-.142,.276,.161,.076);return;
 case 'washitsuLowContouredSeat':
  for(const x of [-.176,.176]){b(wood,x,.04,.012,.064,.080,.395);rod(oak,[x,.077,-.141],[x,.611,-.228],.043);}
  b(rush,0,.115,.026,.423,.114,.418);
  for(let i=0;i<7;i++)b(wood,-.145+i*.048,.365,-.179+Math.abs(i-3)*.009,.031,.439,.039).rotation.x=-.24;
  rod(oak,[-.184,.598,-.212],[.184,.598,-.212],.042);return;
 case 'washitsuVentTatamiBench':
  for(const x of [-.228,.228]){b(rush,x,.044,0,.152,.087,.359);b(oak,x,.187,0,.074,.237,.281);}
  for(let i=0;i<6;i++)b(wood,0,.334,-.158+i*.064,.611,.077,.048);
  o(olive,-.137,.408,.014,.228,.081,.264);o(indigo,.138,.403,-.010,.219,.071,.241);return;
 case 'washitsuPaperOverhangLamp':
  b(oak,.067,.059,0,.343,.118,.303);
  rod(wood,[.136,.086,-.078],[.139,.799,-.079],.053);rod(wood,[.139,.799,-.079],[-.17,.799,.058],.039);
  b(paper,-.122,.629,.047,.203,.238,.179);o(glow,-.122,.519,.047,.158,.053,.137);
  for(const x of [-.220,-.028])rod(oak,[x,.512,.124],[x,.742,.123],.018);
  b(iron,.071,.132,.081,.057,.027,.057);return;
 case 'washitsuShiftingLatticeBowl':
  o(iron,0,.062,0,.358,.122,.322);o(wood,0,.164,0,.401,.145,.364);
  o(glow,0,.211,0,.308,.110,.269);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;rod(oak,[.161*Math.cos(a),.174,.139*Math.sin(a)],[.219*Math.cos(a+.19),.356,.167*Math.sin(a+.19)],.027);}
  o(paper,0,.361,0,.336,.060,.288);return;
 case 'washitsuShojiReflector':
  for(const x of [-.163,.163]){b(oak,x,.047,0,.082,.094,.332);rod(wood,[x,.067,.099],[x,.706,-.116],.035);}
  b(paper,0,.498,-.045,.369,.414,.047).rotation.x=-.31;
  for(const x of [-.128,0,.128])b(wood,x,.498,-.021,.026,.413,.022).rotation.x=-.31;
  o(glow,0,.277,.059,.251,.119,.123);
  rod(iron,[-.18,.269,.051],[.18,.269,.051],.023);return;
 case 'washitsuSlideTrayStep':
  b(oak,0,.083,-.051,.536,.164,.397);b(wood,0,.181,-.102,.563,.044,.300);
  b(wood,0,.147,.186,.429,.044,.325);
  for(const x of [-.198,.198])b(oak,x,.173,.199,.041,.049,.300);
  b(olive,0,.180,.209,.357,.014,.239);b(iron,0,.150,.364,.108,.033,.036);o(olive,.003,.196,.233,.132,.036,.099);return;
 case 'washitsuBraidNotebookBox':
  feet(oak,.136,.090,.049);b(wood,0,.115,0,.378,.152,.271);
  b(paper,0,.232,-.007,.394,.079,.293).rotation.x=.16;
  for(let i=0;i<7;i++)rod(indigo,[-.133+i*.042,.233,.146],[-.111+i*.040,.284,.139],.017);
  o(rose,0,.195,.147,.064,.058,.036);o(amber,0,.079,.139,.126,.026,.031);return;
 case 'washitsuTenuguiMeshShelf':
  feet(oak,.234,.130,.362);b(wood,0,.414,0,.543,.071,.335);
  for(const x of [-.261,.261])b(wood,x,.481,-.008,.043,.107,.343);
  for(let i=0;i<9;i++)rod(rush,[-.237+i*.054,.402,.185],[-.209+i*.054,.495,.179],.013);
  for(const [x,z,c] of [[-.137,.014,indigo],[.107,.032,linen]] as const){
   b(c,x,.475,z,.163,.057,.256);b(c,x,.424,z+.133,.152,.120,.042);
  }return;
 case 'washitsuLayeredShojiStand':
  for(const [x,y,z,w,h] of [[-.13,.48,-.051,.334,.842],[.154,.534,.111,.326,.931]] as const){
   b(oak,x,.041,z,w+.014,.079,.212);b(paper,x,y,z,w,h,.042);
   for(const X of [x-w*.47,x+w*.47])b(wood,X,y,z+.024,.035,h+.038,.056);
   for(let i=0;i<4;i++)b(rush,x,y-h*.46+i*h*.305,z+.048,w,.029,.027);
  }return;
 case 'washitsuSplitHaberdasher':
  b(oak,0,.058,0,.461,.117,.340);b(wood,-.106,.157,-.046,.221,.091,.281);
  for(const x of [.036,.109,.172])b(wood,x,.139,.015,.035,.081,.286);
  for(const [x,y,z,c] of [[.049,.169,.079,rose],[.121,.171,-.078,indigo],[.178,.173,.052,olive]] as const)o(c,x,y,z,.062,.042,.100);
  b(iron,-.104,.190,.092,.073,.029,.022);return;
 case 'washitsuMatSweepRail':
  b(wood,0,.052,0,.486,.104,.319);for(const x of [-.190,.191])rod(oak,[x,.077,-.067],[x,.644,-.067],.042);
  b(oak,0,.635,-.067,.455,.060,.085);rod(wood,[-.112,.170,.043],[-.070,.599,.044],.034);
  for(let i=0;i<7;i++)rod(rush,[-.174+i*.020,.071,.057],[-.130+i*.008,.226,.041],.020);
  o(iron,.128,.149,.039,.163,.136,.190).rotation.x=.42;b(iron,.128,.262,.016,.053,.153,.033);return;
 case 'washitsuRoundHobbyChest':
  o(oak,0,.054,0,.429,.107,.379);o(wood,0,.156,0,.463,.158,.396);o(rush,0,.249,0,.453,.060,.387);
  b(oak,-.123,.255,-.152,.050,.072,.050);b(oak,.123,.255,-.152,.050,.072,.050);
  o(indigo,.013,.292,.061,.130,.047,.070);o(linen,.091,.295,-.034,.080,.045,.095);return;
 case 'nordicEverydayTrackBench':
  feet(oak,.257,.141,.115);b(wood,0,.253,0,.624,.280,.383);o(linen,0,.431,0,.600,.092,.358);
  b(mist,-.133,.231,.230,.262,.193,.112);b(indigo,.141,.231,.185,.256,.193,.040);
  for(const x of [-.267,0,.266])rod(iron,[x,.135,.165],[x,.135,.288],.019);
  b(iron,-.133,.233,.295,.091,.026,.026);b(iron,.141,.232,.210,.091,.026,.026);return;
 case 'nordicNestedBagNiches':
  feet(wood,.241,.147,.082);b(oak,0,.361,-.154,.568,.558,.067);
  for(const [x,y,w,h] of [[-.103,.175,.340,.180],[.132,.298,.271,.323],[-.137,.485,.254,.351]] as const){
   b(wood,x,y-h*.5,0,w,.044,.299);
   for(const X of [x-w*.5,x+w*.5])b(wood,X,y,0,.039,h,.309);
   o(indigo,x,y-.024,.049,w*.56,h*.62,.149);o(iron,x,y+h*.25,.044,.092,.058,.066);
  }return;
 case 'nordicGloveTileRack':
  for(const x of [-.216,.216]){b(wood,x,.041,0,.096,.082,.325);rod(wood,[x,.068,.093],[x,.814,-.122],.055);}
  for(const y of [.310,.473,.627,.796])b(wood,0,y,.109-y*.258,.469,.042,.054);
  for(const [x,y,c] of [[-.163,.473,indigo],[.041,.627,rose],[.163,.627,olive],[-.055,.796,mist]] as const){
   o(c,x,y-.105,.166-y*.258,.095,.143,.059).rotation.z=x*.79;
   b(iron,x,y-.019,.158-y*.258,.032,.066,.031);
  }return;
 case 'nordicChargingDrawerDock':
  feet(iron,.229,.135,.134);b(wood,0,.346,0,.553,.426,.344);b(paper,0,.570,0,.582,.057,.392);
  for(const [x,y,w] of [[0,.228,.488],[-.134,.394,.219],[.126,.394,.229]] as const){
   b(mist,x,y,.179,w,.114,.038);b(iron,x,y,.208,.093,.020,.023);
  }
  for(const x of [-.179,-.030,.126])o(dark,x,.599,-.095,.050,.014,.070);
  rod(dark,[.124,.594,-.095],[.176,.628,.037],.016);b(indigo,.176,.624,.073,.091,.035,.099).rotation.y=.26;return;
 case 'nordicSortingCanvasBench':
  feet(oak,.276,.152,.309);b(wood,0,.353,0,.640,.090,.418);
  for(const x of [-.170,0,.170]){
   o(linen,x,.185,.015,.158,.215,.285);o(indigo,x,.316,.015,.131,.042,.240);
   rod(wood,[x-.071,.320,.159],[x+.071,.320,.159],.019);
  }
  o(olive,.170,.425,-.061,.215,.064,.221);return;
 case 'nordicFaceMirrorPedestal':
  o(wood,0,.055,0,.338,.110,.283);rod(iron,[.051,.101,.005],[-.031,.587,-.081],.044);
  o(wood,-.038,.661,-.081,.348,.334,.056).rotation.x=-.28;
  o(glass,-.038,.669,-.053,.295,.282,.024).rotation.x=-.28;
  o(rose,.053,.200,.106,.260,.049,.199);rod(wood,[.054,.096,.074],[.054,.184,.106],.049);
  o(olive,.089,.232,.116,.056,.026,.062);return;
 case 'nordicDoorParcelLift':
  for(const x of [-.235,.235]){
   b(oak,x,.050,.017,.078,.102,.385);
   rod(wood,[x,.079,-.140],[x,.459,.107],.047);rod(wood,[x,.081,.160],[x,.459,-.127],.047);
  }
  b(mist,0,.482,0,.575,.073,.414);b(wood,0,.548,-.177,.558,.074,.045);
  for(const [x,y,z,c] of [[-.122,.555,.027,linen],[.143,.574,-.034,amber]] as const)b(c,x,y,z,.169,.082,.181).rotation.y=x;
  b(iron,0,.298,.169,.461,.029,.032);return;
 case 'nordicEveningTiltSpot':
  o(iron,0,.045,0,.378,.091,.305);
  rod(wood,[0,.062,.035],[.035,.493,-.083],.054);rod(wood,[.035,.493,-.083],[-.159,.788,.018],.049);
  o(iron,.039,.492,-.071,.088,.084,.067);o(mist,-.173,.801,.040,.199,.189,.194).rotation.x=.51;
  o(paper,-.173,.779,.126,.139,.119,.046).rotation.x=.35;
  b(amber,.095,.097,.084,.079,.023,.044);return;
 case 'nordicBowlTwinGlobeLamp':
  o(oak,0,.045,0,.302,.089,.284);rod(iron,[0,.079,0],[-.021,.343,0],.052);
  o(mist,0,.367,0,.414,.132,.361);
  o(glow,-.085,.468,.028,.167,.172,.153);o(paper,.090,.525,-.022,.199,.206,.188);
  o(wood,.093,.640,-.027,.079,.055,.086);o(iron,.092,.081,.058,.025,.024,.041);return;
 case 'nordicSlimSplitMoon':
  b(iron,0,.04,0,.342,.081,.272);rod(wood,[0,.068,-.028],[0,.885,-.028],.035);
  round(mist,0,.696,0,.197,.196,12,.039);
  o(paper,-.018,.749,.026,.274,.140,.053).rotation.z=.21;
  o(glow,.052,.625,.035,.204,.097,.064).rotation.z=-.32;
  o(amber,.084,.105,.049,.071,.024,.071);return;
 case 'nordicLidHangRack':
  for(const x of [-.151,.151])b(wood,x,.049,0,.103,.098,.369);
  for(const [z,h] of [[-.106,.467],[.040,.365],[.168,.272]] as const){
   for(const x of [-.148,.148])rod(iron,[x,.068,z],[x,.093,z],.037);
   rod(iron,[-.144,.085,z],[-.144,h,z],.028);rod(iron,[.144,.085,z],[.144,h,z],.028);
   rod(iron,[-.144,h,z],[.144,h,z],.026);
   o(h>.4?olive:mist,0,h*.62,z,.241,h*.518,.046);o(amber,0,h*.69,z+.032,.049,.063,.036);
  }return;
 case 'nordicThinWoolSortTower':
  feet(wood,.166,.12,.100);b(iron,0,.533,-.120,.443,.856,.070);
  for(const x of [-.21,.21])rod(wood,[x,.069,.104],[x,1.003,-.083],.046);
  for(let i=0;i<5;i++){
   const y=.210+i*.154,z=.055-i*.016;
   b(wood,0,y,z,.402,.038,.290);
   o([linen,rose,olive,indigo,mist][i],-.024+i*.009,y+.044,z+.017,.289-i*.024,.048,.222);
   b(paper,.147,y+.028,z+.125,.057,.037,.019);
  }return;
 case 'nordicStepUpLowSeat':
  for(const x of [-.230,.230]){b(wood,x,.113,.073,.077,.224,.367);b(wood,x,.232,-.068,.079,.401,.249);}
  b(oak,0,.099,0,.504,.060,.377);b(mist,0,.198,.132,.496,.068,.252);o(linen,0,.254,.132,.469,.063,.238);
  b(wood,0,.409,-.091,.554,.063,.276);o(olive,0,.470,-.092,.503,.094,.247);return;
 case 'nordicCarryLoopFootSeat':
  o(wood,0,.048,0,.340,.094,.292);o(indigo,0,.182,0,.440,.247,.385);o(mist,0,.299,0,.423,.102,.362);
  round(wood,.046,.274,.145,.104,.081,9,.033);b(dark,.046,.197,.143,.218,.041,.039);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;o(olive,.175*Math.cos(a),.316,.146*Math.sin(a),.066,.031,.069).rotation.y=a;}
  return;
 case 'nordicSweaterFoldFence':
  b(wood,0,.06,0,.532,.120,.351);
  for(const [x,h,a] of [[-.155,.392,.33],[0,.437,-.20],[.161,.351,.234]] as const){
   b(wood,x,h*.5+.098,-.054,.049,h,.273).rotation.y=a;
   b(iron,x,.133,.024,.069,.050,.071).rotation.y=a;
   b(linen,x+.061,h*.61+.096,-.009,.104,.137,.143).rotation.y=a;
  }
  b(oak,0,.089,.172,.535,.051,.035);return;
 case 'nordicEntryModularSweepCubby':
  feet(iron,.204,.120,.090);b(wood,0,.346,-.067,.501,.524,.273);
  b(olive,-.109,.339,.080,.219,.471,.074);b(iron,.107,.343,.074,.216,.455,.044);
  rod(wood,[.105,.177,.134],[.124,.535,.123],.034);
  o(paper,.103,.145,.131,.083,.118,.108);b(mist,.173,.246,.116,.094,.128,.089).rotation.x=.34;
  b(wood,0,.627,-.044,.550,.059,.327);o(iron,-.11,.379,.132,.041,.043,.027);return;
 }
}
