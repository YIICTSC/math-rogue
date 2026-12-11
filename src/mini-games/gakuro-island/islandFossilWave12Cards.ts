import type {FossilWaveTwelveId} from './fossilCatalog';
type Label=readonly [string,string,string];
export const FOSSIL_WAVE12_OBSERVATIONS={
 'fossil-chiton-valves':[
  ['背中に前から後ろへ並ぶ八枚の殻','Eight shell plates in a row along the back','せなかに ならんだ 8まいの から'],
  ['ヒザラガイの仲間の殻です。一枚の大きな殻ではなく、小さな殻が列になっています。前から後ろへ数えてみよう。','This shows the shell of a chiton. It has a row of small plates rather than one broad shell. Count them from front to back.','ヒザラガイの なかまの からだよ。ちいさな からが いちれつに ならんでいるよ。まえから かぞえよう。']],
 'fossil-horseshoe-crab':[
  ['馬のひづめのような前の殻と長い尾','A horseshoe-shaped front shield with a long tail','うまの ひづめの ような まえの からと ながい お'],
  ['メソリムルスという絶滅したカブトガニの仲間がモデルです。前の丸い殻、後ろの小さい殻、細い尾を順に見よう。','This models Mesolimulus, an extinct relative of horseshoe crabs. Follow the rounded front shield to the smaller rear body and slender tail.','メソリムルスという むかしの カブトガニの なかまだよ。まえの から、うしろの から、ほそい おを じゅんに みよう。']],
 'fossil-leaf-mine':[
  ['葉の中で曲がりながらだんだん広がる筋','A winding trail that gradually widens inside a leaf','はの なかで まがりながら ひろがる すじ'],
  ['葉の中を食べながら進んだ虫の跡が残ることがあります。葉脈とは違う曲がった筋を細い方からたどろう。','A feeding insect can leave a tunnel inside a leaf. Find the winding line that is not a leaf vein and follow it from the narrow end.','むしが はの なかを たべて すすんだ あとだよ。はの すじと ちがう まがった みちを ほそい ほうから たどろう。']],
 'fossil-edrioasteroid':[
  ['丸い板の中で、中央から広がる五本の溝','Five grooves radiating across a round tiled disc','まるい いたの まんなかから ひろがる 5ほんの みぞ'],
  ['エドリオアステロイドは岩などに付いていた海の動物です。ヒトデの腕とは違い、五本の溝は円盤の内側に収まります。','Edrioasteroids were marine animals that attached to solid surfaces. Unlike a starfish’s arms, the five food grooves stay inside the disc.','うみの いわなどに ついて くらした どうぶつだよ。ヒトデの うでと ちがい、5ほんの みぞは まるの なかに あるよ。']],
 'fossil-scolecodont':[
  ['小さな突起が並ぶ、左右のあご','Left and right jaws with rows of small projections','ちいさな でっぱりが ならぶ ひだりと みぎの あご'],
  ['スコレコドントは海にすむゴカイの仲間の硬いあごです。模型は拡大してあり、細かい突起を横から観察できます。','Scolecodonts are hard jaw parts from marine worms. This enlarged model lets you see the little projections from the side.','うみに すむ ゴカイの なかまの、かたい あごだよ。おおきく した もけいを よこから みて、でっぱりを さがそう。']],
 'fossil-charophyte-gyrogonite':[
  ['丸い粒の表面を巻く、らせんの筋','Spiral ridges winding around a rounded grain','まるい つぶの まわりを まく らせんの すじ'],
  ['シャジクモ類という水中の藻の、生殖にかかわる小さな部分の化石を拡大した模型です。貝殻ではありません。筋を下から上までたどろう。','This is an enlarged calcified reproductive structure of an aquatic alga called a charophyte, not a shell. Trace a ridge upward around it.','みずの なかの もで、なかまを ふやす はたらきを する ぶぶんだよ。かいの からでは ないよ。すじを したから うえへ たどろう。']],
} as const satisfies Record<FossilWaveTwelveId,readonly [Label,Label]>;
