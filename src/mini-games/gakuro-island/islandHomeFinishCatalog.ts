import {DESIGN_SIZE,type DesignPixel} from './islandDesignCanvasData';
export type HomeFinishTarget='wall'|'floor';
const themes=[
 ['和風','Japanese','わふう'],['北欧','Nordic','ほくおう'],['アンティーク','Antique','アンティーク'],
 ['レトロ','Retro','レトロ'],['学校','School','がっこう'],['魔法','Magic','まほう'],
 ['SF','Sci-fi','エスエフ'],['海辺','Coastal','うみべ'],['農村','Countryside','のうそん'],
 ['都会','Urban','とかい'],['遊園地','Amusement park','ゆうえんち'],['洋風','Western','ようふう'],
] as const;
type Ink=Exclude<DesignPixel,'.'>;
type Pixel=(x:number,y:number)=>Ink;
type Label=readonly [string,string,string];
type HomeFinish=Readonly<{id:string;name:Label;theme:Label;target:HomeFinishTarget;pixels:()=>string}>;
const tile=(paint:Pixel)=>{let pixels:string|undefined;return ()=>pixels??=Array.from({length:DESIGN_SIZE**2},(_,i)=>paint(i%DESIGN_SIZE,i>>5)).join('');};
const wrap=(n:number,p:number)=>((n%p)+p)%p;
const near=(n:number,p:number,d:number)=>wrap(n,p)<=d||wrap(n,p)>=p-d;
const r=(x:number,y:number,cx:number,cy:number)=>Math.hypot(x-cx,y-cy);
const choose=(c:number):Ink=>String(c) as Ink;
const finish=(id:string,t:HomeFinishTarget,b:number,name:Label,p:Pixel):HomeFinish=>Object.freeze({id,target:t,theme:themes[b],name,pixels:tile(p)});
const W=(id:string,b:number,n:Label,p:Pixel)=>finish(id,'wall',b,n,p);
const F=(id:string,b:number,n:Label,p:Pixel)=>finish(id,'floor',b,n,p);

