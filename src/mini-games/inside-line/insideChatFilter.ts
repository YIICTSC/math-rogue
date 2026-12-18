// Small classroom-oriented list. Do not guess intent from normal words or
// forward the original text when an input is declined.
const embedded = [
  '死ね','殺すぞ','ぶっ殺','消え失せろ',
  'きもすぎ','くそやろう','くそばばあ','くそじじい',
  'ちんこ','ちんぽ','まんこ','おめこ','せっくす','えっちしよう','やらせろ',
  'ぽるの','えろどうが','えろがぞう','えーぶいじょゆう',
];
const standalone = new Set(['しね','ころす','ころすぞ','きえろ','きもい','ばか','あほ','くそ','えろ','えっち','おなにー','fuck','shit','bitch','asshole']);
const kana = (value:string) => value.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96));
const compact = (value:string) => value.replace(/[^\p{L}\p{N}]/gu,'');
export function shouldPassInsideInput(text:string):boolean {
  const normalized=kana(text);
  const words=normalized.split(/[^\p{L}\p{N}]+/u);
  const flat=compact(normalized);
  return standalone.has(flat)||words.some(word=>standalone.has(word))||embedded.some(word=>flat.includes(word));
}
