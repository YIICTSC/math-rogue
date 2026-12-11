import {DESIGN_SIZE,type DesignPixel} from './islandDesignCanvasData';
export type HomeFinishTarget='wall'|'floor';
const themes=[
 ['和風','Japanese','わふう'],['北欧','Nordic','ほくおう'],['アンティーク','Antique','アンティーク'],
 ['レトロ','Retro','レトロ'],['学校','School','がっこう'],['魔法','Magic','まほう'],
 ['SF','Sci-fi','エスエフ'],['海辺','Coastal','うみべ'],['農村','Countryside','のうそん'],
 ['都会','Urban','とかい'],['遊園地','Amusement park','ゆうえんち'],['洋風','Western','ようふう'],
 ['音楽','Music','おんがく'],['理科室','Laboratory','りかしつ'],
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
 // Wave 2: themes use distinct linework, silhouettes and grid structure.
 W('sheet-staves',12,['五線譜と音符','Sheet-music staves','ごせんふと おんぷ'],(x,y)=>{
  if((x===9&&y>=7&&y<=16)||(x===23&&y>=13&&y<=22)||r(x,y,7,16)<2.6||r(x,y,21,22)<2.6)return '0';
  return y>=9&&y<=21&&y%3===0?'2':'7';
 }),
 W('acoustic-panels',12,['録音室の吸音壁','Studio sound panels','ろくおんしつの きゅうおんかべ'],(x,y)=>{
  const a=x%16,b=y%16;if(a===0||b===0)return '0';
  return ((x>>4)+(y>>4))%2?(b===3||b===8||b===13?'6':'5'):(a===3||a===8||a===13?'1':'0');
 }),
 W('flask-sketches',13,['フラスコの観察スケッチ','Lab flask sketches','フラスコの かんさつスケッチ'],(x,y)=>{
  const a=Math.abs(x-15.5);if(y===5&&a<5||y>=6&&y<14&&a===2.5||y>=14&&y<25&&Math.abs(a-(y-10)/1.7)<1||y===25&&a<9)return '0';
  return y>18&&y<25&&a<(y-10)/1.7?'4':r(x,y,16,16)<1.5?'5':'7';
 }),
 W('lab-glazed-brick',13,['理科室の釉薬タイル','Laboratory glazed brick','りかしつの うわぐすりタイル'],(x,y)=>{
  const a=wrap(x+(y>>3)*8,16),b=y%8;
  if(a===0||b===0)return '5';if(a===1||b===1)return '7';
  return b===6&&a>=8?'4':b===3&&a>=3&&a<=6?'7':'3';
 }),
 W('jump-drive-diagram',6,['跳躍装置の配線図','Jump-drive circuitry','ちょうやくそうちの はいせんず'],(x,y)=>{
  if(r(x,y,8,8)<2||r(x,y,24,24)<2||r(x,y,24,8)<2)return '3';
  return (y===8&&x>=8&&x<25)||(x===16&&y>=8&&y<=24)||(y===24&&(x>=16||x<8))?'5':x===8&&y>=8&&y<=24?'4':'0';
 }),
 W('comet-tail',6,['彗星航路の壁','Comet corridor','すいせいこうろの かべ'],(x,y)=>{
  if(r(x,y,24,9)<3)return '7';
  const a=y-9-(24-x)*.4;if(x<24&&Math.abs(a)<(24-x)/8+.5)return Math.abs(a)<1?'3':'6';
  return (x*13+y*17)%61===0?'5':'0';
 }),
 W('prairie-wainscot',11,['西部の羽目板壁','Prairie wainscoting','せいぶの はめいたかべ'],(x,y)=>{
  if(y===14||y===16||y>16&&x%8===0)return '0';
  return y>16?(x%8===1?'3':'2'):y<4?'3':x%8===4&&y%5===3?'2':'7';
 }),
 W('stagecoach-brocade',11,['駅馬車宿の織り壁','Stagecoach inn brocade','えきばしゃやどの おりかべ'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;if(b<2)return '2';if(b>=3&&b<=11&&Math.abs(a-(b-3)*.6)<1)return '3';
  return b>=10&&b<=13&&a<3?'7':'0';
 }),
 W('asanoha-plaster',0,['麻の葉の漆喰壁','Asanoha plaster','あさのはの しっくいかべ'],(x,y)=>{
  const a=wrap(x+(y>>3)*8,16),b=y%8;
  return b===0||a===8||Math.abs(Math.abs(a-8)-b)<1||Math.abs(Math.abs(a-8)-(7-b)/2)<.7?'2':'7';
 }),
 W('cedar-slat-cove',0,['杉の細格子壁','Cedar slat cove','すぎの ほそごうし かべ'],(x,y)=>{
  const u=x%8;if(u===0||u===7)return '0';
  return y<3||y>28?'2':u===1?'7':y%11===((x>>3)*3)%11&&u>2?'2':'3';
 }),
 W('showa-floral',3,['昭和の花じゅうたん柄','Showa floral wallpaper','しょうわの はながらかべがみ'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=y%16-7.5;
  if(Math.hypot(a,b)<2)return '3';
  return Math.hypot(a-3,b)<2.4||Math.hypot(a+3,b)<2.4||Math.hypot(a,b-3)<2.4||Math.hypot(a,b+3)<2.4?'1':b>3&&b<7&&a+b>5&&a+b<7?'4':'7';
 }),
 W('kissaten-tapestry',3,['純喫茶の曲線壁','Kissaten scallop drapery','じゅんきっさの きょくせんかべ'],(x,y)=>{
  const a=wrap(x-(y>=16?8:0),16)-7.5,b=y%16;
  const arc=11-(a*a)/9;
  return Math.abs(b-arc)<.65?'3':b<arc&&b>arc-2?'1':b<arc?'2':'7';
 }),
 F('piano-keys',12,['ピアノ鍵盤の床','Piano key floor','ピアノけんばんの ゆか'],(x,y)=>{
  if(y>=29||y<=2)return y===1||y===30?'1':'0';
  const a=x%16;if(y<18&&(a===3||a===4||a===7||a===8||a===11||a===12))return '0';
  return x%4===0?'2':'7';
 }),
 F('rehearsal-inlay',12,['ステージ立ち位置の床','Rehearsal spike tape','ステージ たちいちの ゆか'],(x,y)=>{
  const a=x%16-8,b=y%16-8;
  if((a===0||b===0)&&Math.abs(a)+Math.abs(b)<=5)return '3';
  return y%4===0?'0':(x+y*7)%21===0?'2':'6';
 }),
 F('lab-drain-grid',13,['実験台の排水格子','Lab drain grid','じっけんだいの はいすいごうし'],(x,y)=>{
  const d=Math.max(Math.abs(x-15.5),Math.abs(y-15.5));
  if(d<5)return x%3===0?'0':'5';if(d<6)return '7';
  return x%16===0||y%16===0?'5':d<10?'4':'7';
 }),
 F('mineral-slices',13,['鉱石の断面標本床','Polished mineral slices','こうせきの だんめん ひょうほんゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7,b=y%16-8,d=Math.hypot(a,b*1.25)+Math.sin((a+b)*.8)*.9;
  return d<2.2?'7':d<3.8?'6':d<5.4?'5':d<7?'4':'2';
 }),
 F('rover-treads',6,['探査車の轍の床','Rover treads','たんさしゃの わだちゆか'],(x,y)=>{
  const a=Math.min(Math.abs(x-7),Math.abs(x-24));
  return a<4&&wrap(y+((x>>2)&1)*2,6)<3?'0':a===4?'5':(x*5+y*11)%29===0?'7':'2';
 }),
 F('beacon-grid',6,['発光ビーコン床','Beacon-array floor','はっこうビーコンゆか'],(x,y)=>{
  const a=x%16,b=y%16,d=r(a,b,8,8);
  if(d<2.5)return '7';if(d<4)return '5';
  return (a===8||b===8)&&d<=7?'4':a===0||b===0?'6':'0';
 }),
 F('frontier-endgrain',11,['西部の木口舗装','Frontier end-grain paving','せいぶの こぐちほそう'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16),b=y%16,d=r(a,b,5,8);
  if(a===0||b===0)return '0';return Math.floor(d)%3===0?'2':d<4?'7':'3';
 }),
 F('wagon-wheel-inlay',11,['荷馬車の車輪の象嵌','Wagon wheel inlay','にばしゃの しゃりんの ぞうがん'],(x,y)=>{
  const a=x-16,b=y-16,d=Math.hypot(a,b);
  if(d<2||Math.abs(d-12)<1.3)return '0';
  return d<12&&(a===0||b===0||Math.abs(a)===Math.abs(b))?'2':d<12?'3':'7';
 }),
 F('seigaiha-foyer',0,['青海波の玄関タイル','Seigaiha foyer tile','せいがいはの げんかんタイル'],(x,y)=>{
  const a=wrap(x-(y>>3)*8,16)-8,b=y%8-7,d=Math.hypot(a,b);
  return [3.5,5.5,7.5].some(v=>Math.abs(d-v)<.5)?'5':d<3?'4':'7';
 }),
 F('monochrome-terrazzo',0,['洗い出しの三和土','Terrazzo entry floor','あらいだしの たたきゆか'],(x,y)=>{
  const a=wrap(x+(y>>2)*3,8),b=y%4;return a===2&&b===0||a===5&&b===2?'0':a===2&&b===1||a===7&&b===3?'5':x===16||y===16?'2':'7';
 }),
 F('showa-marble-mat',3,['昭和のマーブル床','Showa marble vinyl','しょうわの マーブルゆか'],(x,y)=>{
  const a=Math.sin(x*Math.PI/8)+Math.cos(y*Math.PI/8)+.45*Math.sin((x+y)*Math.PI/8);
  return a>.7?'1':a>.2?'3':a<-.9?'6':'7';
 }),
 F('kissaten-herringbone',3,['純喫茶の矢羽根張り','Kissaten herringbone','じゅんきっさの やばねばり'],(x,y)=>{
  const a=x%8,b=y%8;
  return a===0||wrap((x>>3)%2?b+a:b-a,8)===0?'0':wrap((x>>3)%2?b+a:b-a,8)===1?'7':x%16<8?'2':'3';
 }),
 // Wave 6: each pattern is an original room-native motif rather than a recolor.
 W('plum-byobu',0,['梅枝の屏風','Plum-branch folding screen','うめえだの びょうぶ'],(x,y)=>{
  if(x%8===0||y===1||y===30)return '2';
  const branch=25-x*.58;
  if(Math.abs(y-branch)<1||x>10&&x<22&&Math.abs(y-(25-x*.85))<.65)return '0';
  return [[8,20],[15,13],[23,11],[27,7]].some(([a,b])=>Math.abs(x-a)+Math.abs(y-b)<3)?'1':'7';
 }),
 W('origami-cranes',0,['折り鶴の千代紙','Origami crane chiyogami','おりづるの ちよがみ'],(x,y)=>{
  const u=wrap(x+(y>=16?5:0),16),v=y%16;
  if(v>=5&&v<11&&u>=3&&u<12&&Math.abs(u-7)<v-4)return u+v<15?'1':'6';
  if((u===11||u===12)&&v>=3&&v<=8||v===3&&u>=12&&u<=14)return '0';
  return (u===1&&v===3||u===14&&v===13)?'3':'7';
 }),
 W('lunar-phases',6,['月齢の観測壁','Moon-phase observatory wall','げつれいの かんそくかべ'],(x,y)=>{
  const i=x>>3,u=x%8-4,v=y-14;
  if(Math.hypot(u,v)<3.7&&u>=[-4,-.5,.5,1.5][i]+(v*v)*.08)return '7';
  if(y===21||y>=22&&y<=24&&u===0)return '5';
  return (x*7+y*11)%67===0?'3':'0';
 }),
 W('rocket-cutaway',6,['ロケット断面図','Rocket cutaway blueprint','ロケット だんめんず'],(x,y)=>{
  const a=Math.abs(x-15.5),w=y<11?(y-3)*.52:4;
  if(y>=3&&y<23&&Math.abs(a-w)<.8||y===22&&a<5)return '7';
  if(y>=15&&y<=24&&a>=4&&Math.abs(a-(y-12)*.57)<.7)return '5';
  if(a<3&&[13,18].includes(y)||a<2&&y>23&&y<29)return '3';
  return x%8===0||y%8===0?'6':'0';
 }),
 W('tramway-route-wall',9,['市電の路線図','City tram route map','しでんの ろせんず'],(x,y)=>{
  const rail=y===8||y===9||x===17&&y>=8&&y<=22||y===22&&x>=17;
  if([[6,8],[17,8],[26,8],[17,17],[25,22]].some(([a,b])=>r(x,y,a,b)<2))return '0';
  return rail?'1':y===26||y===2?'5':'7';
 }),
 W('brick-fire-escapes',9,['レンガ街の外階段','Brick-street fire escapes','レンガがいの そとかいだん'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=3&&a<=12&&(b===3||b===11)||b>=4&&b<11&&(a===14-b||a===15-b))return '0';
  return b%4===0||wrap(x+(y>>2)*4,8)===0?'2':'1';
 }),
 W('classroom-map-wall',4,['教室の地図掛け','Classroom map rack','きょうしつの ちずかけ'],(x,y)=>{
  if((y===4||y===23)&&x>=4&&x<=27||x===16&&y<=4)return '0';
  if(x>=5&&x<=26&&y>4&&y<23){
   if(y>7&&y<19&&x>10+Math.sin(y)*2&&x<19+Math.cos(y)*3)return '4';
   return y%5===0||x%6===0?'7':'5';
  }
  return '3';
 }),
 W('chalk-constellations',4,['黒板の星座授業','Chalkboard constellations','こくばんの せいざじゅぎょう'],(x,y)=>{
  if(y===4||y===27||x===1||x===30)return '2';
  if([[5,18],[12,9],[17,16],[23,12],[26,21]].some(([a,b])=>r(x,y,a,b)<1.6))return '7';
  if(x>=5&&x<=26&&Math.abs(y-(x<=12?18-(x-5)*9/7:x<=17?9+(x-12)*7/5:x<=23?16-(x-17)*4/6:12+(x-23)*3))<.65)return '5';
  return '4';
 }),
 F('stone-and-moss',0,['苔むす飛び石の床','Mossy stepping-stone floor','こけむす とびいしの ゆか'],(x,y)=>{
  const a=x-((y<16)?10:22),b=y%16-8,d=Math.hypot(a*.7,b);
  return d<5?'5':d<6?'0':(x*11+y*7)%19<4?'2':(x+y)%9===0?'7':'4';
 }),
 F('bamboo-strip-mat',0,['竹ひごの編み床','Woven bamboo-strip mat','たけひごの あみゆか'],(x,y)=>{
  const a=x%8,b=y%8,h=((x>>3)+(y>>3))%2===0,v=h?b:a;
  return v%3===0?'0':v%3===1?'3':h?'7':'2';
 }),
 F('solar-cell-tiles',6,['太陽電池の格子床','Solar-cell panel floor','たいようでんちの こうしゆか'],(x,y)=>{
  const a=x%16,b=y%16;if(a===0||b===0)return '7';
  if(a===1||b===1||a===15||b===15)return '0';
  return a===8?'3':b%3===0?'5':'6';
 }),
 F('moon-crater-relief',6,['月面クレーター床','Moon-crater relief floor','げつめん クレーターゆか'],(x,y)=>{
  for(const [a,b,s] of [[8,9,6],[24,19,5],[11,25,3]]){const d=r(x,y,a,b);if(Math.abs(d-s)<.9)return x<a?'7':'0';if(d<s)return '5';}
  return (x*19+y*11)%29<3?'7':'2';
 }),
 F('station-platform',9,['駅の点字ブロック床','Station tactile paving','えきの てんじブロックゆか'],(x,y)=>{
  if(y>=11&&y<=20)return (x%4===1||x%4===2)&&(y%4===1||y%4===2)?'2':'3';
  return y===9||y===22?'7':(x%8===0||y%8===0)?'0':'5';
 }),
 F('street-drain-cover',9,['街路の鋳鉄ふた床','Street iron-cover paving','がいろの ちゅうてつふたゆか'],(x,y)=>{
  const d=r(x,y,16,16);
  if(d<8.5)return x%4===0||y%4===0?'5':'0';
  if(d<10)return '2';
  return y%8===0||wrap(x+(y>>3)*5,16)===0?'2':'7';
 }),
 F('hopscotch-paint',4,['校庭のけんけんぱ','Schoolyard hopscotch','こうていの けんけんぱ'],(x,y)=>{
  const a=y<8||y>=16&&y<24,lo=a?6:11,hi=a?25:20;
  return y>1&&y<30&&(x===lo||x===hi||a&&x===16||(y===8||y===16||y===24)&&x>=6&&x<=25||y===2&&x>=6&&x<=25||y===29&&x>=11&&x<=20)?'7':(x*11+y*7)%37<2?'2':'1';
 }),
 F('music-room-cork',4,['音楽室のコルク床','Music-room cork tiles','おんがくしつの コルクゆか'],(x,y)=>{
  if(x%16===0||y%16===0)return '0';
  const flake=(Math.floor(x/2)*17+Math.floor(y/2)*13+Math.floor(x/2)*Math.floor(y/2)*7)%23;
  return flake<3?'7':flake<9?'2':((x>>4)+(y>>4))%2?'1':'3';
 }),
 // Wave 7: coastal, farm, fairground and antique-room motifs.
 W('harbor-sailcloth',7,['港の帆布壁','Harbor sailcloth walls','みなとの ほぬのかべ'],(x,y)=>{
   const u=wrap(x+(y>=16?6:0),16),v=y%16,w=12-v*.65;
   return u===6&&v>=2&&v<=12||v===12&&u>=2&&u<=13?'0':v>3&&v<11&&u>6&&u<=w?'1':v===14&&u%4<2?'5':'7';
 }),
 W('shell-cabinet-wall',7,['貝殻の飾り棚壁','Shell display cabinet wall','かいがらの かざりだなかべ'],(x,y)=>{
   const u=x%16-7.5,v=y%16,d=Math.hypot(u,(v-9)*1.3);
   if(v===14||x%16===0)return '2';
   return v<10&&d<5&&Math.abs(u)<(v-4)*1.2?(wrap(Math.floor(Math.atan2(u,10-v)*4),2)?'7':'3'):'5';
 }),
 W('grain-sheaf-wall',8,['麦束の布壁','Wheat-sheaf linen','むぎたばの ぬのかべ'],(x,y)=>{
   const a=wrap(x+(y>=16?6:0),16)-8,b=y%16;
   return b>=3&&b<=13&&(a===0||b>9&&Math.abs(a)<=b-9||b<10&&Math.abs(a)===Math.floor((10-b)/2))?b===10?'1':'2':'7';
 }),
 W('barn-cross-braces',8,['納屋の筋交い壁','Barn cross-brace wall','なやの すじかいかべ'],(x,y)=>{
   const a=x%16,b=y%16;
   return a<2||b<2||Math.abs(a-b)<1.2||Math.abs(a+b-16)<1.2?'2':a===2||b===2?'0':(a+b)%7===0?'3':'1';
 }),
 W('carousel-canopy-wall',10,['回転木馬のひさし壁','Carousel canopy wall','かいてんもくばの ひさしかべ'],(x,y)=>{
   const u=x%16-7.5,v=y%16,edge=4+Math.sqrt(64-u*u)*.86;
   return Math.abs(v-edge)<.8?'2':v<edge?(x%8<4?'1':'7'):(u===-.5&&v>=11?'0':'6');
 }),
 W('lantern-festival-wall',10,['夜祭りのちょうちん壁','Festival lantern wall','よまつりの ちょうちんかべ'],(x,y)=>{
   const a=x%8-3.5,b=y-10-((x>>3)%2)*5;
   if(Math.abs(y-(6+Math.abs(x-16)*.24))<1)return '5';
   return a*a/10+b*b/18<1?b===0?'1':'3':Math.abs(a)<1&&b>=-6&&b<=5?'2':'0';
 }),
 W('book-spine-wainscot',2,['古書の背表紙壁','Old book-spine wall','こしょの せびょうしかべ'],(x,y)=>{
   const group=x%16,a=group<6?group:(group-6)%5,top=[6,9,5][group<6?0:group<11?1:2];
   return y===24||y===25||y>=top&&y<24&&a===0?'0':y>=top&&y<24?(y===top+3||y===22?'3':group<6?'1':group<11?'6':'4'):'7';
 }),
 W('glass-transom-wall',2,['色ガラスの欄間壁','Stained-glass transoms','いろガラスの らんまかべ'],(x,y)=>{
   const u=x%16-7.5,v=y%16,d=Math.abs(u)+Math.abs(v-8);
   if(x%16===0||v===0||Math.abs(d-6)<.65)return '0';
   return d<6?(d<2?'3':u*v%2>0?'1':'5'):v>14?'2':'7';
 }),
 F('ship-deck-caulk',7,['船甲板の継ぎ板床','Caulked ship deck','ふねの かんぱんゆか'],(x,y)=>{
   const lane=x>>2,a=x%4,b=wrap(y+lane*7,24);
   return a===0||b===0?'0':(b===2||b===22)&&a===2?'5':a===1?'7':'2';
 }),
 F('fish-scale-ceramic',7,['うろこ形の陶板床','Fish-scale ceramic floor','うろこがたの とうばんゆか'],(x,y)=>{
   const u=wrap(x+(y>>3)*4,8)-3.5,v=y%8,edge=3+u*u*.33;
   return Math.abs(v-edge)<.65?'7':v>edge?'5':Math.abs(u)<=1&&v>=1?'3':'4';
 }),
 F('apple-crate-deck',8,['果樹園の木箱床','Orchard crate decking','かじゅえんの きばこゆか'],(x,y)=>{
   const a=x%16,b=y%16;
   if(a===0||b===0)return '0';
   if(a===1||b===1||a===15||b===15)return '2';
   return a===b||a+b===16?'7':b%4===0?'1':'3';
 }),
 F('irrigation-plan-floor',8,['水路図の土間床','Irrigation-plan earthen floor','すいろずの どまゆか'],(x,y)=>{
   const front=(x>=4&&x<=7)||(x>=20&&x<=23&&y>11)||y>=11&&y<=13&&x>=6;
   return front?(x===5||x===21||y===12?'5':'7'):x%8===0||y%8===0?'0':(x*13+y*7)%23<=2?'4':'2';
 }),
 F('carnival-queue-arrows',10,['遊園地の案内矢印床','Fairground queue arrows','ゆうえんちの あんないやじるしゆか'],(x,y)=>{
   const a=x%16-7.5,b=wrap(y+(x>=16?9:0),16);
   return b>=3&&b<=7&&Math.abs(a)<b-1||b>7&&b<=13&&Math.abs(a)<2?'7':x%16===0||b===0?'0':x<16?'1':'6';
 }),
 F('ticket-stub-mosaic',10,['半券のモザイク床','Ticket-stub mosaic','はんけんの モザイクゆか'],(x,y)=>{
   const a=wrap(x+(y>>3)*7,16),b=y%8;
   if(a===0||b===0||b===7)return '0';
   return a===11&&b%2||a>=3&&a<=7&&(b===2||b===5)?'0':a>11?'7':(x>>3)%2?'3':'1';
 }),
 F('inkwell-desk-tiles',2,['インクつぼの象嵌床','Inkwell marquetry floor','インクつぼの ぞうがんゆか'],(x,y)=>{
   const a=x%16-7.5,b=y%16;
   return b>=5&&b<12&&Math.abs(a)<5||b===4&&Math.abs(a)<3?(b===6?'6':'0'):b===13?'2':b>1&&b<8&&(x+y)%13===0?'7':'3';
 }),
 F('clockmaker-gear-tile',2,['時計工房の歯車タイル','Clockmaker gear tiles','とけいこうぼうの はぐるまタイル'],(x,y)=>{
   const a=x%16-8,b=y%16-8,d=Math.hypot(a,b);
   return d<1.6?'7':d<4?'0':d<5.5||d<7&&Math.abs(Math.sin(Math.atan2(b,a)*4))<.45?'2':a===-8||b===-8?'5':'6';
 }),
 // Wave 8: original motifs for eight room series; no palette-only variations.
 W('nordic-lantern-knit',1,['編み込みランタンの壁','Nordic knitted lanterns','あみこみ ランタンの かべ'],(x,y)=>{
  const u=wrap(x+(y>=16?8:0),16)-7.5,v=y%16;
  const edge=v<8?(v-3)*.7:(13-v)*.85;
  if(v>3&&v<13&&Math.abs(Math.abs(u)-edge)<1)return '5';
  if(v===3&&Math.abs(u)<2||v>5&&v<11&&Math.abs(u)<1.1)return '2';
  return (x+y)%8===0?'3':'7';
 }),
 W('pressed-leaf-notebook',4,['押し葉の観察帳','Pressed-leaf science notebook','おしばの かんさつちょう'],(x,y)=>{
  const u=x%16-7.5,v=y%16,leaf=(u*.65+(v-7)*.9),cross=(v-7)*.62-u*.68;
  if(Math.abs(leaf)<5.5&&Math.abs(cross)<(5.5-Math.abs(leaf))*.62)return Math.abs(cross)<.6||Math.round(leaf+cross)%3===0?'2':'4';
  return v===13&&u>-4&&u<6?'5':x%16===1||y%16===1?'3':'7';
 }),
 W('floating-brass-keys',5,['宙に浮く真鍮の鍵','Floating brass keys','ちゅうに うく しんちゅうの かぎ'],(x,y)=>{
  const u=wrap(x+(y>=16?6:0),16),v=y%16,d=r(u,v,4,5);
  if(Math.abs(d-2.6)<.75||v===6&&u>=6&&u<=12||u===10&&v>=7&&v<=10||u===12&&v>=7&&v<=8)return '2';
  return d<1.4?'3':(u+v)%13===0?'6':'0';
 }),
 W('raised-train-silhouette',9,['高架電車の影絵','Elevated railway silhouettes','こうかでんしゃの かげえ'],(x,y)=>{
  const car=x%16;
  if(y===17||y===18||x%8===0&&y>=19&&y<=29||y>=10&&y<=15&&car>0&&car<15)return y===12&&car>2&&car<13&&car%4!==0?'3':'0';
  if(y===16&&[3,11].includes(car))return '0';
  return y<9?'5':y>22?'6':'7';
 }),
 W('ranch-horseshoe-print',11,['牧場の馬蹄柄','Ranch horseshoe print','ぼくじょうの ばていがら'],(x,y)=>{
  const u=wrap(x+(y>=16?4:0),16)-7.5,v=y%16,d=Math.hypot(u,v-7);
  if(v>=4&&v<=12&&d>3.4&&d<5.2)return (x+y)%4===0?'0':'2';
  return v===14?'1':v<3&&Math.abs(u)<1.2?'4':'7';
 }),
 W('record-sleeve-shelves',12,['レコードの棚壁','Record-sleeve shelves','レコードの たなかべ'],(x,y)=>{
  const u=x%16,v=y%16,d=r(u,v,8,7);
  if(v===13||v===14)return '2';
  if(v>=2&&v<=12&&u>=2&&u<=13)return d<2?'3':d<4.9?(Math.abs(d-3.9)<.5?'5':'0'):(x>>4)%2?'6':'1';
  return '7';
 }),
 W('microscope-cell-sketch',13,['顕微鏡の細胞スケッチ','Microscope cell sketch','けんびきょうの さいぼうスケッチ'],(x,y)=>{
  const u=wrap(x+(y>=16?7:0),16)-8,v=y%16-7,outline=Math.hypot(u,(v-u*.23)*1.05)+.65*Math.sin((u+v)*.7);
  if(outline<1.55)return '6';if(outline<4.6)return (x*3+y)%11===0?'5':'3';
  return outline<5.6?'4':(x+y*7)%53===0?'2':'7';
 }),
 W('seabird-weather-wall',7,['海鳥の風見模様','Seabird wind-vane print','うみどりの かざみもよう'],(x,y)=>{
  const u=wrap(x+(y>=16?7:0),16)-7,v=y%16,a=Math.abs(u),wing=8-a*.67+a*a*.028;
  if(a<7&&Math.abs(v-wing)<.65||a<1&&v===9)return '0';
  return v===12&&a<3||u===6&&v===3?'5':v<3&&a<3?'3':'7';
 }),
 F('felt-birdtrack-rug',1,['足あと模様のフェルト敷き','Felt bird-track runner','あしあと もようの フェルトゆか'],(x,y)=>{
  const u=wrap(x+(y>>3)*6,16)-7,v=y%8;
  if(v===7)return '0';
  if(v<=5&&(u===0||v<=3&&Math.abs(u)===3-v))return v<=1?'7':'5';
  return (x*7+y*11)%17===0?'3':'6';
 }),
 F('pencil-mosaic-floor',4,['えんぴつのモザイク床','Pencil mosaic floor','えんぴつの モザイクゆか'],(x,y)=>{
  const du=wrap(x+(y>>3)*5,16),v=y%8;
  if(v===0)return '0';
  if(v>=2&&v<=5&&du>=4&&du<=12)return du===12?'1':v===2?'3':'2';
  if(du>0&&du<=4&&Math.abs(v-3.5)<=(du-1)*.65)return du<3?'0':'7';
  return '5';
 }),
 F('enchanted-footsteps',5,['魔法の足あとタイル','Enchanted footsteps','まほうの あしあとタイル'],(x,y)=>{
  const bend=Math.round(5*Math.sin(y*Math.PI/16)),u=wrap(x+bend+((y>>3)%2)*5,16)-8,v=y%8;
  if(u*u/4+(v-4)*(v-4)/9<1||v===1&&Math.abs(u+2)<1.2)return '3';
  return (x+y)%9===0?'5':x%8===0&&y%8===0?'7':'0';
 }),
 F('cast-iron-manhole',9,['鋳鉄の丸ふたタイル','Cast-iron manhole stonework','ちゅうてつの まるふたタイル'],(x,y)=>{
  const u=x%16-7.5,v=y%16-7.5,d=Math.hypot(u,v);
  if(d<2&&Math.abs(v)<.6)return '7';if(d<4.9)return (Math.floor(u+8)+Math.floor(v+8))%3===0?'5':'0';
  return d<5.8?'2':x%8===0||y%8===0?'0':'7';
 }),
 F('frontier-rope-mat',11,['西部の縄編みマット','Frontier braided-rope mat','せいぶの なわあみマット'],(x,y)=>{
  const a=y-8-3*Math.sin(x*Math.PI/8),b=y-8+3*Math.sin(x*Math.PI/8),u=y>=16?a-16:a,v=y>=16?b-16:b;
  if(Math.abs(u)<1&&Math.abs(v)<1)return x%8<4?'7':'3';
  return Math.abs(u)<1.7?'2':Math.abs(v)<1.7?'3':y%16===0?'0':'6';
 }),
 F('mixing-fader-floor',12,['ミキサーのフェーダー床','Mixer fader tracks','ミキサーの フェーダーゆか'],(x,y)=>{
  const row=x>>2,u=x%4,start=[7,17,12,23,4,14,9,18][row];
  if(y>=start&&y<=start+2&&u>=1)return u===2?'7':'1';
  return u===2&&y>=3&&y<=28?'5':y%6===0&&u===1?'3':u===0?'2':'0';
 }),
 F('prism-spectrum-floor',13,['分光プリズムの床','Prism spectrum tile','ぶんこう プリズムの ゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16),b=y%16;
  if(a===0||b===0)return '0';
  if(a<4)return Math.abs(b-8)<1?'7':'6';
  if(a>=5&&a<=9&&Math.abs(b-8)<(a-4)*.75)return '7';
  const band=b-8-(a-10)*.25;
  return a>9&&Math.abs(band)<(a-8)*.55?choose(1+Math.min(4,Math.floor((band+5)*.5))):'0';
 }),
 F('lifebuoy-courtyard',7,['浮き輪模様の中庭床','Lifebuoy courtyard tiles','うきわ もようの なかにわゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=y%16-7.5,d=Math.hypot(a,b);
  if(d>=3.45&&d<5.55)return Math.abs(a)<2.15||Math.abs(b)<2.15?'7':'1';
  if(d>=5.55&&d<6.4)return '5';
  return (x+y)%19===0?'2':'4';
 }),
 // Wave 8: eight paired collections. Original 32px patterns use the same in-room renderer.
 W('woodblock-koi',0,['木版の錦鯉','Woodblock koi print','もくはんの にしきごい'],(x,y)=>{
  const u=wrap(x+(y>=16?8:0),16),v=y%16,d=(u-8)**2/25+(v-7)**2/9;
  if(u===11&&v===6)return '0';
  if(d<1)return ((u+2*v)%8<2&&u<10)?'2':'1';
  if(u>=1&&u<=4&&Math.abs(v-7)<=5-u)return '1';
  return v===13+Math.round(Math.cos(u*Math.PI/8))?'5':'7';
 }),
 W('snowy-eaves',1,['北欧の雪窓壁','Nordic snowy-eaves wallpaper','ほくおうの ゆきまどかべ'],(x,y)=>{
  const a=x%16,b=y%16,u=Math.abs(a-7.5);
  if(b===3+Math.floor(u*.63)&&u<=6.5)return '0';
  if(b>=7&&b<=12&&u<4.5)return u===.5&&a===7||b===9?'2':b===7||b===12||u===3.5?'0':'3';
  if((a*2+b*3)%37===4||u===6.5&&b===11)return '7';
  return b>=14?'6':'5';
 }),
 W('porcelain-cabinet-wall',2,['飾り皿のキャビネット壁','Porcelain cabinet wall','かざりざらの キャビネットかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,d=Math.hypot(a*.95,b);
  if(b===6.5||b===7.5)return '0';
  if(d<1.55||d>3.55&&d<4.35&&b<2.5)return '5';
  if(d<=5.2)return '7';
  return Math.abs(a)>=6.5&&b>-6?'2':'6';
 }),
 W('scribe-quill-wall',5,['魔法書の羽ペン壁','Arcane scribe quills','まほうしょの はねペンかべ'],(x,y)=>{
  const a=x%16,b=y%16,spine=4+(12-b)*.47;
  if(b>=3&&b<=13&&Math.abs(a-spine)<.7)return '3';
  if(b>=2&&b<=9&&a>spine&&a-spine<(11-b)*.58&&((a+b)%3!==0))return '6';
  if(b>=10&&b<=14&&a>=2&&a<=6)return b===10?'7':'5';
  return (a===13&&b===3||a===11&&b===11)?'3':'0';
 }),
 W('satellite-foldout',6,['人工衛星の展開図','Satellite foldout diagram','じんこうえいせいの てんかいず'],(x,y)=>{
  const a=Math.abs(x-15.5),b=Math.abs(y-15.5);
  if(a<4&&b<5)return (a<2||b<1)?'3':'7';
  if(a>=6&&a<=13&&b<=3.5)return (x%3===0||y===15)?'5':'0';
  if(b<.7&&a<14)return '7';
  if(y<11&&y>=7&&Math.abs(a-(11-y)*1.25)<.8||y===7&&a<5)return '2';
  return (x%8===0||y%8===0)?'0':'5';
 }),
 W('estuary-reed-shadows',7,['干潟の葦影','Estuary reed silhouettes','ひがたの あしの かげ'],(x,y)=>{
  const a=x%16,b=y%16;
  for(const [i,height] of [[3,5],[7,2],[11,7]])if(b>=height&&Math.abs(a-i-Math.floor((b-height)/3))<=.55)return b<=height+2?'2':'4';
  if(b>=12&&b<=13)return a%7<3?'7':'5';
  return b===15?'5':'7';
 }),
 W('patchwork-scarecrows',8,['畑のパッチワークかかし','Patchwork scarecrows','はたけの パッチワークかかし'],(x,y)=>{
  const a=x%16,b=y%16,u=Math.abs(a-7.5);
  if(b===4&&u<5||(b===2||b===3)&&u<2.5)return '2';
  if(b>=5&&b<=6&&u<2.5)return '7';
  if(b>=7&&b<=10&&u<3.5||b===7&&u<6)return (a+b)%4<2?'6':'1';
  return a===7&&b>9?'0':b===14?'4':'7';
 }),
 W('pendulum-lab-notes',13,['振り子の実験ノート壁','Pendulum experiment wall','ふりこの じっけんノートかべ'],(x,y)=>{
  const a=x-15.5,b=y-6;
  if(y===5&&Math.abs(a)<8||Math.hypot(a,b)<1.5)return '0';
  if(b>0&&b<16&&Math.abs(a+b*.42)<.65)return '5';
  if(Math.hypot(a+6.5,b-14)<2.45)return '2';
  if(b>10&&Math.abs(Math.hypot(a,b)-16)<.65)return '0';
  return x%8===0||y%8===0?'3':'7';
 }),
 F('raked-zen-garden',0,['枯山水の砂紋床','Raked Zen garden floor','かれさんすいの さもんゆか'],(x,y)=>{
  const a=x-10,b=y-13,c=x-25,d=y-22,r1=Math.hypot(a*.8,b),r2=Math.hypot(c,d*.88);
  if(r1<3||r2<2.2)return '5';
  if(r1<4.2||r2<3.8)return '0';
  const arc=Math.min(r1,r2);
  return arc<11&&Math.floor(arc)%3===0?'2':wrap(y+(x>>3),7)===0?'3':'7';
 }),
 F('nordic-cross-stitch',1,['北欧の十字縫い床','Nordic cross-stitch floor','ほくおうの じゅうじぬいゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,u=Math.abs(a),v=Math.abs(b);
  if(u>5&&v>5&&Math.abs(u-v)<1)return '2';
  if(u+v>9&&u+v<11)return '4';
  if(u<4&&v<4&&(Math.abs(a-b)<1||Math.abs(a+b)<1))return '5';
  return x%16===0||y%16===0?'7':'3';
 }),
 F('brass-compass-inlay',2,['真鍮の方位盤床','Brass compass-rose inlay','しんちゅうの ほういばんゆか'],(x,y)=>{
  const a=x-15.5,b=y-15.5,u=Math.abs(a),v=Math.abs(b),d=Math.hypot(a,b);
  if(d>12.3&&d<13.5)return '2';
  if(u+v<4)return '0';
  if(u+v<11&&(u<v*.31||v<u*.31))return a*b>0?'2':'3';
  if(u+v<10&&Math.abs(u-v)<.72)return '5';
  return d<11?'7':(x%16===0||y%16===0?'0':'6');
 }),
 F('familiar-vine-mosaic',5,['使い魔のつるタイル','Familiar vine mosaic','つかいまの つるタイル'],(x,y)=>{
  const a=x%16,b=y%16,stem=8+Math.round(2*Math.sin(b*Math.PI/8));
  if(a===stem||b>=4&&b<=9&&Math.abs(a-stem+3)<(10-b)*.48)return '4';
  if(b>=7&&b<=12&&Math.abs(a-stem-2)<(13-b)*.6)return '6';
  return (a===2&&b===3||a===13&&b===13)?'3':'0';
 }),
 F('hangar-coolant-grates',6,['格納庫の冷却格子床','Hangar coolant grates','かくのうこの れいきゃくごうしゆか'],(x,y)=>{
  const a=x%16,b=y%8,wide=(y>>3)%2===0;
  if(b===0||a===0)return '0';
  if(a>=3&&a<=12&&b>=2&&b<=5)return (wide?a%2===0:b%2===0)?'0':'5';
  if(b===6&&(a===4||a===10))return '3';
  return b===1||a===1?'7':'6';
 }),
 F('tideline-fan-shells',7,['潮だまりの扇貝床','Tidepool fan-shell tiles','しおだまりの おうぎがいゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=12-y%16;
  if(b===0&&Math.abs(a)<2)return '2';
  if(b>0&&b<10&&Math.abs(a)<b*.72&&Math.hypot(a,b)<10.2){
   return Math.abs(a)<.8||Math.abs(Math.abs(a)-b*.36)<.65?'5':'7';
  }
  return (x+y)%19===0?'4':'3';
 }),
 F('chestnut-courtyard',8,['栗ひろいの中庭床','Chestnut courtyard pavers','くりひろいの なかにわゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=y%16;
  if(b===0||a===-7.5)return '2';
  if(a>.5&&a<2.5&&b===6)return '7';
  if(b>=4&&b<=11&&Math.abs(a)<Math.min((b-2)*.81,(14-b)*.92))return b>=10?'3':'0';
  return (x*7+y*11)%43<3?'4':'7';
 }),
 F('fault-line-strata',13,['ずれた地層の標本床','Fault-line strata tile','ずれた ちそうの ひょうほんゆか'],(x,y)=>{
  const kink=14+Math.floor(y/6);
  if(x===kink)return '0';
  const a=wrap(y+(x>kink?6:0)+Math.floor(x/9),16);
  return a<2?'0':a<5?'2':a<6?'7':a<9?'7':a<11?'4':a<13?'5':'6';
 }),
 // Wave 9: room-native plaza, historic, fantasy, classroom and resort collections.
 W('tea-kettle-alcove',0,['茶室の釣り釜壁','Tea-room kettle alcove','ちゃしつの つりがまかべ'],(x,y)=>{
  const u=x%16,v=y%16,a=Math.abs(u-7.5),d=Math.hypot(a*.93,v-10);
  if(u===7&&v<6||v===6&&a<3)return '0';
  if(d<3.5)return v===8&&a<2?'7':'5';
  return u===0||v===14?'2':u===14&&v>=5&&v<12?'3':'7';
 }),
 W('cathedral-shields',2,['歴史館の盾飾り壁','Heritage shield panels','れきしかんの たてかざりかべ'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16,edge=b<8?4.5:(13-b)*.85;
  if(b>=3&&b<13&&a<edge)return a>=edge-1||b===3?'2':(x%16<8)===((b>>1)%2===0)?'6':'0';
  return b===14||a===6.5&&b>=4&&b<13?'2':'7';
 }),
 W('bakelite-radio-wall',3,['ベークライトラジオ壁','Bakelite radio consoles','ベークライト ラジオかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=2&&a<=13&&b>=5&&b<=12){if(a<8&&b>=7&&b<=10)return a%2===0?'0':'3';
   if(a===11&&b===8||a===11&&b===10)return '0';
   return a===2||b===5||b===12?'0':'2';}
  return a===8&&b<5?'5':b===14?'6':'7';
 }),
 W('class-period-bulletin',4,['教室の時間割の壁','Classroom timetable wall','きょうしつの じかんわりかべ'],(x,y)=>{
  const a=x-3,b=y-5;if(a<0||a>25||b<0||b>21)return y===2?'2':'7';
  if(a===0||a===25||b===0||b===21)return '0';
  if(b<=3)return (a%5===1||a%5===2)?'7':'5';
  if(a%5===0||b%4===0)return '2';
  return ((a>>2)+Math.floor(b/4)*2)%7===0?'4':b%4===2&&a%5<3?'5':'7';
 }),
 W('spell-apothecary-rack',5,['魔法薬の棚壁','Spell apothecary shelves','まほうやくの たなかべ'],(x,y)=>{
  const i=x>>3,u=x%8,b=y%16;
  if(b===13||b===14||x===0||x===31)return '2';
  const h=[5,3,6,4][i],w=i%2===0?2:3;
  if(u===4&&b===h)return '3';
  if(b===h+1&&Math.abs(u-4)<2)return '7';
  if(b>=h+2&&b<=12&&Math.abs(u-4)<w)return b===9?'7':i%2===0?'6':'5';
  return '0';
 }),
 W('space-elevator-bays',6,['軌道エレベーターの区画壁','Orbital elevator bays','きどう エレベーターの くかくかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a===0||a===15||b===0||b===15)return '0';
  if(a===5||a===10||b===11)return '5';
  if(a>=6&&a<=9&&b>=4&&b<=6)return a===7||a===8?'3':'0';
  return b===2&&a%3===1?'6':'7';
 }),
 W('resort-cabana-shades',7,['浜辺のキャバナ日よけ','Beach cabana shades','はまべの キャバナ ひよけ'],(x,y)=>{
  const a=x%16,b=y%16,t=2+Math.floor(Math.abs(a-7.5)*.49);
  if(b>=t&&b<t+4)return a%4<2?'5':'7';
  if((a===3||a===12)&&b>=t+4&&b<=13)return '0';
  if(b===13&&a>3&&a<12)return '2';
  return b>13?'3':'7';
 }),
 W('orchard-press-sketch',8,['果樹のしぼり機の壁','Orchard press sketch','かじゅの しぼりきの かべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b===3&&a>=2&&a<=13||b>=3&&b<=12&&(a===3||a===12))return '0';
  if(a===7&&b>=2&&b<=9||b===8&&a>=5&&a<=10)return '5';
  if(b>=10&&b<=12&&a>=5&&a<=10)return a%3===0?'2':'1';
  return b===13&&a>1&&a<14?'4':'7';
 }),
 W('fountain-gate-mosaic',9,['噴水広場の門モザイク壁','Fountain plaza gate mosaic','ふんすいひろばの もんモザイクかべ'],(x,y)=>{
  const a=x-15.5,b=y-15,u=Math.abs(a);
  if(b<0&&Math.abs(Math.hypot(a,b)-10.6)<.85||b>=0&&Math.abs(u-10.5)<.7)return '2';
  if(u<7&&b>=-5&&b<=6&&(Math.abs(b-(6-u*.95-u*u*.055))<.64||u<.8))return '5';
  if(y===22&&u<8||y===25&&u<10)return '0';
  return x%8===0&&y%8===0?'6':'7';
 }),
 W('ferris-gondolas',10,['観覧車のゴンドラ壁','Ferris-wheel gondolas','かんらんしゃの ゴンドラかべ'],(x,y)=>{
  const a=x-15.5,b=y-13,d=Math.hypot(a,b);
  if(Math.abs(d-9.8)<.75||d<10&&(Math.abs(a)<.6||Math.abs(b)<.7||Math.abs(Math.abs(a)-Math.abs(b))<.62))return '0';
  for(const [cx,cy] of [[7,9],[11,5],[20,5],[24,9],[6,16],[25,16],[15,24]])if(Math.abs(x-cx)<=1.5&&Math.abs(y-cy)<=1)return x%3===0?'2':'1';
  return y>=25&&Math.abs(a)<(y-18)*.51?'5':'7';
 }),
 W('prairie-patchwork-wall',11,['開拓宿のパッチワーク壁','Pioneer lodge patchwork','かいたくやどの パッチワークかべ'],(x,y)=>{
  const a=x%16,b=y%16,u=Math.abs(a-7.5),v=Math.abs(b-7.5);
  if(a===0||b===0)return '2';
  if(u+v>10.5)return '0';
  if(u+v<5&&u>=1.5&&v>=1.5)return '6';
  if(Math.abs(u-v)<1)return '1';
  return u>v?'7':'3';
 }),
 W('seedling-lifecycle-strip',13,['発芽の観察テープ壁','Seed germination strip','はつがの かんさつテープかべ'],(x,y)=>{
  const i=x>>3,a=x%8,b=y%16,top=[11,8,5,3][i];
  if(b===13)return '2';
  if(i===0&&b===11&&a>=3&&a<=5)return '0';
  if(i>0&&b>=top&&b<=12&&(a===4||b===top+1&&a>=3&&a<=6))return '4';
  if(i>2&&b===top&&a>=2&&a<=6)return '5';
  return a===0||b===0?'3':'7';
 }),
 F('tea-tray-bamboo-borders',0,['茶盆の竹縁床','Bamboo-edged tea tray tiles','ちゃぼんの たけふちゆか'],(x,y)=>{
  const a=x%16,b=y%16,edge=Math.min(a,b,15-a,15-b);
  if(edge===0)return '0';if(edge===1)return x%3===y%3?'7':'4';
  if(a>=5&&a<=10&&b>=5&&b<=10&&Math.abs(a-7.5)+Math.abs(b-7.5)<4)return '2';
  return b%4===0?'3':'7';
 }),
 F('cloister-quatrefoil',2,['回廊の四つ葉象嵌床','Cloister quatrefoil inlay','かいろうの よつば ぞうがんゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,d=Math.min(Math.hypot(a-2.8,b),Math.hypot(a+2.8,b),Math.hypot(a,b-2.8),Math.hypot(a,b+2.8));
  if(Math.abs(d-3.0)<.75)return '5';
  if(d<2.8)return Math.abs(a)+Math.abs(b)<2.4?'2':'7';
  return a===-7.5||b===-7.5?'0':'6';
 }),
 F('amber-domino-floor',3,['琥珀のドミノ床','Amber domino tilework','こはくの ドミノゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?4:0),8),b=y%16;
  if(a===0||b===0)return '0';
  if(b===8)return '7';
  if((a===2&&b===3)||(a===5&&b===6)||(a===2&&b===10)||(a===5&&b===14)||(a===4&&b===12))return '0';
  return b>8?'2':'3';
 }),
 F('reading-corner-books',4,['読書コーナーの本タイル','Reading corner book tiles','どくしょコーナーの ほんタイル'],(x,y)=>{
  const a=x%16,b=y%16,k=(x>>4)+(y>>4),u=k%2===0?a:b,v=k%2===0?b:a;
  if(u>=3&&u<=12&&v>=4&&v<=11){
   if(u===7||u===8||v===11)return '0';
   if(v===4||u===3||u===12)return '5';
   return v%3===0?'2':'7';
  }
  return u===0||v===0?'5':'3';
 }),
 F('alchemist-spill-floor',5,['錬金術のしずく床','Alchemist spill mosaic','れんきんじゅつの しずくゆか'],(x,y)=>{
  const a=x%16,b=y%16,d=Math.min(r(a,b,4,6),r(a,b,10,8)*1.10,r(a,b,12,11)*1.25);
  if(d<2.5)return a>b?'6':'5';
  if(d<3.35||b===8&&a>=5&&a<=8)return '4';
  if((a===2&&b===3)||(a===14&&b===13))return '3';
  return '0';
 }),
 F('relay-service-hatches',6,['中継盤の整備ハッチ床','Relay service hatch floor','ちゅうけいばんの せいびハッチゆか'],(x,y)=>{
  const a=x%16,b=y%16,u=Math.abs(a-7.5),v=Math.abs(b-7.5);
  if(u>6.8||v>6.8||u+v>10.6)return '0';
  if(u+v>8.6||u===5.5&&v<=4.5)return '5';
  if(Math.abs(a-b)<=.75&&u<4.5||b===9&&u>=2&&u<4)return '3';
  return (a%7===1&&b%7===1)?'7':'6';
 }),
 F('cabana-sunbeam-deck',7,['キャバナの木漏れ日デッキ','Cabana sunbeam deck','キャバナの こもれび デッキ'],(x,y)=>{
  const a=wrap(x+((y>>3)%2)*5,16),b=y%8;
  if(a===0||b===0)return '2';
  if(b>1&&a>=3&&a<=12&&(a+b)%7<=1)return '7';
  return a%5===0?'3':b===7?'5':'3';
 }),
 F('orchard-press-pan-floor',8,['果汁受け皿の床','Orchard press drip trays','かじゅう うけざらの ゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=2&&a<=13&&b>=3&&b<=12){
   if(a===2||a===13||b===3||b===12)return '0';
   if(a%3===0)return '2';
   if(b>=8&&((a+b)%5===0))return '1';
   return '7';
  }
  return a===0||b===0?'2':'4';
 }),
 F('plaza-fan-setts',9,['広場の扇形石畳','Plaza fan paving','ひろばの おうぎがた いしだたみ'],(x,y)=>{
  const a=wrap(x-(y>=16?8:0),16)-7.5,b=15-y%16,d=Math.hypot(a,b);
  if(Math.abs(d-5)<.6||Math.abs(d-9.5)<.7||Math.abs(d-13)<.7)return '0';
  if(b<=13&&Math.abs(Math.abs(a)-b*.48)<.7)return '2';
  return b===0?'5':d>10?'7':'3';
 }),
 F('balloon-parade-lane',10,['風船パレードの床','Balloon parade lane','ふうせんパレードの ゆか'],(x,y)=>{
  const a=x%16,b=y%16,d=r(a,b,7.5,5);
  if(d<3.5)return a===7&&b===4?'7':((x>>4)+(y>>4))%2===0?'1':'6';
  if(b>=8&&b<=13&&a===7+Math.floor((b-8)/2))return '5';
  return a===0||b===15?'5':'3';
 }),
 F('pioneer-quilt-blocks',11,['開拓宿の曲がり角キルト床','Pioneer corner quilt floor','かいたくやどの まがりかどキルトゆか'],(x,y)=>{
  const a=x%16,b=y%16,u=(x>>4)%2?a:15-a,v=(y>>4)%2?b:15-b;
  if(a===0||b===0)return '0';
  if(Math.min(u,v)<3)return '2';
  if(Math.min(u,v)<5)return '1';
  if(u<=9&&v<=9&&Math.max(u,v)>=7)return '6';
  return u+v<16?'7':'3';
 }),
 F('petri-colony-mosaic',13,['培養コロニーの観察床','Petri culture mosaic','ばいようコロニーの かんさつゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16),b=y%16,d=r(a,b,8,8);
  if(Math.abs(d-5.6)<.68)return '5';
  if(d<5.1){
   if(r(a,b,9,5)<1.6||r(a,b,6,8)<1||r(a,b,10,10)<1.28)return '4';
   if(a===5&&b===6||a===8&&b===9)return '2';
   return '7';
  }
  return a===0||b===0?'2':'6';
 }),
 // Wave 10: one original wall and one original floor across each of the fourteen collections.
 W('glass-wind-chimes',0,['軒先の風鈴壁','Glass wind-chime wallpaper','のきさきの ふうりんかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16;
  if(a===-.5&&b<5)return '0';
  if(Math.abs(Math.hypot(a,b-7.5)-3.6)<.68&&b<9||b===9&&Math.abs(a)<3.6)return '5';
  if(a===-.5&&b>7&&b<12)return '0';
  if(b>=11&&b<=14&&a>=-.5&&a<=1.5)return b===11?'2':'1';
  return b===0?'2':'7';
 }),
 W('nordic-yarn-balls',1,['北欧の毛糸玉の壁','Nordic yarn balls','ほくおうの けいとだまかべ'],(x,y)=>{
  const a=wrap(x+(y>=16?7:0),16)-7.5,b=y%16-7.5,d=Math.hypot(a,b);
  if(d<4.6)return wrap(Math.floor(a+b*.65),3)===0?'2':'6';
  if(a>1.5&&a<7&&Math.abs(b-4-.4*(a-4)**2)<.66)return '5';
  return (x+y)%19===0?'3':'7';
 }),
 W('antique-keyhole-panels',2,['古い真鍮の鍵穴壁','Antique brass keyhole panels','ふるい しんちゅうの かぎあなかべ'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(a>=5.5||b<2||b>13)return '0';
  if(Math.hypot(a,b-7.2)<2.05||a<1&&b>8&&b<=11)return '0';
  if(a<3.6&&b>=4&&b<=12)return a>2.7||b===4||b===12?'7':'2';
  return a===4.5?'3':'6';
 }),
 W('melon-soda-counter',3,['純喫茶のメロンソーダ壁','Cream-soda counter wallpaper','じゅんきっさの メロンソーダかべ'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(b===2&&a===1.5||a===.5&&b>=2&&b<=5)return '1';
  if(Math.hypot(a,b-6)<2.85)return '7';
  if(b>=7&&b<13&&a<=3.4-(b-7)*.23)return a>2.35||b===12?'5':b%2===0?'4':'3';
  return b===14?'2':'7';
 }),
 W('set-square-rulers',4,['算数教室の三角定規壁','Math-room set squares','さんすうきょうしつの さんかくじょうぎかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b>=3&&b<=12&&a>=3&&a<=b-1)return a===3||b===12||a===b-1?'5':a%3===1&&b>=9?'2':'7';
  return (b===14&&a%2===0)||(a===12&&b>=3&&b<11)?'2':'7';
 }),
 W('owl-post-seals',5,['フクロウ便の封蝋壁','Owl-post wax seals','フクロウびんの ふうろうかべ'],(x,y)=>{
  const a=x%16,b=y%16,u=Math.abs(a-7.5);
  if(Math.hypot(u,b-8.6)<2.35)return u<.8&&b===8?'3':'1';
  if(a>=2&&a<=13&&b>=4&&b<=12)return a===2||a===13||b===12||b===4||Math.abs(b-4-(5.5-u)*.75)<.55?'2':'7';
  return b===14?'6':'0';
 }),
 W('dish-array-wall',6,['母船アンテナ列の壁','Mothership dish array','ぼせんの アンテナれつかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16;
  if(b>=2&&b<=8&&Math.abs(b-(3+a*a*.2))<.8)return '7';
  if(a===-.5&&b>=4&&b<=12||b===12&&Math.abs(a)<4)return '2';
  return b%4===0&&Math.abs(a)>5?'5':'0';
 }),
 W('lighthouse-beam-print',7,['海霧の灯台光壁','Sea-mist lighthouse beams','うみぎりの とうだいこうかべ'],(x,y)=>{
  const a=Math.abs(x-9.5),b=y;
  if(b===6&&a<4||b>=7&&b<=9&&a<2.5)return '3';
  if(b>9&&b<24&&a<1.8+(b-10)*.106)return b%5<2?'1':'7';
  if(x>12&&x<30&&Math.abs(y-8+(x-13)*.22)<(x-8)*.16)return '2';
  return b>25?'5':'0';
 }),
 W('millstone-windmill-wall',8,['粉ひき風車の壁','Gristmill windmill print','こなひき ふうしゃの かべ'],(x,y)=>{
  const a=x-15.5,b=y-13.5,u=Math.abs(a),v=Math.abs(b);
  if(u<1.85&&v<1.85)return '2';
  if(u+v<14&&Math.abs(u-v)<1.12&&u>1.5)return ((x+y)>>2)%2===0?'5':'0';
  if(y>=14&&y<=25&&u<2.1+(y-14)*.24)return y===24&&u<2?'7':'1';
  return y>=27?'4':'7';
 }),
 W('vending-street-wall',9,['街角の自販機壁','Street vending cabinets','まちかどの じはんきかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a===0||a===15||b===0)return '0';
  if(a>=2&&a<=11&&b>=3&&b<=8){
   if(b===6||a%3===2)return '5';return choose(1+(Math.floor(a/3)+Math.floor(b/4))%4);
  }
  if(a>=4&&a<=9&&b>=11&&b<=13)return '0';
  return a===13&&b>=7&&b<=10?'3':'7';
 }),
 W('kart-parade-wall',10,['ゴーカートの行進壁','Go-kart parade wall','ゴーカートの こうしんかべ'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16),b=y%16;
  if(r(a,b,4,10)<1.65||r(a,b,11,10)<1.65)return '0';
  if(b>=7&&b<=9&&a>=2&&a<=13)return a>8?'2':'1';
  if(b>=5&&b<=6&&a>=6&&a<=9)return '5';
  return b===13&&a%5<3?'0':'7';
 }),
 W('prairie-hearth-arch',11,['西部の薪暖炉壁','Prairie hearth wallpaper','せいぶの まきだんろかべ'],(x,y)=>{
  const a=Math.abs(x-15.5),b=y-14;
  if(a<8&&b>=0&&b<10||b<0&&Math.hypot(a,b)<8){
   if(b>=6&&b<9&&a<5)return a%2<=.55?'2':'1';return '0';
  }
  if(y<25&&a<12)return (y%4===0||wrap(x+(y>>2)*4,8)===0)?'3':'1';
  return y===25?'2':'7';
 }),
 W('accordion-bellows-wall',12,['アコーディオンの蛇腹壁','Accordion bellows wallpaper','アコーディオンの じゃばらかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b>=4&&b<=11&&a>=4&&a<=11)return wrap(a+(b<8?b:-b),3)===0?'2':'6';
  if(a>=2&&a<=3&&b>=2&&b<=13)return b%3===0?'0':'7';
  if(a>=12&&a<=13&&b>=3&&b<=12)return b%2===0?'3':'0';
  return b===14?'5':'7';
 }),
 W('crystal-lattice-drawing',13,['結晶柱の観察壁','Crystal pillar study wall','けっしょうちゅうの かんさつかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16;
  const side=b>=5&&b<=11&&Math.abs(a)<3.1;
  if(b>=2&&b<6&&Math.abs(a)<(b-1)*.76||side||b>11&&b<14&&Math.abs(a)<(15-b)*.81){
   return a<-.8?'6':a<1?'5':'7';
  }
  return a===-7.5||b===0?'0':'7';
 }),
 F('shogi-resting-trays',0,['将棋の駒台模様床','Shogi piece-tray floor','しょうぎの こまだいもようゆか'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(b>=3&&b<=12&&a<Math.min(4.2,(b-1)*.64))return a>=3||b===12?'2':a<1&&b>=7&&b<=10?'0':'3';
  return y%16===0||x%16===0?'5':'7';
 }),
 F('wool-loop-mats',1,['北欧の丸編みマット床','Nordic wool loop mats','ほくおうの まるあみマットゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,d=Math.hypot(a,b*.91);
  if(d<5.6)return Math.floor(d+(a<0?.5:0))%2===0?'6':'7';
  if(d<6.6)return Math.abs(a)>Math.abs(b)?'2':'5';
  return x%16===0||y%16===0?'7':'3';
 }),
 F('banister-landing-inlay',2,['踊り場の手すり象嵌床','Banister landing inlay','おどりばの てすりぞうがんゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b===3||b===13||a===2||a===13)return '0';
  if(Math.abs(a-2.5-b*.69)<.75&&b>=4&&b<13)return '5';
  return b%3===1&&a>=4&&a<=11?'2':'7';
 }),
 F('crt-scanline-mosaic',3,['ブラウン管の走査線床','CRT scanline mosaic','ブラウンかんの そうさせんゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=2&&a<=13&&b>=3&&b<=11){
   if(a===2||a===13||b===3||b===11)return '0';
   return b%2===0?'0':a<=5?'1':a<=8?'4':'5';
  }
  return (a===7||a===8)&&b===13?'2':'7';
 }),
 F('class-locker-insets',4,['教室ロッカーの区画床','Classroom locker insets','きょうしつロッカーの くかくゆか'],(x,y)=>{
  const a=x%8,b=y%16;
  if(a===0||b===0||b===15)return '5';
  if(a===2&&b>=4&&b<=9)return '0';
  if(a>=4&&a<7&&(b===3||b===11))return '2';
  return b===1?(x%16<8?'4':'6'):'7';
 }),
 F('lunar-gate-pavers',5,['月の門の石畳床','Lunar gate pavers','つきの もんの いしだたみゆか'],(x,y)=>{
  const i=(x>>3)%2,a=x%8-3.5,b=y%16-7.5,d=Math.hypot(a,b);
  if(d<3.45&&a>(i===0?-2.8:1.3)-.115*b*b)return '7';
  if(Math.abs(d-4.45)<.65&&b>0)return '6';
  return b===.5||b===6.5?'5':'0';
 }),
 F('cockpit-pedal-tiles',6,['操縦席のペダルタイル床','Cockpit pedal tiles','そうじゅうせきの ペダルタイルゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a===0||b===0)return '0';
  if(a>=3&&a<=6&&b>=7&&b<=12||a>=10&&a<=12&&b>=4&&b<=12)return b%2===0?'5':'0';
  if(a===5&&b>=4&&b<7||a===11&&b===3)return '3';
  return b===14?'7':'6';
 }),
 F('tidal-slipway-battens',7,['船揚げ場の丸太タイル床','Tidal slipway battens','ふなあげばの まるたタイルゆか'],(x,y)=>{
  const a=wrap(x+Math.floor(y/4),16),b=y%8;
  if(a===4||a===11)return '0';
  if(a>=3&&a<=12&&b>=3&&b<=5)return a===3||a===12?'3':'2';
  return x%16>12&&b<3?'7':'5';
 }),
 F('apiary-brood-tiles',8,['養蜂箱の巣模様床','Apiary brood tiles','ようほうばこの すもようゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=y%16-7.5,u=Math.abs(a),v=Math.abs(b);
  if(u>5.5&&v<3.6||Math.abs(u+v-8.1)<.71&&v>=3)return '2';
  if(u+v<3)return (x+2*y)%3===0?'7':'3';
  return v<6&&u<6&&u+v<8?'0':'7';
 }),
 F('plaza-cycle-lane',9,['街角の自転車専用床','Plaza cycle lane','まちかどの じてんしゃせんようゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(Math.abs(r(a,b,4,10)-2.5)<.55||Math.abs(r(a,b,12,10)-2.5)<.55)return '7';
  if(a>=4&&a<=12&&(Math.abs(b-10+(a-4)*.5)<.65||Math.abs(b-5-(a-7)*.8)<.7))return '7';
  return b===2||b===14?'2':'4';
 }),
 F('kart-pit-lanes',10,['カートの整備ピット床','Kart pit lanes','カートの せいびピットゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a===0||a===8)return '7';
  if(b>=5&&b<=12&&(a===3||a===12))return '3';
  if((b===5||b===12)&&a>=3&&a<=12)return '2';
  if(b===13&&a>=6&&a<=10)return '5';
  return b===2&&a%4<2?'1':'0';
 }),
 F('firebrick-kiln-inlay',11,['石窯の耐火レンガ床','Firebrick kiln inlay','いしがまの たいかレンガゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16-11,d=Math.hypot(a,b);
  if(b<0&&Math.abs(d-6.15)<.95)return Math.floor(a+b)%3===0?'2':'1';
  if(b<0&&d<5.2)return '0';
  return y%16===13||x%16===0?'3':'7';
 }),
 F('drum-pedal-board',12,['ドラム踏み板の床','Drum pedal board floor','ドラムの ふみいたゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(Math.abs(r(a,b,8,6)-4.3)<.7)return '5';
  if(b>=8&&b<=13&&a>=6&&a<=10)return a===6||a===10||b%2===0?'0':'2';
  return a===0||b===0?'0':'7';
 }),
 F('static-discharge-branches',13,['静電気の放電枝床','Static discharge branches','せいでんきの ほうでんえだゆか'],(x,y)=>{
  const a=x%16,b=y%16,m=4+Math.floor(b/3);
  if(a===m||a===m+1&&b%3===2)return '7';
  if(b>=3&&b<=9&&Math.abs(a-m-(b-3)*.7)<.62)return '6';
  if(b>=8&&b<=13&&Math.abs(a-m+(b-8)*.64)<.62)return '5';
  return a===0||b===0?'2':'0';
 }),
 // Wave 11: the 100-per-category milestone, one distinct crafted motif per theme and surface.
 W('ink-stamp-scroll',0,['朱印の掛け軸壁','Vermilion stamp scroll wall','しゅいんの かけじくかべ'],(x,y)=>{
  const a=x%16,b=y%16;if((b===3||b===13)&&a>=3&&a<=12||a===7&&b<3)return '0';
  if(a<4||a>11||b<4||b>12)return '7';
  if(a>=8&&a<=10&&b>=9&&b<=11)return b===10&&a===9?'7':'1';
  return a===6&&b>=5&&b<=10||a===5&&b%3===0?'0':'3';
 }),
 W('felt-reindeer-border',1,['北欧フェルトのトナカイ壁','Nordic felt reindeer wall','ほくおうフェルトの トナカイかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b===3&&(a===4||a===7)||b===4&&a>=5&&a<=7||b>=5&&b<=7&&a>=4&&a<=6)return '2';
  if(b>=7&&b<=10&&a>=5&&a<=12||b>=10&&b<=12&&(a===6||a===11))return '6';
  return a===2&&b===4||a===13&&b===8?'3':b===14?'5':'7';
 }),
 W('brass-posting-slots',2,['真鍮の郵便口壁','Brass posting-slot wall','しんちゅうの ゆうびんぐちかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=2&&a<=13&&b>=4&&b<=10){
   if(a>=4&&a<=11&&b>=6&&b<=7)return '0';
   return a===2||a===13||b===10?'6':b===4?'7':'2';
  }
  return b>=12&&b<=13&&a>=5&&a<=10?'3':'7';
 }),
 W('rotary-telephone-prints',3,['黒電話のダイヤル壁','Rotary telephone prints','くろでんわの ダイヤルかべ'],(x,y)=>{
  const a=x%16,b=y%16,d=r(a,b,8,9);
  if(b>=3&&b<=5&&a>=2&&a<=13&&(b<=4||a<=4||a>=11))return '0';
  if(d<3.4)return Math.abs(d-2.05)<.55&&((a+b)%2===0)?'7':'0';
  return a>=3&&a<=12&&b>=9&&b<=13?'1':'7';
 }),
 W('chalk-eraser-shelf',4,['黒板消しの棚壁','Classroom chalk-eraser shelf','こくばんけしの たなかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b===12||b===13)return '2';
  if(a>=3&&a<=8&&b>=8&&b<=11)return b<=8?'1':b<=10?'0':'7';
  if(a>=10&&a<=14&&b>=10&&b<=11)return a===14?'1':'7';
  return b===2?'7':'4';
 }),
 W('gem-cavern-wall',5,['魔法の宝石洞の壁','Enchanted gemstone cavern','まほうの ほうせきどうかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16,d=Math.abs(a)*.88+Math.abs(b-7.5)*.55;
  if(d<5)return a+b<6?'6':a*1.4+b<9?'5':a>1.5?'3':'7';
  if(Math.abs(a+3)<.8&&b>=10&&b<=14)return '5';
  return a===6.5&&b===3?'3':'0';
 }),
 W('orbital-viewports',6,['操縦室の軌道窓壁','Cockpit orbital viewports','そうじゅうしつの きどうまどかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,u=Math.abs(a),v=Math.abs(b);
  if(u>6.5||v>6.5||u+v>10.5)return '0';
  if(u>5.5||v>5.5||u+v>9.3)return '5';
  const q=Math.hypot(a-1,b-1);if(q<2.7)return b>.5?'4':'2';
  return Math.abs(b+a*.41)<.53?'7':(x*3+y*7)%43===0?'3':'0';
 }),
 W('offshore-buoy-markers',7,['沖のブイの標識壁','Offshore buoy markers','おきの ブイの ひょうしきかべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16;
  if(b>=3&&b<6&&Math.abs(a)<2.5)return b===3?'7':'1';
  if(a===-.5&&b>=6&&b<10)return '0';
  if(b>=9&&b<=11&&Math.abs(a)<4)return b===10?'2':'1';
  return b===12+Math.floor(Math.sin(a)*1.2)?'7':b>12?'5':'7';
 }),
 W('dairy-can-shelf',8,['牛乳缶の納屋壁','Milk cans on barn shelves','ぎゅうにゅうかんの なやかべ'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(b===13)return '0';
  if(b>=4&&b<=11&&a<(b<=6?2.5:3.8))return b===4||b===9?'5':a>2.5?'6':'7';
  return x%16===0||b===2?'2':'3';
 }),
 W('alley-wayfinding-signs',9,['路地の案内標識壁','Alley wayfinding signs','ろじの あんないひょうしきかべ'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a===8&&b>=3&&b<=13)return '0';
  if(b>=4&&b<=6&&a>=3&&a<=12)return a===11&&b!==5?'7':'5';
  if(b>=8&&b<=10&&a>=3&&a<=13)return a===4&&b!==9?'7':'4';
  return b===14?'2':'7';
 }),
 W('carnival-ring-toss-wall',10,['屋台の輪投げ壁','Carnival ring-toss wallpaper','やたいの わなげかべ'],(x,y)=>{
  const a=x%16,b=y%16,d=r(a,b,7.5,6);
  if(Math.abs(d-3.7)<.75)return a<7?'1':'2';
  if((a===4||a===8||a===12)&&b>=8&&b<=12)return '0';
  return b===13&&a>=2&&a<=13?'5':'7';
 }),
 W('frontier-spinning-wheel',11,['開拓小屋の糸車壁','Frontier spinning wheel wall','かいたくごやの いとぐるまかべ'],(x,y)=>{
  const a=x%16-6.5,b=y%16-7,d=Math.hypot(a,b);
  if(Math.abs(d-4.7)<.7||d<4.9&&(Math.abs(a)<.7||Math.abs(b)<.6||Math.abs(Math.abs(a)-Math.abs(b))<.62))return '2';
  if(x%16>=11&&Math.abs(y%16-(18-x%16*.62))<.7||y%16===13)return '0';
  return '7';
 }),
 W('metronome-pendulums',12,['メトロノームの壁','Metronome wallpaper','メトロノームの かべ'],(x,y)=>{
  const a=x%16-7.5,b=y%16,u=Math.abs(a);
  if(b>=2&&b<=12&&u<(b-1)*.37){
   if(Math.abs(a-(b-6)*.23)<.65)return b===6?'7':'3';
   return u+1>(b-1)*.37?'0':'6';
  }
  return b===13&&u<4.5?'2':'7';
 }),
 W('magnet-iron-filings',13,['磁石と砂鉄の観察壁','Magnet and iron filings wall','じしゃくと さてつの かんさつかべ'],(x,y)=>{
  const a=x-15.5,b=y-15.5,v=Math.abs(b);
  if(v<=1.5&&Math.abs(a)<=6.5)return a<0?'1':'5';
  if(Math.abs(a)<12&&v<9&&Math.abs(v-((a*a)/24+2))<.75)return x%3===0?'0':'6';
  if(Math.abs(a)>8&&Math.abs(a)+v<15&&(x+y)%5===0)return '0';
  return x%8===0||y%8===0?'3':'7';
 }),
 F('matcha-whisk-rosette',0,['茶筅の竹穂床','Matcha whisk rosette tiles','ちゃせんの たけほゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16-7.5,d=Math.hypot(a,b),angle=Math.atan2(b,a);
  if(d<2.4)return '0';
  if(d<5.55&&Math.abs(Math.sin(angle*5))<.33)return '2';
  return d<6.2?'3':x%16===0||y%16===0?'4':'7';
 }),
 F('nordic-ski-turns',1,['北欧のスキー跡床','Nordic ski turns floor','ほくおうの スキーあとゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?4:0),16),b=y%16,u=5+Math.round(3*Math.cos(b*Math.PI/8));
  if(a===u||a===u+3)return '5';if(a>u&&a<u+3&&b%3===0)return '6';
  return (a===13&&b%5===1)||(a===2&&b===11)?'2':'7';
 }),
 F('conservatory-iron-feet',2,['古い温室の曲げ鉄足床','Conservatory ironwork feet','ふるい おんしつの まげてつあしゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16,u=Math.abs(a);
  if(b>=4&&b<13&&Math.abs(u-((b-4)**2/18+1))<.7)return '0';
  if(b>=11&&b<=12&&u>=4.5&&u<=6.2)return '5';
  return b===3&&u<4.5?'2':a===-7.5||b===15?'2':'7';
 }),
 F('folding-phone-keypad',3,['折りたたみ電話の鍵床','Flip-phone keypad tiles','おりたたみ でんわの かぎゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=3&&a<=12&&b>=2&&b<=13){
   if(b<=6)return a===3||a===12||b===2?'0':'5';
   return a%3===1||b===7||b%2===1?'0':a<8?'2':'7';
  }
  return a===0||b===0?'2':'6';
 }),
 F('gym-balance-beam-tiles',4,['体育館の平均台床','Gym balance beam tiles','たいいくかんの へいきんだいゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(a>=3&&a<=12&&(b===6||b===7))return a%3===1?'7':'2';
  if((a===4||a===11)&&b>=7&&b<=10)return '0';
  return b===12&&a>=2&&a<=13?'5':a===0||b===0?'2':'7';
 }),
 F('glowing-spellbook-floor',5,['開いた魔法書の床','Open glowing spellbook floor','ひらいた まほうしょの ゆか'],(x,y)=>{
  const a=x%16-7.5,b=y%16,u=Math.abs(a),curve=Math.floor(u*.29);
  if(u<6.5&&b>=4-curve&&b<=11-curve){
   if(u<.8||u===5.5||b===11-curve)return '2';
   return b%3===0?'6':'7';
  }
  return b===2&&u>=4.5?'3':'0';
 }),
 F('robot-service-step-plates',6,['作業ロボの踏板床','Robot service step plates','さぎょうロボの ふみいたゆか'],(x,y)=>{
  const a=x%16,b=y%16,center=b<8?5:10,u=Math.abs(a-center);
  if(b%8>=2&&b%8<=6&&u<=3){
   return u===3||b%8===6?'5':b%8===3&&u<=1?'3':'0';
  }
  return a===0||b===0?'7':'6';
 }),
 F('parasol-shadow-tiles',7,['ビーチパラソルの影床','Beach parasol shadows','ビーチパラソルの かげゆか'],(x,y)=>{
  const a=wrap(x+(y>=16?8:0),16)-7.5,b=y%16-7.5,d=Math.hypot(a,b);
  if(d<1)return '0';
  if(d<4.5)return Math.floor((Math.atan2(b,a)+Math.PI)*3/Math.PI)%2===0?'5':'7';
  if(r(a,b,2,1)<5.5)return '2';
  return '3';
 }),
 F('garden-hoe-seedlines',8,['鍬と種の列のタイル床','Hoe and seed-row tiles','くわと たねの れつの タイルゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b>=4&&b<=11&&Math.abs(a-(11-b*.46))<.62)return '0';
  if(b===11&&a>=3&&a<=7||b===12&&a>=3&&a<=4)return '5';
  return a>=11&&b%4===2?'4':b===0||a===0?'2':'7';
 }),
 F('hydrant-access-tile',9,['消火栓の整備タイル床','Hydrant access tiles','しょうかせんの せいびタイルゆか'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(a<5.7&&b>=3&&b<=12){
   if(a>=4.5||b===3||b===12)return '0';
   if(a<1.6&&b>=5&&b<=10)return b===7?'2':'1';
   return b===7&&a<=3.6?'1':'7';
  }
  return x%8===0||y%8===0?'5':'3';
 }),
 F('pinball-bumper-floor',10,['ピンボールのバンパー床','Pinball bumper floor','ピンボールの バンパーゆか'],(x,y)=>{
  const a=x%16,b=y%16,d=Math.min(r(a,b,5,5),r(a,b,11,9));
  if(d<1.45)return '7';
  if(d<2.85)return b<7?'1':'6';
  if(b>=11&&Math.abs(a-7.5)<(b-10)*.66)return '2';
  return a===0||b===0?'5':'0';
 }),
 F('frontier-riveted-shingles',11,['開拓小屋の鋲留め板床','Frontier riveted shingles','かいたくごやの びょうどめ いたゆか'],(x,y)=>{
  const a=wrap(x+((y>>3)%2)*5,16),b=y%8;
  if(a===0||b===0)return '0';
  if((a===2||a===13)&&b===2)return '5';
  if(a>=4&&a<=10&&Math.abs(b-a*.53)<.62)return '3';
  return b===7?'2':'7';
 }),
 F('tuning-fork-inlay',12,['音叉の象嵌床','Tuning-fork inlay floor','おんさの ぞうがんゆか'],(x,y)=>{
  const a=x%16,b=y%16;
  if(b>=3&&b<=9&&(a===6||a===9)||b===9&&a>=6&&a<=9||b>9&&b<=13&&a===8)return '7';
  if((a===3||a===12)&&b>=3&&b<=7)return '5';
  return a===0||b===0?'2':'6';
 }),
 F('butterfly-vein-plates',13,['蝶の翅脈標本床','Butterfly wing-vein tiles','ちょうの しみゃく ひょうほんゆか'],(x,y)=>{
  const a=Math.abs(x%16-7.5),b=y%16;
  if(a<.75&&b>=4&&b<=12)return '0';
  if(b>=4&&b<=11&&a<(b<8?3.4+(b-4)*.63:6.3-(b-8)*1.38)){
   return Math.abs(b-(7+a*.46))<.62||Math.abs(b-(8-a*.46))<.62?'5':'6';
  }
  return x%16===0||y%16===0?'3':'7';
 }),
]);
const finishById=new Map(HOME_FINISHES.map(p=>[p.id,p]));
export const homeFinish=(id:unknown)=>typeof id==='string'?finishById.get(id):undefined;
export const homeFinishesFor=(target:HomeFinishTarget)=>HOME_FINISHES.filter(p=>p.target===target);
