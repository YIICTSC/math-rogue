import type {FossilWaveNineId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE9_OBSERVATIONS={
 'fossil-brittle-star':[
  ['小さい円盤から伸びる細長い腕','Long, slender arms around a small disc','ちいさい えんばんから のびる ほそながい うで'],
  ['上から中心を見つけ、腕を一本ずつたどって数えよう。','Find the disc from above, then follow and count each arm.','うえから まんなかを みつけ、うでを いっぽんずつ たどって かぞえよう。']],
 'fossil-fish-otolith':[
  ['丸みのある形の中央に走る溝','A groove across a rounded shape','まるみの ある かたちの まんなかに はしる みぞ'],
  ['魚の耳の中にあった小さな耳石を拡大した模型です。上から、溝と外側の曲がり方を比べよう。','This enlarged model shows a small stone from inside a fish’s ear. Compare the curve of the central groove with the outer edge.','さかなの みみの なかに あった ちいさな じせきを おおきく したよ。みぞの まがりかたと そとの ふちを くらべよう。']],
 'fossil-foraminifer':[
  ['大きさの違う丸い部屋の集まり','A cluster of round chambers of different sizes','おおきさの ちがう まるい へやの あつまり'],
  ['小さな殻の拡大模型です。回しながら、丸い部分と小さな穴の位置を探そう。','This is an enlarged model of a tiny shell. Turn it to find the rounded chambers and small opening.','ちいさな からを おおきく した もけいだよ。もけいを まわして、まるい へやと ちいさな あなを さがそう。']],
 'fossil-horsetail-node':[
  ['節のある茎と節からのびる細い跡','A jointed stem with fine marks extending from each joint','ふしの ある くきと ふしから のびる ほそい あと'],
  ['模型で節を一つずつたどり、縦の筋と横に伸びる跡を見分けよう。','Follow the joints along the model and distinguish the lengthwise ridges from the marks that branch sideways.','もけいで ふしを ひとつずつ たどり、たての すじと よこに のびる あとを みわけよう。']],
 'fossil-ant-amber':[
  ['透ける琥珀の中に見えるアリ','An ant visible inside translucent amber','すける こはくの なかに みえる アリ'],
  ['琥珀は木の樹脂が固まってできたものです。模型を回して、中のアリの脚と触角を見分けよう。','Amber forms from hardened tree resin. Turn the model and distinguish the ant’s legs and antennae.','こはくは きの じゅしが かたまって できたよ。もけいを まわして、アリの あしと しょっかくを みわけよう。']],
 'fossil-osteoderm':[
  ['平たい骨の真ん中から盛り上がるすじ','A raised ridge down the middle of a flat bone','ひらたい ほねの まんなかから もりあがる すじ'],
  ['これは皮膚にあった板状の骨の模型。横と上から、中央の高さと周りの小さなくぼみを見比べよう。','This models a plate of bone that formed in skin. Compare the raised center with the small pits around it.','ひふに あった いたの ような ほねの もけいだよ。まんなかの たかさと まわりの ちいさな くぼみを くらべよう。']],
} as const satisfies Record<FossilWaveNineId,readonly [Label,Label]>;
