/** Original market, studio, ranger and natural history objects; placement is one tile. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_FOURTEEN={
 marketJamPacker:item(['市場のジャム瓶詰め台','Market jam bottling station','いちばの ジャム びんづめだい'],'🍓',126,0),
 marketPlantCart:item(['市場の鉢植え運搬台','Market plant trolley','いちばの はちうえ はこびだい'],'🪴',114,0),
 marketLabelRoller:item(['市場の値札ローラー台','Market price label roller','いちばの ねふだローラーだい'],'🏷️',103,1),
 marketTextileBolts:item(['布屋の反物立て','Market fabric bolt stand','ぬのやの たんものたて'],'🧵',122,1),
 marketCoffeeSorter:item(['コーヒー豆の選り分け台','Coffee bean sorting table','コーヒーまめの よりわけだい'],'☕',119,2),
 marketBreadCooler:item(['パン工房の焼きたて冷まし棚','Bakery cooling rack','パンこうぼうの やきたて さましだな'],'🥖',129,2),
 studioMiniatureSet:item(['アトリエの路地裏ジオラマ','Studio alleyway diorama','アトリエの ろじうら ジオラマ'],'🏘️',148,0),
 studioPortraitBust:item(['アトリエの肖像彫刻台','Portrait sculpture stand','アトリエの しょうぞう ちょうこくだい'],'🗿',138,0),
 studioMarblingBath:item(['紙のマーブル染め水盤','Paper marbling bath','かみの マーブルぞめ すいばん'],'🎨',133,1),
 studioEtchingSlant:item(['版画工房の斜め彫り板','Slanted engraving support','はんがこうぼうの ななめ ほりいた'],'🪵',112,1),
 studioClayRoller:item(['陶芸室の土のばし機','Clay slab roller','とうげいしつの つちのばしき'],'🏺',144,2),
 studioPatchworkSampler:item(['パッチワーク見本枠','Patchwork sampler frame','パッチワークの みほんわく'],'🪡',116,2),
 lodgeRangerPackStand:item(['山小屋の登山パック置き場','Ranger backpack stand','やまごやの とざんパック おきば'],'🎒',124,0),
 lodgeTopoAccordion:item(['山小屋の折りたたみ地形図','Folding relief map stand','やまごやの おりたたみ ちけいず'],'🗺️',137,0),
 lodgeThermograph:item(['山小屋の自記温度計','Mountain thermograph','やまごやの じきおんどけい'],'🌡️',130,1),
 lodgeWaterfallGauge:item(['山の滝と水位の模型','Mountain waterfall gauge model','やまの たきと すいいの もけい'],'🏞️',149,1),
 lodgeRescueCable:item(['山岳救助のケーブル訓練架','Rescue cable training display','さんがくきゅうじょの ケーブル くんれんみほん'],'🪢',142,2),
 lodgeSignCarver:item(['山小屋の道標彫り台','Trail sign carving bench','やまごやの みちしるべ ほりだい'],'🪧',121,2),
 natureCanopyEar:item(['森の集音ホーン','Woodland listening horn','もりの しゅうおんホーン'],'🎺',152,0),
 natureFeatherFan:item(['野鳥の羽根見本の台','Wild-bird feather display','やちょうの はね みほんの だい'],'🪶',122,0),
 natureBatNursery:item(['コウモリの巣箱断面模型','Bat roost cutaway','コウモリの すばこ だんめん もけい'],'🦇',141,1),
 natureButterflyMorph:item(['蝶の羽化の見本枠','Butterfly emergence display','ちょうの うか みほんわく'],'🦋',137,1),
 natureTracksTray:item(['けものの足跡観察砂盤','Animal tracks observation tray','けものの あしあと かんさつ すなばん'],'🐾',120,2),
 naturePondDipTable:item(['水辺の生き物観察水盤','Pond-dipping observation station','みずべの いきもの かんさつすいばん'],'🔎',145,2),
} as const;
export type IndoorFurnitureWaveFourteen=keyof typeof INDOOR_FURNITURE_WAVE_FOURTEEN;
export const isIndoorFurnitureWaveFourteen=(id:string):id is IndoorFurnitureWaveFourteen=>Object.hasOwn(INDOOR_FURNITURE_WAVE_FOURTEEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveFourteen(id:IndoorFurnitureWaveFourteen,b:Piece,o:Piece){
 const oak='#b18463',dark='#6d514e',ink='#473c58',iron='#748d98',mint='#91bea7',green='#71967c',sea='#739eb4',cream='#f2deb4',gold='#cca061',rose='#d28286',violet='#a184b0',red='#a95665',clay='#b98674',ice='#b7dac4',wooden='#a77755',steel='#75838b';
 const feet=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.067,h,.068);};
 const stick=(c:string,x:number,y:number,X:number,Y:number,z:number,d:number)=>{b(c,(x+X)/2,(y+Y)/2,z,d,Math.hypot(X-x,Y-y),d).rotation.z=-Math.atan2(X-x,Y-y);};
 const ring=(c:string,x:number,y:number,z:number,a:number,e:number,q:number,k=12)=>{
  for(let i=0;i<k;i++){
   const t=i*Math.PI*2/k,dx=a*Math.cos(t),dy=-e*Math.sin(t);
   b(c,x+a*Math.sin(t),y+e*Math.cos(t),z,Math.hypot(dx,dy)*Math.PI*2.14/k,q,q).rotation.z=Math.atan2(dy,dx);
  }
 };
 switch(id){
  case 'marketJamPacker':
   feet(dark,.375,.29,.202);b(oak,0,.414,0,.728,.073,.544);
   b(iron,-.204,.476,-.116,.123,.063,.268);b(iron,-.206,.684,-.151,.045,.384,.045);
   b(gold,-.097,.844,-.147,.251,.037,.062);
   o(rose,-.015,.782,-.142,.189,.129,.165);o(iron,-.016,.675,-.143,.048,.141,.048);
   for(const [x,z,c] of [[-.016,-.143,rose],[.172,.104,violet],[-.204,.103,red],[.221,-.172,rose]] as const){
    o(c,x,.514,z,.114,.124,.109);o(cream,x,.585,z,.123,.038,.121);b(cream,x,.514,z+.057,.078,.045,.012);
   }
   b(mint,-.007,.461,.151,.145,.023,.111).rotation.y=-.24;return;
  case 'marketPlantCart':
   for(const x of [-.264,.264])for(const z of [-.153,.153])o(ink,x,.066,z,.093,.13,.107);
   for(const x of [-.29,.289])b(iron,x,.365,-.092,.047,.558,.043).rotation.x=-.252;
   b(iron,0,.651,-.167,.615,.046,.055);
   for(const [i,z] of [-.173,0,.163].entries()){
    const y=.321-i*.077;b(oak,0,y,z,.682,.053,.17);
    for(const x of [-.191,.061,.216]){
     o(clay,x,y+.081,z,.134,.119,.133);o(dark,x,y+.156,z,.115,.035,.117);
     for(const k of [-1,1])o(i===0?green:mint,x+k*.028,y+.219,z,.089,.078,.071).rotation.z=k*.52;
    }
   }
   b(iron,0,.134,.084,.679,.056,.287);return;
  case 'marketLabelRoller':
   b(dark,0,.054,0,.672,.107,.399);b(oak,0,.128,0,.651,.056,.372);
   for(const [x,r,y,z] of [[-.204,.091,.285,-.031],[-.016,.114,.41,-.115],[.189,.086,.542,-.188]]){
    b(iron,x,y*.57,z,.041,y*.88,.039);o(cream,x,y,z,.169,r*2,r*2);o(gold,x+.093,y,z,.027,r*.91,r*.91);
    b(cream,x,y-.04,z+.147,.152,.021,.176).rotation.x=-.6;
    b(rose,x,y-.07,z+.212,.061,.019,.041).rotation.x=-.6;
   }
   o(iron,.281,.553,-.188,.091,.078,.082);b(dark,.296,.513,-.168,.068,.095,.061).rotation.z=.48;
   return;
  case 'marketTextileBolts':
   b(oak,0,.063,0,.747,.126,.485);b(dark,0,.171,-.131,.696,.087,.222);
   for(const x of [-.323,.324])b(dark,x,.472,-.156,.05,.722,.068);
   b(oak,0,.814,-.152,.697,.064,.074);
   for(let i=0;i<6;i++){
    const x=-.266+i*.106,c=[sea,rose,violet,cream,green,clay][i],a=(i-2.5)*.064;
    b(c,x,.47+Math.sin(i)*.079,-.008,.093,.572+i*.012,.176).rotation.z=a;
    b(cream,x,.762+Math.sin(i)*.079,.004,.076,.023,.137).rotation.z=a;
    for(const y of [.319,.41,.52])b(i%2?gold:mint,x+(y-.46)*-a,y,.086,.081,.028,.02).rotation.z=a;
   }
   b(oak,0,.283,.133,.682,.057,.046);return;
  case 'marketCoffeeSorter':
   feet(dark,.337,.28,.164);b(oak,0,.378,0,.693,.066,.439);
   o(iron,-.126,.552,-.043,.409,.25,.373).rotation.x=-.28;
   o(dark,-.13,.648,-.017,.359,.056,.304).rotation.x=-.27;
   for(let i=0;i<17;i++){
    const x=-.258+(i%6)*.047,z=-.101+Math.floor(i/6)*.069;
    o([oak,dark,gold][i%3],x,.682-z*.27,z,.049,.031,.039).rotation.y=i*.21;
   }
   b(iron,.136,.504,-.052,.171,.042,.046);b(oak,.249,.451,-.049,.061,.144,.041);
   o(cream,.224,.437,.143,.141,.086,.131);o(red,.223,.486,.143,.112,.022,.107);
   return;
  case 'marketBreadCooler':
   for(const x of [-.298,.298])for(const z of [-.157,.157])b(iron,x,.526,z,.047,1.015,.048);
   for(const [i,y] of [.185,.407,.635,.864].entries()){
    b(iron,0,y,0,.652,.046,.396);
    for(let j=0;j<4;j++){
     const x=-.218+j*.146;o(i%2?gold:oak,x,y+.056,.016,.115,.077,i%2?.343:.19).rotation.y=j*.09;
     for(let k=-1;k<=1;k++)b(cream,x+.006,y+.094,.016+k*.043,.073,.014,.027).rotation.y=.32;
    }
   }
   for(const x of [-.311,.309])o(dark,x,.056,.158,.087,.111,.112);
   return;
  case 'studioMiniatureSet':
   feet(ink,.269,.279,.183);b(oak,0,.307,0,.72,.074,.574);
   b(iron,0,.372,0,.682,.061,.52);b(clay,0,.413,.089,.529,.026,.192);
   for(const [x,y,z,w,c] of [[-.196,.539,-.087,.184,rose],[.012,.586,-.132,.209,sea],[.213,.532,-.055,.151,green]] as const){
    b(c,x,y,z,w,.25,.183);b(dark,x,y+.152,z,w+.029,.059,.217);
    b(cream,x,y+.044,z+.101,.058,.057,.016);
    b(dark,x,y-.073,z+.102,.045,.114,.016);
   }
   o(green,-.224,.48,.174,.123,.092,.115);b(gold,.218,.531,.142,.029,.215,.03);o(cream,.219,.645,.143,.065,.049,.067);
   return;
  case 'studioPortraitBust':
   b(dark,0,.074,0,.532,.147,.524);b(oak,0,.31,0,.288,.338,.268);b(dark,0,.491,0,.411,.075,.374);
   o(iron,0,.552,.007,.331,.061,.319);
   o(cream,0,.646,.023,.341,.182,.261);o(cream,-.027,.775,.01,.13,.178,.129);
   o(cream,-.031,.929,.017,.218,.284,.207).rotation.z=.14;
   o(oak,-.048,1.019,-.008,.226,.167,.207).rotation.z=.16;
   o(cream,-.03,.912,.118,.07,.077,.066);o(dark,-.099,.953,.104,.032,.031,.018);
   b(gold,0,.45,.17,.178,.061,.026);return;
  case 'studioMarblingBath':
   feet(dark,.327,.287,.2);b(oak,0,.373,0,.741,.084,.555);
   b(iron,0,.436,0,.632,.066,.433);b(sea,0,.477,0,.573,.019,.378);
   for(const x of [-.302,.302])b(iron,x,.488,0,.045,.055,.416);
   for(const z of [-.207,.206])b(iron,0,.488,z,.581,.055,.045);
   for(let i=0;i<10;i++){
    const a=i*Math.PI*.2;
    o([ice,cream,violet,rose][i%4],Math.sin(a)*.174,.49,.086*Math.cos(a),.154,.012,.071).rotation.y=-a+.54;
   }
   b(wooden,-.202,.496,.135,.258,.029,.039).rotation.y=.45;
   o(cream,.216,.547,-.151,.108,.098,.097);o(red,.216,.598,-.151,.056,.021,.053);return;
  case 'studioEtchingSlant':
   for(const x of [-.284,.284]){
    b(oak,x,.049,-.018,.107,.097,.429);b(dark,x,.276,-.137,.06,.455,.069);
   }
   b(oak,0,.493,-.041,.669,.073,.501).rotation.x=-.56;
   b(iron,-.01,.531,.008,.497,.032,.332).rotation.x=-.56;
   for(let i=-2;i<=2;i++)b(gold,i*.071,.549+i*.023,.04-i*.046,.022,.024,.211).rotation.x=-.56;
   b(cream,-.232,.471,.165,.077,.063,.159).rotation.z=-.11;
   b(ink,.21,.521,.082,.17,.03,.027).rotation.y=.81;
   return;
  case 'studioClayRoller':
   feet(dark,.308,.288,.17);b(oak,0,.355,0,.748,.078,.508);
   for(const x of [-.284,.286])b(iron,x,.505,-.074,.051,.219,.12);
   o(iron,0,.537,-.078,.571,.119,.122);
   o(iron,0,.631,-.075,.561,.093,.094);
   b(clay,.022,.417,.064,.405,.056,.282);
   for(let i=-2;i<=2;i++)b(dark,i*.073,.449,.167,.025,.012,.054).rotation.y=i*.17;
   ring(gold,.307,.619,-.075,.101,.104,.025,10);
   b(wooden,.282,.703,-.033,.163,.048,.042);b(iron,-.285,.645,-.07,.091,.056,.107);
   return;
  case 'studioPatchworkSampler':
   feet(dark,.208,.278,.145);
   for(const x of [-.297,.298])b(oak,x,.582,-.1,.059,.851,.066);
   b(oak,0,.956,-.1,.665,.048,.092);b(cream,0,.66,-.071,.557,.493,.04);
   for(let i=0;i<16;i++){
    const x=(i%4-1.5)*.128,y=.496+Math.floor(i/4)*.108;
    b([red,sea,gold,green,violet][(i+Math.floor(i/4))%5],x,y,-.043,.102,.08,.023);
    b(cream,x,y,-.024,.062,.014,.012).rotation.z=i%2?.58:-.58;
   }
   b(oak,0,.361,-.076,.641,.051,.138);return;
  case 'lodgeRangerPackStand':
   b(dark,0,.052,0,.735,.103,.481);
   for(const x of [-.281,.281])b(oak,x,.621,-.096,.06,1.039,.074);
   b(oak,0,1.138,-.097,.626,.063,.112);b(oak,0,.286,.028,.655,.075,.313);
   o(green,-.139,.637,.035,.241,.413,.195);
   b(green,-.139,.704,.14,.208,.106,.081);b(cream,-.137,.688,.198,.13,.025,.024);
   for(const x of [-.204,-.079])ring(dark,x,.611,-.022,.053,.188,.027,10);
   b(wooden,.193,.661,.051,.04,.732,.044).rotation.z=-.13;
   b(wooden,.241,.666,.095,.035,.749,.039).rotation.z=.12;
   o(rose,.202,.992,.057,.067,.103,.061);return;
  case 'lodgeTopoAccordion':
   feet(dark,.303,.288,.17);b(wooden,0,.342,0,.737,.077,.489);
   for(const [i,x] of [-.231,-.074,.083,.232].entries()){
    b(cream,x,.444,0,.169,.033,.359).rotation.z=i%2?.24:-.24;
    for(let j=0;j<4;j++)o([sea,mint,gold,green][(i+j)%4],x+.018*Math.cos(j),.466+j*.015,-.116+j*.068,.122-j*.012,.018,.069).rotation.y=j*.19;
   }
   o(sea,-.223,.514,.001,.092,.018,.1);b(iron,.224,.487,.152,.197,.025,.026).rotation.y=-.44;
   o(cream,.278,.492,-.19,.097,.031,.089);
   return;
  case 'lodgeThermograph':
   b(oak,0,.058,0,.659,.115,.465);b(iron,0,.252,-.026,.628,.27,.403);
   for(const x of [-.302,.302])b(iron,x,.53,-.041,.038,.304,.345);
   b(iron,0,.696,-.039,.635,.043,.359);
   o(cream,-.064,.491,.031,.304,.206,.204);o(gold,-.064,.491,.134,.279,.197,.037);
   for(let i=-3;i<=3;i++)b(rose,-.064,.496+i*.021,.157,.207,.008,.011).rotation.z=i*.11;
   b(dark,.182,.49,.005,.087,.11,.082);stick(dark,.166,.517,-.022,.593,.106,.023);
   o(cream,-.027,.595,.113,.039,.027,.049);
   return;
  case 'lodgeWaterfallGauge':
   b(dark,0,.052,0,.746,.104,.558);b(iron,0,.123,0,.681,.056,.512);
   b(clay,-.183,.516,-.114,.261,.746,.237);b(green,-.162,.862,-.125,.271,.063,.257);
   b(oak,.043,.316,-.111,.252,.369,.237);b(green,.043,.506,-.121,.26,.077,.267);
   b(sea,-.108,.699,.044,.134,.321,.024);b(ice,-.02,.419,.052,.156,.196,.025);
   o(sea,.078,.177,.115,.452,.061,.271);
   for(let i=0;i<6;i++)b(cream,.246,.183+i*.049,.186,.037+i%2*.032,.011,.021);
   b(iron,.276,.329,.171,.071,.345,.049);o(cream,-.081,.263,.119,.08,.055,.076);
   return;
  case 'lodgeRescueCable':
   b(dark,0,.054,0,.752,.108,.441);
   for(const x of [-.272,.272]){
    b(oak,x,.551,-.061,.069,.951,.096);b(iron,x,.234,-.044,.124,.047,.167);
   }
   b(wooden,0,1.037,-.062,.626,.067,.079);
   stick(iron,-.267,.957,.266,.675,-.018,.032);
   ring(iron,-.151,.887,.018,.056,.053,.022,9);
   ring(gold,.147,.736,.038,.063,.049,.028,9);
   b(red,.147,.599,.038,.026,.164,.028);
   b(iron,.147,.472,.048,.197,.071,.147);
   for(const x of [.089,.207])b(cream,x,.509,.078,.042,.061,.072);
   b(oak,-.146,.31,.118,.203,.058,.166);b(rose,-.145,.361,.11,.179,.046,.145);
   return;
  case 'lodgeSignCarver':
   feet(dark,.338,.286,.184);b(wooden,0,.386,0,.745,.087,.53);
   b(wooden,-.002,.583,-.135,.669,.309,.062);
   b(iron,0,.53,-.101,.543,.042,.048);
   for(const x of [-.207,0,.207]){
    b(iron,x,.61,-.092,.024,.156,.029).rotation.z=-.23;
    o(wooden,x+.017,.686,-.075,.071,.104,.078).rotation.z=-.22;
   }
   b(green,.032,.447,.096,.332,.027,.166).rotation.y=.14;
   b(cream,.034,.466,.099,.175,.019,.038).rotation.y=.14;
   b(cream,.118,.468,.072,.07,.019,.032).rotation.y=-.55;
   b(cream,.123,.469,.124,.063,.018,.034).rotation.y=.89;
   return;
  case 'natureCanopyEar':
   o(dark,0,.063,0,.668,.124,.498);
   b(oak,-.195,.558,-.083,.058,.853,.075);
   stick(dark,-.196,.595,.12,.795,-.057,.046);
   for(let i=0;i<6;i++){
    const d=.118+i*.051;
    o(i%2?gold:clay,-.084+i*.066,.606+i*.055,-.045,d*.78,d,d*.96).rotation.z=.57;
   }
   ring(gold,.236,.873,.025,.203,.21,.034,16);
   o(ink,.236,.873,-.007,.376,.387,.027);
   o(green,-.072,.158,.1,.158,.072,.117);return;
  case 'natureFeatherFan':
   b(oak,0,.064,0,.713,.126,.484);b(dark,0,.297,-.079,.398,.343,.218);
   b(wooden,0,.493,-.066,.505,.069,.261);
   for(let i=-3;i<=3;i++){
    const a=i*.143,y=.686+Math.cos(i*.7)*.091;
    b(cream,i*.064,y,.026,.02,.379,.023).rotation.z=-a;
    o([clay,green,ink,rose,violet,sea,gold][i+3],i*.093,y+.13,.026,.067,.264,.049).rotation.z=-a;
    b(cream,i*.091,y+.193,.047,.043,.034,.016).rotation.z=-a;
   }
   b(cream,0,.334,.055,.21,.094,.022);
   return;
  case 'natureBatNursery':
   b(dark,0,.053,0,.655,.105,.524);b(wooden,0,.64,-.13,.518,.942,.146);
   for(const x of [-.236,.236])b(oak,x,.632,-.051,.092,.881,.297);
   b(oak,0,1.102,-.067,.593,.076,.339);b(dark,0,.876,-.005,.467,.054,.242);
   for(const [x,y] of [[-.128,.737],[.085,.682]]){
    o(dark,x,y,-.021,.142,.191,.099);
    for(const k of [-1,1]){
     o(ink,x+k*.076,y-.016,-.014,.132,.087,.071).rotation.z=k*.46;
     o(dark,x+k*.022,y-.089,.005,.035,.061,.045).rotation.z=k*.35;
    }
   }
   b(cream,0,.31,.128,.433,.123,.069).rotation.x=.48;
   b(rose,0,.327,.166,.213,.036,.018).rotation.x=.48;
   return;
  case 'natureButterflyMorph':
   feet(dark,.32,.273,.142);b(oak,0,.362,0,.708,.083,.463);
   b(wooden,0,.692,-.147,.663,.615,.092);
   b(cream,0,.712,-.09,.583,.509,.031);
   b(green,-.197,.745,-.05,.039,.284,.046).rotation.z=-.20;
   o(mint,-.157,.741,-.023,.061,.131,.05).rotation.z=.27;
   o(green,-.201,.676,-.021,.065,.083,.029);
   o(dark,.171,.754,-.029,.031,.199,.048);
   for(const k of [-1,1]){
    o(rose,.171+k*.07,.813,-.033,.119,.148,.062).rotation.z=k*.51;
    o(violet,.171+k*.055,.702,-.029,.097,.101,.053).rotation.z=-k*.42;
    o(gold,.171+k*.08,.813,.001,.05,.051,.019);
   }
   b(gold,0,.512,-.058,.231,.037,.024);return;
  case 'natureTracksTray':
   feet(dark,.34,.293,.188);b(oak,0,.396,0,.749,.103,.525);
   b(clay,0,.455,0,.651,.045,.433);
   for(const [x,z,r] of [[-.166,-.107,.112],[.074,-.014,.087],[-.059,.117,.121],[.217,.133,.104]]){
    o(dark,x,.482,z,r,.014,r*.84);
    for(let i=-1;i<=1;i++)o(dark,x+i*r*.28,.484,z-r*.49,r*.25,.018,r*.26);
   }
   b(cream,-.287,.498,-.145,.121,.032,.174).rotation.y=.13;
   b(iron,-.267,.527,.142,.177,.034,.026).rotation.y=.38;
   o(gold,-.198,.551,.116,.081,.041,.08);
   return;
  case 'naturePondDipTable':
   feet(iron,.347,.286,.163);b(oak,0,.393,0,.734,.09,.538);
   o(iron,-.071,.464,.011,.496,.064,.405);o(sea,-.07,.51,.011,.445,.037,.361);
   for(const [x,z] of [[-.257,-.045],[-.139,.118],[.065,-.112]])o(green,x,.538,z,.077,.031,.061);
   o(ink,-.073,.54,.04,.067,.037,.043).rotation.y=.33;
   ring(gold,.146,.681,.052,.119,.102,.026,11);
   o(ice,.147,.681,.056,.187,.158,.022);
   stick(wooden,.216,.608,.298,.529,.052,.036);
   b(steel,-.239,.545,.135,.197,.03,.037).rotation.y=-.35;
   o(cream,.256,.474,-.141,.114,.065,.125);
   return;
 }
}