/** Original game-native pixels, intentionally distinct geometry (not palette swaps). */
export const HOME_FINISHES:readonly HomeFinish[]=Object.freeze([
 W('paper-lattice',0,['木枠の障子','Wood lattice shoji','きわくの しょうじ'],(x,y)=>x%16<2||y%8===0?'0':x%16===2||y%8===1?'2':'7'),
 W('nordic-sprigs',1,['北欧の小枝','Nordic sprigs','ほくおうの こえだ'],(x,y)=>{const a=x%16-7,b=y%16-8;return(a===0&&b>=-5&&b<=5)||(Math.abs(a)>0&&Math.abs(a)<5&&b===Math.abs(a)-3)?'4':a===0&&b===-6?'2':'7';}),
 W('grand-arch',2,['古書室の飾りアーチ','Antique library arches','こしょしつの アーチ'],(x,y)=>{const a=Math.abs(x-15.5),b=y-13;if((b<0&&Math.abs(Math.hypot(a,b)-12)<1.3)||(b>=0&&Math.abs(a-12)<1.25))return '2';return a<11?'0':'6';}),
 W('atomic-dial',3,['レトロ時計の文字盤','Retro clock faces','レトロどけいの もじばん'],(x,y)=>{const d=r(x,y,16,16);return d>11&&d<13?'1':d<11&&(x===16&&y<=16||y===16&&x>=16&&x<=23)?'0':d<12?'3':'7';}),
 W('class-graph',4,['方眼ノートの壁','Class graph-paper wall','ほうがんノートの かべ'],(x,y)=>x===4?'1':x%8===0||y%8===0?'5':x%8===4||y%8===4?'3':'7'),
 W('orbit-runes',5,['魔法陣の星環','Spell-circle rings','まほうじんの ほしわ'],(x,y)=>{const d=r(x,y,16,16);return Math.abs(d-12)<.55||Math.abs(d-8)<.55||(x===16||y===16)&&d<6?'3':d<8?'6':'0';}),
 W('airlock-panels',6,['宇宙船の隔壁','Airlock bulkheads','うちゅうせんの かくへき'],(x,y)=>{const a=x%32,b=y%16;return b<2||a<2||a>29?'0':a>21&&b>=5&&b<=6?'3':a>21&&b>=9&&b<=10?'4':a<6||a>26?'5':'7';}),
 W('crested-wave',7,['白波の壁紙','Crested waves','しらなみの かべがみ'],(x,y)=>{const b=wrap(y+2*Math.round(Math.sin(x*Math.PI/8)),8);return b<1?'7':b<4?'5':'0';}),
 W('seed-sampler',8,['種まき模様','Seed sampler','たねまき もよう'],(x,y)=>{const a=wrap(x-(y>=16?8:0),16),b=y%16;return b>6&&b<11&&Math.abs(a-7)<b-6?'2':b>=4&&b<=12&&a===7?'4':'7';}),
 W('city-windows',9,['夕暮れの窓明かり','Dusk city windows','ゆうぐれの まどあかり'],(x,y)=>{const c=x>>3,h=[11,7,13,3][c];if(y<h)return y<5?'6':'1';return x%8>=2&&x%8<6&&y%6<2?'3':'0';}),
 W('ticket-stripes',10,['入場券のストライプ','Ticket booth stripes','にゅうじょうけんの もよう'],(x,y)=>{const a=x%16,b=y%16;return a<2||a>13?'1':b<2||b>13?'7':a>3&&a<13&&(b===5||b===9)?'0':'2';}),
 W('terrace-vines',11,['テラスの蔓模様','Terrace vine trellis','テラスの つるもよう'],(x,y)=>{const a=wrap(x+y,16),b=wrap(x-y,16);return a===0||b===0?'2':a<4&&b<4?'4':a>12&&b>12?'1':'7';}),
 W('ink-mountains',0,['墨絵の山並み','Ink mountain mural','すみえの やまなみ'],(x,y)=>{const h=9+Math.abs(x%16-8);return y>h+5?'0':y>h?'5':r(x,y,24,7)<3?'1':'7';}),
 W('attic-rosettes',2,['屋根裏の花飾り','Attic rosettes','やねうらの はなかざり'],(x,y)=>{const a=x%16-7.5,b=y%16-7.5,d=Math.hypot(a,b);return d<2?'3':Math.abs(a)<=1.5&&Math.abs(b)<6||Math.abs(b)<=1.5&&Math.abs(a)<6?'2':d<7&&d>6?'6':'7';}),
 W('deep-chart',7,['潮の観測図','Tide observatory chart','しおの かんそくず'],(x,y)=>{const d=r(x,y,16,16);return Math.abs(d-10)<.55||Math.abs(d-14)<.55?'5':x===16||y===16?'7':x===y||x+y===32?'2':'0';}),
 W('parade-bunting',10,['パレードの旗飾り','Parade bunting','パレードの はたかざり'],(x,y)=>{const a=x%8,b=y%16;if(b===3||b===4)return '0';return b>4&&b<13&&Math.abs(a-3.5)<(13-b)/2?choose(1+((x>>3)+(y>>4))%5):'7';}),
 F('tatami-weave',0,['縁つき畳','Tatami with edging','ふちつき たたみ'],(x,y)=>y%16<2?'0':x%16===0?'4':x%2===0?'2':'3'),
 F('birch-plank',1,['白樺のずらし張り','Staggered birch planks','しらかばの ずらしばり'],(x,y)=>y%8===0||wrap(x+(y>>3)*5,16)===0?'2':y%8===2&&x%8<3?'3':'7'),
 F('formal-parquet',2,['寄木の菱形フロア','Diamond parquet','よせぎの ひしがたゆか'],(x,y)=>{const a=wrap(x+y,16),b=wrap(x-y,16);return a===0||b===0?'0':a<8&&b<8?'1':a>=8&&b>=8?'2':'3';}),
 F('jukebox-check',3,['喫茶店の市松床','Jukebox checker tiles','きっさてんの いちまつゆか'],(x,y)=>x%8===0||y%8===0?'7':(x>>3)+(y>>3)&1?'1':'0'),
 F('gym-court',4,['ミニ体育館のコート','Gym court lines','たいいくかんの コート'],(x,y)=>x===1||x===30||y===1||y===30||x===16||Math.abs(r(x,y,16,16)-6)<.55?'7':y%4===0?'2':'3'),
 F('mosaic-stars',5,['星図のモザイク床','Starmap mosaic','せいずの モザイクゆか'],(x,y)=>{const a=x%16-8,b=y%16-8;return Math.abs(a)+Math.abs(b)<=4&&(a===0||b===0||Math.abs(a)+Math.abs(b)<3)?'3':x%16===0||y%16===0?'6':'0';}),
 F('landing-pad',6,['ドックの誘導床','Dock landing pad','ドックの ゆうどうゆか'],(x,y)=>y<5||y>26?wrap(x+y,8)<4?'2':'0':x===15||x===16?'7':y%6===0?'5':'0'),
 F('sand-ripples',7,['さざ波の砂床','Sand ripples','さざなみの すなゆか'],(x,y)=>{const b=wrap(y+Math.round(3*Math.cos(x*Math.PI/16)),8);return b===0?'2':b===1?'3':x%9===0&&y%11===0?'5':'7';}),
 F('field-furrows',8,['畑の畝タイル','Furrow terracotta tiles','はたけの うねタイル'],(x,y)=>{const a=wrap(x+(y>=16?3:0),8);return y%16===0?'7':a<2?'4':a<4?'2':a===5?'3':'1';}),
 F('metro-crossing',9,['街角の横断歩道','Metro crossing tiles','まちかどの おうだんほどう'],(x,y)=>y===6||y===25?'3':y>8&&y<23&&x%8<4?'7':(x+y*3)%19===0?'5':'0'),
 F('pinwheel-tile',10,['かざぐるまの床','Pinwheel tiles','かざぐるまの ゆか'],(x,y)=>{const a=x%16,b=y%16;return a===0||b===0?'7':a<8&&b<8?a>b?'1':'3':a>=8&&b<8?a+b>23?'5':'3':a<8&&b>=8?a+b>23?'3':'4':a>b?'3':'6';}),
 F('limestone-blocks',11,['石灰岩の乱れ張り','Limestone paving','せっかいがんの いしだたみ'],(x,y)=>{const row=y<11?0:y<23?1:2;return y===0||y===11||y===23||wrap(x-row*5,16)===0?'2':(x*13+y*5)%47===0?'3':'7';}),
 F('courtyard-pebbles',0,['庭石の小径','Courtyard pebble tiles','にわいしの こみち'],(x,y)=>{const a=wrap(x+(y>>3)*5,11)-5,b=y%8-3;return a*a/16+b*b/6<1?'5':a*a/25+b*b/9<1?'0':'7';}),
 F('folk-rug',1,['手織りの幾何学ラグ','Handwoven folk rug','ておりの きかがくラグ'],(x,y)=>{const d=Math.abs(x-15.5)+Math.abs(y-15.5);return y%16===0?'0':d<4?'3':d<8?'4':d<13?'5':d<17?'7':'2';}),
 F('observatory-hex',6,['観測基地の六角床','Observatory hex floor','かんそくきちの ろっかくゆか'],(x,y)=>{const a=wrap(x+(y>=16?8:0),16)-7.5,b=Math.abs(y%16-7.5);return b<4&&Math.abs(a)>6||b>=4&&Math.abs(Math.abs(a)+b-11.5)<1.1?'5':b===.5&&Math.abs(a)<3?'3':'0';}),
 F('pool-border',7,['タイル張りの水辺床','Pool-border tilework','タイルばりの みずべゆか'],(x,y)=>{const d=Math.min(x,y,31-x,31-y);return d===0||d===6?'7':d<6?(x+y)%6<3?'5':'4':x%8===0||y%8===0?'7':'3';}),
]);
const finishById=new Map(HOME_FINISHES.map(p=>[p.id,p]));
export const homeFinish=(id:unknown)=>typeof id==='string'?finishById.get(id):undefined;
export const homeFinishesFor=(target:HomeFinishTarget)=>HOME_FINISHES.filter(p=>p.target===target);
