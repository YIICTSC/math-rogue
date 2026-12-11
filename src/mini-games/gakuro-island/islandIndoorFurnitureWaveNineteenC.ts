import type {IndoorFurnitureWaveNineteenC} from './islandIndoorFurnitureWaveNineteenCData';
export {INDOOR_FURNITURE_WAVE_NINETEEN_C,isIndoorFurnitureWaveNineteenC} from './islandIndoorFurnitureWaveNineteenCData';
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly[number,number,number];
export function buildIndoorFurnitureWaveNineteenC(id:IndoorFurnitureWaveNineteenC,b:Piece,o:Piece){
 const teak='#94644c',ivory='#f4dfb5',orange='#d6885e',brown='#624747',mint='#9ab6a0',steel='#7e9197', plum='#9c668d', red='#dc654f',
 white='#e2edf0',screen='#325263',blue='#679fb7',light='#a9f0de',violet='#957acc', amber='#ebc774', dark='#444e65';
 const rod=(c:string,[x,y,z]:V,[X,Y,Z]:V,w=.023)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz);
  const p=b(c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,len,w);
  p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/len);return p;
 };
 const loop=(c:string,x:number,y:number,z:number,rx:number,ry:number,n=10,w=.022)=>{
  const pts=Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n),z] as const);
  for(let i=0;i<n;i++)rod(c,pts[i],pts[(i+1)%n],w);
 };
 const feet=(c:string,x:number,z:number,h:number,w=.05)=>{for(const X of [-x,x])for(const Z of [-z,z])b(c,X,h/2,Z,w,h,w);};
 const vents=(c:string,y:number,z:number,n:number,w:number,x=0)=>{for(let i=0;i<n;i++)b(c,x,y+i*.036,z,w,.010,.018);};
 switch(id){
 case 'retroApricotSleepCouch':
  feet(teak,.311,.235,.108);b(brown,0,.157,0,.70,.1,.55);b(orange,0,.427,-.247,.73,.439,.108).rotation.x=-.16;
  for(const x of [-.175,.175])o(orange,x,.249,.031,.328,.155,.441);
  for(const x of [-.347,.347]){b(teak,x,.302,-.023,.048,.309,.496);o(ivory,x,.461,-.028,.088,.077,.459);}
  o(ivory,-.206,.359,-.189,.196,.172,.114).rotation.z=.31;return;
 case 'retroCaneDayBed':
  feet(teak,.327,.262,.116);b(teak,0,.163,0,.759,.103,.582);
  o(mint,0,.260,0,.725,.185,.529);o(ivory,-.218,.371,-.075,.252,.131,.343);
  for(const x of [-.365,.365]){
   rod(teak,[x,.466,-.265],[x,.402,.258],.039);
   for(let i=0;i<6;i++)rod(teak,[x,.197,-.247+i*.097],[x,.454-i*.011,-.244+i*.097],.015);
  }
  b(ivory,.224,.336,.001,.238,.037,.513).rotation.y=.04;return;
 case 'retroPaddedHeadboard':
  feet(brown,.298,.284,.119);b(teak,0,.183,0,.681,.153,.654);o(ivory,0,.282,.032,.664,.182,.605);
  b(brown,0,.493,-.317,.708,.635,.06);
  for(const x of [-.163,.163])for(const y of [.385,.634])o(plum,x,y,-.276,.322,.24,.081);
  o(ivory,0,.381,-.169,.382,.104,.222);b(mint,0,.354,.101,.627,.040,.409);return;
 case 'retroFoldawayGuestCot':
  b(mint,0,.315,0,.552,.079,.747);o(ivory,0,.372,-.194,.335,.071,.206);
  for(const x of [-.243,.243]){
   rod(steel,[x,.052,-.296],[x,.305,.155],.041);rod(steel,[x,.052,.294],[x,.305,-.154],.041);
   o(brown,x,.172,0,.068,.068,.047);rod(teak,[x,.304,-.348],[x,.304,.348],.035);
  }
  rod(steel,[-.243,.105,-.239],[.243,.105,-.239],.025);
  rod(steel,[-.243,.105,.239],[.243,.105,.239],.025);return;
 case 'retroPlasticHumidifier':
  o(mint,0,.048,0,.350,.095,.313);o(blue,0,.181,0,.343,.264,.293);o(white,-.045,.290,0,.201,.257,.205).rotation.z=.28;
  b(ivory,-.081,.411,0,.103,.039,.119);b(screen,-.091,.435,0,.061,.013,.069);
  o(amber,.094,.080,.146,.056,.046,.036);b(ivory,.136,.056,.114,.052,.027,.046);return;
 case 'retroBagVacuum':
  o(red,-.144,.136,.116,.405,.218,.387);b(brown,-.143,.071,.115,.354,.075,.354);
  for(const x of [-.318,.022])o(steel,x,.093,.201,.065,.149,.148);
  const hose:V[]=[[.00,.208,.095],[.106,.254,.096],[.208,.254,.004],[.300,.206,-.126],[.262,.130,-.256]];
  for(let i=1;i<hose.length;i++)rod(brown,hose[i-1],hose[i],.041);
  rod(steel,hose[4],[.133,.053,-.322],.024);b(screen,.075,.028,-.324,.216,.056,.115);
  o(ivory,-.188,.253,.158,.073,.029,.064);return;
 case 'retroTableFan':
  o(mint,0,.067,0,.370,.128,.298);b(ivory,0,.255,-.032,.081,.302,.069);
  o(steel,0,.507,-.065,.153,.159,.168);loop(ivory,0,.506,.005,.220,.223,12,.023);
  for(let i=0;i<4;i++){const a=i*Math.PI*.5;
   o(mint,.094*Math.cos(a),.506+.094*Math.sin(a),-.021,.166,.086,.026).rotation.z=a+.39;
   rod(ivory,[0,.506,.035],[.215*Math.cos(a+.35),.506+.215*Math.sin(a+.35),.026],.012);
  }
  o(orange,0,.505,.037,.070,.067,.040);b(steel,.097,.124,.075,.069,.023,.046);return;
 case 'retroPushPhone':
  b(teak,0,.067,0,.377,.134,.337);b(ivory,.068,.139,.025,.215,.046,.235).rotation.x=.17;
  for(let y=0;y<4;y++)for(let x=0;x<3;x++)b(brown,.013+x*.055,.156+(3-y)*.006,-.042+y*.048,.030,.015,.026);
  o(plum,-.128,.171,0,.114,.082,.321);o(plum,-.127,.179,-.121,.137,.090,.099);o(plum,-.127,.179,.124,.137,.090,.099);
  b(red,.135,.146,-.125,.040,.024,.025);return;
 case 'retroElectricRadiator':
  for(const z of [-.152,.152])b(steel,0,.040,z,.47,.077,.066);
  for(let i=0;i<7;i++)o(ivory,-.213+i*.071,.297,0,.063,.492,.266);
  rod(steel,[-.271,.183,0],[.269,.183,0],.035);b(brown,.261,.308,0,.082,.310,.224);
  o(red,.307,.387,.068,.024,.081,.078);b(steel,.263,.498,0,.084,.043,.108);return;
 case 'retroLouveredLaundry':
  feet(teak,.240,.166,.095);b(ivory,0,.316,0,.540,.443,.386);
  b(teak,0,.538,0,.582,.060,.419);b(teak,0,.132,.201,.556,.063,.040);
  for(const x of [-.130,.130]){
   b(brown,x,.321,.189,.227,.315,.034);
   for(let i=0;i<7;i++)b(teak,x,.206+i*.037,.209,.208,.027,.034).rotation.x=-.45;
  }
  o(mint,-.026,.564,.001,.061,.038,.061);return;
 case 'retroPlasticDrawerStack':
  b(brown,0,.047,0,.484,.094,.403);
  for(let i=0;i<3;i++){const x=[.012,-.030,.045][i],y=.163+i*.155;
   b([blue,mint,plum][i],x,y,0,.461-i*.04,.151,.392-i*.02);
   b(ivory,x,y+.074,0,.489-i*.04,.023,.410-i*.02);
   b(white,x,y,.196-i*.01,.255-i*.027,.071,.026);b(brown,x,y+.010,.213-i*.01,.091,.021,.015);
  }return;
 case 'retroVinylShoeRack':
  o(brown,0,.047,0,.338,.089,.332);rod(teak,[0,.042,0],[0,.647,0],.055);
  for(let i=0;i<3;i++){const y=.132+i*.176;o([orange,mint,plum][i],0,y,0,.470-i*.034,.051,.436-i*.024);
   for(let j=0;j<i+2;j++){const a=(j*.83+i*.34)*Math.PI;o(teak,.133*Math.cos(a),y+.042,.114*Math.sin(a),.090,.050,.145).rotation.y=a;}
  }o(ivory,0,.676,0,.091,.077,.091);return;
 case 'retroValetStand':
  for(const x of [-.17,.17])b(teak,x,.040,0,.101,.077,.337);
  rod(teak,[0,.037,.069],[0,.818,-.012],.057);
  rod(teak,[-.242,.751,-.015],[0,.846,-.016],.043);rod(teak,[0,.846,-.016],[.242,.751,-.015],.043);
  b(brown,0,.568,.059,.388,.047,.063);b(ivory,-.110,.518,.082,.061,.154,.020).rotation.z=.24;
  b(mint,.078,.619,.059,.147,.032,.138);o(teak,0,.851,-.014,.059,.046,.063);return;
 case 'retroMushroomNightLamp':
  o(teak,0,.039,0,.248,.072,.230);o(plum,0,.138,0,.136,.193,.128);
  o(ivory,0,.253,0,.364,.173,.358);o(amber,0,.208,0,.306,.063,.296);
  o(brown,.086,.062,.085,.043,.029,.041);b(brown,0,.029,-.125,.034,.026,.046);return;
 case 'retroPoleSpotlights':
  o(brown,0,.045,0,.305,.084,.305);rod(steel,[0,.048,0],[0,1.034,0],.039);
  for(const [x,y,z,sign] of [[-.161,.559,.072,-1],[.179,.795,.019,1],[-.102,1.061,-.103,-1]] as const){
   rod(steel,[0,y-.048,0],[x,y,z],.032);
   o(orange,x,y,z,.205,.108,.123).rotation.z=-sign*.29;
   o(ivory,x+sign*.083,y-sign*.028,z,.055,.088,.091).rotation.z=-sign*.29;
  }return;
 case 'retroGlowPanelClock':
  b(brown,0,.061,0,.319,.122,.167);b(screen,0,.077,.080,.277,.069,.021);b(teak,0,.128,-.012,.291,.033,.137);
  for(const x of [-.091,-.028,.044,.106]){b(red,x,.080,.094,.024,.008,.008);b(red,x+.013,.063,.094,.007,.027,.008);b(red,x,.049,.094,.026,.008,.008);}
  for(const y of [.057,.082])o(red,.008,y,.095,.009,.009,.008);
  b(ivory,.089,.157,-.041,.065,.027,.042);return;
 case 'sfHumiditySleepCapsule':
  b(dark,0,.076,0,.762,.146,.648);o(white,0,.259,0,.811,.302,.684);
  b(blue,0,.263,.232,.588,.077,.296);o(light,-.192,.336,.233,.268,.095,.248);
  o(screen,0,.527,-.224,.678,.372,.316);o(blue,0,.597,-.271,.606,.228,.249);
  for(const x of [-.315,.315]){b(white,x,.413,0,.088,.297,.229).rotation.x=.44;b(light,x,.273,.155,.062,.032,.188);}
  b(screen,.179,.407,.302,.168,.029,.116);o(amber,.207,.425,.315,.041,.013,.039);return;
 case 'sfAcousticNapRib':
  feet(dark,.274,.281,.127);b(violet,0,.184,0,.634,.119,.763);o(white,0,.304,.044,.624,.175,.685);
  for(const z of [-.30,-.19,-.08])for(let i=0;i<5;i++){const a=(i+.5)*Math.PI/5;
   o(blue,.320*Math.cos(a),.341+.346*Math.sin(a),z,.211,.143,.095).rotation.z=a-Math.PI*.50;}
  b(white,0,.344,.262,.518,.040,.196);o(violet,-.014,.387,-.138,.351,.108,.233);return;
 case 'sfStackedBlanketAirSeal':
  feet(dark,.229,.174,.076);b(white,0,.277,0,.552,.418,.426);b(screen,0,.273,.211,.503,.337,.043);
  o(blue,0,.231,.237,.395,.136,.033);o(violet,-.044,.331,.240,.346,.120,.033);
  for(const x of [-.230,.231])b(light,x,.278,.238,.021,.31,.024);
  o(screen,.157,.519,-.056,.173,.081,.184);o(amber,.157,.556,-.056,.091,.023,.093);return;
 case 'sfPocketWallGrid':
  for(const x of [-.299,.299])rod(dark,[x,.030,.168],[x,.823,-.096],.049);
  b(white,0,.453,-.087,.685,.694,.065).rotation.x=-.26;
  for(const [x,y,w] of [[-.191,.632,.173],[.107,.632,.298],[-.107,.423,.316],[.218,.434,.115],[.009,.234,.479]] as const){
   b(blue,x,y,.006,w,.126,.089).rotation.x=-.22;b(light,x,y+.042,.051,w*.70,.023,.019);
  }return;
 case 'sfSwitchbackCoatVault':
  b(dark,-.096,.051,-.057,.648,.094,.506);b(white,-.229,.463,-.081,.328,.814,.464);
  b(violet,.139,.363,.009,.385,.622,.416).rotation.y=.50;
  rod(white,[.292,.073,.111],[.315,.692,.154],.082);
  b(screen,-.224,.573,.150,.188,.229,.041);b(light,-.211,.569,.176,.036,.120,.025);
  b(white,.088,.789,-.118,.285,.112,.337).rotation.y=.43;
  o(amber,.112,.710,.174,.073,.065,.036);return;
 case 'sfVentilatedFootwearDock':
  b(dark,0,.046,0,.528,.092,.354);b(white,0,.103,.064,.492,.077,.266);
  for(const x of [-.120,.120]){
   o(blue,x,.145,.087,.192,.077,.214);rod(white,[x,.112,-.113],[x,.329,.024],.081);
   b(screen,x,.321,.037,.119,.065,.129).rotation.x=-.27;b(light,x,.350,.082,.068,.023,.035);
  }b(amber,0,.201,-.13,.057,.091,.035);return;
 case 'sfRollingHousekeepingHub':
  b(dark,0,.053,-.069,.66,.102,.481);b(white,0,.207,-.249,.585,.350,.092);
  o(white,-.132,.110,.053,.306,.130,.314);o(blue,-.132,.181,.063,.141,.042,.145);
  for(const x of [-.226,-.039])o(dark,x,.083,.16,.060,.059,.086);
  b(screen,.174,.155,.012,.181,.145,.219);b(light,.173,.242,.018,.123,.026,.106);
  for(const x of [-.225,.225])b(blue,x,.205,-.207,.058,.247,.051);return;
 case 'sfWindowAirScrubber':
  for(const x of [-.215,.215])b(dark,x,.035,.016,.145,.070,.302);
  b(screen,0,.214,0,.536,.318,.226);b(white,0,.395,0,.603,.064,.263);
  for(const x of [-.250,.250])b(white,x,.216,0,.057,.306,.259);
  for(const x of [-.155,0,.155])vents(blue,.105,.122,6,.096,x);
  b(light,0,.386,.138,.313,.032,.017);return;
 case 'sfWaterVaporRecapture':
  o(dark,0,.050,0,.403,.097,.393);b(blue,-.051,.302,.014,.278,.425,.257);
  o(white,-.053,.553,.012,.346,.149,.339);o(blue,.132,.251,.029,.191,.339,.220);
  o(light,.132,.219,.080,.156,.241,.113);rod(white,[-.011,.464,-.050],[.129,.400,-.017],.051);
  b(screen,-.122,.546,.139,.135,.079,.025);b(amber,-.117,.554,.157,.058,.018,.022);return;
 case 'sfRotatingClothesPress':
  feet(dark,.199,.152,.073);b(white,0,.235,-.036,.482,.334,.391);
  for(const x of [-.189,.189]){b(blue,x,.456,0,.104,.226,.397);o(dark,x,.442,.178,.135,.150,.056);}
  o(violet,0,.474,.032,.362,.137,.142);o(blue,0,.421,.060,.341,.128,.113);
  b(light,0,.371,.203,.285,.039,.135);b(screen,.144,.601,-.054,.176,.072,.191).rotation.x=-.23;return;
 case 'sfArcBounceLamp':
  o(dark,.068,.039,0,.357,.077,.349);
  const pts:V[]=[[.151,.060,0],[.175,.303,0],[.136,.556,0],[.037,.792,0],[-.120,.954,0],[-.245,.998,0]];
  for(let i=1;i<pts.length;i++){rod(blue,pts[i-1],pts[i],.064);rod(light,[pts[i-1][0]-.034,pts[i-1][1],.023],[pts[i][0]-.034,pts[i][1],.023],.018);}
  o(white,-.24,1.029,0,.290,.076,.229);o(amber,-.240,1.064,0,.236,.037,.171);return;
 case 'sfNightStripeTower':
  b(dark,0,.038,0,.264,.076,.322);b(blue,0,.531,-.014,.137,.944,.188);
  b(screen,0,.505,.093,.091,.865,.026);b(light,0,.194,.110,.068,.260,.023);
  for(const x of [-.074,.074])rod(white,[x,.065,.131],[x,.944,.064],.023);
  b(white,0,1.005,-.015,.166,.053,.200);o(amber,0,.090,.171,.106,.026,.102);return;
 case 'sfDaycycleLightWell':
  o(dark,0,.067,0,.547,.125,.513);o(blue,0,.173,0,.469,.120,.442);
  for(let i=0;i<6;i++){const a=i*Math.PI/3;
   rod(white,[.203*Math.cos(a),.139,.182*Math.sin(a)],[.101*Math.cos(a),.493,.092*Math.sin(a)],.041);
  }
  o(light,0,.337,0,.217,.266,.206);o(amber,0,.485,0,.214,.076,.198);o(violet,0,.541,0,.136,.053,.126);return;
 case 'sfWakeHaloDial':
  b(dark,0,.042,0,.299,.083,.231);rod(white,[0,.057,-.035],[0,.221,-.004],.053);
  loop(blue,0,.281,.011,.164,.161,12,.028);loop(light,0,.281,.031,.135,.135,8,.012);
  rod(amber,[0,.281,.044],[.078,.356,.044],.018);rod(white,[0,.281,.044],[-.037,.322,.044],.021);
  o(white,0,.281,.050,.048,.048,.027);b(screen,.093,.087,.06,.086,.019,.042);return;
 case 'sfParcelCheckBasinet':
  feet(dark,.217,.145,.087);b(blue,0,.145,0,.538,.119,.372);
  for(const x of [-.233,.233])b(white,x,.24,0,.055,.133,.374).rotation.z=x>0?-.17:.17;
  b(white,0,.242,-.171,.480,.124,.045);b(screen,0,.193,.024,.386,.053,.249);
  for(const x of [-.140,-.06,.02,.10])b(light,x,.230,.103,.026,.015,.048);
  rod(blue,[.169,.266,-.118],[.157,.443,-.101],.039);b(white,.145,.444,-.057,.150,.065,.143);return;
 case 'sfDustGateThreshold':
  b(dark,0,.040,0,.750,.08,.469);b(steel,0,.082,0,.676,.035,.397);
  for(let i=0;i<9;i++)b(screen,-.280+i*.070,.109,0,.022,.023,.341);
  for(const x of [-.344,.344]){b(white,x,.101,0,.071,.078,.461);b(light,x,.146,.097,.031,.023,.211);}
  b(blue,.289,.138,-.182,.096,.047,.079);return;
 }
}
