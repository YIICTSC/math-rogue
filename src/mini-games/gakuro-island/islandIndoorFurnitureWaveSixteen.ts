/** Original indoor props: book arts, alpine huts, ceramics, and archives. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_SIXTEEN={
 bookbindSewingFrame:product(["製本の糸かがり枠","Bookbinding sewing frame","せいほんの いとかがりわく"],'📚',124,0),
 bookbindGildingCushion:product(["金箔押しの革枕台","Book gilder’s cushion bench","きんぱくおしの かわまくらだい"],'✨',112,0),
 bookbindPaperDryer:product(["手すき紙の乾燥棚","Handmade paper drying rack","てすきがみの かんそうだな"],'📄',126,1),
 bookbindLyingPress:product(["背表紙のしめ台","Book spine lying press","せびょうしの しめだい"],'📖',142,1),
 bookbindCornerGauge:product(["本の角を整える見本台","Book cover corner-gauge station","ほんの かどを ととのえる みほんだい"],'📐',108,2),
 bookbindMarblingBath:product(["紙染めのマーブル水槽","Paper marbling bath","かみぞめの マーブルすいそう"],'🎨',137,2),
 mountainAvalancheBeacon:product(["雪山の電波探索見本","Snow beacon training stand","ゆきやまの でんぱ たんさくみほん"],'📡',140,0),
 mountainSkiWaxBench:product(["スキー板のワックス作業台","Ski waxing workbench","スキーいたの ワックスさぎょうだい"],'🎿',135,0),
 mountainCramponRack:product(["登山用の爪付き金具掛け","Mountaineering crampon stand","とざんようの つめつき かなぐかけ"],'🧗',119,1),
 mountainSnowGauge:product(["積雪深の測り棒模型","Snow-depth staff model","せきせつしんの はかりぼうもけい"],'❄️',121,1),
 mountainGloveHeater:product(["山小屋の手袋乾燥台","Alpine glove drying station","やまごやの てぶくろかんそうだい"],'🧤',120,2),
 mountainTrailPunch:product(["登頂記念の切符パンチ台","Summit ticket punch station","とうちょうきねんの きっぷパンチだい"],'🎟️',125,2),
 ceramicSlipCaster:product(["器の鋳込み型を開いた台","Ceramic slip mold station","うつわの いこみがたを ひらいただい"],'🏺',130,0),
 ceramicKilnConeRack:product(["焼き加減をみる窯の温度見本","Kiln firing cone display","やきかげんを みる かまの おんどみほん"],'🌡️',115,0),
 ceramicSgraffitoWheel:product(["かき落とし模様の回転台","Sgraffito decorating turntable","かきおとしもようの かいてんだい"],'🌀',136,1),
 ceramicHandleJig:product(["マグ取っ手を曲げる型台","Pottery handle shaping jig","マグの とってを まげる かただい"],'☕',114,1),
 ceramicTileNipper:product(["陶板を割り形に整える台","Ceramic tile nipping bench","とうばんを わりがたに ととのえるだい"],'🔷',127,2),
 ceramicPlasterLathe:product(["石こうの原型を削る台","Plaster master turning bench","せっこうの げんけいを けずるだい"],'⚙️',146,2),
 libraryReturnSlot:product(["図書室の返却ポスト","Library book-return cabinet","としょしつの へんきゃくポスト"],'📮',132,0),
 libraryAtlasDrawer:product(["大判地図の平たい引き出し","Library atlas flat-file drawers","おおばんちずの ひらたい ひきだし"],'🗺️',145,0),
 libraryMicrofilmCradle:product(["資料フィルムの巻き取り台","Microfilm spooling desk","しりょうフィルムの まきとりだい"],'🎞️',143,1),
 libraryTactileMap:product(["触って読む図書館の案内図","Tactile library floor-plan stand","さわって よむ としょかんの あんないず"],'🧭',136,1),
 libraryBookRepairTray:product(["図書の破れを直す補修台","Library book repair table","としょの やぶれを なおす ほしゅうだい"],'🩹',122,2),
 libraryParcelScale:product(["巡回図書の小包はかり","Travelling library parcel scale","じゅんかいとしょの こづつみはかり"],'⚖️',128,2),
} as const;
export type IndoorFurnitureWaveSixteen=keyof typeof INDOOR_FURNITURE_WAVE_SIXTEEN;
export const isIndoorFurnitureWaveSixteen=(id:string):id is IndoorFurnitureWaveSixteen=>Object.hasOwn(INDOOR_FURNITURE_WAVE_SIXTEEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveSixteen(id:IndoorFurnitureWaveSixteen,b:Piece,o:Piece){
 const w='#ad7856',g='#758f82',y='#d4a75b',k='#4a5562',q='#a0a9ab',p='#f1dfbd',r='#bc6772',v='#75a7a1',a='#829ac4';
 const slab=(c:string,width:number,depth:number)=>{b(c,0,.055,0,width,.11,depth);b(c,0,.12,0,width*.92,.029,depth*.94);};
 const feet=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.056,h,.05);};
 const tray=(c:string,h:number,width:number,depth:number)=>{
  b(c,0,h,0,width,.048,depth);
  for(const i of [-1,1]){
   b(c,i*(width/2-.015),h+.04,0,.03,.084,depth);
   b(c,0,h+.04,i*(depth/2-.015),width-.06,.084,.03);
  }
 };
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,thick:number)=>{
  const dx=u-x,dy=v-y,dz=w-z;
  const length=Math.hypot(dx,dy,dz);
  const mesh=b(c,(x+u)/2,(y+v)/2,(z+w)/2,thick,length,thick);
  mesh.rotation.z=-Math.asin(dx/length);
  mesh.rotation.x=Math.atan2(dz,dy);
  return mesh;
 };
 switch(id){
 case 'bookbindSewingFrame':
  slab(w,.56,.40);
  for(const x of [-.25,.25])rod(g,x,.15,-.11,x,.78,-.11,.035);
  rod(w,-.27,.77,-.11,.27,.77,-.11,.047);
  for(const x of [-.18,-.09,0,.09,.18])rod(y,x,.30,-.09,x,.74,-.11,.014);
  b(p,0,.28,.022,.42,.094,.31);return;
 case 'bookbindGildingCushion':
  feet(w,.37,.26,.17);
  b(w,0,.39,0,.65,.06,.46);
  o(r,-.073,.455,.025,.41,.095,.32);
  for(const x of [-.16,-.07,.015])b(y,x,.497,.038,.062,.015,.095).rotation.y=x*3;
  rod(q,.24,.45,-.16,.14,.53,.12,.025);return;
 case 'bookbindPaperDryer':
  for(const x of [-.27,.27])for(const z of [-.14,.14])rod(w,x,.034,z,x,.844,z,.047);
  for(let i=0;i<6;i++){b(g,0,.16+i*.12,0,.58,.032,.38);
  b(p,-.06+(i%2)*.12,.183+i*.12,.042,.37,.012,.34).rotation.y=.08*i;}return;
 case 'bookbindLyingPress':
  slab(w,.6,.43);
  for(const z of [-.14,.14])b(w,0,.308,z,.61,.29,.07);
  b(r,0,.335,.052,.39,.22,.12);
  for(const x of [-.24,.24]){rod(q,x,.21,-.25,x,.21,.25,.047);
  rod(y,x-.076,.21,.22,x+.076,.21,.22,.036);
  o(y,x,.21,.25,.07,.07,.077);}return;
 case 'bookbindCornerGauge':
  feet(w,.39,.25,.17);
  b(g,0,.41,0,.61,.05,.45);
  b(k,-.12,.47,.02,.29,.042,.30).rotation.y=.38;
  for(const s of [-1,1])rod(y,.11,.46,-.07,.24,.46,s*.12,.033);
  o(r,-.22,.471,-.11,.13,.065,.12);return;
 case 'bookbindMarblingBath':
  feet(g,.31,.24,.14);
  tray(q,.38,.63,.43);
  b(v,0,.374,0,.554,.024,.354);
  for(let i=0;i<6;i++){o(i%2?a:r,-.215+i*.086,.392,(i%3-1)*.075,.19,.013,.07).rotation.y=i*.69;}b(w,.27,.443,.02,.04,.039,.36);return;
 case 'mountainAvalancheBeacon':
  slab(g,.55,.39);
  rod(q,.14,.14,-.08,.14,.67,-.08,.057);
  b(k,.12,.66,-.071,.21,.36,.11).rotation.z=.19;
  o(a,-.11,.445,.065,.22,.26,.085);
  b(p,.132,.706,.009,.123,.11,.025);
  for(let i=0;i<3;i++)rod(y,-.17+i*.066,.60,.072,-.24+i*.071,.65+i*.048,.066,.025);return;
 case 'mountainSkiWaxBench':
  feet(g,.315,.26,.15);
  b(w,0,.34,0,.72,.059,.38);
  for(const z of [-.10,.103]){b(v,0,.425,z,.71,.045,.066);
  b(a,.347,.455,z,.075,.043,.066).rotation.z=.4;
  b(q,-.03,.386,z,.17,.09,.063);}b(r,.13,.413,-.175,.17,.059,.053);return;
 case 'mountainCramponRack':
  slab(w,.5,.42);
  for(const x of [-.20,.20])rod(g,x,.1,-.11,x,.82,-.11,.053);
  b(g,0,.82,-.11,.46,.055,.065);
  for(const x of [-.117,.118]){b(q,x,.57,0,.14,.30,.046).rotation.z=x*.95;
  for(const dx of [-.06,.06])for(const yy of [.47,.565,.66])rod(y,x+dx,yy,.009,x+dx,yy-.052,.10,.026);}return;
 case 'mountainSnowGauge':
  slab(g,.55,.46);
  o(p,0,.155,0,.49,.15,.40);
  rod(k,-.09,.11,-.066,-.09,1.079,-.066,.057);
  for(let i=0;i<9;i++)b(i%2?r:p,-.09,.19+i*.091,-.028,.061,.041,.025);
  o(a,.16,.32,.01,.18,.18,.18);
  rod(q,.16,.22,.01,.16,.43,.01,.02);return;
 case 'mountainGloveHeater':
  slab(k,.56,.41);
  b(g,0,.315,0,.45,.39,.37);
  for(const x of [-.137,.137]){rod(q,x,.45,.04,x,.75,-.03,.047);
  o(x<0?v:r,x,.795,.014,.143,.201,.101);
  o(y,x+.068,.761,.032,.073,.099,.06);}for(let i=0;i<5;i++)b(q,0,.165+i*.044,.197,.35,.018,.02);return;
 case 'mountainTrailPunch':
  feet(w,.43,.24,.15);
  b(w,0,.452,0,.60,.049,.39);
  b(r,-.168,.628,-.085,.11,.32,.14);
  rod(y,-.16,.747,-.08,.17,.78,.08,.051);
  o(k,.20,.787,.111,.13,.067,.074);
  b(p,.039,.496,.10,.26,.021,.16).rotation.y=.23;return;
 case 'ceramicSlipCaster':
  feet(w,.36,.23,.17);
  b(w,0,.39,0,.63,.064,.47);
  for(const x of [-.143,.143]){b(p,x,.55,-.045,.247,.252,.24).rotation.y=x*2;
  o(y,x,.566,.074,.142,.194,.048);
  o(r,x,.576,.097,.099,.145,.026);}o(v,.17,.445,.168,.13,.052,.11);return;
 case 'ceramicKilnConeRack':
  slab(g,.59,.44);
  b(r,0,.28,-.11,.58,.37,.14);
  for(let i=0;i<5;i++){const x=-.21+i*.104;
  rod(q,x,.21,.066,x+.055*i/4,.47-i*.026,.067,.049);
  b(p,x,.145,.165,.08,.028,.102);}b(k,0,.48,-.09,.59,.035,.17);return;
 case 'ceramicSgraffitoWheel':
  slab(w,.55,.45);
  rod(g,0,.1,0,0,.38,0,.08);
  o(q,0,.382,0,.49,.075,.43);
  o(r,0,.501,0,.39,.211,.35);
  for(let i=0;i<10;i++)rod(p,-.15+i*.033,.507,.15,-.132+i*.032,.555,.17,.015);
  rod(y,.20,.136,-.15,.23,.222,.16,.031);return;
 case 'ceramicHandleJig':
  slab(g,.60,.42);
  b(w,0,.264,-.06,.54,.34,.10);
  for(const x of [-.17,0,.17]){for(let i=0;i<8;i++){let t=i*Math.PI/7-.5;const j=t+.28;
  rod(r,x+.064*Math.sin(t),.25+.1*Math.cos(t),.026,x+.064*Math.sin(j),.25+.1*Math.cos(j),.026,.027);}o(y,x,.253,.027,.051,.09,.038);}b(p,.19,.127,.135,.16,.029,.087);return;
 case 'ceramicTileNipper':
  feet(w,.35,.24,.15);
  b(g,0,.378,0,.62,.061,.42);
  for(let i=0;i<6;i++)b([r,a,v][i%3],-.222+i*.071,.423,.12,.06,.026,.065).rotation.y=i*.42;
  rod(q,.17,.49,-.15,-.05,.43,.106,.037);
  rod(q,-.032,.48,-.15,.11,.43,.105,.038);
  o(y,.05,.478,-.004,.078,.042,.07);return;
 case 'ceramicPlasterLathe':
  feet(k,.32,.25,.15);
  b(w,0,.349,0,.67,.062,.44);
  for(const x of [-.25,.25])b(g,x,.49,-.03,.107,.277,.17);
  rod(q,-.28,.545,-.034,.29,.545,-.034,.055);
  for(let i=0;i<6;i++)o(p,-.139+i*.048,.545,-.034,.068,.15+i*.016,.16+i*.014);
  o(r,-.32,.545,-.03,.059,.20,.20);return;
 case 'libraryReturnSlot':
  slab(g,.62,.48);
  b(v,0,.440,-.01,.57,.63,.42);
  b(k,0,.617,.213,.43,.111,.039);
  b(q,0,.567,.226,.45,.024,.04);
  b(p,.047,.606,.251,.269,.032,.126).rotation.x=.185;
  b(y,0,.386,.218,.17,.046,.021);return;
 case 'libraryAtlasDrawer':
  slab(w,.72,.54);
  b(w,0,.395,-.054,.67,.57,.44);
  for(let i=0;i<5;i++){b(g,0,.176+i*.104,.169+i%2*.035,.631,.087,.11);
  o(y,-.17,.184+i*.104,.241+i%2*.034,.09,.035,.037);
  o(y,.17,.184+i*.104,.241+i%2*.034,.09,.035,.037);}b(p,-.06,.703,.009,.49,.022,.34).rotation.y=.18;return;
 case 'libraryMicrofilmCradle':
  slab(k,.62,.50);
  b(g,0,.31,-.07,.55,.38,.17);
  for(const x of [-.17,.17]){o(q,x,.397,.083,.193,.20,.034);
  o(k,x,.397,.107,.122,.13,.025);
  o(y,x,.397,.127,.061,.061,.035);}rod(r,-.15,.315,.113,.15,.315,.113,.024);
  b(a,0,.173,.146,.33,.101,.135).rotation.x=.24;return;
 case 'libraryTactileMap':
  slab(w,.54,.42);
  rod(g,0,.10,-.04,0,.65,-.04,.114);
  b(w,0,.668,0,.64,.075,.48).rotation.x=.2;
  b(p,0,.708,.015,.592,.026,.419).rotation.x=.2;
  for(const x of [-.204,-.096,.009,.146])b(k,x,.706,.06,.057,.029,.28).rotation.x=.2;
  for(let i=0;i<6;i++)o(r,-.13+i*.045,.752,-.13,.023,.021,.023);return;
 case 'libraryBookRepairTray':
  feet(w,.365,.26,.17);
  tray(g,.405,.64,.44);
  b(v,-.097,.449,.047,.33,.057,.238).rotation.y=.23;
  b(p,-.095,.485,.048,.30,.025,.215).rotation.y=.23;
  rod(r,.217,.45,-.171,.052,.453,-.131,.025);
  o(y,.217,.452,.065,.125,.052,.119);return;
 case 'libraryParcelScale':
  slab(w,.60,.39);
  b(g,0,.249,-.01,.521,.246,.34);
  o(p,0,.249,.179,.214,.15,.05);
  rod(r,-.036,.223,.217,.036,.282,.218,.015);
  b(q,0,.397,0,.57,.061,.365);
  b(w,.061,.535,-.042,.293,.218,.26).rotation.y=.18;
  for(const x of [.011,.119])b(y,x,.538,.094,.021,.216,.028);return;
 }
}
