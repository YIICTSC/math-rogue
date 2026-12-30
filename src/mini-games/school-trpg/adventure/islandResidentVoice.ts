import type {Text} from './content';
import type {FrontierHeroVoice} from './frontierHeroVoice';
import {ISLAND_RESIDENTS,residentPortrait,residentRoutine,islandDay,type OneBlock,type IslandAction,type ResidentId,type IslandJob} from './oneBlockState';

type ResidentAction=Extract<IslandAction,{type:'invite'|'talk'|'gift'|'commission'|'work-plan'|'market-request'}>;
type VoicePreset=readonly [FrontierHeroVoice['voice'],number,number,number];
// These are the two authored island NPC identities, never the player character.
// Profile only the NPC art actually presented; the alt art is selected by the
// existing duplicate-portrait avoidance rule. No new identity or save field.
const VOICES:Record<ResidentId,Readonly<Record<string,VoicePreset>>>={
 koharu:{f3:['mio',.98,1.01,-.10],f4:['mio',1.04,1.05,.02]},
 sora:{m4:['yamato',.94,.94,-.18],m5:['yamato',1.00,1.01,-.09]},
};
export function islandResidentVoice(s:OneBlock,id:ResidentId):FrontierHeroVoice{
 const [voice,pitch,tempo,tone]=VOICES[id][residentPortrait(s,id)]??VOICES[id][ISLAND_RESIDENTS[id].portrait];
 return {version:1,enabled:true,voice,pitch,tempo,tone,volume:.91};
}
export const islandResidentSubject=(id:ResidentId)=>({id:'one-block-resident/'+id,name:ISLAND_RESIDENTS[id].name});
const l=(ja:string,en:string,kana:string):Text=>[ja,en,kana];
type Pair=readonly [Text,Text];
const INTRO:Record<ResidentId,Pair>={
 koharu:[l('ここに住んでもいいの？ ありがとう！','May I live here? Thank you!','ここに すんでも いいの？ ありがとう！'),l('一緒に、緑でいっぱいの島にしていこうね。','Let us fill this island with green together.','いっしょに、みどりで いっぱいの しまに していこうね。')],
 sora:[l('居場所を用意してくれたんだな。ありがとう。','You made a place for me. Thank you.','いばしょを よういして くれたんだな。ありがとう。'),l('この島がもっと丈夫になるよう、力を貸すよ。','I will help make this island sturdier.','この しまが もっと じょうぶに なるよう、ちからを かすよ。')],
};
const TALK:Record<ResidentId,Pair>={
 koharu:[l('空の島にも根を張れるんだね。ここで育つ植物が楽しみ！','Even a sky island can grow roots. I cannot wait to see the plants!','そらの しまにも ねを はれるんだね。ここで そだつ しょくぶつが たのしみ！'),l('星核の光を浴びた種、元気そう。私も菜園を手伝うよ。','Seeds in the core’s light look lively. I can help in the garden.','せいかくの ひかりを あびた たね、げんきそう。わたしも さいえんを てつだうよ。')],
 sora:[l('空の風を読むと板の組み方も変わる。面白い島だな。','The sky winds change how I join boards. What an interesting island.','そらの かぜを よむと いたの くみかたも かわる。おもしろい しま だな。'),l('道具を大切にする君なら、一緒に丈夫な足場を作れそうだ。','You care for your tools. We could build sturdy platforms together.','どうぐを たいせつに する きみなら、いっしょに じょうぶな あしばを つくれそうだ。')],
};
type Moment='work'|'meal'|'rest';
const MOMENT:Record<ResidentId,Record<Moment,Pair>>={
 koharu:{
  work:[l('芽が出る瞬間を見ると、いつも嬉しくなるんだ。','Seeing a seed sprout always makes me happy.','めが でる しゅんかんを みると、いつも うれしく なるんだ。'),l('種をまいた日を覚えておこう。実る日が楽しみだね。','Remember the day we sowed the seeds. The harvest is something to look forward to.','たねを まいた ひを おぼえておこう。みのる ひが たのしみだね。')],
  meal:[l('お昼はゆっくり食べたいな。作物も休む時間がいるもの。','I want a peaceful lunch. Even plants need time to rest.','おひるは ゆっくり たべたいな。さくもつも やすむ じかんが いるもの。'),l('島から見える雲、ふわふわのパンみたい！','The clouds look like soft bread from here!','しまから みえる くも、ふわふわの パンみたい！')],
  rest:[l('この場所で、季節ごとに違う花が咲いたら素敵だね。','Wouldn’t it be lovely to see different flowers in each season here?','この ばしょで、きせつごとに ちがう はなが さいたら すてきだね。'),l('夕方の風は優しいね。明日も良い日になりそう。','The evening breeze is gentle. Tomorrow should be a lovely day too.','ゆうがたの かぜは やさしいね。あしたも よい ひに なりそう。')],
 },
 sora:{
  work:[l('板の木目をよく見れば、つなぎ方のヒントが見つかる。','Look closely at the wood grain for clues on how to join it.','いたの きめを よく みれば、つなぎかたの ヒントが みつかる。'),l('急ぐより、しっかり確かめて作る方がいいよ。','It is better to check your work carefully than to hurry.','いそぐより、しっかり たしかめて つくる ほうが いいよ。')],
  meal:[l('仕事の合間に食べるごはんは格別だな。','Food tastes especially good during a break from work.','しごとの あいまに たべる ごはんは かくべつだな。'),l('腹ごしらえが済んだら、次の作業を考えよう。','Once we have eaten, let us plan our next task.','はらごしらえが すんだら、つぎの さぎょうを かんがえよう。')],
  rest:[l('道具も休ませてやらないとな。明日の仕事に備えよう。','Tools need a rest too. Let us get ready for tomorrow.','どうぐも やすませて やらないとな。あしたの しごとに そなえよう。'),l('足場が増えるたび、眺めも少しずつ変わる。','The view changes bit by bit as the platform grows.','あしばが ふえるたび、ながめも すこしずつ かわる。')],
 },
};
const GIFT:Record<ResidentId,Pair>={
 koharu:[l('わあ、穀物！ 菜園の次の季節も楽しみ。ありがとう。','Grain! I look forward to the next season in the garden. Thank you.','わあ、こくもつ！ さいえんの つぎの きせつも たのしみ。ありがとう。'),l('分けてくれる気持ちが、とっても嬉しいよ。','It makes me happy that you want to share.','わけて くれる きもちが、とっても うれしいよ。')],
 sora:[l('仕事のあとの食事は格別だ。ありがたくいただくよ。','A meal after work is the best. Much appreciated.','しごとの あとの しょくじは かくべつだ。ありがたく いただくよ。'),l('次に道具を整えるときも、しっかりやるさ。','I will take good care of the tools next time too.','つぎに どうぐを ととのえる ときも、しっかり やるさ。')],
};
const JOB:Record<IslandJob,Pair>={
 plant:[l('種まきは済んだよ。あとは芽が出るのを待とう。','The seeds are planted. Now we wait for them to sprout.','たねまきは すんだよ。あとは めが でるのを まとう。'),l('土も水も大切にしながら育てようね。','Let us take care of both the soil and water.','つちも みずも たいせつに しながら そだてようね。')],
 harvest:[l('実った作物を収穫したよ。今回もいい実りだね。','The crops have been harvested. What a good yield.','みのった さくもつを しゅうかくしたよ。こんかいも いい みのりだね。'),l('次の種まきも楽しみだね。','I look forward to the next planting too.','つぎの たねまきも たのしみだね。')],
 boards:[l('板材の加工が終わったぞ。使えるように揃えておいた。','The boards are finished. They are ready to use.','いたざいの かこうが おわったぞ。つかえるように そろえておいた。'),l('次に作るものを考えるのも楽しみだな。','It is fun to think of what we will build next.','つぎに つくる ものを かんがえるのも たのしみだな。')],
 bake:[l('保存食が焼き上がったよ。香ばしいね。','The provisions are baked. They smell wonderful.','ほぞんしょくが やきあがったよ。こうばしいね。'),l('作業の合間に、少しずつ食べようね。','Let us enjoy a little during breaks from work.','さぎょうの あいまに、すこしずつ たべようね。')],
};
const PLAN:Record<'on'|'off',Pair>={
 on:[l('仕事の予定、覚えておくね。材料がそろったら取りかかるよ。','I will remember the schedule and begin when supplies are ready.','しごとの よてい、おぼえて おくね。ざいりょうが そろったら とりかかるよ。'),l('今日の作業が終わったら、次はまた別の日だね。','Once today’s work is done, the next job will be on another day.','きょうの さぎょうが おわったら、つぎは また べつの ひだね。')],
 off:[l('定期の仕事はいったん休みだね。了解したよ。','The scheduled job is paused. Understood.','ていきの しごとは いったん やすみだね。りょうかいしたよ。'),l('また必要になったら声をかけてね。','Let me know if you need me again.','また ひつように なったら こえを かけてね。')],
};
const REQUEST:Record<ResidentId,Pair>={
 koharu:[l('頼んでいた資材が届いたね。ありがとう！','The supplies I asked for arrived. Thank you!','たのんでいた ざいりょうが とどいたね。ありがとう！'),l('大切に使って、島でも役立てていくね。','I will use them carefully to help the island.','たいせつに つかって、しまでも やくだてていくね。')],
 sora:[l('頼んでいた資材だな。助かったよ。','Those are the supplies I needed. Much appreciated.','たのんでいた ざいりょうだな。たすかったよ。'),l('遠いところの品は、使い道を考えるのも楽しいな。','It is fun to consider how to use goods from far away.','とおい ところの しなは、つかいみちを かんがえるのも たのしいな。')],
};
export function isIslandResidentVoiceAction(action:IslandAction):action is ResidentAction{
 return action.type==='invite'||action.type==='talk'||action.type==='gift'||action.type==='commission'||action.type==='work-plan'||action.type==='market-request';
}
export function islandResidentLines(s:OneBlock,action:ResidentAction):readonly Text[]{
 const id=action.id,resident=s.residents[id],routine=residentRoutine(s,id),hour=s.time%24;
 const activity=routine?.activity[0];
 const moment:Moment=activity==='共同食堂で夕食中'||hour===12?'meal':routine?.working||activity==='共同育苗舎で種を育てている'||activity==='宿で接客中'?'work':'rest';
 const daily=MOMENT[id][moment][(islandDay(s)+(id==='sora'?1:0))%2];
 switch(action.type){
  case 'invite':return [...INTRO[id],daily];
  case 'talk':return [TALK[id][(resident?.trust??0)>=3?1:0],daily,MOMENT[id][moment][(islandDay(s)+(id==='sora'?0:1))%2]];
  case 'gift':return [...GIFT[id],daily];
  case 'commission':return [...JOB[action.job],daily];
  case 'work-plan':return [...PLAN[action.payment==='off'?'off':'on'],daily];
  case 'market-request':return [...REQUEST[id],daily];
 }
}

/** Retain the standard Chibi Japanese reader while spelling the island's
 * fictional resource explicitly. Context still receives the untouched line. */
export const islandResidentReading=(copy:Text)=>copy[0].normalize('NFKC').replace(/星核/g,'せいかく').trim();
