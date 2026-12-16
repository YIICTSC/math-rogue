export const ISLAND_MISSION_IDS=['harvest','letter','garden','routes','shop','recipe','workbench','sign','journal','weather','water-sky','safety','specialties','directions','greeting','forage','build','sales','timetable','kanji','reading','introduce','classify','habitat','jobs','planning','vocabulary'] as const;
export type IslandMissionId=typeof ISLAND_MISSION_IDS[number];
export type IslandMissionLedger=Readonly<{version:1;completed:readonly IslandMissionId[]}>;
export const MISSION_BONUS_ENERGY=2;
const isMission=(s:unknown):s is IslandMissionId=>ISLAND_MISSION_IDS.some(id=>id===s);

export const ISLAND_MISSIONS={
 harvest:{title:['収穫の数を調べよう','Count the harvest','しゅうかくの かずを しらべよう'],location:'farm',subject:'math', clue:['かごに分けた野菜を数えるとき、足し算やかけ算でまとめられます。','Add or multiply groups to count baskets of produce.','かごの やさいは、たしざんや かけざんで まとめて かぞえられるよ。']},
 letter:{title:['住人に届く言葉','Words for an island letter','じゅうにんに とどく ことば'],location:'post',subject:'language',clue:['手紙では、相手が知らないことも伝わるように、場所や順番を言葉にしましょう。','In a letter, describe places and events in order so the reader can picture them.','てがみでは、ばしょや じゅんばんを ことばで つたえよう。']},
 garden:{title:['植物の育ち方を観察','Observe how plants grow','しょくぶつの そだちかた'],location:'museum',subject:'science',clue:['同じ場所の葉や茎を、別の日に見比べると変化が分かります。','Compare leaves and stems in the same place on different days to see what changes.','おなじ ばしょの はや くきを、べつの ひに みくらべよう。']},
 routes:{title:['島の道と暮らし','Routes and island life','しまの みちと くらし'],location:'school',subject:'social',clue:['地図で、家から店や避難場所まで安全に行ける道を見つけましょう。','Use a map to find safe routes from homes to shops and shelters.','ちずで、いえから おみせや ひなんする ばしょへの みちを さがそう。']},
 shop:{title:['お店で英語を使おう','English at the island shop','おみせで えいごを つかおう'],location:'shop',subject:'english',clue:['“Can I buy this, please?” と聞くと、買いたいものを伝えられます。','Practise a shopping exchange: “Can I buy this, please?”','“Can I buy this, please?” で、これを かいたい と つたえられるよ。']},
 recipe:{title:['レシピの分量を変えよう','Scale a recipe','レシピの ぶんりょう'],location:'kitchen',subject:'math',clue:['二人分を四人分にするなら、どの材料も同じ割合で二倍にします。','To turn two servings into four, double every ingredient by the same factor.','ふたりぶんを よにんぶんに。どの ざいりょうも おなじように 2ばいに するよ。']},
 workbench:{title:['家具を作る材料の計算','Plan workshop materials','かぐの ざいりょう'],location:'workshop',subject:'math',clue:['いす一脚に木材が3枚なら、4脚には3枚のまとまりが4つ必要です。','If one chair needs three boards, four chairs need four groups of three.','いす ひとつに いたが 3まい。よっつなら、3まいが 4くみ いるよ。']},
 sign:{title:['迷わない案内看板','Write a useful sign','まよわない かんばん'],location:'school',subject:'language',clue:['「どこへ」「どちらへ」「何が目印か」を短く書くと、初めて来た人にも伝わります。','Name the destination, the direction and a landmark so visitors can find their way.','どこへ、どちらへ、なにが めじるしか。みじかく かくと つたわるよ。']},
 journal:{title:['島の一日を日記に','Keep an island journal','しまの いちにちを にっきに'],location:'library',subject:'language',clue:['見た事実と自分の感想を分けて書くと、あとで読み返しても様子が分かります。','Separate what you observed from how you felt so your journal makes sense later.','みた ことと、かんじた ことを わけて かいてみよう。']},
 weather:{title:['天気の変化を記録','Chart changing weather','てんきの へんか'],location:'weatherLab',subject:'science',clue:['同じ場所・同じ時刻で雲や気温を記録すると、日ごとの違いを見比べやすくなります。','Use the same place and time to make clouds and temperature comparable from day to day.','おなじ ばしょ、じかんで、くもや きおんを きろくして くらべよう。']},
 'water-sky':{title:['水と空の観察ノート','Observe water and sky','みずと そらの かんさつ'],location:'sky',subject:'science',clue:['雨上がりの水たまりの大きさや、月が見えた方向を、時刻と一緒に記録してみよう。','Write down the time when you record a puddle’s size or the direction you saw the Moon.','みずたまりの おおきさや、つきが みえた むきと、じかんを きろくしよう。']},
 safety:{title:['避難場所までの道','Find a safe route','ひなんする みち'],location:'townHall',subject:'social',clue:['避難経路は近さだけで選ばず、通れなくなったときの別ルートも地図で確認します。','Compare more than distance. Plan a second route if the usual one is blocked.','ちかさだけで えらばず、いつもの みちを とおれない ときの みちも みつけよう。']},
 specialties:{title:['島の特産が届くまで','From island farms to shops','とくさんひんが とどくまで'],location:'harbor',subject:'social',clue:['作り手、運ぶ人、店の人がつながって、島の野菜や果物がほかの地域へ届きます。','Growers, transport workers and shops connect to bring island produce to other places.','そだてる ひと、はこぶ ひと、おみせの ひとが つながり、やさいや くだものが とどくよ。']},
 directions:{title:['英語で道案内','Give directions in English','えいごで みちあんない'],location:'school',subject:'english',clue:['“Go straight, then turn left.” は「まっすぐ進んで、左に曲がって」です。','Use “Go straight, then turn left” to give two directions in order.','“Go straight, then turn left.” は、まっすぐ すすんで、ひだりに まがって、だよ。']},
 greeting:{title:['来島した友だちにあいさつ','Greet an island visitor','きた ともだちに あいさつ'],location:'airport',subject:'english',clue:['“Welcome to our island!” と伝え、相手の話を聞いてから返事をしてみよう。','Say “Welcome to our island!” and listen before giving your reply.','“Welcome to our island!” と いって、あいての はなしを きいてから へんじしよう。']},
 forage:{title:['採集を数えて見比べる','Compare collected items','ひろった ものを くらべる'],location:'orchard',subject:'math',clue:['木の実と小枝を拾って分け、どちらが何個多いかを引き算で表しましょう。','Sort the nuts and twigs. Use subtraction to find how many more are in one group.','ひろった みと えだを わけて、どちらが なんこ おおいか ひきざんで みよう。']},
 build:{title:['建築予定地の広さ','Measure a building site','たてる ばしょの ひろさ'],location:'construction',subject:'math',clue:['幅4マス、奥行き3マスの長方形なら、4×3で12マスです。','A rectangular site four squares wide and three deep covers 12 squares: 4 × 3.','よこ 4マス、たて 3マスなら、4×3で 12マス だね。']},
 sales:{title:['売上を比べよう','Compare shop sales','うりあげを くらべよう'],location:'market',subject:'math',clue:['数が同じでも、1つの値段が違うと売上は変わります。単価に売れた数をかけます。','The same quantity can earn different totals. Multiply the price per item by the number sold.','おなじ かずでも、ねだんが ちがうと うりあげは かわるよ。ねだんに かずを かけよう。']},
 timetable:{title:['船まであと何分？','How long until the ferry?','ふねまで あと なんぷん？'],location:'harbor',subject:'math',clue:['10時45分から11時10分までは、11時までの15分とその後の10分を足して25分です。','From 10:45 to 11:10, add 15 minutes to reach 11:00 and 10 more minutes: 25 minutes.','10じ45ふんから 11じ10ぷんまでは、15ふんと 10ぷんを たして 25ふん。']},
 kanji:{title:['看板のことばと漢字','Words and kanji on signs','かんばんの ことばと かんじ'],location:'library',subject:'language',clue:['案内の「港」と「海」はどちらも水に関係しています。ことばの意味を手がかりに読み解きましょう。','The kanji 港 (port) and 海 (sea) both relate to water. Use context to read the signs.','「みなと」と「うみ」は、どちらも みずに かかわるよ。ことばの いみを てがかりに よもう。']},
 reading:{title:['住人からの手紙を読む','Read a resident’s letter','じゅうにんの てがみを よむ'],location:'mail',subject:'language',clue:['待ち合わせの手紙では、「いつ」「どこで」「何をする」の順に取り出すと大事なことを見落としません。','In an invitation, look for when, where and what to do.','てがみの「いつ」「どこで」「なにをする」を さがそう。']},
 introduce:{title:['初めて来た友だちに島を紹介','Introduce the island','しまを しょうかいしよう'],location:'airport',subject:'language',clue:['場所を一つ選び、名前・見どころ・おすすめする理由を順に話すと伝わりやすくなります。','Pick one place and explain its name, what to see and why you recommend it.','ばしょを ひとつ えらび、なまえ、みどころ、すすめる わけを はなそう。']},
 classify:{title:['生き物を分ける手がかり','Classify living things','いきものを わける てがかり'],location:'museum',subject:'science',clue:['魚と貝はどちらも水辺にいます。住む場所だけでなく、体の形や動き方も観察しましょう。','Fish and shellfish can share a habitat. Compare body shapes and movement as well as where they live.','さかなも かいも みずべに いるね。すむ ばしょだけでなく、からだや うごきも みよう。']},
 habitat:{title:['池と海の生き物を見比べる','Compare pond and sea life','いけと うみの いきもの'],location:'museum',subject:'science',clue:['池と海では水の塩分や深さなどが異なります。どんな生き物がどこで見られたかを記録します。','Ponds and seas differ in salinity and depth. Record which creatures you can find in each.','いけと うみでは みずが ちがうよ。どこで なにを みつけたか、きろくしよう。']},
 jobs:{title:['施設ではたらく人を知ろう','Meet the people who run facilities','しせつで はたらく ひと'],location:'post',subject:'social',clue:['郵便局では宛先を分ける人、運ぶ人、受け取る人が協力して手紙を届けます。','Postal workers sort letters, transport them and deliver them to the recipient.','てがみを わける ひとや、はこぶ ひとが きょうりょくして とどけるよ。']},
 planning:{title:['みんなが行きやすい施設を計画','Plan accessible island facilities','いきやすい しせつを かんがえる'],location:'townHall',subject:'social',clue:['学校や病院の場所を考えるときは、家からの距離だけでなく橋や坂、歩道も地図で確かめます。','When siting a school or clinic, check bridges, slopes and paths as well as distance from homes.','がっこうや びょういんを おく ときは、いえからの きょり、はし、さか、みちを みてね。']},
 vocabulary:{title:['港にある物を英語で言おう','Name things at the harbor in English','みなとの ものを えいごで'],location:'harbor',subject:'english',clue:['船は “boat”、港は “harbor”。名前を声に出して、絵と結びつけてみましょう。','A boat is a vessel; a harbor is where boats can shelter. Say the words while looking at the scene.','ふねは “boat”、みなとは “harbor”。えを みながら いってみよう。']},
} as const satisfies Record<IslandMissionId,{title:readonly [string,string,string];location:string;subject:string;clue:readonly [string,string,string]}>;
const RELATED_MISSION_TOPICS:Readonly<Record<string,readonly IslandMissionId[]>>={
 greenhouse:['harvest','garden'], museum:['garden','water-sky'], orchard:['harvest','garden'],
 bakery:['recipe','workbench'], lunch:['recipe'], cafe:['recipe','shop'], mail:['letter'],
 airport:['greeting','directions'], school:['routes','sign','directions'], library:['journal','letter'],
 shop:['shop','sales'], supermarket:['shop','specialties','sales'], retailGrocery:['shop','specialties','sales'],
};
export function islandMissionsForLocation(location:string):readonly IslandMissionId[]{
 const related=Object.hasOwn(RELATED_MISSION_TOPICS,location)?RELATED_MISSION_TOPICS[location]:[];
 return ISLAND_MISSION_IDS.filter(id=>ISLAND_MISSIONS[id].location===location||related.includes(id));
}

