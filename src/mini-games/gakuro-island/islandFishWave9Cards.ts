import type {Wave9FishId} from './fishCatalog';

type Text=readonly [string,string,string];
export const FISH_WAVE9_OBSERVATIONS={
 islandRainbowTrout:[['横に走るうす赤い帯','A pink stripe along the flank','よこに はしる うすあかい おび'],['横から、うす赤い帯より上に黒い点があるか探そう。','Look for dark spots above the pink side stripe.','よこから、うすあかい おびより うえの くろい てんを さがそう。']],
 islandArowana:[['上を向いた口と、あごの二本のひげ','An upturned mouth and two chin barbels','うえを むいた くちと あごの にほんの ひげ'],['正面に回ってひげを数え、横から口が向く方向を確かめよう。','Count the barbels from the front, then check which way the mouth points from the side.','まえから ひげを かぞえ、よこから くちが どちらを むくか みよう。']],
 islandAngelfish:[['胴から上下に伸びる長いひれ','Long fins extending above and below the body','どうから うえと したに のびる ながい ひれ'],['模型を回し、横から見た体の高さと正面から見た体の薄さを比べよう。','Rotate the model and compare its height from the side with its narrow body from the front.','もけいを まわし、よこの たかさと まえから みた うすさを くらべよう。']],
 islandPuffer:[['丸い体と目の近くの小さな口','A rounded body and a small mouth close to the eyes','まるい からだと めの ちかくの ちいさな くち'],['横から丸い輪郭をなぞって、口から尾びれまでの長さを見よう。','Trace the rounded outline and look at the distance from mouth to tail.','よこから まるい かたちを なぞり、くちから おびれまでを みよう。']],
 islandHammerhead:[['横に広がる頭と両端の目','A wide head with eyes near either end','よこに ひろがる あたまと りょうはしの め'],['上から、左右の目の間と胴の幅を比べよう。','From above, compare the distance between the eyes with the width of the body.','うえから、めと めの あいだと どうの はばを くらべよう。']],
 islandMoray:[['長く曲がった体と、背に続くひれ','A long curved body with a continuous dorsal fin','ながく まがった からだと せに つづく ひれ'],['頭から尾の方へ背の線をたどり、ひれが続く場所を見よう。','Trace the back from the head toward the tail to find the continuous fin.','あたまから おへ せの せんを たどって、ひれが つづく ところを みよう。']],
 islandSnipefish:[['管のような口と後ろへ伸びる背のとげ','A tube-shaped snout and a backward-pointing dorsal spine','くだのような くちと うしろに のびる せの とげ'],['口先と背のとげが、それぞれどちらを向いているか比べよう。','Compare where the tubular snout and long dorsal spine point.','くちさきと せの とげが、どちらを むくか くらべよう。']],
 islandGoatfish:[['下あごから下に伸びる二本のひげ','Two barbels hanging from the chin','したあごから したに のびる にほんの ひげ'],['正面でひげを数え、横からは胴の後ろにある淡い模様を探そう。','Count the barbels from the front, then find the pale mark on the rear of the body from the side.','まえから ひげを かぞえ、よこから うしろの うすい もようを さがそう。']],
} as const satisfies Record<Wave9FishId,readonly [Text,Text]>;
