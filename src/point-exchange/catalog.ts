import castBackgrounds from './backgroundCast.json';
import heroBackgrounds from './heroBackgrounds.json';
import allCast from './cast.json';
export type Copy=[string,string,string];
export type BackgroundCategory='quiet'|'epic'|'fun'|'season';
export type Background={id:string;name:Copy;category:BackgroundCategory;price:number};
export const LEGACY_BACKGROUNDS:Background[]=[
{id:'notebook',name:['はじまりのノート','First notebook','はじまりのノート'],category:'quiet',price:10},
{id:'window',name:['放課後の窓辺','After-school window','ほうかごのまどべ'],category:'quiet',price:30},
{id:'study',name:['小さな魔法の書斎','A little magic study','ちいさなまほうのしょさい'],category:'quiet',price:40},
{id:'stars',name:['星海の図書館','Library of stars','せいかいのとしょかん'],category:'epic',price:100},
{id:'sky',name:['雲上の学び舎','Academy above the clouds','うんじょうのまなびや'],category:'epic',price:120},
{id:'tree',name:['世界樹の約束','Promise of the world tree','せかいじゅのやくそく'],category:'epic',price:150},
{id:'pudding',name:['料理長と巨大プリン','The chef and the giant pudding','りょうりちょうときょだいプリン'],category:'fun',price:50},
{id:'garden',name:['植物だらけの教室','The classroom jungle','しょくぶつだらけのきょうしつ'],category:'fun',price:50},
{id:'experiment',name:['ふわふわ魔法実験','Fluffy magic experiment','ふわふわまほうじっけん'],category:'fun',price:60},
{id:'sakura',name:['桜色のひと休み','Cherry blossom break','さくらいろのひとやすみ'],category:'season',price:40},
{id:'rain',name:['雨音のカフェ','Rainy-day cafe','あまおとのカフェ'],category:'season',price:40},
{id:'snow',name:['雪灯りの学園祭','Snow-lantern festival','ゆきあかりのがくえんさい'],category:'season',price:60},
{id:'chibi',name:['ちびっこ空の配達便','Chibi sky delivery','ちびっこそらのはいたつびん'],category:'fun',price:60},
{id:'film',name:['映画のような天文台','Cinematic observatory','えいがのようなてんもんだい'],category:'epic',price:120},
{id:'ink',name:['劇画ラーメン横丁','Gekiga ramen alley','げきがラーメンよこちょう'],category:'fun',price:60},
{id:'paper',name:['切り絵の本の森','Papercut book forest','きりえのほんのもり'],category:'quiet',price:60},
{id:'oil',name:['名画の中の休日','A day in an oil painting','めいがのなかのきゅうじつ'],category:'epic',price:100},
{id:'pixel',name:['ドット絵の星灯市場','Pixel starlight market','ドットえのほしあかりいちば'],category:'season',price:60},
...castBackgrounds.map(b=>({id:b.id,name:b.name as Copy,category:b.category as BackgroundCategory,price:80})),
];
export const TRACKS=[
{id:'rest',name:['憩いのひととき','A peaceful rest','いこいのひととき'] as Copy,price:30},
{id:'dungeon_library',name:['図書館の旅','Library journey','としょかんのたび'] as Copy,price:40},
{id:'event',name:['物語のひとこま','A page of the story','ものがたりのひとこま'] as Copy,price:30},
{id:'map',name:['冒険の地図','Adventure map','ぼうけんのちず'] as Copy,price:40},
{id:'school_psyche',name:['放課後の鼓動','After-school heartbeat','ほうかごのこどう'] as Copy,price:60},
{id:'paper_plane_vacation',name:['夏空の便り','Letters from summer skies','なつぞらのたより'] as Copy,price:60},
{id:'victory',name:['明日への凱歌','Victory for tomorrow','あしたへのがいか'] as Copy,price:80},
{id:'math',name:['ひらめきの時間','Time for inspiration','ひらめきのじかん'] as Copy,price:30},
];
export const backgroundPath=(id:string,portrait=false)=>`sprites/point-exchange/${id}-${portrait?'portrait':'landscape'}.webp`;
export const ART_STYLES:Record<string,Copy>={notebook:['ガッシュ・紙の風合い','Gouache / paper texture','ガッシュ・かみのふうあい'],window:['アニメ調','Anime','アニメちょう'],study:['水彩アニメ','Watercolor anime','すいさいアニメ'],stars:['幻想アニメ','Fantasy anime','げんそうアニメ'],sky:['壮大なアニメ','Epic anime','そうだいなアニメ'],tree:['装飾画風','Decorative painting','そうしょくがふう'],pudding:['2頭身ちびアニメ','Two-head chibi anime','2とうしんちびアニメ'],garden:['劇画・墨の表現','Gekiga / brush ink','げきが・すみのひょうげん'],experiment:['3頭身ちびアニメ','Three-head chibi anime','3とうしんちびアニメ'],sakura:['版画風','Woodblock-inspired','はんがふう'],rain:['水彩画','Watercolor painting','すいさいが'],snow:['絵本風','Storybook','えほんふう'],chibi:['ちびキャラアニメ','Chibi anime','ちびキャラアニメ'],film:['実写調','Live-action style','じっしゃちょう'],ink:['モノクロ劇画','Monochrome gekiga','モノクロげきが'],paper:['切り絵','Layered papercut','きりえ'],oil:['油絵・名画風','Classical oil painting','あぶらえ・めいがふう'],pixel:['ドット絵','Pixel art','ドットえ']};

