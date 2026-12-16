import type {SeaWave10Id} from './seaCatalog';
type Label=readonly [ja:string,en:string,hi:string];
export const SEA_WAVE10_OBSERVATIONS={
 islandCowrie:[
  ['丸い殻の背と、歯のような列がある細い口','A rounded shell with a narrow, toothed opening','まるい せなかと、はの ような ならびが ある ほそい くち'],
  ['上では丸い殻を、横では口に沿う小さな粒の列を探そう。','Compare the rounded shell from above with the row of little ridges beside the opening.','うえでは まるい からを、よこでは くちに そった つぶを さがそう。'],
 ],
 islandPeanutWorm:[
  ['丸い太い部分と、先に出た細い部分','A rounded trunk and a slender extension','まるく ふとい ところと、さきに でた ほそい ところ'],
  ['横から見て、体の太さが変わるところと先の小さな突起を見つけよう。','Look from the side for the change in thickness and the tiny shapes around the tip.','よこから、ふとさが かわる ところと、さきの ちいさな でっぱりを さがそう。'],
 ],
 islandSlipperLobster:[
  ['頭の前の平たい二枚と、横から出る細い脚','Two flat front plates and thin legs at the sides','あたまの まえの たいらな にまいと、よこの ほそい あし'],
  ['上から見て、頭の平たい部分の幅と脚の細さを比べよう。','Look from above and compare the broad plates at the head with the thin walking legs.','うえから みて、あたまの たいらな ところと、あしの ほそさを くらべよう。'],
 ],
 islandSeaFirefly:[
  ['豆のような左右の殻と、前に伸びる細い触角','Bean-shaped shell halves and slender front antennae','まめの ような からと、まえに のびた ほそい しょっかく'],
  ['模型を回して、殻が合わさる線と前から出る細い形を見分けよう。','Turn the model to distinguish the shell seam from the slender antennae at the front.','もけいを まわして、からが あわさる せんと、まえに でる ほそい かたちを みわけよう。'],
 ],
 islandWakame:[
  ['葉のような幅広い形と、中央を通る太いすじ','Broad wavy blades with a rib down the middle','はの ような はばの ひろい かたちと、まんなかの ふとい すじ'],
  ['平たい面から見ると波打つ縁が見えるよ。真ん中のすじを根元までたどろう。','Look toward the broad surface for wavy edges, then trace a central rib down to the base.','ひろい めんから なみうつ ふちを みて、まんなかの すじを ねもとまで たどろう。'],
 ],
 islandEelgrass:[
  ['根元から分かれる細い帯と、小さな種の形','Narrow ribbon-like leaves and small seed shapes','ねもとから わかれる ほそい おびと、ちいさな たねの かたち'],
  ['横から、一本の長い帯と小さな粒が並んだ枝を探して見比べよう。','Find a long ribbon-like leaf and the stem with small seed shapes, then compare them from the side.','よこから、ほそながい はと、つぶが ならぶ えだを さがして くらべよう。'],
 ],
 islandNautilus:[
  ['丸い殻の渦巻きと、口から伸びる細い触手','A coiled shell and thin tentacles extending from its opening','まるい からの うずまきと、くちから のびる ほそい しょくしゅ'],
  ['殻のしま模様をたどり、殻の口の向きと細い触手が伸びる向きを比べよう。','Follow the shell stripes, then compare the direction of the opening with the thin tentacles.','からの しまもようを たどり、からの くちと、しょくしゅが のびる むきを くらべよう。'],
 ],
 islandBrittleStar:[
  ['小さな丸い中心と、細長く曲がった五本の腕','A small round disc and five long, narrow arms','ちいさな まるい まんなかと、ほそながい ごほんの うで'],
  ['上から中心の輪郭を探してから、細くなっていく腕を一本ずつたどろう。','Find the outline of the central disc from above and trace each of the arms as it narrows.','うえから まんなかの まるい かたちを さがし、ほそくなる うでを いっぽんずつ たどろう。'],
 ],
} as const satisfies Record<SeaWave10Id,readonly [Label,Label]>;
