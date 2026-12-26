import { examChapters } from './examChapters';
import { upperConcepts } from './upperConcepts';
import { professionalConcepts } from './professionalConcepts';
import { d, type GeneralProblem } from './utils';
import { GameMode } from '../../types';

// Keep each question independent of its category context for mixed assignments.
const studyConcepts = { ...upperConcepts, ...professionalConcepts };

function review(mode:string, { title, entries }:typeof studyConcepts[keyof typeof studyConcepts]):GeneralProblem[] {
  const language = mode.startsWith('UPPER_GLOBAL_');
  return entries.flatMap(([term, meaning], i) => {
    const other = (entries.length <= 6 ? [1, 2, 3] : [1, 3, 6]).map(offset => entries[(i + offset) % entries.length]);
    const hint = language ? [1, 2].map(k => entries[(i+k)%entries.length].join(' → ')).join('、')
      : '似た用語と比べよう。' + other[0].join(' … ');
    return [
      { question: language ? `${title}：「${meaning}」を表すのはどれ？` : `${title}：次の説明に当てはまるのはどれ？\n${meaning}`,
        answer:term, options:d(term,...other.map(p=>p[0])), hint },
      { question: `${title}：「${term}」の${language?'日本語の意味':'説明'}はどれ？`,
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