for(const b of castBackgrounds)ART_STYLES[b.id]=b.style as Copy;


export const BACKGROUND_STYLE_IDS:Record<string,string>={};
const canonicalStyleIds=new Map<string,string>();
for(const item of LEGACY_BACKGROUNDS){
 const style=ART_STYLES[item.id], key=style[0];
 if(!canonicalStyleIds.has(key))canonicalStyleIds.set(key,item.id);
 BACKGROUND_STYLE_IDS[item.id]=canonicalStyleIds.get(key)!;
}
const legacyById=new Map(LEGACY_BACKGROUNDS.map(item=>[item.id,item]));
export const BACKGROUND_STYLES=[...canonicalStyleIds.values()].map(id=>({id,copy:ART_STYLES[id],category:legacyById.get(id)!.category}));
export const BACKGROUND_STYLE_BY_ID=new Map(BACKGROUND_STYLES.map(style=>[style.id,style]));
const castById=new Map(allCast.map(actor=>[actor.id,actor]));
export const heroBackgroundId=(heroId:string,styleId:string)=>`hero-${heroId}-${styleId}`;
export type HeroBackgroundEntry={heroId:string;styleId:string;guests?:string[];name:Copy};
/** Generated backgrounds are registered only after the matching landscape and portrait files pass asset validation. */
export const HERO_BACKGROUNDS:HeroBackgroundEntry[]=(heroBackgrounds as unknown as HeroBackgroundEntry[]);
type CastCredit={featured?:string;actors:string[];names:string[]};
export const BACKGROUND_CAST:Record<string,CastCredit>=Object.fromEntries(castBackgrounds.map(entry=>[entry.id,{actors:entry.actors,names:entry.names}]));
const heroItems:Background[]=[];
const usedArtworkIds=new Set<string>();
for(const entry of HERO_BACKGROUNDS){
 const style=BACKGROUND_STYLE_BY_ID.get(entry.styleId);
 if(!castById.has(entry.heroId)||!style)continue;
 const id=heroBackgroundId(entry.heroId,entry.styleId);
 if(usedArtworkIds.has(id))continue;
 usedArtworkIds.add(id);
 const actors=[entry.heroId,...(entry.guests??[])].filter((actor,i,list)=>castById.has(actor)&&list.indexOf(actor)===i);
 BACKGROUND_CAST[id]={featured:entry.heroId,actors,names:actors.map(actor=>castById.get(actor)!.name)};
 BACKGROUND_STYLE_IDS[id]=style.id;
 ART_STYLES[id]=style.copy;
 heroItems.push({id,name:entry.name,category:style.category,price:80});
}
export const BACKGROUNDS=[...LEGACY_BACKGROUNDS,...heroItems];
export const PRODUCTS=[...BACKGROUNDS.map(b=>({id:'bg:'+b.id,price:b.price})),...TRACKS.map(t=>({id:'bgm:'+t.id,price:t.price})),{id:'theater',price:10000}];
