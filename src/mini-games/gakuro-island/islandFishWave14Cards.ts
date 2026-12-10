import type {Wave14FishId} from './fishCatalog';
type Text=readonly [string,string,string];
export const FISH_WAVE14_OBSERVATIONS={
 islandGlassCatfish:[
  ['透ける体を通して背骨の筋が見えます。','Look through the translucent body for the spine.','すける からだの なかに せぼねが みえるよ。'],
  ['口に長いひげがあり、背びれは目立ちません。','Long whiskers stand out; the dorsal fin is inconspicuous.','ながい ひげが あり、せびれは めだたないよ。']],
 islandRainbowShiner:[
  ['細長い体の中央に色の帯があります。','A colored stripe crosses the slim body.','ほそながい からだに いろの おびが あるよ。'],
  ['繁殖期には色が特にはっきりすることがあります。','Its colors can become particularly bright in the breeding season.','たまごを うむ きせつには、いろが はっきりするよ。']],
 islandKuhliLoach:[
  ['細長い体に暗い帯が並びます。','Dark saddles cross its slender body.','ほそながい からだに くらい もようが ならぶよ。'],
  ['水底近くの狭いすき間に身を隠します。','It hides low in narrow gaps near the bottom.','みずの そこに ある せまい すきまに かくれるよ。']],
 islandParadiseFish:[
  ['尾びれの上下が長く伸びます。','The upper and lower tips of the tail extend into long points.','おびれの うえと したが ながく のびるよ。'],
  ['水面近くで空気を吸える魚です。','It can come up to the surface to breathe air.','みずの うえで くうきを すえる さかなだよ。']],
 islandArcherfish:[
  ['口から水を飛ばして、水面より上の虫を落とします。','It can shoot a jet of water at insects above the surface.','くちから みずを とばして、みずの うえの むしを おとすよ。'],
  ['上を向いた口と、背中からの太い帯が目印です。','Look for the upturned mouth and dark bands from the back.','うえむきの くちと、せなかから のびる ふとい おびが めじるし。']],
 islandGreenPuffer:[
  ['丸い体の背中に丸い点模様が散らばります。','Round spots speckle the back of its plump body.','まるい からだの せなかに、まるい てんが あるよ。'],
  ['海水と淡水が混ざる場所にも暮らします。','It can live in water where fresh and salt water mix.','うみの みずと かわの みずが まざる ところにも すむよ。']],
 islandPearlspot:[
  ['幅のある体に、うろこの明るい点が見えます。','Pale scale spots show on the deep, oval body.','はばの ある からだに、うろこの あかるい てんが あるよ。'],
  ['河口のように塩分が変わる水域にもいます。','It also occurs in estuaries where salinity varies.','かこうの ような、しおの こさが かわる ところにも いるよ。']],
 islandSilverScat:[
  ['角ばった体の上にとげのある背びれを立てます。','Spines rise from the angular body.','かくばった からだに、とげの ある せびれが あるよ。'],
  ['成長とともに体の斑点が目立たなくなることがあります。','The spots may become less prominent as the fish grows.','おおきくなると、てんが めだたなく なる ことが あるよ。']],
} as const satisfies Record<Wave14FishId,readonly [Text,Text]>;
