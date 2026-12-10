/** Public transport, textile trades, experimental learning and retro household designs. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_FIFTEEN={
 railLuggageBench:item(['駅の荷ほどき台','Station luggage bench','えきの にほどきだい'],'🧳',123,0),
 railBogieCutaway:item(['車輪台車の断面模型','Rail bogie cutaway','しゃりんだいしゃの だんめん もけい'],'🚋',151,0),
 railTramCollector:item(['市電の集電アーム模型','Tram current-collector model','しでんの しゅうでんアーム もけい'],'🚉',146,1),
 railTicketAlbum:item(['古い乗車券の資料台','Rail ticket archive display','ふるい じょうしゃけんの しりょうだい'],'🎫',116,1),
 railHoseCoupler:item(['鉄道の空気ホース連結見本','Rail air-hose coupler display','てつどうの くうきホースの みほん'],'🔗',129,2),
 railSignalDesk:item(['駅員の信号切り替え卓','Station signal control desk','えきいんの しんごう きりかえだく'],'🚦',149,2),
 textileDressForm:item(['仕立屋のトルソー台','Dressmaker’s fitting form','したてやの トルソーだい'],'👗',137,0),
 textileLacePillow:item(['ボビンレースの丸枕台','Bobbin lace pillow stand','ボビンレースの まくらだい'],'🧵',118,0),
 textileBasketShaper:item(['かご編みの型取り台','Basket-weaving mold bench','かごあみの かたとりだい'],'🧺',125,1),
 textileFoldingGuide:item(['洋裁の布たたみ見本台','Fabric folding guide rack','ようさいの ぬのたたみ みほんだい'],'📐',105,1),
 textileRugBeater:item(['じゅうたん手入れの立て枠','Rug airing and beating stand','じゅうたん ていれの たてわく'],'🪢',120,2),
 textileIndigoTub:item(['藍染め工房の色見台','Indigo dye sampling station','あいぞめこうぼうの いろみだい'],'💙',141,2),
 schoolInertiaTrack:item(['理科室のビー玉慣性レール','Classroom marble inertia track','りかしつの ビーだま かんせいレール'],'🔵',136,0),
 schoolStringLab:item(['音の高さを比べる弦の実験台','Classroom string pitch lab','おとの たかさを くらべる げんの だい'],'🎵',131,0),
 schoolKaleidoscope:item(['理科室の万華鏡投影機','Classroom kaleidoscope projector','りかしつの まんげきょう とうえいき'],'🔺',150,1),
 schoolSwitchCircuit:item(['明かりとスイッチの実験板','Classroom lamp and switch board','あかりと スイッチの じっけんばん'],'💡',126,1),
 schoolAirPiston:item(['空気の圧力を比べる模型','Classroom air pressure demonstrator','くうきの あつりょく くらべ もけい'],'💨',142,2),
 schoolPendulumWave:item(['左右に揺れる振り子の実験台','Classroom pendulum wave frame','さゆうに ゆれる ふりこの じっけんだい'],'⚖️',144,2),
 retroCanisterVacuum:item(['丸型のレトロ掃除機','Retro canister vacuum','まるがたの レトロ そうじき'],'🧹',132,0),
 retroTapeRecorder:item(['オープンリールの録音機','Retro open-reel recorder','オープンリールの ろくおんき'],'🎙️',147,0),
 retroSlideDeskViewer:item(['写真のスライド閲覧器','Retro slide viewer','しゃしんの スライド えつらんき'],'📷',120,1),
 retroRecordCleaner:item(['レコード盤の手洗い台','Hand-operated record cleaning bath','レコードばんの てあらいだい'],'💿',126,1),
 retroMixerCup:item(['食堂のクリーム泡立て台','Diner milkshake mixer','しょくどうの クリーム あわだてだい'],'🥤',115,2),
 retroBottleCapper:item(['古い飲み物屋の瓶ふた締め','Retro bottle capping press','ふるい のみものやの びんふたしめ'],'🍾',138,2),
} as const;
export type IndoorFurnitureWaveFifteen=keyof typeof INDOOR_FURNITURE_WAVE_FIFTEEN;
export const isIndoorFurnitureWaveFifteen=(id:string):id is IndoorFurnitureWaveFifteen=>Object.hasOwn(INDOOR_FURNITURE_WAVE_FIFTEEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveFifteen(id:IndoorFurnitureWaveFifteen,b:Piece,o:Piece){
 const wood='#b2825d',dark='#6c4548',cloud='#f0e0b9',ink='#46536b',steel='#93a7aa',bronze='#c69559',green='#73a594',mint='#9ac5aa',rose='#d89297',red='#b95e70',blue='#77a2b4',lilac='#9e82ae',ironish='#81999e',slate='#657885';
 const feet=(c:string,h:number,w:number,d:number)=>{for(const x of [-w,w])for(const z of [-d,d])b(c,x,h/2,z,.068,h,.065);};
 const beam=(c:string,x:number,y:number,X:number,Y:number,z:number,d:number)=>{b(c,(x+X)/2,(y+Y)/2,z,d,Math.hypot(X-x,Y-y),d).rotation.z=-Math.atan2(X-x,Y-y);};
 const ring=(c:string,x:number,y:number,z:number,a:number,e:number,q:number,k=12)=>{
  for(let i=0;i<k;i++){
   const t=i*Math.PI*2/k,dx=a*Math.cos(t),dy=-e*Math.sin(t);
   b(c,x+a*Math.sin(t),y+e*Math.cos(t),z,Math.hypot(dx,dy)*Math.PI*2.14/k,q,q).rotation.z=Math.atan2(dy,dx);
  }
 };
 switch(id){
 case 'railLuggageBench':
  feet(ink,.297,.298,.173);b(steel,0,.31,0,.741,.054,.481);
  for(let i=-4;i<=4;i++)b(wood,0,.359,i*.05,.713,.046,.04);
  for(const x of [-.313,.313]){b(steel,x,.499,-.198,.029,.297,.039);b(ink,x,.643,-.127,.04,.042,.17);}
  b(wood,-.121,.484,.051,.325,.198,.236);b(dark,-.119,.59,.051,.192,.061,.212);
  for(const x of [-.202,-.04])b(bronze,x,.504,.18,.035,.178,.021);
  b(red,.182,.458,.067,.208,.15,.197);b(cloud,.182,.528,.068,.156,.023,.162);
  b(dark,.179,.548,.067,.065,.031,.032);return;
 case 'railBogieCutaway':
  b(wood,0,.063,0,.748,.124,.571);
  for(const x of [-.237,.237]){
   b(steel,x,.152,0,.068,.071,.514);
   for(const z of [-.178,.178]){
    o(ink,x,.303,z,.102,.265,.265);
    o(steel,x+Math.sign(x)*.043,.304,z,.046,.202,.203);
    o(bronze,x+Math.sign(x)*.063,.304,z,.045,.078,.079);
   }
  }
  b(steel,0,.338,-.181,.56,.077,.069);b(steel,0,.338,.181,.56,.079,.067);
  b(ink,0,.474,0,.438,.116,.49);b(blue,0,.555,0,.366,.069,.419);
  for(const x of [-.121,.121])for(let i=0;i<5;i++)o(red,x,.412+i*.022,.029,.11,.018,.129);
  b(cloud,0,.167,.239,.217,.038,.064).rotation.x=.17;return;
 case 'railTramCollector':
  b(ink,0,.055,0,.723,.11,.519);b(steel,0,.158,0,.688,.085,.472);
  for(const z of [-.139,.139]){
   beam(steel,-.196,.214,.196,.618,z,.049);beam(steel,.196,.618,-.088,.953,z,.043);
   beam(steel,.171,.217,-.153,.523,z,.042);beam(steel,-.153,.523,.171,.938,z,.04);
   o(bronze,-.153,.524,z,.091,.093,.091);o(bronze,.196,.623,z,.087,.085,.081);
  }
  b(ink,.027,.967,0,.37,.039,.377);b(steel,.033,1.004,0,.438,.032,.394);
  b(mint,-.123,.21,.121,.184,.026,.088);return;
 case 'railTicketAlbum':
  feet(dark,.328,.289,.183);b(wood,0,.368,0,.734,.079,.478);
  b(ink,0,.543,-.064,.685,.317,.108).rotation.x=-.55;
  b(cloud,0,.568,.006,.614,.257,.032).rotation.x=-.55;
  for(let i=0;i<10;i++){
   const x=(i%5-2)*.11,y=.543+Math.floor(i/5)*.092,z=.06-Math.floor(i/5)*.057;
   b([red,bronze,green,lilac,blue][i%5],x,y,z,.089,.063,.018).rotation.x=-.55;
   b(cloud,x+.009,y+.009,z+.013,.05,.014,.012).rotation.x=-.55;
  }
  b(bronze,-.289,.506,.092,.057,.058,.047);b(bronze,.289,.506,.092,.057,.058,.047);
  o(ink,.14,.444,.169,.141,.069,.095);return;
 case 'railHoseCoupler':
  b(ink,0,.06,0,.663,.117,.448);
  for(const x of [-.256,.256])b(steel,x,.497,-.087,.049,.822,.053);
  b(steel,0,.896,-.088,.556,.067,.109);
  for(const x of [-.176,.176]){
   ring(ink,x,.629,.006,.101,.209,.039,16);
   o(bronze,x,.466,.04,.094,.111,.089);
  }
  b(red,-.142,.426,.09,.078,.062,.104);
  b(green,.152,.426,.095,.077,.062,.104);
  b(steel,0,.315,.115,.387,.061,.177);
  b(cloud,0,.356,.139,.192,.022,.075).rotation.x=.22;return;
 case 'railSignalDesk':
  feet(ink,.386,.283,.169);b(steel,0,.432,0,.724,.097,.48);
  b(ink,0,.539,-.08,.656,.149,.308).rotation.x=-.22;
  for(let i=-2;i<=2;i++){
   const x=i*.105;
   b(steel,x,.608,-.032,.063,.034,.158).rotation.x=-.22;
   b(ink,x,.668,-.007,.026,.113,.031).rotation.x=i*.2;
   o(i%2?green:red,x,.726,-.008+i*.008,.066,.072,.062);
  }
  b(ink,0,.806,-.177,.569,.163,.085);
  for(let i=-2;i<=2;i++)o(i%2?mint:bronze,i*.094,.809,-.127,.058,.058,.022);
  return;
 case 'textileDressForm':
  o(wood,0,.059,0,.568,.113,.462);
  for(let i=0;i<3;i++)b(dark,0,.093,0,.07,.055,.513).rotation.y=i*Math.PI/3;
  b(steel,0,.373,0,.053,.587,.053);
  o(cloud,0,.676,0,.293,.259,.217);o(cloud,0,.806,0,.319,.217,.222);
  o(wood,0,.99,0,.079,.118,.089);
  o(rose,-.11,.861,-.001,.119,.128,.175).rotation.z=.22;
  for(let i=0;i<5;i++)b(lilac,-.059+i*.021,.738+i*.033,.111,.034,.108,.026).rotation.z=-.51;
  b(green,0,.652,.105,.239,.034,.028);return;
 case 'textileLacePillow':
  feet(dark,.168,.26,.157);b(wood,0,.211,0,.697,.073,.452);
  o(blue,0,.412,0,.525,.325,.431).rotation.x=-.52;
  o(cloud,0,.506,.111,.324,.044,.214).rotation.x=-.53;
  for(let i=-4;i<=4;i++){
   const x=i*.042;
   beam(cloud,x*.63,.48,x,.33,.216,.011);
   o(wood,x,.308,.224,.031,.084,.033).rotation.z=i*.106;
   o(bronze,x,.531,.164+Math.abs(i)*.009,.016,.021,.019);
  }
  o(rose,-.237,.259,-.083,.104,.076,.106);return;
 case 'textileBasketShaper':
  feet(dark,.332,.284,.173);b(wood,0,.38,0,.737,.089,.484);
  o(wood,0,.541,-.043,.367,.235,.331);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   b(bronze,.179*Math.sin(a),.546,-.043+.147*Math.cos(a),.02,.281,.024).rotation.z=Math.sin(a)*.25;
  }
  o(cloud,0,.662,-.043,.369,.035,.336);
  o(cloud,0,.609,-.043,.339,.031,.306);
  for(const x of [-.214,.218])o(green,x,.443,.144,.147,.068,.111);
  b(steel,.207,.449,.135,.173,.024,.038).rotation.y=-.37;return;
 case 'textileFoldingGuide':
  b(dark,0,.062,0,.712,.124,.408);
  for(const x of [-.29,.29])b(wood,x,.533,-.083,.062,.887,.086);
  b(wood,0,.912,-.136,.656,.089,.163);
  for(const [i,y] of [.388,.585,.784].entries()){
   b(steel,0,y,-.031,.634,.034,.087);
   b([mint,rose,lilac][i],-.091,y-.032,.017,.298,.077,.177);
   b(cloud,.136,y+.015,.03,.147,.038,.188).rotation.y=-.27;
   b(bronze,.147,y+.039,.073,.055,.017,.115).rotation.y=.42;
  }
  b(ironish,0,.319,.157,.412,.054,.108);return;
 case 'textileRugBeater':
  b(wood,0,.062,0,.737,.123,.525);
  for(const x of [-.295,.294])b(dark,x,.575,-.084,.064,.932,.071);
  b(wood,0,1.04,-.083,.674,.061,.112);
  b(red,-.077,.656,-.004,.427,.631,.061);
  for(let i=-2;i<=2;i++){
   b(cloud,-.078+i*.077,.651,.035,.043,.172,.023).rotation.z=.71;
   b(mint,-.077+i*.077,.835,.034,.041,.115,.021).rotation.z=-.71;
  }
  b(cloud,-.077,.351,.023,.412,.043,.069);
  ring(bronze,.221,.708,.048,.079,.138,.018,10);
  beam(wood,.219,.589,.279,.297,.062,.039);return;
 case 'textileIndigoTub':
  b(wood,0,.056,0,.715,.111,.502);
  for(const y of [.167,.302,.431])o(wood,-.079,y,.012,.386+y*.17,.178,.383+y*.12);
  o(ink,-.079,.53,.012,.42,.039,.419);o(blue,-.079,.55,.012,.34,.027,.339);
  for(const x of [-.272,.229])b(dark,x,.664,-.086,.047,.838,.06);
  b(wood,-.019,1.087,-.086,.575,.054,.065);
  for(let i=0;i<3;i++){
   const x=-.207+i*.152;
   b(blue,x,.944,.006,.103,.246,.044).rotation.z=i*.08-.07;
   b(i===1?cloud:lilac,x,.865,.031,.098,.04,.015);
  }
  o(ink,.247,.259,.142,.119,.156,.109);return;
 case 'schoolInertiaTrack':
  feet(wood,.275,.299,.159);b(wood,0,.313,0,.75,.075,.449);
  for(let i=0;i<10;i++){
   const x=-.306+i*.068,y=.347+(9-i)**2*.0033;
   b(blue,x,y,.074,.091,.064,.166).rotation.z=-.45+(i*.04);
   for(const z of [.007,.14])b(steel,x,y+.043,z,.092,.029,.024).rotation.z=-.45+i*.04;
  }
  o(rose,-.246,.646,.074,.085,.085,.085);o(bronze,.296,.411,.073,.059,.058,.059);
  b(ink,-.257,.425,-.057,.043,.379,.089);b(red,.221,.402,-.101,.121,.041,.063);
  b(cloud,.221,.426,-.097,.094,.016,.047);return;
 case 'schoolStringLab':
  feet(wood,.327,.282,.154);b(dark,0,.372,0,.74,.102,.456);
  b(wood,0,.461,-.037,.704,.081,.359);
  for(let i=0;i<6;i++){
   const z=-.136+i*.041;
   b(bronze,0,.514,z,.602,.008,.009);
   const x=-.158+i*.054;
   b(i%2?steel:cloud,x,.503,z,.03,.054,.035);
  }
  for(const x of [-.300,.30])b(ink,x,.516,-.034,.038,.059,.284);
  b(steel,-.121,.539,.143,.197,.036,.053).rotation.y=.39;
  o(rose,.219,.528,.155,.091,.04,.083);return;
 case 'schoolKaleidoscope':
  b(ink,0,.057,0,.689,.112,.501);b(steel,0,.19,-.011,.368,.162,.317);
  b(ink,0,.478,-.047,.362,.311,.324).rotation.x=.2;
  o(blue,0,.533,.138,.233,.23,.171);o(mint,0,.535,.211,.193,.184,.071);
  ring(steel,0,.543,.245,.106,.105,.023,12);
  for(const [x,y,c] of [[-.047,.527,rose],[.048,.527,lilac],[0,.599,bronze]] as const){
   b(c,x,y,.255,.057,.071,.024).rotation.z=x*9;
  }
  b(steel,-.289,.52,-.18,.036,.538,.04);
  b(cloud,-.227,.833,-.167,.224,.188,.034).rotation.z=.15;
  b(lilac,-.227,.833,-.143,.079,.087,.019).rotation.z=-.42;return;
 case 'schoolSwitchCircuit':
  feet(ink,.224,.278,.181);b(wood,0,.268,0,.722,.085,.483);
  b(ink,0,.641,-.109,.678,.661,.085);
  b(cloud,0,.648,-.053,.592,.579,.034);
  for(const x of [-.233,.236]){
   b(red,x,.628,-.023,.018,.424,.019);
   b(steel,x,.813,-.009,.052,.052,.036);
  }
  b(ink,0,.829,-.015,.475,.019,.021);
  b(ink,0,.427,-.013,.479,.021,.02);
  for(const [x,y] of [[-.153,.814],[.109,.815]]){
   o(bronze,x,y,.036,.092,.123,.087);o(cloud,x,y+.031,.055,.075,.074,.048);
  }
  b(steel,-.051,.457,.041,.095,.036,.058);beam(ink,-.089,.458,-.01,.518,.068,.025);
  b(green,.149,.49,.039,.116,.152,.052);b(steel,.148,.563,.055,.092,.038,.056);return;
 case 'schoolAirPiston':
  feet(wood,.309,.266,.153);b(wood,0,.353,0,.698,.083,.459);
  for(const [x,y,c] of [[-.162,.664,blue],[.173,.554,green]] as const){
   o(steel,x,.439,-.04,.197,.073,.193);
   b(c,x,y,-.04,.143,(y-.465)*2,.129);
   o(mint,x,y+.131,-.041,.136,.057,.139);
   b(steel,x,y+.218,-.039,.049,.213,.051);
   b(ink,x,y+.318,-.039,.139,.039,.082);
   for(let i=0;i<4;i++)b(cloud,x+.038,y-.058+i*.048,.031,.028+i%2*.024,.012,.016);
  }
  b(ink,0,.47,-.101,.371,.031,.032);
  b(green,0,.412,.147,.285,.046,.099);return;
 case 'schoolPendulumWave':
  b(wood,0,.058,0,.742,.115,.488);
  for(const x of [-.308,.309])b(steel,x,.553,-.063,.067,.881,.072);
  b(steel,0,1.006,-.064,.678,.067,.106);
  for(let i=-3;i<=3;i++){
   const x=i*.083,y=.254+(i+3)*.061,z=-.01;
   beam(ink,x,.991,x+Math.sin(i)*.037,y,z,.012);
   o(i%2?bronze:blue,x+Math.sin(i)*.037,y-.023,z,.086,.087,.085);
  }
  b(cloud,0,.16,.134,.346,.037,.106);b(red,0,.185,.145,.142,.017,.057);return;
 case 'retroCanisterVacuum':
  o(steel,-.13,.167,.025,.441,.262,.357);o(blue,-.13,.282,.025,.438,.213,.346);
  for(const z of [-.153,.21])o(ink,-.174,.122,z,.192,.159,.08);
  o(ink,-.233,.309,.076,.101,.064,.097);
  o(steel,.05,.259,.031,.110,.104,.104);
  for(let i=0;i<10;i++){
   const a=i*Math.PI/11;
   o(ink,.159+Math.sin(a)*.085,.271+Math.sin(a)*.146,-.043+Math.cos(a)*.134,.056,.053,.057);
  }
  beam(steel,.212,.385,.294,.19,.071,.038);
  b(blue,.282,.1,.143,.212,.051,.118);b(ink,.291,.066,.14,.253,.044,.143);return;
 case 'retroTapeRecorder':
  b(dark,0,.091,0,.652,.182,.49);b(wood,0,.448,-.087,.662,.57,.176);
  b(ink,0,.451,.015,.615,.487,.037);
  for(const x of [-.159,.16]){
   ring(steel,x,.503,.054,.121,.124,.021,14);
   for(let i=0;i<3;i++)b(steel,x,.503,.054,.019,.223,.019).rotation.z=i*Math.PI/3;
   o(ink,x,.502,.071,.063,.063,.028);o(bronze,x,.502,.085,.029,.029,.018);
  }
  b(slate,0,.349,.084,.193,.061,.026);b(steel,0,.228,.113,.596,.069,.119);
  for(let i=0;i<5;i++)b(i===2?red:ink,-.196+i*.098,.259,.149,.063,.034,.058);
  o(bronze,.231,.319,.065,.071,.073,.045);return;
 case 'retroSlideDeskViewer':
  feet(wood,.236,.252,.15);b(wood,0,.279,0,.669,.088,.453);
  b(red,-.09,.431,-.041,.332,.274,.296).rotation.x=-.22;
  b(steel,-.089,.466,.118,.269,.205,.056).rotation.x=-.22;
  b(ink,-.09,.467,.153,.196,.142,.028).rotation.x=-.22;
  b(blue,-.092,.478,.174,.143,.106,.017).rotation.x=-.22;
  o(cloud,-.067,.493,.189,.054,.053,.014);
  b(ink,.165,.355,.101,.214,.049,.204).rotation.y=-.2;
  for(let i=0;i<3;i++){
   b(cloud,.151+i*.023,.392+i*.016,.095,.151,.022,.143).rotation.y=i*.14-.2;
   b(rose,.16+i*.023,.408+i*.016,.095,.089,.014,.081).rotation.y=i*.14-.2;
  }
  b(bronze,-.113,.584,-.079,.137,.02,.079);return;
 case 'retroRecordCleaner':
  feet(dark,.274,.263,.172);b(wood,0,.313,0,.681,.073,.473);
  b(blue,0,.429,-.027,.483,.157,.299);
  b(ink,0,.516,-.028,.431,.034,.239);
  o(ink,0,.636,-.006,.329,.331,.037);ring(steel,0,.635,.017,.141,.141,.012);
  o(rose,0,.64,.026,.092,.09,.025);o(cloud,0,.64,.041,.031,.031,.011);
  for(const x of [-.167,.167])b(steel,x,.581,-.008,.044,.171,.095);
  beam(steel,.173,.622,.281,.729,.012,.032);o(wood,.294,.736,.035,.085,.063,.061);
  b(cloud,.197,.385,.152,.18,.054,.098);return;
 case 'retroMixerCup':
  b(rose,0,.061,0,.603,.121,.431);b(dark,-.071,.483,-.096,.09,.713,.102);
  o(rose,.034,.791,-.082,.346,.193,.196);o(steel,.037,.69,-.061,.242,.059,.159);
  b(steel,.094,.541,-.052,.056,.263,.053);o(steel,.094,.433,-.056,.164,.12,.15);
  o(blue,.095,.336,-.043,.202,.26,.181);o(steel,.095,.461,-.042,.204,.04,.188);
  b(ink,-.213,.152,.136,.13,.062,.069);o(bronze,-.217,.179,.144,.065,.048,.059);
  o(cloud,.249,.135,.088,.117,.126,.116);b(red,.246,.2,.084,.048,.021,.054);
  return;
 case 'retroBottleCapper':
  b(dark,0,.068,0,.73,.135,.502);b(steel,0,.143,0,.688,.05,.465);
  for(const x of [-.22,.221])b(steel,x,.457,-.101,.058,.617,.072);
  b(ink,0,.768,-.102,.519,.081,.123);
  b(steel,0,.685,-.072,.053,.154,.053);o(bronze,0,.585,-.069,.136,.09,.119);
  beam(steel,.026,.811,.272,.951,-.074,.044);o(dark,.288,.96,-.064,.084,.081,.076);
  for(const [x,z,c] of [[-.164,.12,green],[0,-.077,rose],[.179,.14,blue]] as const){
   o(c,x,.289,z,.127,.235,.126);o(c,x,.423,z,.071,.091,.074);
   o(bronze,x,.476,z,.077,.034,.076);b(cloud,x,.302,z+.066,.078,.064,.014);
  }
  return;
 }
}
