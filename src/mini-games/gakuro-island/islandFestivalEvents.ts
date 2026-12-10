import {RESIDENT_FESTIVALS,residentFestival,residentFestivalPattern,RESIDENT_FESTIVAL_VARIANT_MAX} from './islandResidentFestivals';
import {isDailyFestival,matchesDailyFestival} from './islandFestivalDailyRules';
import {isNatureFestival,matchesNatureFestival} from './islandFestivalNatureRules';
import {isHarborChallenge,matchesHarborChallenge} from './islandFestivalHarborRules';
export type W=readonly [string,string,string];
export type Festival={id:string;month:number;name:W;icon:string;kind:'order'|'memory'|'music';steps:readonly W[];visitor?:W;weekday?:number};
const w=(ja:string,en:string,hi:string):W=>[ja,en,hi];
const row=(id:string,month:number,name:W,icon:string,kind:Festival['kind'],...steps:W[]):Festival=>({id,month,name,icon,kind,steps});
export const FESTIVALS:readonly Festival[]=[
 row('new-year',1,w('正月の書き初め','New Year calligraphy','おしょうがつの かきぞめ'),'🎍','order',w('筆を整える','Prepare the brush','ふでを ととのえる'),w('願いを書く','Write a wish','ねがいを かく'),w('広場に飾る','Hang it at the plaza','ひろばに かざる')),
 row('snow',1,w('雪だるま広場','Snowman square','ゆきだるま ひろば'),'⛄','order',w('大きい雪玉','Big snowball','おおきい ゆきだま'),w('小さい雪玉','Small snowball','ちいさい ゆきだま'),w('顔を付ける','Add the face','かおを つける')),
 row('setsubun',2,w('節分の豆まき','Setsubun bean toss','せつぶんの まめまき'),'🫘','music',w('鈴','Bell','すず'),w('太鼓','Drum','たいこ'),w('拍手','Clap','はくしゅ')),
 row('winter-stars',2,w('冬の星あかり','Winter starlight','ふゆの ほしあかり'),'✨','memory',w('北の星','North star','きたの ほし'),w('弓の星','Bow star','ゆみの ほし'),w('船の星','Boat star','ふねの ほし')),
 row('hina',3,w('ひな祭り','Hina doll display','ひなまつり'),'🎎','order',w('台を置く','Set the stand','だいを おく'),w('人形を並べる','Arrange the dolls','にんぎょうを ならべる'),w('桃の花を添える','Add blossoms','ももの はなを そえる')),
 row('spring-flowers',3,w('春の花の観察会','Spring flower walk','はるの はなの かんさつかい'),'🌷','memory',w('菜の花','Rapeseed','なのはな'),w('スミレ','Violet','すみれ'),w('チューリップ','Tulip','ちゅーりっぷ')),
 row('sakura',4,w('桜の花見','Cherry-blossom picnic','さくらの はなみ'),'🌸','order',w('敷物を敷く','Unroll the mat','しきものを しく'),w('飲み物を並べる','Set out drinks','のみものを ならべる'),w('花びらを集める','Collect fallen petals','はなびらを あつめる')),
 row('photo',4,w('花見の写真散歩','Blossom photo walk','はなみの しゃしん さんぽ'),'📷','memory',w('桜並木','Cherry trees','さくら なみき'),w('橋','Bridge','はし'),w('花時計','Flower clock','はなどけい')),
 row('field-trip',5,w('春の遠足','Spring field trip','はるの えんそく'),'🎒','order',w('地図を持つ','Collect the map','ちずを もつ'),w('目印を探す','Find the landmark','めじるしを さがす'),w('お弁当を食べる','Share lunch','おべんとうを たべる')),
 row('treasure',5,w('浜辺の宝さがし','Beach treasure trail','はまべの たからさがし'),'🧭','memory',w('流木','Driftwood','りゅうぼく'),w('貝殻','Shell','かいがら'),w('白い石','White stone','しろい いし')),
 row('rainy-walk',6,w('梅雨の雨音さんぽ','Rainy sound walk','つゆの あまおと さんぽ'),'☔','music',w('葉っぱ','Leaf','はっぱ'),w('水たまり','Puddle','みずたまり'),w('傘','Umbrella','かさ')),
 row('watermelon',6,w('富里スイカまつり','Tomisato watermelon festival','とみさと スイカまつり'),'🍉','order',w('スイカを選ぶ','Choose the melon','スイカを えらぶ'),w('切る','Slice','きる'),w('分ける','Share','わける')),
 row('tanabata',7,w('七夕の星まつり','Tanabata star festival','たなばたの ほしまつり'),'🎋','order',w('短冊を選ぶ','Pick a paper strip','たんざくを えらぶ'),w('願いを書く','Write a wish','ねがいを かく'),w('笹に結ぶ','Tie it to bamboo','ささに むすぶ')),
 row('sea-opening',7,w('海開きと貝がら','Opening of the beach','うみびらきと かいがら'),'🐚','memory',w('白い貝','White shell','しろい かい'),w('しま模様','Striped shell','しまもよう'),w('巻貝','Spiral shell','まきがい')),
 row('fireworks',8,w('港の花火大会','Harbor fireworks','みなとの はなび たいかい'),'🎆','music',w('青い星','Blue star','あおい ほし'),w('金の輪','Gold ring','きんの わ'),w('桃色の花','Pink bloom','ももいろの はな')),
 row('bug-night',8,w('夕ぐれ虫の観察会','Twilight insect watch','ゆうぐれ むしの かんさつかい'),'🪲','memory',w('セミ','Cicada','せみ'),w('カブトムシ','Beetle','かぶとむし'),w('トンボ','Dragonfly','とんぼ')),
 row('moon-view',9,w('お月見の支度','Moon-viewing evening','おつきみの したく'),'🌕','order',w('台を出す','Set the tray','だいを だす'),w('団子を積む','Stack dumplings','だんごを つむ'),w('すすきを添える','Add silver grass','すすきを そえる')),
 row('harvest',9,w('島の収穫まつり','Island harvest festival','しまの しゅうかくまつり'),'🌾','order',w('収穫する','Harvest','しゅうかくする'),w('傷を確かめる','Check for blemishes','きずを しらべる'),w('かごに詰める','Fill the basket','かごに つめる')),
 row('halloween',10,w('島のハロウィン','Island Halloween','しまの ハロウィン'),'🎃','memory',w('星クッキー','Star cookie','ほし クッキー'),w('かぼちゃパイ','Pumpkin pie','かぼちゃ パイ'),w('りんご飴','Candy apple','りんごあめ')),
 row('sports-day',10,w('広場の運動会','Island sports day','ひろばの うんどうかい'),'🏃','music',w('拍手','Clap','はくしゅ'),w('旗','Flag','はた'),w('掛け声','Cheer','かけごえ')),
 row('autumn',11,w('紅葉の色さがし','Autumn color walk','こうようの いろさがし'),'🍁','memory',w('赤い葉','Red leaf','あかい は'),w('金色の葉','Golden leaf','きんいろの は'),w('茶色い葉','Brown leaf','ちゃいろの は')),
 row('culture',11,w('文化祭の舞台','Culture festival stage','ぶんかさいの ぶたい'),'🎭','music',w('木琴','Xylophone','もっきん'),w('笛','Flute','ふえ'),w('鈴','Bells','すず')),
 row('winter-festival',12,w('島の冬祭り','Island winter festival','しまの ふゆまつり'),'🕯️','order',w('灯りを配る','Set out lanterns','あかりを くばる'),w('飾りを付ける','Add decorations','かざりを つける'),w('点灯する','Light them','てんとうする')),
 row('new-years-eve',12,w('大晦日の鐘','New Year’s Eve bells','おおみそかの かね'),'🔔','music',w('低い鐘','Low bell','ひくい かね'),w('高い鐘','High bell','たかい かね'),w('手拍子','Hand clap','てびょうし')),
 row('exercise',0,w('ラジオ体操','Radio exercise','ラジオたいそう'),'🤸','order',w('背伸び','Stretch','せのび'),w('腕回し','Arm circles','うでまわし'),w('深呼吸','Breathe','しんこきゅう')),
 row('clean-up',0,w('浜辺の清掃会','Beach clean-up','はまべの せいそうかい'),'🧹','order',w('手袋','Put on gloves','てぶくろ'),w('拾う','Collect litter','ひろう'),w('分ける','Sort it','わける')),
 row('fishing',0,w('川の釣り会','Riverside meet','かわの つりかい'),'🎣','order',w('投げる','Cast','なげる'),w('浮きを見る','Watch the float','うきを みる'),w('巻き取る','Reel it in','まきとる')),
 row('cooking',0,w('おやつ料理会','Snack cook-along','おやつ りょうりかい'),'🍳','order',w('洗う','Wash','あらう'),w('切る','Chop','きる'),w('盛る','Plate','もる')),
 row('outfit',0,w('服飾コーデ会','Outfit club','ふくの コーデかい'),'🧵','memory',w('帽子','Hat','ぼうし'),w('スカーフ','Scarf','すかーふ'),w('靴','Shoes','くつ')),
 row('ensemble',0,w('広場の演奏会','Plaza concert','ひろばの えんそうかい'),'🎵','music',w('ド','C','ど'),w('ミ','E','み'),w('ソ','G','そ')),
 row('shell-sorting',0,w('貝がらの整理会','Shell club','かいがらの せいりかい'),'🐚','memory',w('丸い貝','Round shell','まるい かい'),w('とがった貝','Pointed shell','とがった かい'),w('平たい貝','Flat shell','ひらたい かい')),
 row('birthday',0,w('住人の誕生会','Resident birthday','じゅうみんの たんじょうかい'),'🎂','order',w('手紙を書く','Write a card','てがみを かく'),w('贈り物を包む','Wrap a gift','おくりものを つつむ'),w('渡す','Give the gift','わたす')),
 row('anniversary',0,w('島の記念日','Island anniversary','しまの きねんび'),'🎉','order',w('思い出を選ぶ','Choose a memory','おもいでを えらぶ'),w('写真を並べる','Arrange photos','しゃしんを ならべる'),w('アルバムを開く','Open the album','アルバムを ひらく')),
 {...row('traveling-merchant',0,w('旅商人の道具見本','Traveling merchant’s display','たびしょうにんの どうぐ みほん'),'🛒','memory',w('ランタン','Lantern','らんたん'),w('糸巻き','Spool','いとまき'),w('木箱','Crate','きばこ')),weekday:2,visitor:w('旅商人ハル','Haru the merchant','たびしょうにん ハル')},
 {...row('wayfarer',0,w('旅人の道案内','Directions for a traveler','たびびとの みちあんない'),'🧳','memory',w('桟橋','Pier','さんばし'),w('広場','Plaza','ひろば'),w('博物館','Museum','はくぶつかん')),weekday:5,visitor:w('旅人ナギ','Nagi the traveler','たびびと ナギ')},
 ...RESIDENT_FESTIVALS,
];
export const FESTIVAL_RIBBONS={
 sakura:{name:['花だよりのリボン','Blossom ribbon','はなだよりの リボン'],tone:'#af3c6e',trim:'#fae0ad'},
 fireworks:{name:['花火の夜のリボン','Fireworks ribbon','はなびの よるの リボン'],tone:'#23518f',trim:'#ffd870'},
 autumn:{name:['紅葉のリボン','Maple ribbon','こうようの リボン'],tone:'#9d4428',trim:'#e8a956'},
 'winter-festival':{name:['冬灯りのリボン','Winter ribbon','ふゆあかりの リボン'],tone:'#3c656a',trim:'#e8fbf2'},
} as const;
export type FestivalRibbon=keyof typeof FESTIVAL_RIBBONS;
export const isFestivalRibbon=(v:unknown):v is FestivalRibbon=>typeof v==='string'&&Object.hasOwn(FESTIVAL_RIBBONS,v);
export type FestivalLedger={version:1;stamps:string[];wear?:FestivalRibbon};
export type FestivalDateSource={mode:'real'|'play';clockMinutes:number;createdAt:number};
const validIds=new Set(FESTIVALS.map(e=>e.id));
export function parseFestivalLedger(raw:unknown):FestivalLedger|undefined{
 if(!raw||typeof raw!=='object'||!('version' in raw)||raw.version!==1||!('stamps' in raw)||!Array.isArray(raw.stamps))return;
 const selected=new Set(raw.stamps.slice(0,70).filter((id:unknown)=>typeof id==='string'&&validIds.has(id)));
 const stamps=FESTIVALS.flatMap(e=>selected.has(e.id)?[e.id]:[]);
 const wear='wear' in raw&&isFestivalRibbon(raw.wear)&&stamps.includes(raw.wear)?raw.wear:undefined;
 return stamps.length?{version:1,stamps,...(wear?{wear}:{})}:undefined;
}
export const sameFestivalLedger=(a:FestivalLedger|undefined,b:FestivalLedger|undefined)=>
 a===b||!!a&&!!b&&a.wear===b.wear&&a.stamps.length===b.stamps.length&&a.stamps.every((id,i)=>id===b.stamps[i]);
