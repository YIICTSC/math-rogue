import { examChapters } from './examChapters';
import { upperFocus } from './upperFocus';
import { upperConcepts } from './upperConcepts';
import { professionalConcepts } from './professionalConcepts';
import { d, type GeneralProblem } from './utils';
import { GameMode } from '../../types';

// Keep each question independent of its category context for mixed assignments.
const studyConcepts = { ...upperFocus, ...upperConcepts, ...professionalConcepts };

function review(mode:string, { title, entries }:typeof studyConcepts[keyof typeof studyConcepts]):GeneralProblem[] {
  const reading = mode.startsWith('UPPER_HARD_KANJI_');
  const language = mode.startsWith('UPPER_GLOBAL_');
  return entries.flatMap(([term, meaning], i) => {
    const other = (entries.length <= 6 ? [1, 2, 3] : [1, 3, 6]).map(offset => entries[(i + offset) % entries.length]);
    const hint = language ? [1, 2].map(k => entries[(i+k)%entries.length].join(' → ')).join('、')
      : '似た用語と比べよう。' + other[0].join(' … ');
    return [
      { question: reading ? `${title}：「${meaning}」と読むのはどれ？` : language ? `${title}：「${meaning}」を表すのはどれ？` : `${title}：次の説明に当てはまるのはどれ？\n${meaning}`,
        answer:term, options:d(term,...other.map(p=>p[0])), hint },
      { question: `${title}：「${term}」の${reading?'読み方':language?'日本語の意味':'説明'}はどれ？`,
        answer:meaning, options:d(meaning,...other.map(p=>p[1])), hint },
    ];
  });
}

export const EXTENDED_UPPER_DATA: Record<string,GeneralProblem[]> = Object.fromEntries(
  Object.entries(studyConcepts).map(([mode,unit])=>[mode,review(mode,unit)])
);

function exercise(mode:keyof typeof studyConcepts, question:string, value:number, hint:string, delta=1) {
  const answer=String(value);
  const candidates=[value+delta,value-delta,value+2*delta].map(String);
  EXTENDED_UPPER_DATA[mode].push({question,answer,options:d(answer,...candidates),hint});
}

for(let a=2;a<=9;a++) for(let b=2;b<=9;b++){
  exercise(GameMode.UPPER_STEM_CALC,`f(x) = ${a}x² + ${b}x のとき、f′(2) は？`,4*a+b,'定数倍はそのままにして、x² を微分すると 2x になる。',a);
  exercise(GameMode.UPPER_STEM_CALC,`曲線 y = ${a}x² と x 軸、直線 x = 0、x = ${3*b} で囲まれた部分の面積は？`,9*a*b**3,'x² の原始関数の一つは x³/3。積分の上端と下端での値の差を求めよう。',a*b);
  exercise(GameMode.UPPER_STEM_MATRIX,`行列の第1行が (${a}, 2)、第2行が (3, ${b})。この行列の行列式は？`,a*b-6,'左上と右下の積から、右上と左下の積を引く。',2);
  exercise(GameMode.UPPER_STEM_STAT,`母標準偏差が ${a*b} の母集団から独立に ${b*b} 個抽出する。標本平均の標準誤差は？`,a,'母標準偏差を標本サイズの平方根で割る。');
  exercise(GameMode.UPPER_STEM_MECH,`水平な床で物体に進行方向と同じ向きに一定の力 ${a} N を加え、${b} m 動かした。この力の仕事は何 J？`,a*b,'力と変位が同じ向きなら、力の大きさと移動距離の積になる。',a);
  exercise(GameMode.UPPER_TECH_CIRCUIT,`抵抗 ${a} Ω に直流 ${b} A が流れる。消費電力は何 W？`,a*b*b,'電圧と電流の積を求める。電圧は抵抗と電流の積。',a);
  exercise(GameMode.UPPER_TECH_SOLID,`長さ ${b} m の棒が ${a*b} mm 伸びた。元の長さに対する伸びの割合は何 ‰（千分率）？`,a,'長さの単位をそろえ、伸びを元の長さで割って1000倍する。');
  exercise(GameMode.UPPER_TECH_BUILD,`敷地面積 ${b*100} m²、建築面積 ${a*b*10} m² のとき、建ぺい率は何％？`,a*10,'建築面積を敷地面積で割り、100倍する。',5);
  exercise(GameMode.UPPER_SOC_MICRO,`商品1個に最大 ${(a+b)*100} 円払う意思がある人が、1個を ${100*b} 円で購入。消費者余剰は何円？`,100*a,'支払意思額から実際の価格を引く。',100);
  exercise(GameMode.UPPER_SOC_MACRO,`輸出額 ${a} 兆円、輸入額 ${b} 兆円のとき、純輸出は何兆円？`,a-b,'輸出額から輸入額を引く。赤字なら負の値になる。');
  exercise(GameMode.UPPER_MED_EPID,`病気のある人 ${b*10} 人を検査したら ${a*b} 人が陽性だった。感度は何％？`,a*10,'分母は病気のある人全員、分子はその中で陽性になった人。',5);
  exercise(GameMode.UPPER_TECH_AI,`AIが陽性と予測した ${b*10} 件のうち、実際の陽性は ${a*b} 件。適合率は何％？`,a*10,'陽性と予測した件数を分母にする。',5);
  exercise(GameMode.UPPER_MATH_LIMIT,`n を正の無限大に近づけるとき、(${a}n + ${b}) / (n + 1) の極限は？`,a,'分子と分母を n で割ると、定数を n で割った項は 0 に近づく。');
  exercise(GameMode.UPPER_MATH_SETS,`集合Aの要素数は${a+2}、集合Bの要素数は${b+2}。共通部分の要素数が2なら、和集合の要素数は？`,a+b+2,'両方に含まれる要素を二度数えないようにしよう。');
  exercise(GameMode.UPPER_MATH_PLANE,`底辺が ${2*b} cm、他の2辺がともに ${a+b} cm の二等辺三角形で、底辺以外の2辺の中点を結ぶ線分は何 cm？`,b,'中点連結定理より、残る辺の長さの半分になる。');
}

