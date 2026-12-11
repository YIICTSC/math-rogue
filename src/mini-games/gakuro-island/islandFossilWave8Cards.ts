import type {FossilWaveEightId} from './fossilCatalog';

type Label=readonly [string,string,string];
export const FOSSIL_WAVE8_OBSERVATIONS={
 'fossil-stromatolite':[
  ['波打ちながら重なる層','Layers that curve and stack','なみうちながら かさなる そう'],
  ['横から層を一つ選び、端から端まで高さの変化をたどろう。','Choose a layer in the side view and trace how its height changes from edge to edge.','よこから そうを ひとつ えらび、はしから はしまで たかさを たどろう。']],
 'fossil-scale-tree-bark':[
  ['うろこのように並ぶ葉の跡','Scale-like rows of leaf scars','うろこの ように ならぶ はの あと'],
  ['上から、ひし形の列が隣の列からどれくらいずれているか比べよう。','From above, compare the offset between the neighboring rows of diamond-like marks.','うえから、ひしがたの れつが となりと どれくらい ずれているか くらべよう。']],
 'fossil-coprolite':[
  ['割れた面に混じる小さな粒','Small inclusions in the broken face','われた めんに まじる ちいさな つぶ'],
  ['模型の割れ口と、反対側のなめらかな外側を見比べよう。この模型だけでは、どの動物のふんかは分からないよ。','Compare the broken end on the model with the smoother outer surface. The model does not identify the animal that left it.','もけいの われくちと、はんたいがわの なめらかな そとがわを くらべよう。どの どうぶつの ふんかは、これだけでは わからないよ。']],
 'fossil-conodont':[
  ['くしのように並ぶ歯状の突起','Comb-like tooth-shaped projections','くしの ように ならぶ はの かたち'],
  ['これは小さな化石の拡大模型です。横から、一番高い突起と両端の突起を比べよう。','This is an enlarged model of a tiny fossil. From the side, compare the tallest point with the points at either end.','ちいさな かせきを おおきく した もけいだよ。よこから、いちばん たかい ところと はしを くらべよう。']],
 'fossil-blastoid':[
  ['つぼみ形を囲む五つのすじ','Five seams around a bud-shaped body','つぼみの かたちを かこむ いつつの すじ'],
  ['上からすじの数を数え、横からつぼみのどこが一番ふくらんでいるか見よう。','Count the seams from above, then find the widest part of the bud in the side view.','うえから すじを かぞえ、よこから つぼみの いちばん ふくらんだ ばしょを さがそう。']],
 'fossil-feather-imprint':[
  ['軸から斜めに伸びる細い線','Fine lines branching diagonally off a shaft','じくから ななめに のびる ほそい せん'],
  ['根元から軸をたどり、左右で線が伸びる長さの違いを見よう。','Trace the shaft from the base and compare the length of the lines spreading to either side.','ねもとから じくを たどり、ひだりと みぎで せんの ながさが どう ちがうか みよう。']],
} as const satisfies Record<FossilWaveEightId,readonly [Label,Label]>;
