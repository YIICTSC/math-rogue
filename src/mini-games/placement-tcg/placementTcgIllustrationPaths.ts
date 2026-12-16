import { getCardIllustrationPaths } from '../../utils/cardIllustration';

// Only former manifest basenames proved to have a unique canonical match in
// the tracked card-illustrations tree. Keep the legacy URL as a fallback.
const trackedBasenames: Readonly<Record<string, string>> = {
  "3ポイントシュート.webp": "3ポイントシュート.webp",
  "おむすびころりん.webp": "おむすびころりん.webp",
  "おーい、でてこい.webp": "おーい、でてこい.webp",
  "かいけつゾロリ.webp": "かいけつゾロリ.webp",
  "かぐや姫.webp": "かぐや姫.webp",
  "かさじぞう.webp": "かさじぞう.webp",
  "ことわざの知恵.webp": "ことわざの知恵.webp",
  "ごんぎつね.webp": "ごんぎつね.webp",
  "ごんの栗.webp": "ごんの栗.webp",
  "そろばん.webp": "そろばん.webp",
  "どっこいしょ.webp": "どっこいしょ.webp",
  "ねずみの嫁入り.webp": "ねずみの嫁入り.webp",
  "よだかの星.webp": "よだかの星.webp",
  "アルコールランプ.webp": "アルコールランプ.webp",
  "カンダタの叫び.webp": "カンダタの叫び.webp",
  "コンパス円舞.webp": "コンパス円舞.webp",
  "サボテン.webp": "サボテン.webp",
  "スポーツ王.webp": "スポーツ王.webp",
  "ゼロの発見.webp": "ゼロの発見.webp",
  "セロ弾きのゴーシュ.webp": "セロ弾きのゴーシュ.webp",
  "ドッジボール投球.webp": "ドッジボール投球.webp",
  "バザーの掘り出し物.webp": "バザーの掘り出し物.webp",
  "バネの弾力.webp": "バネの弾力.webp",
  "バラ.webp": "バラ.webp",
  "パーセント増量.webp": "パーセント増量.webp",
  "フォークダンス.webp": "フォークダンス.webp",
  "ボッコちゃん.webp": "ボッコちゃん.webp",
  "マグマの噴火.webp": "マグマの噴火.webp",
  "マンドレイク.webp": "マンドレイク.webp",
  "ユグドラシル.webp": "ユグドラシル.webp",
  "七変化のアジサイ.webp": "七変化のアジサイ.webp",
  "二足歩行ロボット.webp": "二足歩行ロボット.webp",
  "倍々ゲーム.webp": "倍々ゲーム.webp",
  "円グラフ.webp": "円グラフ.webp",
  "冬枯れのツバキ.webp": "冬枯れのツバキ.webp",
  "劇薬ワサビ.webp": "劇薬ワサビ.webp",
  "吾輩は猫である.webp": "吾輩は猫である.webp",
  "四つ葉のクローバー.webp": "四つ葉のクローバー.webp",
  "太陽のオレンジ.webp": "太陽のオレンジ.webp",
  "安らぎのラベンダー.webp": "安らぎのラベンダー.webp",
  "幾重のキャベツ.webp": "幾重のキャベツ.webp",
  "斬鉄ダイコン.webp": "斬鉄ダイコン.webp",
  "星のプレゼント.webp": "星のプレゼント.webp",
  "時間どろぼう.webp": "時間どろぼう.webp",
  "朝露のアサガオ.webp": "朝露のアサガオ.webp",
  "殺し屋ですのよ.webp": "殺し屋ですのよ.webp",
  "毒蔦アイビー.webp": "毒蔦アイビー.webp",
  "激辛トウガラシ.webp": "激辛トウガラシ.webp",
  "癒やしのショウガ.webp": "癒やしのショウガ.webp",
  "真紅のモミジ.webp": "真紅のモミジ.webp",
  "禁断のリンゴ.webp": "禁断のリンゴ.webp",
  "窓ぎわのトットちゃん.webp": "窓ぎわのトットちゃん.webp",
  "綿毛のタンポポ.webp": "綿毛のタンポポ.webp",
  "縄跳び.webp": "縄跳び.webp",
  "花咲かじいさん.webp": "花咲かじいさん.webp",
  "芳醇なブドウ.webp": "芳醇なブドウ.webp",
  "虹のプリズム.webp": "虹のプリズム.webp",
  "論理パズル.webp": "論理パズル.webp",
  "走れメロス・ラストスパート.webp": "走れメロス・ラストスパート.webp",
  "跳び箱10段.webp": "跳び箱10段.webp",
  "鉄壁カボチャ.webp": "鉄壁カボチャ.webp",
  "鉄棒の逆上がり.webp": "鉄棒の逆上がり.webp",
  "香華のジャスミン.webp": "香華のジャスミン.webp",
  "魅惑のチューリップ.webp": "魅惑のチューリップ.webp"
};

export const withPlacementTcgTrackedIllustrations = (urls: string[]): string[] => Array.from(new Set(
  urls.flatMap(url => {
    // An absolute or protocol-relative asset host may carry the published
    // legacy aliases rather than this checkout's tracked filenames.
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return [url];
    const match = /^((?:[^?#]*\/)?card-illustrations\/)([^/?#]+)([?#].*)?$/.exec(url);
    if (!match) return [url];
    let name: string;
    try { name = decodeURIComponent(match[2]); }
    catch { return [url]; }
    const tracked = Object.hasOwn(trackedBasenames, name) ? trackedBasenames[name] : undefined;
    return tracked ? [match[1] + encodeURIComponent(tracked) + (match[3] ?? ''), url] : [url];
  }),
));

export const getPlacementTcgIllustrationPaths = (id: string, name: string): string[] =>
  withPlacementTcgTrackedIllustrations(getCardIllustrationPaths(id, name, [name]));
