import type {TableGame} from './model';
import {withPersonality,type TutorialHostId} from '../card-club/tutorialHosts';
export type GuideText=readonly [string,string,string];
type EntryInput=readonly [string,string,string,string,string,string,string];
export type GuideRow={label:GuideText;tokens:readonly string[]};
export type GuideStep={name:GuideText;line:GuideText;rows:readonly GuideRow[];mode:'fact'|'sequence'|'compare'|'score'};
export type GuideQuiz={prompt:GuideText;options:readonly GuideText[];correct:number;success:GuideText;retry:GuideText;rows:readonly GuideRow[]};
export type GuideStory={steps:readonly GuideStep[];quiz:GuideQuiz;pair:readonly[TutorialHostId,TutorialHostId];sources:readonly {label:string,url:string}[]};
const tr=(s:string):GuideText=>{const a=s.split('|');if(a.length!==3||a.some(v=>!v))throw new Error('Bad localized guide text: '+s);return a as unknown as GuideText;};
const row=(s:string):GuideRow=>{const [label,...tokens]=s.split('~');if(!tokens.length)throw new Error('Missing illustration: '+s);return {label:tr(label),tokens};};
const makeStep=(s:string,mode:GuideStep['mode']):GuideStep=>{const [name,line,...rows]=s.split('^');return {name:tr(name),line:tr(line),rows:rows.map(row),mode};};
const pairs=[['boy','girl'],['gyaru','delinquent'],['office','thoughtful'],['geek','sporty'],['senior-man','senior-woman'],['office','girl'],['boy','thoughtful'],['gyaru','sporty']] as const;
let order=0;
function guide(page:string,entries:EntryInput,extraSources:GuideStory['sources']=[]):GuideStory{
 const sources=[{label:'GameFarm / ルール',url:'https://gamefarm.jp/rule/'+page+'.html'},...extraSources];
 const [intro,goal,turn,example,tip,question,feedback]=entries;
 const [prompt,a,b,c,correct,...rows]=question.split('^');
 const [success,retry]=feedback.split('^');
 return {steps:[makeStep(intro,'fact'),makeStep(goal,'score'),makeStep(turn,'sequence'),makeStep(example,'sequence'),makeStep(tip,'compare')],quiz:{prompt:tr(prompt),options:[tr(a),tr(b),tr(c)],correct:Number(correct),success:tr(success),retry:tr(retry),rows:rows.map(row)},pair:pairs[order++%pairs.length],sources};
}
export const traditionalGuideStories={
 competitive:guide('compdomino',[
 '向かいの仲間|Opposite partners|むかいの なかま^プエルトリコなど中南米の文化圏でも親しまれるペア戦です。七枚ずつ、向かいの人と組みます。|This team game is popular in Latin communities including Puerto Rico. Seven tiles each; partner opposite.|プエルトリコなど ちゅうなんべいの ぶんかけんでも したしまれる ペアせんです。ななまいずつ、むかいのひとと くみます。^二組|Two teams|ふたくみ~@自分|You|じぶん~@相手|Rival|あいて~@味方|Partner|みかた~@相手|Rival|あいて',
 '二百点を目指す|Race to 200|にひゃくてんを めざす^誰かが牌を使い切ったら、その組が残り三人の目を全部得点にします。二百点で勝ちです。|When a player empties their hand, their team scores all three remaining hands’ pips. Reach 200.|だれかが はいを つかいきったら、そのくみが のこりさんにんの めを ぜんぶ とくてんにします。にひゃくてんで かちです。^上がり|Go out|あがり~@手なし|Empty|てなし~>~d2-1~d4-3~=~@10点|10 points|じゅってん',
 '端をつなぐ|Match an end|はしを つなぐ^端が二なら二を持つ牌をつなぎます。全て配ってあるので、出せなければパスします。|Match a two with a tile containing two. All tiles are dealt, so pass if blocked.|はしが に なら にを もつ はいを つなぎます。すべて くばってあるので、だせなければ パスします。^場から手牌|Table to hand|ばから てはい~d1-2~>~+d2-5~-d3-4',
 '味方との連携|Partner tactics|みかたとの れんけい^味方が五をつなげた直後なら、五を残す一手を考えてみましょう。相手がパスする端も手掛かりです。|After your partner builds a five, consider leaving five open. Opponents’ passes are clues too.|みかたが ごを つなげた ちょくごなら、ごを のこす いってを かんがえてみましょう。あいてが パスする はしも てがかりです。^端五を残す|Leave five open|はしごを のこす~d1-5~>~d3-1~d1-5^もう一方|Other end|もういっぽう~+@5|5|ご',
 'ブロックの精算|Blocked layout|ブロックの せいさん^全員が出せなくなったら、組の残り目がより少ない方が勝ちです。重い牌の扱いが大切ですね。|If every player is blocked, the team with fewer remaining pips wins. Manage heavy tiles.|ぜんいんが だせなくなったら、くみの のこりめが より すくないほうが かちです。おもいはいの あつかいが たいせつですね。^組の残り|Team remainder|くみの のこり~@8点|8 pips|はってん~<~@15点|15 pips|じゅうごてん',
 '山から引ける？|Can you draw?|やまから ひける？^はい|Yes|はい^いいえ、パスする|No, pass|いいえ、パスする^二枚引く|Draw two|にまい ひく^1^出せない時|When blocked|だせない とき~@山なし|No stock|やまなし~>~@？|?|？',
 'そう、全牌を配るのでパスです。|Right, every tile is dealt, so pass.|そう、ぜんはいを くばるので パスです。^山札のないペア戦でしたね。|This partnership game has no stock.|やまふだのない ペアせんでしたね。'
 ]),
 cyprus:guide('cyprus',[
 '八方向のドミノ|Eight-arm dominoes|はっぽうこうの ドミノ^キプロスという名のドミノは、中央から八本の道が伸びます。名前だけで発祥地を決めつけないでおきましょう。|Cyprus dominoes grow eight arms from a hub. The name alone does not establish their birthplace.|キプロスという なの ドミノは、ちゅうおうから はっぽんの みちが のびます。なまえだけで はっしょうちを きめつけないで おきましょう。^中心と八方向|Hub and arms|ちゅうしんと はっぽうこう~d9-9~@8方向|8 arms|はっぽうこう',
 '六十点|Sixty points|ろくじゅってん^九までの牌を使い、最大のダブルから開始します。先に六十点を目指しましょう。|Use tiles through nine and begin with the highest held double. Aim for 60 points.|きゅうまでの はいを つかい、さいだいの ダブルから かいしします。さきに ろくじゅってんを めざしましょう。^中心の候補|Opening candidates|ちゅうしんの こうほ~d7-7~+d9-9~d3-3~>~@60点|60 pts|ろくじゅってん',
 'まず根元|Roots first|まず ねもと^九のダブルが中心なら、まず九の牌を八方向の根元に置きます。根元が満ちるまで先端は伸ばせません。|With double nine at the center, attach nine tiles to all eight roots before extending tips.|きゅうの ダブルが ちゅうしんなら、まず きゅうの はいを はっぽうこうの ねもとに おきます。ねもとが みちるまで せんたんは のばせません。^根元を優先|Fill roots first|ねもとを ゆうせん~d9-9~>~+d9-2~-d2-4',
 '伸ばし方|Extend an arm|のばしかた^根元が全て埋まったら、端が二の道に二と四の牌を置けます。出せなければ一枚引きます。|After every root is filled, extend an arm ending in two with two-four. Draw one if blocked.|ねもとが すべて うまったら、はしが にの みちに にと よんの はいを おけます。だせなければ いちまい ひきます。^八本完成後|All roots filled|はっぽん かんせいご~d9-2~>~+d2-4^出せない|Blocked|だせない~@山|Stock|やま~>~@1枚|One tile|いちまい',
 '局の勝者|Deal winner|きょくの しょうしゃ^上がると他の人の残り目が得点になります。全員パスなら最少の残り目の人を比べます。|Going out scores other players’ pips. When blocked, compare remaining pip totals for the lowest.|あがると ほかのひとの のこりめが とくてんになります。ぜんいん パスなら さいしょうの のこりめの ひとを くらべます。^残り目|Pips left|のこりめ~+@2点|2 pips|にてん~@7点|7 pips|ななてん~@9点|9 pips|きゅうてん',
 '根元がまだ空いている時、先端を伸ばせる？|Can you extend a tip while a root is empty?|ねもとが まだ あいているとき、せんたんを のばせる？^伸ばせる|Yes|のばせる^根元が先|Roots first|ねもとが さき^二枚同時に出す|Play two|にまい どうじに だす^1^空き根元|Empty root|あきねもと~d9-9~@空きあり|Root empty|あきあり~>~d9-2',
 '正解。八本全ての根元が先ですね。|Correct. Fill all eight roots first.|せいかい。はっぽん すべての ねもとが さきですね。^まだ中心の周りが完成していません。|The hub is not filled yet.|まだ ちゅうしんの まわりが かんせいしていません。'
 ]),
 chicken:guide('chickenfoot',[
 '鳥の足のように|Chicken toes|とりの あしの ように^アメリカで親しまれるチキンフット。新しいダブルに三本つなぐ形が、鳥の足に見えますね。|Chicken Foot is popular in the United States. Three tiles on a new double look like a bird’s toes.|アメリカで したしまれる チキンフット。あたらしい ダブルに さんぼん つなぐ かたちが、とりの あしに みえますね。^三本足|Three toes|さんぼんあし~d5-5~>~d5-1~d5-2~d5-3',
 '罰点を減らす|Keep penalties low|ばってんを へらす^九のダブルから零のダブルまで十局。残った目は罰点になり、合計が最少の人が勝ちます。|Play ten deals from double nine to double zero. Leftover pips are penalties; lowest total wins.|きゅうの ダブルから ゼロの ダブルまで じゅっきょく。のこっためは ばってんになり、ごうけいが さいしょうの ひとが かちます。^全十局|Ten deals|ぜんじゅっきょく~d9-9~>~d0-0~>~+@最少点|Lowest|さいしょうてん',
 '中心は四本|Four at center|ちゅうしんは よんほん^局の最初の中心には四本つなぎます。その後のダブルは、三本がそろうまで優先されます。|Attach four branches to the opening double. Later doubles must receive all three toes first.|きょくの さいしょの ちゅうしんには よんほん つなぎます。そのごの ダブルは、さんぼんが そろうまで ゆうせんされます。^中心|Center|ちゅうしん~d9-9~d9-1~d9-2~d9-3~d9-4^後のダブル|Later double|あとの ダブル~d5-5~>~@3本|3 toes|さんぼん',
 '五から伸ばす|Fill the toes|ごから のばす^五のダブルが新しく出たら、五と六をそこにつなぎましょう。三と四は別の列に出せても今は置けません。|On a new double five, place five-six there. Three-four is blocked even if it matches another arm.|ごの ダブルが あたらしく でたら、ごと ろくを そこに つなぎましょう。さんと よんは べつの れつに だせても いまは おけません。^優先中|Forced toes|ゆうせんちゅう~d5-5~>~+d5-6~-d3-4',
 '零のダブルに注意|Double zero warning|ゼロの ダブルに ちゅうい^零と零だけは、残すと五十点の罰点です。零のダブルを出すタイミングにも気を配りましょう。|Double zero alone costs fifty penalty points if held. Plan when to play it.|ゼロとゼロだけは、のこすと ごじゅってんの ばってんです。ゼロの ダブルを だす タイミングにも きを くばりましょう。^罰点|Penalty|ばってん~d0-0~=~-@50点|50 pts|ごじゅってん^通常の牌|Ordinary|つうじょうの はい~d5-6~=~@11点|11 pts|じゅういってん',
 '新しいダブルの後、何本つなぐ？|How many toes on a new double?|あたらしい ダブルのあと、なんぼん つなぐ？^一本|One|いっぽん^二本|Two|にほん^三本|Three|さんぼん^2^新ダブル|New double|しんダブル~d4-4~>~@？本|? toes|なんぼん',
 '三本です。中心の四本とは違いますね。|Three. The opening center uses four.|さんぼんです。ちゅうしんの よんほんとは ちがいますね。^鳥の足の三本を思い出しましょう。|Remember the three chicken toes.|とりの あしの さんぼんを おもいだしましょう。'
 ]),
 mexican:guide('mexicantrain',[
 '列車の線路|Train routes|れっしゃの せんろ^メキシカントレインは列車のように牌を並べます。自分の線路と共有線路があるのが面白いですね。|Mexican Train makes long tracks of tiles. Personal and shared tracks make it distinctive.|メキシカントレインは れっしゃのように はいを ならべます。じぶんの せんろと きょうゆうせんろが あるのが おもしろいですね。^二種類の線路|Track types|にしゅるいの せんろ~@自分|Own train|じぶん~d4-2~@共有|Shared train|きょうゆう~d4-5',
 '十三局の罰点|Thirteen deals|じゅうさんきょくの ばってん^十二のダブルから零まで十三局。手に残る目を少なくして、最終合計が最小なら勝ちです。|Play thirteen deals from double twelve to zero. The lowest total leftover pips wins.|じゅうにの ダブルから ゼロまで じゅうさんきょく。てに のこる めを すくなくして、さいしゅうごうけいが さいしょうなら かちです。^局の順番|Deal order|きょくの じゅんばん~d12-12~>~d0-0~>~+@最少点|Lowest|さいしょうてん',
 '自分と開放列|Own and open|じぶんと かいほうれつ^初手は自分の列に出せるだけ出します。以降は自分、共有、開放された他人の列につなげます。|On your opening turn, extend your own train as far as possible. Later use your own, shared or open trains.|しょては じぶんの れつに だせるだけ だします。いこうは じぶん、きょうゆう、かいほうされた たにんの れつに つなげます。^使用できる線路|Allowed tracks|しようできる せんろ~+@自分|Own|じぶん~+@共有|Shared|きょうゆう~+@開放|Open|かいほう~-@閉鎖|Closed|へいさ',
 '開放のしくみ|Open a train|かいほうの しくみ^引いても出せずパスすると自分の列は開放。他人も置けます。自分の列に置けば閉じられます。|If a draw still leaves you blocked, passing opens your train to others. Play on your own to close it.|ひいても だせず パスすると じぶんの れつは かいほう。たにんも おけます。じぶんの れつに おけば とじられます。^パス後|After pass|パスご~@閉鎖|Closed|へいさ~>~+@開放|Open|かいほう^自分が置く|Play on own|じぶんが おく~d5-6~>~@閉鎖|Closed|へいさ',
 'ダブルは優先|Cover doubles|ダブルは ゆうせん^ダブルを置くと追加でもう一手。次の手番から未処理のダブルが優先されるので、埋められる牌を確認しましょう。|Playing a double grants an extra move. On following turns an uncovered double gets priority, so check matching tiles.|ダブルを おくと ついかで もういって。つぎの てばんから みしょりの ダブルが ゆうせんされるので、うめられる はいを かくにんしましょう。^ダブルの処理|Cover double|ダブルの しょり~d5-5~>~+d5-2~-d3-4',
 '他人も置けるのは？|Which other train can you extend?|たにんも おけるのは？^閉じた列|Closed train|とじた れつ^開放列|Open train|かいほうれつ^どの列も不可|None|どの れつも ふか^1^他人の列|Other trains|たにんの れつ~@開放|Open|かいほう~@閉鎖|Closed|へいさ',
 '開放していれば置けます。|An open train is available.|かいほうしていれば おけます。^パスで開き、自分でつなぐと閉じます。|Passing opens it; own play closes it.|パスで ひらき、じぶんで つなぐと とじます。'
 ]),
 'five-up':guide('fiveup',[
 '枝分かれの計算|Branching arithmetic|えだわかれの けいさん^ファイブアップはドミノの競技ルールでも紹介される点数ゲームです。ダブルから枝分かれが生まれます。|Five Up is documented in competitive domino rules. Doubles can create new branches.|ファイブアップは ドミノの きょうぎルールでも しょうかいされる てんすうゲームです。ダブルから えだわかれが うまれます。^ダブル|Double|ダブル~d3-3~>~d3-1~d3-2~d3-4',
 '五で割る|Divide by five|ごで わる^端の目の合計が五の倍数なら、その数を五で割った点が入ります。六十一点を超えた局で勝負が決まります。|Score the exposed total divided by five if divisible by five. Finish the match after a deal above 61.|はしのめの ごうけいが ごの ばいすうなら、そのかずを ごで わった てんが はいります。ろくじゅういってんを こえたきょくで しょうぶが きまります。^端の合計|Exposed sum|はしの ごうけい~@10|10|じゅう~÷~@5|5|ご~=~+@2点|2 pts|にてん',
 '枝を作る|Create branches|えだを つくる^ダブルの両側がつながったら、さらに二方向を使えます。空いている枝は端の得点に含めません。|After both sides of a double are connected, two additional arms may open. Empty extra arms do not count.|ダブルの りょうがわが つながったら、さらに にほうこうを つかえます。あいている えだは はしの とくてんに ふくめません。^両側をつなぐ|Connect both sides|りょうがわを つなぐ~d2-3~d3-3~d3-5~>~+d3-1',
 '点の例|Worked score|てんの れい^端が一と五なら、中心三の空き枝に三と四をつなぐと、合計十で二点です。|With ends one and five, add three-four to an unused arm of a double-three spinner. Total ten scores two.|はしが いちと ごなら、ちゅうしん さんの あきえだに さんと よんを つなぐと、ごうけい じゅうで にてんです。^枝へ|Add branch|えだへ~d3-3~>~d3-4^端の計算|End arithmetic|はしの けいさん~@1＋5＋4|1+5+4|いちたすごたすよん~=~+@2点|2 pts|にてん',
 'ダブルの端|Double at end|ダブルの はし^端にダブル四があると両方を数えて八になります。もう一方が二なら十なので二点です。|An exposed double four counts both halves for eight. If the other end is two, ten scores two.|はしに ダブルよんが あると りょうほうを かぞえて はちになります。もういっぽうが に なら じゅうなので にてんです。^端の計算|End arithmetic|はしの けいさん~d4-4~+~@2|2|に~=~+@2点|2 pts|にてん',
 '列端合計十五なら何点？|How many points for exposed total 15?|れつはし ごうけい じゅうごなら なんてん？^十五点|15|じゅうごてん^五点|5|ごてん^三点|3|さんてん^2^得点|Score|とくてん~@15|15|じゅうご~÷~@5|5|ご~=~@？|?|？',
 '三点です。十五を五で割りました。|Three points, fifteen divided by five.|さんてんです。じゅうごを ごで わりました。^ファイブアップは五で割るのが大事です。|Five Up divides by five.|ファイブアップは ごで わるのが だいじです。'
 ]),
 sniff:guide('sniff',[
 '最初のダブル|The first spinner|さいしょの ダブル^スニッフはアメリカのフィラデルフィア周辺で遊ばれると紹介されています。最初のダブルが特別です。|Sniff is documented around Philadelphia. Its first double has a special role.|スニッフは アメリカの フィラデルフィア しゅうへんで あそばれると しょうかいされています。さいしょの ダブルが とくべつです。^最初の一本|First double|さいしょの いっぽん~*d3-3~>~d3-2~d3-5',
 'そのまま加点|Score full total|そのまま かてん^端の合計が五の倍数なら、その合計が得点です。局末の残り目も五点単位に丸め、二百五十点を目指します。|When exposed pips divide by five, score their full total. Round leftovers to fives; aim for 250.|はしの ごうけいが ごの ばいすうなら、そのごうけいが とくてんです。きょくまつの のこりめも ごてんたんいに まるめ、にひゃくごじゅってんを めざします。^合計|Total|ごうけい~@15|15|じゅうご~=~+@15点|15 pts|じゅうごてん',
 '空いた脇も数える|Count spare arms|あいた わきも かぞえる^最初のダブルだけ、両側が埋まると二本の枝が開きます。スニッフではまだ空いている脇も端として数えます。|Only the first double opens two more arms after both sides are attached. Even unused side arms count in Sniff.|さいしょの ダブルだけ、りょうがわが うまると にほんの えだが ひらきます。スニッフでは まだ あいている わきも はしとして かぞえます。^先端と脇|Ends and side arms|せんたんと わき~d2-3~*d3-3~d3-5~@脇3＋3|Arms 3+3|わき さんたすさん',
 '点の変化|Change the total|てんの へんか^中心が三、端が二と五。脇に三と零を置くと、二・五・零・三の合計十点になります。|With center three, ends two and five, branch with three-zero. Exposed 2+5+0+3 gives 10 points.|ちゅうしんが さん、はしが にと ご。わきに さんと ゼロを おくと、に、ご、ゼロ、さんの ごうけい じゅってんになります。^枝へ置く|Add branch|えだへ おく~d3-3~>~d3-0^残りの端|Exposed ends|のこりの はし~@2＋5＋0＋3|2+5+0+3|にたすごたすゼロたすさん~=~+@10点|10 pts|じゅってん',
 '山と枝|Draw and branch|やまと えだ^出せない時は一手番に二枚まで引けます。二個目のダブルに新しい脇を作ることはできません。|Draw at most two tiles per turn when blocked. A second double cannot create extra arms.|だせない ときは ひとてばんに にまいまで ひけます。にこめの ダブルに あたらしい わきを つくることは できません。^山|Stock|やま~@2枚まで|Up to 2|にまいまで^二個目のダブル|Second double|にこめの ダブル~d4-4~-@枝なし|No branch|えだなし',
 '空いている最初の脇は計算する？|Do unused first-spinner arms count?|あいている さいしょの わきは けいさんする？^数える|Yes|かぞえる^数えない|No|かぞえない^零だけ数える|Only zero|ゼロだけ かぞえる^0^空いている脇|Unused arm|あいている わき~d3-3~@脇3|Arm 3|わきさん',
 '正解。スニッフなら空いた脇も数えます。|Correct: Sniff includes empty spinner arms.|せいかい。スニッフなら あいた わきも かぞえます。^セブンロックスとの違いを思い出しましょう。|Recall the difference from Seven Rocks.|セブンロックスとの ちがいを おもいだしましょう。'
 ]),
 'seven-rocks':guide('sevenrocks',[
 '七枚の名前|Seven tiles|ななまいの なまえ^セブンロックスは、全員が七枚ずつ持つことに由来する名前とされています。シングルスピナーとも呼ばれます。|Seven Rocks is thought to refer to seven tiles per player. It is also called Single Spinner.|セブンロックスは、ぜんいんが ななまいずつ もつことに ゆらいする なまえとされています。シングルスピナーとも よばれます。^七枚ずつ|Seven each|ななまいずつ~@7枚|7 tiles|ななまい~@全員|Everyone|ぜんいん',
 '二百五十点|Reach 250|にひゃくごじゅってん^端の合計が五の倍数なら合計そのままを加点します。局末の精算もあり、二百五十点を目指します。|Score the full exposed total when divisible by five. Deal-end scoring also counts toward 250.|はしの ごうけいが ごの ばいすうなら ごうけい そのままを かてんします。きょくまつの せいさんもあり、にひゃくごじゅってんを めざします。^五の倍数|Multiple of five|ごの ばいすう~@10|10|じゅう~=~+@10点|10 pts|じゅってん',
 '最初だけ分岐|Only one spinner|さいしょだけ ぶんき^最初のダブルだけが枝を作ります。スニッフとは違い、空いている脇の目は合計しません。|Only the first double branches. Unlike Sniff, unused arms do not count.|さいしょの ダブルだけが えだを つくります。スニッフとは ちがい、あいている わきの めは ごうけいしません。^空き脇|Empty arm|あきわき~d3-3~-@計算外|Not counted|けいさんがい',
 '合計十の例|Make ten|ごうけい じゅうの れい^端が四と五の場に、中心三から三と一の枝を出すと、四と五と一で十点になります。|With ends four and five, a three-one branch on the three spinner exposes four, five and one for ten.|はしが よんと ごの ばに、ちゅうしん さんから さんと いちの えだを だすと、よんと ごと いちで じゅってんになります。^枝|Branch|えだ~d3-3~>~d3-1^計算|Sum|けいさん~@4＋5＋1|4+5+1|よんたすごたすいち~=~+@10点|10 pts|じゅってん',
 '引けるだけ|Draw until possible|ひけるだけ^出せない時は山から出せる牌が来るまで引けます。山が尽きたらパスです。|When blocked, draw until playable; pass when the stock runs out.|だせないときは やまから だせる はいが くるまで ひけます。やまが つきたら パスです。^補充|Draw|ほじゅう~@山|Stock|やま~>~d2-3~>~+@置く|Play|おく',
 '空いた脇を得点に入れる？|Count unused branches?|あいた わきを とくてんに いれる？^入れない|No|いれない^入れる|Yes|いれる^二倍にする|Double them|にばいに する^0^空き脇|Empty arm|あきわき~d3-3~@空き|Empty|あき',
 '入れません。伸ばした端を数えます。|No. Count actual extended ends.|いれません。のばした はしを かぞえます。^空きも数えるスニッフとは違います。|Sniff counts its unused arms instead.|あきも かぞえる スニッフとは ちがいます。'
 ]),
 bergen:guide('bergen',[
 '両端をそろえる|Matching ends|りょうたんを そろえる^バーゲンは昔から紹介されるドミノの点数遊びです。目の合計でなく、左右が同じかを考えます。|Bergen is a well-known scoring domino game. Compare the two ends rather than adding them.|バーゲンは むかしから しょうかいされる ドミノの てんすうあそびです。めの ごうけいでなく、さゆうが おなじかを かんがえます。^同じ端|Equal ends|おなじ はし~d3-2~d2-3',
 '二点と三点|Two or three|にてんと さんてん^両方の端を同じ目にすると二点。片方にダブルがあれば三点になります。|Equal exposed ends score two; with a double at one end, score three.|りょうほうの はしを おなじめにすると にてん。かたほうに ダブルが あれば さんてんになります。^普通の一致|Equal ordinary ends|ふつうの いっち~d3-1~d1-3~=~+@2点|2 pts|にてん^ダブル|Double|ダブル~d3-2~d2-3~d3-3~=~+@3点|3 pts|さんてん',
 '左右だけ|Two ends only|さゆうだけ^最大ダブルで開始すると二点。枝分かれはなし。出せないなら山に二枚残るまで引けます。|The highest double opens for two points. No branching. Draw when blocked, leaving two in stock.|さいだい ダブルで かいしすると にてん。えだわかれは なし。だせないなら やまに にまい のこるまで ひけます。^開始|Opening|かいし~d6-6~=~+@2点|2 pts|にてん^山|Stock|やま~@2枚残す|Leave two|にまい のこす',
 '三にそろえる|Match threes|さんに そろえる^左が一、右がダブル三なら、左に三と一を置いて両端を三にします。三点ですね。|If left is one and right is double three, add three-one to the left to make threes at both ends. Three points.|ひだりが いち、みぎが ダブルさんなら、ひだりに さんと いちを おいて りょうたんを さんにします。さんてんですね。^追加前|Before|ついかまえ~d1-2~d2-3~d3-3^追加後|After|ついかご~+d3-1~d1-2~d2-3~d3-3',
 '上がりと目標|Finish and target|あがりと もくひょう^手をなくせば二点。全員パスならダブルの少なさが先です。二人なら十五点、三人以上なら十点を目指します。|Going out scores two. On a block, fewest doubles is the first tiebreak. Target 15 with two, 10 with more.|てを なくせば にてん。ぜんいん パスなら ダブルの すくなさが さきです。ふたりなら じゅうごてん、さんにんいじょうなら じゅってんを めざします。^人数別|By seats|にんずうべつ~@2人|2 seats|ふたり~>~@15点|15 pts|じゅうごてん^三人以上|Three or four|さんにんいじょう~@10点|10 pts|じゅってん',
 '両端が四と四、片方がダブル。何点？|Both ends are four; one is double. Score?|りょうたんが よんと よん、かたほうが ダブル。なんてん？^二点|2|にてん^三点|3|さんてん^八点|8|はってん^1^得点例|Score example|とくてんれい~d4-2~d2-4~d4-4',
 '三点です。ダブルの端があるので加点ですね。|Three: a double on an end increases the score.|さんてんです。ダブルの はしが あるので かてんですね。^左右の端の一致とダブルを見てください。|Look for equal ends and a double.|さゆうの はしの いっちと ダブルを みてください。'
 ]),
 'fives-threes':guide('fivesandthrees',[
 '三と五の遊び|Fives and threes|さんと ごの あそび^イギリスのパブで遊ばれると紹介されるゲーム。暗算で次の点を考えるのが魅力です。|Documented as a British pub game, Fives and Threes rewards mental arithmetic.|イギリスの パブで あそばれると しょうかいされる ゲーム。あんざんで つぎの てんを かんがえるのが みりょくです。^計算の鍵|Key divisors|けいさんの かぎ~@3|3|さん~@5|5|ご',
 'ぴったり六十一|Exactly 61|ぴったり ろくじゅういち^三で割れる端の合計は三で割り、五でも割れたら五で割った点も足します。六十一点ちょうどで勝ちです。|Divide exposed total by three if divisible, plus divide by five if divisible. Win at exactly 61.|さんで われる はしの ごうけいは さんで わり、ごでも われたら ごで わった てんも たします。ろくじゅういってん ちょうどで かちです。^十五の例|Example 15|じゅうごの れい~@15÷3|15/3|じゅうごわるさん~+~@15÷5|15/5|じゅうごわるご~=~+@8点|8 pts|はってん',
 '端につなぐ|Match an end|はしに つなぐ^同じ目を端につなぎます。山札は引けないので、合う牌がないならパスします。|Match ends. There is no draw pile, so pass if no tile fits.|おなじめを はしに つなぎます。やまふだは ひけないので、あう はいが ないなら パスします。^端の一|End one|はしの いち~d2-1~>~+d1-3~-d4-5',
 '六十点から|From sixty|ろくじゅってんから^今六十点で、端が二と一なら、一と三を置くと合計五で一点。手に他の牌があるなら六十一点ぴったりです。|At 60 with ends two and one, add one-three for exposed five and one point. With other tiles still held, reach 61 exactly.|いま ろくじゅってんで、はしが にと いちなら、いちと さんを おくと ごうけい ごで いってん。てに ほかの はいが あるなら ろくじゅういってん ぴったりです。^一手|One play|いって~d2-1~>~d1-3~>~@5|5|ご^結果|Result|けっか~@60|60|ろくじゅう~+~@1|1|いち~=~+@61|61|ろくじゅういち',
 '超過は零|Overshooting|ちょうかは ゼロ^最後の牌は上がりの一点も同時に足します。六十一点を超える得点は無効なので注意です。|Playing your last tile adds one bonus point. Any gain that would exceed 61 scores zero.|さいごの はいは あがりの いってんも どうじに たします。ろくじゅういってんを こえる とくてんは むこうなので ちゅういです。^六十点＋二点|Sixty plus two|ろくじゅってん たす にてん~@60|60|ろくじゅう~+~@2|2|に~=~-@無効|No gain|むこう',
 '端合計十五は何点？|Exposed total fifteen scores how much?|はし ごうけい じゅうごは なんてん？^八点|8|はってん^五点|5|ごてん^三点|3|さんてん^0^両方で割る|Both divisors|りょうほうで わる~@15÷3|15/3|じゅうごわるさん~+~@15÷5|15/5|じゅうごわるご~=~@？|?|？',
 '八点。五点と三点を足します。|Eight, five plus three.|はってん。ごてんと さんてんを たします。^三と五の両方で割り切れますね。|It is divisible by both three and five.|さんと ごの りょうほうで わりきれますね。'
 ]),
 'forty-two':guide('42',[
 'ドミノのトリック|Domino trick-taking|ドミノの トリック^四人のペア戦で、トランプのように一巡の勝負を取るゲームです。四十二という名前は一局の総得点です。|Four players in two teams take tricks with tiles, like cards. Forty-two refers to the points in a deal.|よにんの ペアせんで、トランプのように いちじゅんの しょうぶを とる ゲームです。よんじゅうにという なまえは いっきょくの そうとくてんです。^点の内訳|Point pool|てんの うちわけ~@7トリック|7 tricks|ななトリック~+~@35牌点|35 tile pips|さんじゅうご はいてん~=~@42点|42 pts|よんじゅうにてん',
 'ビッドと勝利|Bid and win|ビッドと しょうり^三十点以上の目標を宣言して、最高ビッドが切り札の目を決めます。契約を達成する組か阻止した組がマークを得ます。|Bid at least thirty. The highest bidder names trump. The team making or defeating the contract earns marks.|さんじゅってん いじょうの もくひょうを せんげんして、さいこう ビッドが きりふだの めを きめます。けいやくを たっせいする くみか そしした くみが マークを えます。^宣言|Bidding|せんげん~@30|30|さんじゅう~@32|32|さんじゅうに~+@34|34|さんじゅうよん~>~*d6-6',
 '目に従う|Follow the suit|めに したがう^切り札以外はリードの大きい目がスートです。例えば四で始まったら四を含む牌を出します。ただし切り札牌は切り札に属します。|Outside trumps, the higher lead pip sets the suit. Follow four with a four tile, unless that tile belongs to trump.|きりふだいがいは リードの おおきいめが スートです。たとえば よんで はじまったら よんを ふくむ はいを だします。ただし きりふだはいは きりふだに ぞくします。^切り札6、リード4|Trump 6, lead 4|きりふだろく、リードよん~d1-4~>~+d2-4~-d4-6',
 '一巡の得点|Trick score|いちじゅんの とくてん^切り札六なら場の四より切り札が強いです。トリックを取ると一点、合計五や十の牌があればその得点も入ります。|With six trump, a trump beats ordinary fours. A trick scores one, plus five or ten for tiles totaling those values.|きりふだろくなら ばの よんより きりふだが つよいです。トリックを とると いってん、ごうけい ごや じゅうの はいが あれば そのとくてんも はいります。^一巡|Trick|いちじゅん~d1-4~d2-4~d4-4~+d6-4^取った得点|Won points|とった とくてん~@1＋5＋10|1+5+10|いちたすごたすじゅう~=~@16点|16 pts|じゅうろくてん',
 '七マーク|Seven marks|ななマーク^切り札を含むダブルはそのスートで最強です。高いビッドには危険もあり、先に七マークで勝ちます。|Doubles rank highest in their suit; ambitious bids are risky. First to seven marks wins.|きりふだを ふくむ ダブルは そのスートで さいきょうです。たかいビッドには きけんもあり、さきに ななマークで かちます。^切り札比較|Trump strength|きりふだ ひかく~d6-5~<~+d6-6^勝利|Match win|しょうり~@7マーク|7 marks|ななマーク',
 '切り札六、リード四、四を持つ時は？|Trump six, lead four, holding four: what follows?|きりふだろく、リードよん、よんを もつときは？^二と四|2–4|にとよん^零と六|0–6|ゼロとろく^一と二|1–2|いちとに^0^リードと候補|Lead and options|リードと こうほ~d1-4~>~d2-4~d0-6~d1-2',
 '二と四で従います。六は切り札扱いです。|Follow with two-four; six belongs to trump.|にと よんで したがいます。ろくは きりふだあつかいです。^出されたスートを持つなら優先します。|Follow the led suit when you have it.|だされた スートを もつなら ゆうせんします。'
 ]),
 buki:guide('buki',[
 'オーストリアの牌|Austrian tiles|オーストリアの はい^ブキドミノはオーストリアで遊ばれると紹介されています。ダブルのない特別なセットを使います。|Bukidomino is documented in Austria and uses a special set without doubles.|ブキドミノは オーストリアで あそばれると しょうかいされています。ダブルのない とくべつな セットを つかいます。^零から八|Zero to eight|ゼロから はち~+d0-8~+d2-5~-d4-4',
 '仮想チップ|Match chips|かそう チップ^親以外は対局内のチップを二、四、六から選びます。実際のお金ではありません。五局の獲得量で競います。|Non-bankers choose two, four or six in-game chips, not real money. Compare winnings over five deals.|おやいがいは たいきょくないの チップを に、よん、ろくから えらびます。じっさいの おかねでは ありません。ごきょくの かくとくりょうで きそいます。^対局用|Match only|たいきょくよう~@2|2|に~@4|4|よん~@6|6|ろく~>~@5局|5 deals|ごきょく',
 '端をつなぐ|Connect ends|はしを つなぐ^端と同じ目でつなぎ、出せなければパスです。親以外は第三手番までにチップを選びましょう。|Match an exposed pip, or pass if blocked. Non-bankers choose chips by their third turn.|はしと おなじめで つなぎ、だせなければ パスです。おやいがいは だいさんてばんまでに チップを えらびましょう。^合法な手|Legal move|ごうほうな て~d1-7~>~+d7-8~-d3-4',
 '局を終える|End a deal|きょくを おえる^手牌を出し切れば局の勝者。全員が詰まれば残りの目が最少の人が勝者です。|Go out to win a deal. If everybody is blocked, the fewest remaining pips wins.|てはいを だしきれば きょくの しょうしゃ。ぜんいんが つまれば のこりの めが さいしょうの ひとが しょうしゃです。^ブロック|Blocked|ブロック~+d1-2~d3-5~d4-8',
 'チップの精算|Settle chips|チップの せいさん^親と他の席でチップを精算します。目の残りを減らしながら、手の強さを落ち着いて考えましょう。|Settle match chips between the banker and other seats. Focus on reducing leftover pips.|おやと ほかの せきで チップを せいさんします。めの のこりを へらしながら、ての つよさを おちついて かんがえましょう。^局終了|Deal end|きょくしゅうりょう~@親|Banker|おや~↔~@他の席|Other seats|ほかのせき',
 'セットにない牌は？|Which tile is not in the set?|セットに ない はいは？^一と八|1–8|いちとはち^四と四|4–4|よんとよん^零と六|0–6|ゼロとろく^1^候補|Options|こうほ~d1-8~d4-4~d0-6',
 'ダブルは除きます。|Doubles are removed.|ダブルは のぞきます。^同じ目が二つの牌を探しましょう。|Look for equal halves.|おなじめが ふたつの はいを さがしましょう。'
 ]),
 pulle:guide('buki',[
 'プレの仕組み|Pulle|プレの しくみ^オーストリアのドミノの紹介にあるプレは、罰点で一人ずつ脱落する方式です。|Pulle is documented among Austrian domino games. Players are eliminated by penalties.|オーストリアの ドミノの しょうかいにある プレは、ばってんで ひとりずつ だつらくする ほうしきです。^四人|Four players|よにん~@自分|You|じぶん~@席二|Seat 2|せきに~@席三|Seat 3|せきさん~@席四|Seat 4|せきよん',
 '百一点に注意|Avoid 101|ひゃくいってんに ちゅうい^残った目は罰点になり、百一点以上で脱落します。最後の一人が対局用チップを受け取ります。|Leftover pips add penalties. At 101 you are out; the final survivor wins the in-game chips.|のこっためは ばってんになり、ひゃくいってんいじょうで だつらくします。さいごの ひとりが たいきょくようチップを うけとります。^罰点の合計|Penalty total|ばってんの ごうけい~@95|95|きゅうじゅうご~+~@6|6|ろく~=~-@101|101|ひゃくいち',
 '置くかパス|Play or pass|おくか パス^ダブルを除いた牌で、普通のドミノのように端をつなぎます。出せないならパスです。|Use non-doubles and match the ends as in block dominoes. Pass if blocked.|ダブルを のぞいた はいで、ふつうの ドミノのように はしを つなぎます。だせないなら パスです。^適合する牌|Matching tile|てきごうする はい~d2-7~>~+d7-1~-d4-5',
 '局間の調整|Between deals|きょくかんの ちょうせい^全員が残っている間は、局の前に仮想チップ一枚で罰点を他の三人の真ん中付近に戻せます。|While all four survive, spend one virtual chip before a deal to reset your penalties near the middle of the other three.|ぜんいんが のこっているあいだは、きょくの まえに かそうチップ いちまいで ばってんを ほかの さんにんの まんなかふきんに もどせます。^買い戻し|Reset|かいもどし~@自分90|You 90|じぶんきゅうじゅう~>~@20・40・60|Others 20,40,60|ほかにじゅう、よんじゅう、ろくじゅう~>~+@40|40|よんじゅう',
 '重い目を減らす|Reduce pips|おもいめを へらす^最後まで残るには、出せる時に重い牌を減らすのがコツです。点が低いことが有利になります。|To survive, shed high-pip tiles when possible. A lower score is better.|さいごまで のこるには、だせるときに おもいはいを へらすのが コツです。てんが ひくいことが ゆうりになります。^残り目|Remaining pips|のこりめ~+d1-2~-d7-8',
 '脱落する罰点は？|At what penalty total are you out?|だつらくする ばってんは？^五十|50|ごじゅう^六十一|61|ろくじゅういち^百一|101|ひゃくいち^2^罰点|Penalties|ばってん~@？|?|？~>~@脱落|Out|だつらく',
 '百一点以上です。|At 101 or more.|ひゃくいってん いじょうです。^罰点を積み上げないのが大切です。|Avoid accumulating penalties.|ばってんを つみあげないのが たいせつです。'
 ]),
 'austrian-block':guide('buki',[
 'ダブル無し|No doubles|ダブルなし^オーストリア式のブロックは同じ目が二つある牌を除くドミノです。ドロー式との違いを見ましょう。|Austrian Block excludes all doubles. Compare it with the draw version.|オーストリアしきの ブロックは おなじめが ふたつある はいを のぞく ドミノです。ドローしきとの ちがいを みましょう。^使用牌|Set|しようはい~+d0-8~-d8-8',
 '一局の勝者|Deal winner|いっきょくの しょうしゃ^出し切る人が勝ち。全員パスしたら残り目が最も少ない人が勝ちです。|Go out to win; if everyone passes, the lowest remaining pip total wins.|だしきる ひとが かち。ぜんいん パスしたら のこりめが もっとも すくない ひとが かちです。^手の残り|Hand remainder|ての のこり~+@0枚|Empty|ゼロまい~@残りあり|Tiles left|のこりあり',
 'つなぐ端|Matching ends|つなぐ はし^片端が七なら七を含む牌が置けます。左右のうち合う方を選びましょう。|An end of seven accepts a seven tile. Choose the matching end.|かたはしが なななら ななを ふくむ はいが おけます。さゆうのうち あうほうを えらびましょう。^端|End|はし~d3-7~>~+d7-8~-d1-2',
 '出せない手番|Blocked turn|だせない てばん^端が二と五、手に零と三しかなければパスします。余った配り残しからは引きません。|With ends two and five and only zero-three, pass. Do not draw from undealt tiles.|はしが にと ご、てに ゼロと さんしか なければ パスします。あまった くばりのこしからは ひきません。^場と手|Table and hand|ばと て~d2-5~d0-3~>~@パス|Pass|パス',
 '目の重さ|Compare pips|めの おもさ^ブロックでは出せないことも勝負の一部です。残りが一と三なら四点、七と八なら十五点を比べます。|Blocking is part of the contest. Compare a remaining one-three (4) with seven-eight (15).|ブロックでは だせないことも しょうぶの いちぶです。のこりが いちと さんなら よんてん、ななと はちなら じゅうごてんを くらべます。^少ない方|Lower|すくないほう~+d1-3~<~d7-8',
 '出せない時は？|When blocked?|だせない ときは？^パス|Pass|パス^一枚引く|Draw one|いちまい ひく^ダブルを出す|Play double|ダブルを だす^0^ブロック|Blocked|ブロック~d2-5~d0-3',
 'パスです。山からは引きません。|Pass; no drawing.|パスです。やまからは ひきません。^ブロックとドローの違いです。|That is the difference from Draw.|ブロックと ドローの ちがいです。'
 ]),
 'austrian-draw':guide('buki',[
 'ドローのある型|Draw variation|ドローの ある かた^同じオーストリア式でも、ドローは出せない時に補充する型です。ダブル無しは共通です。|Austrian Draw adds drawing when blocked. Like Austrian Block, it excludes doubles.|おなじ オーストリアしきでも、ドローは だせないときに ほじゅうする かたです。ダブルなしは きょうつうです。^二つの型|Two variants|ふたつの かた~@ブロック|Block|ブロック~@ドロー|Draw|ドロー~+d0-8',
 '手を空に|Empty your hand|てを からに^出し切りが勝ち。山が尽きて全員が詰まったら残った目の少ない人が勝ちです。|Go out to win, or have fewer pips when stock is exhausted and all are blocked.|だしきりが かち。やまが つきて ぜんいんが つまったら のこっための すくないひとが かちです。^残り|Remainder|のこり~+@手なし|Empty|てなし~@山なし|No stock|やまなし',
 '補充してから|Draw then play|ほじゅうしてから^合う牌がなければ山から一枚ずつ引きます。合う牌が来たら、その手番で置きましょう。|Draw one at a time if there is no match. Once you draw a match, play it on that turn.|あう はいが なければ やまから いちまいずつ ひきます。あう はいが きたら、そのてばんで おきましょう。^補充順|Draw sequence|ほじゅうじゅん~@山|Stock|やま~>~d3-4~>~+d2-7',
 '例を試す|Try a situation|れいを ためす^場の端は二と五。三と四では合いません。山から二と七が来たら二の側に置けます。|Ends two and five do not match three-four. A drawn two-seven can be played on two.|ばの はしは にと ご。さんと よんでは あいません。やまから にと ななが きたら にの そばに おけます。^端と手|Ends and hand|はしと て~d2-5~-d3-4~>~+d7-2',
 '山がなくなった後|Empty stock|やまが なくなった あと^山がない時はパスになります。高い目の牌を手に残しすぎないようにしましょう。|When stock is empty, pass if blocked. Avoid holding too many high-pip tiles.|やまが ないときは パスになります。たかいめの はいを てに のこしすぎないように しましょう。^山切れ|Stock empty|やまぎれ~@0枚|Zero tiles|ゼロまい~>~@パス|Pass|パス',
 '山に牌があり出せない時は？|Stock remains but you cannot play. What now?|やまに はいがあり だせない ときは？^すぐパス|Pass immediately|すぐ パス^一枚ずつ引く|Draw one at a time|いちまいずつ ひく^勝利|Win|しょうり^1^山あり|Stock available|やまあり~@山|Stock|やま~>~@？|?|？',
 '一枚ずつ引きます。|Draw one at a time.|いちまいずつ ひきます。^出せる牌が来るまで補充できます。|Keep drawing until playable.|だせる はいが くるまで ほじゅうできます。'
 ]),
 nos:guide('nos',[
 'ルールを選ぶ親|Dealer chooses rules|ルールを えらぶ おや^オランダの資料にも載るノスでは、親の宣言でつなぎ方が変わります。毎局違う考え方が必要です。|Nos appears in Dutch domino references. The dealer chooses the connection rule each deal.|オランダの しりょうにも のる ノスでは、おやの せんげんで つなぎかたが かわります。まいきょく ちがう かんがえかたが ひつようです。^二種類の接続|Connection types|にしゅるいの せつぞく~@同じ目|Match|おなじめ~@合計7|Make 7|ごうけいなな',
 '五局の比較|Five deals|ごきょくの ひかく^ダブルや上がりでゲーム内チップを得て、局末に残り目の差を精算します。五局で比べます。|Doubles and going out earn match chips; settle differences in leftover pips. Compare after five deals.|ダブルや あがりで ゲームないチップを えて、きょくまつに のこりめの さを せいさんします。ごきょくで くらべます。^得点の流れ|Scoring flow|とくてんの ながれ~d3-3~>~@チップ|Match chips|チップ~>~@5局|5 deals|ごきょく',
 '契約を読む|Read the contract|けいやくを よむ^普通の接続なら端三に三を合わせます。合計七の規則なら端三に四を合わせます。列によって変わることもあります。|Normal rules match a three with three. Make-seven rules match three with four. Different arms can use different rules.|ふつうの せつぞくなら はしさんに さんを あわせます。ごうけいななの きそくなら はしさんに よんを あわせます。れつによって かわることも あります。^通常|Normal|つうじょう~d2-3~>~+d3-5^合計七|Make seven|ごうけいなな~d2-3~>~+d4-5',
 'ダブルを確認|Check doubles|ダブルを かくにん^契約によって次の枝にダブルが必要になります。画面に示された接続条件を毎回確かめましょう。|A contract may require doubles at particular stages. Check the displayed connection condition each turn.|けいやくによって つぎの えだに ダブルが ひつようになります。がめんに しめされた せつぞくじょうけんを まいかい たしかめましょう。^ダブル条件|Double required|ダブルじょうけん~d3-2~>~+d2-2~-d2-5',
 '局末の差|Pip difference|きょくまつの さ^残り目が十と四なら差は六。対局用チップの精算では、少ない目を残した方が有利になります。|Ten remaining pips versus four differs by six. Lower leftover pips are favorable in chip settlement.|のこりめが じゅうと よんなら さは ろく。たいきょくようチップの せいさんでは、すくないめを のこしたほうが ゆうりになります。^差|Difference|さ~@10|10|じゅう~-~@4|4|よん~=~@6|6|ろく',
 '合計七の列、端が三。合わせる目は？|Make-seven arm ends in three. What matches?|ごうけいななの れつ、はしが さん。あわせるめは？^二|2|に^三|3|さん^四|4|よん^2^合計七|Make seven|ごうけいなな~@3|3|さん~+~@？|?|？~=~@7|7|なな',
 '四です。三と四で七になります。|Four: three plus four is seven.|よんです。さんと よんで ななになります。^同じ目でなく合計七の契約でしたね。|This contract makes seven rather than matching.|おなじめでなく ごうけいななの けいやくでしたね。'
 ]),
 billitonnen:guide('nos',[
 '目隠しドミノ|Blind dominoes|めかくし ドミノ^ビリトンネンはノスの資料で紹介される伏せ牌のゲームです。目を見ずに端を決めるのが特徴です。|Billitonnen appears in Nos references. Its distinctive puzzle is choosing an end before seeing a tile.|ビリトンネンは ノスの しりょうで しょうかいされる ふせはいの ゲームです。めを みずに はしを きめるのが とくちょうです。^伏せ牌|Concealed tiles|ふせはい~B~B~B',
 '出し切り|Go out|だしきり^めくった牌をつなぎ、できるだけ早く手を空にするのが目的です。詰まった時は残り目を比べます。|Reveal matching tiles and empty your hand. If everyone is blocked, compare remaining pips.|めくったはいを つなぎ、できるだけ はやく てを からにするのが もくてきです。つまった ときは のこりめを くらべます。^手の枚数|Hand count|ての まいすう~B~B~>~B~>~+@0枚|Empty|ゼロまい',
 '先に端を選ぶ|Choose end first|さきに はしを えらぶ^右端の伏せ牌をめくる前に、左右どちらへつなぐか指定します。合う時は置いて続けられます。|Choose left or right before revealing the rightmost concealed tile. If it matches, place it and continue.|みぎはしの ふせはいを めくるまえに、さゆうどちらへ つなぐか していします。あうときは おいて つづけられます。^手順|Sequence|てじゅん~@右へ|Right|みぎへ~>~B~>~d2-5^一致したら|On match|いっちしたら~+@続行|Continue|ぞっこう',
 '外れたら左へ|Miss goes left|はずれたら ひだりへ^端を二に決めたのに、めくった牌が三と四なら外れ。その牌を手の一番左へ戻し、交代します。|Choose end two but reveal three-four: a miss. Move that tile to the left of your hand and pass the turn.|はしを にに きめたのに、めくった はいが さんと よんなら はずれ。そのはいを ての いちばんひだりへ もどし、こうたいします。^外れ|Miss|はずれ~@端2|End 2|はしに~>~-d3-4^手へ戻す|Return to hand|てへ もどす~*d3-4~B~B~@交代|Next seat|こうたい',
 '記憶のヒント|Memory clue|きおくの ヒント^外れた牌は左に移ります。次に右から何をめくるか、以前見た牌を覚えると考えやすくなります。|A miss moves to the left. Remembering revealed tiles helps anticipate the concealed order.|はずれたはいは ひだりに うつります。つぎに みぎから なにを めくるか、いぜん みた はいを おぼえると かんがえやすく なります。^牌の順|Tile order|はいの じゅん~*B~B~B~>~@右から|From right|みぎから',
 '選ぶのが先なのは？|What happens first?|えらぶのが さきなのは？^牌を表にする|Reveal tile|はいを おもてに する^左右の端を決める|Choose an end|さゆうの はしを きめる^山を引く|Draw|やまを ひく^1^伏せ牌|Concealed tile|ふせはい~@左か右|Left or right|ひだりか みぎ~>~B',
 '先に左右の端を決めます。|Choose the end first.|さきに さゆうの はしを きめます。^めくる前の選択がこの遊びの特徴です。|Choosing before revealing is the special rule.|めくるまえの せんたくが このあそびの とくちょうです。'
 ]),
 bluffing:guide('clarke',[
 '読み合う伏せ牌|Bluffing tiles|よみあう ふせはい^クラークのドミノ変種集に紹介されるブラフィング。置いた牌の目を相手に推測させます。|Bluffing is documented in R. C. Clarke’s domino variations. Other players judge your declared pips.|クラークの ドミノへんしゅしゅうに しょうかいされる ブラフィング。おいた はいの めを あいてに すいそくさせます。^宣言と裏|Claim and back|せんげんと うら~B~@2–4|2–4|にとよん',
 '五局で競う|Five deals|ごきょくで きそう^牌をなくすことを目指し、五局で勝った回数を比べます。疑いをかけるかどうかが鍵です。|Try to go out; compare deal wins over five. Decide carefully when to challenge.|はいを なくすことを めざし、ごきょくで かったかいすうを くらべます。うたがいを かけるかどうかが かぎです。^勝数|Deal wins|しょうすう~@5局|5 deals|ごきょく~>~+@最多勝|Most wins|さいたしょう',
 '伏せて宣言|Claim face down|ふせて せんげん^端が二なら、二と四だと宣言して牌を伏せます。実際の目は別でも構いません。|On end two, claim two-four and place face down. Its real pips may differ.|はしが になら、にと よんだと せんげんして はいを ふせます。じっさいの めは べつでも かまいません。^宣言|Claim|せんげん~d1-2~>~B~@2–4と宣言|Claim 2–4|にとよんと せんげん',
 '見破った時|Challenge succeeds|みやぶったとき^疑いをかけてめくると三と五だった。嘘の宣言が見つかったので、出した人が場の牌を取ります。|A challenge reveals three-five instead. The false claim is caught, so the player who placed it takes the layout.|うたがいを かけて めくると さんと ごだった。うその せんげんが みつかったので、だしたひとが ばの はいを とります。^実際の牌|Actual tile|じっさいの はい~B~>~-d3-5~>~@出した人へ|To bluffer|だしたひとへ',
 '本当なら逆|True claim|ほんとうなら ぎゃく^本当に二と四なら、疑った人が場の牌を全部取ります。挑戦すべきか考えてみましょう。|If the actual tile is two-four, the challenger takes every board tile. Think before challenging.|ほんとうに にと よんなら、うたがったひとが ばの はいを ぜんぶ とります。ちょうせんすべきか かんがえてみましょう。^本当の宣言|True claim|ほんとうの せんげん~B~>~+d2-4~>~@疑った人へ|To challenger|うたがったひとへ',
 '宣言が本当だった時、誰が場を取る？|If the claim was true, who takes the layout?|せんげんが ほんとうだったとき、だれが ばを とる？^出した人|Player who played|だしたひと^疑った人|Challenger|うたがったひと^誰も取らない|Nobody|だれも とらない^1^確認|Reveal|かくにん~@2–4|2–4|にとよん~>~d2-4',
 '疑った人が引き取ります。|The challenger takes the tiles.|うたがったひとが ひきとります。^嘘と本当で引き取る人が逆になります。|False and true claims reverse the recipient.|うそと ほんとうで ひきとるひとが ぎゃくになります。'
 ]),
 'double-edged':guide('clarke',[
 '二つの端を使う|Both edges|ふたつの はしを つかう^クラークの変種の一つ、ダブルエッジです。一手番で左右を両方伸ばすことが特徴です。|Double Edged is a Clarke variant where a turn can extend both ends.|クラークの へんしゅの ひとつ、ダブルエッジです。ひとてばんで さゆうを りょうほう のばすことが とくちょうです。^左右|Both sides|さゆう~d3-1~d1-2~d2-5',
 '出し切りと五局|Go out over five deals|だしきりと ごきょく^手を空にすることを目指します。詰まったら牌の枚数が少ない方、同じなら目の合計が少ない方です。|Aim to empty your hand. If blocked, fewest tiles first, then fewest pips.|てを からにすることを めざします。つまったら はいの まいすうが すくないほう、おなじなら めの ごうけいが すくないほうです。^枚数優先|Tile count first|まいすう ゆうせん~+d5-6~<~d0-1~d0-2',
 '二枚かダブル|Pair or double|にまいか ダブル^左右の端に一枚ずつ出すか、片側へダブル一枚を置きます。出せなければ二枚まで引きます。|Play one tile on each end or one double on one end. If blocked, draw up to two.|さゆうの はしに いちまいずつ だすか、かたがわへ ダブルいちまいを おきます。だせなければ にまいまで ひきます。^二枚の手|Two-tile turn|にまいの て~d3-1~d1-2~d2-4^一枚の手|Single move|いちまいの て~d1-2~+d2-2',
 '両側を利用|Use both ends|りょうがわを りよう^端が一と四なら、三と一、四と六を一手で置けます。普通の一枚だけでは足りません。|Ends one and four allow three-one and four-six together. One ordinary tile alone is not enough.|はしが いちと よんなら、さんと いち、よんと ろくを いってで おけます。ふつうの いちまいだけでは たりません。^一手の形|One turn|いっての かたち~+d3-1~d1-4~+d4-6',
 'ダブルを温存|Keep a double|ダブルを おんぞん^ダブルは一枚で出せるので、左右両方に合う組がない時の助けになります。五局の勝数で競います。|A double can be played alone when no pair fits both ends. Compare wins over five deals.|ダブルは いちまいで だせるので、さゆうりょうほうに あう くみが ないときの たすけに なります。ごきょくの しょうすうで きそいます。^単独で置ける|Single tile allowed|たんどくで おける~d1-4~>~+d4-4~-d4-5',
 '片側だけに置ける一枚は？|Which single tile may be played?|かたがわだけに おける いちまいは？^四と五|4–5|よんとご^四と四|4–4|よんとよん^どんな牌でも|Any tile|どんな はいでも^1^右端四|Right end 4|みぎはしよん~d1-4~>~d4-5~d4-4',
 '四のダブルなら一枚で置けます。|Double four may be played alone.|よんの ダブルなら いちまいで おけます。^普通の牌は左右への二枚組が必要です。|Ordinary tiles need a pair, one on each end.|ふつうの はいは さゆうへの にまいぐみが ひつようです。'
 ]),
 request:guide('clarke',[
 '仲間に頼む|Request a play|なかまに たのむ^クラークの変種リクエストでは、自分が出せなければ別の人に頼むのが特徴です。|In Clarke’s Request variant, a blocked turn asks others to play.|クラークの へんしゅ リクエストでは、じぶんが だせなければ べつのひとに たのむのが とくちょうです。^席の流れ|Seats|せきの ながれ~@自分|You|じぶん~>~@次の人|Next|つぎのひと',
 '早く出す|Go out|はやく だす^一枚ずつ牌を出して手を空にします。五局で勝った回数を競いましょう。|Play tiles one at a time to empty your hand. Compare wins across five deals.|いちまいずつ はいを だして てを からにします。ごきょくで かったかいすうを きそいましょう。^手牌|Hand|てはい~d3-4~d4-6~>~d4-6~>~@0枚|Empty|ゼロまい',
 '頼む順番|Request in order|たのむ じゅんばん^出せないと次の人、その次の人へ順番に頼みます。誰かが出したら、元の手番の次へ進みます。|Ask others in order when blocked. Once someone plays, resume after the original turn’s player.|だせないと つぎのひと、そのつぎのひとへ じゅんばんに たのみます。だれかが だしたら、もとのてばんの つぎへ すすみます。^頼む流れ|Request flow|たのむ ながれ~@自分不可|You blocked|じぶんふか~>~@次の人|Next|つぎのひと~>~+d2-4',
 '全員が無理なら|Nobody can play|ぜんいんが むりなら^一周して誰も出せなかったら、元の手番の人が端の目に合わない牌でも出せます。|If a full circuit finds no play, the original player may play without matching the end.|いっしゅうして だれも だせなかったら、もとのてばんの ひとが はしのめに あわない はいでも だせます。^全員パス後|After all pass|ぜんいんパスご~d2-5~>~+d3-4~@特例|Exception|とくれい',
 '通常時は一致|Normal matching|つうじょうじは いっち^いつでも自由に置けるわけではありません。全員に頼んでも無理だった時だけの特例です。|Free matching is not always allowed; the exception follows a full failed request circuit.|いつでも じゆうに おけるわけでは ありません。ぜんいんに たのんでも むりだったときだけの とくれいです。^普通の手|Normal turn|ふつうの て~d2-5~+d5-6~-d3-4',
 '全員に頼んでも出せない時は？|Nobody can help. What now?|ぜんいんに たのんでも だせないときは？^元の人が自由に出す|Original may play freely|もとのひとが じゆうに だす^全員が山を引く|All draw|ぜんいんが やまを ひく^終了|End deal|しゅうりょう^0^一周後|After a circuit|いっしゅうご~@全員不可|All blocked|ぜんいんふか~>~@元の手番|Original|もとのてばん',
 '元の人に自由な一手が認められます。|The original player gets a free placement.|もとのひとに じゆうな いってが みとめられます。^一周全員が出せなかった時の特例です。|That is the special all-blocked rule.|いっしゅう ぜんいんが だせなかったときの とくれいです。'
 ]),
 'keep-left':guide('clarke',[
 '左折する列|Turn left|させつする れつ^クラークの変種キープレフトでは、並びが左に曲がります。ただ同じ目を合わせるだけではありません。|Clarke’s Keep Left bends its domino chain to the left, adding spatial planning.|クラークの へんしゅ キープレフトでは、ならびが ひだりに まがります。ただ おなじめを あわせるだけでは ありません。^曲がり角|Corner|まがりかど~d2-4~d4-4~↰~d4-1',
 '場所も勝負|Space matters|ばしょも しょうぶ^手牌を出し切るのが目的。置ける場所がなく詰まれば残り目を比べ、五局の勝数で競います。|Aim to empty your hand. If blocked by lack of space, compare leftover pips; play five deals.|てはいを だしきるのが もくてき。おける ばしょが なく つまれば のこりめを くらべ、ごきょくの しょうすうで きそいます。^空間|Space|くうかん~@空き|Free space|あき~>~+d1-5~@5局|5 deals|ごきょく',
 'ダブルの先|After a double|ダブルの さき^ダブルから先は進行方向の左へ曲がります。普通の牌の先は同じ方向に進みます。|The chain turns left after a double. After an ordinary tile, it continues straight.|ダブルから さきは しんこうほうこうの ひだりへ まがります。ふつうの はいの さきは おなじほうこうに すすみます。^ダブル|Double|ダブル~d2-4~d4-4~↰~d4-5^普通|Ordinary|ふつう~d2-4~>~d4-5',
 '重なりは禁止|Do not overlap|かさなりは きんし^端と目が合っていても、曲がった先が別の牌に重なるなら置けません。反対の端を見ましょう。|A pip match is illegal if the turn would overlap another tile. Check the other end.|はしと めが あっていても、まがったさきが べつのはいに かさなるなら おけません。はんたいの はしを みましょう。^空間がない|Overlap|くうかんがない~d4-4~↰~-d4-5~-@衝突|Overlap|しょうとつ',
 '先を考える|Plan ahead|さきを かんがえる^ダブルを置く前に、左へ曲がった次の場所を想像してみましょう。空間の余裕が大切です。|Before placing a double, picture the next left turn and leave room for it.|ダブルを おくまえに、ひだりへ まがった つぎのばしょを そうぞうしてみましょう。くうかんの よゆうが たいせつです。^次の場所|Next space|つぎの ばしょ~d3-3~↰~+@空き|Free|あき',
 'ダブルの後はどちらへ？|Which direction after a double?|ダブルの あとは どちらへ？^右|Right|みぎ^左|Left|ひだり^いつも直進|Always straight|いつも ちょくしん^1^進行方向|Direction|しんこうほうこう~@進行|Forward|しんこう~>~d3-3~@？|?|？',
 '左へ曲がります。|Turn left.|ひだりへ まがります。^名前のキープレフトが手掛かりです。|The name Keep Left is your clue.|なまえの キープレフトが てがかりです。'
 ]),
 'give-or-take':guide('clarke',[
 '出すか取るか|Give or take|だすか とるか^クラークの変種ギブオアテイクは、場から牌を取ることで手牌が増える面白いドミノです。|Clarke’s Give or Take lets players take tiles back from the layout instead of drawing.|クラークの へんしゅ ギブオアテイクは、ばから はいを とることで てはいが ふえる おもしろい ドミノです。^場と手|Layout and hand|ばと て~d1-3~↔~@手牌|Hand|てはい',
 '手を減らす|Reduce your hand|てを へらす^手牌を出し切った人が局の勝者です。詰まりや同じ局面で局が終わる時は残り目を比較します。五局で競います。|Go out to win a deal; if play stalls or repeats, compare leftover pips. Play five deals.|てはいを だしきったひとが きょくの しょうしゃです。つまりや おなじきょくめんで きょくが おわるときは のこりめを ひかくします。ごきょくで きそいます。^目標|Goal|もくひょう~d1-2~>~+@手なし|Empty|てなし',
 'まず置く|Play if possible|まず おく^端に合う牌があったら置きます。合う牌がない時だけ、左右いずれかの端牌を取れます。|Play a matching tile if possible. Only when none fits, take an end tile.|はしに あうはいが あったら おきます。あうはいが ないときだけ、さゆういずれかの はしはいを とれます。^合法な場合|If playable|ごうほうな ばあい~d2-3~>~+d3-4~-@取る|Take|とる',
 '端から戻す|Take an end|はしから もどす^端が二と五で、手に三と四だけなら、端の牌一枚を取って手番終了。次の人へ移ります。|Ends two and five, holding only three-four: take one end tile and end the turn.|はしが にと ごで、てに さんと よんだけなら、はしの はいいちまいを とって てばんしゅうりょう。つぎのひとへ うつります。^場から取る|Take from layout|ばから とる~d2-1~d1-5~>~@手へ|To hand|てへ^次の番|Next turn|つぎの ばん~@交代|Rotate|こうたい',
 'どちらを取る|Which end?|どちらを とる^取った牌で次の手を作れるか考えます。中央の牌を好きに抜くことはできません。|Choose an end tile that might help next turn. You cannot remove an arbitrary middle tile.|とったはいで つぎのてを つくれるか かんがえます。ちゅうおうの はいを すきに ぬくことは できません。^取り方|Removable|とりかた~+d2-1~-d1-3~+d3-5',
 '置けない時は何を取る？|When blocked, what do you take?|おけないときは なにを とる？^山から二枚|Two from stock|やまから にまい^中央の牌|Middle tile|ちゅうおうの はい^端の牌一枚|One end tile|はしの はい いちまい^2^場|Layout|ば~d2-1~d1-3~d3-5',
 '端の一枚です。その場で交代します。|One end tile, then the turn ends.|はしの いちまいです。そのばで こうたいします。^山から補充するゲームではありません。|This variant does not draw from stock.|やまから ほじゅうする ゲームでは ありません。'
 ]),
 speed:guide('clarke',[
 '時間を競う|Speed dominoes|じかんを きそう^クラークのスピードは手番中に続けて置けるドミノです。短い制限時間も特徴です。|Clarke’s Speed lets a player make several placements during a timed turn.|クラークの スピードは てばんちゅうに つづけて おける ドミノです。みじかい せいげんじかんも とくちょうです。^制限|Limit|せいげん~@20秒|20 sec|にじゅうびょう~@最大3枚|Up to 3|さいだいさんまい',
 '五局の勝数|Win deals|ごきょくの しょうすう^最初に手を空にするか、全員が詰まれば残り目が少ない方が局の勝者。五局で競います。|Go out first or win a block with the lowest pip total. Compare wins after five deals.|さいしょに てを からにするか、ぜんいんが つまれば のこりめが すくないほうが きょくの しょうしゃ。ごきょくで きそいます。^手を減らす|Shed tiles|てを へらす~d6-6~d6-5~d5-3~>~@0枚|Empty|ゼロまい',
 '最大三枚|Up to three|さいだい さんまい^最も重い牌が開始牌。合う端を選んで、二十秒以内に三枚まで置けます。途中で手番を終えても構いません。|The heaviest tile opens. Match ends and play up to three within twenty seconds; you can stop earlier.|もっとも おもいはいが かいしはい。あうはしを えらんで、にじゅうびょういないに さんまいまで おけます。とちゅうで てばんを おえても かまいません。^開始から|Opening|かいしから~d6-6~>~d6-5~>~d5-3',
 '連続の考え方|Chain a turn|れんぞくの かんがえかた^端が六なら六と五、次に五と三、さらに三と一をつなげれば三枚です。つながる順番を先に考えましょう。|End six can receive six-five, five-three, then three-one: three tiles. Plan the sequence.|はしが ろくなら ろくとご、つぎに ごとさん、さらに さんといちを つなげれば さんまいです。つながる じゅんばんを さきに かんがえましょう。^三枚の順番|Three plays|さんまいの じゅんばん~d6-5~>~d5-3~>~d3-1',
 '時間切れ|When time runs out|じかんぎれ^二十秒が過ぎると手番が進みます。残り時間を見ながら、確実な一手を選びましょう。|After twenty seconds the turn advances. Watch the clock and choose a reliable move.|にじゅうびょうが すぎると てばんが すすみます。のこりじかんを みながら、かくじつな いってを えらびましょう。^時計|Clock|とけい~@20秒|20 sec|にじゅうびょう~>~@0秒|0 sec|ゼロびょう~>~@交代|Rotate|こうたい',
 '一手番の最大枚数は？|Maximum tiles per turn?|ひとてばんの さいだいまいすうは？^一枚|One|いちまい^三枚|Three|さんまい^六枚|Six|ろくまい^1^手番|Turn|てばん~@20秒|20 sec|にじゅうびょう~>~@？枚|? tiles|なんまい',
 '三枚までです。|Up to three.|さんまいまでです。^二十秒の中で連続して置きます。|Play consecutively within twenty seconds.|にじゅうびょうの なかで れんぞくして おきます。'
 ]),
 'dead-space':guide('clarke',[
 '零は使えない|Zero is unplayable|ゼロは つかえない^クラークのデッドスペースは、空白の零が置けないという変種です。配られた時から難しい牌が混ざります。|Clarke’s Dead Space forbids playing tiles containing blank zero.|クラークの デッドスペースは、くうはくの ゼロが おけないという へんしゅです。くばられたときから むずかしい はいが まざります。^牌の制約|Restricted tiles|はいの せいやく~+d1-5~-d0-5',
 '残り目を抑える|Lower remaining pips|のこりめを おさえる^全員が置けない時は残り目が少ない人が局の勝者。五局で勝数を競います。|When all are blocked, lowest remaining pips wins the deal. Compare wins over five.|ぜんいんが おけないときは のこりめが すくないひとが きょくの しょうしゃ。ごきょくで しょうすうを きそいます。^残り点|Remaining pips|のこりてん~+d0-1~<~d5-6',
 '置いたら補充|Play and draw|おいたら ほじゅう^零以外の合う牌を置いた後、山に残りがあれば一枚引いて交代します。|Play a matching nonzero tile, then draw one if stock remains and pass the turn.|ゼロいがいの あうはいを おいたあと、やまに のこりが あれば いちまい ひいて こうたいします。^手番|Turn|てばん~d2-3~>~+d3-4~>~@1枚引く|Draw one|いちまい ひく',
 '零を避ける|Avoid zero|ゼロを さける^端が四でも四と零は置けません。四と五なら普通につなげます。出せなければ山から一枚引きます。|Even on end four, four-zero is illegal; four-five fits. When blocked, draw one.|はしが よんでも よんとゼロは おけません。よんとごなら ふつうに つなげます。だせなければ やまから いちまい ひきます。^候補|Candidates|こうほ~d1-4~>~-d4-0~+d4-5',
 '山切れ|Empty stock|やまぎれ^補充ができなくなると、出せない手番はパスです。零を含む牌は目の小さいものほど罰が軽いですね。|Once stock runs out, pass if blocked. Unplayable zeros with lower other pips cost less.|ほじゅうが できなくなると、だせない てばんは パスです。ゼロを ふくむはいは めの ちいさいものほど ばつが かるいですね。^山の後|After stock|やまの あと~@0枚|Empty stock|ゼロまい~>~@パス|Pass|パス',
 '端が四、置ける牌は？|End four: which tile is allowed?|はしが よん、おけるはいは？^零と四|0–4|ゼロとよん^四と六|4–6|よんとろく^二と三|2–3|にとさん^1^端四|End 4|はしよん~d1-4~>~d0-4~d4-6~d2-3',
 '四と六です。零を含まない一致牌ですね。|Four-six: it matches without a zero.|よんと ろくです。ゼロを ふくまない いっちはいですね。^零を含む牌は禁止でした。|Tiles containing zero cannot be played.|ゼロを ふくむ はいは きんしでした。'
 ]),
 'one-up':guide('clarke',[
 '一つ上の目|One higher|ひとつうえの め^クラークのワンアップは同じ目でなく、一つ大きい目をつなぐドミノです。|Clarke’s One Up connects a pip one higher, not an equal one.|クラークの ワンアップは おなじめでなく、ひとつ おおきいめを つなぐ ドミノです。^次の目|Next pip|つぎの め~@3|3|さん~>~@4|4|よん',
 '五局で競う|Five-deal contest|ごきょくで きそう^手をなくすか、全員が詰まった時に残り目が少なければ勝ち。五局の勝数を比べます。|Go out first or have fewer pips on a block. Compare wins over five deals.|てを なくすか、ぜんいんが つまったときに のこりめが すくなければ かち。ごきょくの しょうすうを くらべます。^勝数|Wins|しょうすう~@5局|5 deals|ごきょく~>~+@最多勝|Most wins|さいたしょう',
 '三の次は四|Four after three|さんの つぎは よん^端が三なら四を含む牌をつなぎます。普通のドミノと違って三を合わせるわけではありません。|End three accepts a tile with four, rather than one with three.|はしが さんなら よんを ふくむはいを つなぎます。ふつうの ドミノと ちがって さんを あわせるわけでは ありません。^合法な手|Legal move|ごうほうな て~d1-3~>~+d4-2~-d3-6',
 '六の次は零|Zero follows six|ろくの つぎは ゼロ^零から六までが一周します。六の端なら零と五をつなげます。|The pips cycle from zero through six. End six accepts zero-five.|ゼロから ろくまでが いっしゅうします。ろくの はしなら ゼロとごを つなげます。^一周|Wraparound|いっしゅう~d2-6~>~+d0-5~-d6-3',
 '出せない時|Blocked|だせないとき^合う牌がないなら山から一枚ずつ引きます。山が尽きたらパスです。|Draw one at a time if no legal tile fits, then pass once stock is empty.|あうはいが ないなら やまから いちまいずつ ひきます。やまが つきたら パスです。^補充|Draw|ほじゅう~@山|Stock|やま~>~@1枚|One|いちまい~>~@置く|Play|おく',
 '端が六なら必要な目は？|What pip follows six?|はしが ろくなら ひつような めは？^六|6|ろく^五|5|ご^零|0|ゼロ^2^目の一周|Pip cycle|めの いっしゅう~@5|5|ご~>~@6|6|ろく~>~@？|?|？',
 '零です。六の次は零に戻ります。|Zero: the sequence wraps around.|ゼロです。ろくの つぎは ゼロに もどります。^一つ大きい目を一周で考えます。|Think of one higher on a cycle.|ひとつ おおきい めを いっしゅうで かんがえます。'
 ]),
 'pick-up':guide('clarke',[
 'ダブルで引き取り|Double pickup|ダブルで ひきとり^クラークのピックアップでは、ダブルを出すと前に置いた人が場から牌を引き取ります。|In Clarke’s Pick Up, playing a double makes the previous placer collect matching tiles.|クラークの ピックアップでは、ダブルを だすと まえに おいたひとが ばから はいを ひきとります。^ダブルの力|Double effect|ダブルの ちから~d3-3~>~@引き取り|Pick up|ひきとり',
 '出し切る競争|Race to empty|だしきる きょうそう^手牌を減らして上がりを目指します。詰まれば残り目を比べ、五局の勝数で決まります。|Shed tiles to go out. If blocked, compare pips. The most wins in five deals wins.|てはいを へらして あがりを めざします。つまれば のこりめを くらべ、ごきょくの しょうすうで きまります。^局勝ち|Deal win|きょくがち~d2-4~>~@0枚|Empty|ゼロまい',
 '普通の一手|Ordinary play|ふつうの いって^端に同じ目をつなげます。ダブルだけは特別な引き取りを起こします。|Match an exposed end normally. Doubles trigger a special pickup.|はしに おなじめを つなげます。ダブルだけは とくべつな ひきとりを おこします。^通常|Ordinary|つうじょう~d1-3~>~d3-4^特別|Special|とくべつ~d1-3~>~*d3-3',
 '三のダブル|Double three|さんの ダブル^三のダブルを置いたら、以前に置いた人は三を含む場の牌を全て取ります。今出したダブルは残ります。|Play double three; the previous placer collects all other tiles containing three. The new double remains.|さんの ダブルを おいたら、いぜんに おいたひとは さんを ふくむ ばの はいを すべて とります。いま だした ダブルは のこります。^対象|Collected|たいしょう~*d1-3~*d3-5~d5-6^残る|Remains|のこる~+d3-3',
 '直前に置いた人|Previous placer|ちょくぜんに おいたひと^途中で誰かがパスしていても、最後に実際に置いた人が引き取ります。ダブルを使う時に覚えておきましょう。|Even if someone passed, the last player who actually placed a tile collects. Remember that when using doubles.|とちゅうで だれかが パスしていても、さいごに じっさいに おいたひとが ひきとります。ダブルを つかうときに おぼえておきましょう。^順番|Order|じゅんばん~@置いた人|Previous placer|おいたひと~>~@パス|Pass|パス~>~d3-3',
 '引き取るのは誰？|Who collects?|ひきとるのは だれ？^直前に牌を置いた人|Previous placer|ちょくぜんに はいを おいたひと^全員|Everyone|ぜんいん^今ダブルを置いた人|Double player|いま ダブルを おいたひと^0^ダブル発動|Double effect|ダブルはつどう~d3-3~>~@誰へ？|To whom?|だれへ？',
 '直前に置いた人です。|The previous placer.|ちょくぜんに おいたひとです。^パスをした人ではなく、実際に置いた人です。|Not a passer, but the actual previous placer.|パスを したひとではなく、じっさいに おいたひとです。'
 ]),
 'flower-scorpion':guide('flowerscorpion',[
 '花とサソリ|Flower and scorpion|はなと サソリ^中東かモロッコに由来する可能性が紹介される遊びですが、発祥は確定していません。二組のサイコロを使います。|Sources suggest Middle Eastern or Moroccan roots, but the origin is uncertain. Two pairs of dice distinguish this game.|ちゅうとうか モロッコに ゆらいする かのうせいが しょうかいされる あそびですが、はっしょうは かくていしていません。ふたくみの サイコロを つかいます。^花とサソリ|Dice pairs|はなと サソリ~+@花|Flower|はな~d2-4~-@サソリ|Scorpion|サソリ~d1-5',
 '二十点を目指す|Race to twenty|にじゅってんを めざす^花は加点、サソリは減点です。両端の目が同じでも加点され、先に二十点で勝利します。|Flowers add points, scorpions deduct them, and equal ends also score. Reach twenty to win.|はなは かてん、サソリは げんてんです。りょうたんの めが おなじでも かてんされ、さきに にじゅってんで しょうりします。^得点|Scoring|とくてん~+@花＋|Flower +|はなプラス~-@サソリ−|Scorpion −|サソリマイナス~>~@20点|20 pts|にじゅってん',
 '置いた牌を比べる|Compare played tile|おいたはいを くらべる^花の目が二と四なら、その組と同じ牌を出すと一点。サソリの目の牌だと一点引かれます。|If flowers show two and four, playing that tile adds one. A scorpion match deducts one.|はなの めが にと よんなら、そのくみと おなじはいを だすと いってん。サソリの めのはいだと いってん ひかれます。^花に一致|Flower match|はなに いっち~d2-4~=~+@＋1|+1|プラスいち^サソリに一致|Scorpion match|サソリに いっち~d1-5~=~-@−1|−1|マイナスいち',
 '両端も比べる|Compare both ends|りょうたんも くらべる^両端が花の組と合えば、普通の端では二点加算。ダブルが端にあると増えます。サソリなら同じように減点です。|If both exposed ends match the flower pair, ordinary ends add two. End doubles increase it; scorpions deduct likewise.|りょうたんが はなの くみと あえば、ふつうの はしでは にてん かさん。ダブルが はしに あると ふえます。サソリなら おなじように げんてんです。^花二と四|Flower 2 and 4|はなにとよん~d2-3~d3-4~=~+@＋2|+2|プラスに',
 '見てから置く|Check first|みてから おく^サイコロはその局の目印。出す牌だけでなく、新しい両端の目も置く前に確かめましょう。|Dice stay as the deal’s markers. Check both your tile and the resulting exposed ends.|サイコロは そのきょくの めじるし。だすはいだけでなく、あたらしい りょうたんの めも おくまえに たしかめましょう。^確認の順序|Check order|かくにんの じゅんじょ~@牌|Tile|はい~>~@新しい両端|New ends|あたらしい りょうたん~>~@得失点|Gain/loss|とくしってん',
 'サソリの目の牌を置くと？|Play a scorpion tile: effect?|サソリの めのはいを おくと？^加点|Add|かてん^減点|Deduct|げんてん^即勝利|Instant win|すぐ しょうり^1^サソリ|Scorpion|サソリ~-@1と5|1 and 5|いちとご~d1-5',
 '減点です。花なら加点になります。|Deduct. Flowers add instead.|げんてんです。はななら かてんになります。^二組のサイコロのどちらに合うか見ましょう。|Check which dice pair matches.|ふたくみの サイコロの どちらに あうか みましょう。'
 ]),
 'eleven-point':guide('elevenpoint',[
 '取りたくない牌|Avoid the penalty|とりたくない はい^イレブンポイントは、ドミノでトランプのハーツに似た勝負を楽しむ遊びです。罰点牌を避けます。|Eleven Point uses dominoes for a Hearts-like trick game, avoiding penalty tiles.|イレブンポイントは、ドミノで トランプの ハーツに にた しょうぶを たのしむ あそびです。ばってんはいを さけます。^罰点牌|Penalty tiles|ばってんはい~-d0-0~-d3-4',
 '罰点が少ない方|Lowest penalties|ばってんが すくないほう^零のダブルは四点、三を含む牌は一点の罰点です。誰かが百十点に達した局で、最少の人が勝ちです。|Double zero costs four and tiles containing three cost one. Lowest total wins after someone reaches 110.|ゼロの ダブルは よんてん、さんを ふくむはいは いってんの ばってんです。だれかが ひゃくじゅってんに たっしたきょくで、さいしょうのひとが かちです。^点|Points|てん~d0-0~=~-@4|4|よん~d3-5~=~-@1|1|いち',
 '交換とリード|Pass and lead|こうかんと リード^三枚選んで左隣へ渡してから始めます。先手が牌のスートを決め、持っていればそのスートを出します。|Exchange three tiles to the left. The lead chooses a tile suit; follow it when you can.|さんまい えらんで ひだりどなりへ わたしてから はじめます。せんてが はいの スートを きめ、もっていれば そのスートを だします。^三枚交換|Pass three|さんまいこうかん~d0-0~d3-6~d3-4~>~@左隣|Left neighbor|ひだりどなり',
 '一巡の勝負|A trick|いちじゅんの しょうぶ^四のスートなら、四と六は四と二より強く、四のダブルはさらに強いです。勝者が場の牌を取ります。|In suit four, four-six beats four-two, and double four is stronger still. The winner collects the trick.|よんの スートなら、よんとろくは よんとにより つよく、よんの ダブルは さらに つよいです。しょうしゃが ばの はいを とります。^強さ|Rank|つよさ~d2-4~<~d4-6~<~+d4-4',
 '全部取る例外|Take all penalties|ぜんぶ とる れいがい^全罰点を一人で取ると、逆にその人は零点、他の人は二十二点の罰点です。確実に全て取れる時だけ考えましょう。|Take all penalty points and you receive zero; every opponent gets 22. Consider it only when all are attainable.|ぜんばってんを ひとりで とると、ぎゃくに そのひとは ゼロてん、ほかのひとは にじゅうにてんの ばってんです。かくじつに すべて とれるときだけ かんがえましょう。^全部取得|All penalties|ぜんぶ しゅとく~@11点全部|All 11|じゅういってん ぜんぶ~>~+@自分0|You 0|じぶんゼロ~-@他22|Others 22|ほかにじゅうに',
 '零のダブルの罰点は？|Penalty for double zero?|ゼロの ダブルの ばってんは？^一点|1|いってん^四点|4|よんてん^十一点|11|じゅういってん^1^罰点牌|Penalty tile|ばってんはい~d0-0~=~@？|?|？',
 '四点です。他の三を含む牌は一点です。|Four. Other tiles containing three cost one.|よんてんです。ほかの さんを ふくむはいは いってんです。^二種類の罰点牌を覚えましょう。|Remember the two types of penalty tiles.|にしゅるいの ばってんはいを おぼえましょう。'
 ]),
 'twenty-one-point':guide('elevenpoint',[
 '二十一の型|Twenty-One variant|にじゅういちの かた^イレブンポイントの資料に紹介される別ルールです。トリックの仕組みは同じですが、罰点になる牌が違います。|A related variant of Eleven Point. Tricks work alike, but penalties change.|イレブンポイントの しりょうに しょうかいされる べつルールです。トリックの しくみは おなじですが、ばってんになる はいが ちがいます。^違う罰点牌|Different penalties|ちがう ばってんはい~-d0-0~-d2-3~-d3-4',
 '罰点二十一|Twenty-one penalties|ばってん にじゅういち^零のダブルは十一点。目の合計が五から七なら一点。誰かが二百十点に達した局で罰点が最少なら勝利です。|Double zero costs eleven; totals five through seven cost one. Lowest penalties win after someone reaches 210.|ゼロの ダブルは じゅういってん。めの ごうけいが ごから なななら いってん。だれかが にひゃくじゅってんに たっしたきょくで ばってんが さいしょうなら しょうりです。^罰点比較|Penalty comparison|ばってんひかく~d0-0~=~-@11|11|じゅういち~d2-4~=~-@1|1|いち',
 '交換|Pass tiles|こうかん^最初に手牌三枚を左隣に渡します。受け取る前に自分が渡す牌を決めましょう。|Pass three tiles left at the start. Choose outgoing tiles before seeing the incoming ones.|さいしょに てはい さんまいを ひだりどなりに わたします。うけとるまえに じぶんが わたすはいを きめましょう。^交換候補|Pass candidates|こうかんこうほ~d0-0~d1-5~d2-5~>~@左隣|Left|ひだりどなり',
 'スートを守る|Follow suit|スートを まもる^二のスートをリードされた時、二を持っていれば従います。合計の大小でなく、一巡のスートと強さで勝負します。|On a two-suit lead, follow two if you hold it. Trick rank depends on suit, not total pips.|にの スートを リードされたとき、にを もっていれば したがいます。ごうけいの だいしょうでなく、いちじゅんの スートと つよさで しょうぶします。^二のスート|Suit two|にの スート~d1-2~>~+d2-6~-d4-5',
 '計算を比べる|Compare totals|けいさんを くらべる^三と四は合計七なので罰点です。三と五は合計八なので、この型では罰点ではありません。|Three-four totals seven, a penalty. Three-five totals eight, so it is safe in this variant.|さんとよんは ごうけい なななので ばってんです。さんとごは ごうけい はちなので、このかたでは ばってんでは ありません。^罰点|Penalty|ばってん~-d3-4~=~@1|1|いち^無罰点|No penalty|むばってん~+d3-5~=~@0|0|ゼロ',
 '罰点になる普通の牌は？|Which ordinary tile carries a penalty?|ばってんになる ふつうの はいは？^二と四|2–4|にとよん^五と五|5–5|ごとご^一と二|1–2|いちとに^0^候補|Options|こうほ~d2-4~d5-5~d1-2',
 '二と四。合計六は五から七の範囲です。|Two-four totals six, within five through seven.|にとよん。ごうけい ろくは ごから ななの はんいです。^三を含むかではなく両目の合計です。|Check the pip sum, not whether it contains three.|さんを ふくむかではなく りょうめの ごうけいです。'
 ]),
 bingo:guide('bingo',[
 '二人の技比べ|Two-player tricks|ふたりの わざくらべ^ビンゴは数字をそろえるカード遊びではなく、二人でドミノを取り合うトリックゲームです。|This Bingo is not the number-matching card game; it is a two-player domino trick game.|ビンゴは すうじを そろえる カードあそびではなく、ふたりで ドミノを とりあう トリックゲームです。^二人|Two seats|ふたり~@自分|You|じぶん~↔~@相手|Rival|あいて',
 '七十点を宣言|Claim seventy|ななじゅってんを せんげん^取った牌やダブル宣言などで七十点に達したら勝利を宣言できます。ゲーム点を七点取れば全体の勝利です。|Claim a deal at seventy points from captures and declared doubles. Seven game points wins the match.|とったはい や ダブルせんげんなどで ななじゅってんに たっしたら しょうりを せんげんできます。ゲームてんを ななてん とれば ぜんたいの しょうりです。^二種類の点|Two scores|にしゅるいの てん~@70局点|70 deal pts|ななじゅう きょくてん~>~@勝利宣言|Claim|しょうりせんげん~>~@7ゲーム点|7 game pts|ななゲームてん',
 '二つの段階|Two phases|ふたつの だんかい^山がある前半は自由に出して補充。山が尽きるかクローズすると、同じスートや切り札に従います。|With a stock, play freely and replenish. After closing or exhausting stock, follow suit and trump.|やまがある ぜんはんは じゆうに だして ほじゅう。やまが つきるか クローズすると、おなじ スートや きりふだに したがいます。^前半|Open phase|ぜんはん~@山あり|Stock|やまあり~>~@自由|Free play|じゆう^後半|Closed phase|こうはん~@クローズ|Closed|クローズ~>~@従う|Follow|したがう',
 '勝てる牌があれば|Win if possible|かてるはいが あれば^後半はスートに従い、勝てる牌があれば優先します。従える牌がなければ切り札を出します。|In the closed phase, follow suit and win if possible. If unable to follow, play a trump if held.|こうはんは スートに したがい、かてるはいが あれば ゆうせんします。したがえるはいが なければ きりふだを だします。^切り札6、リード3–4|Trump 6, lead 3–4|きりふだろく、リードさんとよん~d3-4~>~+d4-4~-d2-4',
 '宣言と確認|Check your claim|せんげんと かくにん^ダブルを複数持つと宣言できますが、次にそのダブルを出す条件が付きます。七十点を確認して勝利宣言しましょう。|Several doubles can be declared, with a requirement to lead from them. Check seventy points before claiming.|ダブルを ふくすうもつと せんげんできますが、つぎに そのダブルを だす じょうけんが つきます。ななじゅってんを かくにんして しょうりせんげんしましょう。^ダブル宣言|Declare doubles|ダブルせんげん~d2-2~d3-3~d4-4~>~*d3-3',
 'クローズ後、スートに従う？|After closing, must you follow suit?|クローズご、スートに したがう？^自由に置く|Play freely|じゆうに おく^持っていれば従う|Follow if possible|もっていれば したがう^山から必ず引く|Always draw|やまから かならず ひく^1^クローズ後|After closing|クローズご~@山閉鎖|Closed|やまへいさ~d3-4~>~d4-4',
 '持っていれば従います。|Follow if possible.|もっていれば したがいます。^前半と後半の規則が変わります。|The two phases have different rules.|ぜんはんと こうはんの きそくが かわります。'
 ]),
 sidominos:guide('sidominos',[
 'パターンの発見|Find patterns|パターンの はっけん^シド・サクソンの著作で紹介されたドミノです。縦横の目の並びに規則性を求めます。|Documented in Sid Sackson’s work, Sidominos seeks patterns along rows and columns.|シド・サクソンの ちょさくで しょうかいされた ドミノです。たてよこの めの ならびに きそくせいを もとめます。^繰り返し|Repetition|くりかえし~@2|2|に~@3|3|さん~@2|2|に~@3|3|さん',
 '掛け算の得点|Multiply lengths|かけざんの とくてん^伸ばした縦横の列の長さを掛け合わせます。ダブルなら二倍。最後に残す牌には失点があります。|Multiply the lengths of extended lines. Double tiles score twice; leftovers incur penalties.|のばした たてよこの れつの ながさを かけあわせます。ダブルなら にばい。さいごに のこすはいには しってんが あります。^例|Example|れい~@3|3|さん~×~@2|2|に~=~+@6点|6 pts|ろくてん',
 '正しい並び|Valid pattern|ただしい ならび^一列の目が全て異なるか、異なる目の組を繰り返していれば合法です。隣接する縦横の列も確認します。|Each line must have all different pips or repeat a pattern of distinct pips. Check affected rows and columns.|いちれつの めが すべて ことなるか、ことなるめの くみを くりかえしていれば ごうほうです。りんせつする たてよこの れつも かくにんします。^合法|Valid|ごうほう~+@1・2・3|1 2 3|いち に さん~+@2・3・2・3|2 3 2 3|に さん に さん',
 '不規則な例|Invalid pattern|ふきそくな れい^五・一・五・二だと、五と一の組の繰り返しになっていません。最後が一なら規則に合います。|5,1,5,2 is not a repeat of five-one. Ending in one would preserve the pattern.|ご、いち、ご、にだと、ごといちの くみの くりかえしに なっていません。さいごが いちなら きそくに あいます。^不可|Invalid|ふか~-@5・1・5・2|5 1 5 2|ご いち ご に^可|Valid|か~+@5・1・5・1|5 1 5 1|ご いち ご いち',
 '最後の失点|End penalties|さいごの しってん^残り牌はダブルなら五点、普通の牌なら二十五点失点します。大きな列を作り、使い切りも目指しましょう。|Each leftover double costs five; other tiles cost twenty-five. Build long lines and shed your tiles.|のこりはいは ダブルなら ごてん、ふつうの はいなら にじゅうごてん しってんします。おおきな れつを つくり、つかいきりも めざしましょう。^残り罰点|Leftover penalties|のこりばってん~d2-2~=~-@5|5|ご~d1-3~=~-@25|25|にじゅうご',
 '合法な並びは？|Which sequence is valid?|ごうほうな ならびは？^2・3・2・3|2 3 2 3|に さん に さん^2・3・2・4|2 3 2 4|に さん に よん^2・2・3|2 2 3|に に さん^0^候補|Options|こうほ~@2・3・2・3|2 3 2 3|に さん に さん~@2・3・2・4|2 3 2 4|に さん に よん~@2・2・3|2 2 3|に に さん',
 '二・三の繰り返しが正しいです。|Two-three repeating is valid.|に、さんの くりかえしが ただしいです。^全て異なるか、同じ組の繰り返しを探します。|Look for all distinct values or a repeated pattern.|すべて ことなるか、おなじくみの くりかえしを さがします。'
 ]),
 broadway:guide('broadway',[
 '交差する盤面|Crossing layouts|こうさする ばんめん^ロデファーの作として紹介されるブロードウェイ。向かいの味方と同じ方向、敵とは違う方向に置きます。|Broadway is credited to Rodeffer. Partners use the same orientation, opponents the other.|ロデファーの さくとして しょうかいされる ブロードウェイ。むかいの みかたと おなじほうこう、てきとは ちがうほうこうに おきます。^ペアと方向|Partners and orientations|ペアと ほうこう~@味方 横|Team horizontal|みかた よこ~@相手 縦|Rivals vertical|あいて たて',
 '七局の点数|Seven deals|ななきょくの てんすう^隣接する同じ目を多く作って得点します。六のダブルから零まで七局、残り牌は一枚一点の失点です。|Score matching neighboring pips. Seven deals from double six to zero; each leftover tile costs one.|りんせつする おなじめを おおく つくって とくてんします。ろくの ダブルから ゼロまで ななきょく、のこりはいは いちまい いってんの しってんです。^局順|Deal order|きょくじゅん~d6-6~>~d0-0~@7局|7 deals|ななきょく',
 '隣の目|Adjacent pips|となりの め^席に合う向きで、空いている場所に置きます。隣接する目の少なくとも一か所が一致することが必要です。|Place on free cells in your seat’s orientation. At least one neighboring pip must match.|せきに あうむきで、あいている ばしょに おきます。りんせつするめの すくなくとも いっかしょが いっちすることが ひつようです。^隣接|Contact|りんせつ~d2-3~↕~+d2-3^一致なし|No match|いっちなし~d2-3~↕~-d4-5',
 '一致を増やす|More matches|いっちを ふやす^一致二組なら一点、三組なら五点、四組以上で十点です。周囲をよく見て置きましょう。|Two matching contacts score one, three score five, at least four score ten.|いっち にくみなら いってん、さんくみなら ごてん、よんくみいじょうで じゅってんです。しゅういを よくみて おきましょう。^一致数と点|Contacts → points|いっちすうと てん~@2|2|に~>~@1点|1 pt|いってん^多い一致|More contacts|おおい いっち~@3|3|さん~>~@5点|5 pts|ごてん~@4+|4+|よんいじょう~>~@10点|10 pts|じゅってん',
 '方向を守る|Keep orientation|ほうこうを まもる^横の席は横向き、縦の席は縦向きです。空きと同じ目だけでなく、向きも確認しましょう。|Horizontal seats place horizontally; vertical seats vertically. Check orientation as well as free space and matching.|よこのせきは よこむき、たてのせきは たてむきです。あきと おなじめだけでなく、むきも かくにんしましょう。^横席の例|Horizontal seat|よこせきの れい~+d2-3~-v2-3',
 '一致三組なら何点？|Three matching contacts score?|いっち さんくみなら なんてん？^一点|1|いってん^五点|5|ごてん^十点|10|じゅってん^1^一致数|Contacts|いっちすう~@3組|3 contacts|さんくみ~=~@？|?|？',
 '五点です。四組以上なら十点です。|Five; four or more scores ten.|ごてんです。よんくみ いじょうなら じゅってんです。^一致数を点数表に照らしましょう。|Use the contact scoring scale.|いっちすうを てんすうひょうに てらしましょう。'
 ]),
 skyscraper:guide('skyscraper',[
 '立体のドミノ|Stacking dominoes|りったいの ドミノ^摩天楼はストッダードの作として紹介される、ドミノを上に積む遊びです。|Skyscraper is credited to Stoddard; build upward with dominoes.|まてんろうは ストッダードの さくとして しょうかいされる、ドミノを うえに つむ あそびです。^積層|Layers|せきそう~d2-3~↑~d2-3',
 '最後まで残る|Last standing|さいごまで のこる^置ける場所がなくなると脱落。最後の一人が勝利です。高さと目を両方考えます。|No legal placement eliminates you. The last player standing wins. Consider height and pips.|おける ばしょが なくなると だつらく。さいごの ひとりが しょうりです。たかさと めを りょうほう かんがえます。^脱落順|Elimination|だつらくじゅん~-@置けない人|Blocked|おけないひと~>~+@最後の人|Last player|さいごのひと',
 '土台を作る|Fill the base|どだいを つくる^四かける四の土台を横向きの牌で埋めてから、上に積み重ねます。|Fill the four-by-four base with horizontal tiles, then stack above it.|よんかける よんの どだいを よこむきの はいで うめてから、うえに つみかさねます。^土台|Base|どだい~@4×4|4 × 4|よんかけるよん~d1-2~d3-4~>~@上へ|Upward|うえへ',
 '同じ高さ|Level support|おなじ たかさ^下の二マスの高さが同じで、目も合う場所に置きます。零はどの目にも合います。|Stack on two cells of equal height with matching pips. Zero matches any pip.|したの ふたマスの たかさが おなじで、めも あうばしょに おきます。ゼロは どのめにも あいます。^同じ高さ・目|Same height and pips|おなじ たかさと め~d2-5~↑~+d2-0^段差|Unequal heights|だんさ~@高さ1・2|Heights 1, 2|たかさいち、に~↑~-d2-5',
 '置き場所の先|Plan next layer|おきばしょの さき^零は便利ですが、高さの違いまでは解決しません。次に二マスがそろう場所も考えましょう。|Zero is wild for pips, not height. Plan where level pairs of cells will remain.|ゼロは べんりですが、たかさの ちがいまでは かいけつしません。つぎに ふたマスが そろう ばしょも かんがえましょう。^零でも段差は不可|Wild zero cannot fix height|ゼロでも だんさは ふか~@高さ2・3|Heights 2, 3|たかさに、さん~↑~-d0-0',
 '高さが違う二マスに置ける？|Can you stack on uneven heights?|たかさが ちがう ふたマスに おける？^置ける|Yes|おける^零があっても置けない|No, even with zero|ゼロが あっても おけない^ダブルだけ置ける|Only doubles|ダブルだけ おける^1^段差|Uneven|だんさ~@高さ1・2|Heights 1, 2|たかさいち、に~↑~d0-0',
 '置けません。同じ高さが必須です。|No. Both supports must be level.|おけません。おなじ たかさが ひっすです。^零は目の特例で、段差は別です。|Zero is a pip exception, not a height exception.|ゼロは めの とくれいで、だんさは べつです。'
 ]),
 shanghai:guide('shanghai',[
 'サイコロの道|Dice chain|サイコロの みち^上海という名前のドミノは、サイコロ二個の間に道を作る遊びです。名前だけでは発祥を断定しません。|Shanghai dominoes build a path between two dice values. The name alone does not establish origin.|シャンハイという なの ドミノは、サイコロ にこの あいだに みちを つくる あそびです。なまえだけでは はっしょうを だんていしません。^両端|Endpoints|りょうたん~@2|2|に~>~@5|5|ご',
 '使った枚数と手|Played minus held|つかった まいすうと て^局末に出した牌の枚数から手に残る枚数を引きます。先に五十点以上で単独首位なら勝利です。|Score tiles played minus tiles still held at deal end. A unique leader at fifty or above wins.|きょくまつに だしたはいの まいすうから てに のこる まいすうを ひきます。さきに ごじゅってんいじょうで たんどくしゅいなら しょうりです。^精算例|Score example|せいさんれい~@8枚出す|8 played|はちまい だす~-~@3枚残る|3 held|さんまい のこる~=~+@5点|5 pts|ごてん',
 '目をつなぐ|Connect dice|めを つなぐ^サイコロが二と五なら二から始まり五で終わる鎖を作ります。牌はひっくり返せて、零は何にも合います。|For dice two and five, start at two and finish at five. You may flip tiles; zero matches any pip.|サイコロが にと ごなら にから はじまり ごで おわる くさりを つくります。はいは ひっくりかえせて、ゼロは なんにも あいます。^道|Chain|みち~@2|2|に~d2-3~d3-5~@5|5|ご',
 '成功したらもう一回|Roll again|せいこうしたら もういっかい^二と三、三と五を出すと道が完成。同じ手番でもう一度サイコロを振り、次の道を考えます。|Play two-three and three-five to complete the path. Roll again on the same turn and build the next chain.|にと さん、さんと ごを だすと みちが かんせい。おなじ てばんで もういちど サイコロを ふり、つぎの みちを かんがえます。^完成から再挑戦|Complete and reroll|かんせいから さいちょうせん~d2-3~d3-5~>~@再抽選|Reroll|さいちゅうせん',
 '失敗した時|When stuck|しっぱいしたとき^道が作れなくなったら、それまでの成功回数に応じて山から補充し交代します。山の残りにも注意しましょう。|When no chain fits, draw according to the number of successes this turn and rotate. Watch the stock.|みちが つくれなくなったら、それまでの せいこうかいすうに おうじて やまから ほじゅうし こうたいします。やまの のこりにも ちゅういしましょう。^二回成功の後|After two successes|にかいせいこうの あと~@2回|2 successes|にかい~>~@2枚補充|Draw two|にまいほじゅう~>~@交代|Rotate|こうたい',
 '二から五へつながる組は？|Which chain links two to five?|にから ごへ つながる くみは？^2–3、4–5|2–3, 4–5|にとさん、よんとご^2–3、3–5|2–3, 3–5|にとさん、さんとご^1–2、4–6|1–2, 4–6|いちとに、よんとろく^1^始点と終点|Start and finish|してんと しゅうてん~@2|2|に~>~@？|?|？~>~@5|5|ご',
 '二と三、三と五でつながります。|Two-three followed by three-five connects.|にとさん、さんとごで つながります。^途中の目も一致する道を探しましょう。|Match the intermediate pips too.|とちゅうの めも いっちする みちを さがしましょう。'
 ]),
 rummicube:guide('rummidomino',[
 '組を作るドミノ|Set-building dominoes|くみを つくる ドミノ^ラミーキューブドミノは、カードのラミーに似た組作りが魅力です。場の組を組み替えられます。|Rummikub Dominoes is a rummy-like combination game. Public groups can be rearranged.|ラミーキューブドミノは、カードの ラミーに にた くみづくりが みりょくです。ばの くみを くみかえられます。^三枚の組|Three-tile group|さんまいの くみ~d1-3~d2-3~d3-4',
 '百点を目指す|Race to 100|ひゃくてんを めざす^手を出し切るか全員がパスした時に局を精算し、勝者に他の人の残り目が入ります。百点で勝ちです。|Settle when a hand empties or everyone passes. Winner scores others’ remaining pips; reach 100.|てを だしきるか ぜんいんが パスしたときに きょくを せいさんし、しょうしゃに ほかのひとの のこりめが はいります。ひゃくてんで かちです。^得点|Score|とくてん~d2-3~d4-5~=~@14点|14 pts|じゅうよんてん',
 '共通の目か合計|Common pip or sum|きょうつうの めか ごうけい^三枚以上で、全てに共通する目があるか、各牌の目の合計が同じ組を作ります。|Groups of at least three share a common pip or the same pip total on each tile.|さんまいいじょうで、すべてに きょうつうする めが あるか、かくはいの めの ごうけいが おなじくみを つくります。^共通三|Common 3|きょうつうさん~d1-3~d2-3~d3-5^合計六|Total 6|ごうけいろく~d1-5~d2-4~d3-3',
 '初回は三枚だけ|First exactly three|しょかいは さんまいだけ^最初は手牌三枚ぴったりで組を出します。その後なら場の組を組み替え、手から一枚以上を追加できます。|Open with exactly three tiles from your hand. Later rearrange public groups and add at least one own tile.|さいしょは てはい さんまいぴったりで くみを だします。そのあとなら ばの くみを くみかえ、てから いちまいいじょうを ついかできます。^初手|Opening|しょて~d1-3~d2-3~d3-5^追加|Add|ついか~d1-3~d2-3~d3-5~+d3-6',
 'ワイルド牌|Wild tiles|ワイルドはい^零のダブルと六のダブルはワイルドで、組を補えます。組み替えの後も全ての組を合法にしてください。|Double zero and double six are wild and can fill groups. All groups must remain valid after rearranging.|ゼロの ダブルと ろくの ダブルは ワイルドで、くみを おぎなえます。くみかえの あとも すべての くみを ごうほうに してください。^ワイルドの例|Wild example|ワイルドの れい~d1-4~d2-4~+d0-0',
 '初めて出す時は何枚？|How many tiles in the first meld?|はじめて だすときは なんまい？^二枚|Two|にまい^三枚ぴったり|Exactly three|さんまいぴったり^六枚以上|Six or more|ろくまいいじょう^1^最初の組|Opening meld|さいしょの くみ~d1-4~d2-4~d3-4',
 '初回は三枚ぴったりです。|Exactly three on your opening.|しょかいは さんまいぴったりです。^その後は場の組への追加もできます。|After opening, add to table groups.|そのあとは ばの くみへの ついかも できます。'
 ]),
 peeper:guide('peeper',[
 '韓国の数字牌|Korean numbered tiles|かんこくの すうじはい^ピーパーは韓国の大富豪に似た牌遊びです。一から十五、ワイルドのエックスを使います。|Peeper is a Korean climbing game similar to Daifugō. Ranks one to fifteen and wild X.|ピーパーは かんこくの だいふごうに にた はいあそびです。いちから じゅうご、ワイルドの エックスを つかいます。^数字牌|Ranks|すうじはい~n1~n7~n15~nX',
 '先に上がる|Empty your hand|さきに あがる^最初に手牌を出し切った人は他の人の残り牌から点を得ます。三局の得失点で競いましょう。|The first to go out gains points from others’ remaining tiles. Compare net scores over three deals.|さいしょに てはいを だしきったひとは ほかのひとの のこりはいから てんを えます。さんきょくの とくしってんで きそいましょう。^上がり|Go out|あがり~n3~n4~n5~>~+@0枚|Empty|ゼロまい',
 '同じ役で強く|Same pattern, higher|おなじやくで つよく^一枚、ペア、三連以上の階段、三組以上のペア階段を使います。前の役と同じ枚数・組み方で数字を上げましょう。|Play singles, pairs, runs of at least three or runs of at least three pairs. Beat the same pattern and length at a higher rank.|いちまい、ペア、さんれんいじょうの かいだん、さんくみいじょうの ペアかいだんを つかいます。まえのやくと おなじ まいすう、くみかたで すうじを あげましょう。^ペアの比較|Pairs|ペアの ひかく~n4~n4~>~+n8~+n8^階段|Run|かいだん~n6~n7~n8',
 'ボムで逆転|A bomb beats ordinary plays|ボムで ぎゃくてん^同じ数字の三枚はボム、四枚ならもっと強いボムです。普通の役を破れますが、数字とエックスを混ぜたボムは不可です。|Three identical ranks form a bomb; four form a stronger bomb. Bombs beat ordinary plays, but X cannot mix with normal ranks in a bomb.|おなじすうじの さんまいは ボム、よんまいなら もっとつよい ボムです。ふつうの やくを やぶれますが、すうじと エックスを まぜた ボムは ふかです。^有効なボム|Valid bomb|ゆうこうな ボム~+n8~+n8~+n8^不可|Invalid|ふか~-n8~-n8~-nX',
 'マインとリターン|Mine and return|マインと リターン^七の一枚出しに同じ七二枚でマイン。さらに七一枚でリターンできます。どちらも手番外から割り込めます。|Against a single seven, two sevens make Mine. Another seven can Return. Both can interrupt out of turn.|ななの いちまいだしに おなじなな にまいで マイン。さらに なな いちまいで リターンできます。どちらも てばんがいから わりこめます。^割り込みの順|Interrupt order|わりこみの じゅん~n7~>~n7~n7~>~+n7',
 'マインには同じ数字の何枚？|How many matching tiles for Mine?|マインには おなじすうじの なんまい？^一枚|One|いちまい^二枚|Two|にまい^五枚|Five|ごまい^1^場の一枚|Single on table|ばの いちまい~n7~>~@？|?|？',
 '二枚です。さらに同じ一枚でリターンです。|Two matching tiles, then one more can Return.|にまいです。さらに おなじいちまいで リターンです。^一枚出しを見て、同じ数字を確認しましょう。|Check the rank of the single play.|いちまいだしを みて、おなじすうじを かくにんしましょう。'
 ],[{label:'世界遊戯博物館',url:'https://sekaiyugi.com/2020/10/18/peeper/'}]),
 crokinole:guide('crokinole',[
 'カナダの円盤遊び|Canadian disc game|カナダの えんばんあそび^クロキノールはカナダで大会が開かれる円盤遊びです。木の盤で指ではじいて競います。|Crokinole is a disc-flicking game with championships in Canada, played on a circular wooden board.|クロキノールは カナダで たいかいが ひらかれる えんばんあそびです。きのばんで ゆびで はじいて きそいます。^円盤|Discs|えんばん~cblue~cred~@円形盤|Circular board|えんけいばん',
 '点の輪|Scoring rings|てんの わ^中心の穴は二十点。内側から十五、十、五点です。一局の点の多い組に二ゲーム点。同点は一点ずつです。|A center hole scores twenty; rings score fifteen, ten and five. A round winner gets two game points, ties one each.|ちゅうしんの あなは にじゅってん。うちがわから じゅうご、じゅう、ごてんです。いっきょくの てんの おおいくみに にゲームてん。どうてんは いってんずつです。^得点盤|Scoring board|とくてんばん~RING~@20・15・10・5|20 · 15 · 10 · 5|にじゅう、じゅうご、じゅう、ご',
 '引いて離す|Pull and release|ひいて はなす^スマホでは円盤を後ろへ引き、離すと発射します。引く方向が狙い、距離が強さを決めます。|Pull a disc backward and release. Pull direction sets aim and distance sets power.|スマホでは えんばんを うしろへ ひき、はなすと はっしゃします。ひくほうこうが ねらい、きょりが つよさを きめます。^ショット|Shot|ショット~cblue~←~@引く|Pull|ひく~>~@離す|Release|はなす',
 '相手に触れる|Hit opposing disc|あいてに ふれる^相手の円盤が盤にある時は、相手の円盤に触れなければならないルールです。いない時は中央側を狙ってください。|If an opponent’s disc is on the board, your shot must contact an opposing disc. Without one, aim toward the center.|あいての えんばんが ばんに あるときは、あいての えんばんに ふれなければならない ルールです。いないときは ちゅうおうがわを ねらってください。^接触|Contact|せっしょく~cblue~>~*cred~>~+@有効|Valid|ゆうこう',
 '四局の勝負|Four rounds|よんきょくの しょうぶ^二人なら一人十二投、四人なら一人六投。一ゲームは四局で、同点の時は追加局で決めます。|Each player has twelve shots in singles or six in doubles. Four rounds per match; tied matches need extra rounds.|ふたりなら ひとり じゅうにとう、よにんなら ひとり ろくとう。ひとゲームは よんきょくで、どうてんの ときは ついかきょくで きめます。^投数|Shots|とうすう~@2人|2 seats|ふたり~>~@12投|12 shots|じゅうにとう^ペア戦|Doubles|ペアせん~@4人|4 seats|よにん~>~@6投|6 shots|ろくとう',
 '相手円盤がある時は？|When an opposing disc is in play?|あいてえんばんが あるときは？^相手の円盤に触れる|Contact an opponent’s disc|あいての えんばんに ふれる^触れず中心だけ狙う|Avoid every opponent|ふれず ちゅうしんだけ ねらう^何もしない|Do nothing|なにもしない^0^盤上|Board|ばんじょう~cblue~>~cred',
 '相手に触れるショットを狙いましょう。|Aim to contact an opposing disc.|あいてに ふれる ショットを ねらいましょう。^有効なショットの条件を思い出しましょう。|Remember the valid-shot rule.|ゆうこうな ショットの じょうけんを おもいだしましょう。'
 ],[{label:'World Crokinole Championship',url:'https://worldcrokinole.com/thegame.html'}]),
 goita:guide('goita',[
 '能登のごいた|Goita from Noto|のとの ごいた^ごいたは石川県能登町宇出津に伝わる遊びです。漁の合間などに親しまれ、保存会が継承しています。|Goita is a traditional game of Ushitsu, Noto in Ishikawa, enjoyed during gaps in fishing and preserved by a local society.|ごいたは いしかわけん のとちょう うしつに つたわる あそびです。りょうの あいまなどに したしまれ、ほぞんかいが けいしょうしています。^代表の駒|Examples of pieces|だいひょうの こま~gし~g金~g飛~g王',
 'ペアで百五十点|Team 150|ペアで ひゃくごじゅってん^四人で向かいが味方。八枚の駒を出し切った人の最後の攻め駒で得点し、百五十点で勝ちです。|Four players with opposite partners. Empty your eight pieces; the final attack determines points. Reach 150.|よにんで むかいが みかた。はちまいの こまを だしきったひとの さいごの せめごまで とくてんし、ひゃくごじゅってんで かちです。^最後の攻め|Final attack|さいごの せめ~g金~=~@30点|30 pts|さんじゅってん~>~@150点|150 pts|ひゃくごじゅってん',
 '受けて攻める|Cover and attack|うけて せめる^相手が金で攻めたら金で受け、別の駒で攻めます。受けずパスもできます。王は「し」と香以外を受けられる特別な駒です。|Cover Gold with Gold, then attack with another piece. Passing is allowed. King can cover any attack except Shi or Lance.|あいてが きんで せめたら きんで うけ、べつのこまで せめます。うけず パスも できます。おうは しと きょういがいを うけられる とくべつな こまです。^攻め、受け、攻め|Attack, cover, attack|せめ、うけ、せめ~g金~>~+g金~>~g銀^王の受け|King cover|おうの うけ~g王~+g金~-gし~-g香',
 '最後の二枚|Final two|さいごの にまい^全員がパスして自分に戻ったら、一枚を伏せて攻めます。最後が金二枚なら同じ駒で六十点になります。|After all pass back to you, hide one piece and attack. Two final Golds double the score to 60.|ぜんいんが パスして じぶんに もどったら、いちまいを ふせて せめます。さいごが きんにまいなら おなじこまで ろくじゅってんになります。^最後の金二枚|Two final Golds|さいごの きんにまい~g金~g金~>~B~g金^得点|Score|とくてん~@30×2|30 × 2|さんじゅうかけるに~=~+@60点|60 pts|ろくじゅってん',
 '五しの宣言|Five-shi|ごしの せんげん^しが五枚なら公開し、向かいの味方が続行か配り直しを選びます。六枚以上なら特別な精算になります。|Five shi are revealed and the opposite partner decides whether to continue or redeal. Six or more trigger special scoring.|しが ごまいなら こうかいし、むかいの みかたが ぞっこうか くばりなおしを えらびます。ろくまいいじょうなら とくべつな せいさんになります。^五し|Five shi|ごし~gし~gし~gし~gし~gし^味方の選択|Partner choice|みかたの せんたく~@続行|Continue|ぞっこう~@配り直し|Redeal|くばりなおし',
 '誰が味方？|Who is your partner?|だれが みかた？^右隣|Right neighbor|みぎどなり^向かい|Opposite|むかい^左隣|Left neighbor|ひだりどなり^1^席|Seats|せき~@自分|You|じぶん~↔~@？|?|？',
 '向かいの人です。ペアで得点を共有します。|The opposite player. Partners share scores.|むかいの ひとです。ペアで とくてんを きょうゆうします。^四人の向かい合う組を思い出しましょう。|Remember the two opposite partnerships.|よにんの むかいあう くみを おもいだしましょう。'
 ],[{label:'能登ごいた保存会',url:'https://goita.jp/aboutgoita/'},{label:'日本ごいた協会',url:'https://jga.goita.jp/'}]),
} satisfies Record<TableGame,GuideStory>;
// The two non-domino sports/cultural titles have their authoritative sources only.
traditionalGuideStories.peeper.sources=traditionalGuideStories.peeper.sources.slice(1);
traditionalGuideStories.crokinole.sources=traditionalGuideStories.crokinole.sources.slice(1);
traditionalGuideStories.goita.sources=traditionalGuideStories.goita.sources.slice(1);

export function traditionalGuideSpoken(game:TableGame,step:number,answer:number|null):{host:TutorialHostId;line:GuideText}{
 const story=traditionalGuideStories[game];const quiz=step===story.steps.length;
 const host=story.pair[quiz&&answer!==null?1:step%2];
 if(quiz)return {host,line:answer===null?story.quiz.prompt:answer===story.quiz.correct?story.quiz.success:story.quiz.retry};
 const kind=['intro','goal','turn','example','tip'] as const;
 return {host,line:withPersonality(host,kind[step],story.steps[step].line)};
}
