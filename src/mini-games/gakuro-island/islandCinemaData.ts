export const CINEMA='facility-cinema' as const;
export const CINEMA_NAME=['星灯りシネマ','Starlight Cinema','ほしあかり シネマ'] as const;
export const CINEMA_LOTS=[[11,4],[10,-5],[13,-3],[12,2],[8,-5],[4,4],[6,3],[9,3],[13,4],[3,-4],[5,-3],[7,3],[10,3],[4,-3],[14,2],[2,3]] as const;
export const CINEMA_HOURS=[10,20] as const;
export type CinemaSite=number|'deferred';
export const validCinemaSite=(x:unknown):x is CinemaSite=>x==='deferred'||typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<CINEMA_LOTS.length;
export const FILMS={
 boat:{title:['灯台の合図','The lighthouse signal','とうだいの あいず'], tone:'#4e9fac', scenes:[
  ['小舟が港を出る','A small boat leaves the harbor','こぶねが みなとを でる'],
  ['霧の中で灯台が光る','A lighthouse glows through the fog','きりの なかで とうだいが ひかる'],
  ['小舟が港に戻る','The small boat returns to harbor','こぶねが みなとに もどる']]},
 kite:{title:['風を待つたこ','A kite awaits the wind','かぜを まつ たこ'],tone:'#b87090',scenes:[
  ['地面でたこを組み立てる','Assemble the kite on the ground','じめんで たこを つくる'],
  ['風が来てたこが上がる','A gust lifts the kite','かぜが きて たこが あがる'],
  ['糸を巻いてたこを降ろす','Reel in the kite','いとを まいて たこを おろす']]},
 lantern:{title:['まちのランタン','Lanterns for the square','まちの ランタン'],tone:'#c48659',scenes:[
  ['広場にランタンを運ぶ','Carry lanterns to the square','ひろばに ランタンを はこぶ'],
  ['夕方にランタンをともす','Light them at dusk','ゆうがたに ランタンを ともす'],
  ['光を囲んでみんなで踊る','Everyone dances around the light','ひかりを かこんで みんなで おどる']]},
} as const;
export type Film=keyof typeof FILMS;
export const FILM_IDS=Object.keys(FILMS) as Film[];
export const isFilm=(v:unknown):v is Film=>typeof v==='string'&&Object.hasOwn(FILMS,v);
export type CinemaLog={version:1;watched:Film[]};
export function parseCinemaLog(raw:unknown):CinemaLog|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const x=raw as Record<string,unknown>,w=x.watched;
 if(x.version!==1||!Array.isArray(w)||w.length>FILM_IDS.length||!w.every(isFilm)||new Set(w).size!==w.length)return;
 return {version:1,watched:FILM_IDS.filter(id=>w.includes(id))};
}
export const sameCinemaLog=(a:CinemaLog|undefined,b:CinemaLog|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
