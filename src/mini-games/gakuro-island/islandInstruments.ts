type Words=readonly [string,string,string];
type Voice={wave:OscillatorType; ratio:number; level:number; decay:number; attack?:number; bend?:number};
type Instrument={id:string;title:Words;description:Words;color:string;voices:readonly Voice[];noise?:{type:BiquadFilterType;hz:number;decay:number;level:number};drum?:boolean;octave?:number;keys?:readonly (readonly string[])[];strength?:readonly number[];bands?:readonly number[];tails?:readonly number[]};
const tone=(wave:OscillatorType,ratio:number,level:number,decay:number,attack=.009,bend?:number):Voice=>({wave,ratio,level,decay,attack,bend});

export const INSTRUMENTS=[
 {id:'kalimba',title:['カリンバ','Kalimba','カリンバ'],description:['指ではじく金属の音板。','Pluck the metal tines.','ゆびで かなぐを はじくよ。'],color:'#be674a',voices:[tone('sine',1,.86,.65),tone('sine',2.76,.31,.16),tone('sine',5.4,.13,.055)]},
 {id:'marimba',title:['マリンバ','Marimba','マリンバ'],description:['木の音板をマレットでたたこう。','Strike the wooden bars with mallets.','きの いたを たたくよ。'],color:'#a36144',voices:[tone('sine',1,.89,.35),tone('sine',4,.29,.095),tone('sine',9.9,.15,.043)]},
 {id:'ocarina',title:['オカリナ','Ocarina','オカリナ'],description:['土笛のやわらかな響き。','A soft tone from a clay vessel flute.','つちぶえの やわらかい おと。'],color:'#357993',voices:[tone('sine',1,.9,.53,.065),tone('sine',2,.15,.32,.08)],noise:{type:'bandpass',hz:1900,decay:.23,level:.12}},
 {id:'handpan',title:['ハンドパン','Handpan','ハンドパン'],description:['丸い金属のくぼみが澄んだ音を出します。','Tap the tuned dents in the steel shell.','まるい くぼみを たたくよ。'],color:'#577d83',voices:[tone('sine',1,.78,1.12),tone('sine',2,.37,.51),tone('sine',3,.25,.28),tone('sine',6.5,.11,.073)]},
 {id:'harp',title:['小さなハープ','Folk harp','ちいさな ハープ'],description:['長い弦ほど低い音。','Longer strings make lower notes.','ながい げんは ひくい おと。'],color:'#c08542',voices:[tone('triangle',1,.57,.91),tone('sine',2,.28,.49),tone('sine',3,.18,.24),tone('sine',4,.09,.16)],octave:-1},
 {id:'glockenspiel',title:['鉄琴','Glockenspiel','てっきん'],description:['金属の音板が高くきらめきます。','Metal bars ring with a bright, high tone.','きんぞくの いたが きらきら ひびくよ。'],color:'#6586af',voices:[tone('sine',1,.62,1.3),tone('sine',2.76,.39,.49),tone('sine',5.4,.16,.23)],octave:1},
 {id:'accordion',title:['アコーディオン','Accordion','アコーディオン'],description:['蛇腹の空気でリードを鳴らします。','Bellows push air through the reeds.','じゃばらで くうきを おくるよ。'],color:'#9b4e65',voices:[tone('sawtooth',.996,.26,.52,.052),tone('triangle',1.006,.37,.53,.065),tone('sine',3,.12,.43,.038)],octave:-1},
 {id:'pluck',title:['ウクレレ','Ukulele','ウクレレ'],description:['4本の弦の軽やかな響き。','Four strings with a light, dry pluck.','４ほんの げんを はじくよ。'],color:'#a86634',voices:[tone('triangle',1,.71,.42),tone('sine',2,.36,.23),tone('sine',3,.14,.11),tone('sine',6,.19,.066)]},
 {id:'taiko',title:['和太鼓','Taiko','わだいこ'],description:['打つ場所で低い一打から縁の音まで。','Try the low center hits and bright rim strikes.','まんなかと ふちでは おとが ちがうよ。'],color:'#af5036',voices:[tone('sine',1,.91,.31,.006,.52),tone('triangle',1.81,.22,.12,.004,.71)],noise:{type:'lowpass',hz:750,decay:.085,level:.38},drum:true},
 {id:'tambourine',title:['タンバリン','Tambourine','タンバリン'],description:['振る音・打つ音を聴き比べよう。','Compare shakes, taps, and rim strikes.','ふる おとと たたく おとを くらべよう。'],color:'#a98040',voices:[tone('sine',2.32,.45,.068,.005),tone('sine',5.8,.32,.087,.006)],noise:{type:'highpass',hz:2700,decay:.19,level:.89},drum:true},
 {id:'shamisen',title:['三味線','Shamisen','しゃみせん'],description:['撥で弦をはじく、歯切れのよい音。','Pick three strings with a broad plectrum.','ばちで げんを はじくよ。'],color:'#956252',voices:[tone('triangle',1,.69,.39,.004),tone('sawtooth',2,.21,.146,.005),tone('sine',4.02,.29,.17),tone('sine',7,.135,.048)],noise:{type:'bandpass',hz:2310,decay:.052,level:.23},octave:-1},
 {id:'panFlute',title:['パンフルート','Pan flute','パンフルート'],description:['長さの違う管に息を吹き込む音。','Blow across pipes of different lengths.','ながさの ちがう くだに いきを ふくよ。'],color:'#a4773f',voices:[tone('sine',1,.79,.59,.094),tone('sine',3,.12,.29,.076),tone('sine',4,.09,.19,.056)],noise:{type:'bandpass',hz:1440,decay:.255,level:.27}},
 {id:'clarinet',title:['クラリネット','Clarinet','クラリネット'],description:['リードと長い管が生む丸い音。','Hear a rounded reed tone from a long bore.','リードと ながい くだで、おとが なるよ。'],color:'#53536a',voices:[tone('sine',1,.62,.77,.081),tone('sine',3,.28,.51,.053),tone('sine',5,.15,.29,.038),tone('sine',7,.07,.16,.025)],noise:{type:'bandpass',hz:1660,decay:.11,level:.085},octave:-1},
 {id:'glassHarp',title:['グラスハープ','Glass harp','グラスハープ'],description:['グラスの縁から伸びる透き通った音。','Rub the rims for clear, swelling glass notes.','グラスの ふちを こすると、すんだ おとが なるよ。'],color:'#647bb5',voices:[tone('sine',1,.73,1.23,.177),tone('sine',2.014,.19,.61,.108),tone('sine',3.83,.129,.46,.077)]},
 {id:'cajon',title:['カホン','Cajón','カホン'],description:['木の箱の中央、角、縁で音を打ち分けます。','Compare bass, corner slaps, edge taps and muted hits.','はこを たたく ばしょで、おとが かわるよ。'],color:'#af7858',voices:[tone('sine',.74,.87,.157,.003,.66),tone('triangle',2.1,.31,.094,.004,.82),tone('sine',4.28,.15,.046,.003)],noise:{type:'bandpass',hz:1110,decay:.11,level:.46},drum:true,
  strength:[1,.78,.53,.45,.78,.34,.95,.67],bands:[98,167,235,189,142,104,248,121],tails:[1.45,.89,.71,.61,1,.39,.96,1.13],
  keys:[['低音','角','縁','指先','連打風','消音打ち','強打','一打'],['Bass','Corner','Edge','Fingers','Flutter','Muted','Accent','Single'],['ていおん','かど','ふち','ゆびさき','れんだの おと','おとを おさえる','つよく','いちだ']]},
 {id:'tubularBells',title:['チューブラーベル','Tubular bells','チューブラーベル'],description:['長い金属管を打つと鐘のように響きます。','Strike hanging tubes for long, bell-like notes.','ながい きんぞくの くだを たたくよ。'],color:'#a88145',voices:[tone('sine',1,.53,1.64,.006),tone('sine',2.06,.31,.94,.008),tone('sine',3.14,.23,.78,.011),tone('sine',5.47,.164,.39,.006),tone('sine',8.53,.10,.093,.004)]},
 {id:'saxophone',title:['サックス','Saxophone','サックス'],description:['曲がった金色の管。厚みのあるリードの音。','A curved brass body with a bright, full reed tone.','まがった きんいろの くだ。あつみの ある おとだよ。'],color:'#c8953e',voices:[tone('triangle',1,.64,.66,.049,.996),tone('sine',2,.33,.58,.06),tone('sine',3,.24,.51,.046),tone('sine',4,.15,.36,.061),tone('sine',6,.077,.19,.087)],noise:{type:'bandpass',hz:1510,decay:.13,level:.13},octave:-1},
 {id:'koto',title:['箏','Koto','こと'],description:['長い胴に並んだ柱。弦をはじくと余韻が広がります。','Pluck the strings that stretch over the movable bridges.','ながい どうに ならんだ はし。げんを はじいて ならそう。'],color:'#a66e55',voices:[tone('triangle',1,.8,.72,.003),tone('sine',2.03,.34,.28,.005),tone('sine',3.05,.23,.17,.006),tone('sine',6.13,.18,.075,.003)],noise:{type:'highpass',hz:3190,decay:.036,level:.12}},
 {id:'sitar',title:['シタール','Sitar','シタール'],description:['丸い胴と長い棹。はじいた音にきらきらした余韻が重なります。','A rounded resonator and long neck with a bright, buzzing aftersound.','まるい どうと ながい さお。はじいた あとに おとが かさなるよ。'],color:'#965c45',voices:[tone('triangle',1,.54,.89,.009,.985),tone('sawtooth',1.006,.28,.51,.012),tone('sine',2.01,.31,1.22,.022),tone('sine',3.011,.23,.76,.037),tone('sine',5.05,.09,.53,.06)],octave:-1},
 {id:'bodhran',title:['バウロン','Bodhrán','バウロン'],description:['片面の革をばちで打つ、丸枠の太鼓。','A single-headed frame drum played with a short tipper.','まるい わくの かわを、みじかい ばちで たたくよ。'],color:'#bd704e',voices:[tone('sine',1,.91,.223,.004,.73),tone('triangle',1.33,.35,.13,.003,.85),tone('sine',2.68,.19,.069,.003)],noise:{type:'bandpass',hz:920,decay:.092,level:.28},drum:true,
  strength:[1,.61,.82,1.06,.78,.38,.88,.74],bands:[122,149,208,107,172,139,283,164],tails:[1.22,.78,.84,1.18,.73,.48,.63,.93],
  keys:[['中央','弱打','内縁','深い音','連打風','消音打ち','外縁','一打'],['Center','Soft','Inner rim','Deep','Flutter','Damped','Outer rim','Single'],['まんなか','よわく','うちの ふち','ふかく','れんだの おと','おとを おさえる','そとの ふち','いちだ']]},
 {id:'cabasa',title:['カバサ','Cabasa','カバサ'],description:['筒のまわりの金属の粒をこすったり振ったりして鳴らします。','Rub or shake the loops of metal beads around the cylinder.','つつの まわりの きんぞくの つぶを、こすって ならすよ。'],color:'#637f78',voices:[tone('sine',4.12,.25,.04,.004),tone('sine',7.26,.09,.036,.003)],noise:{type:'highpass',hz:2720,decay:.22,level:.88},drum:true,
  strength:[1,.62,.8,1.08,.86,.41,.72,.7],bands:[173,164,206,194,230,150,253,176],tails:[1,.66,.48,1.06,1.24,.39,.71,.79],
  keys:[['こする','やさしく','短く','強く','往復風','小さく','高め','一振り'],['Rub','Soft','Short','Accent','Back and forth','Light','Bright','Single shake'],['こする','やさしく','みじかく','つよく','いったり きたり','ちいさく','たかめ','ひとふり']]},
 {id:'didgeridoo',title:['ディジュリドゥ','Didgeridoo','ディジュリドゥ'],description:['長い木の管に息を送り、低い響きを体験しよう。','A long wooden tube with a low, resonant drone.','ながい きの くだから、ひくい おとが ひびくよ。'],color:'#91533d',voices:[tone('triangle',1,.86,.98,.099,.981),tone('sawtooth',1.002,.21,.78,.15),tone('sine',3.3,.27,.83,.096),tone('sine',4.52,.18,.68,.098),tone('sine',7.1,.1,.53,.104)],noise:{type:'lowpass',hz:610,decay:.278,level:.15},octave:-2},
] as const satisfies readonly Instrument[];
export type InstrumentId=typeof INSTRUMENTS[number]['id'];
export const INSTRUMENT_KEYS=['1','2','3','4','5','6','7','8'] as const;
const solfege=['ド','レ','ミ','ファ','ソ','ラ','シ','ド↑'];
const solfegeEn=['C','D','E','F','G','A','B','C↑'];
const drumJa=['中心','やさしく','ふち','強く','連打風','小さく','はっきり','一打'];
const drumHi=['まんなか','やさしく','ふち','つよく','れんだの おと','ちいさく','はっきり','いちだ'];
const drumEn=['Center','Soft','Rim','Accent','Flutter','Light','Bright','Single'];
export const instrumentKeyLabel=(instrument:Instrument,step:number,lang:0|1|2)=>(instrument.keys??(instrument.drum?[drumJa,drumEn,drumHi]:[solfege,solfegeEn,solfege]))[lang][step];
const SEMITONES=[0,2,4,5,7,9,11,12];
const DRUM_BANDS=[110,125,262,91,164,205,349,131];
const DRUM_STRENGTH=[1,.48,.87,1.12,.79,.34,.81,.63];
export const instrumentPitch=(instrument:Instrument,step:number)=>instrument.drum?(instrument.bands??DRUM_BANDS)[step]:261.625565*2**((SEMITONES[step]+12*(instrument.octave??0))/12);