for (let a = 2; a <= 9; a++) for (let b = 2; b <= 9; b++) {
  exercise(GameMode.PRO_ELEC_CIRCUIT, `直流回路で抵抗 ${a} Ω に ${a*b} V を加えた。電流は何 A？`, b, 'オームの法則より、電圧を抵抗で割る。');
  exercise(GameMode.PRO_FOOD_DIET, `給食で一人分の可食部が ${a*10} g。廃棄率20％の食材で ${b*10} 人分を作る。必要な購入量は何 g？`, a*b*125, '必要な可食部の総量を、可食割合の0.8で割る。', 100);
  exercise(GameMode.PRO_BUILD_SURVEY, `縮尺が ${a*1000} 分の一の図で道の長さが ${b} cm。現地の水平距離は何 m？`, a*b*10, '図上の長さに縮尺の分母を掛け、cmをmに直す。', 10);
  exercise(GameMode.PRO_FIN_BIZ, `固定費 ${a*b*1000} 円、商品一個あたりの限界利益 ${b*100} 円。損益分岐点の販売個数は？`, a*10, '固定費を一個あたりの限界利益で割る。', 5);
  exercise(GameMode.PRO_SERVICE_RETAIL, `売上高 ${(a+b)*10000} 円、売上原価 ${b*10000} 円。粗利益は何円？`, a*10000, '仕入れた商品のうち売れた分の原価を売上高から引く。', 1000);
  exercise(GameMode.PRO_MOVE_DRIVE, `総走行距離 ${b*100} km、空車で走った距離 ${a*b*10} km。実車率は何％？`, 100-a*10, '総走行距離から空車距離を引き、総走行距離で割って百分率にする。', 5);
}

// Both routes use the same questions, but earn credit only for the selected mode.
for (const {mode, sections} of examChapters) {
  const {title, entries} = professionalConcepts[mode];
  const pool = EXTENDED_UPPER_DATA[mode];
  const calculations = pool.slice(entries.length * 2);
  sections.forEach(({mode: sectionMode, topic, scenario, answerIndex, calculations: includeMath}, index) => {
    const [answer, meaning] = entries[answerIndex];
    const alternatives = [1, 2, 3].map(offset => entries[(answerIndex + offset) % entries.length][0]);
    const example = {
      question: `${title}／${topic}：${scenario}\nこの場面に最も合う用語はどれ？`,
      answer, options: d(answer, ...alternatives), hint: meaning,
    };
    // Review contributes two directions per term, with half the terms in each section.
    const start = index * entries.length;
    EXTENDED_UPPER_DATA[sectionMode] = [
      ...pool.slice(start, start + entries.length), example, ...(includeMath ? calculations : []),
    ];
    pool.push(example);
  });
}