export function festivalDate(s:FestivalDateSource){
 const time=Number.isFinite(s.clockMinutes)?Math.max(0,Math.min(100000000,Math.floor(s.clockMinutes))):0;
 if(s.mode==='play'){
  const day=Math.floor(time/1440);
  return {month:(Math.floor(day%28*12/28)+2)%12+1,day,weekday:day%7,hour:Math.floor(time%1440/60),
   birthday:day%7===3,birthdayIndex:Math.floor(day%28/7),anniversary:day>=28&&day%28===0};
 }
 const d=new Date(time*60000),founded=new Date(s.createdAt*60000),month=d.getMonth()+1,date=d.getDate();
 const birthdayIndex=['3-12','6-18','9-22','12-11'].indexOf(month+'-'+date);
 return {month,weekday:d.getDay(),hour:d.getHours(),birthdayIndex:birthdayIndex<0?undefined:birthdayIndex,day:Math.floor(Date.UTC(d.getFullYear(),month-1,date)/86400000),
  birthday:birthdayIndex>=0,
  anniversary:d.getFullYear()>founded.getFullYear()&&d.getMonth()===founded.getMonth()&&date===founded.getDate()};
}
export function festivalIsLive(e:Festival,d:ReturnType<typeof festivalDate>){
 if(residentFestival(e.id))return false;
 if(e.month)return e.month===d.month;
 if(e.visitor)return e.weekday===d.weekday&&d.hour>=9&&d.hour<18;
 if(e.id==='birthday')return d.birthday;
 if(e.id==='anniversary')return d.anniversary;
 return FESTIVALS.filter(f=>!f.month&&!f.visitor&&!residentFestival(f.id)&&f.id!=='birthday'&&f.id!=='anniversary')[d.weekday]?.id===e.id;
}
export function festivalPattern(e:Festival,variant:number){
 const resident=residentFestival(e.id);
 if(resident)return residentFestivalPattern(resident,variant);
 if(e.kind==='order')return [0,1,2];
 const a=variant%3,b=(a+1)%3,c=(a+2)%3;
 return e.kind==='music'?[b,a,c,b,a]:Math.floor(variant/3)%2?[a,c,b]:[c,b,a];
}
export function scoreFestival(raw:unknown,id:string,variant:number,moves:readonly number[]){
 const e=FESTIVALS.find(row=>row.id===id),ledger=parseFestivalLedger(raw);
 if(!e||!Number.isSafeInteger(variant)||variant<0||variant>(residentFestival(id)?RESIDENT_FESTIVAL_VARIANT_MAX:100000))return {code:'stale'} as const;
 const p=festivalPattern(e,variant);
 const correct=isHarborChallenge(id)?matchesHarborChallenge(id,variant,moves):isNatureFestival(id)?matchesNatureFestival(id,variant,moves):isDailyFestival(id)?matchesDailyFestival(id,variant,moves):p.length===moves.length&&p.every((a,i)=>moves[i]===a);
 if(!correct)return {code:'retry'} as const;
 if(ledger?.stamps.includes(id))return {code:'replayed'} as const;
 return {code:'recorded',ledger:parseFestivalLedger({version:1,stamps:[...ledger?.stamps??[],id],wear:ledger?.wear})!} as const;
}
