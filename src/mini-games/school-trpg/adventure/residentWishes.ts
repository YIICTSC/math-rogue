// Personal projects, decided by the real resident's profession and home region.
// No commission reset: the promise and its fulfillment belong to this named person.
import type { Good, Goods, ResidentRole, Text } from './content';
import type { Adventure, Friend } from './state';
import { addressKey, residentRoutine, residentsAt, townAt, type Address, type Resident } from './world';

export type ResidentWishRecord={acceptedAt:number;completedAt?:number};
export type Wish={
  title:Text; ask:Text; success:Text;
  costs: readonly (readonly [Good,number])[];
  hp:number;focus:number;
};
const WISHES:Record<ResidentRole,readonly [Wish,Wish]>={
 host:[{
   title:['遅い旅人の食卓','The late traveler’s table','おそい たびびとの しょくたく'],
   ask:['夜遅く戻る人にも温かい夕食を残したい。保存がきく根菜と弁当を用意してくれない？','I want late arrivals to find supper waiting. Bring lasting root vegetables and a hot meal.','よる おそく もどる ひとにも あたたかい ゆうしょくを のこしたい。こんさいと べんとうを よういしてくれない？'],
   success:['食卓の明かりを少し長く灯すことにしたよ。今度はゆっくり話そうね。','We will keep the table lit a little longer. Come sit and talk with me.','しょくたくの あかりを すこし ながく ともすよ。こんどは ゆっくり はなそうね。'],
   costs:[['vegetable',2],['ration',1]],hp:2,focus:0,
 },{
   title:['朝の甘い香り','A sweeter morning','あさの あまい かおり'],
   ask:['旅立つ人に焼き立ての朝食を振る舞いたい。穀物と蜂蜜があれば始められるよ。','I want to bake breakfast for departing travelers. Grain and honey will get us started.','たびだつ ひとに やきたての ちょうしょくを ふるまいたい。こくもつと はちみつが あれば はじめられるよ。'],
   success:['明日から早起きして焼くよ。きみもいつでも食卓においで。','I will bake early from tomorrow. You are always welcome at my table.','あしたから はやおきして やくよ。きみも いつでも しょくたくに おいで。'],
   costs:[['grain',2],['honey',1]],hp:2,focus:0,
 }],
 broker:[{
   title:['雨をしのぐ市場','Shelter for the market','あめを しのぐ いちば'],
   ask:['小さな店にも日よけがほしいね。張り布と支えをみんなで作りたい。','Small stalls need shade too. Let us make awnings and supports together.','ちいさな みせにも ひよけが ほしいね。はりぬのと ささえを みんなで つくりたい。'],
   success:['これで出店の少ない日も、ゆっくり話せるね。','Now even on quiet market days we can stop and talk.','これで みせの すくない ひも、ゆっくり はなせるね。'],
   costs:[['thread',2],['timber',1]],hp:0,focus:2,
 },{
   title:['おつりの使い道','Spare change, shared tea','おつりの つかいみち'],
   ask:['市の子どもたちも店主も座れる休憩席を作りたい。板とお茶菓子を集めよう。','I want a resting spot for sellers and children alike. Let us find wood and a sweet treat.','いちの こどもたちも てんしゅも すわれる きゅうけいせきを つくりたい。いたと おちゃがしを あつめよう。'],
   success:['今日の休憩は、帳簿を閉じておしゃべりしよう。','Today we can close the ledgers and just chat.','きょうの きゅうけいは、ちょうぼを とじて おしゃべりしよう。'],
   costs:[['timber',2],['berry',1]],hp:0,focus:2,
 }],
 smith:[{
   title:['夕暮れの工房灯','The smithy’s evening light','ゆうぐれの こうぼうとう'],
   ask:['細かな修理をする場所に灯りが足りない。鉱石で台を作り、灯油を届けてくれ。','The repair bench needs more light. Bring ore for a stand and some lamp oil.','こまかな しゅうりを する ばしょに あかりが たりない。こうせきで だいを つくり、とうゆを とどけてくれ。'],
   success:['影が消えた。手を休める時間もようやく取れそうだ。','The shadows are gone. Now we can spare some time to rest our hands.','かげが きえた。てを やすめる じかんも ようやく とれそうだ。'],
   costs:[['ore',2],['lantern',1]],hp:0,focus:2,
 },{
   title:['共同の修理台','A shared repair bench','きょうどうの しゅうりだい'],
   ask:['自分で道具を直したい人のために低い作業台を作る。丈夫な木材と鉱石が要るんだ。','Let us build a low bench for people who repair their own tools. I need sturdy timber and ore.','じぶんで どうぐを なおしたい ひとの ために ひくい さぎょうだいを つくる。じょうぶな もくざいと こうせきが いるんだ。'],
   success:['次は修理を教わりにおいで。手を休めて話すのもいいぞ。','Come learn repairs next time. Or just rest and talk.','つぎは しゅうりを おそわりに おいで。てを やすめて はなすのも いいぞ。'],
   costs:[['timber',2],['ore',1]],hp:0,focus:2,
 }],
 keeper:[{
   title:['ひと休みの道標','A wayfarer’s resting place','ひとやすみの みちしるべ'],
   ask:['見張りの交代場所に簡単な救護所を設けたい。野営道具と回復薬を用意できる？','I want a small aid station at our shift-change point. Can you bring a camp kit and tonic?','みはりの こうたいばしょに かんたんな きゅうごしょを もうけたい。やえいどうぐと かいふくやくを よういできる？'],
   success:['帰ってきた人がここで肩の力を抜ける。きみもそうするといい。','Returning travelers can relax here. So can you.','かえってきた ひとが ここで かたの ちからを ぬける。きみも そうすると いい。'],
   costs:[['fieldKit',1],['tonic',1]],hp:2,focus:0,
 },{
   title:['見張り番の灯り','A safer evening watch','みはりばんの あかり'],
   ask:['夜の交代時に足元を照らしたい。灯油と新しい柱を準備しよう。','Our evening watch needs lighting underfoot. Let us prepare oil and a new post.','よるの こうたいじに あしもとを てらしたい。とうゆと あたらしい はしらを じゅんびしよう。'],
   success:['夜道を歩く人にもこの明かりが届く。次の休憩もここで会おう。','The light will guide people at night. Meet me here at our next break.','よみちを あるく ひとにも この あかりが とどく。つぎの きゅうけいも ここで あおう。'],
   costs:[['lantern',2],['timber',1]],hp:2,focus:0,
 }],
 reader:[{
   title:['町の小さな資料箱','A little town archive','まちの ちいさな しりょうばこ'],
   ask:['壊れやすい遺物を町の子たちも見られるようにしたい。遺物片と包む魔糸を。','I want the children to see fragile relics too. Bring a shard and moonthread to wrap it.','こわれやすい いぶつを まちの こたちも みられるようにしたい。いぶつへんと つつむ まいとを。'],
   success:['新しい記録を開いたら、あなたと続きを話したいな。','When I open the new record, let us talk about what comes next.','あたらしい きろくを ひらいたら、あなたと つづきを はなしたいな。'],
   costs:[['relic',1],['thread',1]],hp:0,focus:2,
 },{
   title:['聞き書きの休憩席','A seat for oral histories','ききがきの きゅうけいせき'],
   ask:['長い昔話も落ち着いて聞ける席がほしい。木材と灯油を用意してほしいんだ。','I need a seat for listening to long stories. Please bring timber and lamp oil.','ながい むかしばなしも おちついて きける せきが ほしい。もくざいと とうゆを よういしてほしいんだ。'],
   success:['ここで聞くのは、昔話だけじゃない。今日のあなたの話もね。','We will hear more than old tales here. Your story today matters too.','ここで きくのは、むかしばなしだけじゃない。きょうの あなたの はなしもね。'],
   costs:[['timber',2],['lantern',1]],hp:0,focus:2,
 }],
 grower:[{
   title:['みんなの種箱','Seeds for everyone','みんなの たねばこ'],
   ask:['次の季節の種を旅人にも分けてあげたい。種と薬草を少しずつ集めよう。','I want to share next season’s seeds with travelers. Let us gather seeds and herbs.','つぎの きせつの たねを たびびとにも わけて あげたい。たねと やくそうを すこしずつ あつめよう。'],
   success:['芽が出る頃にまた訪ねてね。庭の話をしながら休もう。','Visit again when the sprouts come up. We can rest and talk about the garden.','めが でる ころに また たずねてね。にわの はなしを しながら やすもう。'],
   costs:[['seed',2],['herb',1]],hp:2,focus:0,
 },{
   title:['実りを分ける日','Sharing the harvest','みのりを わける ひ'],
   ask:['畑で採れた品を一人暮らしの人にも分けたい。根菜と木苺があれば籠を作れる。','I want to share produce with people who live alone. Roots and berries will fill a basket.','はたけで とれた しなを ひとりぐらしの ひとにも わけたい。こんさいと きいちごが あれば かごを つくれる。'],
   success:['種から始まった小さなつながりだね。きみも庭に寄っていって。','A tiny connection that began with a seed. Come by the garden anytime.','たねから はじまった ちいさな つながりだね。きみも にわに よっていって。'],
   costs:[['vegetable',2],['berry',1]],hp:2,focus:0,
 }],
};
export function residentWish(location:Address,resident:Resident):Wish {
  const biome=townAt(location).biome;
  return WISHES[resident.role][biome==='coast'||biome==='alpine'||biome==='sky'?1:0];
}
export function wishReady(friend:Friend|undefined){return !!friend && friend.trust>=4 && Boolean(friend.dailyMoments);}
export const wishHasGoods=(goods:Goods,wish:Wish)=>wish.costs.every(([id,n])=>goods[id]>=n);
export function validResidentWish(friend:Friend,key:string,known:Record<string,Address>,time:number):boolean{
 const record=friend.wish;
 if(record===undefined)return true;
 if(!record||typeof record!=='object'||Array.isArray(record)||!Number.isSafeInteger(record.acceptedAt)||record.acceptedAt<0||record.acceptedAt>time||!friend.dailyMoments||!Number.isInteger(friend.trust)||friend.trust<4||friend.trust>8)return false;
 const slash=key.lastIndexOf('/');
 if(slash<0)return false;
 const town=known[key.slice(0,slash)];
 if(!town||addressKey(town)!==key.slice(0,slash)||friend.creature!==undefined)return false;
 const person=residentsAt(town).find(r=>r.id===key);
 if(!person||friend.resident?.id!==key||friend.resident.role!==person.role||friend.resident.art!==person.art||
    friend.resident.name[0]!==person.name[0]||friend.resident.name[1]!==person.name[1]||!residentRoutine(person,record.acceptedAt).present)return false;
 if(record.completedAt!==undefined&&(!Number.isSafeInteger(record.completedAt)||record.completedAt<=record.acceptedAt||record.completedAt>time||friend.trust<6||!residentRoutine(person,record.completedAt).working))return false;
 return true;
}
