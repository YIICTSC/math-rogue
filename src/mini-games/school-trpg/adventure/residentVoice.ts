import {BIOMES, type ResidentRole, type Text, type Biome} from './content';
import type {Adventure} from './state';
import {dayAt, hash, townAt, weatherIndexAt, type Resident} from './world';
import {SEASONS,seasonAt} from './journeyContent';
import {residentIdentity} from './residentIdentity';
import {individualResidentArt} from './residentIndividualArt';
import {residentDialogue,residentMoment,type Moment} from './residentJournal';
import type {FrontierHeroVoice} from './frontierHeroVoice';

type VoicePreset=readonly [FrontierHeroVoice['voice'],number,number,number];
const ROLE_VOICES:Record<ResidentRole,VoicePreset>={
 host:['mio',.96,.96,-.14], // warm adult innkeeper
 broker:['yamato',.98,1.06,-.08], // brisk merchant
 smith:['yamato',.84,.92,-.47], // robust, deliberate smith
 keeper:['yamato',.96,.98,-.22], // composed watchkeeper
 reader:['yamato',.87,.86,-.40], // older, patient scholar
 grower:['mio',1.08,1.04,.17], // cheerful gardener
};
// Reviewed fictional art rather than assigning voices from ancestry or names.
// The exact stable art ID takes precedence; unknown art keeps the role preset.
const INDIVIDUAL_VOICES:Record<string,VoicePreset>={
 'coast-resident-host-v1':['yamato',0.85,0.87,-0.38],
 'coast-resident-broker-v1':['mio',0.89,0.96,-0.3],
 'coast-resident-smith-v1':['yamato',1.17,1.07,0.19],
 'coast-resident-keeper-v1':['yamato',1.01,1.03,-0.11],
 'coast-resident-reader-v1':['mio',1,0.9,-0.03],
 'coast-resident-grower-v1':['yamato',0.92,0.95,-0.24],
 'alpine-resident-host-v1':['mio',1.2,1.03,0.23],
 'alpine-resident-broker-v1':['yamato',1.13,1.11,0.17],
 'alpine-resident-smith-v1':['yamato',0.89,0.91,-0.42],
 'alpine-resident-keeper-v1':['mio',0.95,0.98,-0.15],
 'alpine-resident-reader-v1':['mio',1.16,0.9,0.15],
 'alpine-resident-grower-v1':['yamato',1.07,1.02,0.1],
 'ember-resident-host-v1':['yamato',0.93,0.99,-0.2],
 'ember-resident-broker-v1':['mio',1.02,1.08,0.03],
 'ember-resident-smith-v1':['yamato',0.82,0.93,-0.45],
 'ember-resident-keeper-v1':['mio',1.05,0.94,-0.02],
 'ember-resident-reader-v1':['yamato',0.8,0.85,-0.55],
 'ember-resident-grower-v1':['mio',1.22,1.13,0.3],
 'sky-resident-host-v1':['mio',0.86,0.9,-0.39],
 'sky-resident-broker-v1':['yamato',0.99,0.97,-0.05],
 'sky-resident-smith-v1':['mio',0.94,1,-0.17],
 'sky-resident-keeper-v1':['yamato',1.18,1.05,0.24],
 'sky-resident-reader-v1':['mio',1.17,0.93,0.19],
 'sky-resident-grower-v1':['yamato',0.83,0.88,-0.48],

 'bellreach-market-guest-0-v1':['mio',.91,1.02,-.18],
 'bellreach-market-guest-1-v1':['yamato',.95,.96,-.14],
 'bellreach-market-guest-2-v1':['mio',.87,.83,-.34],
 'grove-market-guest-0-v1':['yamato',1.09,1.08,.15],
 'grove-market-guest-1-v1':['mio',1.19,1.12,.26],
 'grove-market-guest-2-v1':['yamato',.83,.90,-.43],
 'alpine-market-guest-0-v1':['mio',.88,.88,-.29], // mature, gentle harbor trader
 'alpine-market-guest-1-v1':['yamato',.84,.85,-.49], // elderly repairer
 'alpine-market-guest-2-v1':['yamato',.97,.93,-.10], // nimble older traveling seller
 'coast-market-guest-0-v1':['mio',.98,1.02,.04], // composed adult spice merchant
 'coast-market-guest-1-v1':['mio',1.06,1.10,.13], // spirited adult harbor merchant
 'coast-market-guest-2-v1':['yamato',1.03,.98,-.06], // thoughtful cartographer
 'bellreach-resident-host-v1':['mio',.87,.89,-.35], // Mina, elder innkeeper with a warm, measured delivery
 'bellreach-resident-broker-v1':['yamato',.86,.99,-.31], // Tariq, elder broker with a brisk, articulate delivery
 'bellreach-resident-smith-v1':['mio',.90,.94,-.27], // Mira, elder craftsperson with a steady, firm delivery
 'bellreach-resident-keeper-v1':['yamato',1.11,1.04,.12], // Lyune, younger road warden with a clear, youthful delivery
 'bellreach-resident-reader-v1':['yamato',1.02,.92,.02], // Noi, adult historian with a soft, thoughtful delivery
 'bellreach-resident-grower-v1':['mio',1.12,1.07,.20], // Touka, adult seedkeeper with a bright, relaxed delivery
 'grove-resident-host-v1':['yamato',1.15,1.10,.22],
 'grove-resident-broker-v1':['mio',1.04,1.05,.09],
 'grove-resident-smith-v1':['yamato',.81,.86,-.52],
 'grove-resident-keeper-v1':['mio',.99,1.09,-.04],
 'grove-resident-reader-v1':['yamato',1.04,.89,-.07],
 'grove-resident-grower-v1':['mio',1.13,1.01,.21],
};
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const round=(v:number)=>Math.round(v*1000)/1000;
export function frontierResidentVoice(resident:Resident):FrontierHeroVoice{
 const art=individualResidentArt(resident.id,resident.role);
 const individual=art&&INDIVIDUAL_VOICES[art.file];
 const [voice,pitch,tempo,tone]=individual??ROLE_VOICES[resident.role];
 // Stable small personality variation differentiates the shared-role cast.
 const jitter=individual?0:(hash(resident.id+'/voice')%7-3)*.008;
 return {version:1,enabled:true,voice,pitch:round(clamp(pitch+jitter,.8,1.25)),tempo:round(clamp(tempo-jitter,.8,1.25)),tone:round(clamp(tone+jitter*2,-1,1)),volume:.92};
}
export type ResidentVoiceEvent='talk'|'gift'|'assist'|'recruit'|'guest-talk'|'guest-trade'|'visit'|'travel';
const line=(ja:string,en:string,kana:string):Text=>[ja,en,kana];
type Pair=readonly [Text,Text];
const MOMENT_TALK:Record<ResidentRole,Record<Moment,Pair>>={
 host:{
  work:[line('今日のおすすめは、温かい煮込みだよ。','Today I recommend a hot stew.','きょうの おすすめは、あたたかい にこみだよ。'),line('旅の前に水と食事を確認してね。','Check your water and meals before the journey.','たびの まえに みずと しょくじを かくにんしてね。')],
  meal:[line('だしは一晩置くと味が落ち着くんだ。','Broth mellows after a night of rest.','だしは ひとばん おくと あじが おちつくんだ。'),line('ゆっくり食べると、旅の疲れもほどけていくよ。','Take your time eating and let the road weariness go.','ゆっくり たべると、たびの つかれも ほどけていくよ。')],
  rest:[line('静かな時間には、次の献立を考えているんだ。','I plan the next menu when it is quiet.','しずかな じかんには、つぎの こんだてを かんがえているんだ。'),line('遠くの町にも、素敵な料理があるみたいだね。','I hear distant towns have wonderful food too.','とおくの まちにも、すてきな りょうりが あるみたいだね。')],
 },
 broker:{
  work:[line('品物は町によって値段が違う。よく見比べてね。','Prices differ by town. Compare them carefully.','しなものは まちによって ねだんが ちがう。よく みくらべてね。'),line('旅の商人から、おもしろい話を聞けるかもしれないね。','A traveling merchant may have an interesting story.','たびの しょうにんから、おもしろい はなしを きけるかもしれないね。')],
  meal:[line('食事の間くらいは帳簿を閉じておこう。','Let us close the ledger while we eat.','しょくじの あいだくらいは ちょうぼを とじておこう。'),line('買い物の話より、今日の出来事を聞かせてよ。','Tell me about your day rather than shopping.','かいものの はなしより、きょうの できごとを きかせてよ。')],
  rest:[line('売り物を並べ直すと、忘れていた品に出会うんだ。','Rearranging the stall sometimes reveals forgotten goods.','うりものを ならべなおすと、わすれていた しなに であうんだ。'),line('小さな約束も、商売と同じくらい大切なんだ。','Small promises matter just as much as business.','ちいさな やくそくも、しょうばいと おなじくらい たいせつなんだ。')],
 },
 smith:{
  work:[line('道具は傷み始める前に手入れすると長持ちするぞ。','Maintain tools before they wear out and they will last longer.','どうぐは いたみはじめる まえに ていれすると ながもちするぞ。'),line('火加減は焦らず見極めるのが大事だ。','Take your time judging the heat of the fire.','ひかげんは あせらず みきわめるのが だいじだ。')],
  meal:[line('しっかり食べてから力仕事に戻るとしよう。','Let us eat well before getting back to work.','しっかり たべてから ちからしごとに もどるとしよう。'),line('温かいお茶は、働いた手にもありがたいな。','Warm tea is welcome after a hard day of work.','あたたかい おちゃは、はたらいた てにも ありがたいな。')],
  rest:[line('ひとつずつ磨けば、どんな道具にも愛着がわく。','Polish every tool and you will grow fond of each one.','ひとつずつ みがけば、どんな どうぐにも あいちゃくが わく。'),line('明日の仕事は明日の自分に任せよう。','Leave tomorrow’s work to tomorrow.','あしたの しごとは あしたの じぶんに まかせよう。')],
 },
 keeper:{
  work:[line('出発の前には、地図で戻る道も確かめておこう。','Before leaving, check your way home on the map.','しゅっぱつの まえには、ちずで もどる みちも たしかめておこう。'),line('空の様子が変わったら、無理をせず休むといい。','If the weather changes, take a break rather than pushing on.','そらの ようすが かわったら、むりを せず やすむと いい。')],
  meal:[line('遠出の前に弁当を用意すると安心だよ。','Pack a meal before you head far away.','とおでの まえに べんとうを よういすると あんしんだよ。'),line('一緒に食べると、いつものごはんもおいしいね。','Even an ordinary meal tastes better together.','いっしょに たべると、いつもの ごはんも おいしいね。')],
  rest:[line('町の景色は、季節が変わるたびに違って見える。','The town looks different with every passing season.','まちの けしきは、きせつが かわるたびに ちがって みえる。'),line('今日見つけたものを、手帳に書いておくといいね。','Write down what you discovered today in your journal.','きょう みつけた ものを、てちょうに かいておくと いいね。')],
 },
 reader:{
  work:[line('知らない言葉は、前後の文から意味を考えるといいよ。','Try understanding a new word from the surrounding sentences.','しらない ことばは、ぜんごの ぶんから いみを かんがえると いいよ。'),line('同じ出来事でも、記録する人によって違うんだ。','Different people record the same event differently.','おなじ できごとでも、きろくする ひとによって ちがうんだ。')],
  meal:[line('本も食事も、少しずつ味わうのが好きなんだ。','I like to savor books and meals slowly.','ほんも しょくじも、すこしずつ あじわうのが すきなんだ。'),line('今日はどんな面白いものに出会ったの？','What interesting things did you encounter today?','きょうは どんな おもしろい ものに であったの？')],
  rest:[line('夜の静けさは、物語の続きを考えるのにぴったりだ。','A quiet night is perfect for imagining the rest of a story.','よるの しずけさは、ものがたりの つづきを かんがえるのに ぴったりだ。'),line('本当の発見は、わからないことを認めるところから始まるよ。','Discovery begins by admitting what you do not know.','ほんとうの はっけんは、わからない ことを みとめる ところから はじまるよ。')],
 },
 grower:{
  work:[line('土が乾いているか、葉の様子も見てみよう。','Check both the soil and the leaves to see if they need water.','つちが かわいているか、はの ようすも みてみよう。'),line('種は同じ日に植えても、育つ速さが違うんだ。','Even seeds planted together can grow at different speeds.','たねは おなじ ひに うえても、そだつ はやさが ちがうんだ。')],
  meal:[line('採れたばかりの野菜は香りもいいね。','Freshly harvested vegetables have a lovely fragrance.','とれたばかりの やさいは かおりも いいね。'),line('食べ終わったら、また庭を見に行こうかな。','After eating, I think I will visit the garden again.','たべおわったら、また にわを みに いこうかな。')],
  rest:[line('雨の日は、植物が水を飲んでいるように見えるよ。','On rainy days it feels as if the plants are drinking.','あめの ひは、しょくぶつが みずを のんでいるように みえるよ。'),line('少しずつ育つ庭を見ると、元気が出るんだ。','Watching a garden grow bit by bit lifts my spirits.','すこしずつ そだつ にわを みると、げんきが でるんだ。')],
 },
};
// Fictional individuals: exact registered art files, never an ethnicity rule.
// Four authored topics per person. Older unregistered residents still have
// the timetable, role, hometown weather, season, and existing interests.
const INDIVIDUAL_STORIES:Record<string,readonly [Text,Text,Text,Text]>={
 'coast-resident-host-v1':[
  line("港の朝は舟より先に鍋を温めるんだ。","At dawn in the harbor, I warm the pot before the boats depart.","みなとの あさは ふねより さきに なべを あたためるんだ。"),
  line("潮風が強い日は窓際の席を避けてね。","On windy days, sit away from the window.","しおかぜが つよい ひは まどぎわの せきを さけてね。"),
  line("魚の汁には香草を一つまみだけ入れる。","A pinch of herbs is enough for fish soup.","さかなの しるには こうそうを ひとつまみだけ いれる。"),
  line("舟から戻った客には乾いた布を用意するよ。","I keep dry cloths ready for guests returning from boats.","ふねから もどった きゃくには かわいた ぬのを よういするよ。"),
 ],
 'coast-resident-broker-v1':[
  line("貝殻の模様を目印に荷箱を仕分けているの。","I sort the crates using shell patterns as markers.","かいがらの もようを めじるしに にはこを しわけているの。"),
  line("濡れた帳簿は開いて日陰で乾かすといい。","Open a wet ledger and dry it in the shade.","ぬれた ちょうぼは ひらいて ひかげで かわかすと いい。"),
  line("売る前に天秤の皿を磨くのが日課よ。","I polish the scale pans each morning before selling.","うる まえに てんびんの さらを みがくのが にっかよ。"),
  line("海の向こうの品にも一つずつ由来があるね。","Every good from across the sea has its own origin.","うみの むこうの しなにも ひとつずつ ゆらいが あるね。"),
 ],
 'coast-resident-smith-v1':[
  line("潮で錆びた金具は真水で洗ってから拭く。","Rinse salty metal fittings with fresh water before wiping them.","しおで さびた かなぐは まみずで あらってから ふく。"),
  line("金槌を持つ手だけに力を入れすぎないで。","Do not squeeze the hammer too tightly.","かなづちを もつ てだけに ちからを いれすぎないで。"),
  line("今日は小さな船の留め金を作ってみたよ。","Today I tried making a clasp for a little boat.","きょうは ちいさな ふねの とめがねを つくってみたよ。"),
  line("傷の位置を印にすると修理する順番が分かる。","Marking the damaged spots helps plan the repair.","きずの いちを しるしにすると しゅうりする じゅんばんが わかる。"),
 ],
 'coast-resident-keeper-v1':[
  line("波の音が急に変わったら海岸から離れよう。","If the waves suddenly sound different, move away from the shore.","なみの おとが きゅうに かわったら かいがんから はなれよう。"),
  line("結んだ縄の端は長めに残しておくといい。","Leave a little extra rope beyond each knot.","むすんだ なわの はしは ながめに のこしておくと いい。"),
  line("灯りを持つ手は人の通り道から外すんだ。","Keep your lantern hand clear of the walkway.","あかりを もつ ては ひとの とおりみちから はずすんだ。"),
  line("港の見回りでは足元の水たまりも覚えておく。","On harbor patrol, I remember where the puddles are.","みなとの みまわりでは あしもとの みずたまりも おぼえておく。"),
 ],
 'coast-resident-reader-v1':[
  line("海図の青い線は同じ深さを示すことがあるの。","Blue lines on a sea chart can indicate equal depth.","かいずの あおい せんは おなじ ふかさを しめすことが あるの。"),
  line("浜で拾った貝は名前と場所を一緒に記録する。","I record both the name and location of a shell I find.","はまで ひろった かいは なまえと ばしょを いっしょに きろくする。"),
  line("古い手紙を読むと昔の港の姿が浮かぶね。","Old letters help us picture the harbor long ago.","ふるい てがみを よむと むかしの みなとの すがたが うかぶね。"),
  line("潮の高さを毎日記録したら規則が見えてきた。","Tracking tide heights each day reveals a pattern.","しおの たかさを まいにち きろくしたら きそくが みえてきた。"),
 ],
 'coast-resident-grower-v1':[
  line("海辺の庭は塩気を含む風から守っているよ。","I shelter the coastal garden from salty winds.","うみべの にわは しおけを ふくむ かぜから まもっているよ。"),
  line("葉が元気なうちに香草を少しだけ摘むんだ。","I pick a few herbs while the leaves are still vigorous.","はが げんきな うちに こうそうを すこしだけ つむんだ。"),
  line("砂地には水が抜けやすいから朝に確かめる。","Water drains quickly through sand, so I check it in the morning.","すなじには みずが ぬけやすいから あさに たしかめる。"),
  line("藁を敷いた鉢は土が乾きにくいぞ。","Straw around a pot helps keep the soil from drying.","わらを しいた はちは つちが かわきにくいぞ。"),
 ],
 'alpine-resident-host-v1':[
  line("峠を歩いたあとは温かい杯で手を包んでね。","After crossing the pass, cup your hands around a warm drink.","とうげを あるいた あとは あたたかい さかずきで てを つつんでね。"),
  line("雪を払ってから宿の敷物に上がってね。","Brush off the snow before stepping onto the inn rug.","ゆきを はらってから やどの しきものに あがってね。"),
  line("寒い朝には毛布をもう一枚用意しているよ。","On cold mornings I lay out an extra blanket.","さむい あさには もうふを もう いちまい よういしているよ。"),
  line("山の客には靴を乾かす場所を最初に教えるの。","I first show mountain travelers where to dry their boots.","やまの きゃくには くつを かわかす ばしょを さいしょに おしえるの。"),
 ],
 'alpine-resident-broker-v1':[
  line("雪道へ運ぶ荷は左右の重さを合わせるね。","I balance the cargo on both sides for snowy roads.","ゆきみちへ はこぶ には さゆうの おもさを あわせるね。"),
  line("値札は手袋のままでも読める大きさにしたよ。","My price tags are large enough to handle with gloves.","ねふだは てぶくろの ままでも よめる おおきさに したよ。"),
  line("窓の凍り方で開店前の寒さが分かるんだ。","The frost on the window tells me how cold it is before opening.","まどの こおりかたで かいてんまえの さむさが わかるんだ。"),
  line("帰りの袋にも少し余裕を残して旅に出る。","I leave some room in my bags for the return trip.","かえりの ふくろにも すこし よゆうを のこして たびに でる。"),
 ],
 'alpine-resident-smith-v1':[
  line("冷えた金属は急に力をかけずに調べるぞ。","I inspect cold metal without forcing it suddenly.","ひえた きんぞくは きゅうに ちからを かけずに しらべるぞ。"),
  line("刃物をしまう前に雪の水気を拭き取ろう。","Wipe away melted snow before storing a blade.","はものを しまう まえに ゆきの みずけを ふきとろう。"),
  line("今日は丈夫な雪かきの柄を直したんだ。","Today I repaired the handle of a sturdy snow shovel.","きょうは じょうぶな ゆきかきの えを なおしたんだ。"),
  line("厚い手袋でも握りやすい形に仕上げるよ。","I shape handles to fit hands in thick gloves.","あつい てぶくろでも にぎりやすい かたちに しあげるよ。"),
 ],
 'alpine-resident-keeper-v1':[
  line("吹雪の日は遠くの目印より次の目印を探そう。","In a snowstorm, look for the next landmark, not the farthest one.","ふぶきの ひは とおくの めじるしより つぎの めじるしを さがそう。"),
  line("峠の小屋を見つけたら入口の雪を確かめる。","When you find a hut on the pass, check the snow at its entrance.","とうげの こやを みつけたら いりぐちの ゆきを たしかめる。"),
  line("坂を下る前に靴ひもの緩みを調べてね。","Check your laces before descending a slope.","さかを くだる まえに くつひもの ゆるみを しらべてね。"),
  line("風が弱い側の岩陰で地図を広げるの。","I unfold my map in the sheltered side of a rock.","かぜが よわい がわの いわかげで ちずを ひろげるの。"),
 ],
 'alpine-resident-reader-v1':[
  line("雪の結晶を描く時は六つの枝を数えてみる。","When drawing a snow crystal, count its six branches.","ゆきの けっしょうを えがくときは むっつの えだを かぞえてみる。"),
  line("日なたと日陰の雪を比べて手帳に書いたよ。","I compared snow in sunlight and shade and wrote the results.","ひなたと ひかげの ゆきを くらべて てちょうに かいたよ。"),
  line("峠の昔話には春を待つ旅人が出てくるね。","The old stories of the pass tell of travelers waiting for spring.","とうげの むかしばなしには はるを まつ たびびとが でてくるね。"),
  line("本のしおりは読み終える前に挟んでおくんだ。","I place a bookmark before I finish reading.","ほんの しおりは よみおえる まえに はさんでおくんだ。"),
 ],
 'alpine-resident-grower-v1':[
  line("雪が積もる前に種の鉢を軒下へ移すよ。","I move seed pots beneath the eaves before the snow piles up.","ゆきが つもる まえに たねの はちを のきしたへ うつすよ。"),
  line("雪解け水は冷たいから少量ずつ庭に使う。","Meltwater is cold, so I use a little at a time in the garden.","ゆきどけみずは つめたいから しょうりょうずつ にわに つかう。"),
  line("早春に出る小さな芽が待ち遠しいな。","I can't wait to see the little sprouts of early spring.","そうしゅんに でる ちいさな めが まちどおしいな。"),
  line("土の上に残した葉は冷えから根を守るんだ。","Leaves laid on the soil protect roots from the cold.","つちの うえに のこした はは ひえから ねを まもるんだ。"),
 ],
 'ember-resident-host-v1':[
  line("赤岩の旅から戻ったら水を一口飲もうな。","Drink a sip of water when you return from the red rocks.","あかいわの たびから もどったら みずを ひとくち のもうな。"),
  line("暑い午後は宿の戸を少し開けて風を通すぞ。","On hot afternoons, I open the inn door a little for a breeze.","あつい ごごは やどの とを すこし あけて かぜを とおすぞ。"),
  line("焼きたてのパンは布を掛けて冷ますんだ。","I cool fresh bread under a cloth.","やきたての ぱんは ぬのを かけて さますんだ。"),
  line("夕日が谷に沈む頃には食卓を整えておくよ。","I set the table as the sun sinks behind the valley.","ゆうひが たにに しずむ ころには しょくたくを ととのえておくよ。"),
 ],
 'ember-resident-broker-v1':[
  line("峡谷の石は同じ色でも重さを量ると違うの。","Canyon stones of the same color can weigh differently.","きょうこくの いしは おなじ いろでも おもさを はかると ちがうの。"),
  line("壊れやすい品物は布の隙間に砂が入らぬよう包む。","I wrap delicate wares so sand cannot enter the cloth.","こわれやすい しなものは ぬのの すきまに すなが はいらぬよう つつむ。"),
  line("客の注文を忘れないよう小さな帳面に記すの。","I note customer orders in a little notebook.","きゃくの ちゅうもんを わすれないよう ちいさな ちょうめんに しるすの。"),
  line("火のそばで使う道具は熱に強い材を選ぶよ。","I choose heat-resistant materials for tools used near fires.","ひの そばで つかう どうぐは ねつに つよい ざいを えらぶよ。"),
 ],
 'ember-resident-smith-v1':[
  line("工房に入ったらまず革の手袋をつけてくれ。","Put on leather gloves before working in the smithy.","こうぼうに はいったら まず かわの てぶくろを つけてくれ。"),
  line("熱した鉄は明るさで加減を見ているぞ。","I judge heated iron by how brightly it glows.","ねっした てつは あかるさで かげんを みているぞ。"),
  line("赤岩の粉が道具に入らないよう覆いを使う。","A cover keeps red-rock dust out of my tools.","あかいわの こなが どうぐに はいらないよう おおいを つかう。"),
  line("割れた柄を替えれば古い鎚もまだ使えるな。","A new handle can keep an old hammer useful.","われた えを かえれば ふるい つちも まだ つかえるな。"),
 ],
 'ember-resident-keeper-v1':[
  line("谷の道は日暮れ前に長い影ができるよ。","Canyon trails cast long shadows before sunset.","たにの みちは ひぐれまえに ながい かげが できるよ。"),
  line("乾いた岩の下には砂が滑りやすい場所もある。","Loose sand can be slippery beneath dry rocks.","かわいた いわの したには すなが すべりやすい ばしょも ある。"),
  line("杖をついた時の音で足元を確かめているの。","I listen to my staff tapping to check the ground.","つえを ついた ときの おとで あしもとを たしかめているの。"),
  line("今日の巡回で涼しい休み場を見つけたよ。","I found a cool resting place on today's patrol.","きょうの じゅんかいで すずしい やすみばを みつけたよ。"),
 ],
 'ember-resident-reader-v1':[
  line("岩の層を順に眺めれば昔の変化を想像できる。","The order of rock layers helps us imagine past changes.","いわの そうを じゅんに ながめれば むかしの へんかを そうぞうできる。"),
  line("旅人の話は日時を書き添えるようにしておる。","I add dates and times to the travelers' accounts.","たびびとの はなしは にちじを かきそえるようにしておる。"),
  line("火を使う工夫は世代を越えて伝わるものじゃ。","Techniques for using fire are passed between generations.","ひを つかう くふうは せだいを こえて つたわるものじゃ。"),
  line("谷の静かな夜には一冊ずつ記録を読み返す。","On quiet canyon nights, I reread records one book at a time.","たにの しずかな よるには いっさつずつ きろくを よみかえす。"),
 ],
 'ember-resident-grower-v1':[
  line("暑い庭は葉の裏まで水分を確かめようね。","In a hot garden, check moisture even under the leaves.","あつい にわは はの うらまで すいぶんを たしかめようね。"),
  line("日よけの布で幼い芽を強い日差しから守るの。","A shade cloth protects young shoots from harsh sunlight.","ひよけの ぬので おさない めを つよい ひざしから まもるの。"),
  line("薬草の鉢を石の陰に並べると涼しいよ。","Pots of herbs stay cool in the shade of stones.","やくそうの はちを いしの かげに ならべると すずしいよ。"),
  line("雨の後の新しい花を一緒に探してみよう。","Let's look for new flowers after the rain.","あめの あとの あたらしい はなを いっしょに さがしてみよう。"),
 ],
 'sky-resident-host-v1':[
  line("空橋から帰る客に暖かな部屋を残しているよ。","I keep a warm room for guests returning from the skybridge.","そらばしから かえる きゃくに あたたかな へやを のこしているよ。"),
  line("高い島の夜は窓に星明かりが届くの。","High on the island, starlight reaches the windows at night.","たかい しまの よるは まどに ほしあかりが とどくの。"),
  line("旅の外套は紐で留めてから宿に掛けてね。","Tie your travel cloak before hanging it in the inn.","たびの がいとうは ひもで とめてから やどに かけてね。"),
  line("今夜は小さな灯りで食卓を照らしておこう。","Tonight I will light the table with a small lamp.","こんやは ちいさな あかりで しょくたくを てらしておこう。"),
 ],
 'sky-resident-broker-v1':[
  line("空の市では荷札の留め紐を二度見ている。","At the sky market I double-check the cargo-tag ties.","そらの いちでは にふだの とめひもを にど みている。"),
  line("軽い品は風で飛ばぬよう深い箱へ入れるよ。","I pack light wares in deep boxes so the wind cannot take them.","かるい しなは かぜで とばぬよう ふかい はこへ いれるよ。"),
  line("商いの前には天秤が水平かどうか確かめるんだ。","Before trading, I check that the scales are level.","あきないの まえには てんびんが すいへいかどうか たしかめるんだ。"),
  line("旅の注文を受ける時は行き先も一緒に記す。","When taking travel orders, I record the destination as well.","たびの ちゅうもんを うけるときは いきさきも いっしょに しるす。"),
 ],
 'sky-resident-smith-v1':[
  line("風に揺れる道具箱は底の金具を点検するよ。","I check the bottom fittings of a toolbox that rattles in the wind.","かぜに ゆれる どうぐばこは そこの かなぐを てんけんするよ。"),
  line("小さな留め金でも向きが違えば役に立たないね。","Even a small clasp is useless if fitted the wrong way.","ちいさな とめがねでも むきが ちがえば やくに たたないね。"),
  line("今日は橋の手すりを留める部品を磨いたの。","Today I polished a fitting for the bridge railing.","きょうは はしの てすりを とめる ぶひんを みがいたの。"),
  line("作業台を片付けると探す道具がすぐ見つかるよ。","A tidy workbench makes tools easy to find.","さぎょうだいを かたづけると さがす どうぐが すぐ みつかるよ。"),
 ],
 'sky-resident-keeper-v1':[
  line("空橋に入る前には風の向きと雲を確かめよう。","Check the wind direction and clouds before crossing the skybridge.","そらばしに はいる まえには かぜの むきと くもを たしかめよう。"),
  line("島の巡回では足元の石の緩みに気をつける。","On island patrol, watch for loose stones underfoot.","しまの じゅんかいでは あしもとの いしの ゆるみに きをつける。"),
  line("坂の途中で止まって帰り道を覚えておくよ。","I pause on slopes to memorize the route home.","さかの とちゅうで とまって かえりみちを おぼえておくよ。"),
  line("夜の見張りは明るい星を道の印にしているんだ。","On night watch, I use bright stars as landmarks.","よるの みはりは あかるい ほしを みちの しるしにしているんだ。"),
 ],
 'sky-resident-reader-v1':[
  line("島から見える星を同じ時刻に描いているの。","I draw the stars visible from the island at the same hour.","しまから みえる ほしを おなじ じこくに えがいているの。"),
  line("雲の形を記録すると明日の空が気になるね。","Recording cloud shapes makes me curious about tomorrow's sky.","くもの かたちを きろくすると あしたの そらが きになるね。"),
  line("古い星の呼び名には旅の記憶が残るよ。","Old names for the stars preserve memories of journeys.","ふるい ほしの よびなには たびの きおくが のこるよ。"),
  line("地図と夜空の絵を並べるのが私の楽しみ。","I enjoy putting maps beside drawings of the night sky.","ちずと よぞらの えを ならべるのが わたしの たのしみ。"),
 ],
 'sky-resident-grower-v1':[
  line("高い島の庭は強い風から花を守ってやるんだ。","In a high island garden, protect flowers from strong winds.","たかい しまの にわは つよい かぜから はなを まもってやるんだ。"),
  line("雨水を集める器には葉が入らぬ蓋をしておく。","I cover the rainwater pot to keep leaves out.","あまみずを あつめる うつわには はが はいらぬ ふたを しておく。"),
  line("星の見える庭で種袋の数を確かめるのが好きだ。","I like counting seed packets in the garden beneath the stars.","ほしの みえる にわで たねぶくろの かずを たしかめるのが すきだ。"),
  line("鉢を並べる時は倒れにくい場所を選ぶぞ。","When arranging pots, choose places where they won't tip.","はちを ならべるときは たおれにくい ばしょを えらぶぞ。"),
 ],

 'bellreach-market-guest-0-v1':[
  line('樹林の薬草は、葉を傷めないよう小さな籠に分けて運ぶよ。','I carry woodland herbs in small baskets so the leaves stay intact.','じゅりんの やくそうは、はを いためないよう ちいさな かごに わけて はこぶよ。'),
  line('荷を結ぶ時、緩すぎても固すぎてもいけないんだ。','A parcel must be tied neither too loosely nor too tightly.','にを むすぶとき、ゆるすぎても かたすぎても いけないんだ。'),
  line('値札の裏に産地を書いておくと、次の旅の目印になるね。','Writing the origin behind a price tag gives me a clue for my next trip.','ねふだの うらに さんちを かいておくと、つぎの たびの めじるしに なるね。'),
  line('町から町へ渡る品には、それぞれ作り手の工夫があるんだ。','Goods traveling between towns each carry their maker’s ingenuity.','まちから まちへ わたる しなには、それぞれ つくりての くふうが あるんだ。')],
 'bellreach-market-guest-1-v1':[
  line('岬の灯台は、道に迷った時にも地図の基準になるよ。','A headland lighthouse is a useful landmark when you lose your way.','みさきの とうだいは、みちに まよったときにも ちずの きじゅんに なるよ。'),
  line('海辺の地図には、干潮と満潮の違いを書き留めておきたいな。','I like noting the difference between low and high tide on coastal charts.','うみべの ちずには、かんちょうと まんちょうの ちがいを かきとめておきたいな。'),
  line('行った場所には小さな丸をつけるだけでも、旅の記録になるよ。','Even a small circle around places you visited makes a travel record.','いった ばしょには ちいさな まるを つけるだけでも、たびの きろくに なるよ。'),
  line('地図を開く前に、帰り道を一つ思い浮かべてごらん。','Before opening the map, try picturing one route home.','ちずを ひらく まえに、かえりみちを ひとつ おもいうかべてごらん。')],
 'bellreach-market-guest-2-v1':[
  line('山道の荷は、重い物を背中に近づけると歩きやすいよ。','On mountain roads, keep heavy goods close to your back.','やまみちの には、おもい ものを せなかに ちかづけると あるきやすいよ。'),
  line('雪に残る足跡は、前を通った旅人の小さな便りだね。','Tracks in the snow are little messages from earlier travelers.','ゆきに のこる あしあとは、まえを とおった たびびとの ちいさな たよりだね。'),
  line('長い坂なら、途中で休む場所を先に探しておくと安心だ。','On a long climb, look for resting places before you set out.','ながい さかなら、とちゅうで やすむ ばしょを さきに さがしておくと あんしんだ。'),
  line('山の空は近く見えても、向こうの尾根までは遠いんだよ。','The mountain sky looks close, but the next ridge is far away.','やまの そらは ちかく みえても、むこうの おねまでは とおいんだよ。')],
 'grove-market-guest-0-v1':[
  line('海から来た品に潮の香りが残っていると、港を思い出すな。','The scent of salt on coastal goods reminds me of the harbor.','うみから きた しなに しおの かおりが のこっていると、みなとを おもいだすな。'),
  line('雨よけの布を一枚多く持てば、小さな荷まで守れるよ。','One extra rain cover keeps even the little parcels safe.','あまよけの ぬのを いちまい おおく もてば、ちいさな にまで まもれるよ。'),
  line('港では荷を降ろす順番も大切なんだ。','At the harbor, the order in which cargo is unloaded matters.','みなとでは にを おろす じゅんばんも たいせつなんだ。'),
  line('森の市は木陰が涼しいから、荷ほどきが楽だね。','The woodland market is cool in the shade, which makes unpacking easier.','もりの いちは こかげが すずしいから、にほどきが らくだね。')],
 'grove-market-guest-1-v1':[
  line('香辛料は少しずつ試すと、自分の好きな香りが見つかるよ。','Try spices a little at a time and you will find your favorite scent.','こうしんりょうは すこしずつ ためすと、じぶんの すきな かおりが みつかるよ。'),
  line('冷えた手を温めるお茶には、香りの強い葉も合うんだ。','A fragrant leaf goes well in tea to warm cold hands.','ひえた てを あたためる おちゃには、かおりの つよい はも あうんだ。'),
  line('小瓶を開ける前に名前を読むと、香りを想像する楽しみがあるね。','Reading the label first lets you imagine the fragrance before opening a jar.','こびんを あけるまえに なまえを よむと、かおりを そうぞうする たのしみが あるね。'),
  line('同じ料理でも、最後に足す香りで印象が変わるんだよ。','The final touch of aroma can make the same dish feel different.','おなじ りょうりでも、さいごに たす かおりで いんしょうが かわるんだよ。')],
 'grove-market-guest-2-v1':[
  line('峡谷のように乾く土地では、種の入れ物を涼しく保ちたいね。','In dry country like the canyon, it helps to keep seed containers cool.','きょうこくのように かわく とちでは、たねの いれものを すずしく たもちたいね。'),
  line('袋に採った日を書いておけば、古い種から使えるよ。','Write the collection date on the packet so older seeds get used first.','ふくろに とった ひを かいておけば、ふるい たねから つかえるよ。'),
  line('芽が一つ出るだけでも、旅の荷が報われた気がするんだ。','Even one new sprout makes the journey with my cargo feel worthwhile.','めが ひとつ でるだけでも、たびの にが むくわれた きが するんだ。'),
  line('種は小さくても、育ったあとの景色は大きく変わるね。','Seeds are tiny, yet what grows can transform a landscape.','たねは ちいさくても、そだった あとの けしきは おおきく かわるね。')],
 'alpine-market-guest-0-v1':[
  line('赤岩の道では、日が高くなる前に荷のひもを確かめるよ。','On red-rock roads I check my cargo straps before the sun gets high.','あかいわの みちでは、ひが たかく なるまえに にの ひもを たしかめるよ。'),
  line('長い旅では、荷札を一枚ずつ確かめるのが近道なんだ。','On a long journey, checking every cargo tag can be the quickest way.','ながい たびでは、にふだを いちまいずつ たしかめるのが ちかみちなんだ。'),
  line('遠い産地から来た品こそ、使い道を伝えて渡したいね。','For goods from distant places, I like explaining their uses.','とおい さんちから きた しなこそ、つかいみちを つたえて わたしたいね。'),
  line('山の市では、冷たい風を避けて帳簿を開くんだ。','In mountain markets I open my ledger out of the cold wind.','やまの いちでは、つめたい かぜを さけて ちょうぼを ひらくんだ。')],
 'alpine-market-guest-1-v1':[
  line('空橋を渡る前に、留め具の緩みを確かめておくといい。','Check for loose fasteners before crossing a skybridge.','そらばしを わたるまえに、とめぐの ゆるみを たしかめておくといい。'),
  line('金具の小さな音を聞くと、直す場所が見つかることもあるよ。','A tiny sound from a fitting can reveal where it needs repair.','かなぐの ちいさな おとを きくと、なおす ばしょが みつかることも あるよ。'),
  line('直した道具には前の使い手の工夫が残っているんだ。','A repaired tool keeps traces of its previous owner’s ingenuity.','なおした どうぐには まえの つかいての くふうが のこっているんだ。'),
  line('遠くの町でも、丈夫な取っ手は皆に喜ばれるね。','Even faraway towns appreciate a sturdy handle.','とおくの まちでも、じょうぶな とっては みんなに よろこばれるね。')],
 'alpine-market-guest-2-v1':[
  line('学園街の広場では、旅の行き先を尋ねる人によく会うよ。','In the Academy square I often meet people asking for directions.','がくえんがいの ひろばでは、たびの いきさきを たずねる ひとに よく あうよ。'),
  line('歩く速さは人それぞれ。休みながら行けばいいんだ。','Everyone travels at their own speed. Rest along the way.','あるく はやさは ひとそれぞれ。やすみながら いけばいいんだ。'),
  line('坂道の先に何があるか、知りたくなるから旅は面白い。','Travel is fun because it makes you wonder what lies beyond the hill.','さかみちの さきに なにが あるか、しりたくなるから たびは おもしろい。'),
  line('小さな店を見つけると、次の旅人にも教えたくなるよ。','When I find a small shop, I want to tell the next traveler.','ちいさな みせを みつけると、つぎの たびびとにも おしえたくなるよ。')],
 'coast-market-guest-0-v1':[
  line('山の香草は乾かしておくと、海辺の料理にも使えるよ。','Dried mountain herbs are useful in coastal cooking too.','やまの こうそうは かわかしておくと、うみべの りょうりにも つかえるよ。'),
  line('香りの強いものは、袋を別にするのが私のこだわりだよ。','I like packing strongly scented things in separate bags.','かおりの つよい ものは、ふくろを べつに するのが わたしの こだわりだよ。'),
  line('温かい汁物に香草を浮かべると、旅の疲れも落ち着くね。','Herbs floating in a hot soup make travel weariness settle.','あたたかい しるものに こうそうを うかべると、たびの つかれも おちつくね。'),
  line('港の風は香辛料の香りまで運んでいくようだね。','The harbor wind seems to carry the fragrance of spices away.','みなとの かぜは こうしんりょうの かおりまで はこんでいくようだね。')],
 'coast-market-guest-1-v1':[
  line('峡谷の品を海へ運ぶ時は、波しぶきがかからないよう包むよ。','Carrying canyon goods to the coast means wrapping them to keep splashes away.','きょうこくの しなを うみへ はこぶときは、なみしぶきが かからないよう つつむよ。'),
  line('港では船だけでなく、荷車の道も空けておきたいね。','At the harbor it is important to keep cart paths clear as well as shipways.','みなとでは ふねだけでなく、にぐるまの みちも あけておきたいね。'),
  line('遠くに売りに行く品ほど、作り手の名前も心に留めておくよ。','The farther I carry goods, the more I remember their makers.','とおくに うりに いく しなほど、つくりての なまえも こころに とめておくよ。'),
  line('この港から見える空は、峡谷の狭い空とは違って広いね。','The harbor sky looks so wide compared with the narrow canyon sky.','この みなとから みえる そらは、きょうこくの せまい そらとは ちがって ひろいね。')],
 'coast-market-guest-2-v1':[
  line('浮島の地図では、高さの違いまで考えるのが面白いよ。','On a skyland map, thinking about different elevations is interesting.','うきしまの ちずでは、たかさの ちがいまで かんがえるのが おもしろいよ。'),
  line('灯台の明かりと星を見比べると、方角を意識できるね。','Comparing a lighthouse lamp with the stars makes you think about directions.','とうだいの あかりと ほしを みくらべると、ほうがくを いしきできるね。'),
  line('見えないところは、無理に地図へ描かず余白にしておこう。','Leave what you cannot see blank instead of forcing it onto the map.','みえない ところは、むりに ちずへ かかず よはくに しておこう。'),
  line('同じ道でも、歩いた人ごとに覚えている景色が違うんだ。','Even on the same road, different people remember different scenery.','おなじ みちでも、あるいた ひとごとに おぼえている けしきが ちがうんだ。')],
 'bellreach-resident-host-v1':[
  line('時計広場の音が聞こえると、そろそろ食事の支度だなと思うよ。','Hearing the clock square reminds me that it is nearly time to prepare a meal.','とけいひろばの おとが きこえると、そろそろ しょくじの したくだなと おもうよ。'),
  line('空いた席を整えておくのも、見えないおもてなしなんだよ。','Preparing an empty seat is a quiet kind of hospitality.','あいた せきを ととのえておくのも、みえない おもてなしなんだよ。'),
  line('旅の人が話してくれる町の料理を、今度まねしてみたいね。','I would like to try a dish travelers tell me about from another town.','たびの ひとが はなしてくれる まちの りょうりを、こんど まねしてみたいね。'),
  line('料理は急ぐと失敗することもある。鍋の音をよく聞いてごらん。','Rushing a meal can spoil it. Listen closely to the pot.','りょうりは いそぐと しっぱいすることも ある。なべの おとを よく きいてごらん。')],
 'bellreach-resident-broker-v1':[
  line('朝市の品は、値段だけでなく作られた場所まで見ておきな。','At the morning market, look at where goods were made as well as their price.','あさいちの しなは、ねだんだけでなく つくられた ばしょまで みておきな。'),
  line('帳簿の数字が合った時は、気持ちまですっきりするんだ。','When the ledger balances, I feel clear-headed too.','ちょうぼの すうじが あったときは、きもちまで すっきりするんだ。'),
  line('市場で会った人の顔を覚えるのが、長続きする商売のこつさ。','Remembering faces at the market is a key to lasting trade.','いちばで あった ひとの かおを おぼえるのが、ながつづきする しょうばいの こつさ。'),
  line('役に立つ小さな品を見つけたら、うまい使い道も考えよう。','When you find a useful little item, think about what to do with it.','やくに たつ ちいさな しなを みつけたら、うまい つかいみちも かんがえよう。')],
 'bellreach-resident-smith-v1':[
  line('道具を磨く時は、力よりも手の動きが大事だね。','When polishing a tool, the motion of your hand matters more than strength.','どうぐを みがくときは、ちからよりも ての うごきが だいじだね。'),
  line('新しい金具がぴたりと合う瞬間は、いつでも気分がいいよ。','The moment a new fitting slots neatly into place always feels good.','あたらしい かなぐが ぴたりと あう しゅんかんは、いつでも きぶんが いいよ。'),
  line('壊れかけた物でも、よく観察すれば直し方は見えてくる。','Even for something nearly broken, careful observation reveals a way to repair it.','こわれかけた ものでも、よく かんさつすれば なおしかたは みえてくる。'),
  line('工房を片づける時に、使いにくかった道具の置き場も変えるんだ。','While tidying the workshop, I move awkwardly placed tools to better spots.','こうぼうを かたづけるときに、つかいにくかった どうぐの おきばも かえるんだ。')],
 'bellreach-resident-keeper-v1':[
  line('時計広場へ戻る道を一つ覚えておくと、初めての旅でも安心だよ。','Remember one route back to the clock square and your first trip will feel safer.','とけいひろばへ もどる みちを ひとつ おぼえておくと、はじめての たびでも あんしんだよ。'),
  line('新しい風景を見つけるたびに、もっと遠くへ歩きたくなるよ。','Every new landscape makes me want to walk farther.','あたらしい けしきを みつけるたびに、もっと とおくへ あるきたくなるよ。'),
  line('迷った時は急がず、今見えている目印から考えよう。','If you get lost, do not rush. Start with landmarks you can see.','まよったときは いそがず、いま みえている めじるしから かんがえよう。'),
  line('街道から戻る人を見ると、今日も町が無事で嬉しくなる。','Seeing travelers return makes me glad our town is safe today.','かいどうから もどる ひとを みると、きょうも まちが ぶじで うれしくなる。')],
 'bellreach-resident-reader-v1':[
  line('青灯書庫の本には、同じ言葉でも違う意味が書かれているよ。','Books in the Blue Lantern Library sometimes give different meanings to the same word.','せいとうしょこの ほんには、おなじ ことばでも ちがう いみが かかれているよ。'),
  line('古い記録を読む時は、書かれた日付にも目を向けてごらん。','When reading old records, look at the date as well.','ふるい きろくを よむときは、かかれた ひづけにも めを むけてごらん。'),
  line('面白いことを見つけたら、短い一文で残すのもいい記録だね。','When you find something interesting, a short sentence is a fine way to record it.','おもしろい ことを みつけたら、みじかい いちぶんで のこすのも いい きろくだね。'),
  line('物語を閉じたあと、登場人物の気持ちを考えるのが好きなんだ。','After closing a story, I like thinking about the characters’ feelings.','ものがたりを とじたあと、とうじょうじんぶつの きもちを かんがえるのが すきなんだ。')],
 'bellreach-resident-grower-v1':[
  line('放課後の温室で葉が少し大きくなると、見つけるだけで嬉しいな。','I get happy just noticing a leaf has grown in the glasshouse.','ほうかごの おんしつで はが すこし おおきくなると、みつけるだけで うれしいな。'),
  line('水をあげる前に土を触ると、植物の様子がよくわかるよ。','Touch the soil before watering and you can understand the plant better.','みずを あげるまえに つちを さわると、しょくぶつの ようすが よくわかるよ。'),
  line('小さな種を並べる時は、芽のための場所も残しておこうね。','When arranging tiny seeds, leave room for the sprouts.','ちいさな たねを ならべるときは、めの ための ばしょも のこしておこうね。'),
  line('収穫した野菜の色を見ているだけで元気になることもあるね。','Sometimes just seeing the colors of harvested vegetables cheers me up.','しゅうかくした やさいの いろを みているだけで げんきに なることも あるね。')],
 'grove-resident-host-v1':[
  line("木影の里では、葉の香りを使ったお茶を出すんだ。","Here in the grove, we serve tea scented with leaves.","こかげの さとでは、はの かおりを つかった おちゃを だすんだ。"),
  line("雨宿りの人が来ると、急いで席を温めるよ。","When someone comes in from the rain, I hurry to warm a seat.","あまやどりの ひとが くると、いそいで せきを あたためるよ。"),
  line("新しい料理を考える時は、まず香りを想像するんだ。","When planning a new dish, I first imagine its aroma.","あたらしい りょうりを かんがえるときは、まず かおりを そうぞうするんだ。"),
  line("森を歩いた後のお茶は、いつもよりおいしいね。","Tea tastes especially good after a walk in the woods.","もりを あるいたあとの おちゃは、いつもより おいしいね。")],
 'grove-resident-broker-v1':[
  line("木の実を包む布は、持ち帰って何度も使えるよ。","The cloth for wrapping nuts can be reused many times.","きのみを つつむ ぬのは、もちかえって なんども つかえるよ。"),
  line("小さな市場でも、遠い町の話はたくさん聞けるの。","Even at a small market, I hear many stories from distant towns.","ちいさな いちばでも、とおい まちの はなしは たくさん きけるの。"),
  line("売れ残った品の使い道を考えるのも楽しいわ。","It is fun to find uses for goods left over.","うれのこった しなの つかいみちを かんがえるのも たのしいわ。"),
  line("上手に値をつけるには、作った人の時間も考えたいね。","A fair price considers the time of the person who made it.","じょうずに ねを つけるには、つくった ひとの じかんも かんがえたいね。")],
 'grove-resident-smith-v1':[
  line("木の柄は手になじむまで、少しずつ削るんじゃ。","Carve a wooden handle little by little until it fits the hand.","きの えは てに なじむまで、すこしずつ けずるんじゃ。"),
  line("よい道具は、森で働く仲間の手も守ってくれる。","A good tool also protects our friends working in the woods.","よい どうぐは、もりで はたらく なかまの ても まもってくれる。"),
  line("古い金具を直すと、昔の仕事を思い出すな。","Repairing an old fitting reminds me of my earlier work.","ふるい かなぐを なおすと、むかしの しごとを おもいだすな。"),
  line("今日は作業台を磨いて、明日の仕事に備えよう。","Today I will polish the workbench to prepare for tomorrow.","きょうは さぎょうだいを みがいて、あしたの しごとに そなえよう。")],
 'grove-resident-keeper-v1':[
  line("森の道は同じに見えても、木橋と石を覚えると迷わないよ。","Woodland paths may look alike, but bridges and stones make good landmarks.","もりの みちは おなじに みえても、きばしと いしを おぼえると まよわないよ。"),
  line("風が強い日は、枝の落ちる場所にも気をつけてね。","When the wind is strong, watch for falling branches.","かぜが つよい ひは、えだの おちる ばしょにも きを つけてね。"),
  line("帰ってきたら、見つけたものを一つ教えてほしいな。","When you return, tell me one thing you discovered.","かえってきたら、みつけた ものを ひとつ おしえてほしいな。"),
  line("散歩の時は足音を静かにすると、小鳥が見つかるかも。","Quiet footsteps on a walk may help you spot little birds.","さんぽの ときは あしおとを しずかにすると、ことりが みつかるかも。")],
 'grove-resident-reader-v1':[
  line("落ち葉をしおりにすると、読んだ日の景色まで思い出せるね。","A leaf used as a bookmark can bring back the scenery of the day you read.","おちばを しおりにすると、よんだ ひの けしきまで おもいだせるね。"),
  line("森の植物には、昔の物語に出てくる名前もあるんだ。","Some woodland plants have names that appear in old stories.","もりの しょくぶつには、むかしの ものがたりに でてくる なまえも あるんだ。"),
  line("本の余白には、あとで調べたい疑問を書いておくよ。","I write questions to investigate later in the margins of books.","ほんの よはくには、あとで しらべたい ぎもんを かいておくよ。"),
  line("木漏れ日の下では、同じ一文も少し違って聞こえるね。","A sentence feels a little different in the sunlight through the trees.","こもれびの したでは、おなじ いちぶんも すこし ちがって きこえるね。")],
 'grove-resident-grower-v1':[
  line("木苺を育てるなら、葉の裏までよく見てあげようね。","When growing berries, remember to look at the undersides of the leaves.","きいちごを そだてるなら、はの うらまで よく みてあげようね。"),
  line("小さな芽が育つ場所には、光と水の両方が必要だよ。","Little sprouts need both light and water where they grow.","ちいさな めが そだつ ばしょには、ひかりと みずの りょうほうが ひつようだよ。"),
  line("種を選ぶ日は、次にどんな庭にしたいか考えるの。","When selecting seeds, I imagine the garden I want next.","たねを えらぶ ひは、つぎに どんな にわに したいか かんがえるの。"),
  line("森のお花を見ていると、庭の色合わせも思いつくね。","Looking at woodland flowers gives me ideas for colors in the garden.","もりの おはなを みていると、にわの いろあわせも おもいつくね。")],
};

