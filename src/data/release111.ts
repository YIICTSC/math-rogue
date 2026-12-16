const title = 'v1.1.1 島の暮らしと、新しい遊び方';
const changes = [
  ['「ひろがれ学ロアイランド」を追加しました。釣り・虫取り・料理・建築を楽しめるほか、家具1,000点、衣装・小物500点、住人60人を用意しました。', 'Added Gakuro Island: fish, catch bugs, cook, and build, with 1,000 furnishings, 500 outfits and accessories, and 60 residents to meet.', '「ひろがれ がくロアイランド」を ついかしました。つり・むしとり・りょうり・けんちくを たのしめます。かぐ1,000てん、ふくや こもの500てん、じゅうにん60にんを よういしました。'],
  ['RPGオンラインではクリエイトモードの入口を改善し、地球ワールドの道路・建物・車の運転を見直しました。Code Labではブロックを組んでガクロイドを動かせます。', 'RPG Online has a clearer Create Mode entry and improved roads, buildings, and driving in Earth World. In Code Lab, use blocks to program the Gakuroid.', 'RPGオンラインでは クリエイトモードの いりぐちを よくし、ちきゅうワールドの どうろ・たてもの・くるまの うんてんを みなおしました。Code Labでは ブロックを くんで ガクロイドを うごかせます。'],
  ['ミュージッククリエイターをミニゲームから開けます。生ドラムや楽器の音色を追加し、演奏や作曲の操作を改善しました。', 'Open Music Creator from the mini-game menu. Added acoustic drum and instrument sounds and improved the playing and composing controls.', 'ミュージッククリエイターを ミニゲームから ひらけます。なまドラムや がっきの おとを ふやし、えんそうや さっきょくの そうさを よくしました。'],
  ['ミニゲームラッシュの遊びを一新。まなび麻雀には主人公の宣言ボイスを追加し、VRにはシークレットミッションを追加しました。', 'Revamped Mini-game Rush, added protagonist callouts to Learning Mahjong, and introduced Secret Mission in VR.', 'ミニゲームラッシュの あそびを あたらしくしました。まなびまあじゃんでは しゅじんこうが せんげんを はなし、VRには シークレットミッションが ふえました。'],
  ['オンラインサッカーは2人以上で自動でチーム分けし、試合を開始します。対戦中のキャラクターの動きも改善しました。', 'Online soccer now balances teams and starts automatically with two or more players, with smoother character movement during matches.', 'オンラインサッカーは ふたり いじょうで チームに わかれ、じどうで しあいが はじまります。しあいちゅうの キャラクターの うごきも よくしました。'],
  ['ポイント交換に主人公の壁紙を追加。「今日の課題」はタイトル画面から選ぶ方式にし、小学1〜3年生は初回のランキング設定を省略します。', 'Added protagonist wallpapers to the points shop. Start daily assignments from the title screen. Grades 1–3 skip ranking setup on first launch.', 'ポイントこうかんに しゅじんこうの かべがみを ついかしました。「きょうの かだい」は タイトルがめんから えらべます。しょうがく1〜3ねんせいは、はじめの ランキングせっていを とばします。'],
] as const;

export const RELEASE_111 = {title, items: changes.map(([japanese]) => japanese)};
export const RELEASE_111_ENGLISH: Record<string, string> = {
  [title]: 'v1.1.1 Island Life and New Ways to Play',
  ...Object.fromEntries(changes.map(([japanese, english]) => [japanese, english])),
};
export const RELEASE_111_HIRAGANA: Record<string, string> = {
  [title]: 'v1.1.1 しまの くらしと、あたらしい あそびかた',
  ...Object.fromEntries(changes.map(([japanese, , hiragana]) => [japanese, hiragana])),
};
