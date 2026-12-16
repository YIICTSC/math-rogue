/** Twelve distinct, placeable room pieces. Dimensions are in tiles. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_SEVEN={
 parkCarousel:item(['遊園地のメリーゴーラウンド模型','Carousel model','ゆうえんちの メリーゴーラウンドの もけい'],'🎠',150,0),
 parkPrizeClaw:item(['遊園地のクレーンゲーム','Prize claw machine','ゆうえんちの クレーンゲーム'],'🧸',146,1),
 parkTicketBooth:item(['遊園地の入場券売り場','Park ticket booth','ゆうえんちの にゅうじょうけん うりば'],'🎟️',128,2),
 cityTurnstile:item(['駅の自動改札機','Station ticket gate','えきの じどうかいさつき'],'🚉',117,0),
 cityFireEscapeShelf:item(['街の非常階段型本棚','Fire escape bookshelf','まちの ひじょうかいだんの ほんだな'],'📚',132,1),
 cityDrinkMachine:item(['街角の飲料自動販売機','City drink vending machine','まちかどの のみもの じどうはんばいき'],'🥤',142,2),
 nordicBlanketLadder:item(['北欧の毛布はしご','Nordic blanket ladder','ほくおうの もうふはしご'],'🧶',88,0),
 nordicPleatedFloorLamp:item(['北欧の折りひだランプ','Nordic pleated floor lamp','ほくおうの おりひだ ランプ'],'💡',109,1),
 nordicOvalSideboard:item(['北欧の楕円サイドボード','Nordic oval sideboard','ほくおうの だえん サイドボード'],'🪵',123,2),
 coastLifebuoyStand:item(['海辺の救命浮輪スタンド','Coastal lifebuoy stand','うみべの きゅうめい うきわスタンド'],'🛟',85,0),
 coastDivingHelmet:item(['真鍮の潜水ヘルメット展示','Diving helmet display','しんちゅうの せんすいヘルメット'],'🤿',121,1),
 coastLobsterTrap:item(['漁港のロブスターかご','Harbor lobster trap','ぎょこうの ロブスターかご'],'🦞',91,2),
} as const;
export type IndoorFurnitureWaveSeven=keyof typeof INDOOR_FURNITURE_WAVE_SEVEN;
export const isIndoorFurnitureWaveSeven=(id:string):id is IndoorFurnitureWaveSeven=>Object.hasOwn(INDOOR_FURNITURE_WAVE_SEVEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveSeven(id:IndoorFurnitureWaveSeven,b:Piece,o:Piece){
 const oak='#bb8d66',wood='#956d54',ivory='#f6e1ad',ink='#414658',brass='#c09147',glass='#a6d8cf',mint='#74a598',rust='#c15c59',pink='#dc90a3',sky='#83abc1';
 switch(id){
  case 'parkCarousel': {
   o('#674b66',0,.096,0,.73,.181,.73);o('#cb7676',0,.183,0,.7,.104,.7);
   b(brass,0,.53,0,.053,.68,.052);
   for(let i=0;i<4;i++){
    const a=Math.PI*i/2,x=Math.cos(a)*.212,z=Math.sin(a)*.212,m=[ivory,mint,pink,sky][i];
    b(brass,x,.53,z,.021,.59,.021);
    o(m,x,.395,z,.177,.081,.135).rotation.y=-a;
    o(m,x+.067*Math.cos(a),.46,z+.067*Math.sin(a),.068,.114,.064).rotation.y=-a;
    o(m,x+.094*Math.cos(a),.502,z+.094*Math.sin(a),.089,.053,.072).rotation.y=-a;
    for(const y of [-.036,.035])b(wood,x+.035*Math.sin(a),.335,z+y,.023,.067,.021);
   }
   for(let i=0;i<12;i++){const a=Math.PI*i/6;
    b(i%2?rust:ivory,Math.cos(a)*.171,.837,Math.sin(a)*.171,.348,.043,.107).rotation.y=-a;
    o(pink,Math.cos(a)*.323,.796,Math.sin(a)*.323,.061,.052,.058);
   }
   o(brass,0,.909,0,.094,.127,.094);return;
  }
  case 'parkPrizeClaw':
   b(ink,0,.088,0,.62,.166,.53);b(pink,0,.254,0,.61,.232,.52);
   b('#886684',0,.692,-.239,.6,.657,.038);b('#e198a6',0,1.062,0,.62,.102,.55);
   b(ivory,0,.43,0,.575,.067,.523);
   for(const x of [-.279,.279])for(const z of [-.238,.236])b(pink,x,.735,z,.052,.618,.047);
   b(glass,0,.532,.26,.516,.146,.025);b(brass,0,.941,-.046,.463,.022,.029);
   b(ink,.057,.855,-.018,.02,.165,.023);o(brass,.057,.775,-.018,.104,.053,.09);
   for(const x of [-.006,.121])b(ink,x,.72,-.017,.025,.091,.027).rotation.z=x>.05?.36:-.36;
   for(const [x,c] of [[-.17,sky],[-.03,ivory],[.145,mint]] as const){
    o(c,x,.493,.043,.119,.069,.104);o(c,x,.554,.055,.079,.086,.081);
    for(const side of [-1,1])o(c,x+side*.03,.585,.055,.039,.039,.037);
   }
   b(ink,0,.254,.268,.222,.107,.02);o(brass,.229,.294,.279,.054,.054,.023);return;
  case 'parkTicketBooth':
   b(ink,0,.083,0,.702,.166,.57);b('#8c5369',0,.32,.009,.658,.354,.513);
   b(wood,0,.531,.095,.687,.061,.505);
   for(const x of [-.293,.293])b('#a77a75',x,.768,.116,.068,.443,.068);
   b('#875566',0,.763,-.217,.638,.459,.044);b(rust,0,1.005,0,.714,.097,.581);
   for(let i=-3;i<=3;i++)b(i%2?ivory:rust,i*.095,.998,.222,.094,.065,.179).rotation.x=.31;
   o(brass,0,1.101,0,.096,.09,.093);b(ivory,0,.881,.222,.267,.086,.024);
   for(let i=-2;i<=2;i++)b(ink,i*.04,.879,.239,.021,.034,.011);
   b(ink,.181,.596,.07,.158,.073,.141);b(ivory,.157,.643,.073,.092,.016,.057);return;
  case 'cityTurnstile':
   for(const x of [-.239,.239]){
    b(ink,x,.076,0,.193,.139,.708);b('#8a9ba3',x,.338,0,.192,.46,.68);
    b('#c1c8c9',x,.577,0,.218,.067,.738);b(ink,x,.615,.216,.175,.037,.149);
    b(mint,x,.638,.217,.104,.018,.085);b('#5fd4a8',x,.387,.345,.149,.066,.018);
   }
   b('#dd7666',-.141,.396,-.014,.193,.148,.033).rotation.y=.24;
   b('#dd7666',.141,.396,-.014,.193,.148,.033).rotation.y=-.24;
   b(brass,.243,.647,.22,.039,.013,.036);return;
  case 'cityFireEscapeShelf':
   for(const x of [-.303,.303])for(const z of [-.173,.173])b(ink,x,.567,z,.045,1.121,.055);
   for(const y of [.16,.504,.843,1.113]){b('#586277',0,y,0,.635,.058,.405);b(ink,0,y+.09,-.193,.635,.032,.035);}
   for(let i=0;i<8;i++)b(ink,-.22+i*.063,.225+i*.068,.191,.081,.042,.114);
   b(ink,.015,.548,.253,.648,.028,.027).rotation.z=.8;
   for(const [x,y,h,c] of [[-.201,.65,.187,ivory],[-.128,.68,.251,mint],[.113,1.002,.218,pink],[.203,.99,.185,brass]] as const){
    b(c,x,y,-.09,.058,h,.125);b(ink,x,y+.032,-.024,.044,.018,.011);
   }return;
  case 'cityDrinkMachine':
   b(ink,0,.083,0,.552,.156,.576);b('#6a91a7',0,.621,-.063,.543,1.036,.457);
   b(ivory,0,.897,.174,.449,.437,.06);b('#d6e5cd',0,.905,.214,.406,.375,.023);
   for(let row=0;row<2;row++){
    const y=.819+row*.163;b(ink,-.007,y-.071,.244,.351,.026,.031);
    for(let i=0;i<4;i++){const x=(i-1.5)*.081;
     b([mint,rust,sky,brass][(i+row)%4],x,y,.237,.053,.106,.024);b(ivory,x,y+.056,.244,.051,.015,.013);
    }
   }
   b(ink,0,.475,.189,.36,.156,.066);b('#92bad1',0,.459,.231,.288,.089,.022);
   b(ink,.179,.618,.208,.062,.068,.03);o(brass,.185,.641,.232,.031,.031,.016);return;
  case 'nordicBlanketLadder':
   for(const x of [-.217,.217])b(oak,x,.55,0,.052,1.079,.063).rotation.x=.255;
   for(let i=0;i<5;i++){const y=.24+i*.167,z=.155-y*.254;b(oak,0,y,z,.475,.04,.048);}
   b('#a98eac',.069,.578,.053,.297,.527,.046).rotation.x=.11;
   b(ivory,-.018,.597,.083,.235,.347,.062).rotation.x=.11;
   for(let i=-2;i<=2;i++)b(wood,-.018+i*.037,.408,.101,.019,.047,.017);
   for(const y of [.524,.559,.594])b('#c39268',-.018,y,.117,.216,.018,.012);
   return;
  case 'nordicPleatedFloorLamp':
   o(oak,0,.053,0,.439,.102,.422);b(wood,0,.481,0,.062,.916,.062);
   o('#f4ae70',0,.958,0,.199,.175,.204);o(ivory,0,1.151,0,.271,.079,.275);
   for(let i=0;i<18;i++){
    const a=i*Math.PI/9,x=Math.sin(a),z=Math.cos(a),r=i%2?.222:.207;
    const p=b(i%2?'#e3ad7b':'#efd0a4',x*r,1.037,z*r,.079,.219,.034);
    p.rotation.y=a;p.rotation.x=.478;
   }
   o(oak,0,.815,0,.429,.048,.425);return;
  case 'nordicOvalSideboard':
   for(const x of [-.247,.247])for(const z of [-.153,.153])b(wood,x,.177,z,.062,.341,.056).rotation.z=-x*.52;
   o(wood,0,.361,0,.747,.12,.593);b(oak,0,.508,0,.615,.316,.457);
   o(oak,0,.517,0,.748,.353,.554);o('#d4a27b',0,.671,0,.746,.086,.554);
   b('#ae8467',0,.504,.226,.479,.236,.078);
   for(let j=-4;j<=4;j++)b(j%2?'#c19774':'#a6775c',j*.053,.51,.271,.03,.207,.021);
   b(brass,-.042,.535,.291,.094,.028,.022);return;
  case 'coastLifebuoyStand':
   b(wood,0,.057,0,.519,.107,.524);b(oak,0,.425,0,.087,.836,.085);
   b(sky,0,.861,0,.462,.106,.087);b(mint,0,.872,.052,.307,.052,.023);
   for(let i=0;i<24;i++){
    const a=Math.PI*i/12,m=i%6<=1?ivory:rust;
    o(m,Math.cos(a)*.224,.583+Math.sin(a)*.224,.102,.113,.113,.108);
   }
   b(brass,0,.805,.087,.035,.077,.038);o(ivory,0,.271,.163,.098,.065,.064);return;
  case 'coastDivingHelmet':
   b(ink,0,.084,0,.538,.168,.544);b(oak,0,.192,0,.556,.078,.559);
   o(brass,0,.341,0,.514,.213,.447);o('#bf8257',0,.564,-.016,.484,.483,.468);
   o(ink,0,.573,.216,.302,.3,.067);o('#618b9b',0,.575,.25,.217,.212,.042);
   for(let j=-1;j<=1;j++)b(brass,j*.056,.575,.275,.019,.158,.021);
   for(let j=-1;j<=1;j++)b(brass,0,.575+j*.056,.275,.158,.018,.021);
   for(const x of [-.238,.238])o(brass,x,.582,-.007,.066,.126,.146);
   o(brass,0,.797,-.016,.145,.135,.116);return;
  case 'coastLobsterTrap':
   b(wood,0,.078,0,.641,.141,.644);
   for(const z of [-.271,.271]){
    for(let i=0;i<=10;i++){const t=i*Math.PI/10;
     b(oak,Math.cos(t)*.277,.183+Math.sin(t)*.364,z,.096,.043,.06).rotation.z=t-Math.PI/2;
    }
   }
   for(let i=0;i<=10;i++){const t=i*Math.PI/10;
    b(mint,Math.cos(t)*.287,.183+Math.sin(t)*.376,0,.027,.033,.577);
   }
   for(const z of [-.103,.064,.214])for(let i=1;i<10;i++){
    const t=i*Math.PI/10;b('#6a8582',Math.cos(t)*.288,.182+Math.sin(t)*.364,z,.076,.018,.02).rotation.z=t-Math.PI/2;
   }
   b('#d2a36f',0,.213,.297,.275,.031,.057);o(ivory,.096,.138,-.199,.156,.083,.109);return;
 }
}
