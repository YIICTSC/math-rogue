import {BIOMES, RESIDENT_ROLES, type ResidentRole, type Text, type Biome} from './content';
import type {Adventure} from './state';
import {dayAt, hash, type Resident} from './world';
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
export function frontierResidentLines(s:Adventure,resident:Resident,event:ResidentVoiceEvent,origin?:Biome):readonly Text[]{
 const interest=residentIdentity(resident,s.location,origin).interest[0];
 const hobby=INTEREST_TALK[INTERESTS.indexOf(interest)]??INTEREST_TALK[0];
 if(event!=='talk'){
  const [first,second]=EVENT_TALK[event];
  if(event==='guest-talk'&&origin){
   const name=BIOMES[origin].name;
   return [line(name[0]+'から旅をしてきたんだ。','I have traveled from '+name[1]+'.',BIOME_KANA[origin]+'から たびを してきたんだ。'),first,hobby,second];
  }
  return [first,hobby,second];
 }
 const moment=residentMoment(resident,s.time)??'rest';
 const known=s.friends[resident.id]?.trust??0;
 const first=residentDialogue(s,resident)??RESIDENT_ROLES[resident.role].lines[Math.min(2,Math.floor(known/3))];
 const next=MOMENT_TALK[resident.role][moment][(hash(resident.id+'/talk')+dayAt(s.time))%2];
 return [first,next,hobby];
}
export function frontierResidentReading(copy:Text):string{
 // Use the existing Japanese Chibi frontend's kanji reading and standard
 // accent dictionary. The localized UI may show EN or kana independently.
 return copy[0].normalize('NFKC').trim();
}