export function scheduleIslandInstrument(ctx:BaseAudioContext,bus:AudioNode,instrument:Instrument,step:number,noise?:AudioBuffer){
 const now=ctx.currentTime;
 const ends: (()=>void)[]=[];
 const shape=(gain:GainNode,peak:number,attack:number,tail:number,flutter=false)=>{
  gain.gain.value=0;
  gain.gain.setValueAtTime(.00001,now);
  gain.gain.exponentialRampToValueAtTime(peak,now+attack);
  if(flutter){gain.gain.exponentialRampToValueAtTime(.00001,now+.048);gain.gain.exponentialRampToValueAtTime(peak*.6,now+.06);}
  gain.gain.exponentialRampToValueAtTime(.00001,now+attack+tail);
 };
 const hz=instrumentPitch(instrument,step),strength=instrument.drum?(instrument.strength??DRUM_STRENGTH)[step]:1,tailScale=instrument.tails?.[step]??1;
 for(const v of instrument.voices){
  const o=ctx.createOscillator(),g=ctx.createGain(),attack=v.attack??.009,tail=v.decay*tailScale;
  o.type=v.wave;o.frequency.setValueAtTime(hz*v.ratio,now);
  if(v.bend)o.frequency.exponentialRampToValueAtTime(hz*v.ratio*v.bend,now+.068);
  shape(g,v.level*strength*.16,attack,tail);
  o.connect(g).connect(bus);o.start(now);o.stop(now+attack+tail+.01);
  o.onended=()=>{o.disconnect();g.disconnect();};
  ends.push(()=>{o.stop();o.disconnect();g.disconnect();});
 }
 if(noise&&instrument.noise){
  const spec=instrument.noise,b=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),tail=spec.decay*tailScale;
  b.buffer=noise;f.type=spec.type;f.frequency.value=spec.hz*(instrument.drum?(hz/160)**.34:1);
  shape(g,spec.level*strength*.13,.008,tail,instrument.drum&&step===4);
  b.connect(f).connect(g).connect(bus);b.start(now);b.stop(now+tail+.02);
  b.onended=()=>{b.disconnect();f.disconnect();g.disconnect();};
  ends.push(()=>{b.stop();b.disconnect();f.disconnect();g.disconnect();});
 }
 return {duration:Math.max(...instrument.voices.map(v=>v.decay*tailScale+(v.attack??.009)),(instrument.noise?.decay??0)*tailScale)+.04,stop:()=>{for(const end of ends){try{end();}catch{/* Already ended. */}}}};
}

export function makeInstrumentNoise(ctx:BaseAudioContext){
 const noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.32),ctx.sampleRate),data=noise.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 return noise;
}
