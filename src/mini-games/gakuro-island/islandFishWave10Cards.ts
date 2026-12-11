import type {Wave10FishId} from './fishCatalog';
type Text=readonly [string,string,string];
export const FISH_WAVE10_OBSERVATIONS={
 islandDiscus:[['横から見ると円盤のように丸い胴','A round, disc-shaped body seen from the side','よこから みると えんばんの ように まるい どう'],['横から高さを見て、正面から見た胴の薄さと比べよう。','Compare the tall side view with the narrow body seen from the front.','よこからの たかさと まえからの どうの うすさを くらべよう。']],
 islandAfricanButterfly:[['水面に沿うように広がる大きな胸びれ','Large pectoral fins spreading out near the water surface','すいめんに そって ひろがる おおきな むなびれ'],['上から、胴の両側にひろがる胸びれを探そう。','From above, find the wide pectoral fins on either side of the body.','うえから、どうの りょうがわに ひろがる むなびれを さがそう。']],
 islandPaddlefish:[['先が平たい、へらのような長い吻','A long, flat, paddle-shaped snout','さきが ひらたい へらの ような ながい はなさき'],['上から形を見て、口の位置とへらの先の違いを見つけよう。','Look from above and distinguish the mouth from the end of the paddle.','うえから みて、くちと へらの さきを くべつしよう。']],
 islandElephantnose:[['あごの下から伸びる鼻のような突起','A trunk-like projection below the mouth','あごの したから のびる はなの ような とっき'],['横から、目と口の下の細い突起がどこにあるか比べよう。','From the side, compare the eye with the slender projection below the mouth.','よこから、めと くちの したに ある ほそい とっきの ばしょを くらべよう。']],
 islandClownfish:[['胴を横切る三つの白い帯','Three white bands across the body','どうを よこぎる みっつの しろい おび'],['横から頭の後ろ、胴の中央、尾の付け根の帯を数えよう。','Count the bands behind the head, across the middle, and at the base of the tail.','よこから、あたまの うしろ、どうの まんなか、おの つけねの おびを かぞえよう。']],
 islandMudskipper:[['頭の上にある二つの目と、体を支える胸びれ','Two high-set eyes and supportive pectoral fins','あたまの うえに ある ふたつの めと、からだを ささえる むなびれ'],['正面から、目と胸びれがそれぞれ胴のどの高さにあるか見よう。','Look from the front and compare the height of the eyes with the pectoral fins.','まえから、めと むなびれの たかさを くらべよう。']],
 islandSandLance:[['細長い胴と背中を長く走るひれ','A narrow body and a long dorsal fin','ほそながい どうと せなかを ながく はしる ひれ'],['横向きで、背びれが頭の後ろからどこまで続くか見よう。','From the side, trace how far the dorsal fin extends along the back.','よこから、せびれが どこまで つづくか みよう。']],
 islandBlueTang:[['尾に近い細い付け根と、そのそばの突起','A narrow tail base and a small spine beside it','おに ちかい ほそい つけねと、その そばの とっき'],['横から広い胴と細い尾の付け根を比べ、小さな突起を探そう。','Compare the broad body with the narrow tail base and look for the little spine.','よこから おおきな どうと ほそい おの つけねを くらべ、とっきを さがそう。']],
} as const satisfies Record<Wave10FishId,readonly [Text,Text]>;
