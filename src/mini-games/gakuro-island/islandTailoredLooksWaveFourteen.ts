export type IslandWaveFourteenCut='matineeTailcoat'|'chamberPleats'|'cottonKosode'|'libraryHaori'|'innSamue'|'riversideYukata'|'readingJumper'|'poetryTabard';
export type IslandWaveFourteenDecoration='foldedKnot'|'bookCorner'|'noteCluster'|'roomKeyBraid';
const palettes={
 velvet:['#6d496d','#473450','#d3ab85','#423748'],
 pearl:['#a89a85','#777080','#e4ceaa','#535363'],
 clover:['#71805b','#4e654b','#e1cc99','#4c5245'],
 harbor:['#608391','#425970','#d5c1a3','#414a5b'],
 rosewood:['#925b56','#694750','#e8bd94','#594249'],
 violet:['#73779c','#545679','#d8c6e5','#4f4c64'],
 tea:['#a18a60','#6b624b','#ebca96','#564b41'],
 jade:['#518481','#375d64','#d5d5ad','#404f51'],
} as const;
const look=<C extends IslandWaveFourteenCut,D extends IslandWaveFourteenDecoration>(names:readonly[string,string,string],cut:C,feature:D,palette:keyof typeof palettes,price:number)=>{
 const [tone,lining,trim,bottom]=palettes[palette];return {names,cut,feature,tone,lining,trim,bottom,price};
};
export const ISLAND_TAILORED_WAVE_FOURTEEN={
 matineeTailcoatFoldedKnot:look(['昼の演奏会の片結び燕尾服','Matinee tailcoat with folded bow','ひるの えんそうかいの かたむすび えんびふく'],'matineeTailcoat','foldedKnot','velvet',67),
 matineeTailcoatBookCorner:look(['譜面台の角章付き燕尾服','Score stand tailcoat with corner pin','ふめんだいの すみかざり えんびふく'],'matineeTailcoat','bookCorner','pearl',68),
 matineeTailcoatNoteCluster:look(['小さな舞台の音符章付き燕尾服','Recital tailcoat with note cluster','ちいさな ぶたいの おんぷかざり えんびふく'],'matineeTailcoat','noteCluster','harbor',69),
 matineeTailcoatRoomKeyBraid:look(['控え室の組み紐付き燕尾服','Greenroom tailcoat with braided tab','ひかえしつの くみひも えんびふく'],'matineeTailcoat','roomKeyBraid','clover',70),
 chamberPleatsFoldedKnot:look(['弦楽の片結びひだ衣装','String recital pleats with folded bow','げんがくの かたむすび ひだいしょう'],'chamberPleats','foldedKnot','pearl',64),
 chamberPleatsBookCorner:look(['静かな客席の角章付きひだ衣装','Quiet auditorium pleats with corner pin','しずかな きゃくせきの すみかざり ひだいしょう'],'chamberPleats','bookCorner','tea',65),
 chamberPleatsNoteCluster:look(['木管の音符章付きひだ衣装','Woodwind recital pleats with note cluster','もっかんの おんぷかざり ひだいしょう'],'chamberPleats','noteCluster','rosewood',66),
 chamberPleatsRoomKeyBraid:look(['夕べの合奏の組み紐付きひだ衣装','Evening ensemble pleats with braided tab','ゆうべの がっそうの くみひも ひだいしょう'],'chamberPleats','roomKeyBraid','violet',67),
 cottonKosodeFoldedKnot:look(['藍染めの片結び木綿小袖','Indigo cotton kosode with folded bow','あいぞめの かたむすび もめんこそで'],'cottonKosode','foldedKnot','harbor',62),
 cottonKosodeBookCorner:look(['紬の角章付き木綿小袖','Pongee-toned cotton kosode with corner pin','つむぎいろの すみかざり もめんこそで'],'cottonKosode','bookCorner','clover',63),
 cottonKosodeNoteCluster:look(['茜色の音符章付き木綿小袖','Madder cotton kosode with note cluster','あかねいろの おんぷかざり もめんこそで'],'cottonKosode','noteCluster','rosewood',64),
 cottonKosodeRoomKeyBraid:look(['古布色の組み紐付き木綿小袖','Heirloom cotton kosode with braided tab','こふいろの くみひも もめんこそで'],'cottonKosode','roomKeyBraid','tea',65),
 libraryHaoriFoldedKnot:look(['町家の片結び短羽織','Machiya short haori with folded bow','まちやの かたむすび みじかい はおり'],'libraryHaori','foldedKnot','jade',64),
 libraryHaoriBookCorner:look(['古本屋の角章付き短羽織','Bookshop short haori with corner pin','ふるほんやの すみかざり みじかい はおり'],'libraryHaori','bookCorner','velvet',65),
 libraryHaoriNoteCluster:look(['軒先の音符章付き短羽織','Eaves short haori with note cluster','のきさきの おんぷかざり みじかい はおり'],'libraryHaori','noteCluster','violet',66),
 libraryHaoriRoomKeyBraid:look(['格子戸の組み紐付き短羽織','Lattice door short haori with braided tab','こうしどの くみひも みじかい はおり'],'libraryHaori','roomKeyBraid','pearl',67),
 innSamueFoldedKnot:look(['帳場の片結び作務衣','Inn desk samue with folded bow','ちょうばの かたむすび さむえ'],'innSamue','foldedKnot','tea',61),
 innSamueBookCorner:look(['土間の角章付き作務衣','Earthen floor samue with corner pin','どまの すみかざり さむえ'],'innSamue','bookCorner','jade',62),
 innSamueNoteCluster:look(['湯上がり廊下の音符章付き作務衣','Bath corridor samue with note cluster','ゆあがりろうかの おんぷかざり さむえ'],'innSamue','noteCluster','harbor',63),
 innSamueRoomKeyBraid:look(['客室係の組み紐付き作務衣','Inn attendant samue with braided tab','きゃくしつがかりの くみひも さむえ'],'innSamue','roomKeyBraid','clover',64),
 riversideYukataFoldedKnot:look(['渓流沿いの片結び浴衣','Riverside yukata with folded bow','けいりゅうぞいの かたむすび ゆかた'],'riversideYukata','foldedKnot','violet',64),
 riversideYukataBookCorner:look(['渡り廊下の角章付き浴衣','Covered walkway yukata with corner pin','わたりろうかの すみかざり ゆかた'],'riversideYukata','bookCorner','pearl',65),
 riversideYukataNoteCluster:look(['内庭の音符章付き浴衣','Courtyard yukata with note cluster','うちにわの おんぷかざり ゆかた'],'riversideYukata','noteCluster','jade',66),
 riversideYukataRoomKeyBraid:look(['宿の夕涼みの組み紐付き浴衣','Inn evening yukata with braided tab','やどの ゆうすずみの くみひも ゆかた'],'riversideYukata','roomKeyBraid','rosewood',67),
 readingJumperFoldedKnot:look(['朝読書の片結びジャンパースカート','Morning reading jumper with folded bow','あさどくしょの かたむすび ジャンパースカート'],'readingJumper','foldedKnot','clover',64),
 readingJumperBookCorner:look(['貸し出し棚の角章付きジャンパースカート','Loan shelf jumper with corner pin','かしだしだなの すみかざり ジャンパースカート'],'readingJumper','bookCorner','harbor',65),
 readingJumperNoteCluster:look(['窓辺の音符章付きジャンパースカート','Window nook jumper with note cluster','まどべの おんぷかざり ジャンパースカート'],'readingJumper','noteCluster','velvet',66),
 readingJumperRoomKeyBraid:look(['静かな朗読室の組み紐付きジャンパースカート','Reading room jumper with braided tab','しずかな ろうどくしつの くみひも ジャンパースカート'],'readingJumper','roomKeyBraid','jade',67),
 poetryTabardFoldedKnot:look(['朗読会の片結び詩集ベスト','Poetry evening tabard with folded bow','ろうどくかいの かたむすび ししゅうベスト'],'poetryTabard','foldedKnot','rosewood',62),
 poetryTabardBookCorner:look(['詩集の角章付き詩集ベスト','Poetry reading tabard with corner pin','ししゅうの すみかざり ししゅうベスト'],'poetryTabard','bookCorner','violet',63),
 poetryTabardNoteCluster:look(['韻の調べの音符章付き詩集ベスト','Verse tabard with note cluster','いんの しらべの おんぷかざり ししゅうベスト'],'poetryTabard','noteCluster','tea',64),
 poetryTabardRoomKeyBraid:look(['栞の組み紐付き詩集ベスト','Bookmark tabard with braided tab','しおりの くみひも ししゅうベスト'],'poetryTabard','roomKeyBraid','velvet',65),
} as const;
export type IslandTailoredWaveFourteenId=keyof typeof ISLAND_TAILORED_WAVE_FOURTEEN;
export const ISLAND_TAILORED_WAVE_FOURTEEN_IDS=Object.keys(ISLAND_TAILORED_WAVE_FOURTEEN) as IslandTailoredWaveFourteenId[];
export const tailoredWaveFourteen=(id:string)=>Object.hasOwn(ISLAND_TAILORED_WAVE_FOURTEEN,id)?ISLAND_TAILORED_WAVE_FOURTEEN[id as IslandTailoredWaveFourteenId]:undefined;
