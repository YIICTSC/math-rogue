type Copy=readonly [string,string,string];
type Book={name:Copy;category:'shore'|'garden'|'village';color:string;pages:readonly [Copy,Copy,Copy]};
export const LIBRARY_BOOKS={
 tideMap:{name:['潮が引いたら','When the Tide Goes Out','しおが ひいたら'],category:'shore',color:'#38888b',pages:[
  ['ある朝、浜の石のそばに、小さな水たまりが残っていました。','One morning a little pool stayed beside the rocks on the beach.','ある あさ、はまの いしの そばに、ちいさな みずたまりが のこりました。'],
  ['次に来たときには水が戻り、同じ石は見えなくなりました。','On the next visit the water was back, hiding the very same rock.','つぎに きたら みずが もどり、おなじ いしは みえませんでした。'],
  ['浜を描くなら、いつ見たかも地図のすみに書いておこう。','When drawing a shore map, jot down when you saw it.','はまの ちずを かくなら、いつ みたかも すみに かこう。']]},
 lightHouse:{name:['灯台からの手紙','A Letter from the Lighthouse','とうだいからの てがみ'],category:'shore',color:'#dc9665',pages:[
  ['ミナの手紙には「灯台から海を見る」とだけ書いてありました。','Mina’s letter simply said, “Look out to sea from the lighthouse.”','ミナの てがみには「とうだいから うみを みる」と ありました。'],
  ['白い船は左側。つぎの船は右側。ミナは紙に場所の違いを描きました。','A white boat was left, the next one right. Mina sketched where each one was.','しろい ふねは ひだり。つぎの ふねは みぎ。ミナは ちがいを かきました。'],
  ['見る人が反対を向いたら、同じ左と右になるかな？','If the viewer turns around, are left and right still the same?','みる ひとが はんたいを むいたら、ひだりと みぎは おなじかな？']]},
 littleLeaf:{name:['ふたばの観察日記','Two Little Leaves','ふたばの かんさつ にっき'],category:'garden',color:'#82a46c',pages:[
  ['鉢をのぞくと、小さな葉が2枚。わたしは絵を1枚描きました。','Two tiny leaves peeked from the pot. I drew a picture.','はちを のぞくと、ちいさな はが 2まい。えを 1まい かきました。'],
  ['次の日も同じ向きから見て、きのうの絵と並べました。','I looked from the same side the next day and put the pictures side by side.','つぎの ひも おなじ むきから みて、えを ならべました。'],
  ['いつ、どこから見たかをそろえると、違いに気づきやすくなります。','Checking from the same spot makes the differences easier to notice.','おなじ ところから みると、ちがいに きづきやすいね。']]},
 orchardBaskets:{name:['果樹園のかご','The Orchard Baskets','かじゅえんの かご'],category:'garden',color:'#c87879',pages:[
  ['果樹園にかごが2つ届きました。片方にりんごが3個、もう一方に4個。','Two baskets arrived. One held three apples, the other four.','かごが 2つ きました。かたほうに りんごが 3こ、もう かたほうに 4こ。'],
  ['午後、2個をおやつにすると、残りはいくつ？','If two are eaten as a snack, how many are left?','おやつに 2こ たべると、のこりは いくつ？'],
  ['3と4を合わせて7、そこから2を引いて5。動かして確かめてもいいね。','Three plus four is seven; subtract two for five. You can check with objects, too.','3と4で7。7から2を ひいて5。ものを うごかして たしかめても いいね。']]},
 marketTrail:{name:['市場までふたつの道','Two Ways to the Market','いちばまで ふたつの みち'],category:'village',color:'#c9a34f',pages:[
  ['市場までは、橋を通る道と、丘を回る道があります。','One path to market crosses a bridge; another winds around the hill.','いちばへは はしを わたる みちと、おかを まわる みちが あります。'],
  ['橋は短いけれど、荷車なら坂の少ない道のほうが楽かもしれません。','The bridge is shorter, but a gentler path may be easier for a cart.','はしは みじかいけれど、にぐるまは さかが すくない ほうが らくかも。'],
  ['「どちらがよい？」は、何を運ぶかでも答えが変わります。','Which way is better can depend on what you are carrying.','どちらが いいかは、なにを はこぶかでも かわるよ。']]},
 windowStars:{name:['窓の向こうの星','Stars Beyond the Window','まどの むこうの ほし'],category:'village',color:'#756ea1',pages:[
  ['窓の右側に、目印にした明るい点がひとつ見えます。','A bright point on the right side of the window becomes a landmark.','まどの みぎに、めじるしに した あかるい てんが ひとつ。'],
  ['あとで見比べるため、窓と点の両方を同じ紙に描きました。','I drew the window and the point on one page so I could compare them later.','あとで くらべるため、まどと てんを おなじ かみに かきました。'],
  ['同じ窓を目印に、次の観察で点の場所を比べてみよう。','In the next observation, use the window to compare the point’s position.','おなじ まどを めじるしに、つぎも てんの ばしょを くらべよう。']]},
} as const satisfies Record<string,Book>;
export type LibraryBook=keyof typeof LIBRARY_BOOKS;
export const LIBRARY_BOOK_IDS=Object.keys(LIBRARY_BOOKS) as LibraryBook[];
export const isLibraryBook=(id:unknown):id is LibraryBook=>typeof id==='string'&&Object.hasOwn(LIBRARY_BOOKS,id);
export const LIBRARY_HOURS={open:8,close:21};
export const LIBRARY_MAX_LOANS=2;
export const LIBRARY_LOAN_DAYS=3;
export type LibraryLoan=Readonly<{id:LibraryBook;day:number;page:number}>;
export type IslandLibrary=Readonly<{version:1;serial:number;loans:readonly LibraryLoan[];returned:readonly LibraryBook[]}>;
export function parseIslandLibrary(raw:unknown):IslandLibrary|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const v=raw as Partial<IslandLibrary>;
 if(v.version!==1||!Number.isSafeInteger(v.serial)||v.serial!<1||v.serial!>1_000_000||
    !Array.isArray(v.loans)||v.loans.length>LIBRARY_MAX_LOANS||!Array.isArray(v.returned)||v.returned.length>LIBRARY_BOOK_IDS.length)return;
 if(!v.loans.every(x=>x&&isLibraryBook(x.id)&&Number.isSafeInteger(x.day)&&x.day>=0&&x.day<1_000_000&&Number.isInteger(x.page)&&x.page>=0&&x.page<3)||
    new Set(v.loans.map(x=>x.id)).size!==v.loans.length||!v.returned.every(isLibraryBook)||new Set(v.returned).size!==v.returned.length)return;
 const loans=LIBRARY_BOOK_IDS.flatMap(id=>v.loans!.filter(l=>l.id===id).map(l=>({id,day:l.day,page:l.page})));
 const returned=LIBRARY_BOOK_IDS.filter(id=>v.returned!.includes(id));
 if(v.serial!<loans.length+2*returned.length)return;
 return {version:1,serial:v.serial!,loans,returned};
}
export const sameIslandLibrary=(a:IslandLibrary|undefined,b:IslandLibrary|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
