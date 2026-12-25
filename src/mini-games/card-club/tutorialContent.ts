export type TutorialText=readonly [ja:string,en:string,kana:string];
export type TutorialStory={sources:readonly {label:string;url:string}[];intro:TutorialText;goal:TutorialText;turn:TutorialText;example:TutorialText;tip:TutorialText;trivia:TutorialText;diagram:{label:TutorialText;rows:readonly {label:TutorialText;cards:readonly string[]}[]};quiz:{prompt:TutorialText;options:readonly TutorialText[];correct:number;success:TutorialText;retry:TutorialText}};
export const tutorialStories:Readonly<Record<string,TutorialStory>> = {
 "99": {
  "sources": [
   {
    "label": "Pagat — Ninety-Nine, David Parlett's revised 1990 rules",
    "url": "https://www.pagat.com/exact/99.html"
   },
   {
    "label": "David Parlett – Ninety-Nine (author's own rules and history)",
    "url": "https://www.parlettgames.uk/oricards/ninety9.html"
   },
   {
    "label": "David Parlett – Author profile",
    "url": "https://parlettgames.uk/aaa/profile.html"
   }
  ],
  "intro": [
   "ナインティー・ナインは三人で遊ぶゲーム。十二枚配られた手札から秘密札を三枚決めて、九枚で勝負するよ。",
   "Ninety-Nine is a game for three. Choose three secret bid cards from your twelve, then play the other nine.",
   "ナインティー、ナインは さんにんで あそぶ ゲーム。じゅうにまい くばられた てふだから ひみつふだを さんまい きめて、きゅうまいで しょうぶするよ。"
  ],
  "goal": [
   "秘密札で決めた数とぴったり同じトリック数で追加点。多くても少なくても取れないよ。合計百点を目指そう。",
   "Earn bonus points for exactly the number of tricks encoded by your bid cards. Too many or too few misses it. Aim for one hundred overall points.",
   "ひみつふだで きめた かずと ぴったり おなじ トリックすうで ついかてん。おおくても すくなくても とれないよ。ごうけい ひゃくてんを めざそう。"
  ],
  "turn": [
   "秘密札はランクでなくマークで数えるんだ。クラブは三、ダイヤは零、ハートは二、スペードは一だよ。",
   "Count secret bid cards by suit, not rank: clubs are three, diamonds zero, hearts two, and spades one.",
   "ひみつふだは ランクでなく マークで かぞえるんだ。クラブは さん、ダイヤは れい、ハートは に、スペードは いちだよ。"
  ],
  "example": [
   "たとえばクラブの七、ダイヤの六、スペードの八の三枚。勝つ目標は三足す零足す一で、四回になるね。",
   "Take the seven of clubs, six of diamonds and eight of spades. The target is three plus zero plus one: four tricks.",
   "たとえば クラブの なな、ダイヤの ろく、スペードの はちの さんまい。かつ もくひょうは さんたす れいたす いちで、よんかいに なるね。"
  ],
  "tip": [
   "公開宣言や全手札公開では、的中するとさらに三十点か六十点を取れるけれど、外すと相手にその点が入るよ。",
   "A declaration or full reveal can earn another thirty or sixty points if correct; if you miss, the opponents get that premium.",
   "こうかいせんげんや ぜんてふだこうかいでは、てきちゅうすると さらに さんじゅってんか ろくじゅってんを とれるけれど、はずすと あいてに そのてんが はいるよ。"
  ],
  "trivia": [
   "イギリスのゲーム研究家デイビッド・パーレットが考案したんだ。各国語の本にも紹介されているよ。",
   "British game researcher David Parlett invented it, and books in several languages describe it.",
   "イギリスの ゲームけんきゅうか デイビッド・パーレットが こうあんしたんだ。かっこくごの ほんにも しょうかいされているよ。"
  ],
  "diagram": {
   "label": [
    "秘密札の例",
    "Example secret bid cards",
    "ひみつふだの れい"
   ],
   "rows": [
    {
     "label": [
      "クラブ・ダイヤ・スペード",
      "Club, diamond, spade",
      "クラブ、ダイヤ、スペード"
     ],
     "cards": [
      "C7",
      "D6",
      "S8"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この三枚が表す目標は何回勝つこと？",
    "How many tricks does this bid encode?",
    "この さんまいが あらわす もくひょうは なんかい かつこと？"
   ],
   "options": [
    [
     "三回",
     "Three",
     "さんかい"
    ],
    [
     "四回",
     "Four",
     "よんかい"
    ],
    [
     "六回",
     "Six",
     "ろっかい"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！クラブ三、ダイヤ零、スペード一で、四トリックだね。",
    "Correct! Club three, diamond zero, spade one: four tricks.",
    "せいかい！クラブ さん、ダイヤ れい、スペード いちで、よんトリックだね。"
   ],
   "retry": [
    "札の数字ではなく、マークが表す数を足そう。",
    "Add the values represented by the suits, not the card ranks.",
    "ふだの すうじではなく、マークが あらわす かずを たそう。"
   ]
  }
 },
 "500": {
  "sources": [
   {
    "label": "Five Hundred – Pagat",
    "url": "https://www.pagat.com/euchre/500.html"
   },
   {
    "label": "500 – Australian Card Games",
    "url": "https://australiancardgames.com.au/500-game/"
   }
  ],
  "intro": [
   "今日はオーストラリアで親しまれているファイブハンドレッドを遊ぼう。向かいの二人が相棒で、四人で競うよ。",
   "Let's play Five Hundred, a favourite in Australia. Four players compete in two partnerships, with partners sitting opposite.",
   "きょうはオーストラリアでしたしまれているファイブハンドレッドをあそぼう。むかいのふたりがあいぼうで、よにんできそうよ。"
  ],
  "goal": [
   "普通の契約は十回の札比べで六回から十回の勝ちを約束すること。五百点を目指して協力しましょう。",
   "In a normal contract, promise to win six to ten of the ten tricks. Work together towards 500 game points.",
   "ふつうのけいやくはじゅっかいのふだくらべでろっかいからじゅっかいのかちをやくそくすること。ごひゃくてんをめざしてきょうりょくしましょう。"
  ],
  "turn": [
   "競りで勝った人は残り三枚を受け取り、不要な三枚を捨てる。札比べでは最初のマークに合わせよう。",
   "The highest bidder takes the three spare cards and discards three. In a trick, follow the suit led whenever possible.",
   "せりでかったひとはのこりさんまいをうけとり、ふようなさんまいをすてる。ふだくらべではさいしょのマークにあわせよう。"
  ],
  "example": [
   "ハートが切札なら、同じ赤色のダイヤのジャックも切札になるの。この四枚ならジョーカーが一番強いわ。",
   "With hearts as trump, the same-colour diamond jack becomes a trump too. The joker is the strongest of these four cards.",
   "ハートがきりふだなら、おなじあかいろのダイヤのジャックもきりふだになるの。このよんまいならジョーカーがいちばんつよいわ。"
  ],
  "tip": [
   "競りでは切札の強さと枚数を見積もろう。無理に高い契約をせず、相棒と達成できる回数を考えてね。",
   "Estimate the strength and number of your trumps when bidding. Aim for a contract your team can actually make.",
   "せりではきりふだのつよさとまいすうをみつもろう。むりにたかいけいやくをせず、あいぼうとたっせいできるかいすうをかんがえてね。"
  ],
  "trivia": [
   "実はアメリカで生まれ、オーストラリアで広まったゲームなの。反対に一度も勝たないミゼール契約もあるよ。",
   "It began in the United States and grew popular in Australia. There is even a misère contract aiming to lose every trick.",
   "じつはアメリカでうまれ、オーストラリアでひろまったゲームなの。はんたいにいちどもかたないミゼールけいやくもあるよ。"
  ],
  "diagram": {
   "label": [
    "ハート切札の札比べ",
    "Hearts are trumps",
    "ハートきりふだのふだくらべ"
   ],
   "rows": [
    {
     "label": [
      "最初の札",
      "Opening card",
      "さいしょのふだ"
     ],
     "cards": [
      "HA"
     ]
    },
    {
     "label": [
      "二人目",
      "Second player",
      "ふたりめ"
     ],
     "cards": [
      "DJ"
     ]
    },
    {
     "label": [
      "三人目",
      "Third player",
      "さんにんめ"
     ],
     "cards": [
      "HJ"
     ]
    },
    {
     "label": [
      "四人目",
      "Fourth player",
      "よにんめ"
     ],
     "cards": [
      "JK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この四枚の中で一番強い札は？",
    "Which of the four cards is strongest?",
    "このよんまいのなかでいちばんつよいふだは？"
   ],
   "options": [
    [
     "ハートのエース",
     "Ace of hearts",
     "ハートのエース"
    ],
    [
     "ジョーカー",
     "Joker",
     "ジョーカー"
    ],
    [
     "ダイヤのジャック",
     "Jack of diamonds",
     "ダイヤのジャック"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！切札がある契約ではジョーカーが最強だよ。",
    "Correct! The joker is the top trump.",
    "せいかい！きりふだがあるけいやくではジョーカーがさいきょうだよ。"
   ],
   "retry": [
    "二枚のジャックよりさらに強い札を探そう。",
    "Look for the card above both bowers.",
    "にまいのジャックよりさらにつよいふだをさがそう。"
   ]
  }
 },
 "fipsen": {
  "sources": [
   {
    "label": "Pagat — Fipsen, Prisdorf rules",
    "url": "https://www.pagat.com/trumps/fipsen.html"
   },
   {
    "label": "ゲームファーム — フィプセン",
    "url": "https://gamefarm.jp/rule/fipsen.html"
   }
  ],
  "intro": [
   "フィプセンはドイツ北部で遊ばれるゲーム。三人か四人で、五枚の手札を使って競うよ。",
   "Fipsen is played in northern Germany. Here, three or four players compete with five cards each.",
   "ふぃぷせんは どいつほくぶで あそばれる ゲーム。さんにんか よにんで、ごまいの てふだを つかって きそうよ。"
  ],
  "goal": [
   "競りで約束した勝数以上のトリックを取ろう。達成で得点、失敗するとその倍の点を失うよ。",
   "Bid a minimum number of tricks. Meet it for points; miss it and lose twice their value.",
   "せりで やくそくした かちすういじょうの トリックを とろう。たっせいで とくてん、しっぱいすると そのばいの てんを うしなうよ。"
  ],
  "turn": [
   "普通の契約はスカートを取って二枚を捨てるか、交換せずに進む。切札を決めて、場のマークに合わせよう。",
   "In ordinary contracts, take the skat and discard two cards, or keep your original hand. Choose trump and follow suit.",
   "ふつうの けいやくは スカートを とって にまいを すてるか、こうかんせずに すすむ。きりふだを きめて、ばの マークに あわせよう。"
  ],
  "example": [
   "特別な手札もあるよ。四つのマークの七とエースがそろったら、公開して三十点を取れるんだ。",
   "There is a special hand too: reveal all four sevens and an ace to score thirty points.",
   "とくべつな てふだも あるよ。よっつの マークの ななと エースが そろったら、こうかいして さんじゅってんを とれるんだ。"
  ],
  "tip": [
   "二勝を約束して最初の二回を両方勝ったら、達成で終えるか、残りも全部取る挑戦を選べるよ。",
   "If you bid two and win the first two tricks, you may stop with success or try to win them all.",
   "にしょうを やくそくして さいしょの にかいを りょうほう かったら、たっせいで おえるか、のこりも ぜんぶ とる ちょうせんを えらべるよ。"
  ],
  "trivia": [
   "この卓はプリスドルフのルール。二十五枚の山札にはダイヤが七しかないから、切札にも工夫がいるね。",
   "This table uses Prisdorf rules. The twenty-five-card pack contains just one diamond, the seven, making trump choice interesting.",
   "この たくは プリスドルフの ルール。にじゅうごまいの やまふだには ダイヤが ななしか ないから、きりふだにも くふうが いるね。"
  ],
  "diagram": {
   "label": [
    "特別な五枚の手札",
    "Special five-card hand",
    "とくべつな ごまいの てふだ"
   ],
   "rows": [
    {
     "label": [
      "四つの七＋エース",
      "Four sevens + ace",
      "よっつの ななと エース"
     ],
     "cards": [
      "C7",
      "D7",
      "H7",
      "S7",
      "CA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この五枚を公開すると何点？",
    "How many points for revealing this hand?",
    "この ごまいを こうかいすると なんてん？"
   ],
   "options": [
    [
     "十点",
     "Ten",
     "じゅってん"
    ],
    [
     "三十点",
     "Thirty",
     "さんじゅってん"
    ],
    [
     "得点なし",
     "Zero",
     "とくてんなし"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！四枚の七とエースは三十点の特別な手役だよ。",
    "Correct! Four sevens and an ace are worth thirty points.",
    "せいかい！よんまいの ななと エースは さんじゅってんの とくべつな てやくだよ。"
   ],
   "retry": [
    "四つの七とエースがそろった特別な手役を思い出そう。",
    "Remember the special hand of four sevens and an ace.",
    "よっつの ななと エースが そろった とくべつな てやくを おもいだそう。"
   ]
  }
 },
 "vira": {
  "sources": [
   {
    "label": "Pagat — Vira, Stockholm society contracts",
    "url": "https://www.pagat.com/boston/vira.html"
   },
   {
    "label": "ゲームファーム — ビラ",
    "url": "https://gamefarm.jp/rule/vira.html"
   }
  ],
  "intro": [
   "ビラはスウェーデンの三人ゲーム。十三枚ずつ配り、場に残した十三枚のタロンを使うよ。",
   "Vira is a Swedish game for three. Each gets thirteen cards, with thirteen left in the stock called the talon.",
   "びらは スウェーデンの さんにんゲーム。じゅうさんまいずつ くばり、ばに のこした じゅうさんまいの タロンを つかうよ。"
  ],
  "goal": [
   "競りの勝者は一人で二人を相手にし、約束した数以上のトリック、または全敗を目指すよ。",
   "The auction winner plays alone against two others, aiming for at least the agreed number of tricks or to lose every trick.",
   "せりの しょうしゃは ひとりで ふたりを あいてにし、やくそくした かずいじょうの トリック、または ぜんぱいを めざすよ。"
  ],
  "turn": [
   "競りでは四十種類の契約が選べるよ。契約に応じて、切札の選択やタロンの交換をしてから勝負するんだ。",
   "There are forty contracts in the auction. The chosen contract determines trump selection or exchanges with the talon before play.",
   "せりでは よんじゅっしゅるいの けいやくが えらべるよ。けいやくに おうじて、きりふだの せんたくや タロンの こうかんを してから しょうぶするんだ。"
  ],
  "example": [
   "たとえばミゼール契約の目標は零勝。手札に小さい札が多いと、全部のトリックを負ける作戦が立てられるね。",
   "A misär contract, for example, targets zero tricks. Many low cards can help you plan to lose every trick.",
   "たとえば ミゼールけいやくの もくひょうは れいしょう。てふだに ちいさい ふだが おおいと、ぜんぶの トリックを まける さくせんが たてられるね。"
  ],
  "tip": [
   "カードを何枚交換できるかは契約ごとに違うよ。目標とタロンの交換条件を確認してから宣言しよう。",
   "Exchange conditions vary by contract. Check the target and the talon rules before committing.",
   "カードを なんまい こうかんできるかは けいやくごとに ちがうよ。もくひょうと タロンの こうかんじょうけんを かくにんしてから せんげんしよう。"
  ],
  "trivia": [
   "この卓ではストックホルムのビラ協会の契約を使うよ。勝ちたい時と負けたい時があるのが面白いね。",
   "This table uses Stockholm Vira Society contracts. The interesting twist is that sometimes you want to win and sometimes to lose.",
   "この たくでは ストックホルムの びらきょうかいの けいやくを つかうよ。かちたい ときと まけたい ときが あるのが おもしろいね。"
  ],
  "diagram": {
   "label": [
    "ミゼールの手札例",
    "Example misär hand",
    "ミゼールの てふだれい"
   ],
   "rows": [
    {
     "label": [
      "小さい札の一部",
      "Some low cards",
      "ちいさい ふだの いちぶ"
     ],
     "cards": [
      "C2",
      "D3",
      "H4",
      "S2"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "ミゼールで目指すトリック数は？",
    "What trick target does misär have?",
    "ミゼールで めざす トリックすうは？"
   ],
   "options": [
    [
     "十三回すべて勝つ",
     "Win all thirteen",
     "じゅうさんかい すべて かつ"
    ],
    [
     "零回、全部負ける",
     "Zero: lose them all",
     "れいかい、ぜんぶ まける"
    ],
    [
     "六回勝つ",
     "Win six",
     "ろっかい かつ"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ミゼールでは一回もトリックを取らないよ。",
    "Correct! Misär means winning no tricks.",
    "せいかい！ミゼールでは いっかいも トリックを とらないよ。"
   ],
   "retry": [
    "ミゼールでは小さい札で負けることを狙うんだ。",
    "In misär, try to lose with low cards.",
    "ミゼールでは ちいさい ふだで まけることを ねらうんだ。"
   ]
  }
 },
 "sheepshead": {
  "sources": [
   {
    "label": "Pagat — Sheepshead, three-handed Milwaukee rules",
    "url": "https://www.pagat.com/schafkopf/shep.html"
   }
  ],
  "intro": [
   "シープスヘッドはアメリカのウィスコンシン州で親しまれるゲーム。この卓はミルウォーキー式の三人戦だよ。",
   "Sheepshead is enjoyed in Wisconsin in the United States. This is the three-player Milwaukee table.",
   "シープスヘッドは アメリカの ウィスコンシンしゅうで したしまれる ゲーム。この たくは ミルウォーキーしきの さんにんせんだよ。"
  ],
  "goal": [
   "ブラインドを取るピッカーは二枚を伏せ、伏せ札と取った札で六十一点以上を狙うよ。残る二人は協力するんだ。",
   "The picker takes the blind, buries two cards, and aims for at least sixty-one points in buried and captured cards. The other two cooperate.",
   "ブラインドを とる ピッカーは にまいを ふせ、ふせふだと とった ふだで ろくじゅういってんいじょうを ねらうよ。のこる ふたりは きょうりょくするんだ。"
  ],
  "turn": [
   "切札は全てのクイーン、ジャック、それにダイヤ。場に切札が出たら、切札を持っていれば出すんだ。",
   "Every queen and jack, and every diamond, is trump. If trump is led, you must play a trump if you have one.",
   "きりふだは すべての クイーン、ジャック、それに ダイヤ。ばに きりふだが でたら、きりふだを もっていれば だすんだ。"
  ],
  "example": [
   "クラブのクイーンが先に出たよ。手札のハートのジャックは切札だけど、クラブの十は切札ではないんだ。",
   "The queen of clubs has been led. The jack of hearts in your hand is trump, but the ten of clubs is not.",
   "クラブの クイーンが さきに でたよ。てふだの ハートの ジャックは きりふだだけど、クラブの じゅうは きりふだでは ないんだ。"
  ],
  "tip": [
   "全員がブラインドを取らなければリースター。少なくとも一回勝ち、取った札の点を少なくする別の勝負だよ。",
   "If everyone passes the blind, it becomes a leaster. Take at least one trick and try for the lowest card-point total.",
   "ぜんいんが ブラインドを とらなければ リースター。すくなくとも いっかい かち、とった ふだの てんを すくなくする べつの しょうぶだよ。"
  ],
  "trivia": [
   "普通のマークとは違う切札の仲間分けが特徴だね。クイーンはジャックよりも強いので覚えておこう。",
   "Its unusual trump group is a distinctive feature. Remember that the queens outrank the jacks.",
   "ふつうの マークとは ちがう きりふだの なかまわけが とくちょうだね。クイーンは ジャックよりも つよいので おぼえておこう。"
  ],
  "diagram": {
   "label": [
    "切札がリードされた例",
    "Example: trump led",
    "きりふだが リードされた れい"
   ],
   "rows": [
    {
     "label": [
      "場の札",
      "Led card",
      "ばの ふだ"
     ],
     "cards": [
      "CQ"
     ]
    },
    {
     "label": [
      "自分の手札（一部）",
      "Your cards (some)",
      "じぶんの てふだ、いちぶ"
     ],
     "cards": [
      "HJ",
      "C10"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この場合、どちらの札を出せる？",
    "Which shown card may you play?",
    "この ばあい、どちらの ふだを だせる？"
   ],
   "options": [
    [
     "クラブの十",
     "Ten of clubs",
     "クラブの じゅう"
    ],
    [
     "ハートのジャック",
     "Jack of hearts",
     "ハートの ジャック"
    ],
    [
     "どちらも出せない",
     "Neither card",
     "どちらも だせない"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ジャックは切札なので、切札のリードに合わせるよ。",
    "Correct! The jack is trump, so it follows the trump lead.",
    "せいかい！ジャックは きりふだなので、きりふだの リードに あわせるよ。"
   ],
   "retry": [
    "マークではなく、クイーンやジャックが切札になることを思い出そう。",
    "Remember: queens and jacks count as trump regardless of their suits.",
    "マークではなく、クイーンや ジャックが きりふだに なることを おもいだそう。"
   ]
  }
 },
 "spady": {
  "sources": [
   {
    "label": "ゲームファーム — シュパーディ（ボヘミアの歴史的規則）",
    "url": "https://gamefarm.jp/rule/spady.html"
   }
  ],
  "intro": [
   "シュパーディは昔のボヘミアで遊ばれたゲーム。四人で、向かいの人を相棒にして組を作るよ。",
   "Spady was played in historic Bohemia. Four players form teams with the person opposite them.",
   "シュパーディは むかしの ボヘミアで あそばれた ゲーム。よにんで、むかいの ひとを あいぼうにして くみを つくるよ。"
  ],
  "goal": [
   "取った札には点があるよ。最後のトリックの追加点を含む七十八点のうち、四十点以上なら組に十点が入るんだ。",
   "Captured cards have points. With the final-trick bonus, forty or more of the seventy-eight card points earn the team ten score points.",
   "とった ふだには てんが あるよ。さいごの トリックの ついかてんを ふくむ ななじゅうはってんの うち、よんじゅってんいじょうなら くみに じゅってんが はいるんだ。"
  ],
  "turn": [
   "最初の人は切札ではない札を出し、その後で手役を宣言するよ。それから全員が一枚ずつ出して勝負を続けるんだ。",
   "The opening lead cannot be trump. Next, players declare combinations, then complete the trick one card at a time.",
   "さいしょの ひとは きりふだではない ふだを だし、そのあとで てやくを せんげんするよ。それから ぜんいんが いちまいずつ だして しょうぶを つづけるんだ。"
  ],
  "example": [
   "切札がハートの時、最初の手ではハートの二を出せないよ。スペードの七なら出せるから覚えておこう。",
   "With hearts as trump, you cannot open with the two of hearts. You can open with the seven of spades.",
   "きりふだが ハートの とき、さいしょの てでは ハートの にを だせないよ。スペードの なななら だせるから おぼえておこう。"
  ],
  "tip": [
   "場と同じマークがあれば出そう。なければ切札、そして決められた範囲内で勝てる札があれば出すんだ。",
   "Follow the led suit if possible; otherwise play trump if possible. Within those legal cards, you must beat the current winner if you can.",
   "ばと おなじ マークが あれば だそう。なければ きりふだ、そして きめられた はんいないで かてる ふだが あれば だすんだ。"
  ],
  "trivia": [
   "歴史的なボヘミアの規則では、一番弱い二で勝つと特別な得点になるよ。特に最初や最後が大切なんだ。",
   "An unusual feature of the historic Bohemian rules is a bonus for winning with the lowest rank, two. The first and last tricks are especially valuable.",
   "れきしてきな ボヘミアの きそくでは、いちばん よわい にで かつと とくべつな とくてんに なるよ。とくに さいしょや さいごが たいせつなんだ。"
  ],
  "diagram": {
   "label": [
    "最初のリード、切札はハート",
    "Opening lead: hearts trump",
    "さいしょの リード、きりふだは ハート"
   ],
   "rows": [
    {
     "label": [
      "手札の候補",
      "Shown hand choices",
      "てふだの こうほ"
     ],
     "cards": [
      "H2",
      "HA",
      "S7"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "最初の一枚として出せるのは？",
    "Which is a legal opening lead?",
    "さいしょの いちまいとして だせるのは？"
   ],
   "options": [
    [
     "ハートの二",
     "Two of hearts",
     "ハートの に"
    ],
    [
     "ハートのエース",
     "Ace of hearts",
     "ハートの エース"
    ],
    [
     "スペードの七",
     "Seven of spades",
     "スペードの なな"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！最初の一枚は、切札以外から選ぶよ。",
    "Correct! The opening card must be a non-trump.",
    "せいかい！さいしょの いちまいは、きりふだいがいから えらぶよ。"
   ],
   "retry": [
    "ハートは切札だから、最初だけは別のマークを探そう。",
    "Hearts are trump, so look for a different suit for the opening lead.",
    "ハートは きりふだだから、さいしょだけは べつの マークを さがそう。"
   ]
  }
 },
 "belote": {
  "sources": [
   {
    "label": "Pagat — French Belote",
    "url": "https://www.pagat.com/jass/belote.html"
   },
   {
    "label": "ゲームファーム — ブロット",
    "url": "https://gamefarm.jp/rule/belote.html"
   }
  ],
  "intro": [
   "ブロットはフランスで親しまれる四人ゲーム。向かいの人と組み、三十二枚の札で得点を競うよ。",
   "Belote is popular in France. Four players partner with the person opposite them and compete with a thirty-two-card pack.",
   "ブロットは フランスで したしまれる よにんゲーム。むかいの ひとと くみ、さんじゅうにまいの ふだで とくてんを きそうよ。"
  ],
  "goal": [
   "切札を決めた組は相手の組より多くの点を取ろう。対戦では合計千点への先着を目指すよ。",
   "The team that chooses trump must beat the opponents' point total for the hand. Race to one thousand overall points.",
   "きりふだを きめた くみは あいての くみより おおくの てんを とろう。たいせんでは ごうけい せんてんへの せんちゃくを めざすよ。"
  ],
  "turn": [
   "最初の五枚と候補札を見て、切札を選ぶかパス。全員パスしたら別のマークも選べる。決まったら八枚にするよ。",
   "Look at your first five cards and the turn-up. Choose trump or pass; if everyone passes, other suits become available. Then complete eight-card hands.",
   "さいしょの ごまいと こうほふだを みて、きりふだを えらぶか パス。ぜんいん パスしたら べつの マークも えらべる。きまったら はちまいに するよ。"
  ],
  "example": [
   "ハートが切札なら、ジャックが一番強くて二十点。次は九で十四点なんだ。エースがいつも最強ではないよ。",
   "With hearts as trump, the jack is strongest and worth twenty points. The nine is next, worth fourteen. The ace isn't always strongest.",
   "ハートが きりふだなら、ジャックが いちばん つよくて にじゅってん。つぎは きゅうで じゅうよんてんなんだ。エースが いつも さいきょうではないよ。"
  ],
  "tip": [
   "切札のキングとクイーンを両方持っているなら、二枚ともプレイしてブロットの二十点を狙おう。",
   "If you have both the trump king and queen, play both to earn the twenty-point Belote bonus.",
   "きりふだの キングと クイーンを りょうほう もっているなら、にまいとも プレイして ブロットの にじゅってんを ねらおう。"
  ],
  "trivia": [
   "手役の宣言も楽しいよ。同じマークの続き札や、決められたランクの札四枚をそろえると追加点を狙えるんだ。",
   "Melds add another challenge. Sequences of the same suit or four cards of a qualifying rank can earn bonus points.",
   "てやくの せんげんも たのしいよ。おなじ マークの つづきふだや、きめられた ランクの ふだ よんまいを そろえると ついかてんを ねらえるんだ。"
  ],
  "diagram": {
   "label": [
    "ハートが切札の時",
    "When hearts are trump",
    "ハートが きりふだの とき"
   ],
   "rows": [
    {
     "label": [
      "強さを比べよう",
      "Compare strength",
      "つよさを くらべよう"
     ],
     "cards": [
      "HJ",
      "H9",
      "HA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "三枚のうち一番強いのは？",
    "Which of these three is strongest?",
    "さんまいの うち いちばん つよいのは？"
   ],
   "options": [
    [
     "ハートのエース",
     "Ace of hearts",
     "ハートの エース"
    ],
    [
     "ハートの九",
     "Nine of hearts",
     "ハートの きゅう"
    ],
    [
     "ハートのジャック",
     "Jack of hearts",
     "ハートの ジャック"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！ブロットの切札はジャック、九、エースの順に強いよ。",
    "Correct! In Belote's trump suit the jack beats the nine, which beats the ace.",
    "せいかい！ブロットの きりふだは ジャック、きゅう、エースの じゅんに つよいよ。"
   ],
   "retry": [
    "切札だけは、ジャックと九が特別に強くなるんだ。",
    "In the trump suit, the jack and nine have special strength.",
    "きりふだだけは、ジャックと きゅうが とくべつに つよく なるんだ。"
   ]
  }
 },
 "mittlere": {
  "sources": [
   {
    "label": "Pagat — Mittlere Jass, Swiss three-handed rules",
    "url": "https://www.pagat.com/jass/mittlere.html"
   }
  ],
  "intro": [
   "ミットレール・ヤスはスイスの三人ゲーム。三十六枚の札を、それぞれ十二枚ずつ使うよ。",
   "Mittlere Jass is a Swiss game for three. Each player gets twelve cards from a thirty-six-card pack.",
   "ミットレール、ヤスは スイスの さんにんゲーム。さんじゅうろくまいの ふだを、それぞれ じゅうにまいずつ つかうよ。"
  ],
  "goal": [
   "取った札の点を比べ、普通は三人の真ん中の点数を避けるゲームだよ。一番でなくても得点できるんだ。",
   "Compare card-point totals. Normally you aim to avoid the middle total; you need not come first to score.",
   "とった ふだの てんを くらべ、ふつうは さんにんの まんなかの てんすうを さける ゲームだよ。いちばんで なくても とくてんできるんだ。"
  ],
  "turn": [
   "切札は初めには決まっていないよ。最初に場と同じマークを出せず、別のマークを出した時に切札が決まるんだ。",
   "Trump is not set at the start. The first off-suit card played when its owner cannot follow establishes its suit as trump.",
   "きりふだは はじめには きまっていないよ。さいしょに ばと おなじ マークを だせず、べつの マークを だした ときに きりふだが きまるんだ。"
  ],
  "example": [
   "場がクラブで、自分がクラブを持っていない。まだ切札が決まっていない時にハートを出せば、ハートが切札になるよ。",
   "The lead is clubs, and you have no clubs. If no trump is set yet and you play a heart, hearts become trump.",
   "ばが クラブで、じぶんが クラブを もっていない。まだ きりふだが きまっていない ときに ハートを だせば、ハートが きりふだに なるよ。"
  ],
  "tip": [
   "真ん中の点を避けながら、全勝、全敗、百点以上、同点などには特別な得点があることにも気をつけてね。",
   "Aim away from the middle, but remember that a sweep, no tricks, one hundred or more card points, and ties have special scoring.",
   "まんなかの てんを さけながら、ぜんしょう、ぜんぱい、ひゃくてんいじょう、どうてんなどには とくべつな とくてんが あることにも きをつけてね。"
  ],
  "trivia": [
   "普通のゲームと違って、中くらいの点が困るのが面白いね。切札ではジャックと九が強くなるのも特徴だよ。",
   "The fun twist is that an intermediate total can be bad. Trump jacks and nines also gain special strength.",
   "ふつうの ゲームと ちがって、なかくらいの てんが こまるのが おもしろいね。きりふだでは ジャックと きゅうが つよく なるのも とくちょうだよ。"
  ],
  "diagram": {
   "label": [
    "切札が初めて決まる場面",
    "Setting trump for the first time",
    "きりふだが はじめて きまる ばめん"
   ],
   "rows": [
    {
     "label": [
      "場：クラブの札",
      "Lead: a club",
      "ば、クラブの ふだ"
     ],
     "cards": [
      "C7"
     ]
    },
    {
     "label": [
      "クラブなし：ハートを選ぶ",
      "No clubs: choose the heart",
      "クラブなし、ハートを えらぶ"
     ],
     "cards": [
      "H8",
      "D9",
      "S6"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この時ハートの八を出すと、切札は？",
    "If you play the eight of hearts now, what becomes trump?",
    "この とき ハートの はちを だすと、きりふだは？"
   ],
   "options": [
    [
     "クラブ",
     "Clubs",
     "クラブ"
    ],
    [
     "ハート",
     "Hearts",
     "ハート"
    ],
    [
     "切札なしのまま",
     "Still no trump",
     "きりふだなしの まま"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！初めて出たフォロー外の札のマークが切札だよ。",
    "Correct! The first off-suit card sets the trump suit.",
    "せいかい！はじめて でた フォローがいの ふだの マークが きりふだだよ。"
   ],
   "retry": [
    "初めに同じマークを出せなくなった場面が、切札を決めるところだよ。",
    "The first time someone cannot follow suit is when trump gets set.",
    "はじめに おなじ マークを だせなくなった ばめんが、きりふだを きめる ところだよ。"
   ]
  }
 },
 "botifarra": {
  "sources": [
   {
    "label": "Pagat — Botifarra, eastern Catalan strict rules",
    "url": "https://www.pagat.com/manille/botifar.html"
   }
  ],
  "intro": [
   "ボティファーラはスペインのカタルーニャ地方の四人ゲーム。向かいの人と組んで、四十八枚の札で競うよ。",
   "Botifarra is a four-player Catalan game from Spain. Partners sit opposite and compete with forty-eight cards.",
   "ボティファーラは スペインの カタルーニャちほうの よにんゲーム。むかいの ひとと くんで、よんじゅうはちまいの ふだで きそうよ。"
  ],
  "goal": [
   "組で取った札の点とトリックの点を合わせ、三十六点を超えた分が得点になるよ。先に百一点を目指そう。",
   "Combine your team's card and trick points. The amount over thirty-six becomes your score; aim to reach one hundred and one first.",
   "くみで とった ふだの てんと トリックの てんを あわせ、さんじゅうろくてんを こえた ぶんが とくてんに なるよ。さきに ひゃくいってんを めざそう。"
  ],
  "turn": [
   "親か相棒が切札を決めるよ。切札なしなら倍点。場と同じマークや勝てる札の出し方にも細かな決まりがあるんだ。",
   "The dealer or partner chooses trump. No trump doubles the score. Strict rules also govern following suit and playing a winning card.",
   "おやか あいぼうが きりふだを きめるよ。きりふだなしなら ばいてん。ばと おなじ マークや かてる ふだの だしかたにも こまかな きまりが あるんだ。"
  ],
  "example": [
   "切札なしでクラブを出し合った場面。クラブの九はエースやキングよりも強いから、九を出した人が勝つよ。",
   "In a no-trump trick of clubs, the nine outranks the ace and king. The player of the nine wins.",
   "きりふだなしで クラブを だしあった ばめん。クラブの きゅうは エースや キングよりも つよいから、きゅうを だした ひとが かつよ。"
  ],
  "tip": [
   "相棒が勝っているかも考えよう。合法な札の中から、相棒に点の高い札を渡せるか工夫するのが大切だね。",
   "Check whether your partner is winning. Among legal cards, consider passing a high-point card to your partner.",
   "あいぼうが かっているかも かんがえよう。ごうほうな ふだの なかから、あいぼうに てんの たかい ふだを わたせるか くふうするのが たいせつだね。"
  ],
  "trivia": [
   "この卓はカタルーニャ東部式。コントラなどの倍点宣言もあって、切札を選ぶ時から駆け引きが始まるよ。",
   "This table uses the eastern Catalan rules. Doubling calls such as Contrar mean strategy starts with choosing trump.",
   "この たくは カタルーニャとうぶしき。コントラなどの ばいてんせんげんも あって、きりふだを えらぶ ときから かけひきが はじまるよ。"
  ],
  "diagram": {
   "label": [
    "切札なし：クラブのトリック",
    "No trump: a club trick",
    "きりふだなし、クラブの トリック"
   ],
   "rows": [
    {
     "label": [
      "四人が出した札",
      "Four played cards",
      "よにんが だした ふだ"
     ],
     "cards": [
      "C7",
      "CA",
      "C9",
      "CK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "このトリックに勝つ札は？",
    "Which card wins this trick?",
    "この トリックに かつ ふだは？"
   ],
   "options": [
    [
     "クラブの九",
     "Nine of clubs",
     "クラブの きゅう"
    ],
    [
     "クラブのエース",
     "Ace of clubs",
     "クラブの エース"
    ],
    [
     "クラブのキング",
     "King of clubs",
     "クラブの キング"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！ボティファーラでは九が同じマークで最も強いよ。",
    "Correct! In Botifarra the nine is the highest rank of its suit.",
    "せいかい！ボティファーラでは きゅうが おなじ マークで もっとも つよいよ。"
   ],
   "retry": [
    "いつものエース最強と違って、このゲームでは九が特別なんだ。",
    "Unlike the usual ace-high ranking, this game makes the nine special.",
    "いつもの エースさいきょうと ちがって、この ゲームでは きゅうが とくべつなんだ。"
   ]
  }
 },
 "cansellation": {
  "sources": [
   {
    "label": "ゲームファーム — キャンセレーション・ブラックレディー（なかよし村）",
    "url": "https://gamefarm.jp/rule/cansellation.html"
   },
   {
    "label": "ゲームファーム — ブラックレディーの基本規則",
    "url": "https://gamefarm.jp/rule/blacklady.html"
   }
  ],
  "intro": [
   "キャンセレーション・ブラックレディーはトランプを二組使うよ。この卓では五人から八人で遊べるんだ。",
   "Cancellation Black Lady uses two packs. This table supports five to eight players.",
   "キャンセレーション、ブラックレディーは トランプを ふたくみ つかうよ。この たくでは ごにんから はちにんで あそべるんだ。"
  ],
  "goal": [
   "ハート一枚で一点、スペードのクイーンで十三点を失うよ。罰札を一枚も取らない人がまとめて得点できるんだ。",
   "Each heart costs one point and each queen of spades costs thirteen. Players who take no penalty cards share the positive score pool.",
   "ハート いちまいで いってん、スペードの クイーンで じゅうさんてんを うしなうよ。ばつふだを いちまいも とらない ひとが まとめて とくてんできるんだ。"
  ],
  "turn": [
   "初めに右隣へ二枚、次に一枚を渡そう。トリックでは最初に出たマークがあれば、そのマークを出すんだ。",
   "First pass two cards right, then one card right. In tricks, follow the led suit whenever you can.",
   "はじめに みぎどなりへ にまい、つぎに いちまいを わたそう。トリックでは さいしょに でた マークが あれば、その マークを だすんだ。"
  ],
  "example": [
   "ハートが最初に出て、同じハートのキングが二枚出たね。二枚は相殺され、残ったハートの十が勝つんだ。",
   "Hearts were led and both kings of hearts appear. The kings cancel each other, so the remaining ten of hearts wins.",
   "ハートが さいしょに でて、おなじ ハートの キングが にまい でたね。にまいは そうさいされ、のこった ハートの じゅうが かつんだ。"
  ],
  "tip": [
   "最初のマークが全部相殺されたら、他のマークの札を比べるよ。これも全部相殺なら最初の人が取るんだ。",
   "When all cards of the led suit cancel, compare the off-suit cards. If every card cancels, the leader takes the trick.",
   "さいしょの マークが ぜんぶ そうさいされたら、ほかの マークの ふだを くらべるよ。これも ぜんぶ そうさいなら さいしょの ひとが とるんだ。"
  ],
  "trivia": [
   "この卓は日本のゲームサークル、なかよし村で楽しまれる規則だよ。二組の同じ札が消し合うのが面白いね。",
   "This table follows a variation played by Japan's Nakayoshi-mura games group. Identical cards from two decks cancel.",
   "この たくは にほんの ゲームサークル、なかよしむらで たのしまれる きそくだよ。ふたくみの おなじ ふだが けしあうのが おもしろいね。"
  ],
  "diagram": {
   "label": [
    "五人のトリック・ハートから",
    "Five-player trick: hearts led",
    "ごにんの トリック、ハートから"
   ],
   "rows": [
    {
     "label": [
      "場の札（左から順番）",
      "Cards in play (left to right)",
      "ばの ふだ、ひだりから じゅんばん"
     ],
     "cards": [
      "H7",
      "HK",
      "H10",
      "HK",
      "SA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "キング二枚が相殺された後に勝つ札は？",
    "Which card wins after the two kings cancel?",
    "キング にまいが そうさいされた あとに かつ ふだは？"
   ],
   "options": [
    [
     "スペードのエース",
     "Ace of spades",
     "スペードの エース"
    ],
    [
     "ハートの十",
     "Ten of hearts",
     "ハートの じゅう"
    ],
    [
     "ハートのキング",
     "King of hearts",
     "ハートの キング"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！キングが消え、残ったリードマークの強い札はハートの十だよ。",
    "Correct! The kings cancel, leaving the ten as the strongest surviving card of the led suit.",
    "せいかい！キングが きえ、のこった リードマークの つよい ふだは ハートの じゅうだよ。"
   ],
   "retry": [
    "二枚のキングを除いて、残りの最初のマークだけを見てみよう。",
    "Remove both kings, then look at the remaining cards of the led suit.",
    "にまいの キングを のぞいて、のこりの さいしょの マークだけを みてみよう。"
   ]
  }
 },
 "mizerka": {
  "sources": [
   {
    "label": "Pagat — Mizerka, Polish quota game",
    "url": "https://www.pagat.com/quotawhist/mizerka.html"
   }
  ],
  "intro": [
   "ミゼルカはポーランドで遊ばれる三人ゲーム。順番に親の左の人が契約を選び、十八回の配札で競うよ。",
   "Mizerka is played in Poland by three players. The player left of the dealer chooses a contract, rotating over eighteen deals.",
   "ミゼルカは ポーランドで あそばれる さんにんゲーム。じゅんばんに おやの ひだりの ひとが けいやくを えらび、じゅうはちかいの はいさつで きそうよ。"
  ],
  "goal": [
   "普通の契約では親の左から七、五、一回が目標で、勝った回数が多いほど有利。ミゼルカ契約なら逆になるよ。",
   "In ordinary contracts the targets are seven, five and one, from the dealer's left, and more tricks help. Mizerka reverses that aim.",
   "ふつうの けいやくでは おやの ひだりから なな、ご、いっかいが もくひょうで、かった かいすうが おおいほど ゆうり。ミゼルカけいやくなら ぎゃくに なるよ。"
  ],
  "turn": [
   "最初の六枚を見たら、四種類の切札、切札なし、ミゼルカから未使用の契約を選ぶよ。それから残りを配るんだ。",
   "After seeing the first six cards, choose an unused contract: one of four trump suits, no trump, or Mizerka. Then complete the deal.",
   "さいしょの ろくまいを みたら、よんしゅるいの きりふだ、きりふだなし、ミゼルカから みしようの けいやくを えらぶよ。それから のこりを くばるんだ。"
  ],
  "example": [
   "図の最初の六枚ではスペードが三枚、その中にエースとキングがあるね。契約を考える材料にできるよ。",
   "In the six-card preview shown, three are spades, including the ace and king. Use that information to choose your contract.",
   "ずの さいしょの ろくまいでは スペードが さんまい、そのなかに エースと キングが あるね。けいやくを かんがえる ざいりょうに できるよ。"
  ],
  "tip": [
   "十三枚ずつそろったらタロンの残りの札と順番に交換できるよ。勝ちたいか負けたいかで不要札を選ぼう。",
   "After thirteen cards each, take turns exchanging with the remaining talon. Choose unwanted cards based on whether you want to win or lose tricks.",
   "じゅうさんまいずつ そろったら タロンの のこりの ふだと じゅんばんに こうかんできるよ。かちたいか まけたいかで ふようふだを えらぼう。"
  ],
  "trivia": [
   "一人が同じ契約を二度選べないのが面白いね。普通の契約は目標との差、ミゼルカは逆向きの差で得点するよ。",
   "Each player must use every contract exactly once. Ordinary contracts score tricks minus target; Mizerka scores target minus tricks.",
   "ひとりが おなじ けいやくを にど えらべないのが おもしろいね。ふつうの けいやくは もくひょうとの さ、ミゼルカは ぎゃくむきの さで とくてんするよ。"
  ],
  "diagram": {
   "label": [
    "契約を決める前の配札",
    "Cards before contract choice",
    "けいやくを きめる まえの はいさつ"
   ],
   "rows": [
    {
     "label": [
      "最初の六枚",
      "First six cards",
      "さいしょの ろくまい"
     ],
     "cards": [
      "SA",
      "SK",
      "S10",
      "H8",
      "D6",
      "C7"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "最初の六枚を見て、何を決める？",
    "What do you choose after seeing the first six cards?",
    "さいしょの ろくまいを みて、なにを きめる？"
   ],
   "options": [
    [
     "最終順位",
     "Final ranking",
     "さいしゅうじゅんい"
    ],
    [
     "次の親",
     "The next dealer",
     "つぎの おや"
    ],
    [
     "未使用の契約",
     "An unused contract",
     "みしようの けいやく"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！六枚を見て、まだ選んでいない契約から一つ選ぶんだ。",
    "Correct! Look at the first six cards, then choose one contract you have not used.",
    "せいかい！ろくまいを みて、まだ えらんでいない けいやくから ひとつ えらぶんだ。"
   ],
   "retry": [
    "手札が全部配られる前に、勝ち方の目標を選ぶゲームだよ。",
    "You select the kind of objective before the whole hand is dealt.",
    "てふだが ぜんぶ くばられる まえに、かちかたの もくひょうを えらぶ ゲームだよ。"
   ]
  }
 },
 "bridge": {
  "sources": [
   {
    "label": "World Bridge Federation – Playing the cards",
    "url": "https://www.worldbridge.org/world-bridge-academy/bridge-starter-pack/bridge-starter-pack-5/"
   },
   {
    "label": "World Bridge Federation – Bidding",
    "url": "https://www.worldbridge.org/world-bridge-academy/bridge-starter-pack/bridge-starter-pack-6/"
   },
   {
    "label": "World Bridge Federation – International federation",
    "url": "https://www.worldbridge.org/the-wbf/"
   }
  ],
  "intro": [
   "ブリッジは四人で向かいの相棒と組むゲームだよ。最初に札を何回取れそうか、競りで相談するんだ。",
   "Bridge is played by four people in opposite partnerships. Bidding helps partners choose a target number of tricks.",
   "ブリッジはよにんでむかいのあいぼうとくむゲームだよ。さいしょにふだをなんかいとれそうか、せりでそうだんするんだ。"
  ],
  "goal": [
   "一から七までのレベルに六を足すと約束した勝ち数になるの。ワンハートなら七トリックが目標よ。",
   "Add six to the contract level, from one to seven, to find the required tricks. One heart means seven tricks.",
   "いちからななまでのレベルにろくをたすとやくそくしたかちかずになるの。ワンハートならななトリックがもくひょうよ。"
  ],
  "turn": [
   "競りが終わったら相手が最初の札を出す。宣言者の相棒は手札を公開し、宣言者が両方の札を選ぶよ。",
   "After the auction, a defender makes the opening lead. Declarer's partner exposes their hand, and declarer plays both hands.",
   "せりがおわったらあいてがさいしょのふだをだす。せんげんしゃのあいぼうはてふだをこうかいし、せんげんしゃがりょうほうのふだをえらぶよ。"
  ],
  "example": [
   "相手がクラブを出したわ。公開された相棒の札にクラブのエースがあるから、ここではそれを出せるね。",
   "A defender led a club. The exposed dummy has the ace of clubs, so that is the card you can play from that example hand.",
   "あいてがクラブをだしたわ。こうかいされたあいぼうのふだにクラブのエースがあるから、ここではそれをだせるね。"
  ],
  "tip": [
   "自分と公開された相棒の札を見て、確実に勝てそうな回数を先に数えよう。足りない分は作戦を考えてね。",
   "Count your likely sure tricks using both your hand and dummy before playing. Plan how to establish any extra tricks you need.",
   "じぶんとこうかいされたあいぼうのふだをみて、かくじつにかてそうなかいすうをさきにかぞえよう。たりないぶんはさくせんをかんがえてね。"
  ],
  "trivia": [
   "世界中で競技大会が開かれているよ。世界ブリッジ連盟がルールや初心者向けの学習資料を公開しているの。",
   "Bridge is played competitively around the world; the World Bridge Federation publishes rules and beginner resources.",
   "せかいじゅうで きょうぎたいかいが ひらかれているよ。せかいブリッジれんめいが ルールや しょしんしゃむけの がくしゅうしりょうを こうかいしているの。"
  ],
  "diagram": {
   "label": [
    "ワンハート契約・最初の札",
    "One heart: opening lead",
    "ワンハートけいやく、さいしょのふだ"
   ],
   "rows": [
    {
     "label": [
      "守る側の札",
      "Opening lead",
      "まもるがわのふだ"
     ],
     "cards": [
      "C6"
     ]
    },
    {
     "label": [
      "公開された相棒の手札（一部）",
      "Dummy's exposed hand (sample)",
      "こうかいされたあいぼうのてふだ、いちぶ"
     ],
     "cards": [
      "CA",
      "H2",
      "H7"
     ]
    },
    {
     "label": [
      "宣言者の手札（一部）",
      "Declarer's hand (sample)",
      "せんげんしゃのてふだ、いちぶ"
     ],
     "cards": [
      "CK",
      "H9",
      "HJ"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "相棒のクラブを合わせるならどれ？",
    "Which shown dummy card follows the club lead?",
    "あいぼうのクラブをあわせるならどれ？"
   ],
   "options": [
    [
     "ハートの二",
     "Two of hearts",
     "ハートのに"
    ],
    [
     "ハートの七",
     "Seven of hearts",
     "ハートのなな"
    ],
    [
     "クラブのエース",
     "Ace of clubs",
     "クラブのエース"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！切札があっても、最初のマークの札を持っていたら合わせよう。",
    "Correct! Follow the led suit if you have it, even in a trump contract.",
    "せいかい！きりふだがあっても、さいしょのマークのふだをもっていたらあわせよう。"
   ],
   "retry": [
    "最初に出たマークはクラブだったね。",
    "Remember, the defender led a club.",
    "さいしょにでたマークはクラブだったね。"
   ]
  }
 },
 "hombre": {
  "sources": [
   {
    "label": "L'Hombre – Danish Rasle rules, Pagat",
    "url": "https://www.pagat.com/lhombre/lhombre.html"
   },
   {
    "label": "Ombre history – David Parlett",
    "url": "https://parlettgames.uk/histocs/ombre.html"
   }
  ],
  "intro": [
   "オンブルはスペインの古いカード遊びから広まったよ。ここではデンマーク式の三人対戦を覚えよう。",
   "Ombre spread from an old Spanish card game. Here we'll learn the Danish three-handed style.",
   "オンブルはスペインのふるいカードあそびからひろまったよ。ここではデンマークしきのさんにんたいせんをおぼえよう。"
  ],
  "goal": [
   "普通の契約では宣言者が一人で二人と対戦し、それぞれの相手より多く札比べに勝つことを目指すの。",
   "In a normal contract, the declarer plays alone against two opponents and aims to win more tricks than either one individually.",
   "ふつうのけいやくではせんげんしゃがひとりでふたりとたいせんし、それぞれのあいてよりおおくふだくらべにかつことをめざすの。"
  ],
  "turn": [
   "八、九、十を抜いた四十枚から九枚ずつ配る。競りで契約を決め、必要なら山札と秘密の交換をするよ。",
   "Remove eights, nines and tens from the deck, then deal nine each. Bid for a contract, with private stock exchanges where allowed.",
   "はち、きゅう、じゅうをぬいたよんじゅうまいからきゅうまいずつくばる。せりでけいやくをきめ、ひつようならやまふだとひみつのこうかんをするよ。"
  ],
  "example": [
   "ハート切札ならハートの七は特別な強い札。でも黒いエースも切札で、スペードのエースが一番強いの。",
   "When hearts are trump, the heart seven is special and strong. The black aces are also trumps, with the spade ace highest.",
   "ハートきりふだならハートのななはとくべつなつよいふだ。でもくろいエースもきりふだで、スペードのエースがいちばんつよいの。"
  ],
  "tip": [
   "黒いエースと切札の特別な数札を覚えると安心だね。普通の札の順番も、赤いマークと黒いマークで違うよ。",
   "Remember the black aces and the special trump number card. Ordinary cards also have different rank orders in red and black suits.",
   "くろいエースときりふだのとくべつなすうふだをおぼえるとあんしんだね。ふつうのふだのじゅんばんも、あかいマークとくろいマークでちがうよ。"
  ],
  "trivia": [
   "昔のオンブルはヨーロッパ各地で楽しまれ、競りを使う後のカードゲームにも影響を与えたといわれるわ。",
   "Ombre once spread across Europe and helped shape later card games that use bidding.",
   "むかしのオンブルはヨーロッパかくちでたのしまれ、せりをつかうあとのカードゲームにもえいきょうをあたえたといわれるわ。"
  ],
  "diagram": {
   "label": [
    "ハート切札・特別な三枚",
    "Hearts trump: three special cards",
    "ハートきりふだ、とくべつなさんまい"
   ],
   "rows": [
    {
     "label": [
      "最初の札",
      "Opening card",
      "さいしょのふだ"
     ],
     "cards": [
      "H7"
     ]
    },
    {
     "label": [
      "二人目",
      "Second player",
      "ふたりめ"
     ],
     "cards": [
      "CA"
     ]
    },
    {
     "label": [
      "三人目",
      "Third player",
      "さんにんめ"
     ],
     "cards": [
      "SA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "三枚を比べて、一番強い札は？",
    "Which of these three cards is strongest?",
    "さんまいをくらべて、いちばんつよいふだは？"
   ],
   "options": [
    [
     "スペードのエース",
     "Ace of spades",
     "スペードのエース"
    ],
    [
     "クラブのエース",
     "Ace of clubs",
     "クラブのエース"
    ],
    [
     "ハートの七",
     "Seven of hearts",
     "ハートのなな"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！スペードのエースは切札のあるオンブルの最上位だよ。",
    "Correct! The spade ace is highest in trump contracts.",
    "せいかい！スペードのエースはきりふだのあるオンブルのさいじょういだよ。"
   ],
   "retry": [
    "黒い二枚のエースも切札扱いだよ。",
    "Both black aces count as trumps.",
    "くろいにまいのエースもきりふだあつかいだよ。"
   ]
  }
 },
 "solow": {
  "sources": [
   {
    "label": "Solo Whist – Pagat",
    "url": "https://www.pagat.com/boston/solowhist.html"
   },
   {
    "label": "Solo Whist – Denexa Games",
    "url": "https://www.denexa.com/blog/solo-whist/"
   }
  ],
  "intro": [
   "ソロ・ホイストはイギリスで親しまれてきた四人の札遊びだよ。競りの内容で相棒が変わるのが面白いんだ。",
   "Solo Whist is a four-player game long enjoyed in Britain. Bidding can change who plays as your partner.",
   "ソロ・ホイストはイギリスでしたしまれてきたよにんのふだあそびだよ。せりのないようであいぼうがかわるのがおもしろいんだ。"
  ],
  "goal": [
   "プロップにコップで応えたら二人で八トリック以上。ソロなら一人で五トリック以上が目標になるのよ。",
   "A prop accepted by a cop makes an eight-trick partnership. A solo promises at least five tricks alone.",
   "プロップにコップでこたえたらふたりではちトリックいじょう。ソロならひとりでごトリックいじょうがもくひょうになるのよ。"
  ],
  "turn": [
   "十三枚ずつ配って切札候補を見たら競りをするよ。契約が決まったら、最初に出たマークに札を合わせよう。",
   "After dealing thirteen each and viewing the proposed trump suit, bid. Once a contract is set, follow the suit led.",
   "じゅうさんまいずつくばってきりふだこうほをみたらせりをするよ。けいやくがきまったら、さいしょにでたマークにふだをあわせよう。"
  ],
  "example": [
   "提案した人が四トリック、コップで組んだ相棒も四トリック取ったわ。合わせて八だから契約成功ね。",
   "The proposer wins four tricks, and the partner who accepted wins four. That's eight together, enough to make the contract.",
   "ていあんしたひとがよんトリック、コップでくんだあいぼうもよんトリックとったわ。あわせてはちだからけいやくせいこうね。"
  ],
  "tip": [
   "強い札が多いならソロを考えてみよう。低い札ばかりなら、一度も勝たないことを狙うミゼールも選べるね。",
   "Consider a solo when your hand is strong. With mostly low cards, a misère aiming to win no tricks may be an option.",
   "つよいふだがおおいならソロをかんがえてみよう。ひくいふだばかりなら、いちどもかたないことをねらうミゼールもえらべるね。"
  ],
  "trivia": [
   "低地諸国からイギリスに伝わって広まった遊びなの。向かい以外の人ともその配札だけ相棒になれるよ。",
   "The game reached Britain from the Low Countries. For a single deal, your partner need not be seated opposite you.",
   "ていちしょこくからイギリスにつたわってひろまったあそびなの。むかいいがいのひとともそのはいさつだけあいぼうになれるよ。"
  ],
  "diagram": {
   "label": [
    "プロップとコップ・獲得した札の代表（一回一枚）",
    "Prop and cop: one representative card per won trick",
    "プロップとコップ、かくとくしたふだのだいひょう、いっかいいちまい"
   ],
   "rows": [
    {
     "label": [
      "提案者：四トリック",
      "Proposer: four tricks",
      "ていあんしゃ、よんトリック"
     ],
     "cards": [
      "HA",
      "SK",
      "DQ",
      "CJ"
     ]
    },
    {
     "label": [
      "相棒：四トリック",
      "Partner: four tricks",
      "あいぼう、よんトリック"
     ],
     "cards": [
      "HK",
      "SA",
      "D10",
      "CA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "二人で合計八回勝つと、プロップ契約は？",
    "Eight tricks between them: what happens to the prop contract?",
    "ふたりでごうけいはちかいかつと、プロップけいやくは？"
   ],
   "options": [
    [
     "契約失敗",
     "Contract fails",
     "けいやくしっぱい"
    ],
    [
     "契約成功",
     "Contract succeeds",
     "けいやくせいこう"
    ],
    [
     "あと五回必要",
     "Five more tricks needed",
     "あとごかいひつよう"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！二人分を足して八トリック以上なら成功だよ。",
    "Correct! The partnership makes its contract with at least eight tricks.",
    "せいかい！ふたりぶんをたしてはちトリックいじょうならせいこうだよ。"
   ],
   "retry": [
    "プロップとコップは二人で協力する契約だね。",
    "Prop and cop is a partnership contract.",
    "プロップとコップはふたりできょうりょくするけいやくだね。"
   ]
  }
 },
 "skat2": {
  "sources": [
   {
    "label": "Deutscher Skatverband – Geschichte des DSkV",
    "url": "https://dskv.de/der-dskv/geschichte-des-dskv/"
   },
   {
    "label": "Skat – international rules explained, Pagat",
    "url": "https://www.pagat.com/schafkopf/skat.html"
   }
  ],
  "intro": [
   "スカートはドイツのアルテンブルクで発展した三人のゲームだよ。数字を使った競りが大きな特徴なんだ。",
   "Skat developed in Altenburg, Germany. Its distinctive feature is numerical bidding between three active players.",
   "スカートはドイツのアルテンブルクではってんしたさんにんのゲームだよ。すうじをつかったせりがおおきなとくちょうなんだ。"
  ],
  "goal": [
   "普通の契約は宣言者が一人で二人と戦い、取った札とスカートから百二十点中六十一点以上を狙うの。",
   "In an ordinary contract, the solo declarer aims for at least 61 of 120 card points, including the two-card skat.",
   "ふつうのけいやくはせんげんしゃがひとりでふたりとたたかい、とったふだとスカートからひゃくにじゅってんちゅうろくじゅういってんいじょうをねらうの。"
  ],
  "turn": [
   "十枚ずつ配り、数字を順に競り合うよ。勝ったら残り二枚を交換に使うか、手札だけで契約するか選ぼう。",
   "Deal ten cards to each player and bid with numbers in sequence. The winner can exchange using the spare two cards or play a hand game.",
   "じゅうまいずつくばり、すうじをじゅんにせりあうよ。かったらのこりにまいをこうかんにつかうか、てふだだけでけいやくするかえらぼう。"
  ],
  "example": [
   "グランという契約は四枚のジャックだけが切札。クラブのジャックは、スペードやハートのジャックより強いわ。",
   "In a Grand contract, only the four jacks are trumps. The club jack outranks the spade and heart jacks.",
   "グランというけいやくはよんまいのジャックだけがきりふだ。クラブのジャックは、スペードやハートのジャックよりつよいわ。"
  ],
  "tip": [
   "競りの数は単なる勝ち回数ではないんだ。切札の強い札と契約の価値を見て、無理な数字を宣言しないようにしよう。",
   "Bid numbers are not trick counts. Consider your top trumps and contract value; avoid bidding more than your game can be worth.",
   "せりのかずはたんなるかちかいすうではないんだ。きりふだのつよいふだとけいやくのかちをみて、むりなすうじをせんげんしないようにしよう。"
  ],
  "trivia": [
   "ドイツのスカート協会も歴史を紹介しているの。切札のないヌル契約では、逆に一度も勝たないことを目指すわ。",
   "The German Skat Association records the game's history. In the no-trump Null contract, the objective reverses: take no tricks.",
   "ドイツのスカートきょうかいもれきしをしょうかいしているの。きりふだのないヌルけいやくでは、ぎゃくにいちどもかたないことをめざすわ。"
  ],
  "diagram": {
   "label": [
    "グランのジャック三枚",
    "Three jacks in Grand",
    "グランのジャックさんまい"
   ],
   "rows": [
    {
     "label": [
      "第一の札",
      "First card",
      "だいいちのふだ"
     ],
     "cards": [
      "SJ"
     ]
    },
    {
     "label": [
      "第二の札",
      "Second card",
      "だいにのふだ"
     ],
     "cards": [
      "HJ"
     ]
    },
    {
     "label": [
      "第三の札",
      "Third card",
      "だいさんのふだ"
     ],
     "cards": [
      "CJ"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "グランで最も強い切札はどれ？",
    "Which is the strongest trump in Grand?",
    "グランでもっともつよいきりふだはどれ？"
   ],
   "options": [
    [
     "ハートのジャック",
     "Jack of hearts",
     "ハートのジャック"
    ],
    [
     "スペードのジャック",
     "Jack of spades",
     "スペードのジャック"
    ],
    [
     "クラブのジャック",
     "Jack of clubs",
     "クラブのジャック"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！グランではクラブのジャックが四枚のジャックの頂点よ。",
    "Correct! In Grand, the club jack is the highest of all four jacks.",
    "せいかい！グランではクラブのジャックがよんまいのジャックのちょうてんよ。"
   ],
   "retry": [
    "四枚の切札は、クラブ、スペード、ハート、ダイヤの順だよ。",
    "The four trumps rank clubs, spades, hearts, diamonds.",
    "よんまいのきりふだは、クラブ、スペード、ハート、ダイヤのじゅんだよ。"
   ]
  }
 },
 "ulti": {
  "sources": [
   {
    "label": "Ulti – Hungarian Ulti federation rules",
    "url": "https://www.muoe.hu/files/2025.-J-T-KSZAB-LYOK-RENONSZOK.pdf"
   },
   {
    "label": "Ulti – Pagat",
    "url": "https://www.pagat.com/marriage/ulti.html"
   }
  ],
  "intro": [
   "ウルティはハンガリーで親しまれている三人のゲームだよ。競りでいくつもの目標を組み合わせられるんだ。",
   "Ulti is popular in Hungary and played by three. In the auction, you can combine several contract objectives.",
   "ウルティはハンガリーでしたしまれているさんにんのゲームだよ。せりでいくつものもくひょうをくみあわせられるんだ。"
  ],
  "goal": [
   "普通は札の点を集めるけれど、ウルティ契約では最後の札比べに切札の七を出して勝つことも約束するのよ。",
   "Ordinary play collects card points, but an Ulti component also promises to win the final trick with the trump seven.",
   "ふつうはふだのてんをあつめるけれど、ウルティけいやくではさいごのふだくらべにきりふだのななをだしてかつこともやくそくするのよ。"
  ],
  "turn": [
   "先手は十二枚から二枚を伏せて競りを始める。次の人は伏せた札と手札を交換したり、より高い契約を選べるよ。",
   "Forehand discards two from twelve before bidding. The next bidder can exchange with those hidden cards or announce a higher contract directly.",
   "せんてはじゅうにまいからにまいをふせてせりをはじめる。つぎのひとはふせたふだとてふだをこうかんしたり、よりたかいけいやくをえらべるよ。"
  ],
  "example": [
   "ハートが切札で最後の一枚ずつを出す場面よ。ハートの七を出した宣言者は黒いエース二枚に勝てるわ。",
   "Hearts are trump and everyone has one card left. The declarer plays the heart seven, which beats both black aces.",
   "ハートがきりふだでさいごのいちまいずつをだすばめんよ。ハートのななをだしたせんげんしゃはくろいエースにまいにかてるわ。"
  ],
  "tip": [
   "ウルティを宣言したら七を最後まで残せるように計画しよう。他の切札がいつ出たか、しっかり覚えるんだ。",
   "For an Ulti contract, plan to hold the seven for the final trick. Keep track of when other trumps are played.",
   "ウルティをせんげんしたらななをさいごまでのこせるようにけいかくしよう。ほかのきりふだがいつでたか、しっかりおぼえるんだ。"
  ],
  "trivia": [
   "ハンガリーにはウルティの競技団体もあるの。基本契約、全取り、最後の七などの成否を別々に採点するのも特徴よ。",
   "Hungary has an Ulti federation. Scoring the ordinary game, all-trick sweep and final-seven components separately is distinctive.",
   "ハンガリーにはウルティのきょうぎだんたいもあるの。きほんけいやく、ぜんどり、さいごのなななどのせいひをべつべつにさいてんするのもとくちょうよ。"
  ],
  "diagram": {
   "label": [
    "最後の一回・ハート切札",
    "Final trick, hearts trump",
    "さいごのいっかい、ハートきりふだ"
   ],
   "rows": [
    {
     "label": [
      "相手の最後の札",
      "Defender's last card",
      "あいてのさいごのふだ"
     ],
     "cards": [
      "SA"
     ]
    },
    {
     "label": [
      "宣言者の最後の札",
      "Declarer's last card",
      "せんげんしゃのさいごのふだ"
     ],
     "cards": [
      "H7"
     ]
    },
    {
     "label": [
      "もう一人の相手の札",
      "Other defender's last card",
      "もうひとりのあいてのふだ"
     ],
     "cards": [
      "CA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この最後の札比べでウルティは成功？",
    "Does the Ulti component succeed in this final trick?",
    "このさいごのふだくらべでウルティはせいこう？"
   ],
   "options": [
    [
     "成功。切札の七で勝つ",
     "Yes, the trump seven wins",
     "せいこう。きりふだのななでかつ"
    ],
    [
     "失敗。エースが強い",
     "No, aces are higher",
     "しっぱい。エースがつよい"
    ],
    [
     "三人で引き分け",
     "Three-way tie",
     "さんにんでひきわけ"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！最後を宣言者自身の切札七で取るのがウルティだよ。",
    "Correct! The declarer takes the last trick with the trump seven.",
    "せいかい！さいごをせんげんしゃじしんのきりふだななでとるのがウルティだよ。"
   ],
   "retry": [
    "切札は違うマークのエースより強いね。",
    "Trump beats an ace of a different suit.",
    "きりふだはちがうマークのエースよりつよいね。"
   ]
  }
 },
 "coinche": {
  "sources": [
   {
    "label": "Fédération Française de Belote – Coinche",
    "url": "https://www.ffbelote.org/regles-coinche/"
   },
   {
    "label": "Fédération Française de Belote – Belote contrée",
    "url": "https://www.ffbelote.org/belote-contree/"
   }
  ],
  "intro": [
   "ブロットクワンシェはフランスのブロットの仲間だよ。向かいの二人で組み、札から得られる点を競う四人ゲームなんだ。",
   "Coinche is a French Belote-family game. Four players form opposite partnerships and compete for card points.",
   "ブロットクワンシェはフランスのブロットのなかまだよ。むかいのふたりでくみ、ふだからえられるてんをきそうよにんゲームなんだ。"
  ],
  "goal": [
   "切札と目標点を競りで決めるの。百点と宣言したら二人で百点以上、カポなら八回全部に勝つことを目指すわ。",
   "Bid a trump suit and a point target. A bid of 100 aims for at least 100 together; capot requires winning all eight tricks.",
   "きりふだともくひょうてんをせりできめるの。ひゃくてんとせんげんしたらふたりでひゃくてんいじょう、カポならはっかいぜんぶにかつことをめざすわ。"
  ],
  "turn": [
   "八枚ずつ配り、八十から百六十点やカポを競るよ。相手の契約にはクワンシュで倍に挑戦できるんだ。",
   "Deal eight each and bid values from eighty to one hundred sixty, or capot. A coinche doubles the opposing contract.",
   "はちまいずつくばり、はちじゅうからひゃくろくじゅってんやカポをせるよ。あいてのけいやくにはクワンシュでばいにちょうせんできるんだ。"
  ],
  "example": [
   "ハート切札のとき、ジャックと九が特に強いの。エースや十よりもジャックが先で、九がその次になるわ。",
   "When hearts are trump, the jack and nine are special: the jack is strongest, then the nine, ahead of ace and ten.",
   "ハートきりふだのとき、ジャックときゅうがとくにつよいの。エースやじゅうよりもジャックがさきで、きゅうがそのつぎになるわ。"
  ],
  "tip": [
   "最初と同じマークがあれば合わせよう。切札が出ていて、もっと強い切札を出せる場面では出す必要もあるよ。",
   "Follow the led suit if possible. When the rules require an overtrump, play a higher trump if you have one.",
   "さいしょとおなじマークがあればあわせよう。きりふだがでていて、もっとつよいきりふだをだせるばめんではだすひつようもあるよ。"
  ],
  "trivia": [
   "フランスには公式ルールを公開する団体もあるの。同じ切札のキングとクイーンのブロットなど、役も楽しいわ。",
   "France has a federation publishing official rules. Special combinations, such as the trump king and queen for Belote, add variety.",
   "フランスにはこうしきルールをこうかいするだんたいもあるの。おなじきりふだのキングとクイーンのブロットなど、やくもたのしいわ。"
  ],
  "diagram": {
   "label": [
    "ハート切札の四枚",
    "Four cards with hearts trump",
    "ハートきりふだのよんまい"
   ],
   "rows": [
    {
     "label": [
      "最初の札",
      "Opening card",
      "さいしょのふだ"
     ],
     "cards": [
      "H9"
     ]
    },
    {
     "label": [
      "二人目",
      "Second player",
      "ふたりめ"
     ],
     "cards": [
      "HJ"
     ]
    },
    {
     "label": [
      "三人目",
      "Third player",
      "さんにんめ"
     ],
     "cards": [
      "HA"
     ]
    },
    {
     "label": [
      "四人目",
      "Fourth player",
      "よにんめ"
     ],
     "cards": [
      "H10"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "切札ではどれが一番強い？",
    "Which of these trumps is strongest?",
    "きりふだではどれがいちばんつよい？"
   ],
   "options": [
    [
     "ハートのエース",
     "Ace of hearts",
     "ハートのエース"
    ],
    [
     "ハートのジャック",
     "Jack of hearts",
     "ハートのジャック"
    ],
    [
     "ハートの九",
     "Nine of hearts",
     "ハートのきゅう"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！切札ジャックは一番強く、札の点でも二十点もあるよ。",
    "Correct! The trump jack is strongest and carries twenty card points.",
    "せいかい！きりふだジャックはいちばんつよく、ふだのてんでもにじゅってんもあるよ。"
   ],
   "retry": [
    "切札の順番は普段と違うよ。ジャックと九に注目。",
    "Trump ranks are special. Look at the jack and the nine.",
    "きりふだのじゅんばんはふだんとちがうよ。ジャックときゅうにちゅうもく。"
   ]
  }
 },
 "nap": {
  "sources": [
   {
    "label": "Nap – British rules, Pagat",
    "url": "https://www.pagat.com/trumps/nap.html"
   },
   {
    "label": "Hoyle's Games Modernized – Napoleon (public-domain historical rulebook)",
    "url": "https://www.gutenberg.org/files/39445/39445-h/39445-h.htm"
   }
  ],
  "intro": [
   "ナップはイギリスで広まった五枚の札遊びだよ。日本のナポレオンと似た名前だけど、違うゲームなんだ。",
   "Nap is a five-card game that became popular in Britain. Its name resembles Japanese Napoleon, but it is a different game.",
   "ナップはイギリスでひろまったごまいのふだあそびだよ。にほんのナポレオンとにたなまえだけど、ちがうゲームなんだ。"
  ],
  "goal": [
   "一番高い宣言をした人が一人で残りの全員と対戦するの。ナップなら五回の札比べすべてに勝てば成功よ。",
   "The highest bidder plays alone against everyone else. A Nap contract requires all five tricks.",
   "いちばんたかいせんげんをしたひとがひとりでのこりのぜんいんとたいせんするの。ナップならごかいのふだくらべすべてにかてばせいこうよ。"
  ],
  "turn": [
   "五枚ずつ受け取ったら順に競りをする。普通の契約では宣言者の最初の札のマークがその配札の切札になるよ。",
   "Deal five each and take turns bidding. In ordinary contracts, the winning bidder's opening card sets the trump suit.",
   "ごまいずつうけとったらじゅんにせりをする。ふつうのけいやくではせんげんしゃのさいしょのふだのマークがそのはいさつのきりふだになるよ。"
  ],
  "example": [
   "宣言者が最初にハートのジャックを出したわ。今回はハートが切札だから、ほかのマークより強くなるね。",
   "The declarer opens with the jack of hearts. Hearts are now trumps, so they outrank other suits.",
   "せんげんしゃがさいしょにハートのジャックをだしたわ。こんかいはハートがきりふだだから、ほかのマークよりつよくなるね。"
  ],
  "tip": [
   "切札にしたいマークを考え、一気に勝てる札が何枚あるか見積もろう。ミゼールなら反対に一回も勝たないんだ。",
   "Choose a good trump suit and estimate your likely winners. In misère, do the opposite and aim to win no tricks.",
   "きりふだにしたいマークをかんがえ、いっきにかてるふだがなんまいあるかみつもろう。ミゼールならはんたいにいっかいもかたないんだ。"
  ],
  "trivia": [
   "昔のイギリスのルール書にもナップが載っているわ。五回全部の勝ちを約束する宣言がゲーム名にもなったのね。",
   "Historical British rulebooks describe Nap. The contract to take all five tricks also gives the game its short name.",
   "むかしのイギリスのルールしょにもナップがのっているわ。ごかいぜんぶのかちをやくそくするせんげんがゲームめいにもなったのね。"
  ],
  "diagram": {
   "label": [
    "普通の契約・宣言者の最初の一手",
    "Ordinary contract: declarer's opening lead",
    "ふつうのけいやく、せんげんしゃのさいしょのいって"
   ],
   "rows": [
    {
     "label": [
      "宣言者が出した札",
      "Declarer's opening card",
      "せんげんしゃがだしたふだ"
     ],
     "cards": [
      "HJ"
     ]
    },
    {
     "label": [
      "続いて出た札の例",
      "Possible following cards",
      "つづいてでたふだのれい"
     ],
     "cards": [
      "H7",
      "CA",
      "HA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "最初がハートのジャックなら切札は？",
    "The opening card is the heart jack. What is trump?",
    "さいしょがハートのジャックならきりふだは？"
   ],
   "options": [
    [
     "クラブ",
     "Clubs",
     "クラブ"
    ],
    [
     "スペード",
     "Spades",
     "スペード"
    ],
    [
     "ハート",
     "Hearts",
     "ハート"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！普通のナップでは最初の札のマークが切札になるよ。",
    "Correct! In ordinary Nap, the opening suit determines trumps.",
    "せいかい！ふつうのナップではさいしょのふだのマークがきりふだになるよ。"
   ],
   "retry": [
    "初めに出した札のマークをよく見よう。",
    "Look carefully at the suit of the opening card.",
    "はじめにだしたふだのマークをよくみよう。"
   ]
  }
 },
 "put": {
  "sources": [
   {
    "label": "Put – historical rule reconstruction, Pagat",
    "url": "https://www.pagat.com/put/put.html"
   },
   {
    "label": "Put Group – Pagat",
    "url": "https://www.pagat.com/put/"
   }
  ],
  "intro": [
   "プットは十七世紀のイギリスのルール書にも登場する二人の札遊びだよ。三枚の手札で読み合うんだ。",
   "Put is a two-player card game found in seventeenth-century English rulebooks. You outguess your opponent with three cards.",
   "プットはじゅうななせいきのイギリスのルールしょにもとうじょうするふたりのふだあそびだよ。さんまいのてふだでよみあうんだ。"
  ],
  "goal": [
   "三回の札比べで相手より多く勝つことを目指すの。このゲームでは五点以上を先に取った人が対戦勝利よ。",
   "Aim to win more of the three tricks than the opponent. In this version, the first player to at least five game points wins.",
   "さんかいのふだくらべであいてよりおおくかつことをめざすの。このゲームではごてんいじょうをさきにとったひとがたいせんしょうりよ。"
  ],
  "turn": [
   "マークを合わせる必要はなく、好きな札を出せるよ。挑戦を宣言して相手が断ったなら、宣言者に一点が入るんだ。",
   "Suits don't constrain play; choose any card. If a challenge is declined, the challenger gains one game point.",
   "マークをあわせるひつようはなく、すきなふだをだせるよ。ちょうせんをせんげんしてあいてがことわったなら、せんげんしゃにいってんがはいるんだ。"
  ],
  "example": [
   "このゲームでは三が一番強く、二、エースの順に続くの。スペードの三はハートのエースに勝てるわ。",
   "Here the three ranks highest, followed by the two and then the ace. The spade three beats the heart ace.",
   "このゲームではさんがいちばんつよく、に、エースのじゅんにつづくの。スペードのさんはハートのエースにかてるわ。"
  ],
  "tip": [
   "一番強い札をいつ使うかが大事だよ。最初に一度勝っても、次の札比べや挑戦で油断しないようにしよう。",
   "Deciding when to use your strongest card matters. Winning the first trick does not mean you can ignore the next or the challenge.",
   "いちばんつよいふだをいつつかうかがだいじだよ。さいしょにいちどかっても、つぎのふだくらべやちょうせんでゆだんしないようにしよう。"
  ],
  "trivia": [
   "プットには同じ強さの札を出すと引き分けになる特徴もあるわ。切札ではなく、数字や絵札の順番だけで比べるの。",
   "Put also allows tied tricks when cards of equal rank are played. You compare ranks rather than suits or trumps.",
   "プットにはおなじつよさのふだをだすとひきわけになるとくちょうもあるわ。きりふだではなく、すうじやえふだのじゅんばんだけでくらべるの。"
  ],
  "diagram": {
   "label": [
    "マークを問わない札比べ",
    "Trick comparison without suits",
    "マークをとわないふだくらべ"
   ],
   "rows": [
    {
     "label": [
      "一人目",
      "First player",
      "ひとりめ"
     ],
     "cards": [
      "S3"
     ]
    },
    {
     "label": [
      "二人目",
      "Second player",
      "ふたりめ"
     ],
     "cards": [
      "HA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この札比べで勝つのはどちら？",
    "Who wins this trick?",
    "このふだくらべでかつのはどちら？"
   ],
   "options": [
    [
     "スペードの三",
     "Three of spades",
     "スペードのさん"
    ],
    [
     "ハートのエース",
     "Ace of hearts",
     "ハートのエース"
    ],
    [
     "マークが違うので引き分け",
     "Tie because suits differ",
     "マークがちがうのでひきわけ"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！プットでは三が最上位で、エースにも勝つんだ。",
    "Correct! In Put, the three is highest and beats an ace.",
    "せいかい！プットではさんがさいじょういで、エースにもかつんだ。"
   ],
   "retry": [
    "いつものトランプと順位が違うよ。三が一番強いね。",
    "The rank order is unusual. The three is highest.",
    "いつものトランプとじゅんいがちがうよ。さんがいちばんつよいね。"
   ]
  }
 },
 "schnapsen": {
  "sources": [
   {
    "label": "Schnapsen – Austrian tournament rules",
    "url": "https://schnapsen.at/en/rules"
   },
   {
    "label": "Schnapsen – Pagat",
    "url": "https://www.pagat.com/marriage/schnaps.html"
   }
  ],
  "intro": [
   "シュナプセンはオーストリアで人気の二人遊びだよ。二十枚だけの札で、取った札の点を数えて競うんだ。",
   "Schnapsen is a popular Austrian two-player game. Its twenty-card deck makes for a contest in captured card points.",
   "シュナプセンはオーストリアでにんきのふたりあそびだよ。にじゅうまいだけのふだで、とったふだのてんをかぞえてきそうんだ。"
  ],
  "goal": [
   "エースは十一点、十は十点。札の点と役の点を合わせて、一人が六十六点に届くことを目指すのよ。",
   "An ace is eleven card points and a ten is ten. Aim to reach sixty-six through card points and declared combinations.",
   "エースはじゅういってん、じゅうはじゅってん。ふだのてんとやくのてんをあわせて、ひとりがろくじゅうろくてんにとどくことをめざすのよ。"
  ],
  "turn": [
   "五枚ずつ配り、残りの山札から勝者、敗者の順で引くよ。山札がなくなるか閉じると札を出す約束が厳しくなるんだ。",
   "Deal five each. Draw from stock after tricks, winner first. When stock is closed or exhausted, stricter play rules take effect.",
   "ごまいずつくばり、のこりのやまふだからしょうしゃ、はいしゃのじゅんでひくよ。やまふだがなくなるかとじるとふだをだすやくそくがきびしくなるんだ。"
  ],
  "example": [
   "山札が開いていて自分から札を出す番なら、同じ切札のキングとクイーンを四十点の役として宣言できるの。",
   "With stock open and your turn to lead, the trump king and queen form a forty-point marriage.",
   "やまふだがひらいていてじぶんからふだをだすばんなら、おなじきりふだのキングとクイーンをよんじゅってんのやくとしてせんげんできるの。"
  ],
  "tip": [
   "まだ一回も勝っていなければ役の点は保留されるよ。まず札比べに一回勝って役の点を得られるようにしよう。",
   "If you haven't won a trick, marriage points are pending. Win a trick to activate those points.",
   "まだいっかいもかっていなければやくのてんはほりゅうされるよ。まずふだくらべにいっかいかってやくのてんをえられるようにしよう。"
  ],
  "trivia": [
   "同じマークのキングとクイーンを組にする役はマリッジというの。切札以外なら二十点の組になるわ。",
   "The same-suit king and queen form a marriage. A marriage outside the trump suit is worth twenty points.",
   "おなじマークのキングとクイーンをくみにするやくはマリッジというの。きりふだいがいならにじゅってんのくみになるわ。"
  ],
  "diagram": {
   "label": [
    "ハート切札・手札の組",
    "Hearts trump: a pair in hand",
    "ハートきりふだ、てふだのくみ"
   ],
   "rows": [
    {
     "label": [
      "自分の手札（一部）",
      "Your hand (sample)",
      "じぶんのてふだ、いちぶ"
     ],
     "cards": [
      "HK",
      "HQ",
      "C10"
     ]
    },
    {
     "label": [
      "山札（開いている）",
      "Stock (open)",
      "やまふだ、ひらいている"
     ],
     "cards": [
      "BACK",
      "BACK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "切札のキングとクイーンの役は何点？",
    "How many card points is a trump marriage worth?",
    "きりふだのキングとクイーンのやくはなんてん？"
   ],
   "options": [
    [
     "二十点",
     "Twenty points",
     "にじゅってん"
    ],
    [
     "四十点",
     "Forty points",
     "よんじゅってん"
    ],
    [
     "六十六点",
     "Sixty-six points",
     "ろくじゅうろくてん"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！切札のマリッジは四十点。少なくとも一回の勝ちで加算されるよ。",
    "Correct! A trump marriage is worth forty, credited once you have won a trick.",
    "せいかい！きりふだのマリッジはよんじゅってん。すくなくともいっかいのかちでかさんされるよ。"
   ],
   "retry": [
    "切札の組は普通のマリッジの倍の点だよ。",
    "A trump marriage is worth double a non-trump marriage.",
    "きりふだのくみはふつうのマリッジのばいのてんだよ。"
   ]
  }
 },
 "piquet": {
  "sources": [
   {
    "label": "Pagat — Piquet（ルール・歴史）",
    "url": "https://www.pagat.com/notrump/piquet.html"
   }
  ],
  "intro": [
   "ピケットは二人で遊ぶ、手札の組み合わせと切り札なしの札取りを組み合わせたゲームだよ。",
   "Piquet is a two-player game that combines hand declarations with trick-taking without trumps.",
   "ピケットはふたりであそぶ、てふだのくみあわせときりふだなしのふだとりをくみあわせたゲームだよ。"
  ],
  "goal": [
   "七からエースまでの32枚を使い、六回の配札を通して相手より多くの点を集めることを目指すよ。",
   "Use a 32-card pack from seven through ace and aim to score more points than your opponent over six deals.",
   "ななからエースまでのさんじゅうにまいをつかい、ろっかいのはいさつをとおしてあいてよりおおくのてんをあつめることをめざすよ。"
  ],
  "turn": [
   "手札は12枚。山札と交換してから、同じマークの枚数、連番、同じランクの組を順番に競うんだ。",
   "Each player holds 12 cards. Exchange cards with the stock, then compare suit length, sequences, and groups of equal ranks.",
   "てふだはじゅうにまい。やまふだとこうかんしてから、おなじマークのまいすう、れんばん、おなじランクのくみをじゅんばんにきそうんだ。"
  ],
  "example": [
   "ダイヤの7、8、9、10、Jは五枚連続！ この連番だけで相手の連番に勝てば、15点になるよ。",
   "Seven, eight, nine, ten and jack of diamonds form a five-card sequence. If this is your only sequence and it beats your opponent's, it scores 15 points.",
   "ダイヤのなな、はち、きゅう、じゅう、ジャックはごまいれんぞく！このれんばんだけであいてのれんばんにかてば、じゅうごてんになるよ。"
  ],
  "tip": [
   "宣言が終わったら札取りだね。最初の札と同じマークが手札にあれば、そのマークの札を必ず出そう。",
   "After declarations, play the tricks. If you hold a card of the suit led, you must follow that suit.",
   "せんげんがおわったらふだとりだね。さいしょのふだとおなじマークがてふだにあれば、そのマークのふだをかならずだそう。"
  ],
  "trivia": [
   "フランスやイギリスで長く遊ばれてきたゲームなんだ。宣言と札取りの両方を考えるのが面白いね。",
   "This game has a long history in France and Britain. The challenge is planning both declarations and tricks.",
   "フランスやイギリスでながくあそばれてきたゲームなんだ。せんげんとふだとりのりょうほうをかんがえるのがおもしろいね。"
  ],
  "diagram": {
   "label": [
    "五枚連番の宣言",
    "A five-card sequence",
    "ごまいれんばんのせんげん"
   ],
   "rows": [
    {
     "label": [
      "ダイヤの連番",
      "Diamond sequence",
      "ダイヤのれんばん"
     ],
     "cards": [
      "D7",
      "D8",
      "D9",
      "D10",
      "DJ"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "図の五枚連番だけで相手に勝ったとき、連番は何点？",
    "How many sequence points does the diagram earn if this is your only sequence and it wins?",
    "ずのごまいれんばんだけであいてにかったとき、れんばんはなんてん？"
   ],
   "options": [
    [
     "5点",
     "5 points",
     "ごてん"
    ],
    [
     "15点",
     "15 points",
     "じゅうごてん"
    ],
    [
     "10点",
     "10 points",
     "じゅってん"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ 五枚連続なら15点だね。",
    "Correct! A five-card sequence scores 15 points.",
    "せいかい！ごまいれんぞくならじゅうごてんだね。"
   ],
   "retry": [
    "五枚以上の連番には10点が加わるよ。",
    "Sequences of five or more earn ten extra points.",
    "ごまいいじょうのれんばんにはじゅってんがくわわるよ。"
   ]
  }
 },
 "jamaicankaluki": {
  "sources": [
   {
    "label": "Pagat — Jamaican Kalooki（ルール・地域）",
    "url": "https://www.pagat.com/rummy/kaluki2.html"
   }
  ],
  "intro": [
   "ジャマイカン・カルーキは、毎回変わる契約に合わせて手札の組を完成させるラミーの仲間なんだ。",
   "Jamaican Kalooki is a rummy game in which you form card combinations to satisfy a changing contract.",
   "ジャマイカン・カルーキは、まいかいかわるけいやくにあわせててふだのくみをかんせいさせるラミーのなかまなんだ。"
  ],
  "goal": [
   "九つの契約を順番にこなし、手札を減らしていこう。九回を終えたら、残り札の失点が一番少ない人が勝ちだよ。",
   "Work through nine contracts and empty your hand. After all nine, the player with the fewest penalty points wins.",
   "ここのつのけいやくをじゅんばんにこなし、てふだをへらしていこう。きゅうかいをおえたら、のこりふだのしってんがいちばんすくないひとがかちだよ。"
  ],
  "turn": [
   "山札か一番上の捨札を引き、契約に必要な組をそろえよう。公開した後は場の組にも札を足せるよ。",
   "Draw from the stock or the top discard and collect the groups required by the contract. Once you have opened, you can extend melds on the table.",
   "やまふだかいちばんうえのすてふだをひき、けいやくにひつようなくみをそろえよう。こうかいしたあとはばのくみにもふだをたせるよ。"
  ],
  "example": [
   "最初の契約は三枚組を三組。5の組、8の組、エースの組がそろえば、異なる数字の条件を満たすね。",
   "The first contract is three sets of three. A set of fives, a set of eights and a set of aces satisfy the different-rank requirement.",
   "さいしょのけいやくはさんまいぐみをみくみ。ごのくみ、はちのくみ、エースのくみがそろえば、ことなるすうじのじょうけんをみたすね。"
  ],
  "tip": [
   "連番の組も出てくるよ。同じマークで四枚以上を並べ、複数の連番が必要なら異なるマークを選ぼう。",
   "Runs are needed in later contracts. Form sequences of at least four in one suit, and use different suits when multiple runs are required.",
   "れんばんのくみもでてくるよ。おなじマークでよんまいいじょうをならべ、ふくすうのれんばんがひつようならことなるマークをえらぼう。"
  ],
  "trivia": [
   "ジャマイカで親しまれているカルーキだよ。決まった組だけを狙うのではなく、契約ごとに作戦が変わるね。",
   "This form of Kalooki is popular in Jamaica. Your strategy changes from contract to contract instead of always aiming for the same melds.",
   "ジャマイカでしたしまれているカルーキだよ。きまったくみだけをねらうのではなく、けいやくごとにさくせんがかわるね。"
  ],
  "diagram": {
   "label": [
    "最初の契約：三つの三枚組",
    "First contract: three sets of three",
    "さいしょのけいやく、みっつのさんまいぐみ"
   ],
   "rows": [
    {
     "label": [
      "5の組",
      "Set of fives",
      "ごのくみ"
     ],
     "cards": [
      "S5",
      "H5",
      "D5"
     ]
    },
    {
     "label": [
      "8の組",
      "Set of eights",
      "はちのくみ"
     ],
     "cards": [
      "C8",
      "S8",
      "H8"
     ]
    },
    {
     "label": [
      "エースの組",
      "Set of aces",
      "エースのくみ"
     ],
     "cards": [
      "DA",
      "CA",
      "HA"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "図の三組で最初の契約を満たせるかな？",
    "Do the three groups shown satisfy the first contract?",
    "ずのさんくみでさいしょのけいやくをみたせるかな？"
   ],
   "options": [
    [
     "満たせる",
     "Yes",
     "みたせる"
    ],
    [
     "もう一組必要",
     "One more set is needed",
     "もうひとくみひつよう"
    ],
    [
     "全組の数字を同じにする",
     "All sets must use the same rank",
     "ぜんくみのすうじをおなじにする"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！ 異なる数字の三枚組が三組だね。",
    "Correct! Three sets of three, each a different rank.",
    "せいかい！ことなるすうじのさんまいぐみがみくみだね。"
   ],
   "retry": [
    "5、8、エースで、異なる数字の三組になっているね。",
    "Fives, eights and aces make three groups of different ranks.",
    "ご、はち、エースで、ことなるすうじのさんくみになっているね。"
   ]
  }
 },
 "500rummy": {
  "sources": [
   {
    "label": "Pagat — 500 Rummy（ルール・地域）",
    "url": "https://www.pagat.com/rummy/500rum.html"
   }
  ],
  "intro": [
   "500ラミーは、同じ数字の組や連番を作って点を集めるゲーム。捨札の奥まで選べるのが特徴だよ。",
   "500 Rummy is about scoring by making rank groups and runs. Its distinctive feature is that you can take a card buried in the discard pile.",
   "ごひゃくラミーは、おなじすうじのくみやれんばんをつくっててんをあつめるゲーム。すてふだのおくまでえらべるのがとくちょうだよ。"
  ],
  "goal": [
   "自分が出した役の点から残り札の点を引いていくよ。500点以上で単独のトップを取れば勝ちだね。",
   "Score the melds you play, subtracting the value of cards left in hand. A unique leader on 500 points or more wins.",
   "じぶんがだしたやくのてんからのこりふだのてんをひいていくよ。ごひゃくてんいじょうでたんどくのトップをとればかちだね。"
  ],
  "turn": [
   "札を引いて、同じ数字の異なるマーク三枚以上か、同じマークの連番を出そう。札が残ったら一枚捨てるよ。",
   "Draw cards, then play groups of at least three equal ranks in different suits or runs in one suit. If cards remain in hand, discard one to end your turn.",
   "ふだをひいて、おなじすうじのことなるマークさんまいいじょうか、おなじマークのれんばんをだそう。ふだがのこったらいちまいすてるよ。"
  ],
  "example": [
   "手札にハートの4、5があるね。奥のハートの6を取り、上にある二枚も一緒に取り込んで連番を出せるよ。",
   "You have the four and five of hearts. Take the buried six of hearts along with both cards above it, then play the resulting run.",
   "てふだにハートのよん、ごがあるね。おくのハートのろくをとり、うえにあるにまいもいっしょにとりこんでれんばんをだせるよ。"
  ],
  "tip": [
   "奥の札を取るなら、一番奥の選んだ札はその手番で必ず役に使おう。上の札が増えると残り札も増えるね。",
   "When you take a buried card, you must use that deepest chosen card in a meld on the same turn. The extra cards may leave you with more deadwood.",
   "おくのふだをとるなら、いちばんおくのえらんだふだはそのてばんでかならずやくにつかおう。うえのふだがふえるとのこりふだもふえるね。"
  ],
  "trivia": [
   "アメリカやカナダ、イギリスで広く親しまれているラミーだよ。捨札の山をよく覚えると作戦が広がるね。",
   "This form of rummy is widely played in the United States, Canada and Britain. Remembering the discard pile gives you more options.",
   "アメリカやカナダ、イギリスでひろくしたしまれているラミーだよ。すてふだのやまをよくおぼえるとさくせんがひろがるね。"
  ],
  "diagram": {
   "label": [
    "奥の札を使った連番",
    "A run using a buried discard",
    "おくのふだをつかったれんばん"
   ],
   "rows": [
    {
     "label": [
      "手札の一部",
      "Part of your hand",
      "てふだのいちぶ"
     ],
     "cards": [
      "H4",
      "H5"
     ]
    },
    {
     "label": [
      "捨札：左が奥、右が上",
      "Discards: deepest left, top right",
      "すてふだ、ひだりがおく、みぎがうえ"
     ],
     "cards": [
      "H6",
      "CK",
      "D2"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "ハートの6を取って連番を作るには、何を取ればよい？",
    "What must you take to use the six of hearts in your run?",
    "ハートのろくをとってれんばんをつくるには、なにをとればよい？"
   ],
   "options": [
    [
     "6だけ",
     "Only the six",
     "ろくだけ"
    ],
    [
     "6とKだけ",
     "The six and king only",
     "ろくとキングだけ"
    ],
    [
     "6と上の二枚すべて",
     "The six and both cards above it",
     "ろくとうえのにまいすべて"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！ 三枚を取り、6はその場で連番に使おう。",
    "Correct! Take all three and immediately use the six in the run.",
    "せいかい！さんまいをとり、ろくはそのばでれんばんにつかおう。"
   ],
   "retry": [
    "奥の札だけを抜き取ることはできないよ。",
    "You cannot take a buried discard on its own.",
    "おくのふだだけをぬきとることはできないよ。"
   ]
  }
 },
 "canasta": {
  "sources": [
   {
    "label": "Pagat — Canasta（クラシックルール・歴史）",
    "url": "https://www.pagat.com/rummy/canasta.html"
   }
  ],
  "intro": [
   "カナスタは同じ数字の札をつなげて大きな組を作るゲームだよ。四人なら向かい合う二人が仲間になるんだ。",
   "Canasta is about building large groups of matching ranks. With four players, the players opposite each other are partners.",
   "カナスタはおなじすうじのふだをつなげておおきなくみをつくるゲームだよ。よにんならむかいあうふたりがなかまになるんだ。"
  ],
  "goal": [
   "七枚以上の組がカナスタだよ。上がるには四人戦で一組、二人戦では二組が必要。5000点を先に目指そう。",
   "A canasta is a meld of at least seven cards. Going out requires one in the four-player game or two in the two-player game. Race to 5,000 points.",
   "ななまいいじょうのくみがカナスタだよ。あがるにはよにんせんでひとくみ、ふたりせんではふたくみがひつよう。ごせんてんをさきにめざそう。"
  ],
  "turn": [
   "同じ数字の自然札を二枚以上使って三枚以上の組を作ろう。2とジョーカーは代用できるよ。最初の公開には得点の条件もあるね。",
   "Make melds of at least three cards with at least two natural cards of the same rank. Twos and jokers are wild. Your opening meld also has a minimum point requirement.",
   "おなじすうじのしぜんふだをにまいいじょうつかってさんまいいじょうのくみをつくろう。にとジョーカーはだいようできるよ。さいしょのこうかいにはとくてんのじょうけんもあるね。"
  ],
  "example": [
   "四枚の9に、代わりになる2を二枚とジョーカー一枚を足したね。七枚そろったので混合カナスタになるよ。",
   "Four nines plus two wild twos and a joker make seven cards, completing a mixed canasta.",
   "よんまいのきゅうに、かわりになるにをにまいとジョーカーいちまいをたしたね。ななまいそろったのでこんごうカナスタになるよ。"
  ],
  "tip": [
   "代用札は一組に三枚まで。捨札の山が凍結されていたら、一番上と同じ数字の自然札が二枚必要なんだ。",
   "Use no more than three wild cards in a meld. To take a frozen discard pile, you need two natural cards matching the top discard.",
   "だいようふだはひとくみにさんまいまで。すてふだのやまがとうけつされていたら、いちばんうえとおなじすうじのしぜんふだがにまいひつようなんだ。"
  ],
  "trivia": [
   "ウルグアイのモンテビデオで生まれたとされるゲームだよ。数年で南米から各地へ広まっていったんだ。",
   "Canasta is believed to have originated in Montevideo, Uruguay, and spread from South America to other parts of the world within a few years.",
   "ウルグアイのモンテビデオでうまれたとされるゲームだよ。すうねんでなんべいからかくちへひろまっていったんだ。"
  ],
  "diagram": {
   "label": [
    "七枚の混合カナスタ",
    "A seven-card mixed canasta",
    "ななまいのこんごうカナスタ"
   ],
   "rows": [
    {
     "label": [
      "自然札：9の組",
      "Natural cards: nines",
      "しぜんふだ、きゅうのくみ"
     ],
     "cards": [
      "S9",
      "H9",
      "D9",
      "C9"
     ]
    },
    {
     "label": [
      "同じ組に足す代用札",
      "Wild cards added to the same meld",
      "おなじくみにたすだいようふだ"
     ],
     "cards": [
      "S2",
      "H2",
      "JK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "図の四枚の9と三枚の代用札を同じ組にすると？",
    "What do the four nines and three wild cards form together?",
    "ずのよんまいのきゅうとさんまいのだいようふだをおなじくみにすると？"
   ],
   "options": [
    [
     "混合カナスタ",
     "A mixed canasta",
     "こんごうカナスタ"
    ],
    [
     "まだ六枚の組",
     "Only a six-card meld",
     "まだろくまいのくみ"
    ],
    [
     "同じマークの連番",
     "A same-suit sequence",
     "おなじマークのれんばん"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！ 自然札四枚と代用札三枚で七枚だね。",
    "Correct! Four natural cards and three wild cards make seven.",
    "せいかい！しぜんふだよんまいとだいようふださんまいでななまいだね。"
   ],
   "retry": [
    "代用札は三枚まで使えるよ。合わせて何枚かな？",
    "Up to three wild cards are allowed. How many cards are there altogether?",
    "だいようふだはさんまいまでつかえるよ。あわせてなんまいかな？"
   ]
  }
 },
 "cuarenta": {
  "sources": [
   {
    "label": "Pagat — Cuarenta（ルール・エクアドル）",
    "url": "https://www.pagat.com/fishing/cuarenta.html"
   }
  ],
  "intro": [
   "クアレンタは場の札を数字の一致や足し算で取っていくゲームだよ。エースは1として使うことができるんだ。",
   "Cuarenta is a capture game using matching ranks and addition. Aces can be used as ones.",
   "クアレンタはばのふだをすうじのいっちやたしざんでとっていくゲームだよ。エースはいちとしてつかうことができるんだ。"
  ],
  "goal": [
   "8、9、10を抜いた40枚で対戦するよ。札取りや同じ数字の宣言などで点を集め、40点を先に取ろう。",
   "Play with 40 cards, removing eights, nines and tens. Earn points through captures and rank declarations, and race to 40 points.",
   "はち、きゅう、じゅうをぬいたよんじゅうまいでたいせんするよ。ふだとりやおなじすうじのせんげんなどでてんをあつめ、よんじゅってんをさきにとろう。"
  ],
  "turn": [
   "五枚ずつ配られた手札から一枚を出そう。同じ数字か合計が同じ札を取り、そこから続く数字の札も取るんだ。",
   "Play one card from your five-card hand. Capture a matching rank or cards whose sum equals it, then capture the consecutive higher ranks too.",
   "ごまいずつくばられたてふだからいちまいをだそう。おなじすうじかごうけいがおなじふだをとり、そこからつづくすうじのふだもとるんだ。"
  ],
  "example": [
   "場に2、3、6、7があるとき、5を出すと2と3を足して取れるね。そこから続く6、7も一緒に取れるよ。",
   "With twos, threes, sixes and sevens on the table, play a five to capture the two and three by addition, and the following six and seven too.",
   "ばにに、さん、ろく、なながあるとき、ごをだすとにとさんをたしてとれるね。そこからつづくろく、ななもいっしょにとれるよ。"
  ],
  "tip": [
   "相手が直前に出した札を同じ数字で取ると二点。点が38未満なら、場を空っぽにしても二点が入るんだ。",
   "Matching and capturing the opponent's immediately preceding card earns two points. Clearing the table earns two more if your score is below 38.",
   "あいてがちょくぜんにだしたふだをおなじすうじでとるとにてん。てんがさんじゅうはちみまんなら、ばをからっぽにしてもにてんがはいるんだ。"
  ],
  "trivia": [
   "エクアドルで親しまれているんだ。クアレンタはスペイン語で40。使う札の枚数も目標の点数も同じだね。",
   "Cuarenta is popular in Ecuador. Its name means forty in Spanish, matching both the size of the pack and the target score.",
   "エクアドルでしたしまれているんだ。クアレンタはスペインごでよんじゅう。つかうふだのまいすうももくひょうのてんすうもおなじだね。"
  ],
  "diagram": {
   "label": [
    "足し算から続けて札取り",
    "Capture by addition and consecutive ranks",
    "たしざんからつづけてふだとり"
   ],
   "rows": [
    {
     "label": [
      "出す札",
      "Card to play",
      "だすふだ"
     ],
     "cards": [
      "S5"
     ]
    },
    {
     "label": [
      "場の札",
      "Table cards",
      "ばのふだ"
     ],
     "cards": [
      "H2",
      "C3",
      "D6",
      "S7"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "5を出して2と3を取ったら、一緒に取れるのは？",
    "After playing the five to capture the two and three, which other cards are captured?",
    "ごをだしてにとさんをとったら、いっしょにとれるのは？"
   ],
   "options": [
    [
     "ほかは取れない",
     "No other cards",
     "ほかはとれない"
    ],
    [
     "6と7",
     "Six and seven",
     "ろくとなな"
    ],
    [
     "6だけ",
     "Only six",
     "ろくだけ"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ 5から連続する6と7も取れるよ。",
    "Correct! Six and seven follow the five consecutively.",
    "せいかい！ごかられんぞくするろくとななもとれるよ。"
   ],
   "retry": [
    "足し算の5から、一つずつ数字を大きくして考えよう。",
    "Start at the sum of five and count upward one rank at a time.",
    "たしざんのごから、ひとつずつすうじをおおきくしてかんがえよう。"
   ]
  }
 },
 "ginrummy": {
  "sources": [
   {
    "label": "Pagat — Gin Rummy（ルール・歴史）",
    "url": "https://www.pagat.com/rummy/ginrummy.html"
   }
  ],
  "intro": [
   "ジンラミーは二人で遊ぶラミーだよ。十枚の手札を同じ数字の組や連番にまとめ、余った札を少なくするんだ。",
   "Gin Rummy is a two-player rummy game. Organize your ten cards into rank groups and runs, leaving as little deadwood as possible.",
   "ジンラミーはふたりであそぶラミーだよ。じゅうまいのてふだをおなじすうじのくみやれんばんにまとめ、あまったふだをすくなくするんだ。"
  ],
  "goal": [
   "余った札の点数を十点以下にできたら勝負を宣言できるよ。何回か対戦し、100点を先に集めよう。",
   "You may knock when your deadwood is worth ten points or less. Play several hands and race to 100 points.",
   "あまったふだのてんすうをじゅってんいかにできたらしょうぶをせんげんできるよ。なんかいたいせんし、ひゃくてんをさきにあつめよう。"
  ],
  "turn": [
   "山札か一番上の捨札から一枚引き、いらない札を一枚捨てよう。今取った捨札をすぐ返すことはできないよ。",
   "Draw one card from the stock or top discard, then discard an unwanted card. You cannot immediately discard the card you just took from the discard pile.",
   "やまふだかいちばんうえのすてふだからいちまいひき、いらないふだをいちまいすてよう。いまとったすてふだをすぐかえすことはできないよ。"
  ],
  "example": [
   "三つの三枚組ができたね。引いて一枚捨てた後、余ったのが4だけなら残りは四点で、ノックできるよ。",
   "You have three melds of three cards. If after drawing and discarding your only deadwood is a four, you have four deadwood points and may knock.",
   "みっつのさんまいぐみができたね。ひいていちまいすてたあと、あまったのがよんだけならのこりはよんてんで、ノックできるよ。"
  ],
  "tip": [
   "ノックしても相手の残り点が同じか少なければ、逆に相手の得点になるよ。残りをゼロにするジンを狙おう。",
   "Knocking can give the opponent the points if their remaining deadwood is equal to or lower than yours. Aim for gin, with zero deadwood.",
   "ノックしてもあいてののこりてんがおなじかすくなければ、ぎゃくにあいてのとくてんになるよ。のこりをゼロにするジンをねらおう。"
  ],
  "trivia": [
   "二十世紀初めにアメリカで考案されたとされるゲームだよ。組を作る速さと、勝負を決める時機が大切だね。",
   "The game is believed to have been devised in America early in the twentieth century. Both speed and timing your knock matter.",
   "にじゅっせいきはじめにアメリカでこうあんされたとされるゲームだよ。くみをつくるはやさと、しょうぶをきめるじきがたいせつだね。"
  ],
  "diagram": {
   "label": [
    "捨てた後の十枚",
    "Ten cards after discarding",
    "すてたあとのじゅうまい"
   ],
   "rows": [
    {
     "label": [
      "クラブの連番",
      "Club run",
      "クラブのれんばん"
     ],
     "cards": [
      "C3",
      "C4",
      "C5"
     ]
    },
    {
     "label": [
      "8の組",
      "Set of eights",
      "はちのくみ"
     ],
     "cards": [
      "S8",
      "H8",
      "D8"
     ]
    },
    {
     "label": [
      "ハートの連番",
      "Heart run",
      "ハートのれんばん"
     ],
     "cards": [
      "H10",
      "HJ",
      "HQ"
     ]
    },
    {
     "label": [
      "残り札",
      "Deadwood",
      "のこりふだ"
     ],
     "cards": [
      "D4"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "残り札が4点。この手札でノックできる？",
    "With four deadwood points, can you knock?",
    "のこりふだがよんてん。このてふだでノックできる？"
   ],
   "options": [
    [
     "できない。十点が必要",
     "No; exactly ten is required",
     "できない。じゅってんがひつよう"
    ],
    [
     "できる",
     "Yes",
     "できる"
    ],
    [
     "ジンになっている",
     "It is already gin",
     "ジンになっている"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ 四点は十点以下だからノックできるね。",
    "Correct! Four is no more than ten, so you can knock.",
    "せいかい！よんてんはじゅってんいかだからノックできるね。"
   ],
   "retry": [
    "ノックは十点以下、ジンはゼロ点が条件だよ。",
    "Knocking requires at most ten deadwood points; gin requires zero.",
    "ノックはじゅってんいか、ジンはゼロてんがじょうけんだよ。"
   ]
  }
 },
 "cribbage": {
  "sources": [
   {
    "label": "Pagat — Six-card Cribbage（ルール・歴史）",
    "url": "https://www.pagat.com/adders/crib6.html"
   }
  ],
  "intro": [
   "クリベッジは足し算をしながら札を出し、後から手札の組でも点を数える二人用のゲームなんだ。",
   "Cribbage is a two-player game in which you score during card play by adding values, then score combinations in your hand.",
   "クリベッジはたしざんをしながらふだをだし、あとからてふだのくみでもてんをかぞえるふたりようのゲームなんだ。"
  ],
  "goal": [
   "合計を15や31にしたり、同じ数字や連続する数字を作ったりして点を集めよう。121点を先に取ると勝ちだよ。",
   "Score by making totals of 15 or 31, pairs and runs. The first player to earn 121 points wins.",
   "ごうけいをじゅうごやさんじゅういちにしたり、おなじすうじやれんぞくするすうじをつくったりしててんをあつめよう。ひゃくにじゅういってんをさきにとるとかちだよ。"
  ],
  "turn": [
   "六枚から二枚を選んで親の別手札に入れ、残り四枚で交互に札を出そう。合計が31を超える札は出せないよ。",
   "Choose two of your six cards for the dealer's extra hand, then take turns playing from your remaining four. You cannot play a card that makes the total exceed 31.",
   "ろくまいからにまいをえらんでおやのべつてふだにいれ、のこりよんまいでこうごにふだをだそう。ごうけいがさんじゅういちをこえるふだはだせないよ。"
  ],
  "example": [
   "4と6が出ている場に5を出すと、合計15で二点。最後の三枚が連続した数字なので、さらに三点だね。",
   "Play a five after a four and a six. The total of 15 scores two points, and the last three cards form a run for three more.",
   "よんとろくがでているばにごをだすと、ごうけいじゅうごでにてん。さいごのさんまいがれんぞくしたすうじなので、さらにさんてんだね。"
  ],
  "tip": [
   "札を全部出したら、めくった共通の札を加えて手札を数えるよ。親は別手札も得点にできるから考えて渡そう。",
   "After playing all the cards, count your hand with the shared starter. The dealer also scores the extra hand, so choose your discards carefully.",
   "ふだをぜんぶだしたら、めくったきょうつうのふだをくわえててふだをかぞえるよ。おやはべつてふだもとくてんにできるからかんがえてわたそう。"
  ],
  "trivia": [
   "イギリスで生まれた長い歴史を持つゲームで、点を専用の穴あき盤に記録する遊び方でも知られているよ。",
   "Cribbage has a long history in Britain and is also known for keeping score on a special pegged board.",
   "イギリスでうまれたながいれきしをもつゲームで、てんをせんようのあなあきばんにきろくするあそびかたでもしられているよ。"
  ],
  "diagram": {
   "label": [
    "15の得点と三枚の連番",
    "Scoring fifteen and a three-card run",
    "じゅうごのとくてんとさんまいのれんばん"
   ],
   "rows": [
    {
     "label": [
      "出ている札",
      "Cards already played",
      "でているふだ"
     ],
     "cards": [
      "D4",
      "H6"
     ]
    },
    {
     "label": [
      "次に出す札",
      "Next card",
      "つぎにだすふだ"
     ],
     "cards": [
      "C5"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "図の5を出すと、全部で何点になる？",
    "How many points do you score by playing the five shown?",
    "ずのごをだすと、ぜんぶでなんてんになる？"
   ],
   "options": [
    [
     "2点",
     "2 points",
     "にてん"
    ],
    [
     "3点",
     "3 points",
     "さんてん"
    ],
    [
     "5点",
     "5 points",
     "ごてん"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！ 合計15で二点、連番で三点、合わせて五点。",
    "Correct! Two for fifteen and three for the run make five points.",
    "せいかい！ごうけいじゅうごでにてん、れんばんでさんてん、あわせてごてん。"
   ],
   "retry": [
    "15の二点に、三枚連番の三点を足してね。",
    "Add the two points for fifteen and three points for the run.",
    "じゅうごのにてんに、さんまいれんばんのさんてんをたしてね。"
   ]
  }
 },
 "scopone": {
  "sources": [
   {
    "label": "Pagat — Scopone（ルール・イタリア）",
    "url": "https://www.pagat.com/fishing/scopone.html"
   }
  ],
  "intro": [
   "スコポーネはイタリアの札取りゲーム。四人で向かい合う二人が仲間になり、場の札を計算して取るんだ。",
   "Scopone is an Italian capture game. Four players form opposite partnerships and capture table cards using matching values and addition.",
   "スコポーネはイタリアのふだとりゲーム。よにんでむかいあうふたりがなかまになり、ばのふだをけいさんしてとるんだ。"
  ],
  "goal": [
   "8、9、10を除いた40枚を使うよ。仲間と札を集めて、11点以上で相手チームより多く得点しよう。",
   "Use a 40-card pack without eights, nines or tens. Collect cards with your partner and aim to reach at least 11 points while leading the other team.",
   "はち、きゅう、じゅうをのぞいたよんじゅうまいをつかうよ。なかまとふだをあつめて、じゅういってんいじょうであいてチームよりおおくとくてんしよう。"
  ],
  "turn": [
   "手札から一枚ずつ出そう。場に同じ値の札があれば一枚取るよ。なければ足して同じ値になる札を取れるんだ。",
   "Play one card at a time. If a card of matching value is on the table, take one such card. Otherwise you may capture cards whose sum matches.",
   "てふだからいちまいずつだそう。ばにおなじあたいのふだがあればいちまいとるよ。なければたしておなじあたいになるふだをとれるんだ。"
  ],
  "example": [
   "場に4と二枚の2があるね。4を出すなら、2を二枚取るよりも同じ4を取ることが優先されるよ。",
   "There is a four and two twos on the table. When you play a four, capturing the matching four takes priority over capturing the two twos.",
   "ばによんとにまいのにがあるね。よんをだすなら、にをにまいとるよりもおなじよんをとることがゆうせんされるよ。"
  ],
  "tip": [
   "ダイヤの7は単独で一点の価値があるよ。最後の手番以外で場の札を全部取るスコパも、一点になるんだ。",
   "The seven of diamonds is worth a point of its own. A scopa, clearing all table cards except on the last play, also earns one point.",
   "ダイヤのななはたんどくでいってんのかちがあるよ。さいごのてばんいがいでばのふだをぜんぶとるスコパも、いってんになるんだ。"
  ],
  "trivia": [
   "スコパと同じ仲間のイタリアの伝統ゲームだよ。スコポーネでは仲間と協力して札を計画的に取るのが大切だね。",
   "Scopone is a traditional Italian game related to Scopa. Working with your partner to plan captures is especially important.",
   "スコパとおなじなかまのイタリアのでんとうゲームだよ。スコポーネではなかまときょうりょくしてふだをけいかくてきにとるのがたいせつだね。"
  ],
  "diagram": {
   "label": [
    "同じ値の札を優先",
    "Capture a matching value first",
    "おなじあたいのふだをゆうせん"
   ],
   "rows": [
    {
     "label": [
      "出す札",
      "Card to play",
      "だすふだ"
     ],
     "cards": [
      "S4"
     ]
    },
    {
     "label": [
      "場の札",
      "Table cards",
      "ばのふだ"
     ],
     "cards": [
      "D4",
      "C2",
      "S2",
      "H7"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "4を出したとき、どの札を取るのが正しい？",
    "Which card or cards should you capture when playing the four?",
    "よんをだしたとき、どのふだをとるのがただしい？"
   ],
   "options": [
    [
     "ダイヤの4",
     "Four of diamonds",
     "ダイヤのよん"
    ],
    [
     "2を二枚",
     "Both twos",
     "にをにまい"
    ],
    [
     "4と2を二枚",
     "The four and both twos",
     "よんとにをにまい"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！ 同じ値の4があるから、その札を取るよ。",
    "Correct! The matching four must be captured first.",
    "せいかい！おなじあたいのよんがあるから、そのふだをとるよ。"
   ],
   "retry": [
    "足し算で取るのは、同じ値の札がないときだよ。",
    "You use addition only when there is no matching-value card.",
    "たしざんでとるのは、おなじあたいのふだがないときだよ。"
   ]
  }
 },
 "golf": {
  "sources": [
   {
    "label": "Pagat — Golf（Six-card Golf・ルールと地域）",
    "url": "https://www.pagat.com/draw/golf.html"
   }
  ],
  "intro": [
   "ゴルフは六枚の札を上下二段に並べ、点数を少なくするゲームだよ。札を取り替えて有利な配置を作ろう。",
   "In six-card Golf, arrange six cards in two rows and aim for a low score. Replace cards to build a favorable layout.",
   "ゴルフはろくまいのふだをじょうげにだんにならべ、てんすうをすくなくするゲームだよ。ふだをとりかえてゆうりなはいちをつくろう。"
  ],
  "goal": [
   "上下に同じ数字をそろえるとその列はゼロ点だよ。九回の勝負を終えたとき、合計点が一番少ない人が勝ちなんだ。",
   "Two matching ranks in a vertical column make that column worth zero. After nine holes, the lowest total score wins.",
   "じょうげにおなじすうじをそろえるとそのれつはゼロてんだよ。きゅうかいのしょうぶをおえたとき、ごうけいてんがいちばんすくないひとがかちなんだ。"
  ],
  "turn": [
   "最初に二枚を表にしよう。山札か捨札から一枚引いて配置を交換するよ。山札からなら交換せず捨てることもできるんだ。",
   "Start by turning two cards face up. Draw from the stock or discard pile and replace a card in your layout. A stock draw may instead be discarded.",
   "さいしょににまいをおもてにしよう。やまふだかすてふだからいちまいひいてはいちをこうかんするよ。やまふだからならこうかんせずすてることもできるんだ。"
  ],
  "example": [
   "図の左は9同士でゼロ、中央はキングとエースで一点、右は2とキングでマイナス二点。合計はどうなるかな？",
   "In the diagram, the matching nines score zero, the king and ace score one, and the two and king score minus two. What is the total?",
   "ずのひだりはきゅうどうしでゼロ、ちゅうおうはキングとエースでいってん、みぎはにとキングでマイナスにてん。ごうけいはどうなるかな？"
  ],
  "tip": [
   "2は一枚でマイナス二点、キングはゼロ点だよ。2を上下にそろえるとゼロになってしまう点に注意しよう。",
   "A two is worth minus two and a king is worth zero. Be careful: putting two twos in the same column cancels them to zero.",
   "にはいちまいでマイナスにてん、キングはゼロてんだよ。にをじょうげにそろえるとゼロになってしまうてんにちゅういしよう。"
  ],
  "trivia": [
   "北米やイギリスで親しまれているよ。少ない点を目指すスポーツのゴルフにちなみ、一回をホールと考えるんだ。",
   "Golf is widely played in North America and Britain. Each deal is a hole, inspired by the sport’s low-score objective.",
   "ほくべいや イギリスで したしまれているよ。すくない てんを めざす スポーツの ゴルフに ちなみ、いっかいを ホールと かんがえるんだ。"
  ],
  "diagram": {
   "label": [
    "三列の合計点",
    "Total score of three columns",
    "さんれつのごうけいてん"
   ],
   "rows": [
    {
     "label": [
      "上の段",
      "Top row",
      "うえのだん"
     ],
     "cards": [
      "S9",
      "HK",
      "C2"
     ]
    },
    {
     "label": [
      "下の段",
      "Bottom row",
      "したのだん"
     ],
     "cards": [
      "D9",
      "HA",
      "CK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "図の六枚を得点すると、合計は何点？",
    "What is the total score of the six cards shown?",
    "ずのろくまいをとくてんすると、ごうけいはなんてん？"
   ],
   "options": [
    [
     "0点",
     "0 points",
     "ゼロてん"
    ],
    [
     "17点",
     "17 points",
     "じゅうななてん"
    ],
    [
     "マイナス1点",
     "Minus 1 point",
     "マイナスいってん"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！ ゼロと一とマイナス二を足して、マイナス一点。",
    "Correct! Zero plus one minus two equals minus one.",
    "せいかい！ゼロといちとマイナスにをたして、マイナスいってん。"
   ],
   "retry": [
    "左の9同士はゼロ点になるよ。列ごとに足してみよう。",
    "The matching nines in the left column score zero. Add each column separately.",
    "ひだりのきゅうどうしはゼロてんになるよ。れつごとにたしてみよう。"
   ]
  }
 },
 "pitch": {
  "sources": [
   {
    "label": "ゲームファーム：ピッチ",
    "url": "https://gamefarm.jp/rule/pitch.html"
   },
   {
    "label": "Pagat: Pitch / Setback",
    "url": "https://www.pagat.com/allfours/pitch.html"
   }
  ],
  "intro": [
   "今日はピッチ！ 札を取る勝負だけど、取る価値がある札はどれだろう？",
   "Today it’s Pitch! We’ll win tricks, but which cards are worth collecting?",
   "きょうは ピッチ！ ふだを とる しょうぶだけど、とる かちが ある ふだは どれだろう？"
  ],
  "goal": [
   "六枚ずつ配る個人戦よ。切札の最高・最低・ジャックと、カードの価値の合計で点を競い、先に十一点を目指すの。",
   "It’s an individual game with six cards each. Score for high, low, jack and total card value; aim for eleven points first.",
   "ろくまいずつ くばる こじんせんよ。きりふだの さいこう、さいてい、ジャックと、カードの かちの ごうけいで てんを きそい、さきに じゅういってんを めざすの。"
  ],
  "turn": [
   "まず一〜四点を宣言。最高宣言の人が最初に出したマークが切札だ。宣言した点に届かないと減点になるよ。",
   "Bid one to four points. The highest bidder’s first card sets trump; failing the bid costs those points.",
   "まず いちから よんてんを せんげん。さいこうせんげんの ひとが さいしょに だした マークが きりふだだ。せんげんした てんに とどかないと げんてんに なるよ。"
  ],
  "example": [
   "切札はハート。相手がクラブの十を出したね。クラブを持っていても、この卓では切札のハートの二を出して上回れるよ。",
   "Hearts are trump. The opponent leads the ten of clubs. Even if you hold a club, the two of hearts may trump it at this table.",
   "きりふだは ハート。あいてが クラブの じゅうを だしたね。クラブを もっていても、この たくでは きりふだの ハートの にを だして うわまわれるよ。"
  ],
  "tip": [
   "カードの価値は十が十、エースが四、キング三、クイーン二、ジャック一。最多の人がその項目の一点を得るよ。",
   "Card values are ten for a ten, four for an ace, three for a king, two for a queen, one for a jack. The largest total scores that one point.",
   "カードの かちは じゅうが じゅう、エースが よん、キング さん、クイーン に、ジャック いち。さいたの ひとが その こうもくの いってんを えるよ。"
  ],
  "trivia": [
   "ピッチは北米で広がった競りのあるゲーム。古い英国のオール・フォーズをもとに、地域ごとに多彩な型が発達したんだって。",
   "Pitch developed in North America from the older English game All Fours; many local variations grew around bidding.",
   "ピッチは ほくべいで ひろがった せりの ある ゲーム。ふるい えいこくの オール・フォーズを もとに、ちいきごとに たさいな かたが はったつしたんだって。"
  ],
  "diagram": {
   "label": [
    "切札：ハート",
    "Trump: hearts",
    "きりふだ、ハート"
   ],
   "rows": [
    {
     "label": [
      "最初の札",
      "Lead",
      "さいしょの ふだ"
     ],
     "cards": [
      "C10"
     ]
    },
    {
     "label": [
      "あなたの札",
      "Your cards",
      "あなたの ふだ"
     ],
     "cards": [
      "C9",
      "H2",
      "D7"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "クラブの十に勝てる札は？",
    "Which card beats the ten of clubs?",
    "クラブの じゅうに かてる ふだは？"
   ],
   "options": [
    [
     "クラブの9",
     "Nine of clubs",
     "クラブの きゅう"
    ],
    [
     "ハートの2",
     "Two of hearts",
     "ハートの に"
    ],
    [
     "ダイヤの7",
     "Seven of diamonds",
     "ダイヤの なな"
    ]
   ],
   "correct": 1,
   "success": [
    "その通り！ 切札は数字が小さくてもこのクラブに勝つよ。",
    "Exactly! Even a low trump beats that club.",
    "そのとおり！ きりふだは すうじが ちいさくても この クラブに かつよ。"
   ],
   "retry": [
    "切札のマークを思い出して、もう一度選んでみよう。",
    "Remember the trump suit and try again.",
    "きりふだの マークを おもいだして、もういちど えらんでみよう。"
   ]
  }
 },
 "heart2": {
  "sources": [
   {
    "label": "ゲームファーム：ハート",
    "url": "https://gamefarm.jp/rule/heart2.html"
   },
   {
    "label": "Pagat: Hearts",
    "url": "https://www.pagat.com/reverse/hearts.html"
   }
  ],
  "intro": [
   "ハートは大切にしたくなる名前だね。でもこのゲーム、ハートの札はなるべく取らないんだ！",
   "Hearts sounds sweet, but in this game we usually avoid collecting heart cards!",
   "ハートは たいせつに したくなる なまえだね。でも この ゲーム、ハートの ふだは なるべく とらないんだ！"
  ],
  "goal": [
   "四人で罰点の少なさを競うよ。ハート一枚は一点、スペードのクイーンだけは十三点。誰かが百点に達したら最少点の人が勝ち。",
   "Four players try to keep penalties low. Each heart is one point and the queen of spades is thirteen. When someone reaches 100, the lowest score wins.",
   "よにんで ばってんの すくなさを きそうよ。ハート いちまいは いってん、スペードの クイーンだけは じゅうさんてん。だれかが ひゃくてんに たっしたら さいしょうてんの ひとが かち。"
  ],
  "turn": [
   "三枚交換は左、右、向かい、交換なしの順。クラブの二が最初だよ。同じマークを持つならそのマークを出すんだ。",
   "Pass three cards left, right, across, then keep. The two of clubs leads first, and you must follow the led suit if you can.",
   "さんまいこうかんは ひだり、みぎ、むかい、こうかんなしの じゅん。クラブの にが さいしょだよ。おなじ マークを もつなら その マークを だすんだ。"
  ],
  "example": [
   "この取り札にはハートが二枚とスペードのクイーン。罰点は合計十五点になるね。普通のダイヤは零点よ。",
   "These captured cards contain two hearts and the queen of spades: fifteen penalties. The diamond is worth zero.",
   "この とりふだには ハートが にまいと スペードの クイーン。ばってんは ごうけい じゅうごてんに なるね。ふつうの ダイヤは れいてんよ。"
  ],
  "tip": [
   "ハートは場に出てから最初に出せるよ。手札がハートだけなら例外。全二十六罰点を全部取ると、自分の点が二十六点下がるんだ。",
   "You can lead hearts after a heart has appeared, or when only hearts remain. Capture all 26 penalties and your own total drops by 26.",
   "ハートは ばに でてから さいしょに だせるよ。てふだが ハートだけなら れいがい。ぜん にじゅうろく ばってんを ぜんぶ とると、じぶんの てんが にじゅうろくてん さがるんだ。"
  ],
  "trivia": [
   "アメリカ式ハートはオーストラリアでは別の名前で親しまれるそうよ。この卓では最初の取り札にも罰点札を出せる点が特色ね。",
   "American Hearts is known by another name in Australia. This table has its own detail: penalty cards are allowed on the opening trick.",
   "アメリカしき ハートは オーストラリアでは べつの なまえで したしまれるそうよ。この たくでは さいしょの とりふだにも ばってんふだを だせる てんが とくしょくね。"
  ],
  "diagram": {
   "label": [
    "取ってしまった札",
    "Captured cards",
    "とってしまった ふだ"
   ],
   "rows": [
    {
     "label": [
      "罰点を計算",
      "Count penalties",
      "ばってんを けいさん"
     ],
     "cards": [
      "H7",
      "H3",
      "SQ",
      "DK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この4枚の罰点はいくつ？",
    "How many penalty points are in these four cards?",
    "この よんまいの ばってんは いくつ？"
   ],
   "options": [
    [
     "2点",
     "2 points",
     "にてん"
    ],
    [
     "13点",
     "13 points",
     "じゅうさんてん"
    ],
    [
     "15点",
     "15 points",
     "じゅうごてん"
    ]
   ],
   "correct": 2,
   "success": [
    "正解！ ハートの二点にクイーンの十三点を足したね。",
    "Correct! Add two heart points to the queen’s thirteen.",
    "せいかい！ ハートの にてんに クイーンの じゅうさんてんを たしたね。"
   ],
   "retry": [
    "ハートは一枚一点、スペードのクイーンは十三点だよ。",
    "Each heart is one; the queen of spades is thirteen.",
    "ハートは いちまい いってん、スペードの クイーンは じゅうさんてんだよ。"
   ]
  }
 },
 "spar": {
  "sources": [
   {
    "label": "ゲームファーム：スパー",
    "url": "https://gamefarm.jp/rule/spar.html"
   },
   {
    "label": "Pagat: Spar / Sipa",
    "url": "https://www.pagat.com/last/spar.html"
   },
   {
    "label": "Pagat: Card games in Ghana",
    "url": "https://www.pagat.com/national/ghana.html"
   }
  ],
  "intro": [
   "スパーは最後の一手が主役！ 最初にたくさん勝っても、最後を取れないと点にならないんだ。",
   "In Spar the final trick is the star! Winning lots early means little unless you win the last one.",
   "スパーは さいごの いってが しゅやく！ さいしょに たくさん かっても、さいごを とれないと てんに ならないんだ。"
  ],
  "goal": [
   "二から五を抜いた三十六枚から、一人七枚ずつ。切札はなく、最後の取り札を勝った人だけが得点するの。",
   "Deal seven each from 36 cards, with ranks two through five removed. There is no trump; only the last-trick winner scores.",
   "にから ごを ぬいた さんじゅうろくまいから、ひとり ななまいずつ。きりふだは なく、さいごの とりふだを かった ひとだけが とくてんするの。"
  ],
  "turn": [
   "最初の人が出したマークを持っていれば合わせる。なければ別のマークでいいよ。同じマークの一番強い札が勝つんだ。",
   "Follow the lead suit if you can; otherwise play another suit. The strongest card of the led suit wins the trick.",
   "さいしょの ひとが だした マークを もっていれば あわせる。なければ べつの マークで いいよ。おなじ マークの いちばん つよい ふだが かつんだ。"
  ],
  "example": [
   "最後の一回ね。クラブの六に、ほかの人は別マークしか持っていない。エースが出てもクラブの六の勝ちよ！",
   "It’s the final trick. The others have no clubs left, so even an off-suit ace cannot beat the six of clubs!",
   "さいごの いっかいね。クラブの ろくに、ほかの ひとは べつマークしか もっていない。エースが でても クラブの ろくの かちよ！"
  ],
  "tip": [
   "最後に六で勝てば相手一人につき三点、七なら二点、それ以外なら一点。小さな札の出番を見つけるのが面白いね。",
   "Win the final trick with a six for three points per opponent, a seven for two, or another rank for one. Little cards get their moment!",
   "さいごに ろくで かてば あいて ひとりにつき さんてん、なななら にてん、それいがいなら いってん。ちいさな ふだの でばんを みつけるのが おもしろいね。"
  ],
  "trivia": [
   "ガーナで広く遊ばれるゲームよ。トーゴにもシパという似た種類があるそう。使う札の枚数には地域差があるのね。",
   "Spar is widely played in Ghana; a related game called Sipa is found in Togo. The pack can vary by location.",
   "ガーナで ひろく あそばれる ゲームよ。トーゴにも シパという にた しゅるいが あるそう。つかう ふだの まいすうには ちいきさが あるのね。"
  ],
  "diagram": {
   "label": [
    "最後の取り札・切札なし",
    "Last trick · no trump",
    "さいごの とりふだ、きりふだなし"
   ],
   "rows": [
    {
     "label": [
      "先に出した札",
      "Lead",
      "さきに だした ふだ"
     ],
     "cards": [
      "C6"
     ]
    },
    {
     "label": [
      "別のマークの札",
      "Off-suit cards",
      "べつの マークの ふだ"
     ],
     "cards": [
      "HA",
      "SK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "クラブの6で勝った人は相手一人ごとに何点？",
    "How many points per opponent for winning with the six?",
    "クラブの ろくで かった ひとは あいて ひとりごとに なんてん？"
   ],
   "options": [
    [
     "1点",
     "1 point",
     "いってん"
    ],
    [
     "2点",
     "2 points",
     "にてん"
    ],
    [
     "3点",
     "3 points",
     "さんてん"
    ]
   ],
   "correct": 2,
   "success": [
    "大正解！ 一番小さな六が、最後には大活躍ね。",
    "Exactly! The smallest rank shines in the final trick.",
    "だいせいかい！ いちばん ちいさな ろくが、さいごには だいかつやくね。"
   ],
   "retry": [
    "最後の六は特別に三点を取れるんだ。",
    "The winning six in the last trick has a special three-point value.",
    "さいごの ろくは とくべつに さんてんを とれるんだ。"
   ]
  }
 },
 "daihinmin": {
  "sources": [
   {
    "label": "ゲームファーム：大貧民・大富豪",
    "url": "https://gamefarm.jp/rule/daihinmin.html"
   },
   {
    "label": "Pagat: Dai Fugō / Dai Hinmin",
    "url": "https://www.pagat.com/climbing/daifugo.html"
   }
  ],
  "intro": [
   "大富豪は手札を早くなくすゲーム！ 一枚ずつ出すだけじゃなく、仲良しの数字をまとめて出せるよ。",
   "President is a race to empty your hand! You can play single cards or matching groups together.",
   "だいふごうは てふだを はやく なくす ゲーム！ いちまいずつ だすだけじゃなく、なかよしの すうじを まとめて だせるよ。"
  ],
  "goal": [
   "ジョーカー一枚を加えた五十三枚を使う基本卓よ。三が一番弱く、二の上がジョーカー。なくなった順に順位が決まるの。",
   "This basic table uses 53 cards including one joker. Three is lowest and the joker outranks two; finish order is your placement.",
   "ジョーカー いちまいを くわえた ごじゅうさんまいを つかう きほんたくよ。さんが いちばん よわく、にの うえが ジョーカー。なくなった じゅんに じゅんいが きまるの。"
  ],
  "turn": [
   "場に二枚あったら、同じ枚数の同じ数字セットをもっと強くして出すよ。同じマークの三枚以上の階段にも挑戦できる。",
   "Beat a pair with a higher pair of equal size. You can also play a same-suit run of at least three cards.",
   "ばに にまい あったら、おなじ まいすうの おなじ すうじセットを もっと つよくして だすよ。おなじ マークの さんまいいじょうの かいだんにも ちょうせん できる。"
  ],
  "example": [
   "場は七が二枚。あなたは八が二枚あるね。革命がまだないなら、八のペアで上回れるよ。",
   "The table has a pair of sevens. You hold a pair of eights, which can beat it before a revolution.",
   "ばは ななが にまい。あなたは はちが にまい あるね。かくめいが まだ ないなら、はちの ペアで うわまわれるよ。"
  ],
  "tip": [
   "連続して皆がパスすると場が流れるよ。同数字四枚では革命を選べるから、強さの順番が反対になることも！",
   "Consecutive passes clear the pile. Four equal ranks can trigger a revolution, reversing the rank order!",
   "れんぞくして みんなが パスすると ばが ながれるよ。おなじ すうじ よんまいでは かくめいを えらべるから、つよさの じゅんばんが はんたいに なることも！"
  ],
  "trivia": [
   "日本では一九八〇年代から九〇年代に広まり、多くのローカルルールが生まれたそう。地方の遊び方を聞くのも楽しいね。",
   "It spread across Japan in the 1980s and 1990s, with many local variations. Comparing house rules can be fun.",
   "にほんでは せんきゅうひゃくはちじゅうねんだいから きゅうじゅうねんだいに ひろまり、おおくの ローカルルールが うまれたそう。ちほうの あそびかたを きくのも たのしいね。"
  ],
  "diagram": {
   "label": [
    "革命なしのペア勝負",
    "Pairs · no revolution",
    "かくめいなしの ペアしょうぶ"
   ],
   "rows": [
    {
     "label": [
      "場にある七のペア",
      "Pair of sevens",
      "ばに ある ななの ペア"
     ],
     "cards": [
      "C7",
      "D7"
     ]
    },
    {
     "label": [
      "あなたの札",
      "Your cards",
      "あなたの ふだ"
     ],
     "cards": [
      "S8",
      "H8",
      "C4"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "七のペアに出せるのは？",
    "Which play can beat the pair of sevens?",
    "ななの ペアに だせるのは？"
   ],
   "options": [
    [
     "八のペア",
     "Pair of eights",
     "はちの ペア"
    ],
    [
     "八を一枚だけ",
     "One eight",
     "はちを いちまいだけ"
    ],
    [
     "四を一枚だけ",
     "One four",
     "よんを いちまいだけ"
    ]
   ],
   "correct": 0,
   "success": [
    "そう！ 強くするだけでなく、同じ種類と枚数に合わせよう。",
    "Yes! Match the shape and count as well as raising the rank.",
    "そう！ つよくするだけでなく、おなじ しゅるいと まいすうに あわせよう。"
   ],
   "retry": [
    "場が二枚なので、あなたもペアを探してね。",
    "The pile contains two cards, so look for a pair.",
    "ばが にまいなので、あなたも ペアを さがしてね。"
   ]
  }
 },
 "doudizhu": {
  "sources": [
   {
    "label": "ゲームファーム：闘地主",
    "url": "https://gamefarm.jp/rule/doudizhu.html"
   },
   {
    "label": "Pagat: Dou Dizhu",
    "url": "https://www.pagat.com/climbing/doudizhu.html"
   }
  ],
  "intro": [
   "闘地主は一人対みんなの勝負！ 地主と協力組に分かれて、手札を先になくすよ。",
   "In Dou Dizhu one player faces the others. The landlord and the team race to empty a hand.",
   "トウディージューは ひとり たい みんなの しょうぶ！ じぬしと きょうりょくぐみに わかれて、てふだを さきに なくすよ。"
  ],
  "goal": [
   "三人卓は一人十七枚と地主用三枚。四人卓は二組の札で一人二十五枚と地主用八枚。競りで地主が決まるの。",
   "At three seats, deal seventeen each plus three for the landlord. At four, use two packs: twenty-five each plus eight for the landlord. Bidding chooses the landlord.",
   "さんにんたくは ひとり じゅうななまいと じぬしよう さんまい。よにんたくは ふたくみの ふだで ひとり にじゅうごまいと じぬしよう はちまい。せりで じぬしが きまるの。"
  ],
  "turn": [
   "一枚なら一枚、ペアならペアなど同じ型と枚数で強くして出すよ。爆弾・ロケットと呼ばれる特別な役は例外だ。",
   "Beat a single with a higher single or a pair with a higher pair: match shape and size. Bombs and rockets are special exceptions.",
   "いちまいなら いちまい、ペアなら ペアなど おなじ かたと まいすうで つよくして だすよ。ばくだん、ロケットと よばれる とくべつな やくは れいがいだ。"
  ],
  "example": [
   "六のペアが出たら、七のペアを重ねられるね。ペアに八一枚は出せないよ。形と枚数を確認してみよう。",
   "A pair of sevens beats a pair of sixes. A single eight does not beat a pair. Check both shape and count.",
   "ろくの ペアが でたら、ななの ペアを かさねられるね。ペアに はち いちまいは だせないよ。かたちと まいすうを かくにん してみよう。"
  ],
  "tip": [
   "皆が連続してパスしたら、最後に出した人が新しく開始。協力組の誰か一人でも上がれば、組全員が勝つよ。",
   "After consecutive passes the last player leads again. If one player on the team goes out, the whole team wins.",
   "みんなが れんぞくして パスしたら、さいごに だした ひとが あたらしく かいし。きょうりょくぐみの だれか ひとりでも あがれば、くみ ぜんいんが かつよ。"
  ],
  "trivia": [
   "中国各地で広く親しまれているカードゲーム。三人と四人で特別な役や倍になる条件が少し違うのも興味深いね。",
   "This card game is popular across China. Three- and four-player versions differ in special combinations and scoring multipliers.",
   "ちゅうごく かくちで ひろく したしまれている カードゲーム。さんにんと よにんで とくべつな やくや ばいに なる じょうけんが すこし ちがうのも きょうみぶかいね。"
  ],
  "diagram": {
   "label": [
    "三人卓のペア例",
    "Example pair at three seats",
    "さんにんたくの ペアれい"
   ],
   "rows": [
    {
     "label": [
      "出されたペア",
      "Played pair",
      "だされた ペア"
     ],
     "cards": [
      "C6",
      "D6"
     ]
    },
    {
     "label": [
      "あなたの札",
      "Your cards",
      "あなたの ふだ"
     ],
     "cards": [
      "S7",
      "H7",
      "C8"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "同じ型で六のペアを上回るのは？",
    "Which play beats the sixes with the same shape?",
    "おなじ かたで ろくの ペアを うわまわるのは？"
   ],
   "options": [
    [
     "八を一枚",
     "A single eight",
     "はちを いちまい"
    ],
    [
     "七を二枚",
     "A pair of sevens",
     "ななを にまい"
    ]
   ],
   "correct": 1,
   "success": [
    "正解！ 七のペアなら型も枚数も合っているね。",
    "Correct! The sevens match the shape and number of cards.",
    "せいかい！ ななの ペアなら かたも まいすうも あっているね。"
   ],
   "retry": [
    "今回は特別な役ではなく、ペアを出そう。",
    "This time, use an ordinary pair rather than a special combination.",
    "こんかいは とくべつな やくではなく、ペアを だそう。"
   ]
  }
 },
 "newmarket": {
  "sources": [
   {
    "label": "ゲームファーム：ニューマーケット",
    "url": "https://gamefarm.jp/rule/newmarket.html"
   },
   {
    "label": "Pagat: Newmarket / Michigan",
    "url": "https://www.pagat.com/stops/michigan.html"
   }
  ],
  "intro": [
   "ニューマーケットでは数字を階段みたいにつなげるよ。次の札を持つ人は、席の順番を飛び越えて出番だ！",
   "In Newmarket we build a rising sequence. Whoever holds the next card plays, skipping the usual seating order!",
   "ニューマーケットでは すうじを かいだんみたいに つなげるよ。つぎの ふだを もつ ひとは、せきの じゅんばんを とびこえて でばんだ！"
  ],
  "goal": [
   "英国式の卓よ。賞点の目印を四つ置き、手札を早くなくすことと賞点札を出すことを目指すの。点は対戦専用よ。",
   "This is the British version. Four marked cards collect points, and the first empty hand scores too. All points are match-only.",
   "えいこくしきの たくよ。しょうてんの めじるしを よっつ おき、てふだを はやく なくすことと しょうてんふだを だすことを めざすの。てんは たいせんせんようよ。"
  ],
  "turn": [
   "伏せた使わない手札も一組あるよ。最初は好きなマークの自分の最小札。次は同じマークで一つ大きい札を持つ人だ。",
   "One extra hand stays unused and hidden. Start with your lowest card of any suit; the player holding the next higher card of that suit must play.",
   "ふせた つかわない てふだも ひとくみ あるよ。さいしょは すきな マークの じぶんの さいしょうふだ。つぎは おなじ マークで ひとつ おおきい ふだを もつ ひとだ。"
  ],
  "example": [
   "ハートの五が出たね。次にハートの六を持つ人が出すよ。あなたのハートの七は、その六が出るまで待つの。",
   "The five of hearts is down. Whoever holds the six of hearts plays now. Your seven must wait for that six.",
   "ハートの ごが でたね。つぎに ハートの ろくを もつ ひとが だすよ。あなたの ハートの ななは、その ろくが でるまで まつの。"
  ],
  "tip": [
   "エースか次の札がなければ停止。最後に出した人がまた始められるよ。賞点はハートのエースなど四つで、未獲得なら持越し。",
   "An ace or a missing next card stops the run. Its last player leads again. The four marked cards include the heart ace; unclaimed points carry over.",
   "エースか つぎの ふだが なければ ていし。さいごに だした ひとが また はじめられるよ。しょうてんは ハートの エースなど よっつで、みかくとくなら もちこし。"
  ],
  "trivia": [
   "英国でニューマーケット、米国ではミシガンなどとも呼ばれる仲間のゲーム。伏せ札が連続を止める仕組みが特徴だね。",
   "In Britain it is called Newmarket and in the US a closely related game is Michigan. The spare hidden hand creates stops in a sequence.",
   "えいこくで ニューマーケット、べいこくでは ミシガンなどとも よばれる なかまの ゲーム。ふせふだが れんぞくを とめる しくみが とくちょうだね。"
  ],
  "diagram": {
   "label": [
    "ハートの階段",
    "Hearts sequence",
    "ハートの かいだん"
   ],
   "rows": [
    {
     "label": [
      "場の最後",
      "Last card",
      "ばの さいご"
     ],
     "cards": [
      "H5"
     ]
    },
    {
     "label": [
      "別の人",
      "Another player",
      "べつの ひと"
     ],
     "cards": [
      "H6"
     ]
    },
    {
     "label": [
      "あなた",
      "You",
      "あなた"
     ],
     "cards": [
      "H7",
      "C3"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "ハートの5の直後はどの札？",
    "Which card follows the five of hearts?",
    "ハートの ごの ちょくごは どの ふだ？"
   ],
   "options": [
    [
     "ハートの7",
     "Seven of hearts",
     "ハートの なな"
    ],
    [
     "クラブの3",
     "Three of clubs",
     "クラブの さん"
    ],
    [
     "ハートの6",
     "Six of hearts",
     "ハートの ろく"
    ]
   ],
   "correct": 2,
   "success": [
    "そう！ 同じマークで一つ上だから六だね。",
    "Yes! Six is one rank higher in the same suit.",
    "そう！ おなじ マークで ひとつ うえだから ろくだね。"
   ],
   "retry": [
    "途中の数字を飛ばさずに、次の札を待とう。",
    "Don’t skip ranks: wait for the next card.",
    "とちゅうの すうじを とばさずに、つぎの ふだを まとう。"
   ]
  }
 },
 "poker": {
  "sources": [
   {
    "label": "ゲームファーム：ポーカー",
    "url": "https://gamefarm.jp/rule/poker.html"
   },
   {
    "label": "Pagat: Five Card Draw",
    "url": "https://www.pagat.com/poker/variants/5draw.html"
   },
   {
    "label": "David Parlett: History of Poker",
    "url": "https://www.pagat.com/poker/history.html"
   },
   {
    "label": "Pagat – Poker (history and geographic spread)",
    "url": "https://www.pagat.com/poker/"
   }
  ],
  "intro": [
   "五枚ドローポーカーでは、五枚で作る役を比べるんだ。カードの組合せを覚えて、図で確かめよう！",
   "Five-card draw compares combinations of five cards. Let’s learn the ranks with a diagram!",
   "ごまい ドローポーカーでは、ごまいで つくる やくを くらべるんだ。カードの くみあわせを おぼえて、ずで たしかめよう！"
  ],
  "goal": [
   "この卓では全員が一回親になり、対戦内の仮想点で順位を決めるよ。お金を払ったり、買ったり換金したりする機能はないの。",
   "In this table each player deals once and the match’s virtual points determine placement. There is no real money, purchase or cash-out.",
   "この たくでは ぜんいんが いっかい おやになり、たいせんないの かそうてんで じゅんいを きめるよ。おかねを はらったり、かったり かんきんしたりする きのうは ないの。"
  ],
  "turn": [
   "各自五枚を受け取る。点の確認をしてから、続ける人は零から三枚交換できるよ。もう一度確認して最後に役を比べるんだ。",
   "Each player gets five cards. After the first point round, remaining players may exchange zero to three. After the second round, compare hands.",
   "かくじ ごまいを うけとる。てんの かくにんを してから、つづける ひとは れいから さんまい こうかんできるよ。もういちど かくにんして さいごに やくを くらべるんだ。"
  ],
  "example": [
   "左はエース二枚とキング二枚。右はクイーン二枚だけ。左はツーペア、右はワンペアだから左の方が強いね。",
   "Left has two aces and two kings. Right has only two queens. Two Pair beats One Pair, so the left hand is stronger.",
   "ひだりは エース にまいと キング にまい。みぎは クイーン にまいだけ。ひだりは ツーペア、みぎは ワンペアだから ひだりの ほうが つよいね。"
  ],
  "tip": [
   "同じ役なら、その役の数字や残った札を比べる。全部同じ強さなら点を分け合うよ。五枚すべてが比較の材料なんだ。",
   "Equal hand types compare component ranks and remaining cards. Exact ties split the points. All five cards can matter.",
   "おなじ やくなら、その やくの すうじや のこった ふだを くらべる。ぜんぶ おなじ つよさなら てんを わけあうよ。ごまい すべてが ひかくの ざいりょうなんだ。"
  ],
  "trivia": [
   "アメリカから世界に広がったポーカーの中でも、五枚ドローは昔から知られた形式なんだ。この卓は遊びの点数だけで競うよ。",
   "Poker spread from America around the world, and five-card draw is a long-established form. This table uses only game points.",
   "アメリカから せかいに ひろがった ポーカーの なかでも、ごまいドローは むかしから しられた けいしきなんだ。この たくは あそびの てんすうだけで きそうよ。"
  ],
  "diagram": {
   "label": [
    "五枚の役比べ（仮想点）",
    "Compare five-card hands · virtual points",
    "ごまいの やくくらべ、かそうてん"
   ],
   "rows": [
    {
     "label": [
      "左の五枚",
      "Left hand",
      "ひだりの ごまい"
     ],
     "cards": [
      "CA",
      "DA",
      "HK",
      "SK",
      "C4"
     ]
    },
    {
     "label": [
      "右の五枚",
      "Right hand",
      "みぎの ごまい"
     ],
     "cards": [
      "CQ",
      "HQ",
      "S8",
      "D5",
      "H2"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "どちらの役が強い？",
    "Which hand is stronger?",
    "どちらの やくが つよい？"
   ],
   "options": [
    [
     "左のツーペア",
     "Left: Two Pair",
     "ひだりの ツーペア"
    ],
    [
     "右のワンペア",
     "Right: One Pair",
     "みぎの ワンペア"
    ]
   ],
   "correct": 0,
   "success": [
    "そう！ 同じ数字の組が二つあるツーペアの勝ちだよ。",
    "Yes! Two Pair has two groups of matching ranks.",
    "そう！ おなじ すうじの くみが ふたつ ある ツーペアの かちだよ。"
   ],
   "retry": [
    "同じ数字が何組あるか数えてみよう。",
    "Count the groups of matching ranks.",
    "おなじ すうじが なんくみ あるか かぞえてみよう。"
   ]
  }
 },
 "pontoon": {
  "sources": [
   {
    "label": "ゲームファーム：ポントゥーン",
    "url": "https://gamefarm.jp/rule/pontoon.html"
   },
   {
    "label": "Pagat: Pontoon",
    "url": "https://www.pagat.com/banking/pontoon.html"
   }
  ],
  "intro": [
   "ポントゥーンは足し算のカードゲーム。二十一を超えないように札の点を合計するよ。",
   "Pontoon is a card addition game: add card values without exceeding twenty-one.",
   "ポントゥーンは たしざんの カードゲーム。にじゅういちを こえないように ふだの てんを ごうけいするよ。"
  ],
  "goal": [
   "エースは一か十一。ジャック、クイーン、キングは十よ。親と比べて勝敗を決める、対戦内の仮想点だけのゲームなの。",
   "An ace counts as one or eleven; jacks, queens and kings count as ten. Compare with the dealer using match-only virtual points.",
   "エースは いちか じゅういち。ジャック、クイーン、キングは じゅうよ。おやと くらべて しょうはいを きめる、たいせんないの かそうてんだけの ゲームなの。"
  ],
  "turn": [
   "最初の札を見て一点から三点を選び、次の札も受け取る。仮想点を増やして裏札を受けるか、そのまま表札を引くよ。",
   "After viewing the first card, choose one to three game points and receive another card. You can take a hidden card by increasing the game points, or draw a face-up card without changing them.",
   "さいしょの ふだを みて いってんから さんてんを えらび、つぎの ふだも うけとる。かそうてんを ふやして うらふだを うけるか、そのまま おもてふだを ひくよ。"
  ],
  "example": [
   "十と六を持っていると合計十六。この卓では十六以上なら止めることができるね。二十一を越えないことが大事よ。",
   "A ten plus a six totals sixteen. At this table you may stop at sixteen or more. Staying at or below twenty-one matters.",
   "じゅうと ろくを もっていると ごうけい じゅうろく。この たくでは じゅうろく いじょうなら とめることが できるね。にじゅういちを こえないことが だいじよ。"
  ],
  "tip": [
   "最初の二枚がエースと十点札ならポントゥーン。親は十七以上で止まり、同点なら親が勝つよ。この卓には五枚役はないんだ。",
   "An ace and a ten-value card as the first two make Pontoon. Dealer stops at seventeen or more and wins ties. This table has no five-card trick.",
   "さいしょの にまいが エースと じゅってんふだなら ポントゥーン。おやは じゅうなな いじょうで とまり、どうてんなら おやが かつよ。この たくには ごまいやくは ないんだ。"
  ],
  "trivia": [
   "英国の二十一の仲間で、フランス語の二十一を意味する言葉に由来するといわれるよ。地域で止められる点が違うのね。",
   "It is a British relative of Twenty-One, with a name derived from the French term for twenty-one. Minimum stopping totals vary by version.",
   "えいこくの にじゅういちの なかまで、フランスごの にじゅういちを いみする ことばに ゆらいすると いわれるよ。ちいきで とめられる てんが ちがうのね。"
  ],
  "diagram": {
   "label": [
    "この手の合計",
    "Total of this hand",
    "この ての ごうけい"
   ],
   "rows": [
    {
     "label": [
      "あなたの手札",
      "Your hand",
      "あなたの てふだ"
     ],
     "cards": [
      "S10",
      "H6"
     ]
    },
    {
     "label": [
      "親の伏せ札",
      "Dealer’s hidden hand",
      "おやの ふせふだ"
     ],
     "cards": [
      "BACK",
      "BACK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この合計16なら止められる？",
    "Can you stop at this total of 16?",
    "この ごうけい じゅうろくなら とめられる？"
   ],
   "options": [
    [
     "はい",
     "Yes",
     "はい"
    ],
    [
     "いいえ",
     "No",
     "いいえ"
    ]
   ],
   "correct": 0,
   "success": [
    "正解！ この卓の停止条件は十六以上だね。",
    "Correct! The minimum to stop here is sixteen.",
    "せいかい！ この たくの ていしじょうけんは じゅうろく いじょうだね。"
   ],
   "retry": [
    "十足す六は十六。止められる最低点に届いているよ。",
    "Ten plus six is sixteen, the minimum stopping value here.",
    "じゅう たす ろくは じゅうろく。とめられる さいていてんに とどいているよ。"
   ]
  }
 },
 "speculation": {
  "sources": [
   {
    "label": "ゲームファーム：スペキュレーション",
    "url": "https://gamefarm.jp/rule/speculation.html"
   },
   {
    "label": "David Parlett: Speculation",
    "url": "https://parlettgames.uk/histocs/speculat.html"
   },
   {
    "label": "University of the South: Austen and Speculation",
    "url": "https://new.sewanee.edu/programs-of-study/english/news-events/learn-speculation-jane-austen-s-favorite-card-game/"
   }
  ],
  "intro": [
   "スペキュレーションは、まだ見えない伏せ札が主役。表向きの札をめくるたび、いちばん強い人が変わるかも！",
   "Hidden cards are the stars in Speculation. Each reveal might change who holds the highest card!",
   "スペキュレーションは、まだ みえない ふせふだが しゅやく。おもてむきの ふだを めくるたび、いちばん つよい ひとが かわるかも！"
  ],
  "goal": [
   "この卓はなかよし村方式で、皆が三十の仮想点から始めるよ。最後の最高札の持主が集まった点を取り、合計を競うの。",
   "This table uses the Nakayoshi version, starting each player with thirty virtual points. The highest final card’s owner collects the accumulated points.",
   "この たくは なかよしむら ほうしきで、みんなが さんじゅうの かそうてんから はじめるよ。さいごの さいこうふだの もちぬしが あつまった てんを とり、ごうけいを きそうの。"
  ],
  "turn": [
   "伏せ札三枚は持主にも見えない。親は一枚公開。今の最高札を持つ人以外が順番に一枚をめくるよ。",
   "Even the owner cannot see the three hidden cards. The dealer has one exposed card. Everyone except the current leader reveals in turn.",
   "ふせふだ さんまいは もちぬしにも みえない。おやは いちまい こうかい。いまの さいこうふだを もつ ひと いがいが じゅんばんに いちまいを めくるよ。"
  ],
  "example": [
   "この卓ではエースが最強。同じ数字ならスペード、ハート、ダイヤ、クラブの順よ。だからハートのキングはダイヤのキングより強いね。",
   "Ace is highest here. With equal ranks, suits go spades, hearts, diamonds, clubs. The heart king beats the diamond king.",
   "この たくでは エースが さいきょう。おなじ すうじなら スペード、ハート、ダイヤ、クラブの じゅんよ。だから ハートの キングは ダイヤの キングより つよいね。"
  ],
  "tip": [
   "新しい最高札は持ち続けるか、対戦内の点で譲る選択があるよ。スペードのエースが確定すれば、その人が集まった点を取るんだ。",
   "A new highest card may be kept or exchanged for match points. A confirmed ace of spades awards the accumulated points to its owner.",
   "あたらしい さいこうふだは もちつづけるか、たいせんないの てんで ゆずる せんたくが あるよ。スペードの エースが かくていすれば、その ひとが あつまった てんを とるんだ。"
  ],
  "trivia": [
   "昔の英国のゲームで、小説『マンスフィールド・パーク』にも登場するのよ。今の卓はその時代の切札方式とは違う型ね。",
   "An old British game that appears in Mansfield Park. This table uses a variant rather than that period’s trump-suit rules.",
   "むかしの えいこくの ゲームで、しょうせつ マンスフィールド・パーク にも とうじょうするのよ。いまの たくは その じだいの きりふだほうしきとは ちがう かたね。"
  ],
  "diagram": {
   "label": [
    "同じ位の札を比較",
    "Compare equal ranks",
    "おなじ くらいの ふだを ひかく"
   ],
   "rows": [
    {
     "label": [
      "いま表向き",
      "Now face-up",
      "いま おもてむき"
     ],
     "cards": [
      "DK"
     ]
    },
    {
     "label": [
      "新しく出た札",
      "Newly revealed",
      "あたらしく でた ふだ"
     ],
     "cards": [
      "HK"
     ]
    },
    {
     "label": [
      "まだ見えない札",
      "Still hidden",
      "まだ みえない ふだ"
     ],
     "cards": [
      "BACK",
      "BACK"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "この卓の同位比較で強いキングは？",
    "Which king is higher under this variant’s suit ranking?",
    "この たくの どういひかくで つよい キングは？"
   ],
   "options": [
    [
     "ダイヤのキング",
     "King of diamonds",
     "ダイヤの キング"
    ],
    [
     "ハートのキング",
     "King of hearts",
     "ハートの キング"
    ]
   ],
   "correct": 1,
   "success": [
    "その通り！ この卓の同じ数字ではハートがダイヤより上よ。",
    "Yes! At this table hearts rank above diamonds when ranks are equal.",
    "そのとおり！ この たくの おなじ すうじでは ハートが ダイヤより うえよ。"
   ],
   "retry": [
    "スペード、ハート、ダイヤ、クラブの順を思い出してね。",
    "Recall the order: spades, hearts, diamonds, clubs.",
    "スペード、ハート、ダイヤ、クラブの じゅんを おもいだしてね。"
   ]
  }
 },
 "eleusis": {
  "sources": [
   {
    "label": "ゲームファーム：エリウシス",
    "url": "https://gamefarm.jp/rule/eleusis.html"
   },
   {
    "label": "Pagat: Eleusis",
    "url": "https://www.pagat.com/eights/eleusis.html"
   },
   {
    "label": "Gathering 4 Gardner: Robert Abbott",
    "url": "https://www.gathering4gardner.org/remembering-robert-abbott/"
   }
  ],
  "intro": [
   "エリウシスはルールそのものを推理するゲーム！ 最初は正しい出し方が分からないんだ。探偵の気分だね。",
   "Eleusis is a mystery about the rule itself! At first we don't know what counts as a legal play.",
   "エリウシスは ルールそのものを すいりする ゲーム！ さいしょは ただしい だしかたが わからないんだ。たんていの きぶんだね。"
  ],
  "goal": [
   "親は秘密の規則を一つ選び、他の人は十二枚で開始。合っていれば正解の列、違えば不正解の列。手札を減らしていくの。",
   "The dealer chooses a hidden rule; the others start with twelve cards. Accepted plays join the main line; rejected plays go in the incorrect line. Aim to empty your hand.",
   "おやは ひみつの きそくを ひとつ えらび、ほかの ひとは じゅうにまいで かいし。あっていれば せいかいの れつ、ちがえば ふせいかいの れつ。てふだを へらしていくの。"
  ],
  "turn": [
   "順番に一から四枚を選んで実験するよ。全部正しければ列に追加。どれか違えばその組を不正解に置き、出した枚数の二倍を補充する。",
   "On your turn, experiment with one to four chosen cards. If all fit, append them; otherwise reject the group and draw twice the number played.",
   "じゅんばんに いちから よんまいを えらんで じっけんするよ。ぜんぶ ただしければ れつに ついか。どれか ちがえば その くみを ふせいかいに おき、だした まいすうの にばいを ほじゅうする。"
  ],
  "example": [
   "ここでは赤、黒、赤が正解の列。赤と黒を交互に出す仮説を立てるなら、次に試すのは黒ね。",
   "Here red, black, red are accepted. If we hypothesize alternating colors, the next experiment should be black.",
   "ここでは あか、くろ、あかが せいかいの れつ。あかと くろを こうごに だす かせつを たてるなら、つぎに ためすのは くろね。"
  ],
  "tip": [
   "規則が見えた人は条件を満たすと予言者になれるよ。他の実験を判定して、誤ると役が解除される。結果を観察するのが大事だね。",
   "Eligible players who think they know the rule may become Prophet and judge experiments. A wrong judgment removes the role. Observe the results carefully.",
   "きそくが みえた ひとは じょうけんを みたすと よげんしゃに なれるよ。ほかの じっけんを はんていして、あやまると やくが かいじょされる。けっかを かんさつするのが だいじだね。"
  ],
  "trivia": [
   "米国のゲーム作家ロバート・アボットが一九五六年に考案したよ。仮説と実験で考える科学の方法に似ているね。",
   "American designer Robert Abbott invented it in 1956. It resembles science: form a hypothesis and test it by experiment.",
   "べいこくの ゲームさっか ロバート・アボットが せんきゅうひゃくごじゅうろくねんに こうあんしたよ。かせつと じっけんで かんがえる かがくの ほうほうに にているね。"
  ],
  "diagram": {
   "label": [
    "実験例：色が交互という仮説",
    "Experiment: hypothesize alternating colors",
    "じっけんれい、いろが こうごという かせつ"
   ],
   "rows": [
    {
     "label": [
      "正解の列",
      "Accepted line",
      "せいかいの れつ"
     ],
     "cards": [
      "H5",
      "S7",
      "D2"
     ]
    },
    {
     "label": [
      "次の候補",
      "Possible next cards",
      "つぎの こうほ"
     ],
     "cards": [
      "S9",
      "H3"
     ]
    }
   ]
  },
  "quiz": {
   "prompt": [
    "赤黒交互という仮説なら次の候補は？",
    "Under the alternating-color hypothesis, which card fits next?",
    "あかくろ こうごという かせつなら つぎの こうほは？"
   ],
   "options": [
    [
     "黒いスペードの9",
     "Black nine of spades",
     "くろい スペードの きゅう"
    ],
    [
     "赤いハートの3",
     "Red three of hearts",
     "あかい ハートの さん"
    ]
   ],
   "correct": 0,
   "success": [
    "いい予想！ 赤の次には黒。実際の卓では親の判定で仮説を確かめよう。",
    "Good hypothesis! Black follows red. In a real match, use the dealer’s ruling to test it.",
    "いい よそう！ あかの つぎには くろ。じっさいの たくでは おやの はんていで かせつを たしかめよう。"
   ],
   "retry": [
    "最後は赤だったね。交互なら次の色はどちらかな。",
    "The last accepted card was red. Which color comes next if alternating?",
    "さいごは あかだったね。こうごなら つぎの いろは どちらかな。"
   ]
  }
 }
};
