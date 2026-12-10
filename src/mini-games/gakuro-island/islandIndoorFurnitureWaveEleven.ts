/** Twenty-four original one-tile furniture designs. No color-only variants. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_ELEVEN={
 japaneseFanDisplay:item(['和室の扇子飾り','Japanese folding-fan display','わしつの せんすかざり'],'🪭',115,0),
 japaneseKoiBanner:item(['座敷の鯉のぼり飾り','Indoor carp banners','ざしきの こいのぼりかざり'],'🎏',134,0),
 japaneseGetaStep:item(['下駄の腰掛け台','Geta changing step','げたの こしかけだい'],'🩴',91,1),
 japaneseWoodblockDryer:item(['版画工房の刷り紙干し','Woodblock print drying rack','はんがこうぼうの すりがみぼし'],'🖼️',121,1),
 japaneseRiceSteamer:item(['せいろ蒸しの台','Bamboo steamer station','せいろむしの だい'],'♨️',119,2),
 japaneseWagashiMolds:item(['和菓子の木型台','Wagashi mold counter','わがしの きがただい'],'🍡',98,2),
 nordicWindowCandles:item(['北欧の窓辺キャンドル','Nordic candle bridge','ほくおうの まどべ キャンドル'],'🕯️',108,0),
 nordicVinylCrate:item(['北欧のレコード整理箱','Nordic vinyl storage crate','ほくおうの レコード せいりばこ'],'💽',102,0),
 nordicSnowshoeTower:item(['木製かんじきの見本台','Nordic snowshoe display','もくせい かんじきの みほんだい'],'❄️',128,1),
 nordicSaunaBasin:item(['サウナの桶と柄杓台','Nordic sauna water station','サウナの おけと ひしゃくだい'],'🪣',94,1),
 nordicSpiceTurner:item(['北欧の回転スパイス棚','Nordic spice carousel','ほくおうの かいてん スパイスだな'],'🧂',116,2),
 nordicCheeseWire:item(['北欧のチーズ切り台','Nordic cheese wire board','ほくおうの チーズきりだい'],'🧀',105,2),
 townMetroSeat:item(['地下鉄の吊り革つき座席','Subway seat with straps','ちかてつの つりかわつき ざせき'],'🚇',148,0),
 townPatioHeater:item(['オープンカフェの暖房塔','Café patio heater','オープンカフェの だんぼうとう'],'☕',139,0),
 townNewspaperKiosk:item(['街角の新聞スタンド','Street newspaper stand','まちかどの しんぶんスタンド'],'📰',110,1),
 townBookReturn:item(['図書館の返却口','Library book drop','としょかんの へんきゃくぐち'],'📖',126,1),
 townParcelScale:item(['郵便局の荷物計量台','Post-office parcel platform scale','ゆうびんきょくの にもつ けいりょうだい'],'📦',120,2),
 townLaundryDryer:item(['街のコイン乾燥機','Coin-operated clothes dryer','まちの コイン かんそうき'],'🧺',142,2),
 schoolGymMats:item(['体育倉庫の積み重ねマット','Stacked gym mats','たいいくそうこの つみかさね マット'],'🤸',96,0),
 schoolStagePrompter:item(['学芸会の舞台そで台本台','School stage prompt desk','がくげいかいの ぶたいそで だいほんだい'],'🎭',125,0),
 schoolWaterCycle:item(['雲と雨の循環模型','Classroom water-cycle display','くもと あめの じゅんかん もけい'],'💧',134,1),
 schoolDinosaurProject:item(['自由研究の恐竜足あと','Dinosaur footprint project','じゆうけんきゅうの きょうりゅう あしあと'],'🦕',117,1),
 schoolPotteryKiln:item(['図工室の小さな窯','School pottery kiln','ずこうしつの ちいさな かま'],'🏺',144,2),
 schoolCleanupSink:item(['理科室の器具洗い台','Science-room cleanup station','りかしつの きぐ あらいだい'],'🧽',113,2),
} as const;
export type IndoorFurnitureWaveEleven=keyof typeof INDOOR_FURNITURE_WAVE_ELEVEN;
export const isIndoorFurnitureWaveEleven=(id:string):id is IndoorFurnitureWaveEleven=>Object.hasOwn(INDOOR_FURNITURE_WAVE_ELEVEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveEleven(id:IndoorFurnitureWaveEleven,b:Piece,o:Piece){
 const wood='#ad7a55',dark='#64414a',slate='#475d69',steel='#879ea0',brass='#d4a054',cream='#f3dfb3',green='#6d9e7d',red='#b9626c',teal='#78aba5',blue='#708fb6',violet='#9b7a9e',black='#413949',chrome='#aabaad',navy='#39495c',chestClay='#b48b6d';
 const feet=(c:string,h:number,dx:number,dz:number)=>{
  for(const x of [-dx,dx])for(const z of [-dz,dz])b(c,x,h*.5,z,.07,h,.074);
 };
 const rod=(c:string,x:number,y:number,X:number,Y:number,z:number,width:number)=>{
  b(c,(x+X)/2,(y+Y)/2,z,width,Math.hypot(X-x,Y-y),width).rotation.z=-Math.atan2(X-x,Y-y);
 };
 const ring=(c:string,x:number,y:number,z:number,rx:number,ry:number,width:number,count=12)=>{
  for(let i=0;i<count;i++){
   const a=i*Math.PI*2/count,tx=rx*Math.cos(a),ty=-ry*Math.sin(a);
   b(c,x+rx*Math.sin(a),y+ry*Math.cos(a),z,Math.hypot(tx,ty)*Math.PI*2/count*1.07,width,width).rotation.z=Math.atan2(ty,tx);
  }
 };
 switch(id){
  case 'japaneseFanDisplay':
   b(dark,0,.06,0,.633,.119,.467);b(wood,0,.206,-.11,.572,.195,.116);
   for(const x of [-.236,.236])b(wood,x,.288,-.101,.065,.45,.09).rotation.x=.22;
   for(let i=-6;i<=6;i++){
    const a=i*.205,x=Math.sin(a),y=Math.cos(a);
    b(wood,x*.192,.373+y*.192,.013,.014,.375,.016).rotation.z=-a;
    b(i%3===0?cream:i%3===1?red:violet,x*.249,.371+y*.249,.038,.067,.237,.026).rotation.z=-a;
    b(violet,x*.358,.371+y*.358,.05,.089,.035,.022).rotation.z=-a;
   }
   o(brass,0,.375,.053,.063,.067,.034);
   return;
  case 'japaneseKoiBanner':
   b(dark,0,.051,0,.64,.1,.472);b(wood,-.222,.566,0,.059,1.037,.064);o(brass,-.222,1.13,0,.126,.129,.125);
   for(const [y,x,c,l] of [[.959,.015,blue,.283],[.758,.072,red,.242],[.571,.012,violet,.214]] as const){
    b(brass,-.137,y,0,.163,.022,.023);
    o(c,x,y,.017,l,.153,.116);o(cream,x-l*.407,y,.05,.16,.113,.066);
    o(black,x-l*.412,y+.017,.081,.032,.035,.016);
    for(let i=0;i<4;i++)o(i%2?cream:c,x-.025+i*.027,y-.016+i%2*.028,.068,.054,.031,.022);
    b(c,x+l*.534,y+.052,.017,.095,.038,.06).rotation.z=.42;
    b(c,x+l*.538,y-.046,.017,.094,.037,.06).rotation.z=-.42;
   }
   return;
  case 'japaneseGetaStep':
   b(dark,0,.1,-.082,.718,.199,.418);b(wood,0,.243,-.063,.754,.094,.447);
   b(wood,0,.085,.233,.686,.168,.194);b(cream,0,.174,.233,.658,.035,.177);
   for(const x of [-.12,.117]){
    for(const z of [-.058,.101])b(dark,x,.314,z,.111,.061,.043);
    b(wood,x,.364,.03,.131,.054,.256);
    b(red,x-.039,.402,.028,.029,.025,.138).rotation.y=.52;
    b(red,x+.039,.402,.028,.028,.022,.138).rotation.y=-.52;
   }
   b(green,-.266,.314,-.125,.075,.051,.204);b(green,-.235,.319,-.124,.073,.054,.204);
   return;
  case 'japaneseWoodblockDryer':
   for(const x of [-.302,.302]){
    b(dark,x,.047,0,.134,.094,.501);b(wood,x,.548,-.085,.063,.931,.068);
   }
   for(const [i,y] of [.408,.635,.863].entries()){
    b(wood,0,y,-.085,.661,.04,.066);
    for(let j=0;j<3;j++){
     const x=-.216+j*.205+(i%2)*.021;
     b(cream,x,y-.119,-.041,.159,.215,.018).rotation.z=(j-1)*.06;
     b(brass,x,y-.023,-.025,.033,.04,.022);
     o(i===1?green:red,x+.03,y-.126,-.027,.083,.076,.014);
     b(i===1?green:violet,x-.027,y-.181,-.023,.099,.021,.014).rotation.z=.22;
    }
   }
   b(dark,0,.136,.1,.459,.105,.267);
   return;
  case 'japaneseRiceSteamer':
   feet(dark,.295,.247,.165);b(wood,0,.34,0,.655,.067,.519);
   for(const [x,z,count] of [[-.143,-.043,3],[.173,.079,2]]){
    for(let j=0;j<count;j++){
     const y=.409+j*.108;
     o(wood,x,y,z,.274,.106,.258);o(brass,x,y+.045,z,.281,.025,.267);
    }
    const y=.462+(count-1)*.108;
    o(cream,x,y,z,.245,.047,.225);b(dark,x,y+.035,z,.099,.037,.04);
   }
   o(slate,-.245,.385,.167,.111,.05,.097);
   return;
  case 'japaneseWagashiMolds':
   feet(dark,.36,.282,.188);b(wood,0,.399,0,.729,.083,.491);
   for(const [i,x] of [-.223,0,.223].entries()){
    b(wood,x,.52,-.15,.173,.138,.221).rotation.x=-.36;
    o(dark,x,.576,-.091,.133,.017,.114).rotation.x=-.36;
    for(let j=0;j<5;j++){
     const a=j*Math.PI*.4;
     o(i===0?cream:i===1?green:red,x+Math.sin(a)*.032,.588+Math.cos(a)*.013,-.09+Math.cos(a)*.032,.047,.017,.043);
    }
   }
   b(slate,0,.453,.153,.412,.031,.148);
   for(const [x,c] of [[-.128,red],[0,cream],[.128,green]] as const)o(c,x,.497,.158,.094,.074,.089);
   return;
  case 'nordicWindowCandles':
   b(wood,0,.052,0,.766,.103,.392);b(cream,0,.133,.017,.726,.05,.289);
   for(let i=-3;i<=3;i++){
    const x=i*.10,y=.77-Math.abs(i)*.113;
    b(wood,x,(y+.156)/2,-.025,.069,y-.156,.069);
    o(brass,x,y,-.025,.093,.032,.091);
    o(cream,x,y+.076,-.024,.053,.151,.051);
    o('#eda95f',x,y+.177,-.024,.033,.045,.034);
    if(i<3)rod(red,x,y-.09,(i+1)*.10,.68-Math.abs(i+1)*.113,-.024,.029);
   }
   return;
  case 'nordicVinylCrate':
   feet(wood,.205,.271,.195);b(wood,0,.248,0,.668,.069,.491);
   for(const x of [-.313,.312])for(const y of [.313,.394,.479])b(cream,x,y,0,.043,.064,.488);
   for(const z of [-.231,.231])b(wood,0,.399,z,.633,.277,.038);
   for(let i=0;i<8;i++){
    const z=-.186+i*.05,c=[teal,red,slate,violet,cream,blue,green,brass][i];
    b(c,-.014,.551+i*.012,z,.455,.469,.031).rotation.x=-.18;
   }
   o(black,.057,.632,.207,.222,.23,.023);
   o(brass,.057,.632,.22,.062,.064,.013);
   return;
  case 'nordicSnowshoeTower':
   b(wood,0,.058,0,.685,.116,.494);b(dark,0,.555,-.136,.065,.951,.063);
   b(wood,0,.862,-.065,.624,.055,.128);
   for(const x of [-.186,.183]){
    ring(wood,x,.61,.031,.112,.286,.039,16);
    for(let i=-3;i<=3;i++){
     const y=.603+i*.058;
     b(i%2?brass:cream,x,y,.033,.207-Math.abs(i)*.016,.014,.021).rotation.z=i*.052;
    }
    for(let i=-1;i<=1;i++)b(cream,x+i*.046,.601,.035,.013,.411,.022).rotation.z=i*.056;
    b(red,x,.565,.06,.211,.045,.041);o(brass,x-.048,.565,.086,.054,.039,.018);
   }
   return;
  case 'nordicSaunaBasin':
   b(wood,0,.101,0,.673,.201,.461);
   o(dark,0,.25,-.042,.383,.136,.36);o(wood,0,.337,-.042,.411,.129,.387);
   for(let i=0;i<10;i++){
    const a=Math.PI*2*i/10;b(cream,Math.sin(a)*.189,.343,-.042+Math.cos(a)*.181,.067,.12,.031).rotation.y=a;
   }
   o(slate,0,.408,-.042,.35,.021,.318);o(teal,0,.418,-.042,.299,.013,.273);
   o(wood,.179,.481,.111,.157,.046,.126).rotation.y=-.3;
   b(wood,.254,.614,-.041,.036,.359,.041).rotation.x=-.9;
   for(let j=0;j<4;j++)b(green,-.22+j*.027,.231,.164,.023,.068,.167).rotation.y=j*.18-.3;
   return;
  case 'nordicSpiceTurner':
   o(wood,0,.061,0,.659,.119,.618);b(dark,0,.465,0,.091,.784,.086);
   for(const y of [.17,.454,.738]){
    o(cream,0,y,0,.632,.048,.587);o(wood,0,y-.027,0,.556,.044,.526);
    for(let i=0;i<6;i++){
     const a=i*Math.PI/3,x=.218*Math.sin(a),z=.212*Math.cos(a);
     o([green,red,brass,blue,violet,'#d3a787'][i],x,y+.071,z,.104,.119,.095);
     o(wood,x,y+.135,z,.091,.036,.087);
     b(cream,x,y+.076,z+.052,.066,.031,.015).rotation.y=a;
    }
   }
   o(brass,0,.895,0,.117,.068,.111);
   return;
  case 'nordicCheeseWire':
   b(dark,0,.065,0,.694,.124,.442);b(wood,0,.157,0,.692,.073,.448);
   b(steel,-.265,.202,0,.076,.074,.322);b(steel,.26,.204,0,.076,.076,.322);
   rod(steel,-.259,.227,-.154,.513,0,.038);rod(steel,.257,.227,.152,.513,0,.038);
   b(steel,0,.512,0,.33,.038,.04);b(dark,.035,.52,0,.211,.045,.047);
   b(cream,0,.282,0,.273,.178,.229);
   for(const [x,y,z] of [[-.097,.289,.119],[.061,.317,.12],[.082,.249,.119],[.044,.371,-.014]])o(brass,x,y,z,.052,.028,.02);
   for(let i=0;i<3;i++)b(brass,-.071+i*.069,.204,.149,.061,.022,.117).rotation.y=i*.17;
   return;
  case 'townMetroSeat':
   b(slate,0,.055,0,.756,.109,.551);
   for(const x of [-.332,.328])b(steel,x,.635,-.129,.051,1.052,.054);
   b(chrome,0,1.171,-.129,.713,.043,.049);
   for(const x of [-.216,0,.216]){
    b(steel,x,1.071,-.112,.029,.155,.034);ring(cream,x,.959,-.091,.06,.055,.021,8);
    b(teal,x,.383,.041,.2,.099,.373);b(teal,x,.537,-.162,.196,.284,.08).rotation.x=-.095;
   }
   b(slate,0,.268,-.019,.584,.13,.37);
   return;
  case 'townPatioHeater':
   o(slate,0,.06,0,.588,.12,.582);o(dark,0,.176,0,.329,.193,.318);
   for(const x of [-.082,.082])for(const z of [-.08,.08])b(steel,x,.54,z,.024,.568,.026);
   o(cream,0,.535,0,.091,.414,.094);o(brass,0,.55,.004,.079,.349,.079);
   o(dark,0,.859,0,.216,.086,.204);o(steel,0,.93,0,.42,.075,.417);o(slate,0,.994,0,.59,.063,.58);
   o(brass,0,1.039,0,.162,.04,.166);
   return;
  case 'townNewspaperKiosk':
   feet(slate,.243,.278,.144);b(teal,0,.267,0,.71,.075,.482);
   for(const [i,y] of [.338,.49,.642,.794].entries()){
    const z=.132-i*.078;
    b(wood,0,y,z,.651,.076,.229).rotation.x=-.32;
    for(const x of [-.214,0,.214]){
     b(i%2?cream:'#d9d6b7',x,y+.073,z,.177,.101,.088).rotation.x=-.32;
     b(slate,x,y+.096,z+.046,.133,.022,.012);
     b(red,x+.039,y+.056,z+.062,.036,.032,.012);
    }
   }
   for(const x of [-.311,.311])b(slate,x,.549,-.086,.059,.587,.098).rotation.x=-.26;
   b(teal,0,.914,-.252,.697,.14,.081);b(cream,0,.921,-.206,.554,.044,.012);
   return;
  case 'townBookReturn':
   b(green,0,.057,0,.72,.113,.541);b(green,0,.452,0,.65,.693,.495);
   b(dark,0,.817,-.013,.676,.065,.489).rotation.x=-.15;
   b(cream,0,.746,.251,.411,.069,.045);
   b(black,0,.695,.257,.419,.053,.042);b(steel,0,.631,.267,.413,.061,.039).rotation.x=-.221;
   for(const [x,c] of [[-.15,violet],[.004,blue],[.119,red]] as const)b(c,x,.682,.295,.116,.03,.157).rotation.y=x*.94;
   b(slate,.208,.304,.252,.134,.245,.034);b(brass,.182,.333,.278,.03,.063,.017);
   o(brass,-.193,.335,.257,.164,.173,.036);b(cream,-.194,.334,.284,.094,.03,.016);
   return;
  case 'townParcelScale':
   b(slate,0,.075,.046,.723,.149,.508);b(steel,0,.167,.057,.718,.047,.49);
   b(slate,-.211,.441,-.181,.099,.541,.102);b(slate,-.109,.751,-.181,.32,.198,.124);
   b(teal,-.109,.756,-.108,.243,.127,.026);o(cream,-.126,.759,-.091,.125,.051,.017);
   for(const x of [-.259,.161])b(black,x,.196,.153,.168,.014,.221);
   b(wood,.089,.317,.084,.319,.245,.258);b(brass,.091,.447,.084,.069,.026,.265);
   b(cream,.144,.452,.139,.09,.014,.097).rotation.y=-.14;
   b(wood,-.199,.269,.15,.193,.131,.141);
   return;
  case 'townLaundryDryer':
   b(slate,0,.062,0,.641,.117,.519);b(steel,0,.56,0,.646,.91,.523);
   b(cream,0,.956,.023,.653,.105,.516);b(slate,-.113,.954,.286,.315,.063,.028);
   o(black,0,.554,.272,.485,.467,.064);o(teal,0,.56,.317,.42,.403,.044);o(navy,0,.559,.347,.357,.347,.029);
   for(const [x,y,c] of [[-.114,.528,red],[-.045,.473,violet],[.078,.509,cream]] as const)o(c,x,y,.367,.203,.104,.025).rotation.z=.25;
   ring(steel,0,.55,.376,.23,.224,.031,16);b(steel,.25,.568,.349,.068,.102,.097);
   o(brass,.205,.953,.295,.081,.083,.036);b(black,.205,.953,.317,.031,.048,.011);
   return;
  case 'schoolGymMats':
   b(steel,0,.055,0,.749,.109,.573);
   for(const x of [-.261,.261])for(const z of [-.194,.194])o(slate,x,.055,z,.09,.092,.091);
   for(let i=0;i<5;i++){
    const y=.149+i*.095,c=[blue,green,red,teal,violet][i];
    b(c,(i%2-.5)*.052,y,0,.711-i*.013,.084,.506).rotation.y=(i%3-1)*.078;
    b(cream,.016,y,.257,.09,.018,.034).rotation.y=i*.11;
   }
   b(slate,.334,.323,-.223,.044,.537,.047);b(slate,.337,.583,-.171,.053,.041,.168);
   return;
  case 'schoolStagePrompter':
   b(dark,0,.053,0,.705,.106,.49);b(wood,-.083,.387,-.09,.091,.581,.111);
   b(dark,-.083,.677,-.031,.448,.057,.294).rotation.x=-.41;
   b(cream,-.17,.724,-.029,.135,.028,.207).rotation.x=-.41;
   b(cream,.004,.735,-.049,.161,.024,.21).rotation.x=-.41;
   for(let i=0;i<4;i++)b(slate,-.033,.756+i*.011,-.121+i*.042,.081,.012,.011).rotation.x=-.41;
   b(slate,.245,.553,-.181,.043,.916,.055);
   rod(slate,.245,.984,.128,1.115,-.181,.032);
   o(brass,.1,1.119,-.158,.138,.086,.104).rotation.z=.30;
   o(cream,.087,1.103,-.102,.088,.054,.031);
   b(red,.23,.257,.103,.135,.284,.145);
   return;
  case 'schoolWaterCycle':
   b(wood,0,.06,0,.696,.119,.479);
   b(navy,0,.622,-.106,.644,.939,.072);b(steel,0,1.105,-.103,.673,.06,.118);
   b(teal,0,.242,-.058,.573,.142,.035);
   for(let i=-2;i<=2;i++)o(cream,i*.076,.83+(2-Math.abs(i))*.034,-.024,.164,.11,.048);
   o(brass,.225,.964,-.022,.093,.094,.048);
   for(let i=-2;i<=2;i++)o(blue,i*.079,.52+Math.sin(i)*.062,-.015,.041,.097,.041).rotation.z=.16;
   for(const x of [-.242,-.168]){
    rod(cream,x,.35,x+.015,.654,-.017,.025);
    rod(cream,x+.015,.654,x-.025,.595,-.017,.026);
   }
   b(green,.16,.323,-.012,.226,.065,.039);b(wood,.217,.383,-.007,.105,.071,.048);
   return;
  case 'schoolDinosaurProject':
   feet(wood,.327,.278,.207);b(wood,0,.37,0,.709,.077,.542);
   b(chestClay,0,.443,.015,.512,.069,.402).rotation.y=-.19;
   const parts=[[0,-.029,0,.116,.149],[-.094,.027,.86,.062,.141],[-.009,.072,.19,.062,.169],[.074,.054,-.59,.062,.145]];
   for(const [x,z,r,w,d] of parts)o(dark,x,.479,z,w,.023,d).rotation.y=r;
   for(const x of [-.27,.27])b(slate,x,.582,-.218,.042,.35,.051);
   b(green,0,.668,-.21,.533,.206,.051);
   o(cream,-.126,.699,-.179,.156,.042,.024).rotation.z=.12;
   for(let i=0;i<4;i++)b(cream,.093,.595+i*.038,-.178,.134,.015,.018);
   b(teal,.244,.426,.198,.093,.025,.115);
   return;
  case 'schoolPotteryKiln':
   b(dark,0,.057,0,.733,.115,.569);
   o(slate,0,.518,-.034,.672,.786,.503);
   o(wood,0,.938,-.033,.414,.129,.434);
   b(slate,0,1.065,-.144,.152,.188,.157);
   ring(slate,0,.545,.229,.234,.271,.062,15);
   o(black,0,.532,.249,.384,.442,.055);
   for(const x of [-.1,.105]){
    o(red,x,.475,.284,.111,.124,.058);o(brass,x,.534,.288,.091,.037,.051);
   }
   b(steel,-.284,.499,.207,.079,.085,.132);b(steel,-.281,.633,.204,.079,.085,.132);
   o(brass,.292,.627,.207,.084,.081,.045);
   return;
  case 'schoolCleanupSink':
   feet(slate,.443,.303,.186);b(steel,0,.492,0,.77,.099,.558);
   b(slate,0,.545,-.015,.505,.031,.286);
   for(const x of [-.206,.206])b(teal,x,.576,-.017,.052,.064,.297);
   for(const z of [-.157,.14])b(teal,0,.572,z,.454,.055,.041);
   o(teal,0,.566,-.008,.393,.024,.238);
   b(steel,0,.715,-.214,.061,.272,.065);
   b(steel,.023,.848,-.124,.072,.059,.218);
   b(slate,.023,.825,-.016,.061,.072,.069);
   for(const [i,x] of [.162,.228,.296].entries()){
    o(i===1?teal:cream,x,.631,.209,.065,.166,.069);o(i===1?green:blue,x,.718,.211,.057,.031,.06);
   }
   b(brass,-.28,.556,.193,.114,.045,.102);
   return;
 }
}
