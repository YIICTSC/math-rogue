/** Working furniture for a hobby-filled home; none of these is a playable instrument. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_EIGHTEEN_B={
 hobbySoundListeningHood:item(['音楽を聴く包み込みチェア','Listening hood chair','おんがくを きく つつみこみ チェア'],'🎧',139,0),
 hobbySoundAlbumFlipRack:item(['レコード盤をめくる傾斜棚','Angled album-flip rack','レコードばんを めくる けいしゃだな'],'💿',112,1),
 hobbySoundRecordCart:item(['レコードを運ぶ引き出し台車','Record-library drawer cart','レコードを はこぶ ひきだし だいしゃ'],'🛒',122,2),
 hobbySoundHeadphoneRest:item(['革の受けを備えたヘッドホン台','Leather headphone valet','かわの うけつき ヘッドホンだい'],'🎧',86,0),
 hobbySoundDiffuserTower:item(['段差木片の吸音タワー','Stepped acoustic diffuser tower','だんさ もくへんの きゅうおん タワー'],'🪵',119,1),
 hobbySoundCableWall:item(['長さ別コード整理台','Music-room cable organizer','ながさべつ コード せいりだい'],'🔌',96,2),
 hobbySoundJacketDryRest:item(['洗った盤を立てる乾燥かご','Record-care drying stand','あらった ばんを たてる かんそうかご'],'💿',98,0),
 hobbySoundSpeakerRiser:item(['試聴用スピーカーの防振台','Floating speaker isolation stand','しちょうよう スピーカーの ぼうしんだい'],'🔈',109,1),
 hobbySoundListeningTable:item(['二人で聴く選盤サイドテーブル','Record-selection listening table','ふたりで きく せんばん サイドテーブル'],'☕',115,2),
 hobbySoundCassetteTurner:item(['テープ箱の回る収納棚','Rotating cassette organizer','テープばこの まわる しゅうのうだな'],'📼',103,0),
 hobbySoundConcertPassCase:item(['コンサート半券の浅引き出し','Concert ticket archive cabinet','コンサート はんけんの あさひきだし'],'🎟️',104,1),
 hobbyNeedleSpoolTree:item(['糸巻きを並べる枝つき台','Branching thread-spool tree','いとまきを ならべる えだつきだい'],'🧵',101,1),
 hobbyNeedleHoopValet:item(['刺しゅう枠の作業受け台','Embroidery hoop work rest','ししゅうわくの さぎょううけだい'],'🪡',111,2),
 hobbyNeedleFabricCutDesk:item(['型紙を広げる裁断机','Pattern-cutting craft desk','かたがみを ひろげる さいだんづくえ'],'📐',128,0),
 hobbyNeedleBlockingGrid:item(['編み地の形を整えるピン台','Knitting blocking grid bench','あみじの かたちを ととのえる ピンだい'],'🧶',102,1),
 hobbyNeedleFeltRollCradle:item(['フェルトを巻いて整える受け台','Felt roller cradle','フェルトを まいて ととのえる うけだい'],'🧶',96,2),
 hobbyNeedleDarningStool:item(['繕い物をする小さな手芸椅子','Darning stool with sewing tray','つくろいものを する ちいさな しゅげいいす'],'🪑',106,0),
 hobbyNeedleRibbonSlide:item(['幅の違うリボンの引き出し棚','Ribbon pull-out cabinet','はばの ちがう リボンの ひきだしだな'],'🎀',118,1),
 hobbyNeedleQuiltStacker:item(['折ったキルトの階段棚','Stepped folded-quilt rack','おった キルトの かいだんだな'],'🧵',120,2),
 hobbyNeedleBeadScoop:item(['ビーズを選り分けるさじ台','Bead sorting scoop bench','ビーズを よりわける さじだい'],'📿',94,0),
 hobbyNeedlePincushionOrgan:item(['針山付きの仕切り小物箱','Compartment caddy with pincushion','はりやまつきの しきり こものばこ'],'🪡',92,1),
 hobbyNeedleYarnBlockingLift:item(['糸のかせを乾かす折り枠','Fold-out skein airing frame','いとの かせを かわかす おりわく'],'🧶',109,2),
 hobbyPaintRinseStation:item(['二槽の筆洗い台','Two-basin brush rinse cabinet','にそうの ふであらいだい'],'🖌️',125,2),
 hobbyPaintCanvasCrate:item(['描きかけの画布を立てる箱','Upright canvas cradle','かきかけの がふを たてる はこ'],'🖼️',111,0),
 hobbyPaintPaletteBridge:item(['画板をまたぐパレット台','Bridge-over palette station','がばんを またぐ パレットだい'],'🎨',107,1),
 hobbyPaintPaperCoolRack:item(['絵の具を乾かす薄板つり棚','Hanging wet-paint drying rack','えのぐを かわかす うすいた つりだな'],'🎨',119,2),
 hobbyPaintPigmentFan:item(['顔料の色見本を開く扇形台','Folding paint swatch stand','がんりょうの いろみほんを ひらく おうぎがただい'],'🎨',105,0),
 hobbyPaintPastelFlatTrays:item(['パステルを守る傾斜引き出し','Pastel flat drawer chest','パステルを まもる けいしゃ ひきだし'],'🖍️',123,1),
 hobbyPaintFrameCornerPress:item(['額縁の角を留める四隅作業台','Four-corner picture frame table','がくぶちの かどを とめる よすみ さぎょうだい'],'🖼️',128,2),
 hobbyPaintLampReflector:item(['昼の光を返す絵画反射板','Studio daylight reflector stand','ひるの ひかりを かえす かいが はんしゃばん'],'💡',122,0),
 hobbyPaintRollCaseCabinet:item(['巻いた絵をしまう絵巻箱','Rolled artwork storage cabinet','まいた えを しまう えまきばこ'],'📜',108,1),
 hobbyPaintStillLifeBlock:item(['静物を段違いで並べる飾り台','Tiered still-life platform','せいぶつを だんちがいで ならべる かざりだい'],'🍎',104,2),
 hobbyPaintArtRail:item(['小さな絵を留める展示レール','Clip rail for small artwork','ちいさな えを とめる てんじ レール'],'🖼️',114,0),
} as const;
export type IndoorFurnitureWaveEighteenB=keyof typeof INDOOR_FURNITURE_WAVE_EIGHTEEN_B;
export const isIndoorFurnitureWaveEighteenB=(id:string):id is IndoorFurnitureWaveEighteenB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_EIGHTEEN_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveEighteenB(id:IndoorFurnitureWaveEighteenB,b:Piece,o:Piece){
 const wood='#ad805d',ash='#d4ac76',ivory='#efdfba',linen='#f3d7ac',black='#4b5961',iron='#a8b4b4';
 const teal='#77a19a',blue='#7895b6',rust='#b87563',leaf='#8ca06e',ochre='#d4a659',pink='#b57d8e';
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);return m;
 };
 const ring=(c:string,x:number,y:number,z:number,r:number,d:number,plane:'xy'|'xz'='xy',n=10)=>{
  for(let i=0;i<n;i++){
   const p=(j:number)=>{const a=j*2*Math.PI/n;return [x+Math.cos(a)*r,y+(plane==='xy'?Math.sin(a)*r:0),z+(plane==='xz'?Math.sin(a)*r:0)] as const;};
   rod(c,...p(i),...p(i+1),d);
  }
 };
 const legs=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.054,h,.051);};
 const pedestal=(c:string,w:number,d:number)=>{b(c,0,.041,0,w,.082,d);b(c,0,.098,0,w*.92,.032,d*.92);};
 switch(id){
  case 'hobbySoundListeningHood':
   pedestal(wood,.59,.49);o(black,0,.280,-.089,.57,.49,.44);
   o(blue,0,.409,-.063,.491,.415,.382);o(teal,0,.331,.098,.395,.157,.305);
   for(const x of [-.202,.202])o(blue,x,.427,.128,.143,.224,.223);
   o(ivory,-.104,.427,-.004,.160,.177,.088).rotation.z=.16;
   rod(wood,-.197,.152,.19,.203,.151,.19,.057);return;
  case 'hobbySoundAlbumFlipRack':
   legs(wood,.25,.237,.169);b(wood,0,.275,0,.544,.051,.394);
   b(ash,0,.362,.026,.584,.06,.414).rotation.x=-.27;
   for(const x of [-.268,.268])b(wood,x,.444,.004,.061,.133,.420).rotation.x=-.28;
   for(let i=0;i<5;i++){const z=-.122+i*.059;b([teal,ivory,pink,blue,leaf][i],0,.477+i*.013,z,.408,.254,.026).rotation.x=-.37+i*.062;
    o(i%2?ochre:black,.07,.502+i*.013,z+.017,.095,.086,.009).rotation.x=-.37+i*.062;}
   b(wood,0,.446,.214,.58,.094,.053);return;
  case 'hobbySoundRecordCart':
   for(const x of [-.228,.228])for(const z of [-.146,.146])o(black,x,.061,z,.088,.116,.099);
   b(iron,0,.152,0,.58,.083,.398);b(wood,0,.348,-.006,.531,.310,.362);
   for(let i=0;i<2;i++){b(i?blue:teal,0,.262+i*.165,.190,.472,.121,.061);
    rod(ochre,-.064,.281+i*.165,.232,.067,.281+i*.165,.232,.026);}
   b(ash,0,.531,0,.581,.055,.404);
   rod(iron,.267,.524,.052,.339,.680,.0,.034);rod(iron,.338,.680,.0,.338,.680,-.171,.034);
   return;
  case 'hobbySoundHeadphoneRest':
   o(wood,0,.055,0,.46,.105,.365);o(linen,0,.108,.077,.346,.047,.176);
   rod(black,.0,.104,-.071,.012,.615,-.067,.052);rod(ochre,-.116,.594,.013,.139,.601,.013,.060);
   ring(iron,.01,.493,.035,.132,.023,'xy',12);
   for(const x of [-.108,.129]){o(black,x,.460,.044,.082,.142,.078);o(rust,x,.459,.083,.075,.123,.043);}
   return;
  case 'hobbySoundDiffuserTower':
   pedestal(black,.392,.403);b(wood,0,.574,-.102,.327,.920,.163);
   for(let i=0;i<6;i++)for(let j=0;j<4;j++){
    const d=.071+((i*3+j*j)%5)*.039;
    b((i+j)%2?ash:wood,-.118+j*.080,.228+i*.133,-.024+d*.50,.066,.105,d);
   }
   b(black,0,1.041,-.088,.365,.048,.216);return;
  case 'hobbySoundCableWall':
   pedestal(wood,.456,.359);b(teal,0,.495,-.114,.375,.793,.079);
   for(const [x,y,r,c] of [[-.092,.650,.102,black],[.078,.453,.085,blue],[-.092,.281,.066,leaf]] as const){
    ring(c,x,y,-.014,r,.018,'xy',9);
    rod(iron,x,y+r-.009,-.055,x,y+r+.044,.014,.033);
    o(ochre,x+r*.57,y-r*.76,.002,.029,.072,.035).rotation.z=-.39;
   }
   b(wood,.116,.176,.066,.078,.085,.112);return;
  case 'hobbySoundJacketDryRest':
   b(wood,0,.075,0,.542,.144,.397);b(blue,0,.162,0,.478,.030,.347);
   for(const x of [-.228,.228])rod(iron,x,.146,-.154,x,.397,-.154,.041);
   rod(iron,-.244,.395,-.151,.244,.395,-.151,.042);
   for(let i=0;i<4;i++){
    const x=-.166+i*.110;o(i%2?'#4f6369':black,x,.324,.044,.033,.327,.284).rotation.y=-.19;
    o(i%2?teal:ochre,x-.009,.324,.049,.037,.082,.077).rotation.y=-.19;
    b(ash,x,.183,.087,.038,.054,.281);
   }
   return;
  case 'hobbySoundSpeakerRiser':
   b(black,0,.068,0,.564,.131,.421);o(black,0,.156,0,.405,.071,.296);
   for(const x of [-.194,.194])for(const z of [-.137,.137])o(iron,x,.201,z,.075,.095,.069);
   b(wood,0,.269,0,.523,.048,.391);b(teal,0,.302,0,.446,.036,.324);
   for(const x of [-.160,.160])for(const z of [-.113,.113])b(ochre,x,.329,z,.062,.021,.048);
   return;
  case 'hobbySoundListeningTable':
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod(wood,Math.cos(a)*.245,.025,Math.sin(a)*.226,Math.cos(a)*.197,.350,Math.sin(a)*.186,.058);}
   o(wood,0,.369,.022,.638,.102,.463);o(linen,0,.429,.022,.543,.038,.382);
   b(blue,.122,.470,-.059,.239,.043,.206).rotation.y=-.32;
   o(black,-.071,.456,.037,.267,.031,.25);o(ochre,-.071,.473,.037,.078,.021,.080);
   o(teal,-.240,.478,-.061,.111,.092,.107);return;
  case 'hobbySoundCassetteTurner':
   pedestal(wood,.427,.402);rod(iron,0,.105,0,0,.740,0,.060);
   for(const y of [.225,.428,.630]){o(ash,0,y,0,.432,.074,.404);
    for(let i=0;i<4;i++){const a=i*Math.PI/2+(y>.4?.30:0),x=Math.cos(a)*.123,z=Math.sin(a)*.121;
     b([teal,blue,rust,ivory][i],x,y+.076,z,.104,.126,.055).rotation.y=-a;
     b(black,x*1.14,y+.083,z*1.14,.044,.037,.032).rotation.y=-a;}
   }
   o(ochre,0,.770,0,.111,.082,.102);return;
  case 'hobbySoundConcertPassCase':
   legs(wood,.150,.247,.153);b(wood,0,.387,0,.558,.477,.388);
   b(ash,0,.637,.008,.604,.060,.441);
   for(let i=0;i<6;i++){const y=.217+i*.066;
    b(i===4?teal:ivory,0,y,.206+(i===4?.078:0),.501,.053,.069);
    rod(ochre,-.061,y,.248+(i===4?.080:0),.068,y,.248+(i===4?.080:0),.020);
   }
   b(pink,-.102,.681,.033,.184,.027,.127).rotation.y=.26;
   b(blue,.113,.686,-.011,.142,.035,.151).rotation.y=-.17;return;
  case 'hobbyNeedleSpoolTree':
   o(wood,0,.054,0,.395,.105,.381);rod(wood,-.012,.095,.0,-.007,.708,-.016,.055);
   for(const [x,y,z,c] of [[-.177,.262,.118,blue],[.160,.348,-.074,ochre],[-.163,.449,-.089,pink],[.148,.533,.100,teal],[-.034,.656,-.032,leaf]] as const){
    rod(ash,-.01,y-.087,-.010,x,y,z,.032);
    b(c,x,y+.026,z,.104,.101,.088);
    o(linen,x,y-.027,z,.122,.024,.103);o(linen,x,y+.080,z,.122,.022,.104);
   }
   return;
  case 'hobbyNeedleHoopValet':
   b(wood,0,.054,0,.53,.102,.399);
   rod(wood,-.216,.082,-.110,-.095,.432,-.007,.057);rod(wood,.213,.083,-.110,.095,.432,-.007,.057);
   ring(ash,0,.588,-.018,.208,.041,'xy',14);
   o(linen,0,.588,-.031,.382,.383,.044);
   for(const [x,y,t] of [[.071,.594,.12],[-.063,.530,-.35],[.019,.657,-.52]]){
    b(pink,x,y,.000,.037,.082,.015).rotation.z=t;b(leaf,x-.024,y-.072,.005,.091,.014,.018).rotation.z=.83+t;
   }
   rod(ochre,-.045,.795,-.02,.045,.795,-.02,.021);return;
  case 'hobbyNeedleFabricCutDesk':
   legs(wood,.371,.287,.175);b(ash,0,.392,0,.706,.057,.457);
   b(teal,.021,.423,.046,.577,.016,.315);
   for(let i=0;i<4;i++)b(ivory,-.200+i*.136,.434,.04,.009,.008,.273);
   for(let i=0;i<3;i++)b(ivory,.028,.434,-.063+i*.109,.510,.008,.008);
   b(linen,-.145,.447,-.061,.285,.019,.206).rotation.y=.21;
   b(ochre,.193,.447,.134,.265,.017,.045).rotation.y=-.29;
   rod(iron,.210,.452,-.130,.283,.452,-.059,.031);o(blue,.202,.464,-.135,.085,.042,.084);
   return;
  case 'hobbyNeedleBlockingGrid':
   legs(wood,.253,.221,.181);b(wood,0,.280,.0,.571,.064,.426);
   b(leaf,0,.316,0,.528,.034,.390);b(blue,-.038,.347,.012,.318,.041,.246).rotation.y=.16;
   for(const x of [-.224,-.143,.057,.182])for(const z of [-.128,.146])rod(iron,x,.324,z,x,.383,z,.013);
   for(let i=0;i<5;i++)o(teal,-.160+i*.059,.380,.047,.041,.033,.195).rotation.y=.17;
   b(ivory,.194,.338,-.087,.076,.039,.113);return;
  case 'hobbyNeedleFeltRollCradle':
   b(wood,0,.053,0,.602,.100,.424);
   for(const x of [-.246,.245]){
    b(ash,x,.222,-.104,.068,.303,.132);b(wood,x,.196,.103,.064,.253,.089);
    rod(ash,x,.357,-.131,x,.282,.147,.063);
   }
   rod(pink,-.257,.292,.04,.239,.319,-.021,.133);rod(iron,-.302,.290,.043,.297,.322,-.028,.041);
   b(linen,.031,.194,.105,.379,.040,.25).rotation.x=.25;
   for(let i=0;i<3;i++)b(rust,-.11+i*.09,.104,.141,.051,.071,.045);
   return;
  case 'hobbyNeedleDarningStool':
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;
    rod(wood,Math.cos(a)*.215,.028,Math.sin(a)*.195,Math.cos(a)*.153,.325,Math.sin(a)*.152,.056);}
   o(ash,0,.333,0,.445,.084,.385);o(leaf,-.019,.389,-.012,.358,.077,.306);
   b(teal,.239,.345,.085,.165,.052,.219);rod(ochre,.201,.386,.101,.278,.425,.09,.033);
   o(wood,.286,.434,.088,.115,.047,.103);o(pink,.195,.395,.181,.079,.065,.073);
   return;
  case 'hobbyNeedleRibbonSlide':
   b(wood,0,.055,0,.48,.106,.416);b(ash,0,.446,-.04,.419,.688,.331);
   for(let i=0;i<4;i++){
    const y=.190+i*.151,z=.132+(i===2?.088:0);
    b(i%2?ivory:linen,0,y,z,.372,.103,.068);
    o(black,0,y-.005,z+.044,.104,.028,.033);
    b([blue,pink,teal,leaf][i],.111,y+.015,z+.043,.071,.049,.023);
   }
   b(wood,0,.807,-.018,.474,.056,.394);o(ochre,.132,.851,-.082,.135,.059,.126);return;
  case 'hobbyNeedleQuiltStacker':
   for(const x of [-.269,.269]){rod(wood,x,.006,-.182,x,.758,-.179,.047);rod(ash,x,.033,.180,x,.766,-.176,.057);}
   for(let i=0;i<3;i++){
    const y=.178+i*.218,z=.108-i*.094;
    rod(wood,-.285,y,z,.285,y,z,.045);
    b([pink,leaf,blue][i],.004,y+.075,z+.026,.417,.143,.120).rotation.x=.22+i*.111;
    for(const x of [-.099,.088])b(linen,x,y+.074,z+.093,.072,.120,.019).rotation.x=.21+i*.111;
   }
   return;
  case 'hobbyNeedleBeadScoop':
   legs(wood,.214,.219,.162);b(ash,0,.235,0,.549,.052,.412);
   o(ochre,0,.283,.014,.482,.065,.343);
   for(let i=0;i<3;i++){
    const x=-.113+i*.112, z=-.069+(i%2)*.015;
    o(black,x,.329,z,.132,.062,.123);
    for(let j=0;j<4;j++)o([blue,pink,teal,leaf][(i+j)%4],x-.026+j*.018,.361,z-.024+(j%2)*.038,.019,.022,.021);
   }
   rod(iron,.078,.304,.161,.246,.336,.117,.024);o(iron,.241,.354,.116,.091,.039,.071);return;
  case 'hobbyNeedlePincushionOrgan':
   b(wood,0,.11,0,.481,.211,.367);b(ash,0,.225,0,.523,.035,.411);
   for(const x of [-.217,0,.216])b(wood,x,.268,0,.031,.092,.358);
   b(ivory,.098,.292,-.144,.205,.129,.036);o(pink,-.114,.331,.003,.174,.141,.209);
   for(let i=0;i<4;i++){
    const x=-.173+i*.038;rod(iron,x,.353,.01,x+.023,.434,.045,.012);
    o([ochre,teal,leaf,blue][i],x+.023,.435,.045,.031,.031,.032);
   }
   for(let i=0;i<3;i++)o(teal,.102,.285,-.08+i*.076,.071,.045,.043);return;
  case 'hobbyNeedleYarnBlockingLift':
   b(wood,-.229,.047,0,.069,.091,.411);b(wood,.229,.047,0,.069,.091,.411);
   for(const x of [-.229,.229]){rod(wood,x,.078,-.126,x,.695,-.126,.045);rod(ash,x,.078,.156,x,.695,-.126,.041);}
   for(const y of [.426,.667])rod(ash,-.251,y,-.127,.252,y,-.127,.037);
   for(let i=0;i<3;i++){
    const x=-.147+i*.146,c=[pink,teal,ochre][i];
    o(c,x,.545,.006,.075,.249,.087).rotation.x=-.41;
    o(c,x,.415,.049,.053,.114,.053).rotation.x=-.35;
    b(linen,x,.509,.040,.071,.041,.025);
   }
   return;
  case 'hobbyPaintRinseStation':
   legs(wood,.303,.265,.155);b(teal,0,.333,0,.586,.054,.394);
   for(const x of [-.130,.130]){
    o(iron,x,.387,.015,.231,.096,.235);o(x<0?blue:leaf,x,.436,.015,.176,.025,.169);
    rod(wood,x-.060,.425,.086,x+.073,.554,-.105,.020);o(black,x+.074,.558,-.105,.037,.061,.048);
   }
   rod(ochre,0,.362,-.143,0,.583,-.150,.026);rod(ochre,0,.580,-.150,.058,.581,-.097,.026);
   b(ivory,.216,.378,.145,.105,.044,.085);return;
  case 'hobbyPaintCanvasCrate':
   b(ash,0,.077,0,.564,.151,.400);
   for(const x of [-.256,.256])b(wood,x,.327,-.048,.066,.521,.344);
   b(wood,0,.461,-.146,.564,.057,.075);b(ash,0,.208,.177,.508,.113,.066);
   for(let i=0;i<4;i++){
    const x=-.166+i*.105,y=.374+(i%3)*.044,z=-.026+i*.034;
    b([blue,ivory,leaf,pink][i],x,y,z,.097,.479-i*.023,.056).rotation.y=.12+i*.08;
    b(linen,x,y+.231-i*.011,z+.007,.105,.044,.062).rotation.y=.12+i*.08;
   }
   b(teal,.084,.298,.185,.223,.113,.031);return;
  case 'hobbyPaintPaletteBridge':
   for(const x of [-.263,.263]){
    b(wood,x,.048,0,.077,.091,.395);rod(black,x,.079,-.139,x*.81,.433,-.095,.042);rod(black,x,.078,.122,x*.81,.432,.123,.042);
   }
   b(ash,0,.438,.03,.619,.058,.349);
   o(ivory,-.025,.489,.027,.424,.039,.223).rotation.y=-.22;
   for(const [x,z,c] of [[-.142,-.024,rust],[-.057,.009,ochre],[.021,.032,blue],[.105,.066,teal]] as const)o(c,x,.514,z,.057,.028,.061);
   rod(wood,-.168,.507,.138,.142,.543,.120,.026);
   b(linen,.188,.226,-.050,.193,.032,.174).rotation.x=-.19;
   return;
  case 'hobbyPaintPaperCoolRack':
   b(wood,0,.051,0,.561,.100,.378);
   for(const x of [-.246,.246])rod(wood,x,.087,-.127,x,.852,-.135,.044);
   for(const y of [.432,.807])rod(black,-.261,y,-.130,.260,y,-.130,.041);
   for(let i=0;i<6;i++){
    const x=-.188+i*.076,y=.616+(i%3)*.037;
    b(ivory,x,y,-.018,.067,.212,.031).rotation.y=.323+i*.048;
    b([teal,blue,rust,ochre,pink,leaf][i],x,y-.047,.000,.053,.060,.011).rotation.y=.323+i*.048;
    b(ochre,x,y+.108,-.047,.028,.044,.033);
   }
   return;
  case 'hobbyPaintPigmentFan':
   o(ash,0,.060,0,.507,.112,.398);rod(wood,0,.088,-.054,0,.413,-.061,.060);
   for(let i=0;i<7;i++){
    const a=(i-3)*.154,c=[rust,pink,ochre,leaf,teal,blue,ivory][i];
    b(linen,Math.sin(a)*.223,.413+Math.cos(a)*.125,.018+i*.006,.061,.281,.035).rotation.z=-a;
    b(c,Math.sin(a)*.309,.413+Math.cos(a)*.239,.039+i*.006,.049,.084,.028).rotation.z=-a;
   }
   o(ochre,0,.414,.042,.081,.073,.049);return;
  case 'hobbyPaintPastelFlatTrays':
   legs(wood,.104,.252,.157);b(wood,0,.403,-.043,.603,.579,.385);b(ash,0,.705,-.021,.649,.058,.427);
   for(let i=0;i<4;i++){
    const y=.208+i*.119,z=.149+(i===2?.170:0);
    b(i===2?ivory:teal,0,y,z,.555,.067,.069);
    rod(ochre,-.061,y,.043+z,.064,y,.043+z,.021);
   }
   b(linen,0,.456,.242,.491,.020,.256);
   for(let i=0;i<8;i++)rod([teal,blue,leaf,ochre,pink,rust,ivory,black][i],-.197+i*.056,.474,.176,-.197+i*.056,.478,.282,.028);
   return;
  case 'hobbyPaintFrameCornerPress':
   legs(wood,.362,.265,.169);b(ash,0,.387,.0,.651,.062,.435);
   for(const x of [-.162,.162]){
    rod(wood,x,.430,-.112,x,.430,.114,.029);
    for(const z of [-.118,.118]){b(iron,x*1.25,.455,z,.099,.079,.086).rotation.y=x*1.8;rod(ochre,x*1.39,.444,z,x*1.66,.493,z,.021);}
   }
   for(const z of [-.114,.114])rod(wood,-.161,.431,z,.161,.431,z,.030);
   b(black,-.044,.429,.004,.112,.012,.139);return;
  case 'hobbyPaintLampReflector':
   for(let i=0;i<3;i++){const a=i*2*Math.PI/3;
    rod(black,Math.cos(a)*.177,.026,Math.sin(a)*.170,0,.132,0,.044);}
   rod(iron,0,.112,.012,0,.806,-.029,.041);rod(black,0,.733,-.024,.078,.802,.019,.028);
   const shell=o(wood,0,.861,-.028,.455,.421,.097);shell.rotation.x=.270;shell.rotation.z=-.16;
   const surface=o(ivory,0,.863,.008,.423,.389,.048);surface.rotation.x=.266;surface.rotation.z=-.16;
   for(const x of [-.193,.192])b(ochre,x,.831,.051,.066,.081,.066);
   return;
  case 'hobbyPaintRollCaseCabinet':
   pedestal(wood,.538,.412);b(wood,0,.347,-.104,.506,.481,.258);
   for(const x of [-.232,.234])b(ash,x,.394,.012,.049,.541,.363);
   for(const y of [.196,.363,.525]){
    b(ash,0,y,-.008,.535,.043,.344);
    for(const x of [-.154,-.047,.073,.154]){
     o(linen,x,y+.056,.029,.094,.081,.329).rotation.y=x*.35;
     o(ochre,x,y+.057,.181,.080,.071,.051);
     o(wood,x,y+.057,.199,.045,.041,.026);
    }
   }
   return;
  case 'hobbyPaintStillLifeBlock':
   b(wood,0,.064,0,.601,.122,.473);
   b(ivory,-.073,.197,-.059,.409,.164,.324);b(ash,-.170,.351,-.127,.205,.161,.200);
   b(teal,.188,.181,.130,.191,.131,.199);
   o(rust,-.185,.493,-.131,.148,.126,.147);rod(wood,-.177,.551,-.116,-.170,.597,-.129,.023);
   o(leaf,-.102,.554,-.122,.105,.023,.051).rotation.y=.38;
   o(ochre,.175,.306,.119,.146,.120,.151);o(blue,.005,.341,-.026,.121,.118,.114);
   return;
  case 'hobbyPaintArtRail':
   for(const x of [-.271,.271]){b(wood,x,.037,.006,.067,.070,.378);rod(wood,x,.063,-.092,x,.851,-.093,.044);}
   rod(ochre,-.299,.825,-.089,.299,.825,-.089,.042);
   for(const [x,w,h,c,d] of [[-.184,.144,.226,blue,.05],[.023,.209,.261,leaf,-.01],[.208,.118,.178,pink,.043]] as const){
    b(ivory,x,.552+d,.014,w,h,.027).rotation.z=x*.24;
    b(c,x,.547+d,.031,w*.84,h*.71,.011).rotation.z=x*.24;
    rod(iron,x,.826,-.073,x,.552+d+h*.5,.018,.017);
    b(ochre,x,.557+d+h*.50,.025,.046,.037,.029);
   }
   return;
 }
}
