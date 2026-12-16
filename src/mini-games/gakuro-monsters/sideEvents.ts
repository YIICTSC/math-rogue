import type {Region} from './biology'

type Text = readonly [ja:string,en:string]
type Tile = Readonly<{x:number;y:number}>
type EventKind = 'observe'|'care'|'pattern'
type Event = {
  readonly id:string
  readonly region:Region
  readonly kind:EventKind
  readonly annex:0|1|2
  readonly point:Tile
  readonly title:Text
  readonly story:Text
  readonly actions:readonly Text[]
  readonly note:Text
  readonly expected:readonly number[]
}
type EventData = readonly [id:string,x:number,y:number,title:Text,story:Text,actions:readonly Text[],note:Text,expected?:readonly number[]]
const catalog = {
 school:[
  ['window-tracks',4,6,['窓辺の足あと','Tracks by the Window'],['朝の窓辺に三つ指の足あと。水たまりを避けて、鉢の陰に続いている。どこから眺めれば足あとを残せる？','Three-toed prints lead from the window to the shadow of a planter, skirting the puddle. Where can you look without erasing them?'],[['水たまりを横切る','Cross the puddle'],['通路の端から見る','Watch from the path'],['足あとをなぞる','Trace the prints']],['通路から数えた足あと。最も小さな跡は大きな跡のすぐ横にあった。','From the path you count the prints. The smallest ones run right beside the largest.'],[1]],
  ['lost-labels',10,6,['名札のなくした花壇','The Unlabelled Planters'],['園芸当番が育てた花壇。強風で名札と水差しが転がっている。','The garden club’s planters weathered a gust. Labels and a watering can have rolled loose.'],[['名札を鉢に戻す','Return the labels'],['水差しを棚に置く','Shelve the watering can']],['どちらも元どおり。園芸当番の「ありがとう」が名札の裏に。','Both are tidy again. A thank-you from the gardeners is written on a label.']],
  ['evening-chime',7,3,['夕方の三つの音','Three Evening Notes'],['窓の反射を合図に、校舎から「小さな鈴、木の鈴、大きな鈴」と聞こえた。音をノートに写そう。','A flash from the school windows is followed by a small bell, a wooden bell, and a large bell. Copy the sounds in order.'],[['大きな鈴','Large bell'],['小さな鈴','Small bell'],['木の鈴','Wooden bell']],['夕方にだけ聞ける、学園の三つの音を記録した。','You recorded three notes that belong to the school at dusk.'],[1,2,0]],
 ],
 forest:[
  ['moss-border',2,5,['苔の境界線','The Moss Boundary'],['日なたの石と、木陰の石が並んでいる。片方だけ緑に覆われている。どちらを記録する？','A sunny stone sits next to one beneath a tree. Only one wears a coat of green. Which do you record?'],[['木陰の石','The shaded stone'],['日なたの石','The sunny stone'],['遠くの鉄柵','The distant fence']],['木陰の苔はしっとりしていた。日の当たり方を一緒にメモした。','The shaded moss is damp. You note how much sun the stones receive.'],[0]],
  ['fallen-waymark',8,6,['倒れた道しるべ','The Fallen Waymark'],['散策路の案内板が風で横倒しになった。根を踏まずに直しておこう。','The trail sign has toppled. Set it right without stepping on the roots.'],[['板を杭に戻す','Put the sign back'],['道に落ちた小枝を移す','Move loose twigs off the trail']],['道の端の目印を直した。次の散策客にも通り道が分かる。','The trail marker is back so the next walker can find the path.']],
  ['forest-drip',10,8,['森のしずく暦','A Calendar of Drips'],['葉の上、枝のくぼみ、地面の順に、同じしずくが旅をした。流れを記録しよう。','A single drop journeys from a leaf to a hollow in a branch, and then to the ground. Record its path.'],[['地面','Ground'],['葉の上','Leaf'],['枝のくぼみ','Branch hollow']],['小さなしずくが土に帰るまでを記録した。','You traced a tiny drop all the way back to the soil.'],[1,2,0]],
 ],
 water:[
  ['river-rings',4,3,['水面の輪','Rings on the Water'],['風が止んだ直後、岸の葦の根元だけに小さな輪ができる。どこを見守る？','Just after the breeze stops, ripples form only at the foot of the reeds. Where should you watch?'],[['川の橋の向こう','Beyond the bridge'],['空に浮かぶ雲','Clouds overhead'],['岸の葦の根元','Where the reeds meet the water']],['葦の根元から、小さな水生昆虫が水面へ出てきた。','A tiny water insect rose where the reeds meet the water.'],[2]],
  ['reed-rescue',7,3,['葦辺の片づけ','Reedbank Cleanup'],['流れ着いた網ひもと紙包みが岸に引っかかっている。葦は倒さないように。','A loose cord and a paper wrapper caught on the bank. Leave the living reeds in place.'],[['網ひもを回収','Retrieve the cord'],['紙包みを回収','Retrieve the wrapper']],['水の通りが戻った。ここは小さな生き物の避難場所だ。','Water flows past again. This bank shelters some very small creatures.']],
  ['water-marks',11,6,['三つの水位線','Three Waterlines'],['杭に下から「砂、藻、乾いた木肌」の順で帯がある。下から順に写そう。','From the foot of the post up, there are bands of sand, algae, then dry bark. Copy them bottom to top.'],[['藻','Algae'],['乾いた木肌','Dry bark'],['砂','Sand']],['水の高さが変わった跡を、杭の三色で記録した。','Three bands on a post record where the water used to be.'],[2,0,1]],
 ],
 mine:[
  ['stone-strata',3,5,['しま模様の石','The Striped Stone'],['近くの石に細い層が見える。雨で色が濃くなった面を探そう。','Thin layers show on a rock nearby. Find the face darkened by rain.'],[['屋根の奥','Under the far eaves'],['雨だれの下','Under the drips'],['乾いた道の端','At the dry path edge']],['濡れると層の境目がよく見え、色違いを写せた。','Water made the layer boundaries easier to trace.'],[1]],
  ['cart-museum',6,6,['小さな鉱車の記念台','The Minecart Display'],['昔の鉱車を飾った台。番号板と車輪の見本が強風でずれている。','An old minecart is on display. Wind shifted its plate and a wheel sample.'],[['番号板をはめ直す','Re-seat the plate'],['車輪の見本を止める','Secure the wheel sample']],['古い鉱車の展示が元に戻った。板には「一番小さな車両」の文字。','The display is restored. The plate calls it the smallest cart in the mine.']],
  ['tunnel-sounds',10,8,['坑道のひびき','Tunnel Echoes'],['手をたたくと「ひとつ、遠いひとつ、短い二つ」。返ってきた順番をメモしよう。','A clap returns as one note, a distant note, then two quick ones. Record their order.'],[['短い二つ','Two quick notes'],['ひとつ','One note'],['遠いひとつ','One distant note']],['返ってくる音で、坑道の曲がり方を想像できた。','The echoes give you a sense of how the passage bends.'],[1,2,0]],
 ],
 city:[
  ['pigeon-glass',4,5,['ガラスに映る鳥','Bird in the Glass'],['街路樹から鳥が飛び立つと、片方の窓だけに姿が二つ並んだ。何を比べる？','A bird leaves a street tree and appears twice in just one window. What should you compare?'],[['窓ガラスの角度','Angles of the glass'],['街灯の番号','Streetlight numbers'],['道の白線の長さ','Lengths of the road stripes']],['二枚のガラスの向きが違うことを、図にして残した。','Your drawing shows the two panes face different ways.'],[0]],
  ['beacon-dust',10,5,['風見台の手入れ','Wind Vane Upkeep'],['風見台が回らない。羽根の端に枯葉、点検台に空き箱がある。','The public wind vane will not turn. There are leaves at the edge and a carton on the platform.'],[['枯葉を除ける','Remove the leaves'],['空き箱を片づける','Clear the carton']],['羽根がそっと回り出し、広場を抜ける風の向きが見えた。','The vane turns gently, showing where the breeze crosses the square.']],
  ['charge-cycle',11,3,['街角の試験灯','Corner Test Lamps'],['点検表示に「青から、白へ、最後は琥珀」。順に押して光のリズムを確認しよう。','The test card reads blue, white, then amber. Tap them in order to check the lights.'],[['白','White'],['琥珀','Amber'],['青','Blue']],['三色すべて動いた。街角の点検記録に花丸をつけよう。','All three lamps work. You add a star to the maintenance record.'],[2,0,1]],
 ],
 volcano:[
  ['steam-leaves',4,5,['湯気と葉の向き','Steam and Leaves'],['湯気の近くでも、風下にだけ葉の表が濡れている。観察するなら安全な場所から。','Leaves are damp only downwind of the steam. Observe from a safe spot.'],[['湯気の真ん中','The center of the steam'],['離れた見晴らし台','The distant lookout'],['斜面の先端','The lip of the slope']],['見晴らし台から、湿った葉の列で風向きが分かった。','From the lookout the wet leaves show the wind direction.'],[1]],
  ['warm-stone',9,3,['温まる石の展示','Sun-Warmed Stones'],['同じ場所で温まり方を見比べる展示。日陰札と日なた札が落ちている。','This display compares warming stones in a single spot. Shade and sun labels have fallen down.'],[['日陰の札を戻す','Return the shade label'],['日なたの札を戻す','Return the sun label']],['展示を直した。石には触らず、明るさの違いをノートに。','The display is ready. You record the difference in sunlight without touching the stones.']],
  ['heat-plume',10,7,['ゆらぎの記録','A Record of Shimmer'],['観測板には「谷、岩の上、高い空」の順でゆらぎが描かれている。順番に写そう。','The observation card shows shimmer in the valley, over the rocks, then high above. Trace the order.'],[['高い空','High sky'],['谷','Valley'],['岩の上','Over the rocks']],['谷から立つゆらぎの順を写した。少し離れると形の違いが見えた。','You copy the rising shimmer. From a distance its shape is easier to see.'],[1,2,0]],
 ],
 snow:[
  ['snow-furrows',4,5,['雪の小さな溝','Furrows in the Snow'],['細長い溝がすべて同じ向き。足あとではなさそうだ。何を見比べよう？','Long grooves run in one direction. They do not look like footprints. What could you compare?'],[['葉に残る砂','Sand on leaves'],['雪の粒の数','Number of snow grains'],['風見の矢印','The wind arrow']],['溝と風見の向きが一致した。風で雪が動いたらしい。','The grooves line up with the wind arrow. The wind likely moved that snow.'],[2]],
  ['shelter-cards',10,4,['雪宿りの交換棚','The Shelter Shelf'],['休憩所には、座布団と冬の観察カードが乱れている。次の人が見つけられるようにしよう。','Cushions and winter field cards are scattered in the shelter. Set them out for the next visitor.'],[['座布団を重ねる','Stack the cushions'],['観察カードをそろえる','Arrange the field cards']],['冬の観察カードの最後には、春の景色も見に来て、とあった。','The last winter card invites you to return in spring.']],
  ['flake-shapes',11,7,['雪片の形ならべ','Snowflake Shapes'],['見本には「針、六角板、枝」の順。落ちた札を見本どおりに並べよう。','The guide shows a needle, a hexagonal plate, then branches. Put the loose cards in that order.'],[['六角板','Hexagonal plate'],['枝','Branches'],['針','Needle']],['同じ雪でも形がいろいろ。三つの形を記録した。','Even snow comes in different shapes. You recorded three.'],[2,0,1]],
 ],
 stars:[
  ['moth-light',3,5,['灯りと小さな影','Light and Tiny Shadows'],['ランプに集まる虫を見たい。邪魔しない見方はどれ？','You want to see the little flyers around the lamp. How can you watch without disturbing them?'],[['灯りを近くで振る','Wave the lamp nearby'],['離れた石の横で待つ','Wait by the distant stone'],['虫を追いかける','Chase the insects']],['遠くからだと飛び方がよく見える。何度か同じ輪を描いていた。','From a distance you can see that some fly the same loop several times.'],[1]],
  ['moon-dials',8,4,['月見台の記録棚','Moon Lookout Shelf'],['誰かの観察ノートと方角札が落ちている。棚にそっと戻そう。','A field notebook and a direction tag fell from the lookout shelf. Return them carefully.'],[['ノートを棚に戻す','Return the notebook'],['方角札を留める','Fasten the direction tag']],['ノートには月の位置を測った地図と「また明日」の文字。','Inside the notebook is a moon sketch, signed “see you tomorrow”.']],
  ['star-lines',10,6,['星を結ぶ三点','Join Three Stars'],['星図の目印は「低い星、明るい星、細い月」の順。夜空の順を写そう。','The chart points to the low star, the bright star, then the crescent. Trace the sequence.'],[['細い月','Crescent'],['低い星','Low star'],['明るい星','Bright star']],['星図の三点を結んだ。名前のない小さな形を見つけた。','You draw a little nameless shape between the chart’s three marks.'],[1,2,0]],
 ],
 dragon:[
  ['stone-perch',3,4,['崖の小さな止まり木','The Small Cliff Perch'],['谷に向いた岩の上に羽根が一枚。巣の近くに踏み入らず、記録するには？','A feather rests on a rock facing the valley. How can you record it without approaching the nest?'],[['小径から眺める','Observe from the trail'],['巣を探して近づく','Walk closer to find the nest'],['岩から羽根を取る','Take the feather']],['小径から羽根の色と風の向きだけを記録した。','You note only the feather’s color and the wind direction from the trail.'],[0]],
  ['ruin-rest',7,5,['遺跡前の休憩道','Rest Stop by the Ruins'],['遺跡前の腰掛けに落ち葉と案内札。古い石は動かさずに整えよう。','Leaves and a marker cover the ruin-side bench. Clear it without moving the old stonework.'],[['腰掛けの落ち葉を払う','Brush leaves from the bench'],['案内札を留め直す','Fasten the marker card']],['昔の石はそのまま、今の人が休める場所に戻った。','The old stone stays undisturbed and the bench is ready for visitors.']],
  ['cliff-shadows',11,4,['岩壁の影時計','A Cliffside Sundial'],['観察記録では朝は入口、正午は刻み目、夕方は柱に影が届く。時間順に並べよう。','The log says morning shade reaches the gate, noon reaches the notch, and evening reaches the pillar. Put them in order.'],[['刻み目','Notch'],['柱','Pillar'],['入口','Gate']],['岩壁の影だけでも時間をたどれる。観察記録に写した。','You record how the cliff shadow alone can mark the passing day.'],[2,0,1]],
 ],
} as const satisfies Record<Region,readonly [EventData,EventData,EventData]>

