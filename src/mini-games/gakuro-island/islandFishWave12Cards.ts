import type {Wave12FishId} from './fishCatalog';

type Text=readonly [string,string,string];
export const FISH_WAVE12_OBSERVATIONS={
 islandJapaneseDace:[['細い胴を縦ではなく横に走る赤い筋','Reddish lines running lengthwise along a slim body','ほそい どうを よこに はしる あかい すじ'],['横から、頭と尾を結ぶ向きに赤い筋をたどろう。','From the side, trace the reddish lines in the direction from head to tail.','よこから あたまと おを むすぶ むきに、あかい すじを たどろう。']],
 islandHuchen:[['大きな口と胴の上側に散る小さな斑点','A large mouth and small spots across the upper body','おおきな くちと、どうの うえがわの ちいさな てん'],['口がどこまで伸びるか、横から目の位置と比べよう。','Look from the side and compare the reach of the mouth with the position of the eye.','よこから、くちが どこまで のびるか めの ばしょと くらべよう。']],
 islandSpottedGar:[['細長い口と後ろ寄りの背びれ','An elongated snout and a rear-set dorsal fin','ほそながい くちと うしろよりの せびれ'],['上から口の細さを見て、横から背びれがどこにあるか探そう。','Check the narrow snout from above, then find the rear-set fin from the side.','うえから くちの ほそさを みて、よこから せびれを さがそう。']],
 islandMarbledHatchet:[['斧の刃のように下へ張り出す胸と腹','A deep underside shaped like the blade of a hatchet','おのの はの ように したへ はりだす むねと おなか'],['横から腹の輪郭をなぞり、平らに近い背中と比べよう。','Trace the belly from the side and compare it with the nearly flat back.','よこから おなかの かたちを なぞり、たいらに ちかい せなかと くらべよう。']],
 islandCleanerWrasse:[['目から尾の近くまで続く暗い帯','A dark stripe running from the eye toward the tail','めから おの ちかくまで つづく くらい おび'],['横から暗い帯を探し、その上を走る明るい青の筋と比べよう。','Find the dark stripe and compare it with the lighter blue line above it.','よこから くらい おびを さがし、うえの あかるい あおい すじと くらべよう。']],
 islandAmberjack:[['体に沿う黄味の帯と目のあたりを通る斜めの筋','A yellowish flank stripe and a slanted mark across the eye','からだに そった きいろの おびと、めを よこぎる ななめの すじ'],['横から二つの帯を見つけ、どちらが尾のほうまで続くか比べよう。','From the side, find both stripes and compare which reaches farther toward the tail.','よこから ふたつの おびを さがし、どちらが おまで つづくか くらべよう。']],
 islandMandarinfish:[['胴を曲がりながら走る模様と、前の高い背びれ','Wavy body markings and a tall front dorsal fin','どうを まがりながら はしる もようと まえの たかい せびれ'],['上と横から模様の向きを見て、背びれの高いところも探そう。','Compare the wavy markings from above and from the side, and find the tall dorsal fin.','うえと よこから もようを みて、たかい せびれも さがそう。']],
 islandWolffish:[['大きな頭と口元の丈夫そうな歯','A large head and sturdy-looking teeth near the front of the mouth','おおきな あたまと くちもとの じょうぶそうな は'],['正面と横から、丸い頭と口の前の歯がどのあたりにあるか見よう。','From the front and side, find the rounded head and the teeth at the front of the mouth.','まえと よこから、まるい あたまと くちの まえの はを みよう。']],
} as const satisfies Record<Wave12FishId,readonly [Text,Text]>;
