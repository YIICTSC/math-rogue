// Individual card copy, checked against seeded engine tests. Never used for
// targeting or resolution. Cards not yet reviewed keep the generated wording.
export const PLACEMENT_TCG_REVIEWED_RULES: Readonly<Partial<Record<string, { jp: string; en: string }>>> = {
  MTCG_ELEMENTARY_HERO_CARETAKER: {
    jp: '速攻。自分のターン終了時：左端の味方ユニットの体力を2回復し、このユニットにシールド1を付ける（各ターン1回）。',
    en: 'Rush. At the end of your turn, restore 2 Health to your leftmost unit and give this unit 1 Shield (once per turn).',
  },
  MTCG_MAGIC_HERO_SHIZUKU_BEFORE: {
    jp: '配置時：同じレーンの敵ユニットに1ダメージ。固有効果：自分のライフが半分以下なら、敵ユニット全体を気絶させる。自分の場にユニットの空きレーンがあれば、敵サポートすべての耐久を1減らす（固有効果はこのユニットにつき1戦1回）。',
    en: 'Deploy: Deal 1 damage to the enemy unit here. Unique: If your Life is half or lower, stun all enemy units. If you have an empty unit lane, reduce every enemy Support’s Durability by 1 (unique effect once per battle for this unit).',
  },
  MTCG_MAGIC_HERO_AKARI_AFTER: {
    jp: '配置時：このユニット以外の左端の味方の体力を2回復。ほかに味方ユニットがいなければ、自身の体力を2回復。中央レーンに配置した場合は、敵ユニット全体を気絶させる（このユニットにつき1戦1回）。',
    en: 'Deploy: Restore 2 Health to the leftmost other allied unit. If there are no other allied units, restore 2 Health to this unit. If you deploy this unit in the center lane, stun all enemy units (once per battle for this unit).',
  },
  MTCG_HIGH_SCHOOL_HERO_CARETAKER: {
    jp: '配置時：同じレーンの敵ユニットに1ダメージ。自分のターン終了時：左端の味方ユニットの体力を1回復。自分のSPが相手より多ければ、カードを1枚引く（各ターン1回）。',
    en: 'Deploy: Deal 1 damage to the enemy unit here. At the end of your turn, restore 1 Health to your leftmost allied unit. If you have more SP than your opponent, draw 1 card (once per turn).',
  },
  MTCG_MAGIC_HERO_SHIZUKU_AFTER: {
    jp: '速攻。敵ユニットへの攻撃時：このユニットが奇数ターンに一度でも敵ユニットを攻撃したなら、その攻撃を含め、以後このユニットが敵ユニットを攻撃するたびに味方ユニット全体にシールド1を付ける。',
    en: 'Rush. Once this unit has attacked an enemy unit on an odd-numbered turn, give all allied units 1 Shield every time it attacks an enemy unit, including that first attack.',
  },
  MTCG_MAGIC_HERO_HIYORI_BEFORE: {
    jp: '自分のターン終了時：自身の体力を1回復。固有効果：自分の場にユニットの空きレーンがあれば、味方ユニット全体の体力と最大体力を1ターンの間+1する。左端の敵サポートの耐久を2減らす（固有効果は各ターン1回）。',
    en: 'At the end of your turn, restore 1 Health to this unit. Unique: If you have an empty unit lane, give all allied units +1 current and maximum Health for 1 turn. Reduce the leftmost enemy Support’s Durability by 2 (unique effect once per turn).',
  },
  MTCG_EVENT_KOKUGO_RODOKU: {
    jp: '選んだ敵ユニット1体を気絶させる。固有効果：代わりに敵ユニット全体を気絶させる（同名カードを通じて1戦1回）。',
    en: 'Stun one enemy unit of your choice. Unique: Stun all enemy units instead (once per battle across copies of this event).',
  },
  MTCG_SUPPORT_KAGAMI_HOSHI: {
    jp: '同じレーンの味方ユニットの攻撃力+2。配置時：支払い後の自分のSPが相手より多ければ、左端の味方ユニットの攻撃力を1ターンの間+2する。中央に配置した場合は、左端の敵サポートの耐久を1減らす（固有効果はこのサポートにつき1戦1回）。',
    en: 'Your unit in this lane has +2 Attack. Deploy: If you have more SP than your opponent after paying, give your leftmost unit +2 Attack for 1 turn. If deployed in the center, reduce the leftmost enemy Support’s Durability by 1 (unique effect once per battle for this Support).',
  },
  MTCG_SUPPORT_EXPLOSIVE_PEPPER: {
    jp: '相手のターン：同じレーンの味方への最初のダメージを2減らし、このサポートの耐久を1減らす。シールドで防いだ一撃も数える。配置時：ユニットの空きレーンがあれば、左端の敵サポートの耐久を2減らす。支払い後の自分のSPが相手より多ければ、左端の味方ユニットにシールド1を付ける。',
    en: 'On the opponent’s turn, reduce the first damage to your unit in this lane by 2 and lose 1 Durability, even if Shield blocked the hit. Deploy: If you have an empty unit lane, reduce the leftmost enemy Support’s Durability by 2. If you have more SP than your opponent after paying, give your leftmost unit 1 Shield.',
  },
  MTCG_EVENT_SANSU_GEOMETRY: {
    jp: '選んだ味方ユニットの体力を3回復。固有効果：中央を選んだなら味方ユニット全体の体力を1回復。自分の場にユニットの空きレーンがあれば、左端の敵ユニットに1ダメージ（固有効果は同名カードを通じて1戦1回）。',
    en: 'Restore 3 Health to the allied unit you choose. Unique: If you choose the center lane, restore 1 Health to all allied units. If you have an empty unit lane, deal 1 damage to the leftmost enemy unit (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_RIKA_MICROSCOPE: {
    jp: '選んだ味方ユニットの体力を3回復。自分のライフが半分以下なら、さらに味方ユニット全体の体力を1回復（追加回復は同名カードを通じて1戦1回）。',
    en: 'Restore 3 Health to the allied unit you choose. If your Life is half or lower, also restore 1 Health to all allied units (extra effect once per battle across copies of this event).',
  },
  MTCG_EVENT_PE_VAULTING: {
    jp: '選んだ味方ユニットの体力を3回復。固有効果：中央を選んだなら味方ユニット全体の体力を1回復。敵ユニットがいるなら、左端の味方ユニットの体力をさらに1回復（固有効果は同名カードを通じて1戦1回）。',
    en: 'Restore 3 Health to the allied unit you choose. Unique: If you choose the center lane, restore 1 Health to all allied units. If an enemy unit is in play, also restore 1 Health to your leftmost allied unit (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_KOKUGO_KOTONOHA: {
    jp: 'カードを2枚引く。固有効果：敵ユニットがいれば、さらに1枚引く。支払い後の自分のSPが相手より多ければ、指定レーンの味方ユニットを隣の空きレーン（左優先）へ移し、攻撃可能にする（固有効果は同名カードを通じて1戦1回）。',
    en: 'Draw 2 cards. Unique: If any enemy unit is in play, draw 1 more card. If you have more SP than your opponent after paying, move the allied unit in the chosen lane to an adjacent empty unit lane (left first) and ready it (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_SANSU_LOGIC: {
    jp: 'SPを1回復。固有効果：中央レーンを指定したら、さらにSPを1回復。自分の場にユニットの空きレーンがあれば、左端の味方ユニットの体力を1回復（固有効果は同名カードを通じて1戦1回）。',
    en: 'Restore 1 SP. Unique: If you choose the center lane, restore 1 more SP. If you have an empty unit lane, restore 1 Health to the leftmost allied unit (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_SYAKAI_GEOGRAPHY: {
    jp: 'カードを2枚引く。固有効果：さらに1枚引く。指定レーンに味方ユニットがいれば、そのユニットにシールド1を付ける（固有効果は同名カードを通じて1戦1回）。',
    en: 'Draw 2 cards. Unique: Draw 1 more card. If an allied unit is in the chosen lane, give it 1 Shield (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_SYAKAI_VOTE: {
    jp: 'SPを1回復。固有効果：中央レーンを指定したら、さらにSPを1回復。自分の場にユニットの空きレーンがあれば、左端の敵ユニットに1ダメージ（固有効果は同名カードを通じて1戦1回）。',
    en: 'Restore 1 SP. Unique: If you choose the center lane, restore 1 more SP. If you have an empty unit lane, deal 1 damage to the leftmost enemy unit (unique effect once per battle across copies of this event).',
  },
  MTCG_EVENT_SANSU_DIVISION: {
    jp: '指定レーンのSP3以下の敵ユニットを、相手の手札に空きがあれば戻す。固有効果：中央指定で、このレーンの味方ユニットを隣の空きレーン（左優先）へ移して再行動状態にする（気絶はそのまま）（同名カードで最初の中央解決時。移動できなくても固有効果を消費）。',
    en: 'Return the enemy unit in the chosen lane to their hand if its cost is 3 SP or less and the hand has room. Unique: In the center lane, move your unit here to an adjacent empty unit lane (left first) and ready it without clearing Stun. Across copies, this is used on the first successful center-lane return, even if no unit can move.',
  },
  MTCG_EVENT_SANSU_GRID: {
    jp: '指定レーンのSP3以下の敵ユニットを、相手の手札に空きがあれば戻す。固有効果：指定レーンの味方ユニットを隣の空きレーン（左優先）へ移して再行動状態にする（気絶はそのまま）。場に味方ユニットがいれば、移動できなくてもカードを1枚引く（固有効果は同名カードを通じて1戦1回）。',
    en: 'Return the enemy unit in the chosen lane to their hand if its cost is 3 SP or less and the hand has room. Unique: Move your allied unit in the chosen lane to an adjacent empty unit lane (left first) and ready it without clearing Stun. Draw 1 card if you control a unit, whether or not it moved (unique effect once per battle across copies).',
  },
  MTCG_EVENT_SYAKAI_TRADE: {
    jp: '指定レーンのSP3以下の敵ユニットを、相手の手札に空きがあれば戻す。固有効果：指定レーンの味方ユニットを隣の空きレーン（左優先）へ移して再行動状態にする（気絶はそのまま）。場に味方ユニットがいれば、敵の全サポートの耐久を1減らす（固有効果は同名カードを通じて1戦1回）。',
    en: 'Return the enemy unit in the chosen lane to their hand if its cost is 3 SP or less and the hand has room. Unique: Move your allied unit in the chosen lane to an adjacent empty unit lane (left first) and ready it without clearing Stun. If you control a unit, reduce every enemy Support’s Durability by 1 (unique effect once per battle across copies).',
  },
  MTCG_EVENT_KOKUGO_SAKUBUN: {
    jp: '指定レーンのSP3以下の敵ユニットを、相手の手札に空きがあれば戻す。固有効果：戻したあとも敵ユニットがいるなら、指定レーンの味方を隣の空きレーン（左優先）へ移して再行動状態にする（気絶はそのまま）。支払い後の自分のSPが相手より多ければ、相手ライフを1減らし自分のライフを1回復する（固有効果は同名カードを通じて1戦1回）。',
    en: 'Return the enemy unit in the chosen lane to their hand if its cost is 3 SP or less and the hand has room. Unique: If an enemy unit remains after the return, move your unit in the chosen lane to an adjacent empty unit lane (left first) and ready it without clearing Stun. If you have more SP than your opponent after paying, drain 1 enemy Life and restore 1 of your Life (unique effect once per battle across copies).',
  },
  MTCG_EVENT_KOKUGO_TENREI: {
    jp: '選んだ敵ユニットに2ダメージ。固有効果：中央を選んだら、残っている敵ユニット全体に1ダメージ。自分の場にユニットの空きレーンがあれば、味方の左端のユニットの体力を1回復（固有効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. Unique: If you choose the center lane, deal 1 damage to all remaining enemy units. If you have an empty unit lane, restore 1 Health to the leftmost allied unit (unique effect once per battle across copies).',
  },
  MTCG_EVENT_SANSU_INFINITY: {
    jp: '選んだ敵ユニットに2ダメージ。そのあと敵ユニットが残っていれば、残っている敵ユニット全体に1ダメージ（追加効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. If an enemy unit remains after that damage, deal 1 damage to all remaining enemy units (extra effect once per battle across copies).',
  },
  MTCG_EVENT_SANSU_ABACUS_MASTER: {
    jp: '選んだ敵ユニットに2ダメージ。固有効果：自分の場にユニットの空きレーンがあれば、残っている左端の敵ユニットに1ダメージ。奇数ターンなら、SPを1回復（固有効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. Unique: If you have an empty unit lane, deal 1 damage to the leftmost remaining enemy unit. On odd-numbered turns, restore 1 SP (unique effect once per battle across copies).',
  },
  MTCG_EVENT_RIKA_EVOLUTION: {
    jp: '選んだ敵ユニットに2ダメージ。固有効果：中央を選んだら敵ユニット全体に1ダメージ。次に、自分の場にユニットの空きレーンがあれば、その時点で残っている左端の敵ユニットに1ダメージ（固有効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. Unique: If you choose the center lane, deal 1 damage to each enemy unit. Then, if you have an empty unit lane, deal 1 damage to the leftmost enemy unit still in play (unique effect once per battle across copies).',
  },
  MTCG_EVENT_SYAKAI_TEMPLE: {
    jp: '選んだ敵ユニットに2ダメージ。固有効果：自分の場にユニットの空きレーンがあれば、残っている左端の敵ユニットに1ダメージ。奇数ターンなら、相手のライフに1ダメージ（固有効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. Unique: If you have an empty unit lane, deal 1 damage to the leftmost remaining enemy unit. On odd-numbered turns, deal 1 damage to your opponent’s Life (unique effect once per battle across copies).',
  },
  MTCG_EVENT_PE_CHAMPION: {
    jp: '選んだ敵ユニットに2ダメージ。固有効果：自分の場にユニットの空きレーンがあれば、残っている左端の敵ユニットに1ダメージ。その後、残っている敵ユニット全体を気絶させる（固有効果は同名カードを通じて1戦1回）。',
    en: 'Deal 2 damage to the chosen enemy unit. Unique: If you have an empty unit lane, deal 1 damage to the leftmost remaining enemy unit. Then stun all remaining enemy units (unique effect once per battle across copies).',
  },
  MTCG_EVENT_KOKUGO_GOKO: {
    jp: '選んだ敵サポートの耐久を1減らす。固有効果：自分の場にユニットの空きレーンがあれば、左端に残っている敵サポートの耐久を1減らす。奇数ターンなら、相手のライフに1ダメージ（固有効果は同名カードを通じて1戦1回）。',
    en: 'Reduce the chosen enemy Support’s Durability by 1. Unique: If you have an empty unit lane, reduce the leftmost remaining enemy Support’s Durability by 1. On odd-numbered turns, deal 1 damage to your opponent’s Life (unique effect once per battle across copies).',
  },
  MTCG_SUPPORT_KASA_JIZO: {
    jp: "同じレーンの味方ユニットの最大体力+1。 固有効果：同じレーンの味方が退場した時：最初にライフが半分以下でこの条件を満たして以降、退場するたびに残っている味方全体の体力と最大体力を1ターンの間+1する。（このサポートにつき各ターン1回）。",
    en: "Your unit in this lane has +1 maximum Health. Unique — When your unit in this lane is defeated: Once this first happens at half Life or lower, on that and each later qualifying defeat, give all surviving allies +1 current and maximum Health for 1 turn. (once per turn for this Support).",
  },
  MTCG_SUPPORT_ISSUN_BOSHI: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果：同じレーンの味方が退場した時：左端に残っている味方の体力を2回復する。ライフが半分以下なら、その味方にシールド1を付ける。（このサポートにつき各ターン1回）。",
    en: "At the start of your turn, restore 2 Health to your unit in this lane. Unique — When your unit in this lane is defeated: Restore 2 Health to your leftmost surviving unit. If your Life is half or lower, also give that unit 1 Shield. (once per turn for this Support).",
  },
  MTCG_SUPPORT_TSURU_ONGAESHI: {
    jp: "相手の各ターン、同じレーンの味方が最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果：同じレーンの味方が退場した時：このサポートが残っていれば、自分のSPが相手より多い場合は左端の敵サポートの耐久を1減らす。ライフが半分以下なら、残っている味方全体にシールド1を付ける。（このサポートにつき各ターン1回）。",
    en: "On each opponent turn, reduce the first hit to your unit in this lane by 1 and lose 1 Durability. Unique — When your unit in this lane is defeated: If this Support survives, reduce the leftmost enemy Support’s Durability by 1 if you have more SP than your opponent. At half Life or lower, give all surviving allies 1 Shield. (once per turn for this Support).",
  },
  MTCG_SUPPORT_OMUSUBI_KORORIN: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果：同じレーンの味方が退場した時：最初にライフが半分以下でこの条件を満たして以降、退場するたびに基本効果の前にカードを追加で2枚引く。（このサポートにつき各ターン1回）。",
    en: "When your unit in this lane is defeated, draw 1 card and lose 1 Durability. Unique — When your unit in this lane is defeated: Once this first happens at half Life or lower, on that and each later qualifying defeat, draw 2 additional cards before the base effect. (once per turn for this Support).",
  },
  MTCG_SUPPORT_NEZUMI_NO_YOMEIRI: {
    jp: "同じレーンの味方ユニットの攻撃力+1。 固有効果：同じレーンの味方が退場した時：残っている味方全体の攻撃力を1ターンの間+1する。ライフが半分以下なら、左端に残っている味方にシールド1を付ける。（このサポートにつき各ターン1回）。",
    en: "Your unit in this lane has +1 Attack. Unique — When your unit in this lane is defeated: Give all surviving allies +1 Attack for 1 turn. At half Life or lower, give your leftmost surviving unit 1 Shield. (once per turn for this Support).",
  },
  MTCG_SUPPORT_SUNFLOWER: {
    jp: "同じレーンの味方ユニットの最大体力+2。 固有効果：同じレーンの味方が退場した時：自分のSPが相手より多ければ、残っている味方全体の体力と最大体力を1ターンの間+2する。ライフが半分以下なら、カードを1枚引く。（このサポートにつき各ターン1回）。",
    en: "Your unit in this lane has +2 maximum Health. Unique — When your unit in this lane is defeated: If you have more SP than your opponent, give all surviving allies +2 current and maximum Health for 1 turn. At half Life or lower, draw 1 card. (once per turn for this Support).",
  },
  MTCG_SUPPORT_CACTUS: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果：同じレーンの味方が退場した時：最初にライフが半分以下でこの条件を満たして以降、退場するたびに残っている味方全体の体力を1回復する。（このサポートにつき各ターン1回）。",
    en: "At the start of your turn, restore 1 Health to your unit in this lane. Unique — When your unit in this lane is defeated: Once this first happens at half Life or lower, on that and each later qualifying defeat, restore 1 Health to all surviving allies. (once per turn for this Support).",
  },
  MTCG_SUPPORT_ROSE: {
    jp: "相手の各ターン、同じレーンの味方が最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果：同じレーンの味方が退場した時：このサポートが残っていれば、残っている味方全体にシールド2を付ける。ライフが半分以下なら、左端の敵ユニットに1ダメージを与える。（このサポートにつき各ターン1回）。",
    en: "On each opponent turn, reduce the first hit to your unit in this lane by 2 and lose 1 Durability. Unique — When your unit in this lane is defeated: If this Support survives, give all surviving allies 2 Shield. At half Life or lower, deal 1 damage to the leftmost enemy unit. (once per turn for this Support).",
  },
  MTCG_SUPPORT_GIANT_VINE: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果：同じレーンの味方が退場した時：自分のSPが相手より多ければ、まずカードを1枚引く。ライフが半分以下なら、そのあと手札の末尾のカードを1枚捨てる。基本効果のドローは最後に行う。（このサポートにつき各ターン1回）。",
    en: "When your unit in this lane is defeated, draw 1 card and lose 1 Durability. Unique — When your unit in this lane is defeated: If you have more SP than your opponent, draw 1 card first. At half Life or lower, then discard the last card in your hand. Perform the base draw afterward. (once per turn for this Support).",
  },
  MTCG_SUPPORT_MANDRAKE_ROOT: {
    jp: "同じレーンの味方ユニットの攻撃力+2。 固有効果：同じレーンの味方が退場した時：最初にライフが半分以下でこの条件を満たして以降、退場するたびに残っている味方全体の攻撃力を1ターンの間+2する。（このサポートにつき各ターン1回）。",
    en: "Your unit in this lane has +2 Attack. Unique — When your unit in this lane is defeated: Once this first happens at half Life or lower, on that and each later qualifying defeat, give all surviving allies +2 Attack for 1 turn. (once per turn for this Support).",
  },
  MTCG_SUPPORT_PEA_SHOOTER: {
    jp: "同じレーンの味方ユニットの最大体力+1。 固有効果：同じレーンの味方が退場した時：残っている味方全体の体力と最大体力を1ターンの間+1する。ライフが半分以下なら、そのあと左端に残っている味方の体力を1回復する。（このサポートにつき各ターン1回）。",
    en: "Your unit in this lane has +1 maximum Health. Unique — When your unit in this lane is defeated: Give all surviving allies +1 current and maximum Health for 1 turn. At half Life or lower, then restore 1 Health to your leftmost surviving ally. (once per turn for this Support).",
  },
  MTCG_SUPPORT_RIPE_TOMATO: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果：同じレーンの味方が退場した時：自分のSPが相手より多ければ、残っている味方全体の体力を2回復する。ライフが半分以下なら、SPを1回復する。（このサポートにつき各ターン1回）。",
    en: "At the start of your turn, restore 2 Health to your unit in this lane. Unique — When your unit in this lane is defeated: If you have more SP than your opponent, restore 2 Health to all surviving allies. At half Life or lower, gain 1 SP. (once per turn for this Support).",
  },
  MTCG_EVENT_KOKUGO_KANJI_TEST: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：奇数ターンならSPを1回復する。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): On odd turns, gain 1 SP.",
  },
  MTCG_EVENT_KOKUGO_BUNPO: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：左端にいる敵ユニットに1ダメージを与える。敵がいない場合やシールドなどで体力にダメージが届かなかった場合は、発動回数を消費しない。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): Deal 1 damage to the leftmost enemy unit. This use is not spent if there is no enemy or if no damage reaches Health, such as when Shield absorbs it.",
  },
  MTCG_EVENT_SANSU_CHART: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：奇数ターンなら相手のライフを1減らす。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): On odd turns, reduce your opponent’s Life by 1.",
  },
  MTCG_EVENT_RIKA_PHOTOSYNTHESIS: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：移動したユニットを含む味方ユニット全体にシールド1を付ける。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): Give all allied units 1 Shield, including the unit that just moved.",
  },
  MTCG_EVENT_SYAKAI_LAW: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：奇数ターンなら敵ユニット全体を気絶させる。敵がいなければ発動回数を消費しない。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): On odd turns, stun all enemy units. If there are no enemies, this use is not spent.",
  },
  MTCG_EVENT_SYAKAI_NEWS: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：移動後、左端にいる味方ユニットの体力を1回復する。その味方が全快なら発動回数を消費しない。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): After the move, restore 1 Health to your leftmost allied unit. If that unit is already at full Health, this use is not spent.",
  },
  MTCG_EVENT_PE_MARATHON: {
    jp: "選んだ味方ユニットを空いている隣のレーンへ1回だけ移動する（左優先）。移動したユニットを再行動状態にするが、気絶は解除しない。 固有効果（同じ側の同名カードで1戦1回）：SPを1回復する。",
    en: "Move the chosen allied unit one lane into an adjacent empty lane (left first). Ready the moved unit without clearing Stun. Unique (once per battle across copies on your side): Gain 1 SP.",
  },
  MTCG_EVENT_KOKUGO_MANYO: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：敵ユニット全体を気絶させる。支払い後の自分のSPが相手より多ければ、手札の末尾を1枚捨てる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Stun all enemy units instead. Then discard the last card in your hand if you have more SP than your opponent after paying.",
  },
  MTCG_EVENT_SANSU_KUKU: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：左端の敵ユニットも気絶させる。選んだレーンに味方ユニットがいれば、そこにシールド1を付ける。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Also stun the leftmost enemy unit. If you have an allied unit in the chosen lane, give it 1 Shield.",
  },
  MTCG_EVENT_SANSU_UNIT: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：敵ユニット全体を気絶させる。中央レーンを選んだ場合は、手札の末尾も1枚捨てる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Stun all enemy units instead. If you chose the center lane, also discard the last card in your hand.",
  },
  MTCG_EVENT_RIKA_PLANETS: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：支払い後の自分のSPが相手より多ければ、選んだ1体ではなく敵ユニット全体を気絶させる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): If you have more SP than your opponent after paying, stun all enemy units instead of just the chosen one.",
  },
  MTCG_EVENT_RIKA_ANATOMY: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：左端の敵ユニットも気絶させる。味方ユニットが場に1体でもいれば、カードを1枚引く。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Also stun the leftmost enemy unit. If you have any allied unit in play, draw 1 card.",
  },
  MTCG_EVENT_SYAKAI_MARKET: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：敵ユニット全体を気絶させる。自分のライフが半分以下なら、手札の末尾を1枚捨てる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Stun all enemy units instead. If your Life is half or lower, discard the last card in your hand.",
  },
  MTCG_EVENT_SYAKAI_BANK: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの敵を選んだ場合は、選んだ1体ではなく敵ユニット全体を気絶させる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): If you chose an enemy in the center lane, stun all enemy units instead of just the chosen one.",
  },
  MTCG_EVENT_PE_TEAM: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：左端の敵ユニットも気絶させる。味方ユニットが場に1体でもいれば、敵サポートすべての耐久を1減らす。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Also stun the leftmost enemy unit. If you have any allied unit in play, reduce every enemy Support’s Durability by 1.",
  },
  MTCG_EVENT_PE_DANCE: {
    jp: "選んだレーンの敵ユニット1体を気絶させる。そのユニットは次の手番に攻撃できない。 固有効果（同じ側の同名カードで1戦1回）：敵ユニット全体を気絶させる。味方ユニットの空きレーンがあれば、手札の末尾を1枚捨てる。",
    en: "Stun the enemy unit in the chosen lane so it cannot attack on its next turn. Unique (once per battle across copies on your side): Stun all enemy units instead. If you have an empty allied unit lane, discard the last card in your hand.",
  },
  MTCG_EVENT_RIKA_ECLIPSE: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：選んだ味方を含む味方ユニット全体にシールド1を追加し、敵サポートすべての耐久を1減らす。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): Give all allied units, including the chosen unit, 1 extra Shield and reduce every enemy Support’s Durability by 1.",
  },
  MTCG_EVENT_SYAKAI_COIN_BAG: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：味方ユニット全体にシールド1を追加し、選んだ味方にはさらにシールド1を追加する（選んだ味方は合計5）。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): Give all allied units 1 extra Shield, then give the chosen unit 1 more Shield (5 total for that unit).",
  },
  MTCG_EVENT_PE_BASKET: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの味方を選んだ場合は、その味方を含む味方ユニット全体にシールド1を追加する。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): If you chose an ally in the center lane, give all allied units, including that unit, 1 extra Shield.",
  },
  MTCG_EVENT_KOKUGO_GOKAN: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：自分のライフが半分以下なら、今と次の自分の手番に、味方ユニット全体の攻撃力を+1する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): If your Life is half or lower, give all allies +1 Attack through your next turn.",
  },
  MTCG_EVENT_KOKUGO_RITOKU: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：今の自分の手番中、味方ユニット全体の攻撃力を+1し、敵サポートすべての耐久を1減らす。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): Give all allies +1 Attack for the rest of this turn and reduce each enemy Support’s Durability by 1.",
  },
  MTCG_EVENT_SANSU_COMPASS: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、今の自分の手番中、味方ユニット全体の攻撃力を+1する。支払い後の自分のSPが相手より多ければ、同じ期間さらに+1する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): If an enemy unit is in play, give all allies +1 Attack for the rest of this turn. If you have more SP than your opponent after paying, give them another +1 Attack for the same duration.",
  },
  MTCG_EVENT_SANSU_AREA: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：奇数ターンなら、今と次の自分の手番に、味方ユニット全体の攻撃力を+2する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): On odd turns, give all allies +2 Attack through your next turn.",
  },
  MTCG_EVENT_RIKA_MAGNET: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：今の自分の手番中、味方ユニット全体の攻撃力を+1する。選んだ味方にシールド1を付ける。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): Give all allies +1 Attack for the rest of this turn. Give the chosen ally 1 Shield.",
  },
  MTCG_EVENT_RIKA_GRAVITY: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、今の自分の手番中、味方ユニット全体の攻撃力を+2する。支払い後の自分のSPが相手より多ければ、相手ライフを1減らし、自分のライフを1回復する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): If an enemy unit is in play, give all allies +2 Attack for the rest of this turn. If you have more SP than your opponent after paying, reduce their Life by 1 and restore 1 of your Life.",
  },
  MTCG_EVENT_SYAKAI_COIN: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、今と次の自分の手番に、味方ユニット全体の攻撃力を+1する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): If an enemy unit is in play, give all allies +1 Attack through your next turn.",
  },
  MTCG_EVENT_SYAKAI_CASTLE: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：今の自分の手番中、味方ユニット全体の攻撃力を+1し、カードを1枚引く。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): Give all allies +1 Attack for the rest of this turn and draw 1 card.",
  },
  MTCG_EVENT_PE_SOCCER: {
    jp: "選んだ味方ユニットの攻撃力と最大体力を+2し、体力も2増やす。 固有効果（同じ側の同名カードで1戦1回）：支払い後の自分のSPが相手より多ければ、今と次の自分の手番に、味方ユニット全体の攻撃力を+2する。",
    en: "Give the chosen ally +2 Attack and +2 maximum Health, and increase its current Health by 2. Unique (once per battle across copies on your side): If you have more SP than your opponent after paying, give all allies +2 Attack through your next turn.",
  },
  MTCG_EVENT_RIKA_BACTERIA: {
    jp: "カードを2枚引く。 固有効果（同じ側の同名カードで1戦1回）：中央レーンを選んだ場合、カードを追加で1枚引く（合計最大3枚）。",
    en: "Draw 2 cards. Unique (once per battle across copies on your side): If you chose the center lane, draw 1 extra card (up to 3 total).",
  },
  MTCG_EVENT_PE_DASH: {
    jp: "カードを2枚引く。 固有効果（同じ側の同名カードで1戦1回）：自分のライフが半分以下なら、カードを追加で2枚引く（合計最大4枚）。",
    en: "Draw 2 cards. Unique (once per battle across copies on your side): If your Life is half or lower, draw 2 extra cards (up to 4 total).",
  },
  MTCG_EVENT_PE_HORIZONTAL_BAR: {
    jp: "カードを2枚引く。 固有効果（同じ側の同名カードで1戦1回）：カードを追加で1枚引く。味方ユニットの空きレーンがあれば、さらに1枚引く（合計最大4枚）。",
    en: "Draw 2 cards. Unique (once per battle across copies on your side): Draw 1 extra card. If you have an empty allied unit lane, draw 1 more (up to 4 total).",
  },
  MTCG_EVENT_RIKA_VOLCANO: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：味方ユニットの空きレーンがあれば、左から最初に残っている敵サポートの耐久をさらに1減らす。奇数ターンなら、敵ユニット全体を気絶させる。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you have an empty allied unit lane, reduce the Durability of the leftmost remaining enemy Support by 1. On odd turns, stun all enemy units.",
  },
  MTCG_EVENT_RIKA_SPRING: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの敵サポートを選んだ場合、残っている敵サポートすべての耐久をさらに1減らす。味方ユニットの空きレーンがあれば、左から最初にいる味方ユニットの体力を1回復する。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you chose the enemy Support in the center lane, reduce the Durability of every remaining enemy Support by 1. If you have an empty allied unit lane, heal the leftmost allied unit by 1.",
  },
  MTCG_EVENT_SYAKAI_CITY: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの敵サポートを選んだ場合、左から最初に残っている敵サポートの耐久をさらに1減らす（残っていなくても固有効果の回数は消費する）。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you chose the enemy Support in the center lane, reduce the Durability of the leftmost remaining enemy Support by 1 (the unique use is spent even if none remains).",
  },
  MTCG_EVENT_SYAKAI_REVOLUTION: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：味方ユニットの空きレーンがあれば、左から最初に残っている敵サポートの耐久をさらに1減らす。奇数ターンなら、SPを1回復する（上限8）。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you have an empty allied unit lane, reduce the Durability of the leftmost remaining enemy Support by 1. On odd turns, gain 1 SP (maximum 8).",
  },
  MTCG_EVENT_PE_CHEER: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの敵サポートを選んだ場合、残っている敵サポートすべての耐久をさらに1減らす。味方ユニットの空きレーンがあれば、左から最初にいる敵ユニットに1ダメージ。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you chose the enemy Support in the center lane, reduce the Durability of every remaining enemy Support by 1. If you have an empty allied unit lane, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_EVENT_EVENT_MORNING: {
    jp: "選んだ敵サポートの耐久を1減らす。 固有効果（同じ側の同名カードで1戦1回）：中央レーンの敵サポートを選んだ場合、残っている敵サポートすべての耐久をさらに1減らす（残っていなくても固有効果の回数は消費する）。",
    en: "Reduce the chosen enemy Support’s Durability by 1. Unique (once per battle across copies on your side): If you chose the enemy Support in the center lane, reduce the Durability of every remaining enemy Support by 1 (the unique use is spent even if none remains).",
  },
  MTCG_EVENT_RIKA_ALCOHOL: {
    jp: "自分のSPを1回復する（上限8）。 固有効果（同じ側の同名カードで1戦1回）：味方ユニットの空きレーンがあれば、SPをさらに1回復する。奇数ターンなら、SPをさらに1回復する。",
    en: "Gain 1 SP (maximum 8). Unique (once per battle across copies on your side): If you have an empty allied unit lane, gain 1 extra SP. On odd turns, gain 1 extra SP.",
  },
  MTCG_EVENT_SYAKAI_CULTURE: {
    jp: "自分のSPを1回復する（上限8）。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、SPをさらに1回復する。",
    en: "Gain 1 SP (maximum 8). Unique (once per battle across copies on your side): If an enemy unit is in play, gain 1 extra SP.",
  },
  MTCG_EVENT_EVENT_CLEANING: {
    jp: "自分のSPを1回復する（上限8）。 固有効果（同じ側の同名カードで1戦1回）：味方ユニットの空きレーンがあれば、SPをさらに1回復する。奇数ターンなら、相手のライフを1減らす。",
    en: "Gain 1 SP (maximum 8). Unique (once per battle across copies on your side): If you have an empty allied unit lane, gain 1 extra SP. On odd turns, reduce your opponent’s Life by 1.",
  },
  MTCG_EVENT_SANSU_FRACTION: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、選んだ味方を含む味方ユニット全体にシールド1を追加する。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): If an enemy unit is in play, give all allies, including the chosen one, 1 extra Shield.",
  },
  MTCG_EVENT_SYAKAI_FACTORY: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：支払い後の自分のSPが相手より多ければ、選んだ味方を含む味方ユニット全体にシールド2を追加する。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): If you have more SP than your opponent after paying, give all allies, including the chosen one, 2 extra Shield.",
  },
  MTCG_EVENT_EVENT_LUNCH: {
    jp: "選んだ味方ユニットにシールド3を付ける。 固有効果（同じ側の同名カードで1戦1回）：敵ユニットがいれば、選んだ味方を含む味方ユニット全体にシールド2を追加する。支払い後の自分のSPが相手より多ければ、相手のライフを1減らし、自分のライフを1回復する（上限20）。",
    en: "Give the chosen allied unit 3 Shield. Unique (once per battle across copies on your side): If an enemy unit is in play, give all allies, including the chosen one, 2 extra Shield. If you have more SP than your opponent after paying, reduce your opponent’s Life by 1 and restore 1 of your Life (maximum 20).",
  },
  MTCG_SUPPORT_YOSEI_HOSHI: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、味方ユニット全体の最大体力と体力を+1する。最大体力の増加は次の自分のターン開始まで。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, increase each ally’s maximum and current Health by 1. The maximum-Health bonus lasts until the start of your next turn.",
  },
  MTCG_SUPPORT_LIFE_MAINTENANCE: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、同じレーンの味方の体力をさらに2回復する。味方ユニットがいれば、左から最初にいる味方ユニットにシールド1を付ける。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, heal the ally in this lane by 2 more. If an allied unit is in play, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_SPACE_GREETING: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：ターン開始時のSP補充後、自分のSPが相手より多ければ、残っている敵サポートのうち左端の1枚の耐久を1減らす。味方ユニットがいれば、左から最初にいる味方ユニットにシールド1を付ける。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If you have more SP than your opponent after refilling at the start of your turn, reduce the leftmost enemy Support’s Durability by 1. If an allied unit is in play, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_KAIKETSU_ZORORI: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、通常のターンドローの前に、カードを追加で最大2枚引く。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, draw up to 2 extra cards before your normal turn draw.",
  },
  MTCG_SUPPORT_ZENITEN_DO: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、次の自分のターン開始まで、このレーンの味方の攻撃力をさらに+1する。味方ユニットがいれば、左から最初にいる味方ユニットにシールド1を付ける。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, give the ally in this lane +1 extra Attack until the start of your next turn. If an allied unit is in play, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_HOSHI_NO_OJI: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：ターン開始時のSP補充後、自分のSPが相手より多ければ、左から最初にいる味方ユニットの最大体力と体力を+2する。最大体力の増加は次の自分のターン開始まで。味方ユニットがいれば、通常のターンドローの前にカードを追加で1枚引く。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the start of your turn, once per copy of this Support): If you have more SP than your opponent after refilling at the start of your turn, increase the maximum and current Health of the leftmost allied unit by 2. The maximum-Health bonus lasts until the start of your next turn. If an allied unit is in play, draw 1 extra card before your normal turn draw.",
  },
  MTCG_SUPPORT_MOMO_TIME: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、味方ユニット全体の体力を1回復する。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, heal all allied units by 1.",
  },
  MTCG_SUPPORT_TIME_THIEF: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、同じレーンの味方にシールド2を付ける。味方ユニットがいれば、左から最初にいる敵ユニットに1ダメージ。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, give the ally in this lane 2 Shield. If an allied unit is in play, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_NEVERENDING_STORY: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：ターン開始時のSP補充後、自分のSPが相手より多ければ、カードを1枚引く。味方ユニットがいれば、手札の最後のカード1枚を捨てる。両方の条件を満たせば、引いた後に捨てる（通常のターンドローより前）。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If you have more SP than your opponent after refilling at the start of your turn, draw 1 card. If an allied unit is in play, discard the last card in your hand. If both conditions are met, draw then discard, before your normal turn draw.",
  },
  MTCG_SUPPORT_TOTTO_CHAN: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、次の自分のターン開始まで、味方ユニット全体の攻撃力を+2する。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, give all allied units +2 Attack until the start of your next turn.",
  },
  MTCG_SUPPORT_GALAXY_EXPRESS: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、同じレーンの味方の最大体力と体力をさらに+1する。最大体力の増加は次の自分のターン開始まで。味方ユニットがいれば、左から最初にいる味方ユニットの体力を1回復する（満タンなら別の味方には移らない）。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, increase the maximum and current Health of the ally in this lane by 1 more. The maximum-Health bonus lasts until the start of your next turn. If an allied unit is in play, heal the leftmost allied unit by 1 (does not retarget if that ally is at full Health).",
  },
  MTCG_SUPPORT_YODAKA_NO_HOSHI: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：ターン開始時のSP補充後、自分のSPが相手より多ければ、左から最初にいる味方ユニットの体力を2回復する。味方ユニットがいれば、自分のSPを1回復する（上限8）。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the start of your turn, once per copy of this Support): If you have more SP than your opponent after refilling at the start of your turn, heal the leftmost allied unit by 2. If an allied unit is in play, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_MANY_ORDERS: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、味方ユニット全体にシールド1を付ける。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, give all allied units 1 Shield.",
  },
  MTCG_SUPPORT_BUY_GLOVES: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時、このサポート1枚につき1回）：このサポートを中央レーンに置いていれば、通常のターンドローの前に、カードを追加で最大2枚引く。味方ユニットがいれば、左から最初にいる味方ユニットの体力を1回復する。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn, once per copy of this Support): If this Support is in the center lane, draw up to 2 extra cards before your normal turn draw. If an allied unit is in play, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_GAUCHE_CELLO: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン開始時、このサポート1枚につき1回）：ターン開始時のSP補充後、自分のSPが相手より多ければ、次の自分のターン開始まで、左から最初にいる味方ユニットの攻撃力を+1する。味方ユニットがいれば、残っている敵サポートのうち左端の1枚の耐久を1減らす。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the start of your turn, once per copy of this Support): If you have more SP than your opponent after refilling at the start of your turn, give the leftmost allied unit +1 Attack until the start of your next turn. If an allied unit is in play, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_SUPPORT_SACRED_LOTUS: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあればこのサポートに記録を付ける。以降、記録があるこのサポートは、レーンが埋まっても自分のターン開始時に味方ユニット全体の最大体力と体力を+2する。最大体力の増加は次の自分のターン開始まで。置き直した別のカードには記録を引き継がない。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the start of your turn): If you have an empty allied unit lane, mark this Support. At the start of your turn, if this Support is marked, increase each allied unit’s maximum and current Health by 2, even with all lanes full. The maximum-Health bonus lasts until the start of your next turn. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_LUCKY_CLOVER: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあれば、同じレーンの味方の体力をさらに1回復する。このサポートを中央レーンに置いていれば、左から最初にいる味方にシールド1を付ける。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the start of your turn): If you have an empty allied unit lane, heal the allied unit in this lane by 1 more. If this Support is in the center lane, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_POISON_IVY: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：このサポートを中央レーンに置いていれば、左端の敵サポートの耐久を2減らす。ターン開始時のSP補充後、自分のSPが相手より多ければ、左から最初にいる味方にシールド1を付ける。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the start of your turn): If this Support is in the center lane, reduce the leftmost enemy Support’s Durability by 2. If you have more SP than your opponent after refilling at the start of your turn, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_TULIP_DRAW: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあればこのサポートに記録を付ける。以降、記録があるこのサポートは、レーンが埋まっても自分のターン開始時に通常ドローの前に、カードを追加で1枚引く。置き直した別のカードには記録を引き継がない。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn): If you have an empty allied unit lane, mark this Support. At the start of your turn, if this Support is marked, draw 1 extra card before your normal turn draw, even with all lanes full. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_STURDY_BAMBOO: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあれば、次の自分のターン開始まで、同じレーンの味方の攻撃力をさらに+2する。このサポートを中央レーンに置いていれば、左から最初にいる味方にシールド1を付ける。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the start of your turn): If you have an empty allied unit lane, give the allied unit in this lane +2 extra Attack until the start of your next turn. If this Support is in the center lane, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_SAKURA_STORM: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン開始時）：このサポートを中央レーンに置いていれば、左から最初にいる味方の最大体力と体力を+1する。最大体力の増加は次の自分のターン開始まで。ターン開始時のSP補充後、自分のSPが相手より多ければ、通常ドローの前に、カードを追加で1枚引く。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the start of your turn): If this Support is in the center lane, increase the leftmost allied unit’s maximum and current Health by 1. The maximum-Health bonus lasts until the start of your next turn. If you have more SP than your opponent after refilling at the start of your turn, draw 1 extra card before your normal turn draw.",
  },
  MTCG_SUPPORT_ETERNAL_PINE: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあればこのサポートに記録を付ける。以降、記録があるこのサポートは、レーンが埋まっても自分のターン開始時に味方ユニット全体の体力を2回復する。置き直した別のカードには記録を引き継がない。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the start of your turn): If you have an empty allied unit lane, mark this Support. At the start of your turn, if this Support is marked, heal all allied units by 2, even with all lanes full. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_CRIMSON_MAPLE: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあれば、同じレーンの味方にシールド1を付ける。このサポートを中央レーンに置いていれば、左から最初にいる敵ユニットに1ダメージ。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the start of your turn): If you have an empty allied unit lane, give the allied unit in this lane 1 Shield. If this Support is in the center lane, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_HOLY_GARLIC: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：このサポートを中央レーンに置いていれば、通常ドローの前に、カードを追加で最大2枚引く。ターン開始時のSP補充後、自分のSPが相手より多ければ、SPを1回復する（上限8）。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn): If this Support is in the center lane, draw up to 2 extra cards before your normal turn draw. If you have more SP than your opponent after refilling at the start of your turn, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_HEALING_GINGER: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあればこのサポートに記録を付ける。以降、記録があるこのサポートは、レーンが埋まっても自分のターン開始時に次の自分のターン開始まで、味方ユニット全体の攻撃力を+1する。置き直した別のカードには記録を引き継がない。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the start of your turn): If you have an empty allied unit lane, mark this Support. At the start of your turn, if this Support is marked, give all allied units +1 Attack until the start of your next turn, even with all lanes full. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_CALM_LAVENDER: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあれば、同じレーンの味方の最大体力と体力を+2する。最大体力の増加は次の自分のターン開始まで。このサポートを中央レーンに置いていれば、左から最初にいる味方の体力を1回復する。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the start of your turn): If you have an empty allied unit lane, increase the maximum and current Health of the allied unit in this lane by 2. The maximum-Health bonus lasts until the start of your next turn. If this Support is in the center lane, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_GREAT_OAK: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン開始時）：このサポートを中央レーンに置いていれば、左から最初にいる味方の体力を1回復する。ターン開始時のSP補充後、自分のSPが相手より多ければ、SPを1回復する（上限8）。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the start of your turn): If this Support is in the center lane, heal the leftmost allied unit by 1. If you have more SP than your opponent after refilling at the start of your turn, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_MORNING_GLORY: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあればこのサポートに記録を付ける。以降、記録があるこのサポートは、レーンが埋まっても自分のターン開始時に敵ユニット全体に2ダメージ。置き直した別のカードには記録を引き継がない。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the start of your turn): If you have an empty allied unit lane, mark this Support. At the start of your turn, if this Support is marked, deal 2 damage to all enemy units, even with all allied lanes full. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_RAINBOW_HYDRANGEA: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン開始時）：味方ユニットの空きレーンがあれば、通常ドローの前に、カードを追加で1枚引く。このサポートを中央レーンに置いていれば、左から最初にいる味方の体力を1回復する。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the start of your turn): If you have an empty allied unit lane, draw 1 extra card before your normal turn draw. If this Support is in the center lane, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_ECHO_BLUEBELL: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン開始時）：このサポートを中央レーンに置いていれば、次の自分のターン開始まで、左から最初にいる味方の攻撃力を+2する。ターン開始時のSP補充後、自分のSPが相手より多ければ、左端の敵サポートの耐久を1減らす。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the start of your turn): If this Support is in the center lane, give the leftmost allied unit +2 Attack until the start of your next turn. If you have more SP than your opponent after refilling at the start of your turn, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_SUPPORT_MINE_BLAST_G: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンならこのサポートに記録を付ける。記録があるこのサポートは、偶数ターンでも自分のターン終了時に味方ユニット全体の最大体力と体力を+2する。最大体力の増加は、次の自分のターンを含め、その次の自分のターン開始時まで。置き直した別のカードには記録を引き継がない。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the end of your turn, once per copy of this Support): On odd turns, mark this Support. At the end of your turn, if this Support is marked, increase each allied unit’s maximum and current Health by 2, including on even turns. The maximum-Health bonus remains through your next turn and ends at the start of the following turn. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_RASHOMON: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンなら、同じレーンの味方の体力を1回復する。味方ユニットがいれば、左から最初にいる味方にシールド1を付ける。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the end of your turn, once per copy of this Support): On odd turns, heal the allied unit in this lane by 1. If an allied unit is in play, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_KUMO_NO_ITO_D: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：自分の残りSPが相手の残りSPより多ければ、左端の敵サポートの耐久を2減らす。味方ユニットの空きレーンがあれば、左から最初にいる味方にシールド1を付ける。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): If you have more remaining SP than your opponent, reduce the leftmost enemy Support’s Durability by 2. If you have an empty allied unit lane, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_OSAMU_NIGHT: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンならこのサポートに記録を付ける。記録があるこのサポートは、偶数ターンでも自分のターン終了時にカードを1枚引く。置き直した別のカードには記録を引き継がない。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): On odd turns, mark this Support. At the end of your turn, if this Support is marked, draw 1 card, including on even turns. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_GOSHI_REVENGE: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンなら、同じレーンの味方の攻撃力をさらに+2する。その強化は次の自分のターンを含め、その次の自分のターン開始時まで。味方ユニットがいれば、左から最初にいる味方にシールド1を付ける。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the end of your turn, once per copy of this Support): On odd turns, give the allied unit in this lane +2 extra Attack. The bonus remains through your next turn and ends at the start of the following turn. If an allied unit is in play, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_KOKORO_SOSEKI: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：自分の残りSPが相手の残りSPより多ければ、左から最初にいる味方の最大体力と体力を+1する。最大体力の増加は、次の自分のターンを含め、その次の自分のターン開始時まで。味方ユニットの空きレーンがあれば、カードを1枚引く。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the end of your turn, once per copy of this Support): If you have more remaining SP than your opponent, increase the maximum and current Health of the leftmost allied unit by 1. The maximum-Health bonus remains through your next turn and ends at the start of the following turn. If you have an empty allied unit lane, draw 1 card.",
  },
  MTCG_SUPPORT_BOTCHAN: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンならこのサポートに記録を付ける。記録があるこのサポートは、偶数ターンでも自分のターン終了時に味方ユニット全体の体力を2回復する。置き直した別のカードには記録を引き継がない。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the end of your turn, once per copy of this Support): On odd turns, mark this Support. At the end of your turn, if this Support is marked, heal all allied units by 2, including on even turns. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_WAGAHAI_NEKO: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンなら、同じレーンの味方にシールド1を付ける。味方ユニットがいれば、左から最初にいる敵ユニットに1ダメージ。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): On odd turns, give the allied unit in this lane 1 Shield. If an allied unit is in play, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_DOKKO_CHAN: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：自分の残りSPが相手の残りSPより多ければ、カードを最大2枚引く。味方ユニットの空きレーンがあれば、SPを1回復する（上限8）。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): If you have more remaining SP than your opponent, draw up to 2 cards. If you have an empty allied unit lane, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_KITSUNE_NO_MADO: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンならこのサポートに記録を付ける。記録があるこのサポートは、偶数ターンでも自分のターン終了時に味方ユニット全体の攻撃力を+1する。その強化は次の自分のターンを含め、その次の自分のターン開始時まで。置き直した別のカードには記録を引き継がない。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the end of your turn, once per copy of this Support): On odd turns, mark this Support. At the end of your turn, if this Support is marked, give all allied units +1 Attack, including on even turns. The bonus remains through your next turn and ends at the start of the following turn. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_KACHIKACHI_YAMA: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンなら、同じレーンの味方の最大体力と体力をさらに+2する。最大体力の増加は、次の自分のターンを含め、その次の自分のターン開始時まで。味方ユニットがいれば、左から最初にいる味方の体力を1回復する。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the end of your turn, once per copy of this Support): On odd turns, increase the maximum and current Health of the allied unit in this lane by 2 more. The maximum-Health bonus remains through your next turn and ends at the start of the following turn. If an allied unit is in play, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_URASHIMA_TARO: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：自分の残りSPが相手の残りSPより多ければ、左から最初にいる味方の体力を1回復する。味方ユニットの空きレーンがあれば、SPを1回復する（上限8）。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the end of your turn, once per copy of this Support): If you have more remaining SP than your opponent, heal the leftmost allied unit by 1. If you have an empty allied unit lane, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_MOMOTARO: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンならこのサポートに記録を付ける。記録があるこのサポートは、偶数ターンでも自分のターン終了時に敵ユニット全体に2ダメージ。置き直した別のカードには記録を引き継がない。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): On odd turns, mark this Support. At the end of your turn, if this Support is marked, deal 2 damage to all enemy units, including on even turns. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_KAGUYA_HIME: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時、このサポート1枚につき1回）：奇数ターンなら、カードを1枚引く。味方ユニットがいれば、左から最初にいる味方の体力を1回復する。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn, once per copy of this Support): On odd turns, draw 1 card. If an allied unit is in play, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_HANASAKA_JIISAN: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン終了時、このサポート1枚につき1回）：自分の残りSPが相手の残りSPより多ければ、左から最初にいる味方の攻撃力を+2する。その強化は次の自分のターンを含め、その次の自分のターン開始時まで。味方ユニットの空きレーンがあれば、左端の敵サポートの耐久を1減らす。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the end of your turn, once per copy of this Support): If you have more remaining SP than your opponent, give the leftmost allied unit +2 Attack. The bonus remains through your next turn and ends at the start of the following turn. If you have an empty allied unit lane, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_SUPPORT_FORBIDDEN_APPLE: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン終了時）：味方ユニットがいればこのサポートに記録を付ける。記録があるこのサポートは自分のターン終了時に味方ユニット全体の最大体力と体力を+1する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。置き直した別のカードに記録は引き継がれない。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the end of your turn): If an allied unit is in play, mark this Support. If this Support is marked, increase each ally’s maximum and current Health by 1. The bonus remains through your next turn and expires at the start of the following turn. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_SOLAR_ORANGE: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、同じレーンの味方の体力をさらに2回復する。奇数ターンなら、左から最初にいる味方にシールド1を付ける。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the end of your turn): If your Life is half or lower, heal the ally in this lane by 2 more. On odd turns, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_RICH_GRAPE: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、左端の敵サポートの耐久を1減らす。自分の残りSPが相手より多ければ、左から最初にいる味方にシールド1を付ける。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the end of your turn): If your Life is half or lower, reduce the leftmost enemy Support’s Durability by 1. If you have more remaining SP than your opponent, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_LAYERED_CABBAGE: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：味方ユニットがいればこのサポートに記録を付ける。記録があるこのサポートは自分のターン終了時にカードを最大2枚引く。味方がいなくなっても、記録があればドローする。置き直した別のカードに記録は引き継がれない。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn): If an allied unit is in play, mark this Support. If this Support is marked, draw up to 2 cards, even if no allied units remain. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_SWORD_DAIKON: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、同じレーンの味方の攻撃力をさらに+1する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。奇数ターンなら、左から最初にいる味方にシールド1を付ける。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the end of your turn): If your Life is half or lower, give the ally in this lane +1 extra Attack. The bonus remains through your next turn and expires at the start of the following turn. On odd turns, give the leftmost allied unit 1 Shield.",
  },
  MTCG_SUPPORT_MYSTIC_MUSHROOM: {
    jp: "同じレーンの味方の最大体力を+2する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、左から最初にいる味方の最大体力と体力を+2する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。自分の残りSPが相手より多ければ、カードを1枚引く。",
    en: "Allied unit in this lane has +2 maximum Health. Unique (at the end of your turn): If your Life is half or lower, increase the maximum and current Health of the leftmost allied unit by 2. The bonus remains through your next turn and expires at the start of the following turn. If you have more remaining SP than your opponent, draw 1 card.",
  },
  MTCG_SUPPORT_SACRED_LILY: {
    jp: "自分のターン開始時、同じレーンの味方の体力を1回復する。 固有効果（自分のターン終了時）：味方ユニットがいればこのサポートに記録を付ける。記録があるこのサポートは自分のターン終了時に味方ユニット全体の体力を1回復する。置き直した別のカードに記録は引き継がれない。",
    en: "At the start of your turn, heal the ally in this lane by 1. Unique (at the end of your turn): If an allied unit is in play, mark this Support. If this Support is marked, heal all allied units by 1. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_WINTER_CAMELLIA: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを2減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、同じレーンの味方にシールド2を付ける。奇数ターンなら、左から最初にいる敵ユニットに1ダメージ。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 2, then reduce this Support’s Durability by 1. Unique (at the end of your turn): If your Life is half or lower, give the ally in this lane 2 Shield. On odd turns, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_AUTUMN_COSMOS: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、カードを1枚引く。自分の残りSPが相手より多ければ、手札の最後のカードを1枚捨てる。両方の条件を満たした場合、先に引いてから捨てる。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn): If your Life is half or lower, draw 1 card. If you have more remaining SP than your opponent, discard the last card in your hand. If both conditions are met, draw before discarding.",
  },
  MTCG_SUPPORT_FLUFFY_DANDELION: {
    jp: "同じレーンの味方の攻撃力を+2する。 固有効果（自分のターン終了時）：味方ユニットがいればこのサポートに記録を付ける。記録があるこのサポートは自分のターン終了時に味方ユニット全体の攻撃力を+2する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。置き直した別のカードに記録は引き継がれない。",
    en: "Allied unit in this lane has +2 Attack. Unique (at the end of your turn): If an allied unit is in play, mark this Support. If this Support is marked, give all allied units +2 Attack. The bonus remains through your next turn and expires at the start of the following turn. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_WISDOM_GINKGO: {
    jp: "同じレーンの味方の最大体力を+1する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、同じレーンの味方の最大体力と体力をさらに+1する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。奇数ターンなら、左から最初にいる味方の体力を1回復する。",
    en: "Allied unit in this lane has +1 maximum Health. Unique (at the end of your turn): If your Life is half or lower, increase the maximum and current Health of the ally in this lane by 1 more. The bonus remains through your next turn and expires at the start of the following turn. On odd turns, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_CAUSTIC_WASABI: {
    jp: "自分のターン開始時、同じレーンの味方の体力を2回復する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、左から最初にいる味方の体力を2回復する。自分の残りSPが相手より多ければ、SPを1回復する（上限8）。",
    en: "At the start of your turn, heal the ally in this lane by 2. Unique (at the end of your turn): If your Life is half or lower, heal the leftmost allied unit by 2. If you have more remaining SP than your opponent, gain 1 SP (maximum 8).",
  },
  MTCG_SUPPORT_POWER_SHIITAKE: {
    jp: "相手ターン中、同じレーンの味方が相手から最初に受けるダメージを1減らし、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：味方ユニットがいればこのサポートに記録を付ける。記録があるこのサポートは自分のターン終了時に味方ユニット全体にシールド1を付ける。置き直した別のカードに記録は引き継がれない。",
    en: "On each opposing turn, reduce the first incoming damage from the opponent to the allied unit in this lane by 1, then reduce this Support’s Durability by 1. Unique (at the end of your turn): If an allied unit is in play, mark this Support. If this Support is marked, give all allied units 1 Shield. A newly placed copy does not inherit the mark.",
  },
  MTCG_SUPPORT_BOUNTY_PERSIMMON: {
    jp: "同じレーンの味方が退場した時、カードを1枚引き、このサポートの耐久を1減らす。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、カードを最大2枚引く。奇数ターンなら、左から最初にいる味方の体力を1回復する。",
    en: "When an allied unit in this lane is defeated, draw 1 card and reduce this Support’s Durability by 1. Unique (at the end of your turn): If your Life is half or lower, draw up to 2 cards. On odd turns, heal the leftmost allied unit by 1.",
  },
  MTCG_SUPPORT_EARLY_PLUM: {
    jp: "同じレーンの味方の攻撃力を+1する。 固有効果（自分のターン終了時）：自分のライフが半分以下なら、左から最初にいる味方の攻撃力を+1する。次の自分のターンを含め、その次の自分のターン開始時に強化は切れる。自分の残りSPが相手より多ければ、左端の敵サポートの耐久を1減らす。",
    en: "Allied unit in this lane has +1 Attack. Unique (at the end of your turn): If your Life is half or lower, give the leftmost allied unit +1 Attack. The bonus remains through your next turn and expires at the start of the following turn. If you have more remaining SP than your opponent, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_ELEMENTARY_ENEMY_001: {
    jp: "自分のターン終了時、このカードの体力を1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：相手のライフをさらに1減らし、自分のライフを1回復する。回復した後に、自分のライフが半分以下なら、SPを1回復する（上限8）。",
    en: "Heal this unit by 1 at the end of your turn. Unique (once per turn when this unit attacks directly): reduce your opponent’s Life by 1 more and restore 1 of your Life. After healing, if your Life is half or lower, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_019: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（このカードの直接攻撃時、各ターン1回）：別のレーンに敵ユニットがいれば、残っている敵ユニットすべてを気絶させる。中央レーンから攻撃した場合、カードを1枚引く。",
    en: "On deployment, deal 1 damage to the enemy unit in this lane. Unique (once per turn when this unit attacks directly): If an enemy unit is in another lane, stun all remaining enemy units. If you attacked from the center lane, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_025: {
    jp: "同じレーンに味方サポートがある間、このカードの攻撃力を+1する。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のライフが半分以下なら、次の自分のターン開始時まで、このカードの攻撃力を+1する。中央レーンから攻撃した場合、SPを1回復する（上限8）。",
    en: "This unit has +1 Attack while an allied Support is in its lane. Unique (once per turn when this unit attacks directly): If your Life is half or lower, give this unit +1 Attack until the start of your next turn. If you attacked from the center lane, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_040: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のライフが半分以下なら、相手のライフをさらに1減らし、自分のライフを1回復する。自分のSPが相手より多ければ、カードを1枚引く。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (once per turn when this unit attacks directly): If your Life is half or lower, reduce your opponent’s Life by 1 more and restore 1 of your Life. If you have more SP than your opponent, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_060: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（このカードの直接攻撃時、各ターン1回）：中央レーンから攻撃した場合、残っている敵ユニットすべてを気絶させる。自分のライフが半分以下なら、カードを1枚引く。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (once per turn when this unit attacks directly): If you attacked from the center lane, stun all remaining enemy units. If your Life is half or lower, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_109: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（このカードの直接攻撃時、各ターン1回）：中央レーンから攻撃した場合、今のターン、このカードの最大体力と体力を+1する。最大体力の増加は次の自分のターン開始時に切れる。別のレーンに敵ユニットがいれば、カードを1枚引く。",
    en: "On deployment, deal 1 damage to the enemy unit in this lane. Unique (once per turn when this unit attacks directly): If you attacked from the center lane, increase this unit’s maximum and current Health by 1. The maximum-Health bonus ends at the start of your next turn. If an enemy unit is in another lane, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_004: {
    jp: "中央レーンにいる間、このカードの攻撃力と最大体力を+1する。 固有効果（このカードの直接攻撃時、各ターン1回）：別のレーンに敵ユニットがいれば、カードを1枚引く。奇数ターンなら、左から最初にいる敵ユニットに1ダメージ。",
    en: "While in the center lane, this unit has +1 Attack and +1 maximum Health. Unique (once per turn when this unit attacks directly): If an enemy unit is in another lane, draw 1 card. On odd turns, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_008: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、相手のライフをさらに2減らし、自分のライフを2回復する。通常効果と吸収の回復を終えた時点で、自分のライフが半分以下なら、次の自分のターン開始時まで、このカードの攻撃力を+2する。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, reduce your opponent’s Life by 2 more and restore 2 of your Life. After the base heal and any drain, if your Life is half or lower, give this unit +2 Attack until the start of your next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_020: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、カードを最大2枚引く。味方ユニットの空きレーンがあれば、手札の最後のカードを1枚捨てる。両方なら引いた後に捨てる。",
    en: "On deployment, deal 1 damage to the enemy unit in this lane. Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, draw up to 2 cards. If you have an empty allied unit lane, discard the last card in your hand. If both apply, draw first.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_031: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（このカードの直接攻撃時、各ターン1回）：中央レーンから攻撃した場合、相手のライフをさらに2減らし、自分のライフを2回復する。自分のSPが相手より多ければ、カードを最大2枚引く。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (once per turn when this unit attacks directly): If you attacked from the center lane, reduce your opponent’s Life by 2 more and restore 2 of your Life. If you have more SP than your opponent, draw up to 2 cards.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_045: {
    jp: "このカードが敵ユニットを退場させた時、カードを1枚引く（各ターン1回）。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、カードを1枚引く。味方ユニットの空きレーンがあれば、SPを1回復する（上限8）。SP回復後に、最初のドロー条件を再判定しない。",
    en: "When this unit defeats an enemy unit, draw 1 card (once per turn). Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, draw 1 card. If you have an empty allied unit lane, gain 1 SP (maximum 8). This SP gain does not recheck the draw condition.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_061: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、残っている敵ユニットすべてを気絶させる。自分のライフが半分以下なら、カードを1枚引く。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, stun all remaining enemy units. If your Life is half or lower, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_068: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：別のレーンに敵ユニットがいれば、左端の敵サポートの耐久を1減らす。中央レーンから攻撃した場合、カードを1枚引く。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If an enemy unit is in another lane, reduce the leftmost enemy Support’s Durability by 1. If you attacked from the center lane, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_075: {
    jp: "このカードが敵ユニットを退場させた時、カードを1枚引く（各ターン1回）。 固有効果（このカードの直接攻撃時、各ターン1回）：味方ユニットの空きレーンがあれば、SPを1回復する（上限8）。そのSP回復後に、自分のSPが相手より多ければ、左端の敵サポートの耐久を1減らす。",
    en: "When this unit defeats an enemy unit, draw 1 card (once per turn). Unique (once per turn when this unit attacks directly): If you have an empty allied unit lane, gain 1 SP (maximum 8). Then, if you have more SP than your opponent, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_088: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、左から最初にいる敵ユニットに1ダメージ。中央レーンから攻撃した場合、同じレーンの敵サポートの耐久を1減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, deal 1 damage to the leftmost enemy unit. If you attacked from the center lane, reduce the Durability of the enemy Support in this lane by 1.",
  },
  MTCG_MAGIC_HERO_AKARI_BEFORE: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードが直接攻撃するたび）：自分のSPが相手より多ければ、この個体に星の刻印を付ける。この個体に刻印があれば、残っている敵ユニットすべてに2ダメージ。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (whenever this unit attacks directly): If you have more SP than your opponent, mark this unit with a star. If this unit is marked, deal 2 damage to all remaining enemy units. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_MAGIC_HERO_MADOKA_BEFORE: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：奇数ターンなら、このユニットにシールド2を付ける。別のレーンに敵ユニットがいれば、敵サポートすべての耐久を1減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): On odd turns, give this unit 2 Shield. If an opposing unit is in another lane, reduce the Durability of every enemy Support by 1.",
  },
  MTCG_MAGIC_HERO_SOMA_BEFORE: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：残っている敵ユニットすべてに2ダメージ。このカード以外の味方ユニットは不要。中央レーンから攻撃した場合、左から最初にある敵サポートの耐久を2減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): Deal 2 damage to all remaining enemy units. No other allied unit is required. If this unit attacked from the center, reduce the Durability of the leftmost enemy Support by 2.",
  },
  MTCG_MAGIC_HERO_ELLIOT_BEFORE: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードが直接攻撃するたび）：自分のSPが相手より多ければ、この個体に刻印を付ける。この個体に刻印があれば、敵サポートすべての耐久を1減らす。敵ユニットは不要。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (whenever this unit attacks directly): If you have more SP than your opponent, mark this unit. If this unit is marked, reduce the Durability of every enemy Support by 1. No opposing unit is required. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_MAGIC_ENEMY_005: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：奇数ターンなら、残っている敵ユニットすべてに1ダメージ。その後、別のレーンに敵ユニットがまだいれば、このユニットの体力を1回復する。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): On odd turns, deal 1 damage to all remaining enemy units. Then, if any opposing unit remains in another lane, heal this unit by 1 Health.",
  },
  MTCG_MAGIC_ENEMY_015: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードが直接攻撃するたび）：自分のSPが相手より多ければ、この個体に刻印を付ける。この個体に刻印があれば、残っている敵ユニットをすべて気絶させる。気絶したユニットは、相手の次のターン開始時に攻撃可能へ戻らない。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (whenever this unit attacks directly): If you have more SP than your opponent, mark this unit. If this unit is marked, stun all remaining enemy units. Stunned units do not ready at the start of their next turn. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_MAGIC_ENEMY_025: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：通常効果のライフ回復後、自分のライフが半分以下なら、相手のライフをさらに1減らし自分のライフを1回復する。味方ユニットの空きレーンがあれば、敵サポートすべての耐久を1減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): After the base Life heal, if your Life is half or lower, reduce your opponent’s Life by 1 more and restore 1 of your Life. If you have an empty allied unit lane, reduce the Durability of every enemy Support by 1.",
  },
  MTCG_MAGIC_ENEMY_035: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：別のレーンに敵ユニットがいれば、相手のライフをさらに1減らし自分のライフを1回復する。自分のSPが相手より多ければ、左から最初にある敵サポートの耐久を2減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If an opposing unit is in another lane, reduce your opponent’s Life by 1 more and restore 1 of your Life. If you have more SP than your opponent, reduce the Durability of the leftmost enemy Support by 2.",
  },
  MTCG_MAGIC_ENEMY_045: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードが直接攻撃するたび）：自分のSPが相手より多ければ、この個体に刻印を付ける。この個体に刻印があれば、相手のライフをさらに1減らし自分のライフを1回復する。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (whenever this unit attacks directly): If you have more SP than your opponent, mark this unit. If this unit is marked, reduce your opponent’s Life by 1 more and restore 1 of your Life. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_MAGIC_ENEMY_055: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：味方ユニットの空きレーンがあれば、このカードを含む味方ユニットすべての攻撃力を、次の自分のターン開始時まで+1する。残っている敵ユニットすべてに2ダメージ。このカード以外の味方ユニットは不要。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If you have an empty allied unit lane, give all allied units, including this one, +1 Attack until the start of your next turn. Deal 2 damage to all remaining enemy units; no other allied unit is required.",
  },
  MTCG_MAGIC_ENEMY_065: {
    jp: "正面に敵ユニットがいないレーンから直接攻撃すると、自分のライフを1回復する。 固有効果（このカードの直接攻撃時、各ターン1回）：自分のSPが相手より多ければ、残っている敵ユニットすべてに1ダメージ。通常効果のライフ回復後、自分のライフが半分以下なら、敵サポートすべての耐久を1減らす。",
    en: "When this unit attacks directly from a lane with no opposing unit, restore 1 of your Life. Unique (once per turn when this unit attacks directly): If you have more SP than your opponent, deal 1 damage to all remaining enemy units. After the base Life heal, if your Life is half or lower, reduce the Durability of every enemy Support by 1.",
  },
  MTCG_MAGIC_HERO_MADOKA_VACATION: {
    jp: "このカードが敵ユニットを退場させた時、カードを1枚引く（各ターン1回）。 固有効果（このカードの直接攻撃時、各ターン1回）：奇数ターンなら、この個体に刻印を付ける。この個体に刻印があれば、カードを1枚引く。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "When this unit defeats an enemy unit, draw 1 card (once per turn). Unique (once per turn when this unit attacks directly): On odd turns, mark this unit. If this unit is marked, draw 1 card. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_MAGIC_HERO_LEON_VACATION: {
    jp: "中央レーンにいる間、このユニットの攻撃力と最大体力を+1する。 固有効果（このカードが直接攻撃するたび）：中央レーンから攻撃した場合、この個体に刻印を付ける。この個体に刻印があれば、このユニットの攻撃力を次の自分のターン開始時まで+1する。 刻印はこの対戦中同じ個体に残り、別の同名カードには引き継がれない。",
    en: "While in the center lane, this unit has +1 Attack and +1 maximum Health. Unique (whenever this unit attacks directly): If this unit attacked from the center, mark it. If this unit is marked, give it +1 Attack until the start of your next turn. The mark stays with this individual unit for the battle and does not carry over to another copy.",
  },
  MTCG_ELEMENTARY_HERO_BARD: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、左から最初の敵ユニットを気絶させる。奇数ターンなら、カードを1枚引く。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and Health. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun the leftmost enemy unit. On odd turns, draw 1 card. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_006: {
    jp: "貫通2。超過戦闘ダメージを相手ライフへ与える。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら、左から最初の敵ユニットを気絶させる。味方ユニットの空きレーンがあれば、SPを1回復する（上限8）。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Pierce 2: excess combat damage hits enemy Life. Unique (at the start of your turn, once per turn for this copy): On odd turns, stun the leftmost enemy unit. If you have an empty allied unit lane, gain 1 SP (maximum 8). Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_021: {
    jp: "再生1。自分のターン終了時、体力を1回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、左から最初の敵ユニットを気絶させる。味方ユニットの空きレーンがあれば、このユニットにシールド1を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Regenerate 1 at the end of your turn. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun the leftmost enemy unit. If you have an empty allied unit lane, give this unit 1 Shield. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_029: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、敵ユニットすべてを気絶させる。その後、奇数ターンなら、SPを1回復する（上限8）。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): After refilling SP at the start of your turn, if you have more SP than your opponent, stun all enemy units. Then, on odd turns, gain 1 SP (maximum 8). Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_039: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、敵ユニットすべてに1ダメージ。その後、ターン開始のSP補充後の自分のSPが相手より多ければ、残った敵ユニットのうち左から最初の1体を気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, deal 1 damage to all enemy units. Then, if you have more SP than your opponent after the turn-start refill, stun the leftmost surviving enemy unit. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_066: {
    jp: "貫通2。超過戦闘ダメージを相手ライフへ与える。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、正面の敵ユニットを気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、このカードを含む味方ユニットすべてにシールド1を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Pierce 2: excess combat damage hits enemy Life. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun the opposing unit in its lane. If you have more SP than your opponent after the turn-start refill, give 1 Shield to all allied units, including this one. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_074: {
    jp: "敵ユニットを退場させた時、カードを1枚引く。各ターン1回。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら、正面の敵ユニットを気絶させる。また、正面に敵がいなくても相手のライフを1減らし、減らせた場合は自分のライフを1回復する。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Once each turn, draw a card after defeating an enemy unit. Unique (at the start of your turn, once per turn for this copy): On odd turns, stun the enemy unit in this lane. Also reduce your opponent’s Life by 1 even if that lane is empty; if their Life decreased, restore 1 of your Life. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_077: {
    jp: "直接攻撃に成功した時、自分のライフを1回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、このユニットにシールド2を付ける。レーンの位置に関わらず、正面に敵ユニットがいれば気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "After a direct attack, restore 1 Life. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, give it 2 Shield. Wherever this unit is, stun the enemy unit directly opposite it, if present. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_091: {
    jp: "再生1。自分のターン終了時、体力を1回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら、敵ユニットすべてを気絶させる。味方ユニットの空きレーンがあれば、相手のライフを1減らし、減らせた場合は自分のライフを1回復する。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Regenerate 1 at the end of your turn. Unique (at the start of your turn, once per turn for this copy): On odd turns, stun all enemy units. If you have an empty allied unit lane, reduce your opponent’s Life by 1; if their Life decreased, restore 1 of your Life. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_098: {
    jp: "登場時：味方ユニット1体の体力を2回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら、左から最初の敵ユニットを気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、SPを1回復する（上限8）。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Restore 2 Health to an allied unit. Unique (at the start of your turn, once per turn for this copy): On odd turns, stun the leftmost enemy unit. If you have more SP than your opponent after the turn-start refill, gain 1 SP (maximum 8). Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_110: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン開始時、この個体につき各ターン1回）：敵ユニットがいれば、敵ユニットすべてを気絶させる。奇数ターンなら、敵ユニットがいなくても相手のライフに1ダメージ。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Rush. This unit can attack on the turn it is deployed. Unique (at the start of your turn, once per turn for this copy): If any enemy unit is present, stun all enemy units. On odd turns, deal 1 damage to your opponent’s Life even when no enemy units are present. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_119: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：自分のライフが半分以下（10以下）なら、敵ユニットすべてを気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、このカードを含む味方ユニットすべてにシールド1を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): If your Life is half or lower (10 or less), stun all enemy units. If you have more SP than your opponent after the turn-start refill, give 1 Shield to all allied units, including this one. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_KOHARU_BEFORE: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：SPを支払った後、自分のSPが相手より多ければ、このユニットを刻印し、左から最初の敵サポートの耐久を2減らす。敵ユニットがいなくても発動する。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If you have more SP than your opponent after paying this card’s cost, mark this unit and reduce the leftmost enemy Support’s Durability by 2. No enemy unit is required.",
  },
  MTCG_MAGIC_HERO_MINATO_BEFORE: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：中央レーンなら、このユニットにシールド1。奇数ターンなら、中央かどうかに関係なく、このユニットの体力を1回復する（最大体力まで）。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): Give this unit 1 Shield if deployed in the center lane. On odd turns, restore 1 Health to this unit up to its maximum, regardless of lane.",
  },
  MTCG_MAGIC_HERO_SAKUYA_BEFORE: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：配置後も味方ユニットの空き枠があれば、左から最初の生き残った敵ユニットを気絶させる。その後、このカードを含む味方ユニットがいれば、敵ユニットすべてに2ダメージ。空き枠がなくてもダメージは与える。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If an allied unit slot is still empty after deploy, stun the leftmost surviving enemy unit. Then if you have an allied unit, including this one, deal 2 damage to every enemy unit. The damage does not require an empty slot. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_007: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：敵ユニットが残っていれば、左から最初の1体を気絶させる。SPを支払った後、自分のSPが相手より多ければ、敵の有無とは関係なく、自分の手札の末尾から最大2枚捨てる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If any enemy units remain, stun the leftmost one. If you have more SP than your opponent after paying this card’s cost, discard up to 2 cards from the end of your own hand, even if no enemy units remain. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_017: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：中央レーンなら、残った敵ユニットすべてに2ダメージ。奇数ターンなら、レーンや敵ユニットの有無に関係なく、敵サポートすべての耐久を1減らす。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If deployed in the center, deal 2 damage to all surviving enemy units. On odd turns, reduce every enemy Support’s Durability by 1, regardless of lane or whether any enemy unit remains.",
  },
  MTCG_MAGIC_ENEMY_027: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：SPを支払った後、自分のSPが相手より多ければ、このユニットを刻印する。刻印したら、同じレーンに残った敵ユニットにさらに2ダメージ。正面が空なら追加ダメージはない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If you have more SP than your opponent after paying this card’s cost, mark this unit. Once marked, deal 2 more damage to the surviving enemy unit in this lane. If this lane has no enemy unit, no extra damage is dealt.",
  },
  MTCG_MAGIC_ENEMY_037: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：SPを支払った後、自分のSPが相手より多ければ、残った敵ユニットすべてを気絶させる。自分のライフが10以下なら、SPに関係なく、このユニットの体力を1回復する（最大体力まで）。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If you have more SP than your opponent after paying this card’s cost, stun every surviving enemy unit. If your Life is 10 or less, restore 1 Health to this unit up to its maximum, regardless of SP. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_047: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：奇数ターンなら、このユニットにシールド2。敵ユニットが残っていれば、ターンの奇偶に関係なく、残った敵ユニットすべてに2ダメージ。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): On odd turns, give this unit 2 Shield. If any enemy units remain, deal 2 damage to all of them regardless of turn parity.",
  },
  MTCG_MAGIC_ENEMY_057: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：SPを支払った後、自分のSPが相手より多ければ、このユニットを刻印し、自身の体力を1回復する（最大体力まで）。体力が満タンなら刻印だけを付ける。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If you have more SP than your opponent after paying this card’s cost, mark this unit and restore 1 of its Health up to its maximum. At full Health, only the mark is applied.",
  },
  MTCG_MAGIC_ENEMY_067: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：自分のライフが10以下なら、このユニットを含む味方ユニットすべてにシールド2。配置後も味方ユニットの空き枠があれば、ライフに関係なく、左から最初の敵サポートの耐久を2減らす。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If your Life is 10 or less, give 2 Shield to every allied unit, including this one. If an allied unit slot is still empty after deploy, reduce the leftmost enemy Support’s Durability by 2 regardless of Life.",
  },
  MTCG_MAGIC_HERO_AKARI_VACATION: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（この個体につき1戦1回）：どのレーンでも敵ユニットが1体以上残っていれば、このユニットを刻印し、このユニットを含む味方ユニットすべてにシールド1。最初のダメージで最後の敵が退場した場合は発動しない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (once per battle for this copy): If at least one enemy unit remains in any lane, mark this unit and give 1 Shield to every allied unit, including this one. If the initial damage defeats the last enemy unit, this does not trigger.",
  },
  MTCG_MAGIC_HERO_REI_AFTER: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでもSPを1回復する（上限8）。奇数ターンなら、反撃で退場した場合もこの攻撃でSPが回復する。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): On odd turns, mark this unit. If marked, gain 1 SP even on even turns (maximum 8). On odd turns, this attack can still restore SP if the counterattack defeats this unit. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_REN_AFTER: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、この個体につき各ターン1回）：敵ユニットが残っていれば、左から最初の1体を気絶させる。自分のSPが相手より多ければ、気絶の成否に関係なくSPを1回復する（上限8）。 気絶した敵は、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, once per turn for this copy): If any enemy units remain, stun the leftmost one. If you have more SP than your opponent, gain 1 SP whether or not a unit was stunned (maximum 8). Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_LEON_AFTER: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：敵ユニットが残っていれば、このユニットに刻印を付ける。刻印があれば、敵が全滅しても、このユニットを含む味方全員の体力と最大体力を+1する。最大体力の強化は次の自分のターン開始時まで。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): If any enemy units remain, mark this unit. If marked, give all allied units, including this one, +1 Health and maximum Health even if no enemies remain. The maximum-Health bonus lasts until the start of your next turn. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_004: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、この個体につき各ターン1回）：自分のライフが10以下なら、このユニットを含む味方全員の体力と最大体力を+1する。最大体力の強化は次の自分のターン開始時まで。味方ユニットの空き枠があれば、ライフに関係なく、このユニットにシールド1を付ける。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, once per turn for this copy): If your Life is 10 or less, give all allied units, including this one, +1 Health and maximum Health. The maximum-Health bonus lasts until the start of your next turn. If an allied unit slot is empty, give this unit 1 Shield regardless of Life.",
  },
  MTCG_MAGIC_ENEMY_014: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、この個体につき各ターン1回）：敵ユニットが残っていれば、このユニットを含む味方全員にシールド1。自分のSPが相手より多ければ、敵の有無と関係なく、左から最初の味方ユニットにシールド1。両方が成立すれば、その味方には合計2。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, once per turn for this copy): If any enemy units remain, give all allied units, including this one, 1 Shield. If you have more SP than your opponent, give the leftmost allied unit 1 Shield whether or not any enemies remain. That unit gains 2 Shield if both apply.",
  },
  MTCG_MAGIC_ENEMY_024: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでも左から最初の生き残った敵ユニットを気絶させる。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。 気絶した敵は、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): On odd turns, mark this unit. If marked, stun the leftmost surviving enemy unit even on even turns. Marks remain on the same copy during the battle and are not shared by other copies. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_034: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、この個体につき各ターン1回）：味方ユニットの空き枠があれば、相手のライフを1減らし、減らせた場合は自分のライフを1回復する。味方ユニットが1体以上いれば、このユニット自身を含めて数え、SPを1回復する（上限8）。空き枠の有無とは別に判定する。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, once per turn for this copy): If an allied unit slot is empty, reduce your opponent’s Life by 1; if it decreases, restore 1 of your Life. Independently, if any allied unit remains, including this one, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_ENEMY_044: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：敵ユニットが残っていれば、このユニットに刻印を付ける。刻印があれば、敵ユニットがもういなくても、敵サポートすべての耐久を1減らす。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): If any enemy units remain, mark this unit. If marked, reduce every enemy Support’s Durability by 1, even if there are no enemy units left. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_054: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでもこのユニットにシールド1を付ける。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): On odd turns, mark this unit. If marked, give this unit 1 Shield even on even turns. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_064: {
    jp: "貫通2：攻撃力が正面の敵ユニットの戦闘前の体力＋シールドを超えた分だけ、相手のライフを減らす（最大2）。 固有効果（敵ユニットとの戦闘・反撃の後、戦闘のたび）：中央レーンから攻撃した場合、このユニットに刻印を付ける。刻印があれば、別レーンから攻撃した場合でも、生き残った敵ユニットすべてを気絶させる。 刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。 気絶した敵は、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Pierce 2: If Attack exceeds the opposing unit’s pre-combat Health plus Shield, reduce your opponent’s Life by the excess, up to 2. Unique (after combat with an enemy unit and its counterattack, each time): If it attacks from the center lane, mark this unit. If marked, stun all surviving enemy units, including after attacks made from another lane. Marks remain on the same copy during the battle and are not shared by other copies. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_002: {
    jp: "再生1。自分のターン終了時、体力を1回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、正面の敵ユニットを気絶させる。中央レーンにいるなら、このユニットにシールド1を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Regenerate 1 at the end of your turn. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, stun the unit directly opposite this one, if any. If this unit is in the center lane, give it 1 Shield. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_018: {
    jp: "直接攻撃に成功した時、自分のライフを1回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、敵ユニットすべてを気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、このカードを含む味方ユニットすべてにシールド2を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "After a direct attack, restore 1 Life. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun all enemy units. If you have more SP than your opponent after the turn-start refill, give 2 Shield to all allied units, including this one. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_043: {
    jp: "戦闘ダメージを受けた時、攻撃した敵に2ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら、ターン開始のSP補充に加えてSPを1回復する（上限8）。その後、自分のSPが相手より多ければ、敵ユニットすべてを気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "When damaged in combat, deal 2 damage back. Unique (at the start of your turn, once per turn for this copy): On odd turns, gain 1 SP after the turn-start refill (maximum 8). Then, if you have more SP than your opponent, stun all enemy units. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_049: {
    jp: "登場時：味方ユニット1体の体力を2回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：敵ユニットがいれば、左から最初の1体を気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、カードを1枚引く。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Restore 2 Health to an allied unit. Unique (at the start of your turn, once per turn for this copy): If any enemy unit is present, stun the leftmost one. If you have more SP than your opponent after the turn-start refill, draw 1 card. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_056: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させる。中央レーンにいるなら、左から最初の敵サポートの耐久を1減らす。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, stun the leftmost enemy unit. If this unit is in the center lane, reduce the leftmost enemy Support’s Durability by 1. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_074: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、カードを1枚引く。中央レーンにいるなら、左から最初の敵ユニットを気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and Health. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, draw 1 card. If this unit is in the center lane, stun the leftmost enemy unit. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_076: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、正面の敵ユニットを気絶させる。このカードを含む味方ユニットすべてにシールド1を付ける。このカード以外の味方は不要。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun the opposing unit in its lane. Give 1 Shield to all allied units, including this one. No other allied units are required. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_080: {
    jp: "登場時：同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このカードを含む味方ユニットすべての攻撃力を次の自分のターン開始時まで+1する。正面の敵ユニットがいれば、気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, give +1 Attack to all allied units, including this one, until the start of your next turn. Stun the enemy unit directly opposite this one, if present. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_086: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させる。中央レーンにいるなら、左から最初の味方ユニットにシールド1を付ける。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, stun the leftmost enemy unit. If this unit is in the center lane, give 1 Shield to the leftmost allied unit. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_094: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：敵ユニットが1体でもいれば、カードを1枚引く。ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させる。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and Health. Unique (at the start of your turn, once per turn for this copy): If any enemy unit is present, draw 1 card. If you have more SP than your opponent after the turn-start refill, stun the leftmost enemy unit. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_HIGH_SCHOOL_HERO_BARD_VACATION: {
    jp: "敵ユニットを退場させた時、カードを1枚引く。各ターン1回。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンにいるなら、敵ユニットすべてを気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、カードを1枚引く。 気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Once each turn, draw a card after defeating an enemy unit. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun all enemy units. If you have more SP than your opponent after the turn-start refill, draw 1 card. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_TSUBASA_BEFORE: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても、敵サポートすべての耐久を1減らす。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, even with tied or lower SP, reduce every enemy Support’s Durability by 1. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_REI_BEFORE: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら左から最初の敵ユニットを気絶させる。奇数ターンなら、レーンに関係なく敵ユニットすべてに2ダメージ。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun the leftmost enemy unit. On odd turns, deal 2 damage to all enemy units regardless of lane. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_SERA_BEFORE: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：自分のライフが10以下なら、このユニットにシールド1。味方ユニットの空き枠があれば、ライフに関係なく敵ユニットすべてに2ダメージ。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): If your Life is 10 or less, give this unit 1 Shield. If an allied unit slot is empty, deal 2 damage to all enemy units regardless of Life.",
  },
  MTCG_MAGIC_HERO_REN_BEFORE: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても、このユニットの体力を1回復する（最大体力まで）。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, even with tied or lower SP, restore 1 Health to this unit (up to its maximum). Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_YAMATO_BEFORE: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：敵ユニットがいれば、左から最初の1体を気絶させる。ターン開始のSP補充後、自分のSPが相手より多ければ、敵ユニットの有無に関係なく敵サポートすべての耐久を1減らす。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): If any enemy units are present, stun the leftmost one. If you have more SP than your opponent after the turn-start refill, reduce every enemy Support’s Durability by 1 whether or not enemy units are present. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_LEON_BEFORE: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットにシールド1。自分のライフが10以下なら、SPに関係なく左から最初の敵サポートの耐久を2減らす。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, give this unit 1 Shield. If your Life is 10 or less, reduce the leftmost enemy Support’s Durability by 2 regardless of SP.",
  },
  MTCG_MAGIC_ENEMY_001: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：このユニットを含む味方ユニットすべてにシールド1を付ける。中央レーンにいるなら、敵サポートすべての耐久を1減らす。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): Give all allied units, including this one, 1 Shield. If this unit is in the center lane, reduce every enemy Support’s Durability by 1.",
  },
  MTCG_MAGIC_ENEMY_003: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても、左から最初の敵サポートの耐久を2減らす。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, even with tied or lower SP, reduce the leftmost enemy Support’s Durability by 2. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_011: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：自分のライフが10以下なら、左から最初の敵ユニットを気絶させる。味方ユニットの空き枠があれば、ライフに関係なく左から最初の敵サポートの耐久を2減らす。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): If your Life is 10 or less, stun the leftmost enemy unit. If an allied unit slot is empty, reduce the leftmost enemy Support’s Durability by 2 regardless of Life. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_013: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方ユニットの空き枠があれば、このユニットを含む味方ユニットすべてにシールド1を付ける。空き枠の有無に関係なく、このユニットの体力を1回復する（最大体力まで）。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If an allied unit slot is empty, give all allied units, including this one, 1 Shield. Restore 1 Health to this unit (up to its maximum) whether or not any allied unit slots are empty.",
  },
  MTCG_MAGIC_ENEMY_021: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても、相手のライフを1減らし、減らせた場合は自分のライフを1回復する（上限20）。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, even with tied or lower SP, reduce your opponent’s Life by 1; if it decreases, restore 1 of your Life (maximum 20). Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_023: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させる。自分のライフが10以下なら、SPに関係なく敵ユニットすべてに2ダメージ。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, stun the leftmost enemy unit. If your Life is 10 or less, deal 2 damage to all enemy units regardless of SP. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_031: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら敵ユニットすべてを気絶させる。奇数ターンなら、レーンに関係なく敵ユニットすべてに2ダメージ。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, stun all enemy units. On odd turns, deal 2 damage to all enemy units regardless of lane. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_ENEMY_041: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方ユニットの空き枠があれば敵ユニットすべてに1ダメージ。このユニットがいる限り、空き枠の有無に関係なく敵サポートすべての耐久を1減らす。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): If an allied unit slot is empty, deal 1 damage to all enemy units. Reduce every enemy Support’s Durability by 1 whether or not any allied unit slots are empty.",
  },
  MTCG_MAGIC_ENEMY_043: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：このユニットを含む味方ユニットすべてにシールド1。中央レーンなら左から最初の敵サポートの耐久を2減らす。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): Give all allied units, including this one, 1 Shield. If this unit is in the center lane, reduce the leftmost enemy Support’s Durability by 2.",
  },
  MTCG_MAGIC_ENEMY_051: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても正面の敵ユニットに2ダメージ。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, deal 2 damage to the opposing unit, even with tied or lower SP. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_ENEMY_053: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：自分のライフが10以下なら敵サポートすべての耐久を1減らす。味方ユニットの空き枠があれば、ライフに関係なくこのユニットの体力を1回復する（最大体力まで）。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If your Life is 10 or less, reduce every enemy Support’s Durability by 1. If an allied unit slot is empty, restore 1 Health to this unit (up to its maximum) regardless of Life.",
  },
  MTCG_MAGIC_ENEMY_061: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：奇数ターンなら敵ユニットすべてに1ダメージ。その後、敵ユニットが残っていれば、偶数ターンでもこのユニットの体力を1回復する（最大体力まで）。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the start of your turn, once per turn for this copy): On odd turns, deal 1 damage to all enemy units. Then, if any enemy unit remains, restore 1 Health to this unit (up to its maximum), even on even turns.",
  },
  MTCG_MAGIC_ENEMY_063: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても敵ユニットすべてに2ダメージ。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Gain +1 Attack while you control support in this lane. Unique (each time your turn begins): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, deal 2 damage to all enemy units, even with tied or lower SP. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_SHIZUKU_VACATION: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンならこのユニットに刻印を付ける。刻印があれば、端のレーンに移っても敵ユニットすべてを気絶させる。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。気絶した敵ユニットは、相手側の次のターン開始時に攻撃可能へ戻らない。",
    en: "Rush. This unit can attack on the turn it is deployed. Unique (at the start of your turn, once per turn for this copy): If this unit is in the center lane, mark this unit. If marked, stun all enemy units, even after moving to an outside lane. Marks remain on the same copy during the battle and are not shared by other copies. Stunned enemies do not ready at the start of their own next turn.",
  },
  MTCG_MAGIC_HERO_SERA_VACATION: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（自分のターン開始時、毎回）：敵ユニットがいればこのユニットに刻印を付ける。刻印があれば、敵がいなくなってもSPを1得る（上限8）。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (each time your turn begins): If any enemy unit is present, mark this unit. If marked, gain 1 SP (maximum 8) even if no enemy units remain. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_SOMA_VACATION: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印があれば、SPが同じか少なくても敵サポートすべての耐久を1減らす。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): If you have more SP than your opponent after the turn-start refill, mark this unit. If marked, reduce every enemy Support’s Durability by 1 even with tied or lower SP. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_MAGIC_HERO_RIKU_VACATION: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン開始時、毎回）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでも通常のドローに加えてカードを1枚引く。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (each time your turn begins): On odd turns, mark this unit. If marked, draw 1 extra card in addition to the normal turn-start draw, even on even turns. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_ELEMENTARY_HERO_MAGE: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（自分のターン終了時、毎回）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでも次の自分のターン終了まで、このユニットの攻撃力+1。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (each time your turn ends): On odd turns, mark this unit. If marked, give this unit +1 Attack through your next turn, even on even turns. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_ELEMENTARY_ENEMY_004: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各ターン1回）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：正面の敵サポートの耐久を1減らす。正面に敵ユニットがいれば、そのユニットに1ダメージ。",
    en: "Once per turn for this copy, draw 1 card after defeating an enemy unit. Unique (at the end of your turn, once per turn for this copy): Reduce the opposing enemy Support’s Durability by 1. If an enemy unit is directly opposite this one, deal 1 damage to it.",
  },
  MTCG_ELEMENTARY_ENEMY_011: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：奇数ターンなら次の自分のターン終了まで、このユニットの最大体力と現在体力+1。味方ユニットの空き枠があれば、偶数ターンでもこのユニットにシールド1。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): On odd turns, give this unit +1 maximum and current Health through your next turn. If an allied unit slot is empty, give this unit 1 Shield even on even turns.",
  },
  MTCG_ELEMENTARY_ENEMY_013: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、毎回）：中央レーンならこのユニットに刻印を付ける。刻印があれば、端のレーンに移ってもこのユニットの体力を1回復（最大体力まで）。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (each time your turn ends): If this unit is in the center lane, mark this unit. If marked, restore 1 Health to this unit (up to maximum Health), even after moving to an outside lane. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_ELEMENTARY_ENEMY_028: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいればカードを1枚引く。奇数ターンなら敵ユニットの有無に関係なく相手ライフを1減らす。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, draw 1 card. On odd turns, reduce enemy Life by 1 regardless of enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_031: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：味方ユニットの空き枠があれば次の自分のターン終了まで、このユニットの攻撃力+1。自分のライフが10以下なら、空き枠の有無に関係なく相手ライフを1減らす。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If an allied unit slot is empty, give this unit +1 Attack through your next turn. If your Life is 10 or less, reduce enemy Life by 1 regardless of empty slots.",
  },
  MTCG_ELEMENTARY_ENEMY_036: {
    jp: "貫通2。対ユニット戦で攻撃力が戦闘前の敵体力＋シールドを上回れば、差を相手ライフに与える（上限2）。 固有効果（自分のターン終了時、毎回）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでも敵ユニットすべてに1ダメージ。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2. In unit combat, deal the excess of your Attack over the defender’s pre-combat Health plus Shield to enemy Life, up to 2. Unique (each time your turn ends): On odd turns, mark this unit. If marked, deal 1 damage to all enemy units, even on even turns. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_ELEMENTARY_ENEMY_041: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のライフが10以下ならこのユニットの体力をさらに1回復（最大体力まで）。ライフに関係なく、左から最初の味方ユニットにシールド1（自身も対象）。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If your Life is 10 or less, restore 1 more Health to this unit (up to maximum Health). Regardless of Life, give 1 Shield to the leftmost allied unit, including this one as a possible target.",
  },
  MTCG_ELEMENTARY_ENEMY_044: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各ターン1回）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：奇数ターンなら左から最初の敵ユニットに1ダメージ。自分のライフが10以下なら相手ライフを1減らし、減らせた場合に自分のライフを1回復（上限20）。",
    en: "Once per turn for this copy, draw 1 card after defeating an enemy unit. Unique (at the end of your turn, once per turn for this copy): On odd turns, deal 1 damage to the leftmost enemy unit. If your Life is 10 or less, reduce enemy Life by 1; if it decreases, restore 1 of your Life (maximum 20).",
  },
  MTCG_ELEMENTARY_ENEMY_046: {
    jp: "貫通2。対ユニット戦で攻撃力が戦闘前の敵体力＋シールドを上回れば、差を相手ライフに与える（上限2）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいれば左から最初の1体を気絶させる。気絶した敵は直後の相手ターン開始時に攻撃できない。自分のライフが10以下なら敵の有無に関係なくSPを1得る（上限8）。",
    en: "Pierce 2. In unit combat, deal the excess of your Attack over the defender’s pre-combat Health plus Shield to enemy Life, up to 2. Unique (at the end of your turn, once per turn for this copy): If any enemy units are present, stun the leftmost one. It cannot ready at the immediately following enemy turn start. If your Life is 10 or less, gain 1 SP (maximum 8) regardless of enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_049: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のライフが10以下なら左から最初の味方ユニットの体力を1回復（自身も対象、最大体力まで）。敵ユニットがいれば、ライフに関係なくSPを1得る（上限8）。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the end of your turn, once per turn for this copy): If your Life is 10 or less, restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health). If any enemy unit is present, gain 1 SP (maximum 8) regardless of Life.",
  },
  MTCG_ELEMENTARY_ENEMY_055: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいればカードを1枚引く。中央レーンなら敵ユニットの有無に関係なく、このユニットを含む味方ユニットすべてにシールド1。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, draw 1 card. In the center lane, give all allied units, including this one, 1 Shield regardless of enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_059: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のライフが10以下なら敵ユニットすべてに1ダメージ。その後、敵ユニットが残っていればSPを1得る（上限8）。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the end of your turn, once per turn for this copy): If your Life is 10 or less, deal 1 damage to all enemy units. Then, if any enemy unit remains, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_068: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいれば左から最初の1体に1ダメージ。味方ユニットの空き枠があれば、敵の有無に関係なくカードを1枚引く。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, deal 1 damage to the leftmost one. If an allied unit slot is empty, draw 1 card regardless of enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_073: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：このユニットを含む味方ユニットすべての体力を1回復する（最大体力まで）。敵ユニットがいれば、敵ユニットすべてに1ダメージ。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): Restore 1 Health to all allied units, including this one (up to maximum Health). If any enemy unit is present, deal 1 damage to all enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_078: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、毎回）：左から最初の味方ユニットの体力を1回復する（自身も対象、最大体力まで）。奇数ターンならカードを1枚引く。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (each time your turn ends): Restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health). On odd turns, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_079: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、毎回）：味方ユニットの空き枠があればこのユニットに刻印を付ける。刻印があれば、自陣が満員になってもSPを1得る（上限8）。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (each time your turn ends): If an allied unit slot is empty, mark this unit. If marked, gain 1 SP (maximum 8) even if all allied unit slots are filled. Marks remain on the same copy during the battle and are not shared by other copies.",
  },
  MTCG_ELEMENTARY_ENEMY_081: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、このユニットを含む味方ユニットすべての体力を1回復する（最大体力まで）。中央レーンなら、SPに関係なくこのユニットを含む味方ユニットすべてにシールド1。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, restore 1 Health to all allied units, including this one (up to maximum Health). In the center lane, give all allied units, including this one, 1 Shield regardless of SP.",
  },
  MTCG_ELEMENTARY_ENEMY_082: {
    jp: "反撃の棘2。ユニット戦でシールドなどを差し引いたダメージを受けた時、相手ユニットの体力を2減らす。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいればカードを1枚引く。味方ユニットの空き枠があれば左から最初の敵ユニットに1ダメージ。",
    en: "Thorns 2. When this unit takes positive combat damage after shields or wards, reduce the opposing unit’s Health by 2. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, draw 1 card. If an allied unit slot is empty, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_ELEMENTARY_ENEMY_084: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各ターン1回）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：左から最初の味方ユニットの体力を1回復する（自身も対象、最大体力まで）。敵ユニットがいれば正面の敵サポートの耐久を1減らす（敵ユニットは別レーンでもよい）。",
    en: "Once per turn for this copy, draw 1 card after defeating an enemy unit. Unique (at the end of your turn, once per turn for this copy): Restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health). If any enemy unit is present, reduce the opposing Support’s Durability by 1, even if the enemy unit is in a different lane.",
  },
  MTCG_ELEMENTARY_ENEMY_093: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、相手ライフを1減らす。自分のライフが10以下なら、SPに関係なく次の自分のターン終了までこのユニットの攻撃力+1。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, reduce enemy Life by 1. If your Life is 10 or less, give this unit +1 Attack through your next turn regardless of SP.",
  },
  MTCG_ELEMENTARY_ENEMY_095: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：このユニットを含む味方ユニットすべての体力を1回復する（最大体力まで）。味方ユニットの空き枠があればSPを1得る（上限8）。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the end of your turn, once per turn for this copy): Restore 1 Health to all allied units, including this one (up to maximum Health). If an allied unit slot is empty, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_101: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、毎回）：奇数ターンならこのユニットに刻印を付ける。刻印があれば、偶数ターンでも敵ユニットすべてを気絶させる。刻印は対戦中の同じ個体に残り、別の同名カードには引き継がれない。気絶した敵は直後の相手ターン開始時に攻撃可能へ戻らない。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (each time your turn ends): On odd turns, mark this unit. If marked, stun all enemy units even on even turns. Marks remain on the same copy during the battle and are not shared by other copies. Stunned enemies do not ready at the immediately following enemy turn start.",
  },
  MTCG_ELEMENTARY_ENEMY_103: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンならこのユニットの体力を1回復（最大体力まで）。自分のライフが10以下なら、レーンに関係なく左から最初の敵ユニットに1ダメージ。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): In the center lane, restore 1 Health to this unit (up to maximum Health). If your Life is 10 or less, deal 1 damage to the leftmost enemy unit regardless of lane.",
  },
  MTCG_ELEMENTARY_ENEMY_105: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいれば左から最初の1体に1ダメージ。自分のライフが10以下なら敵の有無に関係なくこのユニットの体力を1回復（最大体力まで）。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, deal 1 damage to the leftmost one. If your Life is 10 or less, restore 1 Health to this unit (up to maximum Health) regardless of enemy units.",
  },
  MTCG_ELEMENTARY_ENEMY_113: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンなら敵ユニットすべてを気絶させる。ターン終了時点で自分のSPが相手より多ければ、レーンに関係なくカードを1枚引く。気絶した敵は直後の相手ターン開始時に攻撃可能へ戻らない。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): In the center lane, stun all enemy units. If you have more SP than your opponent at turn end, draw 1 card regardless of lane. Stunned enemies do not ready at the immediately following enemy turn start.",
  },
  MTCG_ELEMENTARY_ENEMY_118: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：味方ユニットの空き枠があればカードを1枚引く。ターン終了時点で自分のSPが相手より多ければ、左から最初の味方ユニットの体力を1回復する（自身も対象、最大体力まで）。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (at the end of your turn, once per turn for this copy): If an allied unit slot is empty, draw 1 card. If you have more SP than your opponent at turn end, restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health).",
  },
  MTCG_HIGH_SCHOOL_HERO_LIBRARIAN: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンならカードを1枚引く。ターン終了時点で自分のSPが相手より多ければ、左から最初の味方ユニット（自身も対象）の最大体力と現在体力+1、次の自分のターン終了まで持続。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): In the center lane, draw 1 card. If you have more SP than your opponent at turn end, give +1 maximum and current Health to the leftmost allied unit (including this one as a possible target) through your next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_001: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、相手ライフを1減らす。奇数ターンなら、SPに関係なくカードを1枚引く。",
    en: "Rush. This unit can attack on the turn it is deployed. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, reduce enemy Life by 1. On odd turns, draw 1 card regardless of SP.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_010: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、左から最初の敵サポートの耐久を1減らす。中央レーンならSPの優劣に関係なくSPを2得る（上限8）。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, reduce the leftmost enemy Support’s Durability by 1. In the center lane, gain 2 SP (maximum 8) regardless of SP comparison.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_013: {
    jp: "反撃の棘2。ユニット戦でシールドなどを差し引いたダメージを受けた時、相手ユニットの体力を2減らす。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、敵ユニットすべてを気絶させる。自分のライフが10以下なら、SPに関係なく相手ライフを2減らす。気絶した敵は直後の相手ターン開始時に攻撃可能へ戻らない。",
    en: "Thorns 2. When this unit takes positive combat damage after shields or wards, reduce the opposing unit’s Health by 2. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, stun all enemy units. If your Life is 10 or less, reduce enemy Life by 2 regardless of SP. Stunned enemies do not ready at the immediately following enemy turn start.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_017: {
    jp: "貫通2。対ユニット戦で攻撃力が戦闘前の敵体力＋シールドを上回れば、差を相手ライフに与える（上限2）。 固有効果（自分のターン終了時、毎回）：ターン終了時点で自分のSPが相手より多ければ、このユニットに刻印を付ける。刻印済みならSPで劣っても相手ライフを2減らし、減らせた場合自分のライフを2回復（上限20）。刻印は同じ個体に残り、別の同名カードには引き継がれない。",
    en: "Pierce 2. In unit combat, deal the excess of your Attack over the defender’s pre-combat Health plus Shield to enemy Life, up to 2. Unique (each time your turn ends): If you have more SP than your opponent at turn end, mark this unit. If marked, reduce enemy Life by 2; if it decreases, restore 2 of your Life (maximum 20), even with tied or lower SP. Marks remain on the same copy during the battle, not other copies.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_024: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、このユニットを含む味方ユニットすべての攻撃力+2、次の自分のターン終了まで持続。中央レーンならSPに関係なく相手ライフを2減らす。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, give all allied units, including this one, +2 Attack through your next turn. In the center lane, reduce enemy Life by 2 regardless of SP.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_032: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンなら敵ユニットすべてを気絶させる。ターン終了時点で自分のSPが相手より多ければ、レーンに関係なくSPを2得る（上限8）。気絶した敵は直後の相手ターン開始時に攻撃可能へ戻らない。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): In the center lane, stun all enemy units. If you have more SP than your opponent at turn end, gain 2 SP (maximum 8) regardless of lane. Stunned enemies do not ready at the immediately following enemy turn start.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_040: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、このユニットを含む味方ユニットすべての攻撃力+1、次の自分のターン終了まで持続。奇数ターンなら手札の末尾から1枚捨てる（手札がある場合）。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, give all allied units, including this one, +1 Attack through your next turn. On odd turns, discard the last card in your hand, if any.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_050: {
    jp: "登場時：正面の敵ユニットに1ダメージ。 固有効果（自分のターン終了時、この個体につき各ターン1回）：味方ユニットの空き枠があれば敵ユニットすべてに1ダメージ。ターン終了時点で自分のSPが相手より多ければ、空き枠に関係なく自身にシールド1。",
    en: "Deploy: Deal 1 damage to the opposing unit. Unique (at the end of your turn, once per turn for this copy): If an allied unit slot is empty, deal 1 damage to all enemy units. If you have more SP than your opponent at turn end, give this unit 1 Shield regardless of empty slots.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_054: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンならカードを1枚引く。ターン終了時点で自分のSPが相手より多ければ、左から最初の敵サポートの耐久を1減らす。",
    en: "In the center lane, gain +1 Attack and max Health. Unique (at the end of your turn, once per turn for this copy): In the center lane, draw 1 card. If you have more SP than your opponent at turn end, reduce the leftmost enemy Support’s Durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_062: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、自身を含む味方ユニットすべてにシールド1。中央レーンならSPに関係なくカードを1枚引く。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, give all allied units, including this one, 1 Shield. In the center lane, draw 1 card regardless of SP.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_069: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンなら自身を含む味方ユニットすべてにシールド1。敵ユニットがいればレーンに関係なくカードを1枚引く。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (at the end of your turn, once per turn for this copy): In the center lane, give all allied units, including this one, 1 Shield. If any enemy unit is present, draw 1 card regardless of lane.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_027: {
    jp: "貫通2。対ユニット戦で攻撃力が戦闘前の敵体力＋シールドを上回れば、差を相手ライフに与える（上限2）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：隣の味方ユニット枠に空きがあれば自身を移動する（左優先、枠が離れていれば移動しない）。移動成功時は攻撃可能になる。移動前に中央レーンにいた場合、移動の成否に関係なく左から最初の敵サポートの耐久を2減らす。",
    en: "Pierce 2. In unit combat, deal the excess of your Attack over the defender’s pre-combat Health plus Shield to enemy Life, up to 2. Unique (at the end of your turn, once per turn for this copy): If an adjacent allied unit slot is empty, move this unit there (left first; no move to a distant slot). Successful movement makes it ready. If this unit was in the center lane before movement, reduce the leftmost enemy Support’s Durability by 2, whether or not it moved.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_046: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットがいれば左から最初の敵サポートの耐久を1減らす。その後、隣の味方ユニット枠に空きがあれば自身を移動する（左優先、枠が離れていれば移動しない）。移動成功時は攻撃可能になる。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, reduce the leftmost enemy Support’s Durability by 1. Then, if an adjacent allied unit slot is empty, move this unit there (left first; no move to a distant slot). Successful movement makes it ready.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_078: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンなら左から最初の味方ユニットの体力を1回復（自身も対象、最大体力まで）。ターン終了時点で自分のSPが相手より多ければ、自身を含む味方ユニットすべてにシールド1。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (at the end of your turn, once per turn for this copy): In the center lane, restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health). If you have more SP than your opponent at turn end, give all allied units, including this one, 1 Shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_081: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、敵ユニットすべてを気絶させる。敵ユニットがいればSPに関係なくカードを1枚引く。気絶した敵は直後の相手ターン開始時に攻撃可能へ戻らない。",
    en: "Rush. This unit can attack on the turn it is deployed. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, stun all enemy units. If any enemy unit is present, draw 1 card regardless of SP. Stunned enemies do not ready at the immediately following enemy turn start.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_089: {
    jp: "登場時：このカード以外の左から最初の味方ユニットを2回復（他にいなければ自身、最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、カードを1枚引く。SPに関係なく自身を含む味方ユニットすべてにシールド1。",
    en: "Deploy: Restore 2 Health to the leftmost other allied unit (or this unit if alone), up to maximum Health. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, draw 1 card. Regardless of SP, give all allied units, including this one, 1 Shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_095: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各ターン1回）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：ターン終了時点で自分のSPが相手より多ければ、SPを1得る（上限8）。中央レーンならSPに関係なく敵サポートすべての耐久を1減らす。",
    en: "Once per turn for this copy, draw 1 card after defeating an enemy unit. Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent at turn end, gain 1 SP (maximum 8). In the center lane, reduce every enemy Support’s Durability by 1 regardless of SP.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_101: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン終了時、この個体につき各ターン1回）：奇数ターンならカードを1枚引く。中央レーンなら偶数ターンでもSPを1得る（上限8）。",
    en: "Rush. This unit can attack on the turn it is deployed. Unique (at the end of your turn, once per turn for this copy): On odd turns, draw 1 card. In the center lane, gain 1 SP (maximum 8) even on even turns.",
  },
  MTCG_HIGH_SCHOOL_HERO_CARETAKER_VACATION: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のライフが10以下なら自身を含む味方ユニットすべての体力を1回復（最大体力まで）。ライフに関係なくカードを1枚引く。",
    en: "Regenerate 1 Health at the end of your turn (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If your Life is 10 or less, restore 1 Health to all allied units, including this one (up to maximum Health). Regardless of Life, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_HERO_LIBRARIAN_VACATION: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン終了時、この個体につき各ターン1回）：奇数ターンならカードを1枚引く。中央レーンなら偶数ターンでも左から最初の味方ユニット（自身も対象）の最大体力と現在体力+1、次の自分のターン終了まで持続。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the end of your turn, once per turn for this copy): On odd turns, draw 1 card. In the center lane, give +1 maximum and current Health to the leftmost allied unit (including this one as a possible target) through your next turn, even on even turns.",
  },
  MTCG_HIGH_SCHOOL_HERO_GARDENER_VACATION: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（自分のターン終了時、毎回）：左から最初の味方ユニットの体力を1回復（自身も対象、最大体力まで）。奇数ターンなら次の自分のターン終了までこのユニットの攻撃力+1。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (each time your turn ends): Restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health). On odd turns, give this unit +1 Attack through your next turn.",
  },
  MTCG_MAGIC_HERO_MIRAI_BEFORE: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。自分のライフが10以下なら、このユニットの体力を1回復（最大体力まで）。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If you have more SP than your opponent, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn. If your Life is 10 or lower, restore 1 Health to this unit, up to maximum Health.",
  },
  MTCG_MAGIC_HERO_RIKU_BEFORE: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、毎回）：自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、敵ユニットすべてに2ダメージ。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (each time your turn ends): If you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), deal 2 damage to all enemy units.",
  },
  MTCG_MAGIC_ENEMY_009: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、毎回）：自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、このユニットの体力を1回復（最大体力まで）。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (each time your turn ends): If you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), restore 1 Health to this unit, up to maximum Health.",
  },
  MTCG_MAGIC_ENEMY_019: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：奇数ターンなら、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。敵ユニットが1体以上いれば、偶数ターンでも左から最初の敵サポートの耐久を2減らす。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): On odd turns, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn. If any enemy unit is present, reduce the durability of the leftmost enemy Support by 2. This Support damage can also occur on even turns.",
  },
  MTCG_MAGIC_ENEMY_029: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自身を含む味方ユニットがいれば、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。中央レーンなら、手札の末尾1枚を捨てる（手札がなければ何も捨てない）。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If you control an allied unit (including this one), stun the leftmost enemy unit, preventing its attack on the opponent’s next turn. If this is the center lane, discard the last card in your hand, if any.",
  },
  MTCG_MAGIC_ENEMY_039: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、毎回）：自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (each time your turn ends): If you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), stun all enemy units, preventing their attacks on the opponent’s next turn.",
  },
  MTCG_MAGIC_ENEMY_049: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：敵ユニットが1体以上いれば、自身を含む味方ユニットすべての体力を1回復（最大体力まで）。自分のSPが相手より多ければ、敵ユニットの有無に関係なく敵サポートすべての耐久を1減らす。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If any enemy unit is present, restore 1 Health to every allied unit including this one, up to maximum Health. If you have more SP than your opponent, reduce the durability of every enemy Support by 1, even if no enemy unit is present.",
  },
  MTCG_MAGIC_ENEMY_059: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：中央レーンなら、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。奇数ターンなら、敵ユニットの有無に関係なく左から最初の敵サポートの耐久を2減らす。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): In the center lane, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn. On odd turns, reduce the durability of the leftmost enemy Support by 2. This Support damage does not require an enemy unit.",
  },
  MTCG_MAGIC_HERO_HIYORI_VACATION: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自身を含む味方ユニットがいれば、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、自身を含む味方ユニットすべての体力を1回復（最大体力まで）。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the end of your turn, once per turn for this copy): If you control an allied unit (including this one), add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), restore 1 Health to every allied unit including this one, up to maximum Health.",
  },
  MTCG_MAGIC_HERO_MIRAI_VACATION: {
    jp: "貫通2。攻撃時、攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（自分のターン終了時、毎回）：自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、自身を含む味方ユニットすべての攻撃力+1、次の自分のターン終了まで持続。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (each time your turn ends): If you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), give all allied units including this one +1 Attack through your next turn.",
  },
  MTCG_MAGIC_HERO_MINATO_VACATION: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン終了時、この個体につき各ターン1回）：自分のライフが10以下なら、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、左から最初の味方ユニット（自身も対象）の体力を1回復（最大体力まで）。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (at the end of your turn, once per turn for this copy): If your Life is 10 or lower, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), restore 1 Health to the leftmost allied unit (including this one as a possible target, up to maximum Health).",
  },
  MTCG_ELEMENTARY_ENEMY_008: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方の空きレーンがあれば、このターン中、このユニットの攻撃力+1。さらに隣接する空きレーンに移動し、攻撃可能になる（左右が空いていれば左を優先、離れた枠へは移動しない）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): If you have an empty allied lane, give this unit +1 Attack for this turn. Then move to an adjacent empty lane and become ready to attack (left first if both are free; never jump over an occupied lane).",
  },
  MTCG_ELEMENTARY_ENEMY_015: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方の空きレーンがあれば、このユニットの体力を1回復（最大体力まで）し、このターン中、このユニットの攻撃力+1。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): If you have an empty allied lane, restore 1 Health to this unit (up to maximum Health), then give this unit +1 Attack for this turn.",
  },
  MTCG_ELEMENTARY_ENEMY_017: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方の空きレーンがあれば、隣接する空きレーンに移動し、攻撃可能になる（左右が空いていれば左を優先、離れた枠へは移動しない）。奇数ターンなら移動できなくてもカードを1枚引く。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (at the start of your turn, once per turn for this copy): If you have an empty allied lane, move to an adjacent empty lane and become ready to attack (left first if both are free; never jump over an occupied lane). On odd turns, draw 1 card. Drawing does not require a successful move.",
  },
  MTCG_ELEMENTARY_ENEMY_024: {
    jp: "敵ユニットを倒した時、各ターン1回カードを1枚引く。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、SPを1得る（上限8）。中央レーンならカードを1枚引く。",
    en: "When this unit defeats an enemy unit, draw 1 card once per turn. Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, gain 1 SP (maximum 8). In the center lane, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_026: {
    jp: "貫通2。攻撃時、攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、左から最初の敵ユニットに1ダメージ。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (each time your turn starts): After your turn-start SP refill, if you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_ELEMENTARY_ENEMY_030: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン開始時、この個体につき各ターン1回）：自分のライフが10以下ならカードを1枚引く。ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の味方ユニット（自身も対象）の攻撃力+1（このターン中）。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (at the start of your turn, once per turn for this copy): If your Life is 10 or lower, draw 1 card. After your turn-start SP refill, if you have more SP than your opponent, give +1 Attack to your leftmost allied unit (this one can be the target) for this turn.",
  },
  MTCG_ELEMENTARY_ENEMY_056: {
    jp: "貫通2。攻撃時、攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（自分のターン開始時、毎回）：中央レーンならこの個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (each time your turn starts): In the center lane, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), stun the leftmost enemy unit, preventing its attack on the opponent’s next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_058: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら左から最初の敵ユニットに1ダメージを与え、実際にダメージが通れば自分のライフを1回復（上限20）。味方の空きレーンがあれば、隣接する空きレーンに移動し、攻撃可能になる（左右が空いていれば左を優先、離れた枠へは移動しない）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): In the center lane, deal 1 damage to the leftmost enemy unit, and if damage actually reaches its Health, restore 1 Life (maximum 20). If you have an empty allied lane, move to an adjacent empty lane and become ready to attack (left first if both are free; never jump over an occupied lane).",
  },
  MTCG_ELEMENTARY_ENEMY_069: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、相手ライフを1減らし、自分のライフを1回復（上限20）。さらにこのターン中、このユニットの攻撃力+1。",
    en: "Deploy: deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, reduce enemy Life by 1 and restore 1 of your Life (maximum 20), then give this unit +1 Attack for this turn.",
  },
  MTCG_ELEMENTARY_ENEMY_086: {
    jp: "貫通2。攻撃時、攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら自身を含む味方ユニットすべてにシールド1。正面に敵ユニットがいれば1ダメージ。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (at the start of your turn, once per turn for this copy): In the center lane, give all allied units including this one 1 shield. Deal 1 damage to the opposing unit if present.",
  },
  MTCG_ELEMENTARY_ENEMY_088: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、敵ユニットすべてに1ダメージ。自分のライフが10以下ならカードを1枚引く。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, deal 1 damage to all enemy units. If your Life is 10 or lower, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_100: {
    jp: "速攻。配置したターンでも攻撃できる。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら自身を含む味方ユニットすべての攻撃力+1（このターン中）。ターン開始のSP補充後、自分のSPが相手より多ければ、自身を含む味方ユニットすべてにシールド1。",
    en: "Rush: this unit can attack on the turn it is deployed. Unique (at the start of your turn, once per turn for this copy): In the center lane, give all allied units including this one +1 Attack for this turn. After your turn-start SP refill, if you have more SP than your opponent, give all allied units including this one 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_108: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方の空きレーンがあれば、隣接する空きレーンに移動し、攻撃可能になる（左右が空いていれば左を優先、離れた枠へは移動しない）。ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): If you have an empty allied lane, move to an adjacent empty lane and become ready to attack (left first if both are free; never jump over an occupied lane). After your turn-start SP refill, if you have more SP than your opponent, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_112: {
    jp: "棘2。戦闘で体力にダメージを受けると攻撃した敵に2ダメージ（シールドが全て吸収した時は発動しない）。 固有効果（自分のターン開始時、この個体につき各ターン1回）：味方の空きレーンがあれば、左から最初の敵ユニットに1ダメージを与え、実際にダメージが通れば自分のライフを1回復（上限20）。中央レーンならこのユニットにシールド1。",
    en: "Thorns 2: when combat damage reaches this unit’s Health, deal 2 damage to the attacking enemy (not if the shield absorbs all damage). Unique (at the start of your turn, once per turn for this copy): If you have an empty allied lane, deal 1 damage to the leftmost enemy unit, and if damage actually reaches its Health, restore 1 Life (maximum 20). In the center lane, give this unit 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_006: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵サポートの耐久を1減らす。味方の空きレーンがあれば、カードを1枚引く。",
    en: "Gain +1 Attack while you control support in this lane. Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, reduce the durability of the leftmost enemy Support by 1. If you have an empty allied lane, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_026: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（自分のターン開始時、毎回）：ターン開始のSP補充後、自分のSPが相手より多ければ、この個体に刻印を1つ付ける。この個体に刻印があれば（以前のターンの刻印も有効）、敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Gain +1 Attack while you control support in this lane. Unique (each time your turn starts): After your turn-start SP refill, if you have more SP than your opponent, add 1 mark to this copy. If this copy has a mark (including marks from earlier turns), stun all enemy units, preventing their attacks on the opponent’s next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_034: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら敵ユニットすべてに2ダメージ。ターン開始のSP補充後、自分のSPが相手より多ければ、左から最初の敵サポートの耐久を2減らす。",
    en: "Gain +1 Attack and maximum Health in the center lane. Unique (at the start of your turn, once per turn for this copy): In the center lane, deal 2 damage to all enemy units. After your turn-start SP refill, if you have more SP than your opponent, reduce the durability of the leftmost enemy Support by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_037: {
    jp: "貫通2。攻撃時、攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら敵ユニットすべてに1ダメージ。味方の空きレーンがあれば、SPを1得る（上限8）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (at the start of your turn, once per turn for this copy): In the center lane, deal 1 damage to all enemy units. If you have an empty allied lane, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_060: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、敵サポートすべての耐久を1減らす。中央レーンなら正面の敵ユニットに1ダメージ。",
    en: "Deploy: deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, reduce the durability of every enemy Support by 1. In the center lane, deal 1 damage to the opposing unit.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_064: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンなら自身を含む味方ユニットすべての攻撃力+1（このターン中）。ターン開始のSP補充後、自分のSPが相手より多ければ、SPを1得る（上限8）。",
    en: "Gain +1 Attack and maximum Health in the center lane. Unique (at the start of your turn, once per turn for this copy): In the center lane, give all allied units including this one +1 Attack for this turn. After your turn-start SP refill, if you have more SP than your opponent, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_082: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（自分のターン開始時、この個体につき各ターン1回）：中央レーンならカードを1枚引く。ターン開始のSP補充後、自分のSPが相手より多ければ、SPを1得る（上限8）。",
    en: "Regenerate 1: at the end of your turn, restore 1 Health to this unit (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): In the center lane, draw 1 card. After your turn-start SP refill, if you have more SP than your opponent, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_100: {
    jp: "登場時、同じレーンの敵ユニットに1ダメージ。 固有効果（自分のターン開始時、この個体につき各ターン1回）：ターン開始のSP補充後、自分のSPが相手より多ければ、敵サポートすべての耐久を1減らす。味方の空きレーンがあれば、カードを1枚引く。",
    en: "Deploy: deal 1 damage to the opposing unit. Unique (at the start of your turn, once per turn for this copy): After your turn-start SP refill, if you have more SP than your opponent, reduce the durability of every enemy Support by 1. If you have an empty allied lane, draw 1 card.",
  },
  MTCG_HIGH_SCHOOL_HERO_MAGE_VACATION: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（自分のターン開始時、この個体につき各ターン1回）：敵ユニットが1体以上いれば、敵サポートすべての耐久を1減らす。奇数ターンなら敵ユニットの有無に関係なくカードを1枚引く。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (at the start of your turn, once per turn for this copy): If any enemy unit is present, reduce the durability of every enemy Support by 1. On odd turns, draw 1 card. Drawing does not require an enemy unit.",
  },
  MTCG_ELEMENTARY_HERO_ASSASSIN: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（配置時、この個体につき1戦1回）：このカードを手札から出した後、残りの手札を山札に戻して混ぜ、同じ枚数を引く。手札が残っていなくても、自身にシールド1。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (on deploy, once per battle for this copy): After playing this card, shuffle your remaining hand into your deck and redraw the same number of cards. Give this unit 1 shield even if no hand remains.",
  },
  MTCG_ELEMENTARY_ENEMY_010: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（配置時、この個体につき1戦1回）：敵ユニットが1体以上いれば敵ユニットすべてに1ダメージ。中央レーンなら敵の有無に関係なく自身にシールド1。",
    en: "Rush: can attack on the turn deployed. Unique (on deploy, once per battle for this copy): If any enemy unit is present, deal 1 damage to every enemy unit. In the center lane, give this unit 1 shield even if no enemy is present.",
  },
  MTCG_ELEMENTARY_ENEMY_023: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら左から最初の敵ユニットに1ダメージ。配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（このターン中）。",
    en: "Gain +1 Attack and maximum Health in the center lane. Unique (on deploy, once per battle for this copy): In the center lane, deal 1 damage to the leftmost enemy unit. After paying the deployment cost, if your SP exceeds the opponent’s, give all allied units including this one +1 Attack for this turn.",
  },
  MTCG_ELEMENTARY_ENEMY_027: {
    jp: "直接攻撃に成功すると自分のライフを1回復（上限20）。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方ユニットすべてにシールド1。配置後も味方の空きレーンがあればカードを1枚引く。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, give all allied units including this one 1 shield. If an allied lane remains empty after deployment, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_034: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（配置時、この個体につき1戦1回）：正面の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。中央レーンなら相手ライフを1減らし、自分のライフを1回復（上限20）。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (on deploy, once per battle for this copy): Stun the opposing unit, preventing its attack in the opponent’s next turn. In the center lane, reduce enemy Life by 1 and restore 1 of your Life (maximum 20).",
  },
  MTCG_ELEMENTARY_ENEMY_043: {
    jp: "中央レーンにいる間、攻撃力と最大体力+1。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら自身を含む味方ユニットすべてにシールド1。配置コスト支払い後、自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Gain +1 Attack and maximum Health in the center lane. Unique (on deploy, once per battle for this copy): In the center lane, give all allied units including this one 1 shield. After paying the deployment cost, if your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_047: {
    jp: "直接攻撃に成功すると自分のライフを1回復（上限20）。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら自身を含む味方ユニットすべての最大・現在体力+1（このターン中）。他の味方がいなくてもカードを1枚引く。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (on deploy, once per battle for this copy): In the center lane, give all allied units including this one +1 current and maximum Health for this turn. Draw 1 card even if there are no other allies.",
  },
  MTCG_ELEMENTARY_ENEMY_061: {
    jp: "再生1。自分のターン終了時、このユニットの体力を1回復（最大体力まで）。 固有効果（配置時、この個体につき1戦1回）：自分のライフが10以下なら自身を含む味方ユニットすべての体力を1回復（最大体力まで）。配置コスト支払い後、自分のSPが相手より多ければ左から最初の味方ユニット（自身も対象）の最大・現在体力+1（このターン中）。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (on deploy, once per battle for this copy): If your Life is 10 or lower, restore 1 Health to all allied units including this one (up to maximum Health). After paying the deployment cost, if your SP exceeds the opponent’s, give the leftmost allied unit (possibly this one) +1 current and maximum Health for this turn.",
  },
  MTCG_ELEMENTARY_ENEMY_070: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（配置時、この個体につき1戦1回）：敵ユニットが1体以上いればすべての敵ユニットを気絶させ、次の相手ターンの攻撃を封じ、左から最初の敵サポートの耐久を1減らす。",
    en: "Rush: can attack on the turn deployed. Unique (on deploy, once per battle for this copy): If any enemy unit is present, stun every enemy unit, preventing their attacks in the opponent’s next turn, and reduce the durability of the leftmost enemy Support by 1.",
  },
  MTCG_ELEMENTARY_ENEMY_075: {
    jp: "同じレーンにサポートがある間、攻撃力+1。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方ユニットすべてにシールド1（他の味方がいなくても発動）。配置コスト支払い後、自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Gain +1 Attack while supported in the same lane. Unique (on deploy, once per battle for this copy): Give all allied units including this one 1 shield, even without another ally. After paying the deployment cost, if your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_087: {
    jp: "直接攻撃に成功すると自分のライフを1回復（上限20）。 固有効果（配置時、この個体につき1戦1回）：他の味方がいなくてもSPを1得る（上限8）。この補給後、自分のSPが相手より多ければ自身を含む味方ユニットすべてにシールド1。",
    en: "After a direct attack, restore 1 Life (maximum 20). Unique (on deploy, once per battle for this copy): Gain 1 SP (maximum 8) even without another ally. After that gain, if your SP exceeds the opponent’s, give all allied units including this one 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_094: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（配置時、この個体につき1戦1回）：敵ユニットが1体以上いれば敵サポートすべての耐久を1減らす。配置コスト支払い後、自分のSPが相手より多ければ左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (on deploy, once per battle for this copy): If any enemy unit is present, reduce every enemy Support’s durability by 1. After paying the deployment cost, if your SP exceeds the opponent’s, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn.",
  },
  MTCG_ELEMENTARY_ENEMY_099: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（配置時、この個体につき1戦1回）：基本の登場ダメージの後、隣接する空きレーンに移動し攻撃可能になる（両隣が空いていれば左優先、離れた空き枠には移動しない）。配置コスト支払い後、自分のSPが相手より多ければ移動の成否に関係なくカードを1枚引く。",
    en: "Deploy: deal 1 damage to the opposing unit. Unique (on deploy, once per battle for this copy): After the base deployment damage, move to an adjacent empty allied lane and become ready to attack (left first if both are empty, no jumping over occupied lanes). After paying the deployment cost, if your SP exceeds the opponent’s, draw 1 card even if the move failed.",
  },
  MTCG_ELEMENTARY_ENEMY_104: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。奇数ターンなら敵の有無に関係なくカードを1枚引く。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (on deploy, once per battle for this copy): In the center lane, stun the leftmost enemy unit, preventing its attack on the opponent’s next turn. On odd turns, draw 1 card even if no enemy is present.",
  },
  MTCG_MAGIC_HERO_MADOKA_AFTER: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：隣接する空きレーンへ移動して攻撃可能になる（左右が空いていれば左を優先、遠い空き枠には移動しない）。移動の成否や他の味方の有無に関係なくSPを1得る（上限8）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): Move to an adjacent empty allied lane and become ready to attack (left first if both are free; never jump across an occupied lane). Gain 1 SP (maximum 8) even if no move is possible or no other ally is present.",
  },
  MTCG_MAGIC_HERO_SOMA_AFTER: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンならこの個体に刻印1つを付ける。この個体に刻印があれば自身を含む左から最初の味方ユニットにシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, add 1 mark to this copy. If this copy has a mark, give the leftmost allied unit (possibly this one) 1 shield.",
  },
  MTCG_MAGIC_HERO_ELLIOT_AFTER: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンなら自身を含む味方ユニット全体にシールド1。敵ユニットが1体以上いれば左から最初の味方ユニット（自身も対象）に追加のシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, give every allied unit including this one 1 shield. If any enemy unit is present, give the leftmost allied unit (possibly this one) 1 additional shield.",
  },
  MTCG_MAGIC_ENEMY_006: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンならこの個体に刻印1つを付ける。この個体に刻印があれば自身にシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, add 1 mark to this copy. If this copy has a mark, give this unit 1 shield.",
  },
  MTCG_MAGIC_ENEMY_016: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（このターンと次の自ターン）。自分のライフが10以下なら味方ユニットすべてにシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, give every allied unit including this one +1 Attack for this turn and your next turn. If your Life is 10 or lower, give every allied unit 1 shield.",
  },
  MTCG_MAGIC_ENEMY_026: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンなら相手ライフを1減らし、自分のライフを1回復（上限20）。敵ユニットが1体以上いればSPを1得る（上限8）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, reduce enemy Life by 1 and restore 1 of your Life (maximum 20). If any enemy unit is present, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_ENEMY_036: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンならこの個体に刻印1つを付ける。この個体に刻印があれば左から最初の味方ユニット（自身も対象）の攻撃力+1（このターン中）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, add 1 mark to this copy. If this copy has a mark, give the leftmost allied unit (possibly this one) +1 Attack this turn.",
  },
  MTCG_MAGIC_ENEMY_046: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：自分のライフが10以下なら敵ユニットすべてに1ダメージ。配置後に味方の空きレーンがあれば左から最初の味方ユニット（自身も対象）にシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): If your Life is 10 or lower, deal 1 damage to every enemy unit. If an allied lane remains empty after deployment, give the leftmost allied unit (possibly this one) 1 shield.",
  },
  MTCG_MAGIC_ENEMY_056: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：敵ユニットが1体以上いれば、この個体に刻印1つを付ける。この個体に刻印があれば自身の最大・現在体力+1（このターン中）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): If any enemy unit is present, add 1 mark to this copy. If this copy has a mark, give it +1 current and maximum Health for this turn.",
  },
  MTCG_MAGIC_ENEMY_066: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：奇数ターンならこの個体に刻印1つを付ける。この個体に刻印があれば自身を含む味方ユニットすべてにシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): On odd turns, add 1 mark to this copy. If this copy has a mark, give all allied units including this one 1 shield.",
  },
  MTCG_MAGIC_HERO_REN_VACATION: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方がいるためこの個体に刻印1つを付ける。この個体に刻印があれば左から最初の味方ユニット（自身も対象）にシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): Add 1 mark to this copy (this unit itself satisfies the allied unit requirement). If this copy has a mark, give the leftmost allied unit (possibly this one) 1 shield.",
  },
  MTCG_MAGIC_HERO_AKARI_VACATION_AFTER: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（配置時、この個体につき1戦1回）：敵ユニットが1体以上いれば、この個体に刻印1つを付ける。この個体に刻印があれば敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる（2ターン連続ではない）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (on deploy, once per battle for this copy): If any enemy unit is present, add 1 mark to this copy. If this copy has a mark, stun every enemy unit, preventing its attack on the opponent’s next turn (not for two consecutive turns).",
  },
  MTCG_MAGIC_HERO_MADOKA_VACATION_AFTER: {
    jp: "再生1。自分のターン終了時、自身の体力を1回復（最大体力まで）。 固有効果（配置時、この個体につき1戦1回）：配置後に味方の空きレーンがあれば、この個体に刻印1つを付ける。この個体に刻印があればカードを2枚引く（手札上限9枚）。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (on deploy, once per battle for this copy): If an allied lane remains empty after deployment, add 1 mark to this copy. If this copy has a mark, draw 2 cards (hand limit 9).",
  },
  MTCG_MAGIC_HERO_SOMA_VACATION_AFTER: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ（敵ユニットがいなくても）この個体に刻印1つを付ける。この個体に刻印があれば敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる（2ターン連続ではない）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, add 1 mark to this copy even if no enemy is present. If this copy has a mark, stun every enemy unit, preventing its attack on the opponent’s next turn (not for two consecutive turns).",
  },
  MTCG_MAGIC_HERO_ELLIOT_VACATION_AFTER: {
    jp: "再生1。自分のターン終了時、自身の体力を1回復（最大体力まで）。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方がいるためこの個体に刻印1つを付ける。この個体に刻印があれば自身を含む味方ユニットすべてにシールド2。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (on deploy, once per battle for this copy): Add 1 mark to this copy (this unit itself satisfies the allied unit requirement). If this copy has a mark, give all allied units including this one 2 shield.",
  },
  MTCG_HIGH_SCHOOL_HERO_CHEF: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方ユニットすべての攻撃力+1（このターン中）。自分のライフが10以下ならSPを1得る（上限8）。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (on deploy, once per battle for this copy): Give all allied units including this one +1 Attack for this turn. If your Life is 10 or lower, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_009: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる。中央レーンなら左から最初の敵サポートの耐久を2減らす。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, stun all enemy units, preventing their attacks on the next enemy turn. In the center lane, reduce the durability of the leftmost enemy Support by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_021: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら敵サポートすべての耐久を1減らす。自分のライフが10以下なら自身の最大・現在体力+2（このターンと次の自ターン）。",
    en: "Rush: can attack on the turn deployed. Unique (on deploy, once per battle for this copy): In the center lane, reduce every enemy Support’s durability by 1. If your Life is 10 or lower, gain +2 current and maximum Health for this turn and your next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_029: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら相手ライフを2減らし、自分のライフを2回復（上限20）。配置コスト支払い後、自分のSPが相手より多ければ自身の最大・現在体力+2（このターン中）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): In the center lane, reduce enemy Life by 2 and restore 2 of your Life (maximum 20). After paying the deployment cost, if your SP exceeds the opponent’s, gain +2 current and maximum Health for this turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_039: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら自身を含む味方ユニットすべてにシールド1。配置コスト支払い後、自分のSPが相手より多ければカードを1枚引く（手札上限9枚）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): In the center lane, give every allied unit including this one 1 shield. After paying the deployment cost, if your SP exceeds the opponent’s, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_044: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ敵サポートすべての耐久を1減らす。中央レーンなら正面の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, reduce every enemy Support’s durability by 1. In the center lane, stun the opposing unit in that lane, preventing its attack on the next enemy turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_059: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方全体の攻撃力+1（このターン中）。中央レーンなら自身にシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, give all allied units including this one +1 Attack this turn. In the center lane, give this unit 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_070: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ自身の最大・現在体力+1（このターン中）。正面の敵ユニットが残っていればさらに1ダメージ。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, gain +1 current and maximum Health this turn. If an opposing unit remains in this lane, deal 1 additional damage to it.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_079: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：隣接する味方の空きレーンへ移動して攻撃可能になる（両側が空いていれば左を優先、離れた空き枠には移動しない）。移動の成否に関係なく、配置コスト支払い後に自分のSPが相手より多ければ敵ユニットすべてを気絶させ、次の相手ターンの攻撃を封じる。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): Move to an adjacent empty allied lane and become ready to attack (left first if both are open; cannot jump across an occupied lane). Regardless of movement, if your SP after the deployment cost exceeds the opponent’s, stun all enemy units, preventing their attacks on the next enemy turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_085: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方がいるためカードを1枚引く（手札上限9枚）。配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方全体の攻撃力+1（このターン中）。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (on deploy, once per battle for this copy): Draw 1 card (this unit satisfies the allied unit requirement; hand limit 9). After paying the deployment cost, if your SP exceeds the opponent’s, give all allied units including this one +1 Attack this turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_096: {
    jp: "同じレーンに味方サポートがあれば攻撃力+1。 固有効果（配置時、この個体につき1戦1回）：配置コスト支払い後、自分のSPが相手より多ければ自身を含む味方ユニットすべての体力を1回復（最大体力まで）。中央レーンなら自身にシールド1。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (on deploy, once per battle for this copy): After paying the deployment cost, if your SP exceeds the opponent’s, restore 1 Health to every allied unit including this one (up to maximum Health). In the center lane, give this unit 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_099: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（配置時、この個体につき1戦1回）：中央レーンなら左から最初の敵ユニットを気絶させ、次の相手ターンの攻撃を封じる。配置コスト支払い後、自分のSPが相手より多ければカードを1枚引く（手札上限9枚）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (on deploy, once per battle for this copy): In the center lane, stun the leftmost enemy unit, preventing its attack on the next enemy turn. After paying the deployment cost, if your SP exceeds the opponent’s, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_HERO_CHEF_VACATION: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（配置時、この個体につき1戦1回）：自身を含む味方ユニットすべての最大・現在体力+1（このターン中）。自分のライフが10以下ならSPを1得る（上限8）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (on deploy, once per battle for this copy): Give all allied units including this one +1 current and maximum Health this turn. If your Life is 10 or lower, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_003: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：正面の敵ユニットに1ダメージ。中央レーンなら自身にシールド1。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Deal 1 damage to the opposing unit in this lane. If in the center lane, give this unit 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_009: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身の攻撃力+1（次に行動できる自分のターンまで）。自分のライフが10以下ならカードを1枚引く（手札上限9枚）。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Gain +1 Attack for the next available own-turn action window. If your Life is 10 or lower, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_012: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身にシールド2。隣接する味方の空きレーンへ移動して攻撃可能になる（左右が空いていれば左を優先、遠い空き枠には移動しない）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Give this unit 2 shield. Move to an adjacent empty allied lane and become ready to attack (left first if both are free; cannot jump across an occupied lane).",
  },
  MTCG_ELEMENTARY_ENEMY_016: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：手札を山札に戻して混ぜ、元の手札枚数だけ引き直す。自分のライフが10以下ならさらにカードを1枚引く（手札上限9枚）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Return the hand to the deck, shuffle, and draw the original number of cards. If your Life is 10 or lower, draw 1 more card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_018: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身を含む左から最初の味方ユニットの体力を1回復（最大体力まで）。自身にシールド1。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Restore 1 Health to the leftmost allied unit, possibly this one (up to maximum Health). Give this unit 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_020: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（被弾処理後に生存するたび、全吸収も含む）：自分のライフが10以下ならこの個体に刻印1つを付ける。この個体に刻印があればライフ回復後でも自身の最大・現在体力+1（次に行動できる自分のターンまで）。複数回重なる。",
    en: "Rush: can attack on the turn deployed. Unique (after every damage event while surviving, including fully absorbed hits): If your Life is 10 or lower, add 1 mark to this copy. If this copy has a mark, gain +1 current and maximum Health for the next available own-turn action window, even after Life recovers. Bonuses can stack.",
  },
  MTCG_ELEMENTARY_ENEMY_022: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンならカードを1枚引く（手札上限9枚）。自分のSPが相手より多ければ自身の最大・現在体力+1（次に行動できる自分のターンまで）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, draw 1 card (hand limit 9). If your SP exceeds the opponent’s, gain +1 current and maximum Health for the next available own-turn action window.",
  },
  MTCG_ELEMENTARY_ENEMY_033: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら自身の体力を1回復（最大体力まで）。隣接する味方の空きレーンへ移動して攻撃可能になる（左右が空いていれば左を優先、遠い空き枠には移動しない）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, restore 1 Health to this unit (up to maximum Health). Move to an adjacent empty allied lane and become ready to attack (left first if both are free; cannot jump across an occupied lane).",
  },
  MTCG_ELEMENTARY_ENEMY_038: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければSPを1得る（上限8）。自分のライフが10以下なら自身を含む左から最初の味方ユニットの体力を1回復（最大体力まで）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, gain 1 SP (maximum 8). If your Life is 10 or lower, restore 1 Health to the leftmost allied unit, possibly this one (up to maximum Health).",
  },
  MTCG_ELEMENTARY_ENEMY_045: {
    jp: "同じレーンに味方サポートがあれば攻撃力+1。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：敵ユニットが1体以上いれば自身の攻撃力+1（次に行動できる自分のターンまで）。自分のSPが相手より多ければ自身にシールド1。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If any enemy unit is present, gain +1 Attack for the next available own-turn action window. If your SP exceeds the opponent’s, give this unit 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_050: {
    jp: "速攻。配置したターンから攻撃できる。 固有効果（被弾処理後に生存するたび、全吸収も含む）：奇数ターンならこの個体に刻印1つ。この個体に刻印があれば偶数ターンでも左から最初の敵サポートの耐久を1減らす。",
    en: "Rush: can attack on the turn deployed. Unique (after every damage event while surviving, including fully absorbed hits): On odd turns, add 1 mark to this copy. If it has a mark, reduce the durability of the leftmost enemy Support by 1, even on even turns.",
  },
  MTCG_ELEMENTARY_ENEMY_052: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら自身にシールド2。自分のSPが相手より多ければ左から最初の敵ユニットに1ダメージ。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, give this unit 2 shield. If your SP exceeds the opponent’s, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_ELEMENTARY_ENEMY_063: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存するたび、全吸収も含む）：自分のライフが10以下ならこの個体に刻印1つ。この個体に刻印があればライフ回復後でも相手ライフを1減らし、自分のライフを1回復（上限20）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after every damage event while surviving, including fully absorbed hits): If your Life is 10 or lower, add 1 mark to this copy. If it has a mark, reduce enemy Life by 1 and restore 1 of your Life (maximum 20), even after your Life recovers.",
  },
  MTCG_ELEMENTARY_ENEMY_071: {
    jp: "再生1。自分のターン終了時、自身の体力を1回復（最大体力まで）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下なら相手ライフを1減らして自分のライフを1回復（上限20）。その回復後もライフ10以下なら自身の最大・現在体力+2（次に行動できる自分のターンまで）。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, reduce enemy Life by 1 and restore 1 of your Life (maximum 20). If your Life is still 10 or lower after this recovery, gain +2 current and maximum Health for the next available own-turn action window.",
  },
  MTCG_ELEMENTARY_ENEMY_076: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ相手ライフを1減らす。自分のライフが10以下ならカードを1枚引く（手札上限9枚）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, reduce enemy Life by 1. If your Life is 10 or lower, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_092: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下なら自身にシールド1。奇数ターンならカードを1枚引く（手札上限9枚）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, give this unit 1 shield. On odd turns, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_097: {
    jp: "相手ライフを直接攻撃した時、自分のライフを1回復（上限20）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：敵ユニットがいれば敵ユニットすべてに1ダメージ。自分のライフが10以下なら自身にシールド2。",
    en: "When directly attacking enemy Life, restore 1 of your Life (maximum 20). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If any enemy unit is present, deal 1 damage to every enemy unit. If your Life is 10 or lower, give this unit 2 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_102: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身を含む左から最初の味方ユニットの体力を1回復（最大体力まで）。奇数ターンなら相手ライフを1減らす。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Restore 1 Health to the leftmost allied unit, possibly this one (up to maximum Health). On odd turns, reduce enemy Life by 1.",
  },
  MTCG_ELEMENTARY_ENEMY_107: {
    jp: "相手ライフを直接攻撃した時、自分のライフを1回復（上限20）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身を含む味方ユニットすべてにシールド1。中央レーンなら自身の体力を1回復（最大体力まで）。",
    en: "When directly attacking enemy Life, restore 1 of your Life (maximum 20). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Give every allied unit including this one 1 shield. In the center lane, restore 1 Health to this unit (up to maximum Health).",
  },
  MTCG_ELEMENTARY_ENEMY_116: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：奇数ターンなら敵ユニットすべてに1ダメージ。中央レーンならSPを1得る（上限8）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): On odd turns, deal 1 damage to every enemy unit. In the center lane, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_HERO_MAGE: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ左から最初の敵ユニットに1ダメージ。自分のライフが10以下ならカードを1枚引く（手札上限9枚）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, deal 1 damage to the leftmost enemy unit. If your Life is 10 or lower, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_003: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下ならSPを1得る（上限8）。その補給後に自分のSPが相手より多ければ相手ライフを1減らす。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, gain 1 SP (maximum 8). If your SP then exceeds the opponent’s, reduce enemy Life by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_007: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ敵ユニットすべてに2ダメージ。自分のライフが10以下なら左から最初の敵サポートの耐久を2減らす。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, deal 2 damage to every enemy unit. If your Life is 10 or lower, reduce the durability of the leftmost enemy Support by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_012: {
    jp: "再生1。自分のターン終了時、自身の体力を1回復（最大体力まで）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ自身を含む左から最初の味方ユニットの体力を2回復（最大体力まで）。中央レーンなら正面の敵ユニットに2ダメージを与え、実際に体力ダメージが通れば自分のライフを2回復（上限20）。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, restore 2 Health to the leftmost allied unit, possibly this one (up to maximum Health). In the center lane, deal 2 damage to the opposing unit in that lane and restore 2 of your Life if actual Health damage is dealt (maximum 20).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_014: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下なら敵ユニットすべてに2ダメージ。中央レーンなら自身の攻撃力+2（次に行動できる自分のターンまで）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, deal 2 damage to all enemy units. In the center lane, gain +2 Attack for the next available own-turn action window.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_019: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければカードを2枚引く（手札上限9枚）。中央レーンなら相手ライフを2減らす。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, draw 2 cards (hand limit 9). In the center lane, reduce enemy Life by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_023: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら敵ユニットすべてを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。自分のSPが相手より多ければ左から最初の敵サポートの耐久を2減らす。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, stun every enemy unit, preventing attacks for the remainder of the current enemy turn, if applicable, and during the next enemy turn. If your SP exceeds the opponent’s, reduce the durability of the leftmost enemy Support by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_030: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら自身を含む味方ユニットすべてにシールド2。自分のライフが10以下なら左から最初の敵サポートの耐久を2減らす。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, give all allied units including this one 2 shield. If your Life is 10 or lower, reduce the durability of the leftmost enemy Support by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_033: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければカードを2枚引く（手札上限9枚）。自分のライフが10以下なら、ドロー後の手札の最後のカードを1枚捨てる。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, draw 2 cards (hand limit 9). If your Life is 10 or lower, discard the last card in your hand after drawing.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_035: {
    jp: "各自分のターン1回、敵ユニットを退場させるとカードを1枚引く。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：隣接する味方の空きレーンへ移動して攻撃可能になる（左右が空いていれば左優先、遠い空き枠には移動しない）。自分のSPが相手より多く、移動できず元のレーンに自身が残っていればシールド2（移動成功時は盾が追従しない）。",
    en: "Once per own turn, draw 1 card after defeating an enemy unit. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Move to an adjacent empty allied lane and become ready to attack (left first if both are free; cannot jump across an occupied lane). If your SP exceeds the opponent’s and this unit remains in its original lane because it could not move, give it 2 shield (the shield does not follow successful movement).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_038: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ左から最初の敵サポートの耐久を1減らす。自分のライフが10以下なら自身にシールド1。",
    en: "After a successful direct attack, restore 1 Life (maximum 20). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, reduce the durability of the leftmost enemy Support by 1. If your Life is 10 or lower, give this unit 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_047: {
    jp: "貫通2。攻撃力が敵ユニットの体力とシールドの合計を超えた分（最大2）だけ相手ライフを減らす。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下なら左から最初の敵ユニットを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Pierce 2: when attacking an enemy unit, deal up to 2 excess damage beyond its Health and shield to enemy Life. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, stun the leftmost enemy unit, preventing attacks for the remainder of the current enemy turn, if applicable, and during its next turn. If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_053: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：敵ユニットがいる場合、左から最初の敵サポートの耐久を1減らす。自分のSPが相手より多ければカードを1枚引く（手札上限9枚）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If an enemy unit is present, reduce the durability of the leftmost enemy Support by 1. If your SP exceeds the opponent’s, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_058: {
    jp: "直接攻撃に成功した時、自分のライフを1回復（上限20）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら左から最初の敵ユニットに1ダメージ。自分のライフが10以下ならカードを1枚引く（手札上限9枚）。",
    en: "After a successful direct attack, restore 1 Life (maximum 20). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, deal 1 damage to the leftmost enemy unit. If your Life is 10 or lower, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_066: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身を含む左から最初の味方ユニットにシールド1。自分のSPが相手より多ければ左から最初の敵ユニットを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): Give the leftmost allied unit, possibly this one, 1 shield. If your SP exceeds the opponent’s, stun the leftmost enemy unit, preventing attacks for the remainder of the current enemy turn, if applicable, and during its next turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_072: {
    jp: "再生1。自分のターン終了時、自身の体力を1回復（最大体力まで）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら自身にシールド1。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Regenerate 1: restore 1 Health to this unit at the end of your turn (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, give this unit 1 shield. If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_073: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ敵ユニットすべてに1ダメージ。自分のライフが10以下なら自身の最大体力と現在体力+1（次に行動できる自分のターンまで）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, deal 1 damage to all enemy units. If your Life is 10 or lower, gain +1 maximum and current Health for the next available own-turn action window.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_084: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ敵サポートすべての耐久を1減らす。中央レーンなら自身にシールド1。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, reduce the durability of all enemy Supports by 1. In the center lane, give this unit 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_093: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンなら正面の敵ユニットに1ダメージを与え、実際に体力ダメージが通れば自分のライフを1回復（上限20）。自分のSPが相手より多ければカードを1枚引く（手札上限9枚）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, deal 1 damage to the opposing unit in that lane and restore 1 of your Life if actual Health damage is dealt (maximum 20). If your SP exceeds the opponent’s, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_103: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のSPが相手より多ければ敵ユニットすべてを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。自分のライフが10以下なら相手ライフを1減らし、減らせたら自分のライフを1回復（上限20）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your SP exceeds the opponent’s, stun all enemy units, preventing attacks for the remainder of the current enemy turn, if applicable, and during the next enemy turn. If your Life is 10 or lower, reduce enemy Life by 1 and restore 1 of your Life if it was reduced (maximum 20).",
  },
  MTCG_MAGIC_HERO_HIYORI_AFTER: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：敵ユニットがいる場合に刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身を含む味方ユニットすべての最大体力と現在体力+1（次の行動可能な自分の2ターン中）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): If an enemy unit is present, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give all allied units including this one +1 maximum and current Health for the next two available own-turn action windows.",
  },
  MTCG_MAGIC_HERO_MIRAI_AFTER: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身にシールド1。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give this unit 1 shield.",
  },
  MTCG_MAGIC_HERO_RIKU_AFTER: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：中央レーンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、敵ユニットすべてを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): In the center lane, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, stun all enemy units. This prevents attacks for the remainder of the current enemy turn, if applicable, and during the next enemy turn.",
  },
  MTCG_MAGIC_ENEMY_010: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：中央レーンならSPを1得る。奇数ターンならSPをさらに1得る（いずれも上限8）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): In the center lane, gain 1 SP. On odd-numbered turns, gain another 1 SP (maximum 8 for both).",
  },
  MTCG_MAGIC_ENEMY_020: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：敵ユニットがいる場合に刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、敵サポートすべての耐久を1減らす。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): If an enemy unit is present, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, reduce the durability of all enemy Supports by 1.",
  },
  MTCG_MAGIC_ENEMY_030: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身の攻撃力+1（次に行動できる自分のターンまで）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give this unit +1 Attack for the next available own-turn action window.",
  },
  MTCG_MAGIC_ENEMY_040: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：中央レーンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身を含む味方ユニットすべての体力を1回復（最大体力まで）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): In the center lane, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, restore 1 Health to all allied units including this one (up to maximum Health).",
  },
  MTCG_MAGIC_ENEMY_050: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自身を含む味方ユニットがいる場合、敵ユニットすべてに1ダメージ。中央レーンならSPを1得る（上限8）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If an allied unit is present (including this one), deal 1 damage to all enemy units. In the center lane, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_ENEMY_060: {
    jp: "反射2。戦闘でシールド等の軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身を含む左から最初の味方ユニットにシールド1。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give the leftmost allied unit, possibly this one, 1 shield.",
  },
  MTCG_MAGIC_HERO_REI_VACATION: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。自分・相手それぞれの手番につきこの個体1回）：自分のライフが10以下なら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、敵サポートすべての耐久を1減らす。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; once per copy in each player’s turn): If your Life is 10 or lower, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, reduce the durability of all enemy Supports by 1.",
  },
  MTCG_MAGIC_HERO_SAKUYA_VACATION: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、左から最初の敵ユニットを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, stun the leftmost enemy unit. This prevents attacks for the remainder of the current enemy turn, if applicable, and during the next enemy turn.",
  },
  MTCG_MAGIC_HERO_HIYORI_VACATION_AFTER: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：自分のライフが10以下なら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身を含む味方ユニットすべての最大体力と現在体力+2（次の行動可能な自分の2ターン中）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): If your Life is 10 or lower, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give all allied units including this one +2 maximum and current Health for the next two available own-turn action windows.",
  },
  MTCG_MAGIC_HERO_MIRAI_VACATION_AFTER: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：自分のSPが相手より多ければ刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、自身を含む味方ユニットすべての攻撃力+2（次の行動可能な自分の2ターン中）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): If your SP exceeds the opponent’s, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, give all allied units including this one +2 Attack for the next two available own-turn action windows.",
  },
  MTCG_MAGIC_HERO_RIKU_VACATION_AFTER: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（被弾処理後に生存時、シールドで全吸収した場合も発動対象。被弾ごと）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その被弾から、以後も刻印条件を満たさなくても、敵ユニットすべてを気絶させる。相手手番中は残りの攻撃を封じ、次の相手手番も攻撃できない。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after a damage event while surviving, even when fully absorbed; every damage trigger): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible damage triggers even when the marking condition is no longer met, stun all enemy units. This prevents attacks for the remainder of the current enemy turn, if applicable, and during the next enemy turn.",
  },
  MTCG_ELEMENTARY_ENEMY_002: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば気絶させる（次の相手手番の攻撃を封じる）。奇数ターンならカードを1枚引く。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): Stun the opposing unit in this lane if it remains (prevent its attacks during the next enemy turn). On odd-numbered turns, draw 1 card.",
  },
  MTCG_ELEMENTARY_ENEMY_005: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば追加で1ダメージ。処理後、自分のライフが10以下なら自身にシールド2。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If the opposing unit remains, deal 1 additional damage to it. After that, if your Life is 10 or lower, give this unit 2 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_032: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば追加で1ダメージし、体力ダメージが通った場合のみ自分のライフを1回復（上限20）。その回復後ライフが10以下ならSPを1得る（上限8）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If the opposing unit remains, deal 1 additional damage to it; restore 1 Life only if that deals actual Health damage (maximum 20). If your Life is 10 or lower after that check, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_035: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば気絶させる（次の相手手番の攻撃を封じる）。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): Stun the opposing unit if it remains (prevent its attacks during the next enemy turn). If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_037: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば追加で1ダメージ。中央レーンなら自身の攻撃力+1（現在の自分のターン中）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If the opposing unit remains, deal 1 additional damage to it. In the center lane, give this unit +1 Attack for the current own turn.",
  },
  MTCG_ELEMENTARY_ENEMY_042: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。奇数ターンなら移動の成否に関係なく敵ライフに1ダメージ。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If this unit survives, move into an adjacent empty lane (left first; can attack again). On odd-numbered turns, deal 1 damage to enemy Life whether or not it moved.",
  },
  MTCG_ELEMENTARY_ENEMY_048: {
    jp: "登場時、自身以外の左から最初の味方ユニットの体力を2回復（最大体力まで）。他の味方がいなければ自身を回復。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば自身の最大・現在体力+1（現在の自分のターン中）。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Deploy: restore 2 Health to the leftmost other allied unit, or to this unit if no other ally is present (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, give this unit +1 maximum and current Health for the current own turn. Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_ELEMENTARY_ENEMY_054: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If this unit survives, move into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_064: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば敵ユニットすべてに1ダメージ。奇数ターンなら自身の攻撃力+1（現在の自分のターン中）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, deal 1 damage to all enemy units. On odd-numbered turns, give this unit +1 Attack for the current own turn.",
  },
  MTCG_ELEMENTARY_ENEMY_067: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば気絶させる（次の相手手番の攻撃を封じる）。自分のSPが相手より多ければ正面の敵サポートの耐久を1減らす。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): Stun the opposing unit if it remains (prevent its attacks during the next enemy turn). If your SP exceeds the opponent’s, reduce the opposing Support’s durability by 1.",
  },
  MTCG_ELEMENTARY_ENEMY_072: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば追加で1ダメージし、体力ダメージが通った場合のみ自分のライフを1回復（上限20）。その回復後ライフが10以下なら自身にシールド2。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If the opposing unit remains, deal 1 additional damage to it; restore 1 Life only if that deals actual Health damage (maximum 20). If your Life is 10 or lower after that check, give this unit 2 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_080: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自身を含む味方ユニットすべての攻撃力+1（現在の自分のターン中）。味方に空きレーンがあればSPを1得る（上限8）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): Give all allied units including this one +1 Attack for the current own turn. If any allied unit lane is empty, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_083: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら残っている敵ユニットすべてに1ダメージ。自分のライフが10以下なら自身の攻撃力+1（現在の自分のターン中）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, deal 1 damage to every remaining enemy unit. If your Life is 10 or lower, give this unit +1 Attack for the current own turn.",
  },
  MTCG_ELEMENTARY_ENEMY_085: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが残っていれば左から最初の敵ユニットを気絶させる（次の相手手番の攻撃を封じる）。自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, stun the leftmost enemy unit (prevent its attacks during the next enemy turn). If this unit survives, move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_ELEMENTARY_ENEMY_089: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（現在の自分のターン中）。敵ユニットが残っていれば左から最初の敵を気絶させる（次の相手手番の攻撃を封じる）。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, give all allied units including this one +1 Attack for the current own turn. If any enemy unit remains, stun the leftmost enemy (prevent its attacks during the next enemy turn).",
  },
  MTCG_ELEMENTARY_ENEMY_111: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下ならSPを1得る（上限8）。中央レーンからの攻撃ならカードを1枚引く（手札上限9）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, gain 1 SP (maximum 8). When attacking from the center lane, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_117: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下なら自身の体力を1回復（最大体力まで）。自身が退場していた場合は代わりに自分のライフを1回復（上限20）。生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, restore 1 Health to this unit up to its maximum; if it has been defeated, restore 1 Life instead (maximum 20). If this unit survives, move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_HIGH_SCHOOL_HERO_DODGEBALL: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。自分のSPが相手より多ければカードを1枚引く（手札上限9）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If this unit survives, move into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_011: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば追加で2ダメージ。自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If the opposing unit remains, deal 2 additional damage to it. If this unit survives, move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_022: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければSPを2得る（上限8）。中央レーンからの攻撃なら自身の体力を2回復（最大体力まで）。自身が退場していた場合は代わりに自分のライフを2回復（上限20）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, gain 2 SP (maximum 8). When attacking from the center lane, restore 2 Health to this unit up to its maximum; if it has been defeated, restore 2 Life instead (maximum 20).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_025: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば正面の敵サポートの耐久を2減らす。自分のSPが相手より多ければ残っている左端の敵ユニットに2ダメージ。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, reduce the opposing Support’s durability by 2. If your SP exceeds the opponent’s, deal 2 damage to the leftmost remaining enemy unit.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_028: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ正面に残っている敵ユニットに追加で2ダメージ。中央レーンからの攻撃なら正面の敵サポートの耐久を2減らす。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, deal 2 additional damage to the opposing unit if it remains. When attacking from the center lane, reduce the opposing Support’s durability by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_048: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら自身を含む味方ユニットすべての攻撃力+1（現在の自分のターン中）。味方ユニット（自身を含む）が1体以上残っていればカードを1枚引く（手札上限9）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, give all allied units including this one +1 Attack for the current own turn. If any allied unit remains (including this one), draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_052: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ正面に残っている敵ユニットを気絶させる（次の相手手番の攻撃を封じる）。中央レーンからの攻撃なら正面の敵サポートの耐久を1減らす。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, stun the opposing unit if it remains (prevent its attacks during the next enemy turn). When attacking from the center lane, reduce the opposing Support’s durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_063: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下なら残っている敵ユニットすべてに1ダメージ。自分のSPが相手より多ければ自身の攻撃力+1（現在の自分のターン中）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, deal 1 damage to every remaining enemy unit. If your SP exceeds the opponent’s, give this unit +1 Attack for the current own turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_067: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：正面に敵ユニットが残っていれば気絶させる（次の相手手番の攻撃を封じる）。自分のSPが相手より多ければ自身の攻撃力+1（現在の自分のターン中）。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): Stun the opposing unit if it remains (prevent its attacks during the next enemy turn). If your SP exceeds the opponent’s, give this unit +1 Attack for the current own turn.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_071: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。自分のSPが相手より多ければ敵ライフに1ダメージ。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If this unit survives, move into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s, deal 1 damage to enemy Life.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_077: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下なら自身を含む味方ユニットすべての攻撃力+1（現在の自分のターン中）。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, give all allied units including this one +1 Attack for the current own turn. If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_083: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ正面に残っている敵ユニットに1ダメージ。中央レーンからの攻撃ならカードを1枚引く（手札上限9）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, deal 1 additional damage to the opposing unit if it remains. When attacking from the center lane, draw 1 card (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_090: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ自身の最大・現在体力+1（現在の自分のターン中）。敵ユニットが1体以上残っていれば正面の敵サポートの耐久を1減らす。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, give this unit +1 maximum and current Health for the current own turn. If any enemy unit remains, reduce the opposing Support’s durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_091: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら自身の攻撃力+1（現在の自分のターン中）。自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, give this unit +1 Attack for the current own turn. If this unit survives, move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_097: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら残っている左端の敵ユニットに1ダメージ。自分のSPが相手より多ければ正面の敵サポートの耐久を1減らす。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, deal 1 damage to the leftmost remaining enemy unit. If your SP exceeds the opponent’s, reduce the opposing Support’s durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_102: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ左から最初の敵サポートの耐久を1減らす（敵ユニットの位置に関係なし）。中央レーンからの攻撃なら左端の味方ユニット（自身を含む）の攻撃力+1（現在の自分のターン中）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, reduce the durability of the leftmost enemy Support by 1 regardless of enemy unit positions. When attacking from the center lane, give the leftmost allied unit (possibly this one) +1 Attack for the current own turn.",
  },
  MTCG_HIGH_SCHOOL_HERO_DODGEBALL_VACATION: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：自身が生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。攻撃元が中央レーンなら移動後もSPを1得る（上限8）。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If this unit survives, move into an adjacent empty lane (left first; can attack again). If the original attacking lane was the center, gain 1 SP even after moving (maximum 8).",
  },
  MTCG_MAGIC_HERO_KOHARU_AFTER: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく正面に残った敵ユニットに1ダメージ。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks deal 1 damage to the opposing remaining unit even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_MINATO_AFTER: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下なら残っている敵ユニットすべてを気絶（次の相手手番の攻撃を封じる）。味方に空きレーンがあれば左端の味方ユニット（自身を含む）にシールド1。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, stun all remaining enemy units (prevent attacks during the next enemy turn). If any allied lane is empty, give the leftmost allied unit (possibly this one) 1 shield.",
  },
  MTCG_MAGIC_HERO_SAKUYA_AFTER: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく残っている左端の敵ユニットに1ダメージ。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks deal 1 damage to the leftmost remaining enemy unit even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_008: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身の最大・現在体力+1（現在の自分のターン中）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks give this unit +1 maximum and current Health for the current own turn even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_018: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身を含む味方ユニットすべての攻撃力+1（現在の自分のターン中）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks give all allied units including this one +1 Attack for the current own turn even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_028: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが残っていればすべて気絶させる（次の相手手番の攻撃を封じる）。自分のSPが相手より多ければ自身にシールド1。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy units remain, stun all of them (prevent attacks during the next enemy turn). If your SP exceeds the opponent’s, give this unit 1 shield.",
  },
  MTCG_MAGIC_ENEMY_038: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：中央レーンからの攻撃で生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。奇数ターンなら移動後の左端の味方ユニット（自身を含む）にシールド1。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, if this unit survives, move into an adjacent empty lane (left first; can attack again). On odd-numbered turns, give the leftmost allied unit after movement (possibly this one) 1 shield.",
  },
  MTCG_MAGIC_ENEMY_048: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく敵サポートの左端1枚の耐久を1減らす。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks reduce the leftmost enemy Support’s durability by 1 even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_058: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ残っている敵ユニットすべてに1ダメージ。自分のライフが10以下ならSPを1得る（上限8）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, deal 1 damage to all remaining enemy units. If your Life is 10 or lower, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_HERO_TSUBASA_VACATION: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：自分のSPが相手より多ければ刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく残っている敵ユニットすべてに1ダメージ。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If your SP exceeds the opponent’s, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks deal 1 damage to all remaining enemy units even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_KOHARU_VACATION: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：味方に空きレーンがあれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく、生存していれば隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any allied lane is empty, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks, if it survives, move into an adjacent empty lane (left first; can attack again), even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_YAMATO_VACATION: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく正面に残った敵ユニットに2ダメージ。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks deal 2 damage to the opposing remaining unit even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_SHIZUKU_VACATION_AFTER: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：中央レーンからの攻撃なら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身を含む味方ユニットすべてにシールド2。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): When attacking from the center lane, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks give all allied units including this one 2 shield even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_REI_VACATION_AFTER: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：自分のライフが10以下なら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なくSPを2得る（上限8）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks gain 2 SP (maximum 8) even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_KOHARU_VACATION_AFTER: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：味方に空きレーンがあれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく正面に残った敵ユニットに2ダメージ。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If any allied lane is empty, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks deal 2 damage to the opposing remaining unit even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_REN_VACATION_AFTER: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身を含む味方ユニットすべてにシールド2。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks give all allied units including this one 2 shield even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_MINATO_VACATION_AFTER: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。この個体につき自分の手番1回。退場後も残っている対象への効果は処理）：自分のライフが10以下なら刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身を含む味方ユニットすべての体力を2回復（各最大体力まで）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; once per copy per own turn; effects with remaining valid targets still resolve after this unit is defeated): If your Life is 10 or lower, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks restore 2 Health to all allied units including this one (up to their maximum Health), even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_LEON_VACATION_AFTER: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：自身を含む味方ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく自身を含む味方ユニットすべての攻撃力+2（現在の自分のターン中）。",
    en: "Rush: can attack on the turn deployed. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If any allied unit remains (including this one), add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks give all allied units including this one +2 Attack for the current own turn even if the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_SAKUYA_VACATION_AFTER: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットへの攻撃・反撃処理後、直接攻撃では発動しない。該当する攻撃ごと。退場後も残っている対象への効果は処理）：敵ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、その攻撃から以後も刻印条件に関係なく残っている敵ユニットすべてを気絶させる（次の相手手番の攻撃を封じる）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after attacking an enemy unit and resolving retaliation, not a direct attack; on every eligible attack; effects with remaining valid targets still resolve after this unit is defeated): If any enemy unit remains, add 1 mark. If this copy has at least one mark after that check, on this and later eligible attacks stun all remaining enemy units (prevent attacks during the next enemy turn) even if the marking condition is no longer met.",
  },
  MTCG_ELEMENTARY_ENEMY_014: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自身の体力を2回復（最大体力まで）。自分のライフが10以下なら自身の最大・現在体力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): Restore 2 Health to this unit up to its maximum. If your Life is 10 or lower, give this unit +1 maximum and current Health for the next available own-turn action window (the current one if it is your turn).",
  },
  MTCG_ELEMENTARY_ENEMY_051: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：中央レーンから敵を倒したなら自身を含む味方ユニットすべての攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。奇数ターンならカードを1枚引く（手札上限9）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): When defeating an enemy from the center lane, give all allied units including this one +1 Attack for the next available own-turn action window (the current one if it is your turn). On odd-numbered turns, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_057: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自身の体力を1回復（最大体力まで）。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): Restore 1 Health to this unit up to its maximum. If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_ELEMENTARY_ENEMY_065: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければSPを1得る（上限8）。自分のライフが10以下なら自身を含む味方ユニットすべての攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, gain 1 SP (maximum 8). If your Life is 10 or lower, give all allied units including this one +1 Attack for the next available own-turn action window (the current one if it is your turn).",
  },
  MTCG_ELEMENTARY_ENEMY_114: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のライフが10以下なら左端の味方ユニット（自身を含む）の体力を1回復（最大体力まで）。自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your Life is 10 or lower, restore 1 Health to the leftmost ally (possibly this one) up to its maximum. If your SP exceeds the opponent’s, give all allied units including this one +1 Attack for the next available own-turn action window (the current one if it is your turn).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_005: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自身を含む左端の味方ユニットの攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): Give the leftmost allied unit (possibly this one) +1 Attack for the next available own-turn action window (the current one if it is your turn). If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_015: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければSPを2得る（上限8）。中央レーンから敵を倒したならカードを2枚引く（基本の撃破ドロー後、手札上限9）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, gain 2 SP (maximum 8). When defeating an enemy from the center lane, draw 2 cards after the base defeat draw (hand limit 9).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_036: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ自身の最大・現在体力+2（次に行動できる自分の1ターン中（自手番中ならその手番））。中央レーンから敵を倒したなら左端の敵サポートの耐久を2減らす。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, give this unit +2 maximum and current Health for the next available own-turn action window (the current one if it is your turn). When defeating an enemy from the center lane, reduce the leftmost enemy Support’s durability by 2.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_042: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：中央レーンから敵を倒したならカードを1枚引く（手札上限9）。自分のライフが10以下なら自身を含む味方ユニットすべてにシールド1。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): When defeating an enemy from the center lane, draw 1 card (hand limit 9). If your Life is 10 or lower, give all allied units including this one 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_051: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ左端の敵サポートの耐久を1減らす。自分のライフが10以下なら左端の味方ユニット（自身を含む）の最大・現在体力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。",
    en: "Rush: can attack on the turn deployed. Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, reduce the leftmost enemy Support’s durability by 1. If your Life is 10 or lower, give the leftmost allied unit (possibly this one) +1 maximum and current Health for the next available own-turn action window (the current one if it is your turn).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_055: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：中央レーンから敵を倒したならSPを1得る（上限8）。その後、自分のSPが相手より多ければ左端の味方ユニット（自身を含む）の攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): When defeating an enemy from the center lane, gain 1 SP (maximum 8). Then, if your SP exceeds the opponent’s, give the leftmost allied unit (possibly this one) +1 Attack for the next available own-turn action window (the current one if it is your turn).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_065: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ敵ライフに1ダメージし、自分のライフを1回復（上限20）。中央レーンから敵を倒したなら敵サポートすべての耐久を1減らす。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, deal 1 damage to enemy Life and restore 1 Life (maximum 20). When defeating an enemy from the center lane, reduce every enemy Support’s durability by 1.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_087: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（次に行動できる自分の1ターン中（自手番中ならその手番））。その後、中央レーンから敵を倒したならSPを1得る（上限8）。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, give all allied units including this one +1 Attack for the next available own-turn action window (the current one if it is your turn). Then, when defeating an enemy from the center lane, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_HERO_TSUBASA_AFTER: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ自身を含む味方ユニットすべての攻撃力+1（次の行動可能な自分の2ターン中）。自分のライフが10以下なら基本撃破ドロー後の手札の右端1枚を捨てる。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, give all allied units including this one +1 Attack for two available own-turn action windows. If your Life is 10 or lower, discard the last card in your hand after the base defeat draw.",
  },
  MTCG_MAGIC_HERO_SERA_AFTER: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：敵ユニットが1体以上残っていれば刻印を1加算。この個体に刻印が1つ以上あれば、以後も刻印条件に関係なく自身の最大・現在体力+1（次の行動可能な自分の1ターン中）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If any enemy unit remains, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give it +1 maximum and current Health for one available own-turn action window even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_YAMATO_AFTER: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく自身を含む味方ユニットすべてにシールド1。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give all allied units including this one 1 shield even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_002: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ自身を含む味方ユニットすべてにシールド2。自分のライフが10以下ならSPを1得る（上限8）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, give all allied units including this one 2 shield. If your Life is 10 or lower, gain 1 SP (maximum 8).",
  },
  MTCG_MAGIC_ENEMY_012: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく左端の味方ユニット（自身を含む）にシールド1。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give the leftmost allied unit, possibly this one, 1 shield even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_022: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自身にシールド2。中央レーンから敵を倒したなら左端の味方ユニット（自身を含む）に追加でシールド1。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): Give this unit 2 shield. When defeating an enemy from the center lane, give the leftmost allied unit, possibly this one, 1 additional shield.",
  },
  MTCG_MAGIC_ENEMY_032: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のライフが10以下なら残っている敵ユニットすべてに2ダメージ。味方に空きレーンがあれば自身を含む味方ユニットすべてにシールド1。固有効果で追加撃破しても同じ解決中は再発動しない。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your Life is 10 or lower, deal 2 damage to all remaining enemies. If any allied lane is empty, give all allied units including this one 1 shield. Additional defeats caused by this effect do not retrigger it during the same resolution.",
  },
  MTCG_MAGIC_ENEMY_042: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：奇数ターンなら刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく自身を含む味方ユニットすべての攻撃力+1（次の行動可能な自分の2ターン中）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): On odd-numbered turns, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give all allied units including this one +1 Attack for two available own-turn action windows even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_ENEMY_052: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：中央レーンから敵を倒したなら刻印を1加算。刻印後、正面に敵ユニットがいれば1ダメージ（通常戦闘で正面を倒した直後は対象がいないためダメージは発生しない）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): When defeating an enemy from the center lane, add 1 mark. If this copy has a mark, deal 1 damage to an enemy unit in the same lane if present; in normal combat there is no target immediately after defeating that opposing unit.",
  },
  MTCG_MAGIC_ENEMY_062: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：隣接する空きレーンへ1回移動（左優先、再攻撃可能）。通常戦闘では反撃前に移動すると元のレーンが空き、反撃を受けない。基本撃破ドロー後の手札の右端1枚を捨てる（味方ユニットがいる場合）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): Move once into an adjacent empty lane (left first; can attack again). In normal combat, moving before the counterattack empties the original lane and avoids that counterattack. If an allied unit exists, discard the last card in your hand after the base defeat draw.",
  },
  MTCG_MAGIC_HERO_ELLIOT_VACATION: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく自身を含む味方ユニットすべてにシールド1。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give all allied units including this one 1 shield even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_TSUBASA_VACATION_AFTER: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（自身が生存して敵ユニットを退場させた時、この個体につき各手番1回。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく自身を含む味方ユニットすべての攻撃力+2（次の行動可能な自分の2ターン中）。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (when this unit defeats an enemy unit while still present, once per copy per player turn; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give all allied units including this one +2 Attack for two available own-turn action windows even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_SERA_VACATION_AFTER: {
    jp: "敵ユニットを退場させた時、カードを1枚引く（この個体につき各手番1回）。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：中央レーンから敵を倒したなら刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく自身を含む味方ユニットすべての最大・現在体力+2（次の行動可能な自分の2ターン中）。",
    en: "Draw one card after defeating an enemy unit (once per copy per player turn). Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): When defeating an enemy from the center lane, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats give all allied units including this one +2 maximum and current Health for two available own-turn action windows even when the marking condition is no longer met.",
  },
  MTCG_MAGIC_HERO_YAMATO_VACATION_AFTER: {
    jp: "登場時、正面の敵ユニットに1ダメージ。 固有効果（自身が生存して敵ユニットを退場させた時、該当する撃破ごと。通常戦闘では反撃前に処理、反射で先に自身が退場した場合は不発）：自分のSPが相手より多ければ刻印を1加算。この個体に刻印が1つ以上あれば以後も刻印条件に関係なく残る敵ユニットすべてに2ダメージ。固有効果で退場させた場合も連鎖して再発動する。",
    en: "Deploy: deal 1 damage to the opposing unit in this lane. Unique (when this unit defeats an enemy unit while still present, on every eligible defeat; in normal combat resolves before retaliation, but not if this unit was defeated first by Thorns): If your SP exceeds the opponent’s, add 1 mark. If this copy has at least one mark after that check, on this and later eligible defeats deal 2 damage to all remaining enemy units even when the marking condition is no longer met. Defeats caused by this effect can trigger it again in the same chain.",
  },
  MTCG_HIGH_SCHOOL_HERO_ASSASSIN: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：自分のSPが相手より多ければ左端の敵サポートの耐久を1減らす。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Rush: can attack on the turn deployed. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): If your SP exceeds the opponent’s, reduce the leftmost enemy Support’s durability by 1. Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_ELEMENTARY_ENEMY_007: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：隣接する空きレーンへ移動（左優先、再攻撃可能）。奇数ターンならカードを1枚引く（手札上限9）。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): Move into an adjacent empty lane (left first; can attack again). On odd-numbered turns, draw 1 card (hand limit 9).",
  },
  MTCG_ELEMENTARY_ENEMY_053: {
    jp: "中央レーンにいる間、攻撃力・最大体力+1（現在体力は自動で増えない）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：隣接する空きレーンへ移動（左優先、再攻撃可能）。移動できず中央に残った場合は自身の最大・現在体力+1（現在の自分のターン中）。移動成功時は元レーンに自身がいないため後続強化は不発。",
    en: "In the center lane, gain +1 Attack and maximum Health (current Health does not automatically increase). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): Move into an adjacent empty lane (left first; can attack again). If movement fails and this unit remains in the center, give it +1 maximum and current Health for the current own turn. After a successful move, the subsequent buff fails because it still targets the original lane.",
  },
  MTCG_ELEMENTARY_ENEMY_062: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：中央レーンから直接攻撃したなら敵ライフに追加で1ダメージ。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): When directly attacking from the center, deal 1 additional damage to enemy Life. Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_ELEMENTARY_ENEMY_096: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：自分のSPが相手より多ければカードを1枚引く（手札上限9）。中央レーンから直接攻撃したなら自身の攻撃力+1（現在の自分のターン中）。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): If your SP exceeds the opponent’s, draw 1 card (hand limit 9). When directly attacking from the center, give this unit +1 Attack for the current own turn.",
  },
  MTCG_ELEMENTARY_ENEMY_106: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：味方に空きレーンがあればSPを1得る（上限8）。その後、自分のSPが相手より多ければ自身にシールド1。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): If any allied lane is empty, gain 1 SP (maximum 8). Then, if your SP exceeds the opponent’s, give this unit 1 shield.",
  },
  MTCG_ELEMENTARY_ENEMY_115: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：隣接する空きレーンへ移動（左優先、再攻撃可能）。奇数ターンかつ移動できず元のレーンに残った場合は自身にシールド1。移動成功時は元レーンに自身がいないため後続盾は不発。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): Move into an adjacent empty lane (left first; can attack again). On odd turns, if movement fails and this unit remains in the original lane, give it 1 shield. After a successful move, the shield fails because it still targets the original lane.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_016: {
    jp: "同じレーンに味方サポートがある間、攻撃力+1。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：中央レーンから直接攻撃したなら左端の敵サポートの耐久を2減らす。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Gain +1 Attack while an allied Support occupies this lane. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): When directly attacking from the center, reduce the leftmost enemy Support’s durability by 2. Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_041: {
    jp: "速攻。配置したターンでも攻撃可能。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：中央レーンから直接攻撃したなら敵ライフに追加で1ダメージし、その追加ダメージが通った場合だけ自分のライフを1回復（上限20）。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Rush: can attack on the turn deployed. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): When directly attacking from the center, deal 1 additional damage to enemy Life and restore 1 Life only if that additional damage actually lowers enemy Life (maximum 20). Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_057: {
    jp: "正面の敵ユニットへの攻撃で、攻撃力がその体力とシールドの合計を超えた分だけ相手ライフに追加ダメージ（最大2）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：自分のSPが相手より多ければ敵ライフに追加で1ダメージ。中央レーンから直接攻撃したなら自身を含む味方ユニットすべてにシールド1。",
    en: "Pierce: after attacking an opposing unit, deal excess Attack beyond its Health plus shield to enemy Life (maximum 2). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): If your SP exceeds the opponent’s, deal 1 additional damage to enemy Life. When directly attacking from the center, give all allied units including this one 1 shield.",
  },
  MTCG_HIGH_SCHOOL_ENEMY_092: {
    jp: "自分の手番終了時、体力を1回復（最大体力まで）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：隣接する空きレーンへ移動（左優先、再攻撃可能）。自分のSPが相手より多ければSPを1得る（上限8）。",
    en: "At the end of your turn, restore 1 Health (up to maximum Health). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): Move into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s, gain 1 SP (maximum 8).",
  },
  MTCG_HIGH_SCHOOL_ENEMY_098: {
    jp: "直接攻撃時、自分のライフを1回復（上限20）。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：隣接する空きレーンへ移動（左優先、再攻撃可能）。自分のSPが相手より多く、移動できず元のレーンに残った場合は自身の攻撃力+1（現在の自分のターン中）。移動成功時は後続強化が元レーンを参照するため不発。",
    en: "On a direct attack, restore 1 Life (maximum 20). Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): Move into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s and movement fails, give this unit +1 Attack for the current own turn. After a successful move, the subsequent buff fails because it still targets the original lane.",
  },
  MTCG_HIGH_SCHOOL_HERO_ASSASSIN_VACATION: {
    jp: "反射2。戦闘で軽減後に体力ダメージを受けると攻撃元ユニットの体力を直接2減らす。全吸収・非戦闘ダメージでは反射しない。 固有効果（敵ユニットがいないレーンから敵ライフを直接攻撃した時、基本ダメージの後。この個体につき自分の手番1回）：自分のSPが相手より多ければ敵サポートすべての耐久を1減らす。その後、隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Thorns 2: after actual combat Health damage, directly reduce the damage source unit’s Health by 2. No retaliation for fully absorbed or noncombat damage. Unique (after base direct attack damage to enemy Life from a lane without an enemy unit; once per copy per own turn): If your SP exceeds the opponent’s, reduce every enemy Support’s durability by 1. Then move into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_SUPPORT_JACHI_BOGYAKU: {
    jp: "設置中、同じレーンの味方ユニットの攻撃力+2。 固有効果（サポート設置時、この個体につき1戦1回）：同じレーンに味方ユニットがいれば攻撃力+2（現在の自分のターン中）。中央に設置したなら左端の味方ユニットにシールド1。",
    en: "While installed, the allied unit in this lane gains +2 Attack. Unique (on Support deployment, once per battle for this copy): If an allied unit occupies this lane, give it +2 Attack for the current own turn. When installed in the center, give the leftmost allied unit 1 shield.",
  },
  MTCG_SUPPORT_GOKURAKU_HASU: {
    jp: "相手の手番中、同じレーンの味方ユニットが相手から受ける最初のダメージを1軽減し耐久を1消費（盾で全吸収しても消費）。 固有効果（サポート設置時、この個体につき1戦1回）：同じレーンに味方ユニットがいればシールド1。中央に設置したなら左端の敵ユニットに1ダメージ。",
    en: "During the opponent’s turn, reduce the first damage received by the allied unit in this lane from an active enemy source by 1 and spend 1 durability, even if shield absorbs all damage. Unique (on Support deployment, once per battle for this copy): If an allied unit occupies this lane, give it 1 shield. When installed in the center, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_BOKKO_CHAN: {
    jp: "設置中、同じレーンの味方ユニットの最大体力+2（現在体力は自動で増えない）。 固有効果（サポート設置時、この個体につき1戦1回）：同じレーンに味方ユニットがいれば最大・現在体力+2（現在の自分のターン中）。中央に設置したなら左端の味方ユニットの体力を1回復（最大体力まで）。",
    en: "While installed, the allied unit in this lane gains +2 maximum Health (current Health does not automatically increase). Unique (on Support deployment, once per battle for this copy): If an allied unit occupies this lane, give it +2 maximum and current Health for the current own turn. When installed in the center, restore 1 Health to the leftmost allied unit up to its maximum.",
  },
  MTCG_SUPPORT_HOSHI_PRESENT: {
    jp: "同じレーンの味方ユニットが退場した時、カードを1枚引き、耐久を1減らす（手札上限9でも耐久は消費）。 固有効果（サポート設置時、この個体につき1戦1回）：味方ユニットが1体以上いればカードを1枚引く（手札上限9）。中央に設置したなら左端の味方ユニットの体力を1回復（最大体力まで）。",
    en: "When the allied unit in this lane is defeated, draw 1 card and spend 1 durability (durability is spent even at the hand limit of 9). Unique (on Support deployment, once per battle for this copy): If any allied unit is present, draw 1 card (hand limit 9). When installed in the center, restore 1 Health to the leftmost allied unit up to its maximum.",
  },
  MTCG_SUPPORT_SWEET_CACAO: {
    jp: "自分の手番開始時、同じレーンの味方ユニットの体力を1回復（最大体力まで）。 固有効果（サポート設置時、設置ごと）：中央に設置したなら同じレーンの味方ユニットの体力を1回復（最大体力まで）。味方に空きレーンがあれば左端の味方ユニットにシールド1。",
    en: "At the start of your turn, restore 1 Health to the allied unit in this lane (up to maximum Health). Unique (on Support deployment, on each deployment): When installed in the center, restore 1 Health to the allied unit in that lane up to maximum Health. If any allied lane is empty, give the leftmost allied unit 1 shield.",
  },
  MTCG_SUPPORT_IRON_CYPRESS: {
    jp: "設置中、同じレーンの味方ユニットの攻撃力+2。 固有効果（サポート設置時、設置ごと）：中央に設置したなら同じレーンの味方ユニットの攻撃力+2（現在の自分のターン中）。味方に空きレーンがあれば左端の味方ユニットにシールド1。",
    en: "While installed, the allied unit in this lane gains +2 Attack. Unique (on Support deployment, on each deployment): When installed in the center, give the allied unit in that lane +2 Attack for the current own turn. If any allied lane is empty, give the leftmost allied unit 1 shield.",
  },
  MTCG_SUPPORT_FRAGRANT_JASMINE: {
    jp: "相手の手番中、同じレーンの味方ユニットが相手から受ける最初のダメージを1軽減し耐久を1消費（盾で全吸収しても消費）。 固有効果（サポート設置時、設置ごと）：中央に設置したなら同じレーンの味方ユニットにシールド1。味方に空きレーンがあれば左端の敵ユニットに1ダメージ。",
    en: "During the opponent’s turn, reduce the first damage received by the allied unit in this lane from an active enemy source by 1 and spend 1 durability, even if shield absorbs all damage. Unique (on Support deployment, on each deployment): When installed in the center, give the allied unit in that lane 1 shield. If any allied lane is empty, deal 1 damage to the leftmost enemy unit.",
  },
  MTCG_SUPPORT_IRON_PUMPKIN: {
    jp: "相手の手番中、同じレーンの味方ユニットが相手から受ける最初のダメージを1軽減し耐久を1消費（盾で全吸収しても消費）。 固有効果（同じレーンの味方ユニットが退場した時、このサポート個体につき各手番1回、基本退場ドローより先に処理）：自分のライフが10以下なら刻印を1加算。このサポートに刻印が1つ以上あればその退場から以後も刻印条件に関係なく残る味方ユニットすべてにシールド1。同じダメージで軽減により耐久が0になると退場時効果は不発。",
    en: "During the opponent’s turn, reduce the first damage received by the allied unit in this lane from an active enemy source by 1 and spend 1 durability, even if shield absorbs all damage. Unique (when the allied unit in this lane is defeated, once per Support copy per player turn, before base defeat draw): If your Life is 10 or lower, add 1 mark. If this Support has at least one mark after that check, on this and later eligible defeats give every remaining allied unit 1 shield even when the marking condition is no longer met. If the damage ward consumes the last durability before the defeat, this effect does not trigger.",
  },
  MTCG_SUPPORT_HOT_CHILI: {
    jp: "同じレーンの味方ユニットが退場した時、カードを1枚引き、耐久を1減らす（手札上限9でも耐久は消費）。 固有効果（同じレーンの味方ユニットが退場した時、このサポート個体につき各手番1回、基本退場ドローより先に処理）：味方ユニットが1体以上残っていればカードを2枚引く。自分のライフが10以下なら左端の残っている味方ユニットの体力を1回復（最大体力まで）。その後、基本効果の1枚ドローと耐久消費（手札上限9）。",
    en: "When the allied unit in this lane is defeated, draw 1 card and spend 1 durability (durability is spent even at the hand limit of 9). Unique (when the allied unit in this lane is defeated, once per Support copy per player turn, before base defeat draw): If any allied unit remains, draw 2 cards. If your Life is 10 or lower, restore 1 Health to the leftmost remaining allied unit up to its maximum. Then the base defeat draw and durability cost resolve (hand limit 9).",
  },
  MTCG_SUPPORT_GOLDEN_WHEAT: {
    jp: "設置中、同じレーンの味方ユニットの攻撃力+1。 固有効果（同じレーンの味方ユニットが退場した時、このサポート個体につき各手番1回、基本退場ドローより先に処理）：自分のSPが相手より多ければ残っている味方ユニットすべての攻撃力+1（次の行動可能な自分の1ターン中）。自分のライフが10以下なら左端の敵サポートの耐久を1減らす。",
    en: "While installed, the allied unit in this lane gains +1 Attack. Unique (when the allied unit in this lane is defeated, once per Support copy per player turn, before base defeat draw): If your SP exceeds the opponent’s, give all remaining allied units +1 Attack for one available own-turn action window. If your Life is 10 or lower, reduce the leftmost enemy Support’s durability by 1.",
  },
  MTCG_EVENT_KOKUGO_SYODO: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。移動できず元のレーンに味方ユニットが残っている場合は、そのユニットにシールド1。移動成功時は後続盾が元レーン参照のため不発。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): Move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again). If movement fails and the allied unit remains in the original lane, give it 1 shield; the shield fails after a successful move because it still targets the original lane.",
  },
  MTCG_EVENT_SANSU_ZERO: {
    jp: "指定レーンの味方ユニットにシールド3。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：敵ユニットがいれば味方ユニットすべてにシールド2（指定レーンの基本シールドに加算）。SP支払い後、自分のSPが相手より多ければ指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Give the allied unit in the chosen lane 3 shield. Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If any enemy unit is present, give all allied units 2 shield (in addition to the base shield on the chosen unit). After paying SP, if your SP exceeds the opponent’s, move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_EVENT_RIKA_LITMUS: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：手札へ戻した後も敵ユニットがいれば指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。SP支払い後に自分のSPが相手より多い場合も同じ指定レーンの移動を試みるが、先の移動成功時は元レーンが空くため二重移動はしない。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If an enemy unit remains after returning the target, move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again). If your SP exceeds the opponent’s after paying the cost, also try moving from the same original lane; a successful first move leaves it empty, preventing a double move.",
  },
  MTCG_EVENT_RIKA_WEATHER: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：自分のライフが10以下なら刻印を1加算。刻印後、指定レーンの味方ユニットを隣接する空きレーンへ1回移動（左優先、再攻撃可能）。刻印が付けば移動に失敗してもこのカード種類の固有効果の1戦1回を消費する。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If your Life is 10 or lower, add 1 mark. After marking, move the allied unit in the chosen lane once into an adjacent empty lane (left first; can attack again). Adding the mark consumes the once-per-battle unique use even if movement fails.",
  },
  MTCG_EVENT_SYAKAI_GLOBAL: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：手札へ戻した後も敵ユニットがいれば指定レーンの味方ユニットを隣接する空きレーンへ1回移動（左優先、再攻撃可能）。SP支払い後、自分のSPが相手より多ければ味方ユニットすべての攻撃力+1（現在の自分のターン中）。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If any enemy unit remains after returning the target, move the allied unit in the chosen lane once into an adjacent empty lane (left first; can attack again). After paying SP, if your SP exceeds the opponent’s, give all allied units +1 Attack for the current own turn.",
  },
  MTCG_EVENT_PE_BALL: {
    jp: "指定レーンの味方ユニットの攻撃力・最大体力・現在体力+2（期限なし）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：敵ユニットがいれば味方ユニットすべての攻撃力+1（現在の自分のターン中）。SP支払い後、自分のSPが相手より多ければ指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。",
    en: "Give the allied unit in the chosen lane +2 Attack, maximum Health and current Health with no timed expiration. Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If any enemy unit is present, give all allied units +1 Attack for the current own turn. After paying SP, if your SP exceeds the opponent’s, move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again).",
  },
  MTCG_EVENT_PE_GYM_MAT: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：自分のライフが10以下なら指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。手札へ戻した敵以外にも敵ユニットが残っていれば残る敵すべてに1ダメージ。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): If your Life is 10 or lower, move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again). If any enemy units remain after the target is returned to hand, deal 1 damage to all remaining enemy units.",
  },
  MTCG_EVENT_EVENT_HOME: {
    jp: "指定レーンの敵ユニット（SPコスト3以下）を相手の手札へ戻す（相手の手札9枚なら使用不可）。 固有効果（基本イベント処理後、このカード種類につき1戦1回。実際に固有効果が変化を起こした時だけ消費）：指定レーンの味方ユニットを隣接する空きレーンへ移動（左優先、再攻撃可能）。味方に空きレーンがあり、移動できず元の指定レーンに味方ユニットが残っている場合はシールド1。移動成功時は後続盾が元レーン参照のため不発。",
    en: "Return the enemy unit in the chosen lane to the opponent’s hand if its SP cost is 3 or less. Cannot play when their hand is full (9). Unique (after the base event; once per battle for this card type, consumed only when the unique effect actually changes something): Move the allied unit in the chosen lane into an adjacent empty lane (left first; can attack again). If any allied lane is empty but movement fails and a unit remains in the original chosen lane, give it 1 shield. After a successful move the shield fails because it targets the original lane.",
  },
};