export function parseIslandMissionLedger(input:unknown):IslandMissionLedger|undefined {
 if(!input||typeof input!=='object')return;
 const {version,completed}=input as Partial<IslandMissionLedger>;
 if(version!==1||!Array.isArray(completed)||completed.length>ISLAND_MISSION_IDS.length||!completed.every(isMission)||new Set(completed).size!==completed.length)return;
 return {version:1,completed:ISLAND_MISSION_IDS.filter(id=>completed.includes(id))};
}

const elementaryArithmetic=new Set(['ADDITION','SUBTRACTION','MULTIPLICATION','DIVISION','MIXED','ADD_1DIGIT','ADD_1DIGIT_CARRY','SUB_1DIGIT','SUB_1DIGIT_BORROW']);
export function modeMatchesIslandMission(id:IslandMissionId,mode:string):boolean {
 if(!isMission(id)||typeof mode!=='string')return false;
 switch(ISLAND_MISSIONS[id].subject){
  case 'math':return elementaryArithmetic.has(mode)||/^(MATH_|NATIVE_MATH_|UPPER_MATH_)/.test(mode);
  case 'language':return /^(KOKUGO_|KANJI_|KANKEN_|HARD_KANJI_|NATIVE_ELA_|NATIVE_JAPANESE_|UPPER_ESSAY_)/.test(mode)||mode==='UPPER_MODERN_VOCAB'||mode==='UPPER_CLASSICS';
  case 'science':return /^(SCIENCE_|LIFE_|NATIVE_SCIENCE_|UPPER_SCIENCE_)/.test(mode);
  case 'social':return /^(SOCIAL_|NATIVE_SOCIAL_|UPPER_SOCIETY_|MAP_PREF_|PREFECTURE_)/.test(mode);
  case 'english':return /^(ENGLISH_|UPPER_ENGLISH(?:_|$))/.test(mode);
 }
}
type MissionState={mode:'real'|'play';energy:number;learningMissions?:IslandMissionLedger};
export function completeIslandMission<T extends MissionState>(state:T,id:IslandMissionId,answer:{mode:string;correct:boolean}|null):T|null {
 if(!isMission(id)||!answer?.correct||!modeMatchesIslandMission(id,answer.mode))return null;
 if(!Number.isSafeInteger(state.energy)||state.energy<0)return null;
 const prior=parseIslandMissionLedger(state.learningMissions);
 if(state.learningMissions!==undefined&&!prior||prior?.completed.includes(id))return null;
 const completed=ISLAND_MISSION_IDS.filter(candidate=>candidate===id||prior?.completed.includes(candidate));
 return {...state,learningMissions:{version:1,completed},energy:Math.min(Number.MAX_SAFE_INTEGER,state.energy+MISSION_BONUS_ENERGY)};
}
