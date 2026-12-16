import type {IndoorFurnitureWaveTwentyThreeC} from './islandIndoorFurnitureWaveTwentyThreeCData';
export {INDOOR_FURNITURE_WAVE_TWENTY_THREE_C,isIndoorFurnitureWaveTwentyThreeC} from './islandIndoorFurnitureWaveTwentyThreeCData';
type P=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly[number,number,number];
export function buildIndoorFurnitureWaveTwentyThreeC(id:IndoorFurnitureWaveTwentyThreeC,b:P,o:P){
 const oak='#896955', ash='#c3a484', paper='#e8dbbf', green='#77947b', aqua='#9dc7bb', clear='#9cc3c8', teal='#637e82', metal='#687476',
 black='#41454a', orange='#c68d60', red='#a55652', brass='#c2a275', lemon='#e4c985', blue='#7389a8', pink='#b88287';
 const rod=(c:string,[x,y,z]:V,[X,Y,Z]:V,w=.027)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,L=Math.hypot(dx,dy,dz),p=b(c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,L,w);
  p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/L);return p;
 };
 const ring=(c:string,[x,y,z]:V,rx:number,ry:number,n=10,w=.025,flat=false)=>{
  const p=Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+(flat?0:ry*Math.sin(i*2*Math.PI/n)),z+(flat?ry*Math.sin(i*2*Math.PI/n):0)] as const);
  for(let i=0;i<n;i++)rod(c,p[i],p[(i+1)%n],w);
 };
 const feet=(c:string,x:number,z:number,h:number,w=.054)=>{for(const X of [-x,x])for(const Z of [-z,z])b(c,X,h*.5,Z,w,h,w);};
 switch(id){
 case 'dinerAwaitOrderRail':
  b(oak,0,.059,0,.566,.118,.233);b(metal,0,.161,-.040,.505,.082,.056);b(orange,0,.102,.100,.486,.036,.029);
  for(let i=0;i<4;i++){const x=i*.106-.157,y=.241+(i%2)*.025;
   b(paper,x,y,-.031,.082,.157,.020).rotation.z=.13*(i-1);
   o(black,x,.166,-.002,.043,.043,.027);b(teal,x,y+.025,-.018,.054,.010,.009);
  }return;
 case 'dinerWaterCarafeIsland':
  feet(oak,.251,.143,.446);b(ash,0,.501,0,.581,.094,.399);b(teal,0,.246,0,.511,.055,.304);
  o(clear,-.123,.653,-.023,.170,.208,.167);o(teal,-.123,.764,-.024,.123,.039,.113);
  rod(clear,[-.197,.627,-.018],[-.222,.725,-.016],.040);
  for(const x of [.059,.152,.222])o(clear,x,.593,.070,.061,.095,.060);
  b(paper,.140,.554,.048,.244,.023,.182);return;
 case 'dinerCounterFootLoopSeat':
  o(metal,0,.050,0,.319,.095,.305);rod(metal,[0,.075,0],[0,.533,.008],.062);
  ring(metal,[0,.249,.050],.166,.135,10,.028,true);
  b(black,0,.249,.022,.283,.023,.031);o(oak,0,.558,0,.369,.072,.361);o(red,0,.614,0,.387,.094,.376);return;
 case 'dinerCornerTwoPersonBooth':
  b(oak,0,.150,0,.615,.295,.515);
  b(red,0,.330,-.126,.609,.095,.258);b(red,-.178,.334,.091,.251,.103,.370);
  b(oak,0,.565,-.239,.621,.466,.069);b(red,0,.559,-.192,.576,.386,.064);
  b(oak,-.268,.553,.038,.068,.431,.402);b(red,-.222,.558,.037,.063,.384,.375);
  for(const x of [-.146,.015,.170])b(paper,x,.565,-.151,.015,.299,.018);
  o(orange,-.176,.414,-.141,.106,.076,.113);return;
 case 'dinerUsedTrayReturn':
  feet(metal,.248,.148,.374);b(teal,0,.432,0,.579,.103,.403);
  for(const x of [-.263,.263])b(ash,x,.623,-.039,.060,.375,.317);
  b(ash,0,.802,-.047,.593,.059,.324);b(black,0,.657,-.191,.546,.210,.047);
  for(let i=0;i<3;i++)b([red,teal,orange][i],-.037+i*.031,.520+i*.023,.042,.372-i*.024,.027,.245).rotation.y=.11*i;
  b(paper,0,.828,.059,.227,.044,.097);return;
 case 'dinerCounterCondimentCaddy':
  b(oak,0,.066,0,.359,.126,.266);
  for(const x of [-.139,.139])rod(metal,[x,.089,-.012],[x,.353,-.012],.029);
  rod(metal,[-.139,.353,-.012],[.139,.353,-.012],.036);
  for(const [x,y,c] of [[-.094,.185,red],[0,.208,orange],[.093,.163,black]] as const){
   o(c,x,y,.019,.079,.150,.074);o(paper,x,y+.075,.022,.051,.045,.047);
  }b(ash,0,.106,.116,.350,.041,.051);return;
 case 'dinerLunchAFrameMenu':
  for(const x of [-.226,.226])for(const s of [-1,1])rod(oak,[x,.048,s*.187],[x,.756,0],.055);
  b(black,0,.441,.095,.444,.531,.044).rotation.x=-.26;
  b(ash,0,.744,0,.515,.071,.059);
  for(const [x,y,z,w] of [[-.032,.586,.077,.256],[.030,.480,.102,.291],[-.038,.364,.132,.214]] as const){
   o(paper,x,y,z,w,.024,.022);o(lemon,.147,y+.022,z,.061,.034,.022);
  }return;
 case 'dinerGlassPieKeeper':
  b(oak,0,.068,0,.562,.137,.395);b(ash,0,.143,0,.579,.028,.411);
  b(clear,0,.356,-.183,.527,.402,.035);b(clear,0,.542,0,.537,.033,.379);
  for(const x of [-.255,.255])b(clear,x,.345,0,.032,.378,.358);
  o(paper,-.091,.172,0,.260,.034,.251);o(orange,-.093,.218,0,.212,.056,.205);
  for(const d of [-1,1])b(lemon,-.093,.253,0,.185,.012,.015).rotation.y=d*.58;
  b(metal,.219,.369,.198,.030,.105,.024);return;
 case 'dinerCounterBellBlock':
  feet(oak,.114,.087,.041,.041);b(ash,0,.066,0,.308,.131,.253);
  o(black,0,.146,0,.205,.029,.197);o(brass,0,.204,0,.182,.096,.181);
  b(metal,0,.267,0,.026,.058,.026);o(black,0,.294,0,.056,.021,.058);return;
 case 'dinerKidBoosterPerch':
  feet(ash,.195,.126,.212);b(oak,0,.247,.006,.469,.083,.344);
  o(red,0,.333,.033,.398,.115,.271);b(ash,0,.484,-.141,.449,.325,.072).rotation.x=-.16;
  for(const x of [-.192,.192]){rod(ash,[x,.275,.120],[x,.457,.081],.036);b(red,x,.461,0,.070,.056,.242);}
  b(teal,0,.399,.187,.221,.043,.041);return;
 case 'dinerUmbrellaClipTrolley':
  b(metal,0,.091,0,.485,.081,.347);
  for(const x of [-.191,.191])for(const z of [-.133,.133])o(black,x,.045,z,.065,.071,.071);
  for(const x of [-.194,.193])rod(metal,[x,.130,-.101],[x,.683,-.101],.042);
  b(ash,0,.665,-.069,.443,.068,.106);
  for(const x of [-.146,-.046,.058,.138])o(orange,x,.635,-.004,.051,.058,.063);
  rod(teal,[-.037,.136,.101],[-.073,.607,.009],.023);o(teal,-.037,.239,.088,.087,.166,.074);return;
 case 'dinerChalkBillDivider':
  b(oak,0,.062,0,.450,.123,.256);b(black,0,.337,-.063,.405,.463,.050).rotation.x=-.14;
  for(const x of [-.161,0,.161])b(ash,x,.156,.111,.027,.156,.097);
  for(const [x,y,z] of [[-.091,.257,.112],[.083,.241,.116],[-.017,.421,-.017]] as const){
   b(paper,x,y,z,.101,.109,.021).rotation.x=-.12;b(teal,x,y+.031,z+.014,.055,.010,.010);
  }b(ash,0,.576,-.091,.431,.037,.063);return;
 case 'postalWindowStepCounter':
  b(oak,0,.356,0,.675,.710,.437);b(red,-.160,.434,.223,.291,.474,.045);
  b(ash,-.171,.745,0,.356,.080,.467);b(ash,.181,.564,.014,.322,.071,.445);
  rod(brass,[-.300,.764,-.179],[-.300,1.048,-.182],.045);rod(brass,[.064,.753,-.177],[.064,1.048,-.182],.045);
  b(clear,-.120,.913,-.181,.361,.267,.032);b(paper,.158,.611,.098,.162,.024,.136);o(brass,.144,.632,.088,.081,.031,.073);return;
 case 'postalSidewaysDispatchSlots':
  feet(oak,.251,.135,.107);b(teal,0,.533,-.135,.607,.835,.065);
  for(const x of [-.282,.282])b(ash,x,.544,0,.051,.880,.307);
  for(let i=0;i<5;i++){
   const y=.204+i*.140;b(ash,0,y,0,.567,.036,.297);
   b(red,0,y+.037,.143,.563,.036,.031);
   b(paper,i%2?.13:-.11,y+.042,.029,.214,.019,.236).rotation.y=(i-2)*.13;
  }b(oak,0,.984,-.018,.643,.047,.346);return;
 case 'postalParcelFootScale':
  b(metal,0,.052,0,.475,.104,.383);b(teal,0,.121,.034,.415,.054,.321);
  for(let i=0;i<6;i++)b(black,-.165+i*.066,.151,.034,.024,.015,.260);
  rod(metal,[.151,.097,-.139],[.148,.506,-.130],.061);o(paper,.146,.539,-.108,.178,.123,.107);
  b(black,.146,.546,-.050,.103,.042,.023);o(red,.180,.481,-.051,.028,.029,.021);return;
 case 'postalStampMoistenPad':
  feet(oak,.102,.063,.045,.036);b(red,0,.069,0,.301,.135,.217);
  o(paper,-.041,.146,.016,.160,.049,.121);o(clear,-.058,.177,.011,.108,.045,.085);
  rod(brass,[.087,.103,-.045],[.121,.240,-.001],.038);o(paper,.138,.244,-.005,.072,.036,.068);
  return;
 case 'postalEnvelopeRoundingCorners':
  o(oak,0,.051,0,.466,.102,.307);o(red,0,.183,0,.435,.224,.291);
  b(paper,0,.253,.026,.298,.057,.182);b(paper,-.034,.305,-.018,.251,.024,.156).rotation.z=.23;
  for(const x of [-.176,.176])o(brass,x,.146,.121,.070,.088,.049);
  b(ash,0,.319,-.122,.279,.056,.079);return;
 case 'postalRegisteredSlipPerch':
  for(const x of [-.169,.169]){b(oak,x,.035,0,.083,.070,.299);rod(oak,[x,.047,.097],[x,.681,-.092],.044);}
  b(ash,0,.714,-.028,.466,.080,.322).rotation.x=-.37;
  b(paper,-.074,.767,.025,.188,.018,.195).rotation.x=-.37;
  for(let i=0;i<4;i++)b(blue,-.080,.810-i*.024,-.055+i*.059,.108,.009,.016);
  rod(black,[.117,.778,-.041],[.154,.716,.114],.018);return;
 case 'postalClothRouteSatchel':
  o(oak,0,.044,0,.342,.088,.307);rod(ash,[0,.067,0],[.035,.743,-.037],.041);
  rod(brass,[.035,.726,-.036],[-.133,.726,.003],.032);
  ring(oak,[-.058,.551,.015],.119,.170,11,.032);
  o(red,-.053,.349,.026,.324,.239,.164);b(ash,-.053,.416,.104,.274,.101,.040);
  b(brass,-.055,.364,.132,.061,.072,.018);return;
 case 'postalTieRollParcelBench':
  feet(oak,.247,.160,.465);b(ash,0,.510,0,.581,.084,.411);
  b(red,0,.290,-.001,.515,.052,.290);b(paper,-.093,.621,.012,.247,.145,.271);
  b(brass,-.093,.697,.012,.035,.018,.271);b(brass,-.093,.698,.013,.247,.016,.029);
  for(const x of [.151,.255])b(metal,x,.577,.026,.039,.092,.082);
  o(orange,.202,.604,.026,.127,.091,.087);rod(orange,[.199,.605,.069],[.155,.566,.180],.012);return;
 case 'postalCollectToteUpright':
  for(const x of [-.206,.206]){b(metal,x,.047,.011,.074,.094,.384);rod(metal,[x,.096,-.093],[x,.635,-.085],.044);}
  b(metal,0,.642,-.084,.443,.042,.056);b(oak,0,.114,0,.420,.048,.372);
  o(red,0,.284,.077,.322,.382,.280);o(red,0,.472,.050,.202,.097,.155);
  ring(orange,[0,.522,.039],.088,.067,8,.017);b(paper,.016,.328,.221,.135,.081,.020);return;
 case 'postalIslandDateWheel':
  b(oak,0,.064,0,.421,.126,.310);b(ash,-.125,.152,-.008,.107,.132,.223);
  b(ash,.125,.152,-.008,.107,.132,.223);rod(metal,[-.154,.248,0],[.154,.248,0],.052);
  for(const x of [-.080,-.025,.032,.089])o(red,x,.248,0,.049,.114,.113);
  o(black,.174,.250,0,.064,.068,.068);o(teal,.005,.145,.112,.133,.037,.065);return;
 case 'postalRedCornerPostingBox':
  o(oak,0,.043,0,.345,.087,.316);b(red,0,.292,0,.220,.483,.210);
  o(red,0,.617,0,.393,.384,.316);o(red,0,.762,0,.414,.137,.343);
  b(black,0,.674,.155,.279,.054,.024);b(red,0,.719,.151,.302,.045,.066);
  b(paper,0,.585,.153,.147,.082,.022);b(brass,.061,.438,.107,.033,.042,.029);return;
 case 'postalWaitingNumberFan':
  o(oak,0,.049,0,.306,.097,.292);rod(metal,[0,.091,0],[0,.631,0],.046);
  for(let i=0;i<6;i++){
   const a=(i-2.5)*.24,x=.153*Math.sin(a),y=.641+.124*Math.cos(a);
   b(ash,x,y,0,.078,.183,.069).rotation.z=-a;
   b(paper,x,y+.045,.043,.054,.083,.019).rotation.z=-a;
   o(red,x,y+.048,.055,.024,.024,.011);
  }o(metal,0,.643,.001,.104,.063,.101);return;
 case 'greenRestVineBench':
  feet(oak,.256,.155,.254);b(ash,0,.295,0,.610,.082,.364);
  for(const x of [-.271,.271]){rod(metal,[x,.195,-.145],[x,.911,-.144],.038);rod(green,[x,.495,-.117],[x*.86,.902,-.111],.033);}
  b(ash,0,.917,-.134,.583,.054,.111);b(ash,0,.413,-.151,.511,.097,.047);
  for(let i=0;i<7;i++)o(green,-.215+i*.071,.893-(i%3)*.033,-.066,.100,.096,.052).rotation.z=(i%2?.47:-.54);
  return;
 case 'greenRestHandRinseSpout':
  feet(metal,.191,.127,.393);b(ash,0,.425,0,.477,.076,.367);
  o(aqua,0,.491,0,.359,.101,.289);o(clear,0,.541,.009,.285,.022,.209);
  rod(metal,[.097,.431,-.123],[.097,.736,-.123],.037);
  rod(metal,[.097,.736,-.123],[.054,.739,-.029],.040);o(metal,.054,.719,-.028,.058,.058,.048);
  o(brass,-.106,.491,-.111,.080,.057,.063);return;
 case 'greenRestSoilClogStep':
  b(oak,0,.049,0,.568,.097,.407);b(green,0,.107,-.014,.487,.041,.338);
  for(let i=0;i<11;i++){const x=-.213+i*.043;o([teal,metal,ash][i%3],x,.134,-.151+(i%2)*.036,.059,.033,.061);}
  for(const x of [-.119,.125]){
   o(black,x,.150,.061,.166,.054,.202).rotation.y=x;
   o(green,x,.187,.018,.143,.084,.099).rotation.y=x;
  }return;
 case 'greenRestSeedExchangePocket':
  feet(ash,.211,.119,.110);b(ash,0,.401,-.131,.541,.574,.046);
  for(const [x,y,z] of [[-.138,.254,.064],[.136,.269,.057],[-.092,.449,.011],[.123,.506,-.023]] as const){
   b(green,x,y,z,.167,.119,.164).rotation.x=.10;
   b(paper,x,y+.034,z-.025,.112,.133,.028).rotation.z=x;
  }o(metal,0,.739,-.076,.326,.088,.079);return;
 case 'greenRestShadeLeafSling':
  for(const x of [-.246,.246]){b(ash,x,.052,0,.102,.103,.458);rod(metal,[x,.099,-.141],[x,.893,-.135],.048);}
  rod(metal,[-.246,.887,-.133],[.246,.887,-.133],.044);
  for(const x of [-.196,.196])rod(ash,[x,.883,-.115],[x*.75,.478,.092],.022);
  o(blue,0,.437,.065,.416,.160,.369);o(green,0,.536,-.074,.358,.218,.082).rotation.x=-.35;
  o(aqua,0,.907,-.060,.392,.105,.214).rotation.z=.21;return;
 case 'greenRestMistGlassLantern':
  o(ash,0,.052,0,.364,.103,.334);o(teal,0,.125,0,.309,.064,.290);
  o(clear,0,.310,0,.270,.319,.268);o(lemon,0,.268,.001,.105,.213,.101);
  o(metal,0,.472,0,.308,.057,.291);ring(metal,[0,.532,-.001],.087,.071,8,.021);
  for(const [x,y,z] of [[-.076,.276,.109],[.038,.351,.122],[.091,.245,.088]] as const)o(aqua,x,y,z,.031,.050,.023);
  return;
 case 'greenRestReadingCanopy':
  feet(ash,.250,.150,.278);b(ash,0,.313,0,.592,.075,.400);o(green,0,.392,.015,.538,.094,.346);
  for(const x of [-.260,.260])rod(ash,[x,.324,-.161],[x,.947,-.195],.041);
  for(let i=0;i<5;i++)o(i%2?green:aqua,-.204+i*.102,.971,-.046,.124,.069,.380).rotation.x=-.31;
  for(const x of [-.255,.255])rod(ash,[x,.924,-.178],[x,.888,.150],.034);
  b(ash,0,.502,-.170,.483,.137,.050);return;
 case 'greenRestThermoRail':
  o(oak,0,.062,0,.403,.124,.307);rod(green,[0,.092,-.036],[0,1.045,-.034],.055);
  b(ash,0,.802,-.005,.161,.384,.061);b(paper,0,.802,.029,.128,.342,.025);
  o(red,0,.672,.052,.050,.058,.031);b(red,0,.776,.052,.022,.204,.016);
  for(let i=0;i<6;i++)b(teal,.044,.698+i*.037,.049,.034,.008,.012);
  o(ash,0,1.053,-.033,.102,.047,.088);return;
 case 'greenRestWateringRoseHooks':
  for(const x of [-.201,.201]){b(ash,x,.043,0,.076,.083,.381);b(teal,x,.392,-.092,.053,.762,.057);}
  b(ash,0,.761,-.092,.489,.048,.078);
  for(const [x,y,z] of [[-.145,.603,-.004],[.029,.549,.015],[.144,.638,-.022]] as const){
   rod(metal,[x,.748,-.078],[x,y,z],.023);o(green,x,y,z+.042,.116,.104,.084);
   for(let i=0;i<3;i++)o(metal,x-.033+i*.033,y+.006,z+.082,.016,.023,.010);
  }return;
 case 'greenRestTeaInfuserTable':
  for(const x of [-.174,.174])rod(ash,[x,.045,.120],[-x*.33,.463,-.090],.053);
  rod(ash,[0,.027,-.167],[0,.473,.050],.057);o(oak,0,.484,0,.550,.091,.517);
  o(clear,-.062,.607,-.026,.189,.155,.168);o(green,-.061,.599,-.024,.128,.056,.124);
  o(ash,-.061,.688,-.028,.139,.042,.132);o(teal,.092,.611,-.030,.137,.046,.057).rotation.z=.41;
  o(paper,.139,.551,.101,.137,.036,.128);o(aqua,.141,.604,.096,.079,.078,.079);return;
 case 'greenRestFogSqueegeeDock':
  b(teal,0,.059,0,.474,.118,.366);b(aqua,0,.129,0,.418,.038,.289);
  for(const x of [-.184,.183])rod(metal,[x,.100,-.072],[x,.713,-.119],.047);
  b(green,0,.701,-.116,.419,.060,.068);
  for(const x of [-.096,.114]){rod(ash,[x,.212,.059],[x,.603,-.035],.034);b(black,x,.235,.084,.155,.055,.037).rotation.z=-.18;}
  o(clear,0,.163,.058,.218,.033,.141);return;
 case 'greenRestWireLoungeRock':
  for(const x of [-.212,.212]){
   for(let i=0;i<5;i++){const z=-.205+i*.097;rod(metal,[x,.054+z*z*.72,z],[x,.054+(z+.097)**2*.72,z+.097],.033);}
   rod(metal,[x,.070,.128],[x,.340,.101],.041);rod(metal,[x,.069,-.111],[x,.591,-.176],.041);
  }
  o(green,0,.363,.047,.467,.148,.304);o(aqua,0,.531,-.151,.434,.310,.080).rotation.x=-.37;
  for(const y of [.438,.503,.588])rod(metal,[-.213,y,-.154],[.213,y,-.154],.020);
  return;
 }
}