// The four actual game weeks, not the real-world month. Topics reflect local
// landmarks and existing seasonal systems. No reward, weather or time is set.
const REGIONAL_SEASON:Record<Biome,readonly [Text,Text,Text,Text]>={
 academy:[
  line('芽吹きの週は、温室で新しい葉を探すのが楽しいね。','During the week of sprouts, look for new leaves in the glasshouse.','めぶきの しゅうは、おんしつで あたらしい はを さがすのが たのしいね。'),
  line('雨巡りの週は、書庫でゆっくり本を開くのもいいね。','The week of showers is a lovely time to open a book in the library.','あめめぐりの しゅうは、しょこで ゆっくり ほんを ひらくのも いいね。'),
  line('実り市の週は、市場で食材を見比べるのが楽しみだね。','During harvest market week, comparing ingredients at the market is fun.','みのりいちの しゅうは、いちばで しょくざいを みくらべるのが たのしみだね。'),
  line('霜の週は、紅茶の工房の温かい飲み物が恋しくなるね。','In the week of frost, I crave a warm drink from the tea workshop.','しもの しゅうは、こうちゃの こうぼうの あたたかい のみものが こいしくなるね。')],
 grove:[
  line('芽吹きの週は、木橋から小さな葉を探してみてね。','During the week of sprouts, try spotting tiny leaves from the footbridge.','めぶきの しゅうは、きばしから ちいさな はを さがしてみてね。'),
  line('雨巡りの週の薬園は、水の音を聞くのが楽しみだよ。','I enjoy listening to the water in the rain garden during the week of showers.','あめめぐりの しゅうの やくえんは、みずの おとを きくのが たのしみだよ。'),
  line('実り市の週には、樹冠の市で森の味を見つけたいね。','In harvest market week, I want to find woodland flavors in the canopy market.','みのりいちの しゅうには、じゅかんの いちで もりの あじを みつけたいね。'),
  line('霜の週の森では、暖かくして木橋の宿で休みたいね。','In the frosty woodland week, I like warming up at the footbridge inn.','しもの しゅうの もりでは、あたたかくして きばしの やどで やすみたいね。')],
 coast:[
  line('芽吹きの週は、岬の小さな草にも目を向けてみよう。','During the week of sprouts, look out for small plants on the headland.','めぶきの しゅうは、みさきの ちいさな くさにも めを むけてみよう。'),
  line('雨巡りの週は魚がよく釣れるから、食堂の献立も楽しみだ。','Fish are plentiful in the week of showers, which makes the kitchen menu exciting.','あめめぐりの しゅうは さかなが よく つれるから、しょくどうの こんだても たのしみだ。'),
  line('実り市の週は、浮き市から何を食堂へ持ち帰ろうかな。','I wonder what to take home to the kitchen from the floating market in harvest week.','みのりいちの しゅうは、うきいちから なにを しょくどうへ もちかえろうかな。'),
  line('霜の週は海からの風も考えて、一枚多く羽織るといいね。','During the week of frost, consider the sea wind and wear an extra layer.','しもの しゅうは うみからの かぜも かんがえて、いちまい おおく はおると いいね。')],
 alpine:[
  line('芽吹きの週には、山道の足元にも小さな変化を探したいな。','During the week of sprouts I like looking for tiny changes along mountain paths.','めぶきの しゅうには、やまみちの あしもとにも ちいさな へんかを さがしたいな。'),
  line('雨巡りの週の山道は、急がず足場を選んで歩きたいね。','During the week of showers, I take my time choosing footing on mountain paths.','あめめぐりの しゅうの やまみちは、いそがず あしばを えらんで あるきたいね。'),
  line('実り市の週に山の市へ行くなら、温かい食材も探してみよう。','If you visit the mountain market in harvest week, look for food that will warm you.','みのりいちの しゅうに やまの いちへ いくなら、あたたかい しょくざいも さがしてみよう。'),
  line('霜の週は遠出を急がず、稜線の宿でひと息つくのがいい。','In the week of frost, take your time traveling and rest at the ridge inn.','しもの しゅうは とおでを いそがず、りょうせんの やどで ひといき つくのが いい。')],
 ember:[
  line('芽吹きの週は、赤岩の隙間にも植物を見つけると嬉しいね。','In the week of sprouts, finding plants between red rocks is a joy.','めぶきの しゅうは、あかいわの すきまにも しょくぶつを みつけると うれしいね。'),
  line('雨巡りの週は、峡谷の道を歩く前に天気を確かめたいね。','During the week of showers, check the weather before following a canyon road.','あめめぐりの しゅうは、きょうこくの みちを あるくまえに てんきを たしかめたいね。'),
  line('実り市の週は、夕映えの市でいつもと違う食べ物を探そう。','In harvest market week, look for something different to eat at the dusk bazaar.','みのりいちの しゅうは、ゆうばえの いちで いつもと ちがう たべものを さがそう。'),
  line('霜の週は峡谷でも油断せず、宿で温かい食事を取ろうね。','Even in the canyon during the week of frost, make time for a warm meal at the inn.','しもの しゅうは きょうこくでも ゆだんせず、やどで あたたかい しょくじを とろうね。')],
 sky:[
  line('芽吹きの週は空の庭にも、新しい緑を見つけたくなるね。','During the week of sprouts, I want to find fresh greenery in sky gardens too.','めぶきの しゅうは そらの にわにも、あたらしい みどりを みつけたくなるね。'),
  line('雨巡りの週は、出発前に気象台のことも思い出してね。','In the week of showers, think about checking the observatory before departure.','あめめぐりの しゅうは、しゅっぱつまえに きしょうだいの ことも おもいだしてね。'),
  line('実り市の週は月糸の市場で、小さな贈り物も探したいな。','During harvest market week, I like searching the moonthread market for little gifts.','みのりいちの しゅうは つきいとの いちばで、ちいさな おくりものも さがしたいな。'),
  line('霜の週は雲海茶房で、温かいカップを手にしたいね。','During the week of frost, I want a warm cup at the cloud tea house.','しもの しゅうは うんかいさぼうで、あたたかい カップを てにしたいね。')],
};
const REGIONAL_WEATHER:Record<Biome,readonly [Text,Text,Text]>={
 academy:[
  line('今日は晴れだね。広場の時計もよく見える。','It is clear today. The square clock is easy to see.','きょうは はれだね。ひろばの とけいも よく みえる。'),
  line('小雨の日は、帰る前に濡れた荷を拭いておこう。','On a drizzly day, wipe wet luggage before heading home.','こさめの ひは、かえるまえに ぬれた にを ふいておこう。'),
  line('今日は霞が出ているね。遠い目印より近くを見ながら歩こう。','There is haze today. Walk using nearby rather than distant landmarks.','きょうは かすみが でているね。とおい めじるしより ちかくを みながら あるこう。')],
 grove:[
  line('木漏れ日がきれいだね。森の道はゆっくり歩きたいな。','The dappled sunlight is lovely. I want to walk slowly on the forest paths.','こもれびが きれいだね。もりの みちは ゆっくり あるきたいな。'),
  line('霧の日は、木橋の手前の目印をよく覚えておこうね。','On a foggy day, remember the landmarks before the footbridge.','きりの ひは、きばしの てまえの めじるしを よく おぼえておこうね。'),
  line('通り雨が過ぎるまで、木陰でひと息つこうか。','Shall we take a break in the shade until the shower passes?','とおりあめが すぎるまで、こかげで ひといき つこうか。')],
 coast:[
  line('潮風が吹いているね。港の旗もよく揺れている。','A sea breeze is blowing. The flags at the harbor are fluttering.','しおかぜが ふいているね。みなとの はたも よく ゆれている。'),
  line('曇りの日の海は、晴れの日とは違う色に見えるね。','The sea looks a different color on an overcast day.','くもりの ひの うみは、はれの ひとは ちがう いろに みえるね。'),
  line('晴れ間がのぞいたね。波止場から空を眺めたくなるよ。','The sky has cleared a little. I want to watch it from the pier.','はれまが のぞいたね。はとばから そらを ながめたくなるよ。')],
 alpine:[
  line('快晴の山は眺めがいいけれど、足元も忘れず見ようね。','The mountain view is wonderful in clear weather, but remember to watch your footing.','かいせいの やまは ながめが いいけれど、あしもとも わすれず みようね。'),
  line('雪が降っているね。温かい休み場所を先に考えておこう。','It is snowing. Plan for a warm resting place.','ゆきが ふっているね。あたたかい やすみばしょを さきに かんがえておこう。'),
  line('薄曇りでも稜線の形が見えるうちに覚えておこうね。','Even under thin clouds, memorize the ridge while you can see it.','うすぐもりでも りょうせんの かたちが みえるうちに おぼえておこうね。')],
 ember:[
  line('乾いた風が吹く日は、水分を忘れず休憩しよう。','On dry windy days, take breaks and remember to drink.','かわいた かぜが ふくひは、すいぶんを わすれず きゅうけいしよう。'),
  line('夕立の時は急がず、雨宿りできる所を探そうね。','In a sudden shower, take your time and find a place to shelter.','ゆうだちの ときは いそがず、あまやどりできる ところを さがそうね。'),
  line('快晴の日は赤岩が明るいね。日陰にも目を向けてみよう。','Red rocks shine on a clear day. Look out for shade too.','かいせいの ひは あかいわが あかるいね。ひかげにも めを むけてみよう。')],
 sky:[
  line('青空が広がっているよ。空橋からの眺めも楽しみだね。','Blue sky stretches above us. The skybridge view should be lovely.','あおぞらが ひろがっているよ。そらばしからの ながめも たのしみだね。'),
  line('上昇気流があるね。空橋を渡る時は落ち着いて歩こう。','There is an updraft. Cross the skybridge calmly.','じょうしょうきりゅうが あるね。そらばしを わたるときは おちついて あるこう。'),
  line('雲海の日は、遠くが白く見えるね。近い目印を覚えておこう。','Distant views look white in the cloud sea. Remember nearby landmarks.','うんかいの ひは、とおくが しろく みえるね。ちかい めじるしを おぼえておこう。')],
};
const RELATION_STORY:readonly Text[]=[
 line('長い旅なら、初めて会った人にも気軽に話しかけていいんだよ。','On a long journey, it is fine to greet someone you have just met.','ながい たびなら、はじめて あった ひとにも きがるに はなしかけて いいんだよ。'),
 line('また会って話せると、町の暮らしが少し近く感じるね。','Meeting and talking again makes town life feel a little closer.','また あって はなせると、まちの くらしが すこし ちかく かんじるね。'),
 line('気の置けない相手と話す時間は、旅の楽しみの一つだね。','Time spent talking with someone you trust is one of the pleasures of traveling.','きの おけない あいてと はなす じかんは、たびの たのしみの ひとつだね。'),
];
const MEMORY_STORY:readonly Text[]=[
 line('前に話したことを思い出すと、同じ町でも新しく見えるね。','Remembering an earlier conversation makes the same town feel new.','まえに はなしたことを おもいだすと、おなじ まちでも あたらしく みえるね。'),
 line('仕事と食事と休憩、いろいろな時間に話したことが懐かしいよ。','I remember fondly our conversations at different times of day.','しごとと しょくじと きゅうけい、いろいろな じかんに はなしたことが なつかしいよ。'),
 line('一緒に見た景色を、ふとした時に思い出すよ。','At unexpected moments I remember the views we saw together.','いっしょに みた けしきを、ふとしたときに おもいだすよ。'),
];
const GUEST_MEMORY:readonly Text[]=[
 line('この町でこうして話せてよかった。次の行き先も楽しみだね。','I am glad we can talk here. I look forward to the next destination.','この まちで こうして はなせて よかった。つぎの いきさきも たのしみだね。'),
 line('前にも話したね。また会えるのも旅の楽しみなんだ。','We have spoken before. Meeting again is one of the joys of travel.','まえにも はなしたね。また あえるのも たびの たのしみなんだ。'),
 line('前に手に取った品も、暮らしの役に立っているといいな。','I hope the goods you chose before are useful in your daily life.','まえに てに とった しなも、くらしの やくに たっていると いいな。'),
];

