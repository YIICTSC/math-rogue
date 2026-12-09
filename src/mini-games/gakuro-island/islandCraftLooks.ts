/** Original tailored island wear. Shapes are in hero-relative metres, not palette swaps. */
type Swatch='tone'|'trim'|`#${string}`;
export type LookPart=readonly ['box'|'oval'|'wedge'|'ring',Swatch,number,number,number,number,number,number,number?];
type TailoredLook=Readonly<{names:readonly [string,string,string];tone:string;trim:string;price:number;parts:readonly LookPart[]}>;
export const ISLANDCRAFT_LOOKS={
  festivalHappi:{names:['お祭りの波はっぴ','Festival wave coat','おまつりの なみはっぴ'],tone:'#315999',trim:'#f5e7c9',price:25,parts:[
    ['box','tone',-.14,.49,.183,.144,.34,.102,-.11],['box','tone',.14,.49,.183,.144,.34,.102,.11],
    ['box','trim',-.095,.54,.244,.045,.26,.028,-.16],['box','trim',.095,.54,.244,.045,.26,.028,.16],
    ['box','#b74452',0,.39,.245,.396,.035,.035],['oval','trim',-.159,.43,.24,.057,.050,.02],['oval','trim',.159,.43,.24,.057,.050,.02]]},
  nordicKnit:{names:['北国の麦穂ベスト','Nordic wheat vest','きたぐにの むぎほ ベスト'],tone:'#d58d4b',trim:'#f8efcb',price:24,parts:[
    ['box','tone',0,.492,.198,.34,.30,.095],['wedge','trim',0,.59,.257,.17,.11,.025,Math.PI],
    ['box','#92533f',0,.373,.26,.352,.034,.024],['box','trim',0,.433,.254,.25,.025,.02],
    ['box','trim',-.071,.458,.257,.057,.022,.023,.64],['box','trim',.071,.458,.257,.057,.022,.023,-.64]]},
  antiqueVest:{names:['骨董屋の懐中時計ベスト','Antique watch waistcoat','こっとうやの とけい ベスト'],tone:'#4d6254',trim:'#dec37e',price:29,parts:[
    ['wedge','tone',-.08,.495,.215,.205,.34,.108,.12],['wedge','tone',.08,.495,.215,.205,.34,.108,-.12],
    ['box','#2d4240',0,.478,.267,.041,.23,.026],['oval','trim',-.08,.475,.282,.055,.055,.026],
    ['box','trim',-.027,.477,.275,.092,.012,.013,.3],['oval','#e9ddbb',.004,.546,.285,.017,.017,.012],
    ['oval','#e9ddbb',.004,.419,.285,.017,.017,.012]]},
  deckBib:{names:['港の帆布オーバーオール','Harbor canvas overalls','みなとの はんぷ オーバーオール'],tone:'#476680',trim:'#edab50',price:22,parts:[
    ['box','tone',0,.435,.218,.284,.227,.079],['box','#283d56',-.094,.556,.217,.068,.23,.075,-.1],
    ['box','#283d56',.094,.556,.217,.068,.23,.075,.1],['oval','trim',-.092,.504,.269,.039,.039,.019],
    ['oval','trim',.092,.504,.269,.039,.039,.019],['box','#789bb4',0,.431,.267,.133,.086,.03],
    ['box','trim',0,.448,.288,.082,.013,.017]]},
  schoolTie:{names:['放課後のセーラーカラー','After-school sailor collar','ほうかごの セーラーカラー'],tone:'#314579',trim:'#fff1dd',price:18,parts:[
    ['box','tone',-.095,.618,.225,.194,.072,.055,.70],['box','tone',.095,.618,.225,.194,.072,.055,-.70],
    ['box','trim',-.099,.62,.263,.171,.015,.016,.70],['box','trim',.099,.62,.263,.171,.015,.016,-.70],
    ['wedge','#b83f62',0,.487,.257,.112,.173,.041,Math.PI],['oval','#e27f86',0,.563,.274,.068,.048,.037]]},
  mageMantle:{names:['月灯りの魔法ケープ','Moonlit mage mantle','つきあかりの まほう ケープ'],tone:'#6a529a',trim:'#edcc74',price:32,parts:[
    ['wedge','tone',-.16,.56,.149,.183,.315,.132,-.36],['wedge','tone',.16,.56,.149,.183,.315,.132,.36],
    ['box','#523d79',0,.51,-.16,.34,.34,.068],['ring','trim',0,.599,.264,.093,.093,.024],
    ['oval','#a5d4cf',0,.596,.278,.048,.05,.024],['box','trim',-.194,.437,.226,.11,.019,.019,-.32],
    ['box','trim',.194,.437,.226,.11,.019,.019,.32]]},
  orbitHarness:{names:['宇宙郵便の通信ハーネス','Orbital post harness','うちゅう ゆうびんの ハーネス'],tone:'#36646f',trim:'#8cf1d2',price:31,parts:[
    ['box','tone',-.113,.491,.203,.06,.31,.084,-.1],['box','tone',.113,.491,.203,.06,.31,.084,.1],
    ['box','#eee1c2',0,.504,.247,.263,.132,.096],['box','tone',.012,.508,.303,.141,.058,.021],
    ['box','trim',.018,.51,.316,.103,.017,.014],['box','#e88159',-.079,.509,.316,.025,.025,.014],
    ['box','#eee1c2',.107,.599,.259,.021,.156,.027,-.1],['oval','trim',.095,.668,.264,.044,.044,.034]]},
  orchardBelt:{names:['果樹園の収穫ベルト','Orchard harvest belt','かじゅえんの しゅうかく ベルト'],tone:'#946a3c',trim:'#eabf7c',price:19,parts:[
    ['box','#654a39',0,.478,.213,.4,.059,.055],['ring','trim',0,.478,.254,.069,.069,.024],
    ['wedge','tone',-.141,.41,.235,.14,.151,.105,Math.PI],['wedge','tone',.141,.41,.235,.14,.151,.105,Math.PI],
    ['oval','#b9554a',-.135,.454,.285,.058,.047,.043],['oval','#e8974d',.132,.452,.28,.047,.047,.045],
    ['box','#68884c',-.134,.478,.286,.039,.017,.015,-.35]]},
  cityRaincoat:{names:['雨あがりの街角コート','City raincoat','あめあがりの まちかど コート'],tone:'#e0ad44',trim:'#fcf2c7',price:27,parts:[
    ['box','tone',-.107,.5,.199,.18,.329,.087,-.03],['box','tone',.107,.5,.199,.18,.329,.087,.03],
    ['box','#ae7840',0,.492,.252,.035,.304,.035],['box','trim',-.111,.439,.26,.113,.043,.03,.17],
    ['box','trim',.111,.439,.26,.113,.043,.03,-.17],['wedge','trim',-.104,.63,.253,.107,.096,.025,-.5],
    ['wedge','trim',.104,.63,.253,.107,.096,.025,.5]]},
  midwayBow:{names:['遊園地の星リボン','Midway starlight bow','ゆうえんちの ほしリボン'],tone:'#a94669',trim:'#f7cc6c',price:17,parts:[
    ['wedge','tone',-.08,.575,.248,.165,.125,.072,-Math.PI/2],['wedge','tone',.08,.575,.248,.165,.125,.072,Math.PI/2],
    ['box','tone',-.042,.484,.242,.045,.127,.053,-.4],['box','tone',.042,.484,.242,.045,.127,.053,.4],
    ['oval','#f7a5a9',0,.574,.296,.064,.059,.033],['box','trim',0,.573,.319,.046,.046,.014,Math.PI/4]]},
  retroCamera:{names:['レトロ商店街のカメラ','Retro arcade camera','レトロ しょうてんがいの カメラ'],tone:'#ce7656',trim:'#e7c9a2',price:28,parts:[
    ['box','#6b4745',-.10,.576,.211,.036,.26,.039,-.32],['box','#6b4745',.10,.576,.211,.036,.26,.039,.32],
    ['box','tone',0,.437,.223,.291,.158,.133],['box','trim',0,.485,.282,.28,.048,.03],
    ['ring','#364a57',.027,.433,.306,.116,.116,.056],['oval','#74acba',.027,.433,.338,.068,.068,.027],
    ['box','#fff0bb',-.087,.479,.307,.045,.028,.018]]},
  reedWovenBag:{names:['水辺の編みかご','Reed-woven shoulder basket','みずべの あみかご'],tone:'#9b7545',trim:'#efbe73',price:23,parts:[
    ['box','#986741',-.108,.579,.213,.048,.275,.04,-.36],['oval','tone',-.132,.432,.246,.25,.199,.13,-.08],
    ['box','trim',-.132,.478,.304,.22,.036,.028,-.08],['box','trim',-.132,.433,.316,.213,.022,.018,-.08],
    ['box','trim',-.132,.39,.308,.176,.022,.018,-.08],['box','#70593e',-.174,.444,.326,.019,.122,.02,-.08],
    ['box','#70593e',-.095,.436,.326,.019,.122,.02,-.08]]},
} as const satisfies Record<string,TailoredLook>;
export type IslandcraftLook=keyof typeof ISLANDCRAFT_LOOKS;
export function islandcraftLook(id:string):TailoredLook|undefined{
 return Object.hasOwn(ISLANDCRAFT_LOOKS,id)?ISLANDCRAFT_LOOKS[id as IslandcraftLook]:undefined;
}
