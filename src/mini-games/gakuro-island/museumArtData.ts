export const ART_IDS=['ribbon','window','orchard','district'] as const;
export type IslandArt=typeof ART_IDS[number];
type Copy=readonly[string,string,string];
export const ISLAND_ART:Record<IslandArt,{title:Copy;medium:Copy;observe:Copy;tones:readonly[string,string,string]}> = {
 ribbon:{title:['橋の両側','Both Sides of the Bridge','はしの りょうがわ'],medium:['切り絵風・島の原画','Papercut study · Island original','きりえふう・しまの げんが'],observe:['川と橋の線はどこで交わっていますか。手前と奥の色も見比べてみよう。','Find where the river and bridge cross. Compare the colors near and far.','かわと はしが まじわる ところは どこ？ てまえと おくの いろも くらべてね。'],tones:['#7aab94','#407191','#f5d49b']},
 window:{title:['夜の窓と三つの光','A Window and Three Lights','よるの まどと みっつの ひかり'],medium:['図形絵・島の原画','Geometric study · Island original','ずけいえ・しまの げんが'],observe:['明るい点と暗い背景で、先に目につく場所はどこかな。','Which spot do you notice first against the dark background?','くらい はいけいで、さいしょに めに つく ところは どこかな。'],tones:['#263755','#686096','#eed89c']},
 orchard:{title:['果樹園の色見本','Orchard Color Notes','かじゅえんの いろみほん'],medium:['版画風・島の原画','Print study · Island original','はんがふう・しまの げんが'],observe:['似た形を繰り返しながら一部の色を変えると、どんな感じがするかな。','How does changing one color in a repeated shape change the picture?','おなじ かたちを くりかえして、いろを ひとつ かえると どう みえるかな。'],tones:['#e0a26f','#426851','#d66d62']},
 district:{title:['ひらいた東の道','The New Road East','ひらいた ひがしの みち'],medium:['地図絵・島の原画','Map illustration · Island original','ちずえ・しまの げんが'],observe:['道の向きと建物の並びを、実際の島の地図と比べてみよう。これは地図そのものではなく風景の絵です。','Compare the routes and buildings with the island map. This is an illustration, not the map itself.','みちと たてものを しまの ちずと くらべよう。これは ちずでは なく、ふうけいの えだよ。'],tones:['#42928d','#d69063','#b4d5b0']},
};
export type MuseumArt=Readonly<{version:1;mounted:readonly IslandArt[];studied:readonly IslandArt[]}>;
export const isIslandArt=(id:unknown):id is IslandArt=>ART_IDS.some(x=>x===id);
export function parseMuseumArt(raw:unknown):MuseumArt|undefined{
 if(!raw||Array.isArray(raw)||typeof raw!=='object')return;
 const x=raw as Partial<MuseumArt>;
 if(x.version!==1||!Array.isArray(x.mounted)||!x.mounted.length||x.mounted.length>ART_IDS.length||
  !Array.isArray(x.studied)||x.studied.length>x.mounted.length||!x.mounted.every(isIslandArt)||!x.studied.every(isIslandArt)||
  new Set(x.mounted).size!==x.mounted.length||new Set(x.studied).size!==x.studied.length||
  !x.studied.every(id=>x.mounted!.includes(id)))return;
 return {version:1,mounted:ART_IDS.filter(id=>x.mounted!.includes(id)),studied:ART_IDS.filter(id=>x.studied!.includes(id))};
}
export const sameMuseumArt=(a:MuseumArt|undefined,b:MuseumArt|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