const INTEREST_TALK:readonly Text[]=[
 line('今度、おいしい料理の作り方を教え合おう。','Let us share our favorite recipes sometime.','こんど、おいしい りょうりの つくりかたを おしえあおう。'),
 line('旅の記録は、後から読むと新しい発見があるんだ。','Reading old travel journals brings new discoveries.','たびの きろくは、あとから よむと あたらしい はっけんが あるんだ。'),
 line('ここには風の音もあるし、いい音楽が聞こえそうだね。','With the sound of the wind here, I can almost hear music.','ここには かぜの おとも あるし、いい おんがくが きこえそうだね。'),
 line('手作りの品は、作った人の気持ちが伝わるよ。','Handmade things carry the feelings of their makers.','てづくりの しなは、つくった ひとの きもちが つたわるよ。'),
 line('小さな鉢植えでも、大切に育てると嬉しいね。','Even a little potted plant is a joy to nurture.','ちいさな はちうえでも、たいせつに そだてると うれしいね。'),
 line('古い物語の中には、今にもつながる知恵があるよ。','Old stories contain wisdom that still matters today.','ふるい ものがたりの なかには、いまにも つながる ちえが あるよ。'),
];
const INTERESTS=['料理を学ぶ','旅の記録','音楽を聴く','工芸品を集める','庭を育てる','古い物語を読む'];
const BIOME_KANA:Record<Biome,string>={academy:'がくえんがい',grove:'じゅりん',coast:'かいがん',alpine:'こうざん',ember:'あかいわきょうこく',sky:'うきしま'};
const EVENT_TALK:Record<Exclude<ResidentVoiceEvent,'talk'>,Pair>={
 gift:[line('ありがとう。大切に使わせてもらうね。','Thank you. I will put this to good use.','ありがとう。たいせつに つかわせて もらうね。'),line('気にかけてくれて嬉しいよ。','It makes me happy that you thought of me.','きに かけてくれて うれしいよ。')],
 assist:[line('手を貸してくれて助かったよ。','Your help was welcome.','てを かしてくれて たすかったよ。'),line('少し休んでから、また次のことを考えよう。','Let us rest before thinking about the next thing.','すこし やすんでから、また つぎの ことを かんがえよう。')],
 recruit:[line('一緒に旅ができるんだね。楽しみだよ。','We can travel together. I look forward to it.','いっしょに たびが できるんだね。たのしみだよ。'),line('困ったときは、声をかけてね。','Call on me if you need help.','こまった ときは、こえを かけてね。')],
 'guest-talk':[line('旅先では、その町にしかない景色に出会えるんだ。','Every town on the road has a landscape of its own.','たびさきでは、その まちにしかない けしきに であえるんだ。'),line('次に会うときには、また旅の話をしようね。','Let us exchange more stories next time we meet.','つぎに あう ときには、また たびの はなしを しようね。')],
 'guest-trade':[line('選んでくれてありがとう。旅先の品を楽しんでね。','Thank you for choosing it. Enjoy this good from my travels.','えらんでくれて ありがとう。たびさきの しなを たのしんでね。'),line('また珍しい品を見つけたら持ってくるよ。','I will bring something unusual next time I find it.','また めずらしい しなを みつけたら もってくるよ。')],
 visit:[line('招いてくれてありがとう。素敵な場所だね。','Thank you for inviting me. This is a lovely place.','まねいてくれて ありがとう。すてきな ばしょだね。'),line('今日の見学、良い思い出になったよ。','Today’s visit has become a lovely memory.','きょうの けんがく、よい おもいでに なったよ。')],
 travel:[line('この景色を一緒に見られて良かった。','I am glad we saw this view together.','この けしきを いっしょに みられて よかった。'),line('いつか、この旅のことをまた話そうね。','Let us talk about this trip again someday.','いつか、この たびの ことを また はなそうね。')],
};
const EVENT_ORDER:readonly ResidentVoiceEvent[]=['talk','gift','assist','recruit','guest-talk','guest-trade','visit','travel'];
const MOMENT_INDEX:Record<Moment,number>={work:0,meal:1,rest:2};
function personalTopic(s:Adventure,resident:Resident,event:ResidentVoiceEvent,moment:Moment,known:number):Text{
 const art=individualResidentArt(resident.id,resident.role);
 const stories=art&&INDIVIDUAL_STORIES[art.file];
 const visit=dayAt(s.time)-1+MOMENT_INDEX[moment]+Math.floor(known/3)+EVENT_ORDER.indexOf(event);
 // A fixed initial offset, then a new topic for a new day, moment or trust
 // band. Replay/locale change never rolls a different conversation.
 return stories?stories[(hash(resident.id+'/story')+visit)%stories.length]:
  MOMENT_TALK[resident.role][moment][(hash(resident.id+'/talk')+visit)%2];
}
function localContext(s:Adventure,resident:Resident,hobby:Text,known:number,guest:boolean):Text{
 const day=dayAt(s.time),biome=townAt(s.location).biome;
 const season=SEASONS.indexOf(seasonAt(s.time));
 const friend=s.friends[resident.id],contact=s.guestContacts?.[resident.id];
 // The week changes in actual game time. Rotate contexts during each week
 // without inventing a memory, visit, home, trade, or environmental state.
 switch((day-1)%4){
  case 0:return REGIONAL_SEASON[biome][season];
  case 1:return REGIONAL_WEATHER[biome][weatherIndexAt(s.location,s.time)];
  case 2:return hobby;
  default:
   if(guest)return GUEST_MEMORY[contact?.trades?2:contact?.talks?1:0];
   if(friend?.travelMemory)return MEMORY_STORY[2];
   if(friend?.dailyMoments===7)return MEMORY_STORY[1];
   if(friend?.dailyMoments)return MEMORY_STORY[0];
   return RELATION_STORY[known>=4?2:known>=2?1:0];
 }
}
export function frontierResidentLines(s:Adventure,resident:Resident,event:ResidentVoiceEvent,origin?:Biome):readonly Text[]{
 const interest=residentIdentity(resident,s.location,origin).interest[0];
 const hobby=INTEREST_TALK[INTERESTS.indexOf(interest)]??INTEREST_TALK[0];
 const guest=event==='guest-talk'||event==='guest-trade';
 const contact=s.guestContacts?.[resident.id];
 const known=guest?Math.min(8,(contact?.talks??0)+(contact?.trades??0)):s.friends[resident.id]?.trust??0;
 const moment=guest?'work':residentMoment(resident,s.time)??'rest';
 const topic=personalTopic(s,resident,event,moment,known);
 const context=localContext(s,resident,hobby,known,guest);
 if(event==='guest-talk'&&origin){
  const name=BIOMES[origin].name;
  const first=contact?.talks?GUEST_MEMORY[1]:contact?.trades?GUEST_MEMORY[2]:
   line(name[0]+'から旅をしてきたんだ。','I have traveled from '+name[1]+'.',BIOME_KANA[origin]+'から たびを してきたんだ。');
  // Keep four readable pages, and avoid repeating the reunion line within
  // the same exchange when today's context is also the contact history.
  return [first,topic,context===first?REGIONAL_SEASON[townAt(s.location).biome][SEASONS.indexOf(seasonAt(s.time))]:context,EVENT_TALK[event][1]];
 }
 if(event!=='talk'){
  const [first,second]=EVENT_TALK[event];
  // Existing accepted action owns all relationship/economy changes; pages
  // contain words only. The topic is selected from the pre-action snapshot.
  return [first,topic,guest&&contact?.trades&&event==='guest-trade'?GUEST_MEMORY[2]:second];
 }
 // Preserve the first journal page and the existing trust/day-part story.
 const first=residentDialogue(s,resident)??MOMENT_TALK[resident.role][moment][topic===MOMENT_TALK[resident.role][moment][0]?1:0];
 return [first,topic,context];
}
export function frontierResidentReading(copy:Text):string{
 // Use the existing Japanese Chibi frontend's kanji reading and standard
 // accent dictionary. The localized UI may show EN or kana independently.
 return copy[0].normalize('NFKC').trim();
}