// Applied questions use the same unit keys as the corresponding concept cards.
function practice(mode: keyof typeof upperFocus, question: string, hint: string, answer: string, b: string, c: string, e: string) {
  EXTENDED_UPPER_DATA[mode].push({question, hint, answer, options:d(answer,b,c,e)});
}

practice(GameMode.UPPER_MODERN_FOCUS_ARG, '「調べた店はすべて駅前だ。だから市内の店はすべて駅前だ」。この推論を確かめるために最も役立つ調査はどれ？',
  '結論は市内全体に及ぶ。最初の観察がどの地域に偏っていたかを考えよう。',
  '駅から離れた地域にも店があるか調べる','同じ店の営業時間を調べる','駅前の同じ店を毎日数える','駅の開業年を調べる');
practice(GameMode.UPPER_CLASSICS_FOCUS_BIND, '古文「花こそ美し□」で文を結ぶ。シク活用の形容詞として□に入るのはどれ？',
  '「こそ」を受ける結びは已然形。「美しき」は連体形で、ここでは使わない。',
  'けれ','き','く','から');
practice(GameMode.UPPER_ENGLISH_FOCUS_TIME, 'By the time I reached the station yesterday, the train (　) already left. 到着より先に出発していたことを表す語はどれ？',
  '過去の基準時点は駅に着いた時。そこより前の出来事を過去完了で表す。',
  'had','has','will','is');
practice(GameMode.UPPER_INFORMATION_FOCUS_BITS, '横640画素、縦480画素の画像を1画素24ビットで記録する。圧縮せず付加情報もないときの容量はどれ？',
  '1画素は3バイト。640×480×3を1024で割るとKiBになる。',
  '900 KiB','300 KiB','7200 KiB','921600 KiB');
practice(GameMode.UPPER_TRIVIA_FOCUS_TIME, '東京で正午ごろの太陽の高さが一年で最も高くなる頃、シドニーの季節はどれ？',
  '地軸の傾きのため北半球と南半球では季節が逆になる。東京では夏至の頃。',
  '冬','春','夏','秋');
practice(GameMode.UPPER_MATH_FOCUS_SEQ, '階段状に並べたタイルの第n段には2n−1枚ある。上から20段分を正方形に並べ直すと一辺は何枚分？正しいものはどれ？',
  '1枚の周りにL字形に3枚、5枚と足すと正方形が育つ。奇数の和は20²で、一辺はその平方根。',
  '20枚','39枚','40枚','400枚');
practice(GameMode.UPPER_SCIENCE_FOCUS_WAVE, '音速340 m/sの空気中で、幅1 mの開口部を通った後に最も回り込みやすい音はどれ？',
  '波長は速さを振動数で割る。開口幅に比べ波長の長い音ほど回折が目立つ。',
  '170 Hz','680 Hz','1700 Hz','3400 Hz');
practice(GameMode.UPPER_SOCIETY_FOCUS_MAP, '東京から各都市への最短経路の出発方位を地図の中心から読みたい。適する地図はどれ？',
  '中心からの大圏距離と方位を保つ図法を選ぶ。中心をどこに置くかも重要。',
  '東京中心の正距方位図','北極中心の正距方位図','世界の等積図','赤道中心のメルカトル図の直線');
practice(GameMode.UPPER_ESSAY_FOCUS_READ, '支持率が40%から50%に上昇した。元の支持率を基準にした増加率とポイント差の正しい組はどれ？',
  '差は50−40で10ポイント。増加率の分母は元の40なので10÷40。',
  '25%増・10ポイント増','10%増・10ポイント増','20%増・10ポイント増','25%増・25ポイント増');
