import {ISLAND_RESIDENT_WAVE_EIGHT,islandWaveEightReadSubject} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX,islandWaveSixReadSubject} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import {ISLAND_RESIDENT_WAVE_THREE} from './islandResidentWaveThree';
import {ISLAND_RESIDENT_WAVE_TWO} from './islandResidentWaveTwo';
import {ISLAND_RESIDENT_WAVE_ONE} from './islandResidentWaveOne';
import {DEFAULT_CONVERSATION_VOICE,type ConversationVoice} from '../../rpg/conversationVoice';
import {speakAuthoredConversation} from '../../rpg/conversationSpeech';
import {islandResidentLifeDialogue} from './residentLifeDialogue';
import {residentActivityVoiceLine,type ResidentActivityId} from './residentErrandRecords';
import type {ResidentLifeContext} from './residentLifeContext';
import type {ResidentId} from './friendshipCatalog';

const profile=(pitch:number,timbre:number,rate:number,style:ConversationVoice['style'],intonation:number):ConversationVoice=>
 ({...DEFAULT_CONVERSATION_VOICE,pitch,timbre,rate,style,intonation});
export const ISLAND_RESIDENT_VOICES:Readonly<Record<ResidentId,ConversationVoice>>={
 komugi:profile(1.67,1,1.04,'warm',.73),
 yuzuha:profile(1.26,2,.94,'smooth',.57),
 mameta:profile(.84,3,.87,'calm',.35),
 shion:profile(1.93,0,1.14,'bouncy',.86),
 shizuku:profile(1.35,1,.92,'smooth',.48),
 natsume:profile(1.82,2,1.1,'bouncy',.78),
 kokage:profile(.96,0,.82,'calm',.4),
 azuki:profile(1.51,3,.99,'warm',.65),
 takumi:profile(1.14,1,.90,"warm",.44),
 mizuame:profile(1.74,3,1.12,"bouncy",.82),
 komore:profile(1.43,0,.86,"smooth",.56),
 chokora:profile(1.98,2,1.05,"warm",.79),
 sango:profile(.90,2,.78,"calm",.37),
 kinari:profile(1.60,1,.96,"smooth",.62),
 suzuna:profile(1.88,3,1.18,"bouncy",.91),
 tsumugi:profile(1.19,0,1.01,"warm",.53),
 akane:profile(1.55,0,1.08,'warm',.79),
 rakka:profile(.87,2,.84,'calm',.39),
 kirari:profile(1.77,1,1.07,'bouncy',.83),
 kohaku:profile(1.10,3,.83,'smooth',.41),
 tsubame:profile(1.91,0,1.16,'bouncy',.89),
 sumire:profile(1.30,2,.88,'calm',.46),
 hotaru:profile(1.59,2,1.02,'warm',.61),
 ito:profile(.82,1,.81,'calm',.46),
 kanata:profile(1.08,0,.91,'smooth',.64),
 wakaba:profile(1.44,2,.95,'warm',.69),
 koyomi:profile(1.31,3,.89,'smooth',.51),
 tsugumi:profile(1.68,0,1.13,'bouncy',.81),
  iroha:profile(1.38,0,1.03,'smooth',.71),
  uzune:profile(.97,3,.80,'calm',.43),
  minamo:profile(1.23,1,.93,'warm',.63),
  ibuki:profile(.79,2,.76,'calm',.38),
  kasane:profile(1.86,3,1.09,'bouncy',.9),
  tsuzura:profile(1.12,1,.85,'smooth',.52),
  tsunogi:profile(.76,0,.77,'calm',.33),
  mashiro:profile(1.48,2,1.06,'warm',.74),
  ayame:profile(1.96,1,1.15,"bouncy",0.87),
  kaede:profile(0.85,3,0.79,"calm",0.32),
  oribe:profile(1.03,2,0.72,"smooth",0.55),
  miharu:profile(1.71,0,0.98,"smooth",0.78),
  nagiha:profile(1.58,3,1.17,"bouncy",0.81),
  hirune:profile(0.92,0,0.74,"calm",0.41),
  asabo:profile(1.07,3,0.71,"warm",0.49),
  tomoru:profile(1.64,1,1.19,"warm",0.67),
  chisato:profile(1.61,1,1.2,"bouncy",0.85),
  fuuta:profile(0.81,3,0.73,"calm",0.31),
  itsuha:profile(1.02,2,0.75,"smooth",0.52),
  kureha:profile(1.73,0,0.97,"smooth",0.76),
  naoru:profile(1.52,3,1.21,"bouncy",0.79),
  makina:profile(1.47,2,0.69,"warm",0.71),
  shigure:profile(0.94,0,0.70,"calm",0.44),
  chidori:profile(1.76,1,1.22,"warm",0.68),
  isana:profile(1.16,1,1.23,"smooth",0.63),
  hiyori:profile(1.65,2,1.24,"warm",0.72),
  nobara:profile(1.83,3,1.25,"bouncy",0.83),
  susuki:profile(0.89,0,0.68,"calm",0.43),
  tsukushi:profile(1.36,1,1.26,"warm",0.68),
  hibiki:profile(1.89,2,1.27,"bouncy",0.88),
  aoba:profile(0.93,3,0.67,"calm",0.35),
  amane:profile(1.53,0,1.28,"smooth",0.77),
};
type Line=readonly [kana:string,english:string];
/** Exact authored readings for Island's scripted lines. Never infer readings for unknown text. */
const lines=new Map<string,Line>([
 ['おはよう！朝の花は香りがちがうんだ。',['おはよう！あさの はなは かおりが ちがうんだ。','Good morning! The flowers smell different in the morning.']],
 ['こんど花を集めて、島の入り口に花束を飾りたいな。',['こんど はなを あつめて、しまの いりぐちに はなたばを かざりたいな。','I’d like to pick some flowers and decorate the island entrance with a bouquet.']],
 ['川の向こうにも道が続いてるよ。橋を渡ってみた？',['かわの むこうにも みちが つづいてるよ。はしを わたって みた？','The path keeps going across the river. Have you tried crossing the bridge?']],
 ['こもれび商店では、拾った材料を買い取ってくれるよ。',['こもれび しょうてんでは、ひろった ざいりょうを かいとって くれるよ。','The Sunbeam shop buys materials you find on the island.']],
 ['木材と石は、島の案内所の工作に使えるんだ。',['もくざいと いしは、しまの あんないじょの こうさくに つかえるんだ。','You can use wood and stone for crafting at the island hall.']],
 ['おなかがすいたなあ。ひと休みしてから、また橋を見回るよ。',['おなかが すいたなあ。ひとやすみしてから、また はしを みまわるよ。','I’m hungry. I’ll take a break and then go check on the bridge again.']],
 ['貝がらは浜辺で見つかるよ。どれも少しずつ色がちがうんだ。',['かいがらは はまべで みつかるよ。どれも すこしずつ いろが ちがうんだ。','You can find shells on the beach. Each one is a slightly different color.']],
 ['海の風って、季節が変わるたび違うにおいがするね。',['うみの かぜって、きせつが かわるたび ちがう においが するね。','The sea breeze smells a little different each season, doesn’t it?']],
 ['今日もおつかれさま。明日も島で会おうね。',['きょうも おつかれさま。あしたも しまで あおうね。','Good work today. See you on the island tomorrow!']],
 ['雪のあとは島がふんわり静かになるね。',['ゆきの あとは しまが ふんわり しずかに なるね。','The island feels softly quiet after it snows.']],
 ['雨音を聞くのも好き。今日はここでひと休み。',['あまおとを きくのも すき。きょうは ここで ひとやすみ。','I like listening to the rain. I’m taking a break here today.']],
 ['そろそろ家に帰るところだよ。また明日、お話ししようね。',['そろそろ いえに かえる ところだよ。また あした、おはなし しようね。','I’m heading home soon. Let’s talk again tomorrow.']],
 ['秋の島には、あたたかい色がいっぱいだね。',['あきの しまには、あたたかい いろが いっぱいだね。','The island is full of warm colors in autumn.']],
]);
for(const npc of [...ISLAND_RESIDENT_WAVE_ONE,...ISLAND_RESIDENT_WAVE_TWO,...ISLAND_RESIDENT_WAVE_THREE,...ISLAND_RESIDENT_WAVE_FOUR,...ISLAND_RESIDENT_WAVE_FIVE,...ISLAND_RESIDENT_WAVE_SIX,...ISLAND_RESIDENT_WAVE_SEVEN,...ISLAND_RESIDENT_WAVE_EIGHT]){lines.set(npc.greet,npc.lines[0]);lines.set(npc.chat,npc.lines[1]);}
export type IslandVoiceSpeaker={id:string;dialogue:string;activity?:ResidentActivityId;life?:Readonly<{seed:string;context:ResidentLifeContext}>};
export function islandResidentVoiceLine(speaker:IslandVoiceSpeaker){
 if(!Object.hasOwn(ISLAND_RESIDENT_VOICES,speaker.id))return;
 const profile=ISLAND_RESIDENT_VOICES[speaker.id as ResidentId];
 const life=speaker.life&&islandResidentLifeDialogue(speaker.life.seed,speaker.id,speaker.life.context);
 if(life){
  const activity=speaker.activity&&residentActivityVoiceLine(speaker.id,speaker.activity);
  return activity?{ja:life.ja+activity.ja,kana:life.kana+activity.kana,english:life.english+' '+activity.english,reading:life.reading+activity.reading,profile}:{...life,profile};
 }
 const line=lines.get(speaker.dialogue);
 if(line){
  // Scripted reading corrections are local to the authored text; keep the real orthography in captions.
  const commonReading=line[0].replace(/(はな|しょうてんで|いし|かいがら|あと|きょう|しまに|こかげ|いとまき|みちに|するとき|つち)は/g,'$1わ').replace(/を/g,'お');
  const reading=ISLAND_RESIDENT_WAVE_EIGHT.some(npc=>npc.id===speaker.id)?islandWaveEightReadSubject(commonReading):ISLAND_RESIDENT_WAVE_SIX.some(npc=>npc.id===speaker.id)?islandWaveSixReadSubject(commonReading):commonReading;
  return {ja:speaker.dialogue,kana:line[0],reading,english:line[1],profile};
 }
}
/** The same original kana audio as Kotoba Biyori. English is provided in the subtitle, not native TTS. */
export function speakIslandResident(speaker:IslandVoiceSpeaker,signal:AbortSignal){
 const line=islandResidentVoiceLine(speaker);
 return line?speakAuthoredConversation(line.reading,line.profile,signal):Promise.resolve(false);
}
