/** Original furniture for coastal homes, a farmhouse kitchen and a small flat. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_SEVENTEEN_B={
 coastDwellingPortholeNook:item(['海辺の丸窓ベンチ','Coastal porthole seat','うみべの まるまど ベンチ'],'🪟',132,0),
 coastDwellingSeaglassLantern:item(['積みシーグラスの行灯','Stacked sea-glass lantern','つみ シーグラスの あんどん'],'🏮',88,0),
 coastDwellingRinseTub:item(['浜帰りの足洗い桶','Beach entry foot-rinse tub','はまがえりの あしあらいおけ'],'🪣',102,0),
 coastDwellingSailLaundryHopper:item(['帆布のたためる洗濯かご','Foldaway sailcloth laundry hamper','はんぷの たためる せんたくかご'],'🧺',89,1),
 coastDwellingShellFlatware:item(['貝殻のカトラリー受け','Shell cutlery caddy','かいがらの カトラリーうけ'],'🐚',70,1),
 coastDwellingSandScraper:item(['砂落としの玄関すのこ','Seaside entry sand scraper','すなおとしの げんかん すのこ'],'🩴',68,1),
 coastDwellingTiffinBasket:item(['浜辺の二段ランチかご','Coastal two-tier lunch basket','はまべの にだん ランチかご'],'🍱',96,2),
 coastDwellingShutterDresser:item(['潮風の鎧戸つき飾り棚','Seaside shutter dresser','しおかぜの よろいどつき かざりだな'],'🪟',126,2),
 coastDwellingQuiltScreen:item(['貝ボタンのキルト干し衝立','Shell-button quilt airing screen','かいボタンの キルトほし ついたて'],'🧵',113,2),
 farmsteadKitchenWinnowingTray:item(['お米を選り分ける箕台','Farm kitchen rice winnowing tray','おこめを よりわける みだい'],'🌾',87,0),
 farmsteadKitchenPickleCrock:item(['石をのせた漬物甕','Stone-weight pickle crock','いしを のせた つけものがめ'],'🥒',94,0),
 farmsteadKitchenNoodleRack:item(['手打ち麺の乾かし台','Fresh noodle drying rack','てうちめんの かわかしだい'],'🍜',98,0),
 farmsteadKitchenHearthCrane:item(['囲炉裏の自在かぎと鉄瓶','Hearth hook and kettle','いろりの じざいかぎと てつびん'],'🫖',127,1),
 farmsteadKitchenRootBin:item(['根菜を寝かせる通風箱','Ventilated root vegetable bin','こんさいを ねかせる つうふうばこ'],'🥕',91,1),
 farmsteadKitchenDoughRoller:item(['パン生地のこね板とめん棒','Farmhouse dough board and rolling pin','パンきじの こねいたと めんぼう'],'🥖',93,1),
 farmsteadKitchenPailPulley:item(['台所の手引き水桶台','Kitchen pail and pulley stand','だいどころの てびき みずおけだい'],'💧',112,2),
 farmsteadKitchenGrainHopper:item(['一杯ずつ出す穀物の木箱','Hand-measure grain hopper','いっぱいずつ だす こくもつの きばこ'],'🌾',119,2),
 farmsteadKitchenBambooSteamer:item(['湯気待ちの竹の二段せいろ','Stacked bamboo kitchen steamer','ゆげまちの たけの にだん せいろ'],'🥟',98,2),
 microFlatFoldDesk:item(['都会の壁にたためる机','Wall-fold desk for a small flat','とかいの かべに たためる つくえ'],'📝',115,0),
 microFlatLiftBed:item(['下が引き出しの短いロフトベッド','Compact drawer loft bed','したが ひきだしの みじかい ロフトベッド'],'🛏️',141,0),
 microFlatStackBins:item(['縦に積む分別ボックス','Vertical sorting bins','たてに つむ ぶんべつ ボックス'],'♻️',89,0),
 microFlatShoeHanger:item(['扉に掛ける縦長の靴棚','Over-door shoe sling','とびらに かける たてながの くつだな'],'👟',86,1),
 microFlatRadiatorLedge:item(['窓下のラジエーター棚','Radiator-top window ledge','まどしたの ラジエーターだな'],'🪟',112,1),
 microFlatFoldBikeCradle:item(['玄関の折りたたみ自転車台','Folding bicycle entry cradle','げんかんの おりたたみ じてんしゃだい'],'🚲',131,1),
 microFlatNestingTeaTables:item(['すっぽり重なる三脚の机','Nesting tripod tea tables','すっぽり かさなる さんきゃくの つくえ'],'☕',102,2),
 microFlatCurvedPrivacyRail:item(['ワンルームの弧を描く目隠し','Curved studio flat privacy screen','ワンルームの こを えがく めかくし'],'🪟',119,2),
 microFlatWashtubSpinner:item(['置ける小さな手まわし洗濯機','Countertop hand-crank washer','おける ちいさな てまわし せんたくき'],'🧺',128,2),
} as const;
export type IndoorFurnitureWaveSeventeenB=keyof typeof INDOOR_FURNITURE_WAVE_SEVENTEEN_B;
export const isIndoorFurnitureWaveSeventeenB=(id:string):id is IndoorFurnitureWaveSeventeenB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_SEVENTEEN_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveSeventeenB(id:IndoorFurnitureWaveSeventeenB,b:Piece,o:Piece){
 const wood='#a77959',light='#ceaa77',pale='#f5e5bd',paper='#e8d0a3',ink='#4e5d64',silver='#a5b5b6';
 const sea='#709c9a',blue='#7899b6',rust='#b97462',green='#8f9f70',brass='#d5a558',berry='#ad6e78';
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz);
  const m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);return m;
 };
 const ring=(c:string,x:number,y:number,z:number,r:number,d:number,plane:'xy'|'xz'='xy',segments=10)=>{
  for(let i=0;i<segments;i++){
   const point=(j:number)=>{const a=j*2*Math.PI/segments;return [x+Math.cos(a)*r,y+(plane==='xy'?Math.sin(a)*r:0),z+(plane==='xz'?Math.sin(a)*r:0)] as const;};
   rod(c,...point(i),...point(i+1),d);
  }
 };
 const legs=(c:string,y:number,x:number,z:number,d=.05)=>{for(const sx of [-x,x])for(const sz of [-z,z])b(c,sx,y/2,sz,d,y,d);};
 switch(id){
  case 'coastDwellingPortholeNook':
   for(const x of [-.34,.34]){b(wood,x,.182,.01,.052,.364,.48);b(light,x,.363,.010,.067,.057,.51);}
   b(wood,0,.225,.005,.72,.115,.49);o(sea,0,.313,.057,.64,.117,.37);
   b(pale,0,.535,-.218,.72,.50,.055);ring(wood,0,.707,-.177,.204,.046);
   o(blue,0,.705,-.192,.357,.357,.045);rod(pale,-.171,.712,-.160,.171,.712,-.160,.025);
   for(const x of [-.212,.213])o(paper,x,.388,-.033,.148,.150,.117).rotation.z=x*.7;return;
  case 'coastDwellingSeaglassLantern':
   o(wood,0,.076,0,.383,.147,.357);b(brass,0,.145,0,.29,.047,.265);
   for(const [x,y,z,w,h,d,c,r] of [[-.052,.245,.014,.261,.188,.213,sea,-.37],[.045,.356,-.025,.243,.17,.209,blue,.24],[-.04,.474,.012,.225,.185,.179,green,-.28],[.030,.588,-.009,.17,.143,.163,sea,.21]] as const)o(c,x,y,z,w,h,d).rotation.z=r;
   o(pale,.014,.681,0,.134,.116,.125);rod(brass,-.09,.734,0,.10,.734,0,.024);
   for(const x of [-.081,.081])rod(brass,x,.682,0,x,.733,0,.018);return;
  case 'coastDwellingRinseTub':
   o(silver,.052,.134,-.022,.62,.257,.453);o(ink,.052,.236,-.022,.54,.046,.381);o(blue,.052,.250,-.022,.498,.022,.348);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;o(sea,.052+Math.cos(a)*.289,.132,-.022+Math.sin(a)*.210,.04,.177,.042).rotation.z=-Math.cos(a)*.18;}
   for(let i=0;i<5;i++)b(light,-.28+i*.138,.036,.271,.105,.06,.172);b(wood,0,.031,.337,.62,.057,.055);
   rod(silver,.321,.17,-.198,.321,.446,-.198,.035);rod(brass,.321,.446,-.198,.228,.446,-.103,.028);return;
  case 'coastDwellingSailLaundryHopper':
   for(const x of [-.20,.20])for(const z of [-.172,.172]){rod(wood,x,.05,z,-x,.605,z,.043);b(wood,x,.039,z,.077,.073,.074);}
   b(sea,0,.505,0,.485,.215,.338);b(pale,0,.385,0,.383,.116,.249);b(paper,0,.629,0,.522,.058,.365);b(ink,0,.66,0,.448,.021,.297);
   o(pale,-.043,.682,-.005,.283,.057,.198);o(paper,.153,.691,.031,.114,.066,.149);
   for(const z of [-.188,.188])rod(brass,-.13,.58,z,.14,.58,z,.018);return;
  case 'coastDwellingShellFlatware':
   o(wood,0,.055,0,.549,.104,.443);o(pale,0,.115,.007,.455,.073,.364);
   for(let i=0;i<7;i++){const a=(i-3)*.22;b(paper,Math.sin(a)*.185,.177,-.12+Math.cos(a)*.113,.039,.115,.251).rotation.y=a;}
   for(const [x,z] of [[-.095,-.063],[.015,-.087],[.12,-.033]]){rod(silver,x,.186,z-.061,x,.277,z+.139,.025);o(brass,x,.277,z+.142,.044,.045,.075);}
   o(sea,-.181,.167,.075,.072,.075,.075);return;
  case 'coastDwellingSandScraper':
   for(const x of [-.235,.235])b(wood,x,.06,.022,.066,.12,.53);
   for(let i=0;i<7;i++)b(light,0,.117,-.204+i*.068,.528,.045,.040).rotation.y=(i%2?-.019:.019);
   b(ink,0,.092,.271,.56,.101,.082);for(let i=0;i<9;i++)b(silver,-.234+i*.058,.164,.275,.025,.064,.054);
   o(sea,-.227,.134,-.223,.106,.102,.083);return;
  case 'coastDwellingTiffinBasket':
   o(wood,0,.095,0,.50,.186,.397);o(paper,0,.255,0,.527,.133,.409);o(light,0,.366,0,.544,.104,.424);
   for(const y of [.152,.303,.396])ring(brass,0,y,0,y===.396?.218:.229,.026,'xz');
   rod(wood,-.219,.4,0,-.208,.516,0,.045);rod(wood,.219,.400,0,.208,.516,0,.045);
   rod(wood,-.208,.516,0,-.145,.592,0,.045);rod(wood,.208,.516,0,.145,.592,0,.045);rod(wood,-.145,.592,0,.145,.592,0,.045);
   b(sea,.047,.361,.214,.059,.096,.025);o(brass,.048,.32,.232,.051,.048,.036);return;
  case 'coastDwellingShutterDresser':
   legs(wood,.148,.255,.153);b(pale,0,.406,0,.605,.528,.387);b(wood,0,.701,0,.662,.056,.424);
   b(sea,0,.477,.197,.261,.321,.042);b(blue,0,.592,.209,.240,.10,.037);
   for(const x of [-.233,.233]){
    b(light,x,.483,.204,.15,.355,.068).rotation.y=x*2;
    for(let i=0;i<6;i++)b(sea,x,.347+i*.05,.231,.125,.022,.018).rotation.y=x*2;
    o(brass,x*.76,.465,.244,.034,.041,.04);
   }
   o(pale,-.139,.768,-.09,.157,.110,.134);o(sea,.133,.774,.069,.126,.132,.112);return;
  case 'coastDwellingQuiltScreen':
   for(const x of [-.298,.298]){rod(wood,x,.018,-.193,x,.754,-.047,.052);rod(light,x,.028,.174,x,.754,-.047,.056);}
   rod(wood,-.309,.745,-.042,.311,.745,-.042,.054);
   for(let i=0;i<5;i++){
    const x=-.213+i*.106;b(i%2?blue:sea,x,.516,.042,.115,.410,.065).rotation.x=.17+i*.02;
    b(i%2?paper:pale,x,.356,.075,.104,.071,.061).rotation.x=.18;o(pale,x,.682,.009,.047,.053,.032);
   }
   rod(light,-.303,.303,.091,.303,.303,.091,.036);return;
  case 'farmsteadKitchenWinnowingTray':
   legs(wood,.291,.223,.162,.052);b(wood,0,.308,0,.542,.055,.379);b(light,0,.390,.039,.615,.07,.492).rotation.x=-.22;
   for(const x of [-.274,.274])b(wood,x,.441,.032,.056,.129,.478).rotation.x=-.22;
   b(wood,0,.503,-.168,.612,.118,.049);
   for(let i=0;i<9;i++)o(i%2?paper:brass,-.202+i*.051,.451-i*.002,.087+(i%3)*.044,.093,.035,.07);
   b(rust,-.147,.44,.265,.18,.055,.11).rotation.y=.22;return;
  case 'farmsteadKitchenPickleCrock':
   o(wood,0,.052,0,.489,.102,.471);o(rust,0,.269,0,.496,.405,.473);o(light,0,.408,0,.485,.129,.472);
   ring(wood,0,.361,0,.224,.032,'xz');ring(ink,0,.463,0,.205,.048,'xz');
   o(pale,0,.469,0,.396,.050,.376);o(silver,-.057,.536,.03,.267,.114,.197).rotation.y=-.26;
   o(ink,.117,.520,-.065,.134,.074,.114).rotation.z=.18;return;
  case 'farmsteadKitchenNoodleRack':
   b(wood,0,.035,0,.486,.067,.411);
   for(const x of [-.190,.190])rod(wood,x,.045,-.015,x,.721,-.015,.061);
   rod(light,-.282,.713,-.015,.281,.713,-.015,.048);
   for(let row=0;row<2;row++)for(let i=0;i<6;i++){const x=-.205+i*.081,z=row*.09-.02;
    rod(i%2?paper:pale,x,.68,z,x+(i%3)*.012,.296+(i%4)*.074,z+.065,.013);o(brass,x,.677,z,.023,.039,.039);
   }
   b(rust,.101,.09,.115,.217,.032,.126).rotation.y=.25;return;
  case 'farmsteadKitchenHearthCrane':
   b(silver,0,.051,0,.59,.10,.51);b(ink,0,.104,0,.519,.027,.434);
   rod(ink,-.244,.10,-.177,-.244,.875,-.177,.047);rod(wood,-.266,.839,-.18,.098,.893,-.128,.044);
   rod(ink,.098,.891,-.128,.164,.643,.051,.024);rod(brass,.164,.652,.05,.112,.586,.062,.022);
   o(ink,.075,.364,.044,.316,.228,.278);o(ink,.075,.477,.042,.214,.048,.191);
   rod(ink,-.060,.392,-.01,-.142,.504,.025,.039);ring(silver,.075,.492,.047,.128,.022);
   o(rust,-.183,.146,.114,.13,.082,.122);return;
  case 'farmsteadKitchenRootBin':
   b(wood,0,.077,.017,.58,.152,.467);
   for(const x of [-.259,.259])b(light,x,.220,.015,.068,.333,.474);
   for(const z of [-.207,.239])for(let i=0;i<3;i++)b(wood,0,.139+i*.075,z,.531,.035,.041);
   for(let i=0;i<7;i++){const x=-.192+(i%4)*.125,z=-.069+(i%2)*.13;
    o(i%2?light:rust,x,.258+(i%3)*.032,z,.124,.176,.117).rotation.z=.40-(i%4)*.25;o(green,x,.342+(i%3)*.032,z,.075,.064,.07);
   }
   b(paper,.070,.307,.244,.181,.066,.024);return;
  case 'farmsteadKitchenDoughRoller':
   legs(wood,.294,.263,.147,.049);b(light,0,.313,0,.681,.061,.435);
   b(wood,0,.351,-.048,.593,.033,.294);b(paper,.032,.373,-.054,.392,.026,.235);o(pale,-.114,.42,.029,.255,.085,.139).rotation.y=.18;
   rod(light,-.225,.445,-.102,.136,.432,.162,.085);rod(wood,-.273,.443,-.134,-.188,.443,-.08,.04);rod(wood,.104,.430,.144,.203,.43,.206,.039);
   o(rust,.252,.383,-.129,.145,.101,.142);o(paper,.253,.426,-.129,.113,.024,.108);return;
  case 'farmsteadKitchenPailPulley':
   b(wood,0,.057,0,.562,.11,.411);
   for(const x of [-.245,.245])rod(wood,x,.109,-.146,x,.817,-.146,.059);
   rod(light,-.281,.806,-.145,.278,.806,-.145,.059);ring(ink,-.023,.652,-.127,.107,.025);
   rod(brass,-.135,.575,-.116,-.135,.350,.050,.016);rod(brass,.089,.598,-.116,.116,.288,-.042,.017);
   o(light,.022,.196,.04,.314,.245,.290);ring(silver,.022,.286,.04,.133,.021,'xz');ring(ink,.022,.290,.04,.117,.018);
   b(sea,.175,.141,.128,.135,.09,.092);return;
  case 'farmsteadKitchenGrainHopper':
   legs(wood,.394,.207,.138,.064);
   b(wood,0,.603,0,.553,.303,.384);b(light,0,.776,0,.589,.053,.412);
   for(const x of [-.215,.215])b(light,x,.454,.004,.117,.215,.269).rotation.z=x*1.16;
   b(rust,0,.488,.220,.169,.118,.071);b(ink,0,.497,.262,.105,.035,.023);
   rod(brass,.030,.502,.276,.190,.481,.334,.025);o(pale,.006,.296,.207,.254,.104,.203);o(brass,.006,.340,.207,.199,.030,.148);
   b(ink,.149,.670,.201,.09,.069,.023);return;
  case 'farmsteadKitchenBambooSteamer':
   b(ink,0,.039,0,.537,.076,.497);o(silver,0,.133,0,.446,.168,.431);
   for(const y of [.212,.312,.406]){o(light,0,y,0,.441,.122,.422);ring(y>.4?wood:paper,0,y+.033,0,.209,.031,'xz');}
   for(let i=0;i<6;i++)b(wood,-.145+i*.058,.452,0,.026,.020,.251).rotation.y=.19;
   rod(light,-.107,.474,-.037,.107,.474,.032,.046);
   o(brass,.218,.164,-.022,.095,.060,.112);o(brass,-.218,.164,-.022,.095,.060,.112);return;
  case 'microFlatFoldDesk':
   b(ink,0,.426,-.212,.587,.824,.055);b(blue,0,.570,-.163,.551,.338,.065);b(light,0,.470,.036,.58,.053,.448);
   for(const x of [-.218,.218]){rod(silver,x,.286,-.179,x,.444,.183,.037);rod(ink,x,.470,-.174,x,.471,.254,.024);}
   b(pale,-.150,.517,.060,.201,.039,.146).rotation.y=.16;o(berry,.189,.546,-.070,.084,.105,.081);
   rod(ink,0,.756,-.159,.14,.756,-.159,.023);return;
  case 'microFlatLiftBed':
   for(const x of [-.302,.302])for(const z of [-.195,.195])b(ink,x,.338,z,.050,.673,.053);
   b(ink,0,.604,0,.651,.060,.448);o(blue,.019,.663,.006,.606,.118,.412);
   o(pale,-.202,.724,-.048,.211,.101,.244);b(sea,.112,.735,.048,.348,.053,.301);
   for(const x of [-.143,.142]){b(wood,x,.164,.031,.257,.256,.346);rod(silver,x-.061,.182,.213,x+.061,.181,.213,.03);}
   for(let i=0;i<4;i++)b(silver,.306,.129+i*.104,.214,.099,.021,.056);return;
  case 'microFlatStackBins':
   b(ink,0,.060,.016,.44,.115,.404);
   for(let i=0;i<3;i++){
    const y=.223+i*.184,z=.033-i*.04,c=[green,blue,sea][i];
    b(c,0,y,z,.374,.158,.337);b(ink,0,y+.037,z+.170,.309,.069,.035).rotation.x=-.36;
    o(pale,.120,y-.022,z+.178,.057,.046,.028);
   }
   rod(silver,-.207,.070,-.144,-.207,.719,-.144,.041);rod(silver,.207,.070,-.144,.207,.719,-.144,.041);return;
  case 'microFlatShoeHanger':
   b(wood,0,.468,-.150,.524,.895,.099);
   b(pale,-.223,.45,-.072,.046,.84,.032);b(pale,.223,.45,-.072,.046,.84,.032);b(ink,0,.902,-.098,.455,.072,.066);
   for(let i=0;i<4;i++){
    b(paper,0,.170+i*.157,.013,.468,.044,.193).rotation.x=-.22;
    for(const x of [-.141,.13]){const c=i%2?blue:ink;o(c,x,.211+i*.157,.052,.142,.063,.173);o(c,x,.238+i*.157,.013,.092,.084,.091);}
   }
   o(brass,.208,.489,-.006,.051,.052,.042);return;
  case 'microFlatRadiatorLedge':
   for(const x of [-.265,.265])b(ink,x,.069,-.069,.079,.137,.236);
   for(let i=0;i<8;i++)o(pale,-.249+i*.071,.278,-.063,.064,.452,.190);
   b(silver,0,.158,-.063,.56,.058,.132);b(silver,0,.428,-.063,.578,.045,.144);b(wood,0,.529,-.034,.65,.061,.296);
   o(rust,.172,.595,.01,.168,.108,.155);o(green,.166,.667,.017,.150,.101,.142);
   b(blue,-.172,.574,-.062,.178,.030,.104).rotation.y=.15;return;
  case 'microFlatFoldBikeCradle':
   b(wood,0,.059,0,.67,.115,.402);
   for(const [x,z,y] of [[-.105,0,.253],[.096,.076,.230]]){
    ring(ink,x,y,z,.164,.037,'xy',14);rod(silver,x-.140,y,z,x+.137,y,z,.014);rod(silver,x,y-.145,z,x,y+.145,z,.014);o(brass,x,y,z,.059,.060,.056);
   }
   rod(sea,-.124,.252,0,.009,.511,.04,.036);rod(sea,.018,.467,.04,.141,.451,.120,.045);
   rod(silver,.13,.451,.12,.173,.550,.112,.026);rod(ink,.117,.55,.105,.230,.55,.116,.035);b(ink,-.021,.512,.012,.14,.063,.09);
   for(const x of [-.265,.264])b(silver,x,.129,.066,.051,.152,.084);return;
  case 'microFlatNestingTeaTables':
   for(const [x,y,z,w,c] of [[-.122,.383,-.059,.434,sea],[.151,.273,.114,.337,light]] as const){
    o(c,x,y,z,w,.087,.98*w);o(pale,x,y+.035,z,w*.91,.035,w*.90);
    for(let i=0;i<3;i++){const a=2*Math.PI*i/3-.49;
     rod(wood,x+Math.cos(a)*w*.45,.028,z+Math.sin(a)*w*.45,x+Math.cos(a)*w*.315,y-.046,z+Math.sin(a)*w*.315,.043);
    }
   }
   o(berry,-.158,.455,-.027,.093,.102,.086);o(brass,-.126,.460,-.009,.087,.030,.042);return;
  case 'microFlatCurvedPrivacyRail':
   const arc=(i:number)=>({x:-.28+i*.112,z:-.17+.13*Math.sin(i*Math.PI/5)});
   for(const i of [0,5]){const p=arc(i);rod(ink,p.x,.040,-.178,p.x,.888,p.z,.045);b(ink,p.x,.033,.005,.089,.063,.375);}
   for(let i=0;i<5;i++){const a=arc(i),q=arc(i+1);
    rod(ink,a.x,.889,a.z,q.x,.889,q.z,.037);
    b(i%2?blue:sea,(a.x+q.x)/2,.528,(a.z+q.z)/2,.120,.608,.051).rotation.y=-Math.atan2(q.z-a.z,q.x-a.x);
    o(silver,(a.x+q.x)/2,.848,(a.z+q.z)/2,.036,.048,.039);
   }
   return;
  case 'microFlatWashtubSpinner':
   b(ink,0,.068,0,.486,.132,.410);
   o(silver,0,.277,0,.473,.368,.423);o(blue,0,.426,0,.465,.124,.417);
   o(pale,-.018,.476,0,.354,.040,.321);ring(ink,-.018,.490,0,.145,.021,'xz',14);
   rod(silver,.197,.475,.032,.255,.525,.112,.034);rod(silver,.255,.525,.112,.305,.496,.119,.031);o(rust,.316,.492,.119,.066,.066,.059);
   for(let i=0;i<5;i++)b(sea,-.145+i*.071,.253,.199,.036,.149,.022).rotation.z=-.06;return;
 }
}