export type SideEvent=Event
export type SideEventRecords=Partial<Record<string,1|2|3>>
type SideState = {region:Region;x:number;y:number;forestArea?:unknown;volcanoArea?:unknown;regionalAnnex?:number;sideEventRecords?:SideEventRecords}
const kinds=['observe','care','pattern'] as const
const byRegion=Object.fromEntries((Object.entries(catalog) as [Region,readonly EventData[]][]).map(([region, events])=>[
  region,events.map(([id,x,y,title,story,actions,note,expected],i)=>({
    id,region,kind:kinds[i],annex:i,point:{x,y},title,story,actions,note,expected:expected??[],
  })),
])) as unknown as Record<Region,readonly [Event,Event,Event]>
export const sideEventsFor=(region:Region)=>byRegion[region]
export const sideEvents=Object.values(byRegion).flat()
export function sideEventDone(s:Pick<SideState,'sideEventRecords'>,event:Event){return s.sideEventRecords?.[event.id]===3}
export function sideEventLocation(s:SideState,event:Event,feature?:Tile){
 if(s.region!==event.region||s.forestArea||s.volcanoArea)return undefined
 if(s.regionalAnnex!==undefined)return s.regionalAnnex===event.annex?feature:undefined
 return event.point
}
export function sideEventNear(s:SideState,event:Event,feature?:Tile){
 const p=sideEventLocation(s,event,feature)
 return p!==undefined&&Math.hypot(s.x-p.x,s.y-p.y)<=1.25
}
export function validSideEventRecords(raw:unknown){
 if(raw===undefined)return true
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false
 const all=Object.entries(raw)
 return all.length<=sideEvents.length&&all.every(([id,value])=>{
   const event=sideEvents.find(e=>e.id===id)
   return !!event&&(value===3||event.kind!=='observe'&&(value===1||value===2))
 })
}
export type SideEventAction='progress'|'done'|'wrong'|'blocked'
/** Writes only the side notebook; even repeated completions never grant a second benefit. */
export function actSideEvent(s:SideState,event:Event,index:number,feature?:Tile):SideEventAction{
 if(!sideEventNear(s,event,feature)||sideEventDone(s,event)||!Number.isInteger(index)||index<0||index>=event.actions.length)return 'blocked'
 const current=s.sideEventRecords?.[event.id]??0
 let next:1|2|3
 if(event.kind==='observe'){
  if(index!==event.expected[0])return 'wrong'
  next=3
 }else if(event.kind==='care'){
  const bit=1<<index
  if(current&bit)return 'blocked'
  next=(current|bit) as 1|2|3
 }else{
  if(index!==event.expected[current])return 'wrong'
  next=(current+1) as 1|2|3
 }
 s.sideEventRecords={...s.sideEventRecords,[event.id]:next}
 return next===3?'done':'progress'
}
