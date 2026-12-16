/** Original conservation, coastal, farm and research pieces with one-tile geometry. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TEN={
 antiqueBookPress:item(['古書修復の製本プレス','Antique bookbinder’s press','こしょの せいほん プレス'],'📚',133,1),
 antiqueTravelTrunk:item(['古い旅支度の衣装トランク','Antique wardrobe trunk','ふるい たびの いしょうトランク'],'🧳',128,0),
 antiqueCobblerBench:item(['靴職人の修理台','Antique cobbler’s bench','くつしょくにんの しゅうりだい'],'👞',116,2),
 coastKnotSchool:item(['船乗りのロープ結び見本','Sailor’s knot display','ふなのりの ロープむすび みほん'],'🪢',109,1),
 coastChartTable:item(['灯台守の海図卓','Lighthouse chart table','とうだいもりの かいずだく'],'🗺️',146,0),
 coastDayShapeStand:item(['港の昼間信号標本','Harbor day-shape display','みなとの ひるの しんごう みほん'],'🚩',122,2),
 farmEggCandler:item(['農家のたまご検卵箱','Farmhouse egg candling box','のうかの たまご けんらんばこ'],'🥚',93,1),
 farmHoneycombCase:item(['養蜂家の巣枠観察箱','Beekeeper’s comb case','ようほうかの すわく かんさつばこ'],'🍯',136,0),
 farmGrainMortar:item(['穀物をつく木臼','Farmhouse grain mortar','こくもつを つく きうす'],'🌾',101,2),
 orbitalStarTable:item(['軌道ラボの星図投影台','Orbital star-map table','きどうラボの せいず とうえいだい'],'🌌',157,0),
 orbitalSuitDock:item(['船外活動スーツ格納台','Spacewalk suit dock','せんがいかつどう スーツ かくのうだい'],'🧑‍🚀',149,1),
 orbitalSpectrumBench:item(['宇宙研究室の光分析台','Orbital optical analysis bench','うちゅうけんきゅうしつの ひかり ぶんせきだい'],'🌈',154,2),
} as const;
export type IndoorFurnitureWaveTen=keyof typeof INDOOR_FURNITURE_WAVE_TEN;
export const isIndoorFurnitureWaveTen=(id:string):id is IndoorFurnitureWaveTen=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTen(id:IndoorFurnitureWaveTen,b:Piece,o:Piece){
 const oak='#ae7a57',chestnut='#845a50',umber='#57404d',cream='#f2e0b7',iron='#677782',brass='#c9a05a',rose='#b86676',green='#6a9a85',sea='#709bb5',navy='#3f506b',chrome='#9bb4be',lilac='#9484b2';
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const a of [-x,x])for(const d of [-z,z])b(c,a,h/2,d,.063,h,.064);
 };
 const link=(c:string,x:number,y:number,X:number,Y:number,z:number,w:number)=>{
  b(c,(x+X)/2,(y+Y)/2,z,w,Math.hypot(X-x,Y-y),w).rotation.z=-Math.atan2(X-x,Y-y);
 };
 switch(id){
  case 'antiqueBookPress':
   b(chestnut,0,.097,0,.737,.194,.558);b(oak,0,.219,0,.695,.057,.529);
   for(const x of [-.265,.265]){
    b(umber,x,.534,0,.063,.593,.085);o(brass,x,.255,0,.128,.045,.129);o(brass,x,.81,0,.11,.061,.11);
   }
   b(umber,0,.806,0,.631,.095,.111);b(iron,0,.633,0,.07,.387,.066);
   for(let i=0;i<7;i++)o(iron,0,.505+i*.033,0,.106,.016,.101);
   b(iron,0,.468,0,.451,.072,.381);b(oak,0,.426,0,.471,.044,.391);
   for(let i=0;i<7;i++)b(i===0||i===6?rose:cream,.03,.287+i*.017,.022,.283,.014,.293);
   b(brass,0,.883,0,.521,.028,.028).rotation.y=.32;
   for(const x of [-.255,.255])o(chestnut,x,.884,-x*.32,.071,.058,.071);
   return;
  case 'antiqueTravelTrunk':
   b(umber,0,.037,0,.678,.069,.611);b(chestnut,-.14,.507,-.063,.381,.87,.416);
   b(oak,-.138,.527,.156,.364,.827,.039);b(chestnut,.225,.524,-.168,.221,.88,.372).rotation.y=-.58;
   b(cream,.215,.52,-.033,.165,.789,.037).rotation.y=-.58;
   for(const y of [.131,.862]){
    b(brass,-.14,y,.18,.343,.034,.02);
    for(const x of [-.285,.009])o(brass,x,y,.194,.042,.043,.023);
   }
   b(umber,-.143,.692,.177,.282,.043,.025);
   for(const x of [-.22,-.061])b(brass,x,.704,.18,.034,.06,.033);
   for(let i=0;i<3;i++){
    const y=.268+i*.105;
    b(lilac,-.149,y,.182,.284,.086,.069);
    b(brass,-.149,y,.23,.064,.014,.017);
   }
   for(const [x,y,c] of [[.153,.389,rose],[.221,.41,green],[.289,.393,navy]] as const){
    o(c,x,y,.069,.058,.032,.057);b(c,x,.272,.068,.048,.21,.018);
   }
   return;
  case 'antiqueCobblerBench':
   legs(chestnut,.361,.28,.187);b(oak,0,.396,0,.71,.074,.541);
   b(chestnut,0,.581,-.206,.69,.308,.071);b(umber,0,.74,-.205,.713,.039,.092);
   for(const [x,c] of [[-.231,umber],[.009,chestnut]] as const){
    o(c,x,.477,.084,.214,.091,.134);o(c,x-.056,.529,.104,.116,.143,.126);
    o(cream,x+.04,.469,.118,.124,.026,.129);
   }
   b(iron,.237,.511,.007,.043,.134,.172).rotation.x=.2;b(oak,.232,.587,-.077,.065,.053,.109);
   o(umber,.213,.462,.186,.092,.043,.107);o(brass,.213,.487,.186,.048,.018,.046);
   for(const x of [-.243,-.103,.067,.223])b(brass,x,.617,-.163,.028,.137,.026).rotation.z=x*.65;
   return;
  case 'coastKnotSchool':
   for(const x of [-.267,.267]){
    b(chestnut,x,.052,.017,.154,.101,.47);b(oak,x,.547,-.07,.066,.897,.071);
   }
   b(navy,0,.689,-.062,.62,.539,.08);b(chrome,0,.983,-.064,.651,.051,.11);
   for(const x of [-.189,0,.189]){
    b(brass,x,.847,.008,.128,.028,.046);
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6,z=.046+(x>0?Math.cos(a)*.028:0);
     const xx=x+Math.sin(a)*(x===0?.046:.071), yy=.683+Math.cos(a)*.112;
     b(x<0?cream:x===0?'#cbac7f':'#d8927f',xx,yy,z,.047,.022,.026).rotation.z=-a;
    }
    b(oak,x,.481,.019,.137,.041,.065);
   }
   b(rose,.032,.645,.089,.103,.035,.032).rotation.z=-.40;
   b(cream,-.219,.692,.09,.094,.033,.028).rotation.z=.42;
   return;
  case 'coastChartTable':
   legs(chestnut,.464,.283,.203);
   b(oak,0,.487,0,.732,.08,.605).rotation.x=-.24;
   b(cream,-.044,.552,.008,.529,.015,.414).rotation.x=-.24;
   for(const [x,z,w,d,angle] of [[-.156,-.041,.189,.095,-.4],[-.039,.04,.25,.065,.27],[.073,.109,.133,.049,-.42]]){
    o(green,x,.563-.25*z,z,w,.013,d).rotation.y=angle;
   }
   b(sea,.203,.535,.132,.154,.015,.021).rotation.y=.63;
   b(umber,-.207,.536,.153,.107,.014,.019).rotation.y=-.6;
   o(brass,.25,.616,-.181,.141,.036,.134).rotation.x=-.24;
   o(navy,.25,.638,-.179,.102,.014,.093).rotation.x=-.24;
   b(cream,.25,.651,-.18,.006,.009,.068).rotation.y=-.5;
   o(cream,-.252,.641,-.223,.074,.064,.232).rotation.y=-.12;
   return;
  case 'coastDayShapeStand':
   b(oak,0,.056,0,.675,.112,.58);b(navy,0,.14,0,.573,.073,.476);
   b(chestnut,0,.615,-.095,.062,.892,.069);b(oak,0,1.063,-.092,.598,.047,.066);
   for(const x of [-.212,0,.212])b(brass,x,.87,-.08,.013,.343,.014);
   o(umber,-.212,.752,-.077,.151,.151,.151);o(umber,-.212,.539,-.077,.143,.143,.143);
   for(const y of [.541,.655]){
    o(navy,0,y,-.074,.113,.113,.116).rotation.z=.785;
    b(navy,0,y,-.077,.109,.113,.061).rotation.z=.785;
   }
   for(let i=0;i<6;i++){
    const r=.162-i*.023;
    o(umber,.212,.508+i*.033,-.072,r,.038,r);
   }
   for(const x of [-.212,0,.212])b(brass,x,.203,.126,.139,.034,.106).rotation.x=.34;
   return;
  case 'farmEggCandler':
   legs(chestnut,.362,.253,.163);b(oak,0,.392,0,.618,.063,.469);
   b(umber,-.053,.539,-.034,.284,.236,.276);b(chestnut,-.053,.675,-.035,.303,.04,.287);
   o('#e8ab56',-.053,.699,-.029,.113,.025,.111);
   o('#f3cc96',-.053,.751,-.029,.088,.133,.085);
   b(green,.102,.482,.17,.187,.099,.151);
   for(const [x,z,c] of [[.063,.15,cream],[.145,.16,'#dba774'],[.105,.218,'#ebc898']] as const)o(c,x,.561,z,.059,.084,.057);
   b(brass,-.111,.556,.114,.052,.076,.017);
   return;
  case 'farmHoneycombCase':
   legs(umber,.308,.268,.17);
   b(oak,0,.366,0,.702,.086,.429);
   b(chestnut,0,.641,-.044,.551,.515,.094);b(oak,0,.923,-.03,.622,.057,.214);
   for(const x of [-.268,.268])b(oak,x,.66,.039,.071,.493,.136);
   b(brass,0,.665,.028,.47,.413,.047);
   for(let row=0;row<5;row++)for(let col=0;col<5;col++){
    const x=(col-2)*.087+(row%2-.5)*.038,y=.513+row*.073;
    o('#d58b46',x,y,.055,.074,.068,.039);o('#a86544',x,y,.08,.044,.042,.015);
   }
   o(iron,.209,.441,.137,.124,.063,.112);b(iron,.227,.5,.135,.061,.109,.063).rotation.z=-.38;
   return;
  case 'farmGrainMortar':
   o(chestnut,0,.084,0,.556,.162,.523);o(oak,0,.258,0,.38,.238,.367);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;b(chestnut,.174*Math.sin(a),.238,.166*Math.cos(a),.053,.224,.061).rotation.y=a;
   }
   o(oak,0,.406,0,.56,.139,.543);o(umber,0,.481,0,.412,.028,.391);
   o(cream,.057,.495,-.036,.202,.036,.128);o('#d0a478',-.106,.495,.055,.113,.032,.12);
   const tilt=-.28;
   b(chestnut,.077,.758,.088,.065,.508,.061).rotation.z=tilt;
   o(oak,-.004,.533,.084,.109,.196,.099).rotation.z=tilt;
   o(umber,.154,.996,.088,.081,.112,.082).rotation.z=tilt;
   return;
  case 'orbitalStarTable':
   o(navy,0,.067,0,.742,.133,.709);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    b(iron,Math.sin(a)*.221,.249,Math.cos(a)*.214,.094,.273,.121).rotation.z=-Math.sin(a)*.22;
   }
   o(chrome,0,.425,0,.76,.087,.725);o(navy,0,.472,0,.658,.027,.631);o(sea,0,.493,0,.605,.022,.58);
   for(const [x,z,w] of [[-.179,-.112,.041],[-.05,.046,.041],[.09,-.136,.035],[.183,.076,.047],[.07,.203,.034],[-.181,.153,.033]]){
    o(cream,x,.521,z,w,.032,w);o(sea,x,.556,z,w*.67,.026,w*.67);
   }
   for(const [x,z,w,angle] of [[-.116,-.031,.196,-.78],[.015,-.037,.22,.89],[.131,-.031,.219,-1.15],[.127,.142,.17,.88]]){
    b('#99d0c6',x,.518,z,w,.013,.015).rotation.y=angle;
   }
   for(const x of [-.21,.225])o(brass,x,.486,.234,.054,.033,.044);
   return;
  case 'orbitalSuitDock':
   b(navy,0,.065,0,.686,.13,.548);b(iron,0,.658,-.211,.613,1.043,.091);
   for(const x of [-.278,.278])b(chrome,x,.635,-.102,.074,.997,.131);
   b(navy,0,1.173,-.163,.671,.073,.154);b(sea,0,1.176,-.082,.574,.044,.021);
   o(cream,0,.939,.025,.231,.213,.187);o(sea,0,.951,.109,.162,.108,.051);o(chrome,.031,.98,.136,.054,.025,.016);
   b(cream,0,.736,.009,.204,.217,.154);b(lilac,0,.743,.096,.112,.089,.029);
   for(const x of [-.117,.117]){
    link(cream,x,.804,x*1.47,.577,.022,.07);o(brass,x*1.49,.553,.024,.071,.082,.07);
    link(cream,x*.46,.66,x*.66,.361,.024,.083);o(navy,x*.66,.319,.054,.102,.089,.145);
   }
   b(iron,-.075,.259,.061,.318,.044,.246);b(brass,.202,.452,-.111,.052,.239,.064);
   return;
  case 'orbitalSpectrumBench':
   legs(iron,.416,.294,.187);b(navy,0,.459,0,.77,.096,.558);b(chrome,0,.522,0,.684,.043,.406);
   b(navy,-.217,.653,-.036,.199,.215,.163);o(cream,-.115,.674,-.036,.048,.071,.075);
   b(iron,.001,.597,-.032,.065,.102,.069);
   o('#adccc9',.001,.689,-.037,.131,.13,.104).rotation.z=.78;
   b(iron,.218,.713,-.061,.065,.29,.231);b(navy,.173,.712,-.061,.039,.26,.209);
   for(let i=0;i<6;i++){
    const c=['#be677a','#d48b65','#debb73','#83b891','#72aabd','#947dba'][i];
    b(c,.149,.636+i*.029,-.057,.017,.018,.141);
   }
   b(umber,-.192,.553,.163,.252,.028,.061);b(sea,-.186,.573,.161,.073,.014,.032);
   return;
 }
}