practice(GameMode.UPPER_PRACTICAL_FOCUS_PAY, '基本給21万円、手当2万円、控除合計3万5000円。ほかに支給や控除がない場合、振込額はどれ？',
  '基本給と手当を合わせた総支給額から控除を一度だけ引く。',
  '19万5000円','17万5000円','23万円','26万5000円');
practice(GameMode.UPPER_ARTS_FOCUS_PHOTO, '同じ明るさの場所で走者の動きを止めて写す。絞りとISO感度が一定なら、最も動体ぶれが小さくなる設定はどれ？',
  '露光時間が短いほど被写体が撮影中に進む距離は短い。写真自体は暗くなる。',
  '1/1000秒','1/250秒','1/60秒','1/15秒');
practice(GameMode.UPPER_WELL_FOCUS_FIT, '持久走の練習前後に全身持久力の変化を比べたい。最も妥当な方法はどれ？',
  '目的に合う測定種目を選び、前後で条件をそろえる。違う能力の点数を直接比べない。',
  '同じ条件の20mシャトルランを前後に実施','前は握力、後は反復横とび','前後とも長座体前屈のみ','練習後だけ持久走を実施');
practice(GameMode.UPPER_CAREER_FOCUS_STOCK, '毎日12個売れ、発注から入荷まで4日かかる。安全在庫15個を確保するときの発注点はどれ？',
  '入荷までに見込む販売数に安全在庫を足す。発注量そのものとは区別する。',
  '63個','48個','33個','60個');
practice(GameMode.UPPER_HUM_FOCUS_ED, '先生が例題を解いて見せ、次はヒントだけを示し、最後は一人で解かせた。支援の変化を最もよく表すのはどれ？',
  '学習者の自立に合わせて一時的な助けを減らしている。',
  '足場かけ','一律の反復練習','順位による選抜','事後の成績判定のみ');
practice(GameMode.UPPER_SOC_FOCUS_SURVEY, '学生1000人のうち昼間部800人、夜間部200人。構成比に合わせて層化抽出で50人を選ぶ方法はどれ？',
  '各層の割合は80%と20%。人数を決めた後も各層内で無作為に選ぶ。',
  '昼40人・夜10人を各部で無作為に選ぶ','昼25人・夜25人を選ぶ','昼間部の先着50人','全員に募集し先着50人');
practice(GameMode.UPPER_STEM_FOCUS_PROB, '公平な硬貨を独立に4回投げる。表がちょうど2回出る確率はどれ？',
  '等確率の並びは16通り。4か所から表の位置を2か所選ぶ組合せは6通り。',
  '3/8','1/16','1/4','1/2');
practice(GameMode.UPPER_TECH_FOCUS_ML, '実際の陽性が50件。モデルが陽性とした40件のうち30件が正しかった。適合率と再現率の順で正しいのはどれ？',
  '適合率は30÷40。再現率は見逃した20件も分母に入れ30÷50。',
  '75%・60%','60%・75%','80%・60%','75%・80%');
practice(GameMode.UPPER_MED_FOCUS_STUDY, '健診で参加者を通勤手段別に分け、5年間の新規発症を比較した。通勤手段は研究者が指定していない。研究の種類はどれ？',
  '発症前の要因から出発しその後を追う観察研究。研究者が介入を割り付けていない。',
  'コホート研究','症例対照研究','横断研究','無作為化比較試験');
practice(GameMode.UPPER_ENV_FOCUS_SOIL, '乾いた土の全体積が500 cm³、土粒子そのものの体積が300 cm³。孔隙率はどれ？',
  '隙間の体積は差の200 cm³。土粒子の体積ではなく全体積で割る。',
  '40%','60%','約67%','約167%');
practice(GameMode.UPPER_GLOBAL_FOCUS_ES, 'スペイン語で「図書館はどこですか」と尋ねたい。¿(　) está la biblioteca? に入るのはどれ？',
  '場所を問う疑問詞を使う。時を問う cuándo とは区別しよう。',
  'Dónde','Cuándo','Quién','Cuánto');
practice(GameMode.UPPER_HARD_KANJI_FOCUS_RAIN, '「朝から雪と雨が混じって降っている」。この降水そのものを表す漢字はどれ？',
  '「みぞれ」を表す一字。氷の粒が降る「あられ」と区別する。',
  '霙','霰','霧','雹');
