import type {VoyageDestination} from './islandVoyages';

type Label=readonly [string,string,string];
type Cell=Readonly<{x:number;z:number}>;
export type VoyageLandmarkKind='footprint'|'fossilWall'|'runeArch'|'crystal'|'telescope'|'starDial'|'lantern'|'gate'|'beacon'|'tidePool';
type Task={name:Label;prompt:Label;options:readonly [Label,Label];answer:0|1;note:Label};
export type VoyageLandmark=Readonly<Task&{id:string;kind:VoyageLandmarkKind;at:Cell;approach:Cell}>;
function marker(id:string,kind:VoyageLandmarkKind,x:number,z:number,ax:number,az:number,task:Task):VoyageLandmark{
 return {...task,id,kind,at:{x,z},approach:{x:ax,z:az}};
}
const landmarks={
 dinosaurs:[
  marker('trackway','footprint',3,5,4,5,{name:['三つ指の足跡','Three-toed trackway','みつゆびの あしあと'],prompt:['足跡を観察しよう。先がとがっている方向は？','Inspect the track. Which way do its pointed toes face?','あしあとを みよう。とがった ゆびは どっち？'],options:[['海側（南）','Toward the sea (south)','うみがわ（みなみ）'],['崖側（北）','Toward the cliff (north)','がけがわ（きた）']],answer:1,note:['足跡の先に、進んだ向きの手がかりがあるね。','The toes give a clue to the direction it walked.','ゆびの むきが、すすんだ ほうの てがかり。']}),
  marker('bone-bed','fossilWall',9,2,9,3,{name:['骨の地層','Fossil-bearing outcrop','ほねの ちそう'],prompt:['骨の化石が並んでいるのは、明るい層と暗い層のどちら？','Which band holds the fossil bones, the light one or the dark one?','ほねの かせきが あるのは あかるい そう？ くらい そう？'],options:[['明るい層','Light band','あかるい そう'],['暗い層','Dark band','くらい そう']],answer:0,note:['化石が見つかった層も、記録に残すと比べられる。','Recording the layer lets us compare where fossils were found.','かせきが あった そうも きろくすると くらべられる。']}),
 ],
 magic:[
  marker('runic-portal','runeArch',6,2,6,3,{name:['三連のルーン門','Three-rune arch','みっつの ルーンもん'],prompt:['門の左から「月、星、月」。同じ印はいくつ？','From the left: moon, star, moon. How many moon marks are there?','ひだりから「つき、ほし、つき」。つきの しるしは いくつ？'],options:[['1つ','One','ひとつ'],['2つ','Two','ふたつ']],answer:1,note:['同じ印を数えると、ルーンの並び方が見えてくる。','Counting repeated marks reveals the rune pattern.','おなじ しるしを かぞえると ならびかたが わかる。']}),
  marker('violet-crystals','crystal',10,5,9,5,{name:['紫水晶の泉','Violet crystal spring','むらさきすいしょうの いずみ'],prompt:['背の高い結晶はどちらの色？','What color is the tallest crystal?','いちばん せの たかい けっしょうは なにいろ？'],options:[['紫','Violet','むらさき'],['水色','Sky blue','みずいろ']],answer:0,note:['結晶は掘らず、色と形を観察帳に残した。','You recorded the colors and shapes without digging up the crystals.','ほらずに いろと かたちを きろくした。']}),
 ],
 stars:[
  marker('ridge-scope','telescope',6,2,6,3,{name:['高原の望遠鏡','Ridge telescope','こうげんの ぼうえんきょう'],prompt:['細い筒をのぞくとき、前の大きなレンズはどちらに向ける？','Where do you point the large front lens when you look through the telescope?','おおきな レンズは どちらに むけて のぞく？'],options:[['見たい空','Toward the patch of sky','みたい そら'],['足元','Toward your feet','あしもと']],answer:0,note:['見たい方向にゆっくり合わせてから、のぞいて観察しよう。','Aim slowly at what you want to see before looking through.','みたい ほうへ ゆっくり あわせて のぞこう。']}),
  marker('polaris-dial','starDial',10,5,9,5,{name:['星の方位盤','Star compass','ほしの ほういばん'],prompt:['方位盤の星印は北を示す。北の反対は？','The star on the compass marks north. What lies opposite north?','ほしの しるしは きた。きたの はんたいは？'],options:[['東','East','ひがし'],['南','South','みなみ']],answer:1,note:['北を決めると、反対は南。方角をそろえて記録できる。','Once you find north, south is opposite. Now your notes have a consistent direction.','きたが わかると はんたいは みなみ。']}),
 ],
 dungeon:[
  marker('gate-lantern','lantern',4,4,4,5,{name:['入口の角灯','Entrance lantern','いりぐちの かくとう'],prompt:['道を戻るときに頼れる、この場所の目印は？','What can you look for to find your way back here?','もどるときに たよりにできる しるしは？'],options:[['角灯の明かり','The lantern light','かくとうの あかり'],['背の高さ','Your height','せの たかさ']],answer:0,note:['目印の順番まで覚えると、同じ道を戻りやすい。','Remember the order of the landmarks to retrace your route.','しるしの じゅんばんも おぼえると もどりやすい。']}),
  marker('ruin-gate','gate',10,3,10,4,{name:['石積みの門','Masonry gate','いしづみの もん'],prompt:['左右の柱を結び、すき間をまたいでいる石の位置は？','Where is the stone that spans the gap between the two pillars?','りょうがわの はしらを つなぐ いしは どこ？'],options:[['下','At the bottom','した'],['上','At the top','うえ']],answer:1,note:['上の石が左右の柱にのっているから、通り道が残る。','The top stone rests on both pillars, leaving a passage below.','うえの いしが はしらに のるから、とおりみちが できる。']}),
 ],
 startide:[
  marker('tide-beacon','beacon',6,2,6,3,{name:['星潮の標灯','Star Tide beacon','ほししおの ひょうとう'],prompt:['船から見つけやすい標灯は、低い場所と高い場所のどちら？','Which beacon is easier to see from a boat, the low one or the high one?','ふねから みつけやすいのは、ひくい あかり？ たかい あかり？'],options:[['高い場所','High above the shore','たかい ばしょ'],['低い場所','Low on the shore','ひくい ばしょ']],answer:0,note:['波から離れた高い光は、遠くから見つけやすい。','A high light above the waves is easier to spot at a distance.','なみから はなれた たかい あかりは とおくから みつけやすい。']}),
  marker('moon-pool','tidePool',10,5,9,5,{name:['月映りの潮だまり','Moon-reflecting tide pool','つきうつりの しおだまり'],prompt:['岩のくぼみに海水が残りやすいのは？','When is seawater most likely to be left in a rock pool?','いわの くぼみに うみのみずが のこるのは？'],options:[['海が深くなるとき','When the tide is rising','しおが みちる とき'],['潮が引いたあと','After the tide goes out','しおが ひいた あと']],answer:1,note:['潮が引いても残る海水を、潮だまりと呼ぶ。','A tide pool keeps a pocket of seawater after the tide goes out.','しおが ひいても のこる うみのみずが しおだまり。']}),
 ],
} as const satisfies Partial<Record<VoyageDestination,readonly VoyageLandmark[]>>;

const list=Object.values(landmarks).flatMap(pair=>[...pair]);
const lookup=new Map(list.map(m=>[m.id,m]));
const indexed:Partial<Record<VoyageDestination,readonly VoyageLandmark[]>>=landmarks;
export const voyageLandmarkLabel=(id:string,lang:0|1|2)=>lookup.get(id)?.name[lang];
export const designatedLandmarks=(id:VoyageDestination):readonly VoyageLandmark[]=>indexed[id]??[];
export function parseVoyageFieldNotes(value:unknown):readonly string[]{
 if(!Array.isArray(value))return [];
 const wanted=new Set(value.slice(0,64).filter((v):v is string=>typeof v==='string'));
 return list.filter(mark=>wanted.has(mark.id)).map(mark=>mark.id);
}
