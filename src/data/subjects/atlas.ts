import { electricityCases } from './electricityCases';
import { ATLAS_CATEGORIES } from '../atlasCatalog';
import type { GeneralProblem } from './utils';
import { atlasIndex, type AtlasKind } from './atlasIndex';

const titles = new Map<string, string>(ATLAS_CATEGORIES.flatMap(c => c.subModes.map(u => [u.mode, u.name] as const)));

export const atlasRows = (mode:string): string[][] => JSON.parse(atlasIndex[mode][1]);

export function atlasSummary(mode: string) {
  const title = titles.get(mode);
  if (!title) return null;
  const [kind] = atlasIndex[mode];
  const points = atlasRows(mode).map(row => row.join(' … '));
  const goal = kind === 'discovery' ? '名前を隠して特徴から当てよう。次に、もう一つの特徴を自分の言葉で説明しよう。'
    : kind === 'kanji' ? '漢字と読みを確かめよう。Unicodeに載る読みには常用漢字表の表外音訓も含みます。'
    : kind === 'word' || kind === 'territory' ? '日本語と外国語の名前を対にして覚えよう。表記はUnicode CLDRに基づきます。'
    : kind === 'city' ? '市区町村名と読みを対応させよう。出典 Geolonia 住所データ（CC BY 4.0）を加工。'
    : '片方を隠し、対応する言葉を思い出そう。';
  const mistakes = ['似た項目を見比べ、違いを一つ説明してみよう。'];
  const pageSize = kind === 'discovery' ? 2 : 4;
  const pages = Array.from({length: Math.ceil(points.length / pageSize)}, (_, i) => ({
    id: mode + '-' + i, label: title + ' ' + (i + 1), goal, mistakes, points: points.slice(i * pageSize, (i + 1) * pageSize),
  }));
  return {id: mode, title, subtitle: '百科', goal, mistakes, points, pages};
}

function generate(mode: string, title: string): GeneralProblem[] {
  const rows = atlasRows(mode);
  const kind: AtlasKind = atlasIndex[mode][0];
  const language = title.split('・')[0];
  const questions: GeneralProblem[] = [];
  rows.forEach((row, i) => {
    const [a,b,n,english] = row;
    function ask(question: string, column: number, hint: string, choices = rows.map(r=>r[column])) {
      const answer = choices[i];
      const options = [answer];
      // Vary the starting point without changing a question's choices between sessions.
      for (let j=0; j<choices.length && options.length<4; j++) {
        const option = choices[(i*17+column*7+j+1)%choices.length];
        if (!options.includes(option)) options.push(option);
      }
      if (options.length !== 4) throw new Error('Insufficient alternatives: '+mode);
      questions.push({question: question+'どれ？', answer, options, hint});
    }
    switch (kind) {
      case 'discovery':
        ask(`${title}｜「${a}」に当てはまる説明は`, 2, b);
        ask(`${title}｜「${b}」に当てはまるのは`, 0, n);
        break;
      case 'element':
        ask(`「${a}」の元素記号は`,1,'英語名は '+english+'。');
        ask(`元素記号 ${b} の元素名は`,0,'原子番号は '+n+'。');
        ask(`「${a}」の原子番号は`,2,'元素記号は '+b+'。');
        ask(`原子番号 ${n} の元素は`,0,'元素記号は '+b+'。');
        ask(`元素「${a}」の英語名は`,3,'元素記号は '+b+'。');
        ask(`元素の英語名「${english}」に対応する日本語名は`,0,'元素記号は '+b+'。');
        break;
      case 'kanji': {
        const readings = b.split(' ');
        const choices = rows.map(([,list],j) => j===i ? readings[i%readings.length] :
          list.split(' ').find(x => !readings.includes(x)) ?? readings[i%readings.length]);
        ask(`「${a}」の読みとしてUnicodeの日本語読み欄に載るのは`,1,
          '音読みはカタカナ、訓読みはひらがなで考えよう。表外音訓も対象です。',choices);
        break;
      }
      case 'culture':
        ask(`${title}｜「${a}」を手がけた人物は`,1,'活躍した時代や地域に注目しよう。');
        ask(`${title}｜${b}の作品・著作は`,0,'その人物が活躍した時代や地域から考えよう。');
        break;
      case 'history':
        ask(`${title}で「${b}」に当たる年は`,0,'前後の出来事と比べてみよう。');
        ask(`${title}で${a}に起きた出来事は`,1,'同じ時代の出来事を順に思い出そう。');
        break;
      case 'city':
        ask(`${n}の「${a}」の読みは`,1,'郡や区の名前も含めて読もう。');
        ask(`${n}で「${b}」と読む地名は`,0,'地名の先頭と末尾に注目しよう。');
        break;
      case 'code':
        ask(`「${a}」の国・地域コード（ISO 3166-1 英字2文字）は`,1,'英語や現地の呼び名も手がかりになるよ。');
        ask(`ISO 3166-1 の英字2文字コード「${b}」が表す国・地域は`,0,'アルファベットの順番にも注意しよう。');
        break;
      case 'word':
      case 'territory': {
        const topic = kind==='word' ? title : language+'・国と地域';
        ask(`${topic}｜「${a}」に対応する表記は`,1,'Unicode CLDR の名称で答えよう。');
        ask(`${topic}｜「${b}」に対応する日本語名は`,0,'Unicode CLDR の名称で答えよう。');
        break;
      }
      case 'science':
        ask(`${title}｜「${a}」に対応するのは`,1,'名称と記号をセットで思い出そう。');
        ask(`${title}｜「${b}」に対応するのは`,0,'記号の大文字と小文字にも注目しよう。');
    }
  });
  return questions;
}

export function registerAtlas(bank: Record<string, GeneralProblem[]>) {
  for (const [mode,title] of titles) {
    let pool: GeneralProblem[] | undefined;
    Object.defineProperty(bank, mode, {enumerable:true, get: () => pool ??= [...generate(mode,title), ...(electricityCases[mode] ?? [])]});
  }
}
