export const ROSTER = [
 {id:'high-school-warrior',name:'反逆の高校生',en:'Rebel',kana:'はんぎゃくの こうこうせい',style:'BALANCE',color:'#f46f54',speed:.084,power:1,reach:1.15,tech:'朝焼けの閃光',techEn:'Daybreak Arc'},
 {id:'high-school-assassin',name:'謎めく転入生',en:'Transfer Student',kana:'なぞめく てんにゅうせい',style:'SPEED',color:'#a394ff',speed:.108,power:.85,reach:1.02,tech:'流星ステップ',techEn:'Meteor Step'},
 {id:'high-school-mage',name:'化学研究会長',en:'Chemistry Captain',kana:'かがく けんきゅうかいちょう',style:'REACH',color:'#50d6fa',speed:.068,power:1.03,reach:1.48,tech:'光輪反応',techEn:'Prism Reaction'},
 {id:'high-school-dodgeball',name:'バスケ部エース',en:'Basketball Ace',kana:'バスケぶ エース',style:'POWER',color:'#ffc54c',speed:.077,power:1.23,reach:1.16,tech:'飛翔の軌跡',techEn:'Skyline Drive'},
 {id:'high-school-caretaker',name:'生物部の先輩',en:'Biology Senior',kana:'せいぶつぶの せんぱい',style:'CONTROL',color:'#75e295',speed:.080,power:.97,reach:1.30,tech:'翠風の輪',techEn:'Verdant Gale'},
 {id:'high-school-bard',name:'放送部ディレクター',en:'Broadcast Director',kana:'ほうそうぶ ディレクター',style:'RHYTHM',color:'#fb90cf',speed:.091,power:.93,reach:1.20,tech:'響奏の波',techEn:'Resonant Wave'},
 {id:'magic-akari',name:'星宮あかり',en:'Akari Hoshimiya',kana:'ほしみや あかり',style:'STAR',color:'#ef6160',speed:.086,power:1.02,reach:1.28,tech:'星冠スタークラウン・リンク',techEn:'Star Crown Link'},
 {id:'magic-hiyori',name:'花咲ひより',en:'Hiyori Hanasaki',kana:'はなさき ひより',style:'BLOOM',color:'#f08ab7',speed:.073,power:.88,reach:1.46,tech:'命花ブルームガーデン',techEn:'Bloom Garden'},
 {id:'magic-ren',name:'朝霧 蓮',en:'Ren Asagiri',kana:'あさぎり れん',style:'WIND',color:'#5fcdeb',speed:.116,power:.92,reach:1.12,tech:'蒼風ストームブレイド',techEn:'Azure Stormblade'},
 {id:'magic-soma',name:'御影 颯真',en:'Soma Mikage',kana:'みかげ そうま',style:'FROST',color:'#8eb8fa',speed:.070,power:1.09,reach:1.48,tech:'氷律フロスト・オーダー',techEn:'Frost Order'},
 {id:'dungeons2-lyria',name:'リリア',en:'Lyria',kana:'リリア',style:'SWORD',color:'#b9b8ff',speed:.090,power:1.12,reach:1.42,tech:'天極グランドクロス',techEn:'Celestial Grand Cross'},
 {id:'dungeons2-aurene',name:'オーレネ',en:'Aurene',kana:'オーレネ',style:'DAWN',color:'#ffe7a5',speed:.067,power:.89,reach:1.60,tech:'聖日の祝祭',techEn:'Festival of the Sun'}
] as const;
export type Hero=typeof ROSTER[number];
/** Numeric indexes of the original six are permanent for all saved campaigns. */
export const HERO_SLUGS=['warrior','assassin','mage','dodgeball','caretaker','bard','akari','hiyori','ren','soma','lyria','aurene'] as const;
export const isClashHero=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<ROSTER.length;
export const HERO_TECH_KANA=['あさやけの せんこう','りゅうせいステップ','こうりん はんのう','ひしょうの きせき','すいふうの わ','きょうそうの なみ','せいかん スタークラウン・リンク','いのちはな ブルームガーデン','そうふう ストームブレイド','ひょうりつ フロスト・オーダー','てんきょく グランドクロス','せいじつの しゅくさい'] as const;
export const portraitPath=(hero:Hero)=>hero.id.startsWith('high-school-')?'sprites/after-school-poker/portraits/'+hero.id+'.webp':'sprites/school-clash/portraits/'+hero.id.split('-').at(-1)+'.webp';
export const portraitColumns=(hero:Hero)=>hero.id.startsWith('high-school-')?6:1;
