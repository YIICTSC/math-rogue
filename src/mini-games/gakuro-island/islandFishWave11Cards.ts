import type {Wave11FishId} from './fishCatalog';

type Text=readonly [string,string,string];
export const FISH_WAVE11_OBSERVATIONS={
 islandRanchu:[['背びれのない丸い背中と、分かれた尾びれ','A rounded back without a dorsal fin, and a divided tail','せびれの ない まるい せなかと、わかれた おびれ'],['横から背中をたどって、上から尾びれの開き方を見よう。','Trace the back from the side, then look down at the spreading tail.','よこから せなかを たどり、うえから おびれの ひろがりを みよう。']],
 islandPumpkinseed:[['えらのふたの黒い模様と赤いふち','A dark mark with a reddish edge near the gill cover','えらの ふたの くろい もようと あかい ふち'],['横から黒い模様を見つけ、体の小さな青い斑点と見比べよう。','Find the dark gill-cover mark and compare it with the little bluish spots on the body.','よこから くろい もようを みつけ、からだの あおい てんと くらべよう。']],
 islandBetta:[['扇のように大きく開く尾びれ','A large tail fin that spreads like a fan','おうぎの ように おおきく ひらく おびれ'],['胴の高さと開いた尾びれの高さを横から見比べよう。','From the side, compare the height of the body with the spread of the tail.','よこから、どうと ひらいた おびれの たかさを くらべよう。']],
 islandBristlenose:[['平たい頭の上に並ぶ小さな突起','Small bristles standing on top of the flattened head','ひらたい あたまの うえに ならぶ ちいさな とっき'],['上から見て、突起の列と左右に広がる胸びれを探そう。','Look from above for the bristles and the fins spreading to either side.','うえから、とっきと りょうがわの むなびれを さがそう。']],
 islandGhostKnife:[['胴の下に長く続くひれと尾の白い帯','A long fin along the underside and pale bands on the tail','どうの したに ながく つづく ひれと おの しろい おび'],['横から、胴の下のひれと尾の帯がどこで分かれているか見よう。','From the side, see where the long lower fin ends and the tail bands begin.','よこから、したの ひれと おの おびが どこで わかれるか みよう。']],
 islandPearlGourami:[['体に並ぶ淡い斑点と糸のような腹びれ','Pale spots and slender, threadlike pelvic fins','からだの うすい てんと いとの ような はらびれ'],['横から点の列を探し、その下に伸びるひれも見つけよう。','Look for the rows of spots and the two slim fins extending below them.','よこから てんの れつと、その したに のびる ひれを さがそう。']],
 islandReedfish:[['細長い胴の背に分かれて並ぶ小さなひれ','Small separate finlets along the back of a long body','ほそながい どうの せに わかれて ならぶ ちいさな ひれ'],['横から、尾へ続く小さなひれを順にたどろう。','From the side, trace the row of small fins towards the tail.','よこから、おへ つづく ちいさな ひれを じゅんに たどろう。']],
 islandArapaima:[['長い胴の後ろに集まる背びれと尻びれ','Dorsal and anal fins grouped near the rear of the long body','ながい どうの うしろに あつまる せびれと しりびれ'],['横から、背と腹の二つのひれが頭と尾のどちらに近いか見よう。','From the side, find whether the dorsal and anal fins sit closer to the head or tail.','よこから、せと はらの ひれが あたまと おの どちらに ちかいか みよう。']],
} as const satisfies Record<Wave11FishId,readonly [Text,Text]>;
