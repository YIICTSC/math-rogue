import type {FossilWaveTenId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE10_OBSERVATIONS={
 'fossil-graptolite':[
  ['のこぎりの歯に似た暗い筋','Dark marks shaped like saw teeth','のこぎりの はに にた くらい すじ'],
  ['小さな動物が集まって暮らした跡です。枝をたどって、小さな歯のような形がどちらを向くか見てみよう。','This mark came from a colony of tiny animals. Follow each branch and see which way its little teeth point.','ちいさな どうぶつが あつまって くらした あとだよ。えだを たどって、のこぎりの はの むきを みよう。']],
 'fossil-scaphopod':[
  ['曲がった筒の両端に小さな穴','Open ends on a curved tube','まがった つつの りょうはしに あな'],
  ['ツノガイは貝の仲間です。模型を回して、細い側と太い側の両方に口が開くことを確かめよう。','A tusk shell is a mollusk. Turn the model to compare the openings at the narrow and broad ends.','ツノガイは かいの なかまだよ。もけいを まわして、ほそい ほうと ふとい ほうの あなを くらべよう。']],
 'fossil-horn-coral':[
  ['角の形と、くぼみから放射状に伸びる筋','A horn-shaped cup with ridges radiating outward','つのの かたちと、くぼみから ひろがる すじ'],
  ['これは群体ではなく、単独で成長したサンゴの模型です。横から角の形、上から杯の中の筋を見てみよう。','This models a solitary coral rather than a colony. Look for the horn from the side and the ridges inside the cup from above.','たくさん あつまらず、ひとつで そだった サンゴだよ。よこから つのを、うえから くぼみの すじを みよう。']],
 'fossil-maple-samara':[
  ['種を包むふくらみと、片側に伸びる薄い翼','A swollen seed case with one thin wing','たねを つつむ ふくらみと、かたほうの うすい つばさ'],
  ['カエデの実は翼で風に運ばれます。ふくらんだところを探し、翼の細い筋がどこから伸びるか見よう。','A maple fruit uses its wing to travel in the wind. Find the seed case and follow the fine veins in the wing.','カエデの みは つばさで かぜに のるよ。ふくらみを みつけ、つばさの ほそい すじを たどろう。']],
 'fossil-beetle-elytra':[
  ['丸みを帯びた硬い羽が二枚','Two rounded, hard wing covers','まるみの ある かたい はねが 2まい'],
  ['甲虫の体全体ではなく、柔らかい後ろ羽を守る前羽が残った模型です。二枚の縦筋を見比べよう。','These are beetle wing covers that protected the softer flight wings, not the whole insect. Compare their lengthwise grooves.','むしの からだ ぜんぶでは ないよ。やわらかい はねを まもる かたい はねの たての すじを くらべよう。']],
 'fossil-arthropod-trackway':[
  ['小さな足跡が二列に続く跡','Two rows of repeated small footprints','ちいさな あしあとが 2れつに つづく あと'],
  ['体ではなく歩いた跡が固まった生痕化石です。左右の列を数え、跡のずれから歩き方を想像してみよう。','This trace fossil records walking rather than a body. Count the prints in each row and use their offsets to imagine the steps.','からだでは なく、あるいた あとが のこった かせきだよ。ひだりと みぎを かぞえて、どう あるいたか そうぞうしよう。']],
} as const satisfies Record<FossilWaveTenId,readonly [Label,Label]>;
