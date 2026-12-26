import {ISLAND_RESIDENT_WAVE_EIGHT,islandWaveEightReadSubject} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX,islandWaveSixReadSubject} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import {ISLAND_RESIDENT_WAVE_THREE} from './islandResidentWaveThree';
import {ISLAND_RESIDENT_WAVE_TWO} from './islandResidentWaveTwo';
import {ISLAND_RESIDENT_WAVE_ONE} from './islandResidentWaveOne';
import {ISLAND_RESIDENT_CHIBI_PROFILES as ISLAND_RESIDENT_VOICES,type IslandChibiProfile,type IslandResidentUtterance} from './islandResidentChibi';
export {ISLAND_RESIDENT_VOICES};
import {islandResidentLifeDialogue} from './residentLifeDialogue';
import {residentActivityVoiceLine,type ResidentActivityId} from './residentErrandRecords';
import type {ResidentLifeContext} from './residentLifeContext';
import type {ResidentId} from './friendshipCatalog';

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
export type IslandResidentVoiceLine=IslandResidentUtterance & Readonly<{profile:IslandChibiProfile;turns:readonly IslandResidentUtterance[];lifeTurnCount:number}>;
export function islandResidentVoiceLine(speaker:IslandVoiceSpeaker):IslandResidentVoiceLine|undefined{
 if(!Object.hasOwn(ISLAND_RESIDENT_VOICES,speaker.id))return;
 const profile=ISLAND_RESIDENT_VOICES[speaker.id as ResidentId];
 const life=speaker.life&&islandResidentLifeDialogue(speaker.life.seed,speaker.id,speaker.life.context);
 if(life){
  const activity=speaker.activity&&residentActivityVoiceLine(speaker.id,speaker.activity);
  return activity?{ja:life.ja+activity.ja,kana:life.kana+activity.kana,english:life.english+' '+activity.english,reading:life.reading+activity.reading,turns:[...life.turns,activity],lifeTurnCount:life.turns.length,profile}:{...life,lifeTurnCount:life.turns.length,profile};
 }
 const line=lines.get(speaker.dialogue);
 if(line){
  // Scripted reading corrections are local to the authored text; keep the real orthography in captions.
  const commonReading=line[0].replace(/(はな|しょうてんで|いし|かいがら|あと|きょう|しまに|こかげ|いとまき|みちに|するとき|つち)は/g,'$1わ').replace(/を/g,'お');
  const reading=ISLAND_RESIDENT_WAVE_EIGHT.some(npc=>npc.id===speaker.id)?islandWaveEightReadSubject(commonReading):ISLAND_RESIDENT_WAVE_SIX.some(npc=>npc.id===speaker.id)?islandWaveSixReadSubject(commonReading):commonReading;
  const turn={ja:speaker.dialogue,kana:line[0],reading,english:line[1]};
  return {...turn,turns:[turn],lifeTurnCount:1,profile};
 }
}
