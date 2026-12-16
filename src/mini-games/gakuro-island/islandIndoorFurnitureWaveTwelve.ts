/** Twenty-four room-scale original pieces inspired by regional homes and everyday work. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWELVE={
 coastalLensPedestal:item(['灯台のフレネルレンズ模型','Lighthouse Fresnel lens display','とうだいの フレネルレンズ もけい'],'💡',147,0),
 coastalGlassShadowbox:item(['浜辺のシーグラス標本台','Beach glass collection case','はまべの シーグラス ひょうほんだい'],'🫧',112,0),
 coastalShellPolisher:item(['貝殻磨き職人の作業台','Shell polishing station','かいがらみがきの さぎょうだい'],'🐚',126,1),
 coastalNetShuttle:item(['漁師の網すき作業台','Net-making shuttle bench','りょうしの あみすき さぎょうだい'],'🪢',110,1),
 coastalFishBreadOven:item(['漁港の魚形パン焼き台','Harbor fish-shaped bread griddle','ぎょこうの さかながた パンやきだい'],'🥐',123,2),
 coastalBootDryer:item(['港の長靴干し台','Harbor boot drying stand','みなとの ながぐつ ほしだい'],'👢',104,2),
 ruralOrchardLadder:item(['果樹園の三脚はしご','Orchard tripod ladder','かじゅえんの さんきゃく はしご'],'🪜',109,0),
 ruralMilkStrainer:item(['牧場のミルクこし台','Dairy milk straining stand','ぼくじょうの ミルクこしだい'],'🥛',125,0),
 ruralHayBaler:item(['農家の手結び干し草箱','Hand-tied hay-bale box','のうかの てむすび ほしくさばこ'],'🌾',118,1),
 ruralFeedScoopRack:item(['納屋のえさすくい掛け','Barn feed-scoop rack','なやの えさすくい かけ'],'🥄',95,1),
 ruralPoultryFeeder:item(['鶏小屋のえさ入れ見本','Henhouse feeder display','とりごやの えさいれ みほん'],'🐔',101,2),
 ruralPotatoSizer:item(['農家のじゃがいも選別板','Farm potato sizing tray','のうかの じゃがいも せんべつだい'],'🥔',114,2),
 retroSalonHood:item(['レトロ理髪店のフード乾燥椅子','Retro salon hood chair','レトロの フードかんそう いす'],'💇',154,0),
 retroHotelKeyCarousel:item(['古いホテルの鍵回転棚','Retro hotel key carousel','ふるい ホテルの かぎ かいてんだな'],'🔑',128,0),
 retroFilmSplicer:item(['映写室のフィルムつなぎ台','Retro film splicing table','えいしゃしつの フィルム つなぎだい'],'🎞️',139,1),
 retroPneumaticMail:item(['レトロ商店の空気配達管模型','Pneumatic shop-mail model','レトロしょうてんの くうき はいたつかん もけい'],'📨',148,1),
 retroCashRegister:item(['レトロ市場の手回しレジ','Crank-operated market till','レトロいちばの てまわし レジ'],'🧾',143,2),
 retroDeskRadio:item(['ダイヤル式の卓上ラジオ','Retro tabletop radio','ダイヤルしきの たくじょう ラジオ'],'📻',108,2),
 schoolWeatherDesk:item(['理科室の雨量と風の観測台','School rainfall and wind station','りかしつの うりょうと かぜの かんそくだい'],'🌦️',136,0),
 schoolFolioTrolley:item(['図書室の大型絵本ワゴン','Library picture-book trolley','としょしつの おおがた えほんワゴン'],'📚',114,0),
 schoolWindTunnel:item(['紙飛行機の風洞模型','Paper airplane wind-tunnel model','かみひこうきの ふうどう もけい'],'✈️',149,1),
 schoolMagnetCompass:item(['理科室の磁針観察台','School compass demonstration','りかしつの じしん かんさつだい'],'🧲',123,1),
 schoolGymFlipScore:item(['体育館の得点めくり台','Gym flip scoreboard','たいいくかんの とくてん めくりだい'],'🏅',104,2),
 schoolFirstAidTrainer:item(['保健室の応急手当練習台','First-aid training case','ほけんしつの おうきゅうてあて れんしゅうだい'],'🩹',131,2),
} as const;
export type IndoorFurnitureWaveTwelve=keyof typeof INDOOR_FURNITURE_WAVE_TWELVE;
export const isIndoorFurnitureWaveTwelve=(id:string):id is IndoorFurnitureWaveTwelve=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWELVE,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTwelve(id:IndoorFurnitureWaveTwelve,b:Piece,o:Piece){
 const wood='#ae805e',dark='#744950',ink='#473a55',blue='#5d8ca8',teal='#679c91',mint='#9ac8b5',cream='#f3dfb7',red='#c16e79',rose='#de9a9b',brass='#cca061',steel='#899fa6',violet='#917eac',slate='#546875',tooth='#fff1ca',greenish='#a2b282';
 const feet=(c:string,h:number,x:number,z:number)=>{
  for(const a of [-x,x])for(const d of [-z,z])b(c,a,h/2,d,.066,h,.067);
 };
 const beam=(c:string,x:number,y:number,X:number,Y:number,z:number,q:number)=>{
  b(c,(x+X)/2,(y+Y)/2,z,q,Math.hypot(X-x,Y-y),q).rotation.z=-Math.atan2(X-x,Y-y);
 };
 const ring=(c:string,x:number,y:number,z:number,a:number,e:number,q:number,k=12)=>{
  for(let i=0;i<k;i++){
   const t=i*Math.PI*2/k,dx=a*Math.cos(t),dy=-e*Math.sin(t);
   b(c,x+a*Math.sin(t),y+e*Math.cos(t),z,Math.hypot(dx,dy)*Math.PI*2.14/k,q,q).rotation.z=Math.atan2(dy,dx);
  }
 };
 switch(id){
  case 'coastalLensPedestal':
   b(blue,0,.067,0,.633,.131,.577);b(dark,0,.244,-.085,.319,.259,.308);
   for(const x of [-.247,.247])b(brass,x,.569,-.029,.048,.702,.18);
   o(steel,0,.705,-.056,.441,.435,.266);
   o(teal,0,.711,.078,.398,.396,.098);o(mint,0,.712,.136,.317,.32,.071);
   for(const d of [.061,.133,.205])ring(cream,0,.71,.179-d*.145,d,d,.016);
   b(brass,0,.937,-.058,.508,.068,.226);o(brass,0,1.028,-.067,.116,.122,.122);
   o(blue,0,.708,.165,.093,.096,.043);
   return;
  case 'coastalGlassShadowbox':
   feet(dark,.296,.29,.142);b(wood,0,.33,0,.704,.076,.421);
   b(wood,0,.619,-.117,.716,.553,.078);
   b(ink,0,.624,-.068,.623,.463,.029);
   for(const y of [.392,.54,.72,.879])b(wood,0,y,-.036,.707,.034,.115);
   for(const x of [-.334,.334])b(wood,x,.627,-.043,.038,.533,.109);
   for(let i=0;i<15;i++){
    const x=-.238+(i%5)*.118,y=.466+Math.floor(i/5)*.152+(i%2)*.019;
    b([mint,teal,cream,violet,blue][(i*3)%5],x,y,.017,.064+(i%3)*.011,.062+(i%4)*.009,.027).rotation.z=i*.71;
   }
   return;
  case 'coastalShellPolisher':
   feet(dark,.385,.294,.191);b(wood,0,.428,0,.747,.081,.567);
   b(blue,.017,.494,.041,.42,.056,.335);
   o(ink,-.137,.614,-.061,.23,.201,.195);
   o(steel,.023,.639,-.063,.135,.219,.223);o(cream,.063,.64,-.063,.092,.165,.173);
   b(ink,.177,.498,-.139,.193,.064,.14);
   for(let i=-2;i<=2;i++)o(rose,.162+i*.026,.49,.111+Math.abs(i)*.02,.077,.083,.071).rotation.y=-i*.27;
   b(steel,-.233,.51,.139,.212,.022,.037).rotation.y=.21;
   o(brass,-.266,.49,-.21,.07,.027,.079);
   return;
  case 'coastalNetShuttle':
   feet(dark,.285,.282,.201);b(wood,0,.32,.009,.716,.068,.544);
   for(const x of [-.282,.282])b(wood,x,.564,-.191,.059,.458,.068);
   b(wood,0,.788,-.19,.654,.052,.084);
   for(let i=-3;i<=3;i++)b(cream,i*.069,.573,-.083,.016,.429,.019).rotation.x=-.49-i*.052;
   for(const y of [.418,.488,.563,.64,.704])b(brass,0,y,-.102-(y-.55)*.48,.443,.011,.017);
   b(teal,.138,.394,.166,.054,.031,.224).rotation.y=.58;
   o(cream,-.204,.413,.157,.165,.118,.154);o(wood,-.203,.479,.156,.056,.02,.054);
   return;
  case 'coastalFishBreadOven':
   b(steel,0,.101,0,.661,.202,.457);b(blue,0,.235,0,.677,.065,.469);
   b(ink,0,.351,-.119,.498,.2,.083).rotation.x=-.27;
   b(steel,0,.494,-.161,.512,.091,.102);
   b(ink,0,.31,.028,.484,.063,.303);
   for(const [x,z] of [[-.137,.014],[.12,.052]]){
    for(const y of [.353,.425]){
     o(y<.39?brass:dark,x,y,z,.181,.041,.107);
     b(y<.39?brass:dark,x+.09,y,z,.076,.033,.073).rotation.y=.36;
    }
    o(cream,x-.049,.385,z,.039,.037,.044);
   }
   b(dark,.04,.482,.146,.269,.064,.049);
   b(brass,.26,.299,.158,.134,.053,.109);
   return;
  case 'coastalBootDryer':
   b(steel,0,.055,0,.647,.111,.474);b(blue,0,.13,0,.594,.056,.427);
   for(const x of [-.23,.23])b(wood,x,.403,-.112,.053,.502,.056);
   b(wood,0,.642,-.112,.518,.066,.09);
   for(const [x,z,c] of [[-.217,.021,red],[-.082,.022,red],[.083,.081,teal],[.221,.079,teal]] as const){
    b(steel,x,.45,z,.039,.371,.04).rotation.x=-.448;
    o(c,x,.421,z,.131,.217,.138).rotation.x=-.4;
    o(c,x,.516,z+.057,.132,.101,.221).rotation.x=-.34;
    o(dark,x,.552,z+.085,.135,.038,.211).rotation.x=-.34;
   }
   for(let i=-2;i<=2;i++)b(mint,i*.108,.166,.119,.017,.027,.161);
   return;
  case 'ruralOrchardLadder':
   for(const x of [-1,1]){
    beam(wood,x*.31,.07,x*.125,1.116,.149,.061);
    o(brass,x*.31,.045,.17,.105,.087,.125);
   }
   b(dark,0,.466,-.091,.061,.931,.065).rotation.x=.52;
   o(steel,0,.051,-.317,.117,.102,.122);
   for(let i=0;i<7;i++)b(wood,0,.19+i*.132,.185-i*.014,.487-i*.031,.04,.063);
   b(dark,0,1.14,.095,.353,.092,.133);
   b(teal,.233,.374,-.145,.211,.119,.218);
   for(const [x,c] of [[.174,red],[.277,greenish], [.236,brass]] as const)o(c,x,.459,-.153,.075,.075,.082);
   return;
  case 'ruralMilkStrainer':
   feet(dark,.373,.27,.162);b(wood,0,.408,0,.677,.068,.492);
   for(const x of [-.144,.132])b(steel,x,.574,-.08,.046,.306,.048);
   o(steel,0,.748,-.071,.342,.1,.333);o(cream,0,.774,-.071,.278,.079,.262);
   o(steel,0,.657,-.07,.103,.109,.111);
   o(slate,0,.501,-.067,.237,.146,.225);o(cream,0,.577,-.065,.183,.021,.175);
   o(steel,.234,.497,.128,.135,.14,.142);b(steel,.316,.523,.127,.05,.064,.046);
   o(cream,-.241,.487,.103,.112,.122,.115);o(teal,-.241,.557,.103,.057,.04,.067);
   return;
  case 'ruralHayBaler':
   feet(wood,.224,.261,.157);b(dark,0,.267,0,.685,.087,.482);
   for(const x of [-.306,.306])b(wood,x,.427,0,.057,.254,.429);
   for(const z of [-.203,.203])b(wood,0,.406,z,.566,.204,.043);
   b(brass,.015,.465,0,.526,.226,.378);
   for(let i=-3;i<=3;i++)b(cream,i*.076,.589,.001,.013,.012,.368).rotation.y=i*.053;
   for(const x of [-.162,.161])b(teal,x,.598,0,.031,.013,.361);
   b(wood,-.259,.651,-.141,.056,.293,.073);b(wood,.242,.651,-.141,.057,.293,.073);
   b(dark,0,.762,-.141,.561,.066,.105);b(steel,.179,.767,.137,.035,.035,.51);
   b(wood,.179,.766,.391,.067,.05,.066);
   return;
  case 'ruralFeedScoopRack':
   b(dark,0,.051,0,.686,.1,.418);
   for(const x of [-.278,.278])b(wood,x,.507,-.094,.066,.842,.074);
   b(wood,0,.896,-.094,.615,.087,.12);
   for(const [x,c,r] of [[-.183,brass,.033],[0,steel,-.052],[.195,cream,.066]] as const){
    b(dark,x,.723,-.04,.036,.205,.037).rotation.z=r;
    o(c,x,.575,-.013,.158,.183,.138).rotation.x=-.32;
    o(dark,x,.531,.058,.106,.07,.025);
   }
   b(teal,0,.189,0,.496,.164,.256);b(mint,0,.282,0,.501,.036,.266);
   o(brass,.115,.31,0,.042,.054,.042);
   return;
  case 'ruralPoultryFeeder':
   o(wood,0,.055,0,.724,.109,.646);o(steel,0,.146,.019,.608,.075,.526);
   o(slate,0,.196,.019,.471,.043,.419);
   o(red,0,.474,-.045,.357,.503,.353);
   o(steel,0,.72,-.045,.386,.075,.376);o(steel,0,.785,-.046,.265,.058,.259);
   o(dark,0,.836,-.046,.077,.063,.073);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    o(i%2?brass:cream,.222*Math.sin(a),.233,.02+.192*Math.cos(a),.053,.033,.05);
   }
   return;
  case 'ruralPotatoSizer':
   feet(dark,.376,.29,.184);b(wood,0,.452,-.044,.711,.084,.538).rotation.x=.25;
   for(const x of [-.348,.348])b(wood,x,.495,-.039,.041,.097,.546).rotation.x=.25;
   for(let i=-3;i<=3;i++){
    b(cream,i*.094,.501,-.028,.028+(i+3)*.006,.04,.512).rotation.x=.25;
   }
   for(const [x,y,z,r] of [[-.217,.581,.153,.067],[-.112,.577,.123,.092],[.143,.537,-.052,.119],[.235,.52,-.131,.137],[.038,.611,.201,.13]])o(wood,x,y,z,r,r*.76,r*.88);
   b(teal,0,.226,.096,.421,.221,.321);
   b(mint,0,.347,.096,.465,.035,.348);
   return;
  case 'retroSalonHood':
   o(steel,0,.055,0,.619,.109,.408);o(dark,-.078,.283,.087,.092,.327,.091);
   o(red,-.078,.429,.094,.371,.099,.317);b(red,-.078,.564,-.039,.349,.278,.088).rotation.x=-.25;
   for(const x of [-.261,.098]){
    b(dark,x,.534,.084,.044,.191,.045);b(red,x,.609,.074,.053,.067,.261);
   }
   b(steel,.231,.555,-.124,.057,1.007,.06);
   b(steel,.085,1.061,-.106,.352,.048,.064);
   o(violet,-.076,1.052,-.061,.37,.234,.29);o(ink,-.071,.981,-.035,.277,.1,.26).rotation.x=.29;
   o(rose,.081,1.061,.041,.104,.103,.026);
   return;
  case 'retroHotelKeyCarousel':
   o(dark,0,.071,0,.649,.141,.59);b(steel,0,.445,0,.068,.634,.064);o(wood,0,.76,0,.561,.089,.519);
   o(cream,0,.841,0,.477,.061,.444);o(red,0,.889,0,.215,.057,.197);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=.219*Math.sin(a),z=.202*Math.cos(a),y=.617-.042*(i%3);
    b(brass,x,.695,z,.021,.109,.024);
    b(i%2?teal:red,x,y,z,.069,.132,.034).rotation.y=a;
    o(brass,x,y+.048,z,.04,.038,.041);b(brass,x+.033,y-.073,z,.023,.101,.026).rotation.z=-.12;
   }
   return;
  case 'retroFilmSplicer':
   feet(dark,.418,.284,.174);b(wood,0,.459,0,.736,.077,.477);
   b(steel,0,.511,0,.575,.043,.329);b(ink,0,.534,-.037,.539,.027,.055);
   for(const [x,y,r] of [[-.213,.675,.127],[.219,.703,.155]]){
    b(steel,x,(y+.516)*.5,-.083,.043,y-.516,.061);
    ring(steel,x,y,-.083,r,r*.94,.022);
    for(let i=0;i<3;i++)b(i%2?cream:steel,x,y,-.083,.017,r*1.82,.019).rotation.z=i*Math.PI/3;
    o(ink,x,y,-.051,.044,.045,.035);
   }
   b(red,0,.549,.123,.115,.051,.15);b(dark,0,.604,.044,.044,.039,.162).rotation.x=-.49;
   o(brass,0,.631,.136,.069,.036,.036);
   return;
  case 'retroPneumaticMail':
   b(wood,0,.059,0,.735,.118,.47);b(dark,-.249,.561,-.043,.12,1.02,.135);
   o(steel,-.245,1.1,-.043,.217,.137,.176);b(steel,-.034,1.127,-.043,.429,.111,.125);
   o(steel,.218,1.079,-.043,.174,.171,.163);b(steel,.216,.84,-.044,.119,.395,.127);
   b(red,.216,.52,-.024,.284,.337,.173);b(ink,.216,.525,.074,.189,.225,.057);
   o(brass,.216,.535,.107,.113,.168,.056);o(cream,.217,.576,.139,.082,.055,.03);
   b(teal,-.208,.27,.059,.264,.235,.159);b(brass,-.211,.315,.152,.085,.049,.043);
   o(brass,.223,.263,.019,.225,.104,.166);
   return;
  case 'retroCashRegister':
   b(wood,0,.083,0,.735,.164,.502);b(red,0,.237,-.019,.633,.164,.438);
   b(cream,0,.222,.217,.491,.079,.051);o(brass,0,.23,.251,.103,.039,.033);
   b(red,0,.356,-.025,.596,.156,.356).rotation.x=-.12;
   b(ink,-.033,.418,.098,.465,.034,.268).rotation.x=-.16;
   for(let i=0;i<18;i++){
    const x=-.224+(i%6)*.071,z=.006+Math.floor(i/6)*.08;
    o(i%3===0?brass:cream,x,.447-z*.16,z,.052,.026,.053);
   }
   b(brass,-.153,.538,-.146,.042,.189,.048);b(ink,-.15,.633,-.14,.249,.095,.085);
   for(let i=-1;i<=1;i++)b(cream,-.15+i*.056,.632,-.091,.039,.046,.015);
   beam(steel,.303,.296,.402,.346,.015,.029);o(dark,.407,.35,.039,.072,.052,.104);
   return;
  case 'retroDeskRadio':
   for(const x of [-.228,.228])b(dark,x,.048,0,.125,.095,.344);
   b(dark,0,.226,-.033,.625,.306,.366);b(wood,0,.406,-.071,.615,.087,.297);
   b(wood,0,.249,.167,.621,.309,.09);
   o(brass,-.142,.249,.217,.241,.241,.041);o(ink,-.14,.249,.245,.205,.203,.017);
   for(let i=-3;i<=3;i++)b(cream,-.14,.248+i*.023,.258,.18-Math.abs(i)*.023,.014,.014);
   b(cream,.14,.324,.232,.208,.087,.037);
   for(let i=-3;i<=3;i++)b(dark,.139+i*.025,.331,.253,.011,.029-i%2*.008,.011);
   for(const x of [.09,.211])o(steel,x,.215,.233,.078,.075,.052);
   beam(steel,.241,.445,.349,.694,-.139,.022);
   return;
  case 'schoolWeatherDesk':
   feet(dark,.369,.288,.199);b(wood,0,.407,0,.702,.077,.541);
   o(steel,-.222,.477,.051,.165,.061,.168);o(blue,-.222,.661,.052,.15,.343,.159);
   for(let i=0;i<8;i++)b(cream,-.212,.53+i*.036,.132,i%2?.038:.066,.014,.012);
   b(steel,.169,.687,-.101,.049,.439,.058);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    b(steel,.168+.072*Math.sin(a),.916,-.1+.065*Math.cos(a),.023,.027,.158).rotation.y=a;
    o(red,.168+.151*Math.sin(a),.936,-.1+.151*Math.cos(a),.075,.068,.073);
   }
   b(teal,0,.482,.168,.141,.04,.127);o(cream,0,.517,.165,.105,.019,.101);
   return;
  case 'schoolFolioTrolley':
   for(const x of [-.245,.245])for(const z of [-.178,.178])o(ink,x,.065,z,.103,.129,.126);
   b(steel,0,.155,0,.681,.053,.441);
   for(const x of [-.306,.306])b(wood,x,.315,0,.052,.317,.469);
   b(wood,0,.255,.209,.558,.156,.055);
   b(wood,0,.306,-.207,.57,.268,.063);
   for(const x of [-.313,.313])b(steel,x,.523,-.211,.035,.282,.042);
   b(steel,0,.662,-.211,.666,.041,.046);
   for(let i=0;i<8;i++){
    const c=[teal,rose,blue,cream][i%4];
    b(c,-.211+i*.058,.449+Math.sin(i)*.034,.013,.048,.446,.292).rotation.z=-.09;
    b(cream,-.211+i*.058,.604+Math.sin(i)*.034,.168,.04,.073,.024);
   }
   return;
  case 'schoolWindTunnel':
   b(ink,0,.067,0,.763,.134,.539);b(steel,0,.173,0,.714,.062,.456);
   for(const x of [-.253,.253]){
    for(const z of [-.186,.186])b(steel,x,.375,z,.05,.359,.051);
    b(steel,x,.556,0,.049,.05,.395);
   }
   b(steel,0,.557,-.187,.557,.043,.048);b(steel,0,.557,.186,.557,.047,.045);
   o(blue,-.299,.359,0,.134,.328,.345);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;b(cream,-.206,.358+.08*Math.cos(a),-.08*Math.sin(a),.037,.144,.031).rotation.x=a;
   }
   b(cream,.064,.36,.025,.257,.024,.097).rotation.y=.12;
   b(cream,.028,.36,.114,.19,.023,.073).rotation.y=-.28;
   b(cream,.067,.36,-.056,.198,.023,.072).rotation.y=.488;
   b(teal,.077,.484,.008,.022,.135,.024);
   b(red,.203,.238,.15,.084,.035,.051);
   return;
  case 'schoolMagnetCompass':
   feet(wood,.31,.271,.154);b(wood,0,.346,0,.669,.065,.448);
   o(steel,0,.421,-.035,.507,.069,.497);o(cream,0,.46,-.035,.466,.023,.461);
   o(dark,0,.472,-.035,.348,.012,.342);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    b(cream,.176*Math.sin(a),.49,-.034+.176*Math.cos(a),.021,.019,.059).rotation.y=a;
   }
   for(const [x,z,c] of [[-.047,.053,blue],[.057,-.12,red]] as const)b(c,x,.5,z,.06,.019,.19).rotation.y=-.52;
   o(brass,.004,.506,-.031,.065,.036,.063);
   b(red,-.232,.426,.143,.112,.038,.051);b(blue,-.236,.427,.2,.112,.038,.05);
   return;
  case 'schoolGymFlipScore':
   for(const x of [-.282,.285]){
    b(slate,x,.046,0,.109,.092,.473);
    b(steel,x,.388,-.059,.048,.686,.051).rotation.x=.133;
   }
   b(steel,0,.728,-.075,.703,.055,.122);
   for(const [x,c] of [[-.254,red],[-.088,red],[.087,blue],[.253,blue]] as const){
    o(steel,x,.695,-.017,.071,.106,.071);
    b(c,x,.562,.008,.154,.237,.04).rotation.x=-.23;
    b(ink,x,.539,.058,.088,.133,.02).rotation.x=-.23;
    b(cream,x+.026,.54,.073,.019,.105,.018).rotation.x=-.23;
    if(x>0) b(cream,x-.023,.49,.088,.058,.018,.013);
   }
   b(wood,0,.259,.073,.586,.078,.143);
   return;
  case 'schoolFirstAidTrainer':
   feet(dark,.369,.273,.201);b(wood,0,.413,.006,.703,.083,.528);
   b(teal,0,.521,-.012,.494,.121,.339);b(mint,0,.704,-.153,.495,.319,.049).rotation.x=-.24;
   b(cream,0,.576,.022,.435,.061,.27);
   o(rose,-.119,.625,.041,.187,.061,.179);
   b(red,.155,.621,-.009,.123,.033,.026);b(red,.154,.623,-.01,.026,.033,.124);
   o(cream,-.103,.66,.091,.091,.054,.087);b(steel,.089,.625,.106,.112,.043,.063).rotation.y=.25;
   b(steel,.269,.48,.127,.158,.038,.127);b(tooth,.262,.503,.129,.074,.014,.095);
   return;
 }
}
