// Personal projects, decided by the real resident's profession and home region.
// No commission reset: the promise and its fulfillment belong to this named person.
import type { Good, Goods, ResidentRole, Text } from './content';
import type { Friend } from './state';
import { addressKey, dayAt, residentRoutine, residentsAt, townAt, type Address, type Resident } from './world';

export type CommunityProjectRecord={plannedAt:number;deliveredAt?:number;openedAt?:number};
export type ResidentWishRecord={acceptedAt:number;completedAt?:number;project?:CommunityProjectRecord};
export type ProjectOperation='plan-project'|'deliver-project'|'open-project';
type Project={title:Text;ask:Text;delivery:Text;success:Text;costs:readonly (readonly [Good,number])[];reward:Good};
const PROJECTS:Record<ResidentRole,Project>={
 host:{title:['みんなの朝食会','A breakfast for the town','みんなの ちょうしょくかい'],ask:['前の準備を町の朝食会につなげよう。焼きたてを皆に届けたいんだ。','Let us turn our preparations into a town breakfast and share it fresh.','まえの じゅんびを まちの ちょうしょくかいに つなげよう。やきたてを みんなに とどけたいんだ。'],delivery:['明日の朝、みんなと食卓を囲もう。','Tomorrow, gather around the table with everyone.','あしたの あさ、みんなと しょくたくを かこもう。'],success:['一緒に食べる朝は温かいね。旅にもこのお弁当を持っていって。','A morning together is warmer. Take this meal on your travels.','いっしょに たべる あさは あたたかいね。たびにも この おべんとうを もっていって。'],costs:[['grain',2],['egg',1]],reward:'ration'},
 broker:{title:['旅人の共同露店','The shared travelers’ stall','たびびとの きょうどう ろてん'],ask:['前の工夫を生かして、遠い町の品も並べられる共用棚を作ろう。','Let us build a shared shelf for goods from faraway towns.','まえの くふうを いかして、とおい まちの しなも ならべる きょうようだなを つくろう。'],delivery:['棚を組み立てるよ。明日はみんなで見よう。','I will assemble it. Let us see it together tomorrow.','たなを くみたてるよ。あしたは みんなで みよう。'],success:['旅の話まで並ぶ露店になったね。これは最初の記念品だよ。','Now even travel stories have a place here. Take this first keepsake.','たびの はなしまで ならぶ ろてんに なったね。これは さいしょの きねんひんだよ。'],costs:[['timber',2],['thread',1]],reward:'berry'},
 smith:{title:['道具直しの体験会','A community repair day','どうぐなおしの たいけんかい'],ask:['前の工房を使って、小さな道具を直す方法を町のみんなに教えたい。','I want to use our workshop to teach everyone how to mend small tools.','まえの こうぼうを つかって、ちいさな どうぐを なおす ほうほうを まちの みんなに おしえたい。'],delivery:['準備ができたら明日、手順をみんなに伝えよう。','We will prepare and teach everyone tomorrow.','じゅんびが できたら あした、てじゅんを みんなに つたえよう。'],success:['みんなの道具を長く使えるようになったぞ。余った材料はきみに。','Everyone can use their tools longer now. Keep this spare material.','みんなの どうぐを ながく つかえるように なったぞ。あまった ざいりょうは きみに。'],costs:[['ore',2],['timber',1]],reward:'ore'},
 keeper:{title:['みんなの道案内','A guide for every traveler','みんなの みちあんない'],ask:['前の場所を起点に、安全な帰り道を町の人たちと確かめたい。','I want us to check a safe way home starting from the place we made.','まえの ばしょを きてんに、あんぜんな かえりみちを まちの ひとたちと たしかめたい。'],delivery:['道案内を整えておく。明日、休憩中に会おう。','I will prepare the guide. Meet me on a break tomorrow.','みちあんないを ととのえておく。あした、きゅうけいちゅうに あおう。'],success:['誰でも戻る道を覚えられた。これは旅の備えに使ってくれ。','Everyone knows the way back. Use this to prepare for your travels.','だれでも もどる みちを おぼえられた。これは たびの そなえに つかってくれ。'],costs:[['lantern',1],['timber',2]],reward:'fieldKit'},
 reader:{title:['思い出の小さな展示','A little exhibition of memories','おもいでの ちいさな てんじ'],ask:['前の取り組みをもとに、みんなの昔話と見つかった品を一緒に並べたい。','Let us build on our work and display stories beside discovered objects.','まえの とりくみを もとに、みんなの むかしばなしと みつかった しなを いっしょに ならべたい。'],delivery:['記録をまとめるね。明日ゆっくり展示を眺めよう。','I will gather the records. Let us look at the exhibit tomorrow.','きろくを まとめるね。あした ゆっくり てんじを ながめよう。'],success:['町のみんなの物語がつながったよ。ひとつ持ち帰ってね。','The town’s stories are connected now. Take one keepsake home.','まちの みんなの ものがたりが つながったよ。ひとつ もちかえってね。'],costs:[['relic',1],['thread',1]],reward:'thread'},
 grower:{title:['季節の苗分け会','The seedling exchange','きせつの なえわけかい'],ask:['前に分けた実りが、また次の庭へつながるように。苗を育てて交換しよう。','Let our past harvest start new gardens. Raise seedlings to exchange.','まえに わけた みのりが、また つぎの にわへ つながるように。なえを そだてて こうかんしよう。'],delivery:['苗を仕分けるね。明日、みんなで分けよう。','I will sort the seedlings. Let us share them tomorrow.','なえを しわけるね。あした、みんなで わけよう。'],success:['小さな種がいろんな庭へ旅立ったね。きみにも種を分けるよ。','Our little seeds have set out for many gardens. Take some too.','ちいさな たねが いろんな にわへ たびだったね。きみにも たねを わけるよ。'],costs:[['seed',3],['herb',2]],reward:'seed'},
};
export const residentProject=(resident:Resident)=>PROJECTS[resident.role];
const offDuty=(resident:Resident,time:number)=>{const r=residentRoutine(resident,time);return r.present&&!r.working;};
export function projectOperation(friend:Friend|undefined,resident:Resident,time:number):ProjectOperation|undefined{
 const wish=friend?.wish;
 if(!friend||wish?.completedAt===undefined||friend.trust<6)return undefined;
 const p=wish.project;
 if(!p)return dayAt(time)>dayAt(wish.completedAt)&&offDuty(resident,time)?'plan-project':undefined;
 if(p.deliveredAt===undefined)return time>p.plannedAt&&residentRoutine(resident,time).working?'deliver-project':undefined;
 if(p.openedAt===undefined)return dayAt(time)>dayAt(p.deliveredAt)&&offDuty(resident,time)?'open-project':undefined;
 return undefined;
}
export function projectNextTime(friend:Friend|undefined,resident:Resident,time:number){
 if(friend?.wish?.completedAt===undefined||friend.wish.project?.openedAt!==undefined)return undefined;
 for(let t=time;t<=time+48;t++)if(projectOperation(friend,resident,t))return t;
 return undefined;
}
export const projectHasGoods=(goods:Goods,project:Project)=>project.costs.every(([id,n])=>goods[id]>=n);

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
 const p=record.project;
 if(p!==undefined){
   if(record.completedAt===undefined||!p||typeof p!=='object'||Array.isArray(p)||!Number.isSafeInteger(p.plannedAt)||p.plannedAt>time||dayAt(p.plannedAt)<=dayAt(record.completedAt)||!offDuty(person,p.plannedAt))return false;
   if(p.deliveredAt!==undefined&&(!Number.isSafeInteger(p.deliveredAt)||p.deliveredAt>time||p.deliveredAt<=p.plannedAt||!residentRoutine(person,p.deliveredAt).working))return false;
   if(p.openedAt!==undefined&&(p.deliveredAt===undefined||friend.trust<7||!Number.isSafeInteger(p.openedAt)||p.openedAt>time||dayAt(p.openedAt)<=dayAt(p.deliveredAt)||!offDuty(person,p.openedAt)))return false;
 }
 return true;
}
