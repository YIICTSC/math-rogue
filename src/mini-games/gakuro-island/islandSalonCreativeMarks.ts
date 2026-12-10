type LocalNames=readonly [string,string,string];
type Dot=readonly [x:number,y:number,w:number,h:number,turn?:number,round?:boolean];
export const SALON_MARK_GEOMETRY={
 constellation:[[.348,-.146,.031,.031,Math.PI/4],[.391,-.090,.020,.025,-.12,true],[.438,-.037,.027,.027,Math.PI/4],[.386,-.096,.113,.012,.80]],
 blossom:[[.342,-.104,.039,.041,0,true],[.370,-.063,.044,.041,-.2,true],[.404,-.102,.041,.037,.2,true],[.365,-.138,.044,.047,0,true],[.372,-.103,.022,.023,0,false]],
 comet:[[.312,-.111,.044,.043,.78],[.364,-.087,.091,.019,.55,true],[.415,-.044,.046,.014,.61,true],[.341,-.132,.065,.013,.30,true]],
 leaf:[[.326,-.127,.044,.098,-.68,true],[.395,-.117,.052,.088,.58,true],[.361,-.085,.018,.107,.15,true]],
 carnival:[[.360,-.112,.071,.092,.785],[.425,-.047,.028,.035,.785]],
 snowCrystal:[[.377,-.094,.086,.012,0],[.377,-.094,.086,.012,Math.PI/3],[.377,-.094,.086,.012,Math.PI*2/3],[.427,-.142,.025,.025,.78]],
 sunray:[[.352,-.088,.072,.038,.42,true],[.382,-.036,.061,.015,.86,true],[.424,-.064,.053,.014,.31,true],[.413,-.117,.045,.014,-.30,true]],
 theatre:[[.353,-.106,.128,.031,.64,true],[.396,-.149,.075,.031,-.48,true],[.421,-.088,.036,.037,.58]],
} as const satisfies Record<string,readonly Dot[]>;
export type SalonCreativeMark=keyof typeof SALON_MARK_GEOMETRY;
export const SALON_CREATIVE_MAKEUP={
 constellationDots:{names:['星座の点と線','Constellation tracing','せいざの てんと せん'],mark:'constellation',detail:'#b3b8ef',opacity:.87},
 blossomPetals:{names:['花びらスタンプ','Blossom stamps','はなびら スタンプ'],mark:'blossom',detail:'#f4859f',opacity:.89},
 cometTails:{names:['ほうき星の軌跡','Comet tails','ほうきぼしの きせき'],mark:'comet',detail:'#edae68',opacity:.88},
 springLeaves:{names:['新緑のリーフ','Spring leaf motif','しんりょくの リーフ'],mark:'leaf',detail:'#65aa83',opacity:.88},
 carnivalDiamonds:{names:['遊園地のダイヤ','Carnival diamonds','ゆうえんちの ダイヤ'],mark:'carnival',detail:'#bc6eb6',opacity:.82},
 snowCrystalStamps:{names:['雪の結晶スタンプ','Snow crystal stamps','ゆきの けっしょう スタンプ'],mark:'snowCrystal',detail:'#d5eafa',opacity:.92},
 sunnyRays:{names:['小さな日差し','Sun-ray accents','ちいさな ひざし'],mark:'sunray',detail:'#d8a34b',opacity:.91},
 theatreBrush:{names:['劇場の筆あと','Theatre brush strokes','げきじょうの ふであと'],mark:'theatre',detail:'#be507f',opacity:.90},
} as const satisfies Record<string,{names:LocalNames;mark:SalonCreativeMark;detail:string;opacity:number}>;
