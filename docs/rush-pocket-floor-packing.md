# Pocket ラッシュ連作：ワックス床と楽器ケース

ラッシュのGAKURO POCKETカタログに含まれる作品の作者説明から、ルール上の着想だけを得た。新作品は短編と図鑑の連作で同じ判定を使用し、それぞれ第1面がRushに入る代表シーン。原作のROM、実装、画面、章、文章、イラスト、音やブランドは含めない。

- **ワックス便の足あと**（`lab/pocket-wax-tracks`） — [Pawn Path 作者の説明](https://github.com/franalvarez21/PawnPath#blocks)、カタログ `Puzzle/PawnPath.hex`。1回・2回・永続の床を確認し、オリジナルの整理ロボットと札拾いに再構成。一度使うと壊れる床は離れた瞬間に消え、＋の補修所は隣接の床だけを一度直す。長方形・十字・外周の構造や補修の組み合わせが異なる6面。
- **楽器ケースのしごと**（`music/pocket-orchestra-case`） — [ObonoのArduboy作品一覧](https://github.com/obono/ArduboyWorks#products)の重なりなし配置、同作者の[別形式版の操作説明](https://www.lexaloffle.com/bbs/?tid=3255)の回転を確認。楽器固定用のクッションの形と箱をすべて新規に用意し、回転・置き場の表示・◇固定ピン・最後の部品の取り外しをひとつの盤で行う。原作の10片、盤面、反転は使わない。6種類の箱を収録。

登録用の公開窓口は `POCKET_FLOOR_PACKING_ROUNDS`、`POCKET_FLOOR_PACKING_CAMPAIGNS`。元の章・問題・設定は変更しない。画面の3×3操作はタッチでも矢印→A/Zでも利用でき、記号と数字を使うため色だけで表示の意味を伝えない。

`node scripts/test-rush-pocket-floor-packing.mjs` は、24の完全入力クリア、64のRush開始局面、床の崩落と隣接補修、枠・ピン・重なりの判定、持ち上げ、図鑑の遭遇条件を確認する。画面の統合確認・実機の指の届き方はこの候補の外。
