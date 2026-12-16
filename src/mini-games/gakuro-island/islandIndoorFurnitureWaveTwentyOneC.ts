import type {IndoorFurnitureWaveTwentyOneC} from './islandIndoorFurnitureWaveTwentyOneCData';
export {INDOOR_FURNITURE_WAVE_TWENTY_ONE_C,isIndoorFurnitureWaveTwentyOneC} from './islandIndoorFurnitureWaveTwentyOneCData';
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly[number,number,number];
export function buildIndoorFurnitureWaveTwentyOneC(id:IndoorFurnitureWaveTwentyOneC,b:Piece,o:Piece){
 const pine='#d5b590',white='#ebdfca',blue='#8da9b6',felt='#a29aa3',seal='#4c5d62',oak='#7b594e',amber='#d6a357',
 brass='#b39467',red='#ac6758',green='#7a8466',warm='#eac98a',glass='#a5c7c4',ink='#464150',rust='#b47156';
 const rod=(c:string,[x,y,z]:V,[X,Y,Z]:V,w=.021)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz),p=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,len,w);
  p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/len);return p;
 };
 const outline=(c:string,pts:readonly V[],w=.021)=>{for(let i=0;i<pts.length;i++)rod(c,pts[i],pts[(i+1)%pts.length],w);};
 const halo=(c:string,x:number,y:number,z:number,rx:number,ry:number,n=9,w=.022)=>{
  outline(c,Array.from({length:n},(_,i)=>[x+rx*Math.cos(i*2*Math.PI/n),y+ry*Math.sin(i*2*Math.PI/n),z] as const),w);
 };
 const feet=(c:string,x:number,z:number,h:number)=>{for(const X of [-x,x])for(const Z of [-z,z])b(c,X,h*.5,Z,.057,h,.057);};
 switch(id){
 case 'nordicSlushTiltTray':
  for(const x of [-.257,.257])b(pine,x,.048,0,.068,.094,.374);
  b(blue,0,.112,0,.567,.052,.395).rotation.x=.21;
  for(const x of [-.274,.274])b(seal,x,.139,0,.036,.058,.399).rotation.x=.21;
  for(let i=0;i<7;i++)b(pine,0,.135-i*.010,-.143+i*.049,.507,.018,.023);
  o(glass,.116,.086,.226,.205,.029,.087);return;
 case 'nordicMittenDryTree':
  o(pine,0,.045,0,.349,.084,.319);rod(oak,[0,.048,0],[-.01,.857,-.046],.055);
  for(const [x,y,z] of [[-.230,.602,.053],[.210,.735,.007],[-.175,.825,-.098],[.142,.416,.116]] as const){
   rod(pine,[0,y-.125,-.027],[x,y,z],.032);o(blue,x,y-.071,z,.077,.158,.062).rotation.z=x*1.5;
   o(blue,x+(x<0?.039:-.039),y-.039,z,.044,.074,.045);
  }return;
 case 'nordicWoolRollCradle':
  for(const x of [-.225,.225]){b(pine,x,.053,0,.069,.103,.319);o(oak,x,.162,0,.083,.238,.383);}
  for(const z of [-.155,.155])rod(pine,[-.226,.208,z],[.226,.208,z],.033);
  o(felt,0,.231,0,.405,.219,.217);o(white,-.199,.230,0,.035,.173,.167);
  o(blue,-.225,.229,0,.022,.096,.095);o(white,.139,.344,-.018,.084,.029,.189);return;
 case 'nordicVestPegSpindle':
  o(pine,0,.059,0,.385,.111,.329);rod(oak,[0,.07,0],[0,.951,0],.054);
  o(seal,0,.554,0,.127,.123,.121);
  for(const [x,y,z] of [[.221,.756,.040],[-.192,.859,-.118],[-.124,.592,.162]] as const){
   rod(pine,[0,y-.074,0],[x,y,z],.033);o(white,x,y,z,.071,.058,.063);
  }
  o(blue,.178,.56,.044,.149,.262,.103).rotation.z=-.16;
  b(felt,.178,.486,.096,.101,.111,.025);return;
 case 'nordicWaxSkinBench':
  feet(oak,.249,.142,.393);b(pine,0,.429,0,.593,.075,.384);b(blue,0,.501,0,.519,.038,.280);
  for(const x of [-.157,.157]){o(seal,x,.529,.044,.193,.037,.115).rotation.y=x*1.1;b(seal,x,.534,-.058,.144,.049,.079).rotation.y=x;}
  o(amber,-.197,.578,-.074,.085,.033,.076);b(oak,.158,.366,.167,.164,.041,.054);return;
 case 'nordicEntryInnerStormPanel':
  for(const x of [-.258,.258]){b(pine,x,.053,0,.090,.106,.383);rod(oak,[x,.047,.125],[x,.852,-.142],.043);}
  b(blue,0,.556,-.043,.564,.557,.035).rotation.x=-.25;
  for(const x of [-.267,0,.267])b(white,x,.558,-.017,.027,.587,.033).rotation.x=-.25;
  rod(white,[-.293,.832,-.087],[.293,.832,-.087],.042);
  b(seal,0,.211,.091,.569,.068,.081);return;
 case 'nordicBirchSnowMeltShelf':
  feet(oak,.219,.155,.445);b(pine,0,.489,0,.551,.088,.428);b(blue,0,.542,.012,.431,.028,.293);
  for(const x of [-.163,-.077,.009,.095,.181])b(white,x,.563,0,.018,.020,.265);
  o(felt,-.117,.625,.02,.167,.100,.131);o(felt,-.117,.581,.02,.196,.030,.152);
  o(blue,.083,.587,.019,.065,.044,.151).rotation.y=.35;o(blue,.160,.589,.039,.062,.043,.126).rotation.y=-.38;
  o(glass,.113,.478,.208,.059,.038,.068);return;
 case 'nordicThermosSleeveRack':
  b(oak,0,.05,0,.510,.100,.285);b(pine,0,.274,-.101,.487,.429,.055);
  for(const [x,y,c] of [[-.150,.172,felt],[0,.222,blue],[.158,.15,white]] as const){
   o(c,x,y,.051,.131,.175,.145);o(seal,x,y+.075,.051,.101,.041,.113);
   o(glass,x,y+.112,.051,.071,.054,.081);b(pine,x,y-.061,.047,.142,.043,.179);
  }return;
 case 'nordicWinterBerryDripStand':
  for(const x of [-.224,.224])rod(pine,[x,.038,.128],[x,.523,-.120],.048);
  for(const [y,z,w] of [[.176,.073,.521],[.369,-.030,.461]] as const){
   b(oak,0,y,z,w,.068,.269);b(glass,0,y+.036,z+.015,w*.86,.018,.224);
   for(const x of [-.139,.102]){
    o(red,x,y+.106,z,.124,.125,.123);o(white,x,y+.170,z,.083,.029,.082);
   }
  }b(pine,0,.523,-.12,.532,.049,.062);return;
 case 'nordicBraidShoeSlipStool':
  feet(pine,.151,.128,.244);b(oak,0,.269,0,.391,.054,.351);
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)
   o((i+j)%2?white:blue,-.128+i*.064,.302,-.099+j*.066,.117,.046,.088).rotation.y=(i+j)%2?.61:-.52;
  for(const x of [-.149,.149])b(oak,x,.105,0,.040,.040,.267);return;
 case 'nordicHearthBenchCocoon':
  feet(oak,.264,.167,.162);b(pine,0,.225,0,.620,.144,.422);o(felt,0,.314,.020,.571,.114,.384);
  o(blue,0,.558,-.151,.576,.417,.193);
  for(const x of [-.242,.242]){o(blue,x,.553,-.052,.153,.406,.254).rotation.z=x>0?.25:-.25;o(white,x,.363,.018,.103,.069,.254);}
  o(white,0,.470,-.067,.225,.133,.087).rotation.z=-.31;return;
 case 'nordicFrostPatternLantern':
  o(oak,0,.046,0,.334,.091,.334);o(warm,0,.199,0,.152,.215,.146);
  const star=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,r=i%2?.101:.183;return [r*Math.cos(a),.234+r*Math.sin(a),.064] as const;});
  outline(blue,star,.036);
  for(const x of [-.118,.118])rod(pine,[x,.081,-.065],[x,.356,-.065],.031);
  o(white,0,.405,-.04,.126,.044,.089);return;
 case 'nordicDawnReflectorBowl':
  o(oak,0,.057,0,.292,.108,.278);
   rod(brass,[0,.101,.014],[0,.631,-.106],.051);
   o(pine,0,.618,-.101,.368,.129,.351).rotation.x=.48;
   o(white,0,.662,-.072,.332,.077,.311).rotation.x=.48;
   o(warm,0,.682,-.042,.118,.106,.115);
   o(amber,0,.150,.105,.061,.030,.048);
  return;
 case 'nordicSledHarnessKeeper':
  for(const x of [-.178,.178]){b(pine,x,.041,0,.092,.083,.350);b(oak,x,.385,-.117,.057,.715,.062);}
  b(pine,0,.741,-.106,.448,.076,.091);
  halo(felt,-.098,.492,-.050,.107,.177,10,.036);halo(blue,.135,.452,.008,.080,.183,8,.029);
  for(const x of [-.081,.126])b(brass,x,.587,.024,.095,.059,.034);
  b(white,.082,.244,.006,.106,.047,.044);return;
 case 'nordicBirchFireTinderHutch':
  b(pine,0,.064,0,.588,.126,.383);b(oak,0,.287,-.157,.576,.432,.054);
  for(const x of [-.274,0,.274])b(pine,x,.240,-.016,.046,.354,.338);
  b(pine,0,.472,-.064,.596,.066,.273).rotation.x=-.29;
  for(let i=0;i<5;i++)rod(white,[-.188+i*.028,.139,.135],[-.203+i*.037,.255,-.092],.032);
  for(let i=0;i<4;i++)o(amber,.144,.137+i*.035,.047,.210,.039,.191-i*.017);
  b(oak,0,.168,.187,.583,.071,.038);return;
 case 'nordicIcicleDripRainChain':
  o(glass,0,.058,0,.321,.114,.316);o(blue,0,.107,0,.259,.034,.246);
  rod(pine,[.139,.046,-.091],[.139,.904,-.091],.041);rod(pine,[.139,.905,-.091],[-.071,.905,-.038],.037);
  for(let i=0;i<5;i++){const y=.305+i*.119,x=-.071+Math.sin(i*.91)*.034;o(glass,x,y,-.023,.108-i*.008,.101,.107-i*.008);o(white,x,y+.043,-.023,.055,.025,.055);}
  o(blue,-.035,.195,-.023,.062,.089,.061);return;
 case 'antiqueLeafScentCabinet':
  feet(oak,.252,.139,.106);b(oak,0,.406,-.141,.589,.595,.070);
  for(const x of [-.267,.267])b(amber,x,.396,0,.056,.575,.341);
  for(const [y,z] of [[.204,.029],[.395,-.006],[.553,-.061]] as const){
   b(oak,0,y,z,.538,.044,.267);
   for(const x of [-.158,.10]){o(glass,x,y+.058,z,.109,.115,.093);o(red,x,y+.124,z,.078,.043,.071);}
  }
  o(brass,0,.751,-.108,.227,.099,.099);b(oak,0,.694,-.038,.627,.052,.287);return;
 case 'antiqueBrassDraftRoller':
  b(oak,0,.041,0,.625,.082,.189);o(red,0,.124,.003,.587,.161,.162);
  for(const x of [-.245,.245]){o(brass,x,.125,.005,.086,.171,.172);b(amber,x,.134,0,.045,.244,.041);}
  for(const x of [-.159,-.053,.053,.159])o(amber,x,.190,.008,.033,.019,.108);
  o(ink,.296,.123,0,.038,.072,.073);return;
 case 'antiqueFeatherOilTray':
  feet(oak,.157,.095,.07);o(brass,0,.094,0,.451,.070,.281);
  o(amber,-.124,.160,0,.177,.083,.131);o(glass,-.124,.263,0,.087,.179,.086);o(warm,-.125,.277,0,.031,.072,.030);
  for(const [x,y,z] of [[.166,.266,-.058],[.112,.243,.041],[.051,.273,-.084]] as const){
   rod(oak,[.080,.113,.012],[x,y,z],.016);o(red,x,y,z,.050,.125,.027).rotation.z=-.44;
  }return;
 case 'antiqueChestnutCoolingPivot':
  o(oak,0,.044,0,.285,.088,.267);rod(brass,[0,.074,0],[0,.479,0],.062);
  o(oak,0,.493,0,.389,.079,.379);o(ink,0,.535,0,.328,.019,.307);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;rod(brass,[.012,.545,0],[.142*Math.cos(a),.545,.141*Math.sin(a)],.019);
   o(oak,.099*Math.cos(a+.15),.582,.098*Math.sin(a+.15),.078,.059,.068).rotation.y=a;
  }
  b(amber,.186,.48,0,.072,.040,.045);return;
 case 'antiqueVeinedLeafVestRack':
  for(const x of [-.176,.176]){b(oak,x,.063,0,.087,.125,.298);rod(oak,[x,.123,-.071],[x,.821,-.071],.043);}
  outline(brass,[[0,.911,-.051],[-.257,.63,-.051],[0,.428,-.051],[.257,.63,-.051]],.029);
  rod(oak,[0,.435,-.045],[0,.907,-.045],.037);
  for(const x of [-.215,.215])rod(amber,[0,.528,-.034],[x,.625,-.034],.018);
  b(rust,.121,.436,.028,.177,.309,.051).rotation.z=-.29;return;
 case 'antiqueSeedJarStepCase':
  b(oak,0,.054,0,.583,.106,.423);
  for(const [z,y,w] of [[.136,.163,.523],[.019,.249,.468],[-.107,.336,.404]] as const){
   b(oak,0,y-.074,z,w,.151,.127);
   for(const x of [-.132,.097]){o(glass,x,y+.066,z,.117,.133,.109);o(amber,x,y+.139,z,.072,.036,.071);o(green,x,y+.031,z,.090,.060,.082);}
  }
  b(brass,0,.104,.195,.29,.039,.025);return;
 case 'antiqueMapleFootScreen':
  for(const x of [-.237,.237])b(oak,x,.053,0,.083,.106,.293);
  outline(oak,[[-.269,.106,0],[.269,.106,0],[.253,.530,0],[-.220,.568,0]],.046);
  for(const d of [-1,1]){rod(red,[d*.218,.123,0],[-d*.219,.516,0],.028);rod(brass,[d*.230,.293,.015],[-d*.108,.523,.015],.021);}
  const leaf:V[]=[[0,.482,.038],[.052,.395,.038],[.127,.380,.038],[.074,.313,.038],[.085,.243,.038],[0,.278,.038],[-.085,.243,.038],[-.074,.313,.038],[-.127,.380,.038],[-.052,.395,.038]];
  outline(amber,leaf,.020);rod(amber,[0,.279,.038],[0,.196,.038],.023);return;
 case 'antiqueAmberCoatRail':
  for(const x of [-.241,.241]){b(oak,x,.042,0,.098,.081,.342);b(oak,x,.457,-.081,.069,.843,.056);}
  b(ink,0,.847,-.080,.583,.086,.073);b(oak,0,.256,-.081,.526,.044,.061);
  for(const x of [-.192,-.063,.068,.201]){rod(brass,[x,.817,-.039],[x,.771,.055],.024);o(amber,x,.779,.067,.062,.052,.049);}
  o(red,.113,.479,.015,.185,.468,.099).rotation.z=-.24;return;
 case 'antiqueLapWarmingPanHolder':
  for(const x of [-.163,.163]){rod(oak,[x,.038,.169],[x,.423,-.105],.045);rod(oak,[x,.035,-.112],[x,.423,-.105],.042);}
  b(oak,0,.098,.089,.389,.034,.102);o(brass,0,.304,.040,.321,.106,.305).rotation.x=-.45;
  o(amber,0,.345,.047,.274,.052,.250).rotation.x=-.45;
  rod(ink,[0,.349,-.047],[.041,.624,-.147],.036);o(oak,.042,.640,-.155,.064,.091,.069);
  o(ink,0,.371,.040,.053,.043,.053);return;
 case 'antiqueWalkingCaneHingedBin':
  b(oak,0,.075,0,.435,.149,.349);o(ink,0,.149,0,.373,.038,.285);
  b(amber,0,.205,-.139,.435,.064,.071);b(oak,0,.295,-.145,.407,.157,.040).rotation.x=.38;
  for(const [x,y,z] of [[-.087,.667,.040],[.099,.787,-.021]] as const){
   rod(oak,[x*.5,.125,.052],[x,y,z],.035);
   rod(brass,[x,y,z],[x+.063,y+.042,z],.029);o(amber,x+.067,y+.030,z,.034,.059,.034);
  }return;
 case 'antiqueConeOilDecanter':
  feet(oak,.142,.113,.093);b(oak,0,.115,0,.383,.052,.309);
  o(glass,-.083,.276,.012,.152,.268,.162);o(amber,-.083,.231,.042,.130,.157,.107);
  o(ink,-.083,.432,.013,.097,.071,.102);
  for(let i=0;i<4;i++)o(i%2?amber:oak,-.083,.450+i*.024,.016,.112-i*.018,.037,.106-i*.017);
  o(brass,.109,.174,.061,.140,.095,.131);rod(brass,[.104,.18,.069],[.168,.240,.049],.022);return;
 case 'antiqueColdWindowCushion':
  b(oak,0,.057,0,.626,.113,.373);o(rust,0,.151,0,.601,.141,.365);
  for(const x of [-.25,.25]){o(amber,x,.227,-.021,.123,.133,.333);o(brass,x,.215,.147,.101,.079,.049);}
  for(const x of [-.117,0,.117])o(red,x,.208,-.031,.027,.022,.238).rotation.y=.13;
  o(white,-.208,.291,-.105,.130,.108,.184).rotation.y=.28;return;
 case 'antiqueScallopedFender':
  b(ink,0,.041,.079,.615,.081,.099);
  for(const x of [-.269,.269])b(oak,x,.044,-.046,.083,.086,.326);
  for(let i=0;i<5;i++){
   const x=-.225+i*.113;outline(brass,[[x-.051,.093,.088],[x-.051,.158,.088],[x,.228-i%2*.029,.088],[x+.050,.158,.088],[x+.050,.093,.088]],.025);
  }
  for(const x of [-.269,.269])o(amber,x,.168,.086,.068,.170,.069);return;
 case 'antiquePumpkinMantelWeight':
  b(oak,0,.047,0,.603,.092,.243);b(amber,0,.094,0,.567,.022,.211);
  for(const [x,y,r] of [[-.167,.177,.10],[.171,.194,.121]] as const){
   for(const X of [-.055,0,.055])o(rust,x+X,y,0,r*1.39,r*1.45,r*1.59);
   b(green,x,y+r*.79,0,.033,.054,.044).rotation.z=x;
  }
  for(let i=0;i<5;i++)o(red,-.108+i*.055,.109,.106,.043,.023,.036).rotation.z=i*.4;
  return;
 case 'antiqueRushMuffBox':
  feet(oak,.184,.136,.080);b(oak,0,.143,0,.447,.135,.342);
  o(amber,0,.249,-.006,.414,.157,.323);b(oak,0,.243,.172,.425,.080,.033);
  o(white,0,.281,.051,.336,.136,.158);o(ink,-.156,.286,.060,.041,.095,.102);
  for(let i=0;i<5;i++)b(amber,-.166+i*.081,.115,.183,.043,.048,.024).rotation.z=.35;
  o(brass,0,.167,.190,.109,.039,.026);return;
 case 'antiqueMirrorFogWiperRest':
  for(const x of [-.226,.226]){b(oak,x,.044,0,.083,.089,.327);rod(oak,[x,.042,.122],[x*.92,.888,-.092],.038);}
  o(amber,0,.666,-.085,.525,.691,.061);o(glass,0,.666,-.049,.468,.625,.037);
  b(oak,0,.306,.012,.533,.069,.153);b(white,.143,.354,.055,.211,.052,.106).rotation.z=-.12;
  rod(brass,[.117,.379,.059],[.244,.379,.069],.022);o(ink,0,.148,.067,.081,.084,.050);return;
 }
}
