import {createChronicleMusicSession,engagedChronicleGuardian,sceneMusic,sceneAceMusic,type ChronicleGuardianKind,type ChronicleMusicScene} from './chronicleMusic';
import { InkPress } from './FieldResearchDesk';
import { ChronicleSlotDesk, NewChronicleAdventure } from './ChronicleSlotDesk';
import { ChronicleWaystation } from './ChronicleWaystation';
import { ChronicleCompanionPanel } from './ChronicleCompanionPanel';
import { ChronicleSurveyPanel } from './ChronicleSurveyPanel';
import {ChronicleMobilityPanel} from './ChronicleMobilityPanel';
import type {MobilityAction} from './chronicleMobility';
import { ChronicleScorePanel } from './ChronicleScorePanel';
import type { ScoreInput } from './chronicleScorePlay';
import type { AilmentId } from './chronicleScoreStatus';
import { hasTechniqueCast, TECHNIQUE_NOTE_WORDS, verifiedCastCue } from './chronicleTechniqueJournal';
import {FINISHER_CUTIN_MS,FINISHER_REDUCED_MS,FINISHER_SEALS,FINISHER_WORDS,finisherLearned,type FinisherFxCue} from './chronicleFinisherSeals';
import {FinisherCutIn,finisherArtUrl} from './FinisherCutIn';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Droplets, Footprints, Feather, Flag, Gem, Heart, Map as MapIcon, ShieldCheck, Sparkles, Sword, SlidersHorizontal } from 'lucide-react';
import type { MiniGameComponentProps } from '../../components/MiniGameRouter';
import { useGameplayGamepad } from '../../hooks/useGameplayGamepad';
import {readChroniclePadCommands} from './chronicleGamepad';
import { audioService } from '../../services/audioService';
import type { LanguageMode } from '../../types';
import AdventureProblemSheet from '../shared/AdventureProblemSheet';
import {perfectRoomLesson,type RoomLessonAnswers} from './chronicleRoomLesson';
import portraitArt from './art/resonance-portrait.webp';
import resonanceArt from './art/resonance.webp';
import lastBellArt from './art/last-bell.webp';
import { LAST_BELL_HP } from './lastBell';
import { CANTOR_MAX_HP } from './echoCantor';
import { getChronicleFieldNotes } from './fieldNotes';
import daybreakArt from './art/daybreak.webp';
import titleArt from './art/title.webp';
import twilightArt from './art/twilight.webp';
import meetingArt from './art/akari-meeting.webp';
import treeArt from './art/root-sanctuary.webp';
import libraryArt from './art/forgotten-library.webp';
import elcionArt from './art/elcion.webp';
import clocktowerArt from './art/clocktower.webp';
import templeArt from './art/sunken-temple.webp';
import tidalVaultArt from './art/tidal-vault.webp';
import furnaceArt from './art/crimson-furnace.webp';
import wardenArt from './art/furnace-warden.webp';
import frostArt from './art/permafrost-sanctuary.webp';
import observatoryArt from './art/star-tide-observatory.webp';
import gravityArt from './art/gravity-gallery.webp';
import boundaryArt from './art/boundary-castle.webp';
import twinGateArt from './art/two-skies-warden.webp';
import memoryEndArt from './art/memory-end.webp';
import rememberedClassroomArt from './art/remembered-classroom.webp';
import renMeetingArt from './art/ren-meeting.webp';
import belfryMeetingArt from './art/belfry-meeting.webp';
import classroomNotebookArt from './art/classroom-notebook.webp';
import { GATE_WARDEN_HP } from './gateWarden';
import { boundaryLightAt } from './boundaryLight';
import { loadHeroSprites } from './renderHeroes';
import { openSchool } from './renderSchool';
import { createChronicle, maxChronicleHealth, interactionAt, setChronicleView, stepChronicle, completeChronicleRoomLesson,
  FULL_AIR, TICK_RATE, VIEW_HEIGHT, ROOMS, PORTRAIT_WIDTH,
  type Command, type Game } from './simulation';
import ChronicleMap from './ChronicleMap';
import { PRISM_HP } from './boss';
import { BELL_HP } from './tidalBoss';
import { CANAL_VALVE, KILN_VALVE, forgeHazards, heatState } from './forge';
import { FORGE_WARDEN_HP, WARDEN_REMOTE, WARDEN_WHEEL } from './forgeWarden';
import { ALL_RELAYS, newChronicleProgress, readChronicleSave, writeChronicleSave, type ChronicleProgress } from './save';
import { CLOCK_SHUTTER, PHASE_GRATE, clockShutterAt } from './world';
import { combatProfile as getCombatProfile, CHRONICLE_TECHNIQUES, clearChronicleInput } from './chronicleCombat';
import ChronicleEquipment from './ChronicleEquipment';
import ChronicleActionIcon from './ChronicleActionIcon';
import { equipFieldItem, FIELD_ITEMS, type EquipmentSlot } from './fieldEquipment';
import {isDungeons2Hero,dungeons2Unlocked,dungeons2Name,dungeons2Profile} from './dungeons2Guests';
import {selectChronicleHero} from './simulation';
import {CrossoverRoster,partyPortrait} from './CrossoverRoster';
import type {HeroId} from './save';
import {ChronicleInputSettings,controlSettingsHeading} from './ChronicleInputSettings';
import {allowEchoVoice,allowEchoEffects,bindingFor,keyMark,resolveChronicleKey,readInputProfile,writeInputProfile,lightJump,type BindingAction,type ChronicleInputProfile} from './chronicleInputs';
import { playChronicleJoinVoice, playChronicleVoice as emitChronicleVoice, stopChronicleVoice } from './chronicleVoices';
import { combatCommandKeys, moveEdge, padDirection, REN_STORY_ART, type ChronicleCombatEdge, type ChronicleDirection } from './playerRoster';
import './reChronicle.css';
import {FINAL_ECHO_WORDS,finalEchoGoal,finalEchoRehearsal,isFinalEchoAction} from './finalEcho';
import {isDestinationRoom,destinationMessages,destinationGoal,marketLoreMessages} from './finalDistrictRegistry';
import {isEchoRoom} from './echoTrail';
import {isSpineRoom,spineMessages,spineGoal} from './backstageSpineRegistry';
import { isCrownRoom,crownMessages,crownGoal } from './frostCrownRegistry';
import { isReachRoom, reachGoal, reachMessages } from './phase40Registry';
import { TIDE_ANNEX_ENTRY_HINT, TIDE_ANNEX_GUIDE } from './tideAnnexRooms';
import './playerTechniques.css';
import './chronicleActionControls.css';
import './chroniclePrologue.css';
import {advancePrologue,prologueCanInspect,prologueProgress,type PrologueStep} from './chroniclePrologue';

type Text = readonly [japanese: string, hiragana: string, english: string];
const message = {
  ...TECHNIQUE_NOTE_WORDS,
  ...FINISHER_WORDS,
  finisherSkip:['演出を閉じる','えんしゅつを とじる','Dismiss cut-in'],
  ...FINAL_ECHO_WORDS,
  ...reachMessages,...crownMessages,...spineMessages,...destinationMessages,...marketLoreMessages,
  readMarketStall:['立ち話・札を読む','はなし・ふだを よむ','Listen / read'],
  mobilityBench:['工芸の試走：貸出・返却','こうげいの しそう：かりる・かえす','Craft trial: borrow or return'],
  turnSeedValve:['灌水輪を回す','みずの わを まわす','Turn irrigation wheel'],
  seedWheelOpen:['銅管に水が通り、花運びの門が開いた。','みずが ながれて、はなの もんが ひらいた。','Water fills the copper pipe. The flower carriers’ gate opens.'],
  seedWheelClosed:['樹冠の灌水槽の底にある銅の輪を探そう。','みずの へやの そこに わが あるよ。','Find the bronze wheel at the base of the canopy cistern.'],
  bellwellClosed:['風鐘の井を探すと、予備信号が灯る。','かぜの いどを さがそう。','Discover the Windbell Shaft to light this signal.'],
  gardenFlowing:['右下の花運びの門に水が通っている。','みぎしたの はなの もんへ。','The flower carriers’ gate at the lower right is open.'],
  equipment:['装備','そうび','Equipment'],
  gainedItem:['入手','にゅうしゅ','Found'],
  scoreSupply:['譜面・備品を補給','ふめんと びひんを ほきゅう','Take sheets and supplies'],
  fieldBerry:['朱実','あかい み','Red Berry'],
  fieldDew:['青雫','あおい しずく','Blue Dew'],
  ren:['朝霧 蓮','あさぎり れん','Ren Asagiri'],
  renMove:['長槍で間合いを取る','ながやりで まあいを とる','Keep foes at spear’s reach'],
  renThrust:['突き','つき','Thrust'],
  recruitRen:['蓮に話しかける','れんに はなしかける','Talk to Ren'],
  renJoined:['蓮が仲間になった。交代で長槍を使える。','れんが なかまに なった。こうたいで ながやりを つかえる。','Ren joins the party. Switch heroes to wield his spear.'],
  renWelcome:['遠くの鐘は、風が運ぶ','とおくの かねは、かぜが はこぶ','The wind carries distant bells'],
  renStory:['「さっきの鐘、風の向こうでも聞こえたよ」槍を肩に担いだ蓮が、回廊の手すりにもたれていた。「上へ行く道と、水の底を回る道がある。どっちを選んでも、今度は一緒に行こう」','「さっきの かね、かぜの むこうでも きこえたよ」 れんは やりを かついだ。「うえの みちと、みずの したの みちが ある。こんどは いっしょに いこう」','“I heard that bell on the far side of the wind.” Ren leans against the railing, a spear on his shoulder. “There’s a path up, and another under the water. Either way, let’s go together this time.”'],
  renConfirm:['三人で先へ進む','さんにんで さきへ すすむ','Continue as a party of three'],
  tideMarkFlume:TIDE_ANNEX_GUIDE.tideMarkFlume.name, siltShaft:TIDE_ANNEX_GUIDE.siltShaft.name,
  lanternMine:TIDE_ANNEX_GUIDE.lanternMine.name, oreWeir:TIDE_ANNEX_GUIDE.oreWeir.name,
  tideFlumeHint:TIDE_ANNEX_GUIDE.tideMarkFlume.hint, tideShaftHint:TIDE_ANNEX_GUIDE.siltShaft.hint,
  tideMineHint:TIDE_ANNEX_GUIDE.lanternMine.hint, tideWeirHint:TIDE_ANNEX_GUIDE.oreWeir.hint,
  tideTrailhead:TIDE_ANNEX_ENTRY_HINT,
  resonanceWalk:['残響の回廊','ざんきょうの かいろう','Resonance Walk'],
  resonanceShaft:['昇音の竪坑','しょうおんの たてあな','Ascending Resonance Shaft'],
  resonanceCistern:['底鳴りの貯水層','そこなりの ちょすいそう','Deepnote Cistern'],
  resonanceGallery:['遠音の展望台','とおねの てんぼうだい','Distant Note Lookout'],
  belfrySealLocked:['鐘の響きを取り戻すと、奥の封印が開く。','かねの ひびきを とりもどすと、おくの ふういんが ひらく。','Restore the bell’s echo to break this seal.'],
  resonanceReturnLocked:['展望台にたどり着くと、教室への近道が開く。','てんぼうだいに つくと、きょうしつへの ちかみちが ひらく。','Reach the lookout to open a shortcut to the classroom.'],
  resonanceFind:['右の扉から残響の回廊へ。左は教室。','みぎの とびらは かいろう、ひだりは きょうしつ。','The right door leads to Resonance Walk; left to the classroom.'],
  resonanceMeet:['回廊で待つ蓮に話しかける','かいろうで まつ れんに はなしかける','Find Ren in the walkway'],
  resonanceFork:['上の竪坑か、水の底の道から展望台へ','うえか みずの したを とおって てんぼうだいへ','Reach the lookout via the shaft or the flooded path'],
  resonanceAscent:['足場をつないで展望台を目指す','あしばを わたって てんぼうだいへ','Climb the platforms to the lookout'],
  resonanceSwim:['水の中を進んで展望台を目指す','みずの なかを すすんで てんぼうだいへ','Follow the waterway to the lookout'],
  resonanceShortcut:['教室への近道を使える','きょうしつへの ちかみちを つかえる','The classroom shortcut is open'],
  techniqueButton:['術・技','じゅつ・わざ','Cast'],
  techniqueGuide:['魔法と武器技の手引き','まほうと ぶきわざの てびき','Spells & weapon arts'],
  techniqueCast:['魔法','まほう','Spell'],
  techniqueFinish:['武器の必殺技','ぶきの ひっさつわざ','Weapon finisher'],
  techniqueControls:['V／RT：魔法・必殺技　G：手引き','V／RT：まほう・ひっさつわざ　G：てびき','V / RT: cast · G: guide'],
  techniquePlain:['方向コマンドなしで「術・技」','ほうこう コマンド なしで「じゅつ・わざ」','Press Cast without a direction combo.'],
  techniqueInput:['矢印を順に押してすぐ「術・技」。横方向は、最初の入力時の向きが基準。','やじるしを じゅんに おして、すぐ「じゅつ・わざ」。よこは はじめに むいていた ほうが きじゅん。','Tap the arrows in order, then cast quickly. Left and right use the direction you faced on the first input.'],
  techniqueRegen:['MPは時間とともに回復する。','MPは じかんと ともに かいふくする。','MP recovers over time.'],
  techniqueCooldown:['次の術・技まで少し待とう','つぎの じゅつ・わざまで すこし まとう','Wait for your technique to recharge.'],
  techniqueLowMp:['MPが足りない','MPが たりない','Not enough MP.'],
  directionDown:['下の方向入力','したの ほうこう にゅうりょく','Down direction input'],
  directionUp:['上の方向入力','うえの ほうこう にゅうりょく','Up direction input'],
  nextLine:['次のセリフ','つぎの セリフ','Next line'],
  skipDialogue:['会話を閉じる','かいわを とじる','Close dialogue'],
  akariJoinRonin:['この灯籠、さっきの光なら点けられるかもしれない。一緒に来てくれるか？','この とうろう、さっきの ひかりなら つけられるかも しれない。いっしょに きて くれるか？','That light you used might light these lanterns. Will you come with me?'],
  akariJoinAkari:['もちろん！ 高い灯籠は足場から、低い灯籠は通路から。星弾なら届くよ！','もちろん！ たかい とうろうは あしばから、ひくい とうろうは つうろから。せいだんなら とどくよ！','Of course! Try the upper lantern from the ledge and the lower one from the walkway. Star Shot can reach them!'],
  renJoinRen:['さっきの鐘、風の向こうでも聞こえたよ。上の道と、水の底を回る道がある。どっちを選んでも、今度は一緒に行こう。','さっきの かね、かぜの むこうでも きこえたよ。うえの みちと、みずの そこを まわる みちが ある。どっちを えらんでも、こんどは いっしょに いこう。','I heard that bell all the way across the wind. One path climbs; the other goes under the water. Whichever we take, let’s go together this time.'],
  renJoinRonin:['頼りにしてる。先に進もう、蓮！','たよりに してる。さきに すすもう、れん！','I’m counting on you. Let’s go, Ren!'],
  echoBelfry:['忘れ音の鐘楼','わすれねの しょうろう','Echo Belfry'],
  cantor:['欠音の調律師','かけおとの ちょうりつし','Keeper of the Lost Note'],
  tuneBelfry:['音叉を鳴らす','おんさを ならす','Ring the tuning fork'],
  daybreakLocked:['朝の光が差すと、この扉は開く。','あさの ひかりが さすと、この とびらは ひらく。','This door opens in the light of daybreak.'],
  cantorAwake:['音が返ってきた。次は、どちらの高さ？','おとが かえってきた。つぎは、どちらの たかさ？','The bell answers. Is the next note low or high?'],
  cantorGuard:['まだ響きが残っている。光る隙に、音に合う仲間で応えよう。','まだ おとが のこっている。ひかる すきに、おとに あう なかまで こたえよう。','Wait for the opening. Answer the note with the matching hero.'],
  belfryMemory:['鐘の響きを図鑑に記録した。','かねの ひびきを ずかんに きろくした。','The bell’s echo is now in your field notes.'],
  belfryIntro:['三つ並んだ鐘のうち、一つだけが鳴らない。低い響きは床を走り、高い響きは頭上を渡る。足元の音叉を鳴らすと、調律師がこちらを振り返った。','みっつの かねの うち、ひとつだけが ならない。ひくい おとは ゆかを はしり、たかい おとは あたまの うえを とおる。おんさの そばに、ちょうりつしが いる。','One of the three bells is silent. Low notes skim the floor; high ones cross overhead. Beside a tuning fork, the keeper waits.'],
  belfryEnter:['鐘の音を聴く','かねの おとを きく','Listen to the bells'],
  belfryFind:['寄り道：記憶の教室から鐘楼へ','よりみち：きおくの きょうしつから しょうろうへ','Optional: find the belfry in the remembered classroom'],
  belfryDoorGoal:['寄り道：鐘楼の扉を探す','よりみち：しょうろうの とびらを さがす','Optional: find the belfry door'],
  belfryTuneGoal:['舞台の音叉を鳴らす','ぶたいの おんさを ならす','Ring the tuning fork on stage'],
  belfryDuelGoal:['合図を見て、ふたりで鐘に応える','あいずを みて、ふたりで かねに こたえる','Read the cue and answer as a pair'],
  belfryReturn:['西の扉から教室に戻れる','にしの とびらから きょうしつに もどれる','Return to the classroom by the west door'],
  cantorLow:['低い音：跳んで床の波を越える','ひくい おと：とんで ゆかの なみを こえる','Low note: jump over the floor wave'],
  cantorHigh:['高い音：地面でやり過ごす','たかい おと：じめんで やりすごす','High note: stay on the ground'],
  cantorSlash:['今！ 高校生で近づいて斬る','いま！ こうこうせいで ちかづいて きる','Opening! Move close and slash as the student'],
  cantorStar:['今！ あかりの星弾で応える','いま！ あかりの せいだんで こたえる','Opening! Use Akari’s Star Shot'],
  belfryPage:['なくした音の頁','なくした おとの ぺえじ','A Page for the Missing Note'],
  belfryAfter:['朝の教室に、三つ目の鐘が届いた。あかりは五線紙の空白に、小さな星をひとつ描いた。「これなら、また聴きに来られるね」','あさの きょうしつに、みっつめの かねが とどいた。あかりは がくふの あいた ところに、ちいさな ほしを かいた。「これなら、また ききに こられるね」','The third bell reaches the classroom. In the empty space on the staff, Akari draws one little star. “Now we’ll know where to come and hear it again.”'],
  belfryClose:['仲間と先へ進む','なかまと さきへ すすむ','Continue with the party'],
  back: ['戻る','もどる','Back'],
  subtitle: ['失われた世界の記憶','うしなわれた せかいの きおく','Memories of a Lost World'],
  ringBell:['最後の鐘を鳴らす','さいごの かねを ならす','Ring the last bell'],
  lastBell:['昨日の番人','きのうの ばんにん','Keeper of Yesterday'],
  bellStory:['「明日になったら、今日を忘れてしまう」日誌から声がした。あの日、時計は誰かの願いを聞き届けた。大樹の葉を一枚ずつ、同じ夕暮れに閉じこめて。','「あしたに なったら、きょうを わすれてしまう」その ねがいを きいた とけいは、おおきな きの はを いちまいずつ、ゆうぐれに とじこめた。','“What if I forget today when tomorrow comes?” The clock heard a wish in the notebook. It trapped the leaves of the Memory Tree, one by one, in the same sunset.'],
  freeClock:['時計の針を進める','とけいの はりを すすめる','Set the hands in motion'],
  bellJump:['床が光ったらジャンプ','ゆかが ひかったら ジャンプ','Jump over the glowing floor'],
  bellSidestep:['赤い柱から離れる','あかい はしらから はなれる','Move out of the red columns'],
  bellSlash:['高校生の斬撃で青い結晶を割る','こうこうせいの ざんげきで あおい けっしょうを わる','Slash the blue crystal as the student'],
  bellStar:['あかりの星弾で金の結晶を照らす','あかりの せいだんで きんの けっしょうを てらす','Use Akari’s Star Shot on the gold crystal'],
  bellReady:['右の扉で最後の鐘を鳴らそう','みぎの とびらで さいごの かねを ならそう','Ring the last bell at the right door'],
  firstWord:['日誌の続き','にっしの つづき','The Next Line'],
  reply:['「俺、昨日の給食だって忘れたよ。でも、半分こしたやつの顔は覚えてる」あかりは笑った。「じゃあ、明日の分も書いとこっか」','「きのうの きゅうしょくは わすれても、はんぶんこした ともだちは おぼえてるよ」「じゃあ、あしたの ぶんも かこう」','“I forgot what we had for lunch yesterday. But I remember who shared it with me.” Akari laughed. “Then let’s write something for tomorrow, too.”'],
  leavesReturn:['大樹に吹く風','たいじゅに ふく かぜ','A Breeze in the Branches'],
  returned:['一枚、もう一枚。日誌を離れた葉が、遠い町の窓をたたく。忘れていた歌の続きを、誰かが口ずさんだ。今度は、次の一節まで聞こえた。','いちまい、もう いちまい。はっぱが とおい まちの まどを たたく。わすれていた うたの つづきが きこえた。','One leaf, then another, slipped out of the book and tapped on windows far away. Someone began to hum a half-forgotten tune. This time the song made it to the next verse.'],
  nextPage:['次の頁へ','つぎの ぺーじへ','Next page'],
  cast:['旅をしたふたり','たびを した ふたり','Travel companions'],
  credits:['制作','せいさく','Production'],
  thanks:['最後の頁をめくってくれた、あなたへ。ありがとう。','さいごの ぺーじを めくってくれた あなたへ。ありがとう。','Thank you for turning the last page.'],
  practice:['主人公と練習','しゅじんこうと れんしゅう','Hero practice'],
  practiceHint:['交代もできる自由練習。冒険の記録はそのままです。','こうたいも できる れんしゅう。ぼうけんの きろくは そのままです。','Try both heroes without changing your adventure save.'],
  practiceRetry:['もう一度','もういちど','Retry'],
  prologue:['はじめのしるし','はじめの しるし','The First Clue'],
  prologueHint:['敵のいない校舎で、操作と物語のさわりを体験。記録には残りません。','てきの いない こうしゃで れんしゅう。きろくには のこりません。','Try the controls in a quiet school hall. Nothing is saved.'],
  prologueIntro:['朝の校舎に、昨日までなかったしるしがある。まずは右へ歩いてみよう。','あさの こうしゃに、きのうは なかった しるしが ある。まずは みぎへ あるこう。','A clue has appeared in the school overnight. Walk to the right.'],
  prologueJump:['ジャンプしよう。その場で跳ぶだけで大丈夫。','ジャンプしよう。その ばで とぶだけで いいよ。','Jump. You can jump in place.'],
  prologueLand:['着地しよう。足元に小さな光が見えた。','ちゃくちしよう。あしもとに ひかりが みえた。','Land safely. A small light appears at your feet.'],
  prologueLook:['光のそばに小さなメモが落ちていた。しるしを調べよう。','ひかりの そばに メモが おちていた。しるしを しらべよう。','There is a tiny note in the light. Inspect the clue.'],
  prologueInspect:['しるしを調べる','しるしを しらべる','Inspect the clue'],
  prologueDone:['「鐘の音が聞こえたら、中庭へ」 小さなメモが、冒険のはじまりを告げた。','「かねの おとが きこえたら、なかにわへ」 ちいさな メモが おちていた。','“When you hear the bell, come to the courtyard.” A little note sets the adventure in motion.'],
  prologueLeave:['タイトルに戻る','タイトルに もどる','Return to title'],
  studentMove:['踏み込んで、光の弧で斬る。','ふみこんで、ひかりの わで きる。','Step in and cut a crescent of light.'],
  mageMove:['離れた場所から星を放つ。','はなれた ばしょから ほしを はなつ。','Fire a star from a safe distance.'],
  daybreak:['朝のチャイム','あさの チャイム','The Morning Bell'],
  finale:['「また明日」の下に、あかりが「おはよう」と書いた。止まっていた時計がひと目盛り動く。窓の外で、大樹に新しい葉がひらいた。','「また あした」の したに、あかりが「おはよう」と かいた。とまっていた とけいが うごく。まどの そとで、おおきな きに あたらしい はが ひらいた。','Under “See you tomorrow,” Akari wrote “Good morning.” The clock ticked forward for the first time in years. Outside the window, a new leaf unfurled on the Memory Tree.'],
  roam:['学園を探索する','がくえんを たんさくする','Explore the school'],
  new: ['はじめから','はじめから','New Game'],
  continue: ['つづきから','つづきから','Continue'],
  hall: ['黄昏の学園・渡り廊下','たそがれの がくえん・わたりろうか','Twilight Academy · Gallery'],
  court: ['黄昏の学園・天文中庭','たそがれの がくえん・てんもん なかにわ','Twilight Academy · Observatory Court'],
  basement: ['旧校舎・地下水路','きゅうこうしゃ・ちか すいろ','Old Academy · Flooded Undercroft'],
  cavern: ['蛍光晶の地下洞窟','けいこうしょうの ちか どうくつ','Glowcrystal Cavern'],
  tree: ['記憶の大樹・根の聖所','きおくの たいじゅ・ねの せいじょ','Memory Tree · Root Sanctuary'],
  library: ['朽ち果てた図書迷宮','くちはてた としょ めいきゅう','Forgotten Library'],
  elcion: ['魔導都市エルシオン','まどう とし エルシオン','Elcion · City of Artifice'],
  elcionIntro: ['あかり「この街、誰もいないのに灯りが点いてる。通りの大きな街灯は……待って、こっちを見たよ！」','あかり「この まち、だれも いないのに あかりが ついてる。とおりの おおきな がいとうは……まって、こっちを みたよ！」','Akari: Nobody’s here, but the lights are still on. That big streetlamp is… wait, it just looked at us!'],
  elcionEnter: ['エルシオンへ進む','エルシオンへ すすむ','Enter Elcion'],
  elcionGoal: ['壁蹴りで屋根を越え、からくり街灯を止める','かべけりで やねを こえ、からくり がいとうを とめる','Wall-kick over the rooftops and stop the Clockwork Lantern'],
  elcionSafe: ['街の東端から時計塔へ。図書迷宮にも戻れる','まちの ひがしはしから とけいとうへ。としょ めいきゅうにも もどれる','The clocktower is at the east end. The library gate is also open'],
  clocktower: ['歯車の時計塔','はぐるまの とけいとう','Clockwork Tower'],
  clockIntro: ['あかり「歯車の音、心臓みたいだね。下に来た台に乗って、今のうちに上まで行こう！」','あかり「はぐるまの おと、しんぞう みたいだね。したに きた だいに のって、いまの うちに うえまで いこう！」','Akari: That sounds like a heartbeat. Let’s catch the lift when it comes down!'],
  clockEnter: ['時計塔を登る','とけいとうを のぼる','Climb the clocktower'],
  clockGoal: ['昇降機と点検台に乗り、塔の記憶を探す','しょうこうきと てんけんだいに のり、とうの きおくを さがす','Ride the lifts to find the tower’s memory'],
  phaseGoal: ['透過ダッシュで青い格子を抜ける','とうか ダッシュで あおい こうしを ぬける','Phase Dash through the blue grate'],
  tideGateGoal: ['塔の東端から沈没神殿へ進む','とうの ひがしはしから ちんぼつ しんでんへ すすむ','Take the east passage into the Sunken Temple'],
  phaseLabel: ['透過ダッシュ','とうか ダッシュ','Phase Dash'],
  phaseDash: ['透過ダッシュを習得。青い格子はダッシュで抜けられる。','とうか ダッシュを おぼえた。あおい こうしは ダッシュで ぬけられる。','Phase Dash learned. Dash through blue grates.'],
  phaseLocked: ['青い格子を抜ける力が必要だ。','あおい こうしを ぬける ちからが ひつようだ。','You need a way to pass through the blue grate.'],
  gearWarning: ['歯車が閉じる','はぐるまが とじる','Gear teeth closing'],
  temple: ['深海の沈没神殿','しんかいの ちんぼつ しんでん','Sunken Temple'],
  templeIntro: ['あかり「時計塔の先が海の底につながってる！ 泡がたまっている部屋で息をしてから、奥へ行こう」','あかり「とけいとうの さきが うみの そこに つながってる！ あわが たまっている へやで いきを してから、おくへ いこう」','Akari: The tower opens onto the sea floor! Catch your breath in the air pocket before we head deeper.'],
  templeEnter: ['神殿へ潜る','しんでんへ もぐる','Dive into the temple'],
  templeGoal: ['上昇して空気だまりへ。奥で潮息の記憶を探す','じょうしょうして くうきだまりへ。おくで しおいきの きおくを さがす','Swim up to the air pocket, then find the Tide Breath memory'],
  tideGoal: ['底の通路を抜けて潮鐘の間へ。時計塔にも戻れる','そこの つうろを ぬけて しおがねの まへ。とけいとうにも もどれる','Use the lower passage to reach the Tidal Bell Vault or return to the tower'],
  tideBreath: ['潮息を習得。水中でも息ができる。','しおいきを おぼえた。すいちゅうでも いきが できる。','Tide Breath learned. You can breathe underwater.'],
  tideLocked: ['この門の潮流には、潮息が必要だ。','この もんの ちょうりゅうには、しおいきが ひつようだ。','You need Tide Breath to travel through this current.'],
  reefDefeated: ['珊瑚ウツボが引き返した。','さんご ウツボが ひきかえした。','The coral moray retreats.'],
  reefWarning: ['珊瑚ウツボが突進する · 上下にかわす','さんご ウツボが とっしんする・うえや したに よける','Moray charge · Swim up or down'],
  air: ['酸素','さんそ','Air'],
  rise: ['浮上','ふじょう','Swim Up'],
  dive: ['潜る','もぐる','Dive'],
  swimControls: ['↑ または Z 浮上　↓ または S 潜る','↑ または Z ふじょう　↓ または S もぐる','↑ or Z Swim Up · ↓ or S Dive'],
  tidalVault: ['潮鐘の間','しおがねの ま','Tidal Bell Vault'],
  vaultIntro: ['あかり「鐘が鳴るたびに、水が動いてる。光る高さを見れば、次にどこへ波が来るか分かりそう」','あかり「かねが なるたびに、みずが うごいてる。ひかる たかさを みれば、つぎに どこへ なみが くるか わかりそう」','Akari: The water moves every time the bell rings. Watch the glowing line to see where the next wave will go.'],
  vaultEnter: ['潮鐘の間へ進む','しおがねの まへ すすむ','Enter the vault'],
  vaultGoal: ['波を上下にかわし、装甲が開いた核を狙う','なみを うえや したに よけ、そうこうが ひらいた かくを ねらう','Swim clear of the waves and strike the exposed core'],
  vaultClear: ['いちばん奥の門から紅蓮の地下炉へ','いちばん おくの もんから ぐれんの ちかろへ','Enter the Crimson Underfurnace through the far gate'],
  bell: ['潮鐘の守護者','しおがねの しゅごしゃ','Tidal Bell Warden'],
  bellBottom: ['底を走る波 · 浮上する','そこを はしる なみ・ふじょうする','Bottom wave · Swim up'],
  bellSurface: ['水面を走る波 · 深く潜る','すいめんを はしる なみ・ふかく もぐる','Surface wave · Dive deep'],
  bellRising: ['水位が上がる','すいいが あがる','Water rising'],
  bellFalling: ['水位が下がる','すいいが さがる','Water falling'],
  bellFlood: ['外殻が割れ、守護者が水位を変え始めた。','そとの からが われ、しゅごしゃが すいいを かえはじめた。','The shell cracks. The warden begins to shift the water level.'],
  bellDefeated: ['潮鐘が静まり、東の門が開いた。','しおがねが しずまり、ひがしの もんが ひらいた。','The bell falls silent and the east gate opens.'],
  bellLocked: ['潮鐘の守護者が東の門を封じている。','しおがねの しゅごしゃが ひがしの もんを ふうじている。','The Tidal Bell Warden keeps this gate sealed.'],
  furnace: ['紅蓮の地下炉','ぐれんの ちかろ','Crimson Underfurnace'],
  kiln: ['焼成工房','しょうせい こうぼう','Kiln Workshop'],
  furnaceIntro: ['あかり「海の底に、こんなに熱いところが？ 青い管はまだ冷たい。向こう側の弁を開けば、水を流せそうだね」','あかり「うみの そこに、こんなに あつい ところが？ あおい くだは まだ つめたい。むこうがわの べんを ひらけば、みずを ながせそうだね」','Akari: How is it this hot under the sea? The blue pipe is still cold. The valve across the channel should let the water through.'],
  furnaceEnter: ['地下炉へ進む','ちかろへ すすむ','Enter the furnace'],
  furnaceGoal: ['足場を渡り、溶岩の先で冷却弁を開く','あしばを わたり、ようがんの さきで れいきゃくべんを ひらく','Cross the ledges and open the canal valve'],
  canalValve: ['冷却弁を開く','れいきゃくべんを ひらく','Open the coolant valve'],
  canalCooled: ['水が流れて溶岩が固まり、焼成工房への門が開いた。','みずが ながれて ようがんが かたまり、しょうせい こうぼうへの もんが ひらいた。','Coolant hardens the lava and opens the path to the kiln.'],
  canalLocked: ['溶岩の先にある冷却弁を開こう。','ようがんの さきに ある れいきゃくべんを ひらこう。','Open the coolant valve beyond the lava.'],
  kilnEnter: ['奥の門から焼成工房へ','おくの もんから しょうせい こうぼうへ','Enter the kiln through the far gate'],
  kilnGoal: ['噴気をかわし、青い弁にあかりの星弾を当てる','ふんきを かわし、あおい べんに あかりの せいだんを あてる','Avoid the vents and hit the blue valve with Akari’s Star Shot'],
  remoteValve: ['青い弁は星弾を当てると回りそうだ。','あおい べんは せいだんを あてると まわりそうだ。','A Star Shot should turn this blue valve.'],
  kilnLocked: ['焼成工房の噴気を止めると、この通路が開く。','しょうせい こうぼうの ふんきを とめると、この つうろが ひらく。','Cooling the kiln vents will open this passage.'],
  kilnCooled: ['噴気が止まり、地下炉への近道が開いた。','ふんきが とまり、ちかろへの ちかみちが ひらいた。','The vents cool and a shortcut to the furnace opens.'],
  kilnClear: ['奥の門から炉心へ。冷却路から地下炉にも戻れる','おくの もんから ろしんへ。れいきゃくろから ちかろにも もどれる','Enter the furnace core or take the coolant shortcut back'],
  ventWarning: ['蒸気が噴き出す','じょうきが ふきだす','Steam vent about to erupt'],
  kilnWarning: ['炉番コロが転がる · ジャンプでかわす','ろばん コロが ころがる・ジャンプで よける','Kiln Roller charge · Jump clear'],
  kilnDefeated: ['炉番コロの火が消えた。','ろばん コロの ひが きえた。','The Kiln Roller goes quiet.'],
  furnaceWarden: ['熔輪の炉心','ようりんの ろしん','Furnace Core'],
  warden: ['熔輪の守護者','ようりんの しゅごしゃ','Furnace Warden'],
  wardenIntro: ['あかり「炉心を守ってるのは、あの大きな水車だね。下の弁を開いて、冷えた時に狙おう」','あかり「ろしんを まもってるのは、あの おおきな すいしゃだね。したの べんを ひらいて、ひえた ときに ねらおう」','Akari: That huge wheel is guarding the core. Turn the lower valve, then strike when the core cools.'],
  wardenEnter: ['炉心へ進む','ろしんへ すすむ','Enter the furnace core'],
  wardenGoal: ['手動弁で冷却し、開いた炉心を狙う','しゅどうべんで れいきゃくし、ひらいた ろしんを ねらう','Turn the valve and strike the exposed core'],
  wardenDual: ['手動弁と、星弾で回す上段の弁を開く','しゅどうべんと、せいだんで まわす うえの べんを ひらく','Turn the hand valve and hit the upper valve with a Star Shot'],
  wardenWheel: ['手動弁を開く','しゅどうべんを ひらく','Turn the hand valve'],
  wardenRemote: ['上の弁にあかりの星弾を当てよう。','うえの べんに あかりの せいだんを あてよう。','Hit the upper valve with Akari’s Star Shot.'],
  wardenHeat: ['炉の熱','ろの ねつ','Furnace heat'],
  handCircuit: ['手動弁','しゅどうべん','Hand valve'],
  starCircuit: ['星弾の弁','せいだんの べん','Star Shot valve'],
  wardenCooling: ['冷却水が炉心に流れ込む。','れいきゃくすいが ろしんに ながれこむ。','Coolant floods the core.'],
  wardenWait: ['冷却中','れいきゃくちゅう','Cooling'],
  wardenSplit: ['上の配管が開いた。二つの弁で炉を冷やそう。','うえの はいかんが ひらいた。ふたつの べんで ろを ひやそう。','The upper pipe bursts open. Use both valves to cool the furnace.'],
  wardenFloor: ['床を走る熱波 · 跳んでかわす','ゆかを はしる ねっぱ・とんで かわす','Floor blast · Jump clear'],
  wardenCatwalk: ['上段を走る蒸気 · 下へ','うえを はしる じょうき・したへ','High steam blast · Stay low'],
  wardenLocked: ['熔輪の守護者が聖域への門を守っている。','ようりんの しゅごしゃが せいいきへの もんを まもっている。','The Furnace Warden guards the sanctuary gate.'],
  wardenDefeated: ['炉心が静まり、聖域への門が開いた。','ろしんが しずまり、せいいきへの もんが ひらいた。','The core falls silent. The sanctuary gate opens.'],
  frostGateGoal: ['東の門から永久凍土の聖域へ','ひがしの もんから えいきゅうとうどの せいいきへ','Take the east gate to the Permafrost Sanctuary'],
  permafrost: ['永久凍土の聖域','えいきゅうとうどの せいいき','Permafrost Sanctuary'],
  frostIntro: ['あかり「雪の上なら止まれる。青く光る氷に乗る前に、早めに曲がろう」','あかり「ゆきの うえなら とまれる。あおく ひかる こおりに のる まえに、はやめに まがろう」','Akari: Snow gives us grip. Turn early when you reach the blue ice.'],
  frostEnter: ['聖域へ進む','せいいきへ すすむ','Enter the sanctuary'],
  frostGoal: ['雪の足場で止まり、氷上を渡って氷紋の靴を探す','ゆきの あしばで とまり、こおりの うえを わたって ひょうもんの くつを さがす','Use the snowy footholds and find the Froststep Boots'],
  takeFrostBoots: ['氷紋の靴を取る','ひょうもんの くつを とる','Take the Froststep Boots'],
  frostStep: ['氷紋の靴を入手。氷の上でも止まれる。','ひょうもんの くつを てにいれた。こおりの うえでも とまれる。','Froststep Boots acquired. You can now stop on ice.'],
  frostClear: ['氷紋の靴で上段の門へ','ひょうもんの くつで うえの もんへ','Climb to the upper gate in your Froststep Boots'],
  frostSpire: ['霜柱の稜線','しもばしらの りょうせん','Frostspine Ridge'],
  spireGoal: ['雪と氷の足場を登り、稜線の門へ','ゆきと こおりの あしばを のぼり、りょうせんの もんへ','Climb the snowy ledges to the ridge gate'],
  observatory: ['星潮の天文回廊','せいちょうの てんもんかいろう','Star Tide Observatory'],
  observatoryIntro: ['あかり「星が上に流れてる。あの天文模型を回せば、私たちも星の流れに乗れそう」','あかり「ほしが うえに ながれてる。あの てんもんもけいを まわせば、わたしたちも ほしの ながれに のれそう」','Akari: The stars are drifting up. If we turn that orrery, we might be able to ride the current.'],
  observatoryEnter: ['天文回廊へ進む','てんもんかいろうへ すすむ','Enter the observatory'],
  turnOrrery: ['模型を回す','もけいを まわす','Turn the orrery'],
  tideSwitched: ['星の流れが切り替わった。光の柱に入ろう。','ほしの ながれが きりかわった。ひかりの はしらに はいろう。','The current has shifted. Step into the column of light.'],
  observatoryGoal: ['模型を回し、星の流れで上段へ','もけいを まわし、ほしの ながれで うえへ','Turn the orrery and ride the current up'],
  observatoryRelay: ['途中の模型で流れを切り替え、上の星図へ','とちゅうの もけいで ながれを きりかえ、うえの せいずへ','Redirect the current at the upper orrery and reach the chart'],
  observatoryChart: ['東側の星の流れに乗って星図を取る','ひがしがわの ほしの ながれに のって せいずを とる','Ride the east current to the Star Chart'],
  gravityGallery:['重力反転の間','じゅうりょくはんてんの ま','Gravity Gallery'],
  gravityIntro:['あかり「星図が床と天井、両方の道を示してる。手前の紋章に触れてみよう」','あかり「せいずが ゆかと てんじょう、りょうほうの みちを しめしてる。てまえの もんしょうに ふれてみよう」','Akari: The chart shows two paths, one on the floor and one on the ceiling. Let’s touch that seal up ahead.'],
  gravityEnter:['反転の間へ進む','はんてんの まへ すすむ','Enter the gallery'],
  takeGravitySeal:['反転の紋章を取る','はんてんの もんしょうを とる','Take the Gravity Seal'],
  gravitySeal:['反転の紋章を入手。この部屋で重力を切り替えられる。','はんてんの もんしょうを てにいれた。この へやで じゅうりょくを きりかえられる。','Gravity Seal acquired. You can flip gravity in this room.'],
  flipGravity:['重力を反転','じゅうりょくを はんてん','Flip gravity'],
  gravityFloor:['床へ引かれている','ゆかへ ひかれている','Gravity toward the floor'],
  gravityCeiling:['天井へ引かれている','てんじょうへ ひかれている','Gravity toward the ceiling'],
  galleryGoal:['反転の紋章を探す','はんてんの もんしょうを さがす','Find the Gravity Seal'],
  galleryFlip:['重力を切り替え、床と天井で壁を回り込む','じゅうりょくを きりかえ、ゆかと てんじょうで かべを まわりこむ','Flip gravity to go around the walls'],
  galleryFight:['天秤の観測機の光線をかわし、開いた核を狙う','てんびんの かんそくきの こうせんを よけ、ひらいた かくを ねらう','Dodge the automaton’s beam and strike its exposed core'],
  dialWarning:['床を走る光線が来る','ゆかを はしる こうせんが くる','Floor beam incoming'],
  dialOpen:['観測機の核が開いた','かんそくきの かくが ひらいた','The automaton’s core is exposed'],
  lensLocked:['天秤の観測機を倒すと近道が開く。','てんびんの かんそくきを たおすと ちかみちが ひらく。','Defeat the Balance Automaton to open the shortcut.'],
  balanceLens:['天秤のレンズを入手。最大HPが1増え、帰りの近道が開いた。','てんびんの レンズを てにいれた。さいだい エイチピーが 1ふえ、かえりの ちかみちが ひらいた。','Balance Lens acquired. Max HP increased by 1 and the shortcut opened.'],
  galleryClear:['レンズで東の境界城への門が開く','レンズで ひがしの きょうかいじょうへの もんが ひらく','Use the lens at the east gate to the castle'],
  boundaryCastle:['継界の境界城','けいかいの きょうかいじょう','Boundary Castle'],
  boundaryIntro:['あかり「門の向こうに、別々の空が見える。まず下のプリズムを回して、光で橋をつなげよう」','あかり「もんの むこうに、べつべつの そらが みえる。まず したの プリズムを まわして、ひかりで はしを つなげよう」','Akari: Two different skies beyond those gates. First, turn the lower prism so its beam can raise the bridge.'],
  boundaryEnter:['境界城へ進む','きょうかいじょうへ すすむ','Enter the castle'],
  turnPrism:['プリズムを回す','プリズムを まわす','Turn the prism'],
  castleWestLit:['西の光受けが点灯。中央へ渡れる。','にしの ひかりうけが てんとう。ちゅうおうへ わたれる。','The west receiver is lit. The bridge to the middle is up.'],
  castleEastLit:['東の光受けが点灯。奥の門が開いた。','ひがしの ひかりうけが てんとう。おくの もんが ひらいた。','The east receiver is lit. The far gate is open.'],
  castleUnlit:['光が床へ向いた。プリズムを回すと進路が変わる。','ひかりが ゆかへ むいた。プリズムを まわすと すすむ ほうこうが かわる。','The beam points at the floor. Turn a prism to redirect it.'],
  castleGoal:['下のプリズムを回して光を上へ送る','したの プリズムを まわして ひかりを うえへ おくる','Turn the lower prism to send the beam upward'],
  castleWest:['西の光で現れた橋を渡り、中央のハンドルへ','にしの ひかりで あらわれた はしを わたり、ちゅうおうの ハンドルへ','Cross the west-powered bridge to the middle wheel'],
  castleEast:['東の橋を渡り、境界の道標を取る','ひがしの はしを わたり、きょうかいの みちしるべを とる','Cross the east bridge to reach the Boundary Waymark'],
  castleClear:['奥の双門へ進むか、東の近道で時計塔へ','おくの そうもんへ すすむか、ひがしの ちかみちで とけいとうへ','Take the twin gates ahead or the shortcut east to the clocktower'],
  twinGate:['双天の間','そうてんの ま','Hall of the Twin Skies'],
  twinGateIntro:['あかり「門番が放つ光を、あの鏡で返そう。光が戻れば、胸の核まで届く」','あかり「もんばんが はなつ ひかりを、あの かがみで かえそう。ひかりが もどれば、むねの かくまで とどく」','Akari: We can send the warden’s light back with those mirrors. The reflected beam should reach its core.'],
  twinGateEnter:['双天の間へ進む','そうてんの まへ すすむ','Enter the hall'],
  gateWarden:['双天の門番','そうてんの もんばん','Twin-Sky Warden'],
  gateGoal:['光線と同じ高さの鏡を選ぶ','こうせんと おなじ たかさの かがみを えらぶ','Match the mirror to the height of the beam'],
  gateSwitch:['鏡を切り替える','かがみを きりかえる','Switch the mirrors'],
  gateLower:['下段の鏡','したの かがみ','Lower mirror'],
  gateRaised:['上段の鏡','うえの かがみ','Upper mirror'],
  gateFloor:['床を走る光線','ゆかを はしる こうせん','Floor beam'],
  gateCatwalk:['上段を走る光線','うえを はしる こうせん','Raised beam'],
  gateReflect:['反射光が核へ戻る','はんしゃこうが かくへ もどる','The beam is reflecting toward the core'],
  gateReflected:['光が跳ね返った。胸の核が開く。','ひかりが はねかえった。むねの かくが ひらく。','The beam reflected. The core is opening.'],
  gateSplit:['腕が二つに開いた。次は上段の鏡だ。','うでが ふたつに ひらいた。つぎは うえの かがみだ。','Its arms have split. Set the upper mirror next.'],
  gateDefeated:['双天の門番が道を開いた。','そうてんの もんばんが みちを ひらいた。','The Twin-Sky Warden has opened the way.'],
  gateLocked:['双天の門番が裂け目への門を守っている。','そうてんの もんばんが さけめへの もんを まもっている。','The Twin-Sky Warden guards the rift gate.'],
  gateExit:['東の門から記憶の終焉へ','ひがしの もんから きおくの しゅうえんへ','Take the east gate to Memory’s End'],
  memoryEnd:['記憶の終焉','きおくの しゅうえん','Memory’s End'],
  memoryEndIntro:['あかり「夕方の教室も、雪の回廊も、ここに流れ着いてる。消えたと思っていた景色だよ」','あかり「ゆうがたの きょうしつも、ゆきの かいろうも、ここに ながれついてる。きえたと おもっていた けしきだよ」','Akari: The sunset classroom and the snowy observatory both washed up here. I thought those places were gone.'],
  memoryEndEnter:['裂け目の岸へ進む','さけめの きしへ すすむ','Enter the rift shore'],
  endFind:['浮かぶ足場を渡り、残響の頁へ','うかぶ あしばを わたり、ざんきょうの ページへ','Cross the drifting shelves to the Echo Page'],
  takeEndEcho:['残響の頁を読む','ざんきょうの ページを よむ','Read the Echo Page'],
  endEcho:['「消えた記憶は、ここで順番を待っている」','「きえた きおくは、ここで じゅんばんを まっている」','“The missing memories are here, waiting their turn.”'],
  endClear:['残響の頁を記録した。右下の扉へ','ざんきょうの ページを きろくした。みぎしたの とびらへ','Echo Page recorded. Take the lower door to the right.'],
  echoLocked:['残響の頁を読むと、教室への扉が開く。','ざんきょうの ページを よむと、きょうしつの とびらが ひらく。','Read the Echo Page to open the classroom door.'],
  rememberedClassroom:['残響の教室','ざんきょうの きょうしつ','Echo Classroom'],
  classroomIntro:['高校生「この教室、夕暮れの姿が残ってる。机のそばの灯りを切り替えれば、崩れた床の先まで行けそうだ」','こうこうせい「この きょうしつ、ゆうぐれの すがたが のこってる。つくえの そばの あかりを きりかえれば、くずれた ゆかの さきまで いけそうだ」','The student: I remember this room at sunset. Try the lamps by the desks. The missing floor might still be there in the other memory.'],
  classroomEnter:['教室へ入る','きょうしつへ はいる','Enter the classroom'],
  turnClassroom:['記憶を切り替える','きおくを きりかえる','Switch the memory'],
  classroomDusk:['夕暮れの記憶 · 机の足場を渡る','ゆうぐれの きおく · つくえの あしばを わたる','Sunset memory · Cross the desks'],
  classroomRuin:['崩れた教室 · 灯りで切り替える','くずれた きょうしつ · あかりで きりかえる','Ruined classroom · Switch at the lamp'],
  classroomCross:['夕暮れの記憶 · 次の灯りで切り替える','ゆうぐれの きおく · つぎの あかりで きりかえる','Sunset memory · Switch at the next lamp'],
  classroomFind:['崩れた教室 · 石棚を渡り、ノートへ','くずれた きょうしつ · いしだなを わたり、ノートへ','Ruined classroom · Cross the stone shelves to the notebook'],
  classroomClear:['記憶がつながった。右の扉から学園へ','きおくが つながった。みぎの とびらから がくえんへ','Memories restored. Take the right door back to school.'],
  classroomLocked:['この扉は、教室の日誌を読むと開く。','この とびらは、きょうしつの にっしを よむと ひらく。','Read the classroom notebook to open this door.'],
  schoolReturn:['学園と教室をつなぐ近道を通る','がくえんと きょうしつを つなぐ ちかみちを とおる','Take the school shortcut'],
  classroomMemory:['教室の日誌を読む','きょうしつの にっしを よむ','Read the classroom notebook'],
  notebookRestored:['日誌を記録した。渡り廊下への近道が開いた。','にっしを きろくした。わたりろうかへの ちかみちが ひらいた。','Notebook recorded. The school shortcut is open.'],
  notebookTitle:['明日も教室で','あしたも きょうしつで','See You in Class Tomorrow'],
  notebookStory:['日誌の最後の一行は「また明日」。あかりが指でなぞると、夕暮れの机も、ひび割れた石棚も、同じ教室にとどまった。渡り廊下へ続く扉が開く。','にっしの さいごの いちぎょうは「また あした」。あかりが ゆびで なぞると、ゆうぐれの つくえも、ひびわれた いしだなも、おなじ きょうしつに とどまった。わたりろうかへ つづく とびらが ひらく。','The last line reads, “See you tomorrow.” Akari traces the words. The sunset desks and the broken stone shelves settle into the same room, and the door to the school corridor opens.'],
  notebookContinue:['教室に戻る','きょうしつに もどる','Return to the classroom'],
  boundaryLocked:['境界の道標があれば、この門が開く。','きょうかいの みちしるべが あれば、この もんが ひらく。','This gate opens with the Boundary Waymark.'],
  takeBoundaryMark:['境界の道標を取る','きょうかいの みちしるべを とる','Take the Boundary Waymark'],
  boundaryMark:['境界の道標を入手。橋が固定され、時計塔への近道が開いた。','きょうかいの みちしるべを てにいれた。はしが こていされ、とけいとうへの ちかみちが ひらいた。','Boundary Waymark acquired. Both bridges are fixed and the clocktower shortcut is open.'],
  observatoryAdvance:['下の通路を東へ進み、星図で次の門を開く','したの つうろを ひがしへ すすみ、せいずで つぎの もんを ひらく','Follow the lower walkway east to the gate marked on the chart'],
  observatoryExit: ['上段の門で聖域に戻れる','うえの もんから せいいきに もどれる','The upper gate leads back to the sanctuary'],
  takeStarChart: ['星図を取る','せいずを とる','Take the Star Chart'],
  starChart: ['星図を入手。聖域への近道が開いた。','せいずを てにいれた。せいいきへの ちかみちが ひらいた。','Star Chart acquired. The shortcut to the sanctuary is open.'],
  bootsLocked: ['霜柱の稜線へ進むには氷紋の靴が必要。','しもばしらの りょうせんへ すすむには ひょうもんの くつが ひつよう。','The ridge gate requires Froststep Boots.'],
  chartLocked: ['この門は天文回廊の星図で開く。','この もんは てんもんかいろうの せいずで ひらく。','The observatory’s Star Chart opens this gate.'],
  lanternBeam: ['高い光線 · 地面でかわす','たかい こうせん・じめんで かわす','High beam · Stay low'],
  lanternSweep: ['地を払う刃 · 跳んでかわす','ちを はらう は・とんで かわす','Low sweep · Jump clear'],
  lanternDefeated: ['からくり街灯が停止し、東の門が開いた。','からくり がいとうが とまり、ひがしの もんが ひらいた。','The Clockwork Lantern stops and the east gate opens.'],
  lanternLocked: ['からくり街灯が東の門を封じている。','からくり がいとうが ひがしの もんを ふうじている。','The Clockwork Lantern keeps the east gate sealed.'],
  libraryIntro: ['崩れた昇降機の奥に、手がかりが光っている。昇降機が動かなくても、両側の壁ならまだ登れそうだ。','こわれた しょうこうきの おくに、てがかりが ひかっている。しょうこうきが うごかなくても、りょうがわの かべなら まだ のぼれそうだ。','Something shines beyond the broken lift. The two walls may still offer a way up.'],
  libraryEnter: ['図書迷宮へ進む','としょ めいきゅうへ すすむ','Enter the library'],
  libraryGoal: ['書架の奥にある壁蹴りの記憶を探す','しょかの おくに ある かべけりの きおくを さがす','Find the wall-kick memory beyond the shelves'],
  wallKickGoal: ['明るい壁に向かってジャンプ。左右の壁を交互に蹴って登る','あかるい かべに むかって ジャンプ。ひだりと みぎの かべを こうごに けって のぼる','Jump into a marked wall, then leap between the two walls'],
  wallKick: ['壁蹴りを習得。壁に向かって移動しながらジャンプ。','かべけりを おぼえた。かべに むかって うごきながら ジャンプ。','Wall Kick learned. Move into a marked wall and press Jump.'],
  archiveMemory: ['大索引を回収。渡り廊下への道が開いた。','だいさくいんを かいしゅう。わたりろうかへの みちが ひらいた。','Index recovered. A route to the gallery opens.'],
  canopySeed: ['双灯の種を回収。最大HPが1増えた。','そうとうの たねを かいしゅう。さいだい エイチピーが ひとつ ふえた。','Twinlight Seed recovered. Max HP +1.'],
  returnSeed: ['壁蹴りで大樹の上層に戻り、双灯の種を探す','かべけりで たいじゅの うえに もどり、そうとうの たねを さがす','Revisit the tree’s upper branches for the Twinlight Seed'],
  indexGoal: ['大索引の扉からエルシオンへ。渡り廊下にも戻れる','だいさくいんの とびらから エルシオンへ。わたりろうかにも もどれる','Take the index gate to Elcion or return to the gallery'],
  archiveLocked: ['扉のくぼみに大樹の記憶が合いそうだ。','とびらの くぼみに たいじゅの きおくが あいそうだ。','The tree’s memory fits this doorway.'],
  indexLocked: ['大索引で開く扉だ。','だいさくいんで ひらく とびらだ。','The library index opens this door.'],
  prism: ['晶殻の番人','しょうかくの ばんにん','Prism Warden'],
  prismFight: ['足場で波をかわし、開いた核を狙う','あしばで なみを かわし、ひらいた かくを ねらう','Dodge the waves and strike the exposed core'],
  prismLow: ['地を這う波 · 足場へ','じめんを はう なみ・あしばへ','Ground wave · Take a ledge'],
  prismHigh: ['高所を襲う波 · 地面へ','たかい ところに くる なみ・じめんへ','High wave · Get to the ground'],
  prismOpen: ['核が露出','かくが みえている','Core exposed'],
  prismShatter: ['外殻が割れる','そとの からが われる','Shell shattering'],
  prismBroken: ['外殻が割れ、今度は高所にも波が来る。','そとの からが われ、こんどは たかい ところにも なみが くる。','The shell cracks. Waves can now travel overhead.'],
  prismDefeated: ['晶殻の番人を倒した。奥の扉が開いた。','しょうかくの ばんにんを たおした。おくの とびらが ひらいた。','The Prism Warden falls. The far gate opens.'],
  prismLocked: ['晶殻の番人が奥の道を守っている。','しょうかくの ばんにんが おくの みちを まもっている。','The Prism Warden guards this route.'],
  rootsLocked: ['大樹の根が道を塞いでいる。','たいじゅの ねが みちを ふさいでいる。','The tree’s roots block this path.'],
  treeMemory: ['根がほどけ、渡り廊下への近道が開いた。','ねが ほどけ、わたりろうかへの ちかみちが ひらいた。','The roots part, opening a shortcut to the gallery.'],
  treeGoal: ['大樹の高い足場に残された記憶を探す','たいじゅの たかい あしばに のこされた きおくを さがす','Find the tree’s memory on the high ledge'],
  treeIntro: ['階段の先で、あかりの星杖と大樹の根が同じ色に光った。根をたどれば、あの日の記憶が残っているかもしれない。','かいだんの さきで、あかりの ほしづえと たいじゅの ねが おなじ いろに ひかった。ねを たどれば、あのひの きおくが のこっているかも しれない。','Akari’s staff and the roots answer with the same light. Follow the roots to see what the tree remembers.'],
  treeEnter: ['根の聖所へ進む','ねの せいじょへ すすむ','Enter the sanctuary'],
  treeOpened: ['根を抜けて学園に戻れる','ねを ぬけて がくえんに もどれる','The roots lead back to the academy'],
  caveGoal: ['水門の奥から蛍光晶の地下洞窟へ進む','すいもんの おくから ちか どうくつへ すすむ','Take the passage beyond the sluice into the cavern'],
  map: ['探索地図','たんさく ちず','Exploration Map'],
  ronin: ['反逆の高校生','はんぎゃくの こうこうせい','Rebellious High Schooler'],
  akari: ['星宮あかり','ほしみや あかり','Akari Hoshimiya'],
  find: ['中庭の記憶を探す','なかにわの きおくを さがす','Find the memory in the courtyard'],
  recover: ['廊下の高い足場に戻る','ろうかの たかい あしばに もどる','Return to the high ledge in the gallery'],
  explore: ['渡り廊下の高所にある地下入口を探す','わたりろうかの たかい ところに ある ちかの いりぐちを さがす','Find the high hatch in the gallery'],
  meet: ['地下水路で星明かりを探す','ちか すいろで ほしあかりを さがす','Follow the starlight in the undercroft'],
  relays: ['あかりの星弾で二つの灯籠を灯す','あかりの せいだんで ふたつの とうろうを ともす','Light both lanterns with Akari’s Star Shot'],
  through: ['水門の先から中庭へ戻る','すいもんの さきから なかにわへ もどる','Follow the opened sluice back to the courtyard'],
  complete: ['中庭と地下水路の近道が開いた','なかにわと ちか すいろの ちかみちが ひらいた','The undercroft shortcut is open'],
  leap: ['残響跳躍を習得。空中でもう一度跳べる。','くうちゅうで もういちど とべるように なった。','Echo Leap learned. Jump again in mid-air.'],
  memory: ['「帰りの鐘が鳴るまで、ここで待ってる」','「かえりの かねが なるまで、ここで まってる」','“I’ll wait here until the last bell.”'],
  defeat: ['灯火のもとで目を覚ました。','ともしびの もとで めを さました。','You wake beside the lantern.'],
  guardian: ['番人が砕けた。奥の結晶を調べよう。','ばんにんが くだけた。おくの けっしょうを しらべよう。','The guardian shatters. Examine the crystal beyond it.'],
  lessonShieldReady:['次に受けるダメージを1軽減します。','つぎの ダメージを 1 へらすよ。','The next hit deals 1 less damage.'],
  lessonShieldUsed:['クイズの守りでダメージを1軽減した。','クイズの まもりで ダメージが 1 へった。','Your quiz shield blocked 1 damage.'],
  saved: ['灯火で回復して記録した。','ともしびで かいふくして きろくした。','Rested and saved at the lantern.'],
  locked: ['結晶はまだ反応しない。','けっしょうは まだ はんのうしない。','The crystal is dormant.'],
  joined: ['星宮あかりが仲間になった。','ほしみや あかりが なかまに なった。','Akari Hoshimiya joined the party.'],
  relay: ['星灯籠に火が入った。','ほし とうろうに ひが はいった。','A star lantern lights up.'],
  sluice: ['二つの灯籠が光り、水門が開いた。','ふたつの とうろうが ひかり、すいもんが ひらいた。','Both lanterns shine. The sluice opens.'],
  hatchLocked: ['残響跳躍で足場に上がって調べよう。','くうちゅうで もういちど とんで、あしばに あがろう。','Reach the ledge with Echo Leap to open the hatch.'],
  sluiceLocked: ['水門は地下から開けられそうだ。','すいもんは ちかから あけられそうだ。','The sluice opens from the undercroft.'],
  rootDefeated: ['根喰いの放った波が止んだ。','ねくいの はなった なみが やんだ。','The root guardian collapses.'],
  meeting: ['床の下で何か光ってると思ったら、人が来た！ この灯籠、星弾を当てれば点きそう。高い方は足場から、低い方は通路から狙おう。','ゆかの したで なにか ひかってると おもったら、ひとが きた！ この とうろう、せいだんを あてれば つきそう。たかい ほうは あしばから、ひくい ほうは つうろから ねらおう。','Something was glowing under the floor, and then you showed up! My Star Shot should light those lanterns. Aim at the high one from the ledge, and the low one from the walkway.'],
  meetingConfirm: ['一緒に行こう','いっしょに いこう','Let’s go together'],
  crossoverRoster:['仲間を選ぶ','なかまを えらぶ','Choose a party member'],
  crossoverReady:['鐘楼の記憶から、ダンジョンズ2の仲間が合流した。','しょうろうの きおくから、ダンジョンズ2の なかまが ごうりゅうした。','The Dungeons 2 travelers have joined from the belfry memory.'],
  switchHero: ['交代','こうたい','Switch hero'],
  starShot: ['星弾','せいだん','Star Shot'],
  rest: ['灯火で休む','ともしびで やすむ','Rest at the lantern'],
  passage: ['通路を進む','つうろを すすむ','Take the passage'],
  hatch: ['地下水路へ','ちか すいろへ','Enter the undercroft'],
  shortcut: ['水門の近道を通る','すいもんの ちかみちを とおる','Take the sluice shortcut'],
  recruit: ['あかりと話す','あかりと はなす','Talk to Akari'],
  takeLeap: ['結晶に触れる','けっしょうに ふれる','Touch the crystal'],
  takeMemory: ['記憶を開く','きおくを ひらく','Recover the memory'],
  roomLesson: ['全問正解で次の被ダメージ−1','ぜんもんせいかい：つぎの ダメージ−1','All correct: −1 on your next hit'],
  lessonShield: ['クイズの守り：次のダメージ−1','クイズの まもり：つぎの ダメージ−1','Quiz shield: −1 on your next hit'],
  move: ['移動','いどう','Move'],
  jump: ['ジャンプ','ジャンプ','Jump'],
  slash: ['斬撃','ざんげき','Slash'],
  dash: ['ダッシュ','ダッシュ','Dash'],
  examine: ['調べる','しらべる','Examine'],
  moveLabel:['移動','いどう','Move'],jumpLabel:['ジャンプ','ジャンプ','Jump'],attackLabel:['攻撃','こうげき','Attack'],
  dashLabel:['ダッシュ','ダッシュ','Dash'],riseLabel:['浮上','ふじょう','Swim up'],diveLabel:['潜る','もぐる','Dive'],
  controls: ['← → 移動　Z ジャンプ　X 攻撃　C ダッシュ　E 調べる','← → いどう　Z ジャンプ　X こうげき　C ダッシュ　E しらべる','← → Move · Z Jump · X Attack · C Dash · E Examine'],
  swapHint: ['Q 交代','Q こうたい','Q Switch hero'],
  loadingField: ['冒険の画面を準備しています…','ぼうけんの がめんを じゅんびしています…','Preparing the adventure view…'],
  unavailable: ['この端末では描画を開始できませんでした。','この たんまつでは がめんを ひょうじ できませんでした。','The graphics renderer could not start on this device.'],
  unsaved: ['この端末では冒険を記録できませんでした。','この たんまつでは ぼうけんを きろくできませんでした。','This device could not save your adventure.'],
} satisfies Record<string, Text>;

const stories={
  renArrival:{heading:'renWelcome',body:'renStory',confirm:'renConfirm',art:renMeetingArt,aria:'renWelcome'},
  echoBelfry:{heading:'echoBelfry',body:'belfryIntro',confirm:'belfryEnter',art:clocktowerArt,aria:'echoBelfry'},
  belfryRefrain:{heading:'belfryPage',body:'belfryAfter',confirm:'belfryClose',art:belfryMeetingArt,aria:'belfryPage'},
  keeper:{heading:'lastBell',body:'bellStory',confirm:'freeClock',art:lastBellArt,aria:'lastBell'},
  daybreak:{heading:'daybreak',body:'finale',confirm:'roam',art:daybreakArt,aria:'daybreak'},
  akari:{heading:'akari',body:'meeting',confirm:'meetingConfirm',art:meetingArt,aria:'joined'},
  tree:{heading:'tree',body:'treeIntro',confirm:'treeEnter',art:treeArt,aria:'tree'},
  library:{heading:'library',body:'libraryIntro',confirm:'libraryEnter',art:libraryArt,aria:'library'},
  elcion:{heading:'elcion',body:'elcionIntro',confirm:'elcionEnter',art:elcionArt,aria:'elcion'},
  clocktower:{heading:'clocktower',body:'clockIntro',confirm:'clockEnter',art:clocktowerArt,aria:'clocktower'},
  temple:{heading:'temple',body:'templeIntro',confirm:'templeEnter',art:templeArt,aria:'temple'},
  tidalVault:{heading:'tidalVault',body:'vaultIntro',confirm:'vaultEnter',art:tidalVaultArt,aria:'tidalVault'},
  furnace:{heading:'furnace',body:'furnaceIntro',confirm:'furnaceEnter',art:furnaceArt,aria:'furnace'},
  furnaceWarden:{heading:'furnaceWarden',body:'wardenIntro',confirm:'wardenEnter',art:wardenArt,aria:'furnaceWarden'},
  permafrost:{heading:'permafrost',body:'frostIntro',confirm:'frostEnter',art:frostArt,aria:'permafrost'},
  observatory:{heading:'observatory',body:'observatoryIntro',confirm:'observatoryEnter',art:observatoryArt,aria:'observatory'},
  gravityGallery:{heading:'gravityGallery',body:'gravityIntro',confirm:'gravityEnter',art:gravityArt,aria:'gravityGallery'},
  boundaryCastle:{heading:'boundaryCastle',body:'boundaryIntro',confirm:'boundaryEnter',art:boundaryArt,aria:'boundaryCastle'},
  twinGate:{heading:'twinGate',body:'twinGateIntro',confirm:'twinGateEnter',art:twinGateArt,aria:'twinGate'},
  memoryEnd:{heading:'memoryEnd',body:'memoryEndIntro',confirm:'memoryEndEnter',art:memoryEndArt,aria:'memoryEnd'},
  rememberedClassroom:{heading:'rememberedClassroom',body:'classroomIntro',confirm:'classroomEnter',art:rememberedClassroomArt,aria:'rememberedClassroom'},
  notebook:{heading:'notebookTitle',body:'notebookStory',confirm:'notebookContinue',art:classroomNotebookArt,aria:'notebookTitle'},
} as const;
type StoryId=keyof typeof stories;
const recruitDialogue={
  akari:[{speaker:'ronin',cue:'akariJoinRonin'},{speaker:'akari',cue:'akariJoinAkari'}],
  renArrival:[{speaker:'ren',cue:'renJoinRen'},{speaker:'ronin',cue:'renJoinRonin'}],
} as const;
const hasStory=(room:ChronicleProgress['room']):room is Extract<StoryId,ChronicleProgress['room']>=>Object.prototype.hasOwnProperty.call(stories,room);
const currentBoss=(game:Game)=>game.lastBell??game.gateWarden??game.warden??game.bell??game.prism;
const label=(value:Text,language:LanguageMode)=>value[language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
type Controls={ held: Map<string,Command>; taps: Set<Command>; edges: ChronicleCombatEdge[] };
const queueCombat=(controls:Controls,edge:ChronicleCombatEdge)=>{
  // A few presses can arrive between animation frames (e.g. quick touch input).
  // Keep their order but drop old edges if noisy hardware floods the queue.
  if(controls.edges.length>=8)controls.edges.shift();
  controls.edges.push(edge);
};
const scoreHud=(game:Game)=>({
 charge:Math.ceil(game.score.amount/4)*4,notice:game.score.notice,
 effects:(Object.keys(game.score.ailments) as AilmentId[]).map(id=>[id,Math.ceil(game.score.ailments[id]!.remaining/60)] as const),
});
const getHud=(game:Game,previous?:{room:Game['progress']['room'];musicGuardian?:ChronicleGuardianKind})=>({
  mobilityReady:game.mobility.ready,mobilityFolded:game.mobility.folded,mobilityWard:game.mobility.ward,
  mobilityCharged:game.mobility.charge>=29,mobilityHooked:!!game.mobility.rope,mobilityMessage:game.mobility.message,
  ...game.progress, echoGoal:finalEchoGoal(game.progress,game.finalEchoScene),echoPhase:!!game.finalEchoScene, starTide:game.starTide, gravity:game.player.gravity, hearts:game.player.hearts, notice:game.notice, interaction:interactionAt(game),
  classroomPhase:game.classroomPhase, classroomCenter:game.progress.room==='rememberedClassroom'&&game.player.x>=548,
  bossType:game.cantor?'cantor':game.lastBell?'lastBell':game.gateWarden?'gateWarden':game.warden?'warden':game.bell?'bell':game.prism?'prism':undefined,
  musicGuardian:engagedChronicleGuardian(game.guardian,game.player,previous?.room===game.progress.room?previous.musicGuardian:undefined),
  bossMode:game.cantor?.mode??currentBoss(game)?.mode,bossHp:game.cantor?.hp??currentBoss(game)?.hp??0,
  cantorTone:game.cantor?.tone,
  mp:game.combat.mp,maxMp:game.combat.maxMp,weapon:game.combat.weapon,face:game.player.face,
  pickup:game.field.recent?.id,
  finisherReward:game.finisherReward, finisherReady:finisherLearned(game.progress,game.progress.hero),
  scoreStamp:JSON.stringify([scoreHud(game),game.progress.scorePack]),
  castFeedback:game.combat.lastMoveTicks>0?game.combat.feedback:null,
  lastTechnique:game.combat.lastMoveTicks>0?game.combat.lastMove:null,
  bossWave:currentBoss(game)?.wave,bossPhase:currentBoss(game)?.phase,
  gateMirrors:game.gateWarden?.mirrors,
  wardenValves:game.warden?.valves??0,wardenHeat:Math.ceil((game.warden?.heat??0)/5),
  dialPhase:game.guardian?.kind==='dial'?game.guardian.phase:undefined,
  dialReached:game.progress.room==='gravityGallery'&&game.player.x>1080,
  enemyHint:game.guardian?.kind==='lantern' && game.guardian.phase==='charge' ? game.guardian.strike : undefined,
  gearWarning:game.progress.room==='clocktower' && Math.abs(game.player.x-CLOCK_SHUTTER[0])<150
    && Math.abs(game.player.y-272)<60 && clockShutterAt(game.tick,game.player)==='warning',
  swimming:game.player.swimming, air: Math.ceil(20*game.player.air/FULL_AIR),
  reefWarning:game.guardian?.kind==='reef' && game.guardian.phase==='charge',
  pastGrate:game.progress.room==='clocktower' && game.player.x>PHASE_GRATE[0]+PHASE_GRATE[2]+10 && game.player.y<=272,
  ventWarning:forgeHazards(game.progress.room).some(h=>h.type==='vent'&&Math.abs(game.player.x-h.area[0])<96&&
    heatState(h,game.tick,game.progress.forgeValves)==='warning'),
  kilnWarning:game.guardian?.kind==='kiln'&&game.guardian.phase==='charge',
} as const);

async function loadPanorama():Promise<ImageData|null>{
  try{
    const image=new Image();
    image.src=twilightArt;
    await image.decode();
    const pixels=document.createElement('canvas');
    pixels.width=image.naturalWidth;pixels.height=image.naturalHeight;
    const ctx=pixels.getContext('2d');
    if(!ctx)return null;
    ctx.drawImage(image,0,0);
    return ctx.getImageData(0,0,pixels.width,pixels.height);
  }catch{return null;}
}

function syncSave(game:Game):boolean{
  game.saveNeeded=false;
  return writeChronicleSave(game.progress);
}

// Keep one camera width across room transitions, including the narrowest room.
const maxCameraWidth=Math.min(...Object.values(ROOMS).map(room=>room.width));
function viewportWidth(){
  if(!window.matchMedia('(orientation: landscape), (pointer: fine) and (min-width: 768px)').matches)return PORTRAIT_WIDTH;
  return Math.min(maxCameraWidth,Math.max(PORTRAIT_WIDTH+1,Math.round(VIEW_HEIGHT*window.innerWidth/window.innerHeight)));
}

export default function ReChronicle({onBack,languageMode='JAPANESE',...challenge}:MiniGameComponentProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [controlProfile,setControlProfile]=useState(readInputProfile);
  const currentControls=useRef(controlProfile);
  const [showControls,setShowControls]=useState(false);
  const controlsOpen=useRef(false);
  const holdThrough=useRef(-1);
  const playChronicleVoice=(...args:Parameters<typeof emitChronicleVoice>)=>{
    if(allowEchoVoice(currentControls.current))return emitChronicleVoice(...args);
  };
  const playEffect=(...args:Parameters<typeof audioService.playAttackEffectSound>)=>{
    if(allowEchoEffects(currentControls.current))audioService.playAttackEffectSound(...args);
  };
  const playUiEffect=(...args:Parameters<typeof audioService.playSound>)=>{
    if(allowEchoEffects(currentControls.current))audioService.playSound(...args);
  };
  const game=useRef<Game|undefined>(undefined);
  const finisherCurrent=useRef<{cue:FinisherFxCue;until:number;reduced:boolean}|null>(null);
  const [finisher,showFinisher]=useState<typeof finisherCurrent.current>(null);
  const clearFinisher=()=>{if(finisherCurrent.current){finisherCurrent.current=null;showFinisher(null);}};
  const input=useRef<Controls>({held:new Map(),taps:new Set(),edges:[]});
  const mobilityTap=useRef<MobilityAction|undefined>(undefined);
  const commandStick=useRef<ChronicleDirection|null>(null);
  const scoreTaps=useRef<ScoreInput[]>([]);
  const shown=useRef<ReturnType<typeof getHud>|undefined>(undefined);
  const lessonOpen=useRef(false);
  const lessonSerial=useRef(0);
  const lessonSession=useRef<(RoomLessonAnswers&{id:number})|null>(null);
  useEffect(()=>()=>{lessonSession.current=null;lessonOpen.current=false;},[]);
  const meetingOpen=useRef(false);
  const [meeting,setMeeting]=useState<StoryId|null>(null);
  const [dialogueIndex,setDialogueIndex]=useState(0);
  const illustratedJoin=meeting==='renArrival'||meeting==='belfryRefrain';
  const recruitment=meeting==='akari'||meeting==='renArrival'?recruitDialogue[meeting]:null;
  const recruitLine=recruitment?.[dialogueIndex];
  const recruitCue=recruitLine?.cue;
  useEffect(()=>{
    if(recruitCue&&allowEchoVoice(currentControls.current))return playChronicleJoinVoice(recruitCue);
  },[recruitCue]);
  useEffect(()=>stopChronicleVoice,[]);
  const rosterOpen=useRef(false);
  const [showRoster,setShowRoster]=useState(false);
  const rosterButton=useRef<HTMLButtonElement>(null);
  const mapOpen=useRef(false);
  const equipmentOpen=useRef(false);
  const equipmentButton=useRef<HTMLButtonElement>(null);
  const [showEquipment,setShowEquipment]=useState(false);
  const [showMap,setShowMap]=useState(false);
  const mapButton=useRef<HTMLButtonElement>(null);
  const techniquesOpen=useRef(false);
  const techniquesButton=useRef<HTMLButtonElement>(null);
  const [showTechniques,setShowTechniques]=useState(false);
  const pendingRoster=useRef(false);
  const toggleRoster=()=>{
    const current=game.current;
    if(!current||practice.current||!dungeons2Unlocked(current.progress)||mapOpen.current||meetingOpen.current||lessonOpen.current||
      equipmentOpen.current||techniquesOpen.current)return;
    if(!rosterOpen.current&&(current.player.attack||current.player.dash||current.player.hurt||current.combat.cast)){
      pendingRoster.current=true;
      return;
    }
    resetInput();
    rosterOpen.current=!rosterOpen.current;setShowRoster(rosterOpen.current);stopChronicleVoice();
    if(!rosterOpen.current)requestAnimationFrame(()=>rosterButton.current?.focus());
  };
  const pickHero=(id:HeroId)=>{
    const current=game.current;
    if(!current||!rosterOpen.current)return;
    if(selectChronicleHero(current,id)){
      const next=getHud(current,shown.current??undefined);shown.current=next;setHud(next);
      setSaveError(!syncSave(current));
      // A missing dedicated guest cue remains silent instead of borrowing another speaker.
      playChronicleVoice(id,'swap');
    }
    toggleRoster();
  };
  const toggleTechniques=()=>{
    if(mapOpen.current||meetingOpen.current||lessonOpen.current||equipmentOpen.current)return;
    resetInput();
    techniquesOpen.current=!techniquesOpen.current;
    setShowTechniques(techniquesOpen.current);
    if(!techniquesOpen.current)requestAnimationFrame(()=>techniquesButton.current?.focus());
  };
  const toggleMap=()=>{
    if(practice.current||meetingOpen.current||lessonOpen.current||techniquesOpen.current||equipmentOpen.current||rosterOpen.current||controlsOpen.current)return;
    resetInput();
    mapOpen.current=!mapOpen.current;
    setShowMap(mapOpen.current);
    if(!mapOpen.current)requestAnimationFrame(()=>mapButton.current?.focus());
  };
  const toggleEquipment=()=>{
    if(practice.current||meetingOpen.current||lessonOpen.current||mapOpen.current||techniquesOpen.current)return;
    resetInput();
    equipmentOpen.current=!equipmentOpen.current;
    setShowEquipment(equipmentOpen.current);
    if(equipmentOpen.current)stopChronicleVoice();
    else requestAnimationFrame(()=>equipmentButton.current?.focus());
  };
  const changeEquipment=(slot:EquipmentSlot,id:string|null)=>{
    const current=game.current;
    if(!current||!equipmentOpen.current||practice.current||!equipFieldItem(current.progress,slot,id))return false;
    const nextHud=getHud(current,shown.current??undefined);shown.current=nextHud;setHud(nextHud);
    setSaveError(!syncSave(current));
    return true;
  };
  const dismissMeeting=()=>{
    resetInput();meetingOpen.current=false;setMeeting(null);setDialogueIndex(0);
  };
  const [hud,setHud]=useState<ReturnType<typeof getHud>>();
  const [titleSave,setTitleSave]=useState(readChronicleSave);
  const hasSave=!!titleSave;
  const [panel,setPanel]=useState<'practice'|'daybreak'|null>(null);
  const practice=useRef(false);
  const echoPractice=useRef(false);
  const prologueRef=useRef<{step:PrologueStep;inspect:boolean}|null>(null);
  const [prologue,setPrologue]=useState<typeof prologueRef.current>(null);
  const endingOpen=meeting==='daybreak'||panel==='daybreak';
  useEffect(()=>{
    if(!panel)return;
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setPanel(null);};
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[panel]);
  const [lesson,setLesson]=useState<number|null>(null);
  const musicStory:ChronicleMusicScene|undefined=endingOpen?'credits':lesson?'lesson':
    meeting==='akari'||meeting==='renArrival'?'recruitment':
    meeting==='belfryRefrain'?'reunion':meeting==='notebook'?'notebook':
    hud?.room==='bellHomeLanding'&&hud.echoPhase?
      hud.finalEcho?.epilogue==='letter'?'echoLetter':hud.finalEcho?.epilogue==='quiet'?'echoQuiet':'echoRescue':undefined;
  const musicDetail={scene:musicStory,guardian:hud?.musicGuardian};
  const music=sceneMusic(hud?.room,hud?.bossType,hud?.bossMode,musicDetail);
  const aceMusic=sceneAceMusic(hud?.room,hud?.bossType,hud?.bossMode,musicDetail);
  const musicSession=useRef<ReturnType<typeof createChronicleMusicSession>|undefined>(undefined);
  useEffect(()=>{
    musicSession.current??=createChronicleMusicSession((cue,options,priority)=>audioService.acquireBgmScene(cue,options,priority),()=>audioService.getBgmMode());
    musicSession.current.set(music,aceMusic);
  },[music,aceMusic]);
  useEffect(()=>{
    let active=true;
    // Mode changes also reach this lease when the player's room is unchanged.
    // Defer to the shared service's own settings transition, and never release
    // the original owner or restart for volume/mute-only settings.
    const unsubscribe=audioService.subscribeNativePocketAudioSettings(()=>queueMicrotask(()=>{if(active)musicSession.current?.refresh();}));
    return ()=>{active=false;unsubscribe();musicSession.current?.dispose();musicSession.current=undefined;};
  },[]);
  const [error,setError]=useState(false);
  const [rendererReady,setRendererReady]=useState(false);
  const [viewWidth,setViewWidth]=useState(viewportWidth);
  const fullscreen=viewWidth!==PORTRAIT_WIDTH;
  useEffect(()=>{
    // Resizing rebuilds the renderer. Wait until the browser chrome settles.
    let timer:number;
    const resize=()=>{
      window.clearTimeout(timer);
      timer=window.setTimeout(()=>setViewWidth(viewportWidth()),140);
    };
    window.addEventListener('resize',resize);
    return ()=>{window.removeEventListener('resize',resize);window.clearTimeout(timer);};
  },[]);
  const [saveError,setSaveError]=useState(false);
  const playing=!!hud;
  const t=(key:keyof typeof message|HeroId)=>label(isDungeons2Hero(key)?dungeons2Name(key):message[key],languageMode);
  const press=(id:string,command:Command)=>{
    if(!input.current.held.has(id))tap(command);
    input.current.held.set(id,command);
  };
  const tap=(command:Command)=>{
    input.current.taps.add(command);
    const edge=moveEdge(command);
    if(edge)queueCombat(input.current,edge);
  };
  const cast=()=>queueCombat(input.current,'technique');
  const resetInput=()=>{
    clearFinisher();
    pendingRoster.current=false;
    mobilityTap.current=undefined;
    input.current.held.clear(); input.current.taps.clear(); input.current.edges.length=0; commandStick.current=null;scoreTaps.current.length=0;
    if(game.current){game.current.score.aim=null;game.current.score.pending=undefined;}
    holdThrough.current=-1;
    if(game.current)clearChronicleInput(game.current.combat);
  };
  const toggleControlPanel=()=>{
    if(!controlsOpen.current&&(meetingOpen.current||lessonOpen.current||mapOpen.current||techniquesOpen.current||
      equipmentOpen.current||rosterOpen.current))return;
    resetInput();stopChronicleVoice();controlsOpen.current=!controlsOpen.current;setShowControls(controlsOpen.current);
  };
  const installInputProfile=(next:ChronicleInputProfile)=>{
    resetInput();currentControls.current=next;setControlProfile(next);
    if(!allowEchoVoice(next))stopChronicleVoice();
    return writeInputProfile(next);
  };
  const key=(a:BindingAction)=>keyMark(bindingFor(controlProfile,a));
  const clearLessonUi=()=>{resetInput();lessonSession.current=null;lessonOpen.current=false;setLesson(null);};
  const beginLesson=(current:Game)=>{
    if(!current.progress.roomLesson.pending||!current.lessonsEnabled||practice.current||lessonOpen.current||
      mapOpen.current||meetingOpen.current||techniquesOpen.current||equipmentOpen.current||
      rosterOpen.current||controlsOpen.current||document.hidden)return false;
    if(current.saveNeeded)setSaveError(!syncSave(current));
    resetInput();lessonOpen.current=true;
    const id=++lessonSerial.current;
    lessonSession.current={id,total:0,wrong:0};setLesson(id);
    return true;
  };
  const finishLesson=(id:number,score:number|null)=>{
    const current=game.current, round=lessonSession.current;
    if(!current||!round||round.id!==id)return;
    if(completeChronicleRoomLesson(current,score!==null&&perfectRoomLesson(round,score))){
      setSaveError(!syncSave(current));
      shown.current=getHud(current,shown.current);setHud(shown.current);
    }
    clearLessonUi();
  };
  const start=(progress:ChronicleProgress,training=false,specialPractice?:'echo'|'prologue')=>{
    echoPractice.current=specialPractice==='echo';
    practice.current=training;
    prologueRef.current=specialPractice==='prologue'?{step:'move',inspect:false}:null;
    setPrologue(prologueRef.current);
    setPanel(null);
    const next=createChronicle(progress,viewWidth,!training,training);
    clearLessonUi();game.current=next;
    shown.current=getHud(next);
    setHud(shown.current);setError(false);if(!playing)setRendererReady(false);setSaveError(!training&&!syncSave(next));
    // A previously queued quiz is an existing obligation, not another arrival.
    if(!training)beginLesson(next);
  };
  const train=(hero:ChronicleProgress['hero'])=>{
    const renJoined=hero==='ren'&&!!titleSave?.renJoined;
    if(hero==='ren'&&!renJoined)return;
    start({...newChronicleProgress(),room:'court',hero,akariJoined:true,renJoined,leap:true},true);
  };
  const trainEcho=()=>{
    const save=readChronicleSave();
    const replay=save&&finalEchoRehearsal(save);
    if(replay)start(replay,true,'echo');
  };
  const trainPrologue=()=>start(prologueProgress(),true,'prologue');
  const flushPendingProgress=()=>{
    const current=game.current;
    if(current?.saveNeeded&&!practice.current)syncSave(current);
  };
  const returnToTitle=()=>{
    flushPendingProgress();clearLessonUi();stopChronicleVoice();game.current=undefined;shown.current=undefined;
    practice.current=false;echoPractice.current=false;prologueRef.current=null;setPrologue(null);setHud(undefined);setError(false);setTitleSave(readChronicleSave());
  };

  useGameplayGamepad('re-chronicle', pad=>{
    if(!playing||error||lessonOpen.current||meetingOpen.current||mapOpen.current||techniquesOpen.current||equipmentOpen.current||rosterOpen.current||controlsOpen.current)return;
    input.current.held.delete('stick');
    input.current.held.delete('padJump');
    input.current.held.delete('padDive');
    if(!pad.active){commandStick.current=null;return;}
    const stick=padDirection(pad.x,pad.y,commandStick.current);
    if(stick&&stick!==commandStick.current)queueCombat(input.current,stick);
    commandStick.current=stick;
    if(Math.abs(pad.x)>.24)input.current.held.set('stick',pad.x<0?'left':'right');
    const commands=readChroniclePadCommands(currentControls.current.pad,pad,!!game.current?.player.swimming);
    if(commands.jumpHeld)input.current.held.set('padJump','jump');
    if(commands.diveHeld)input.current.held.set('padDive','dive');
    if(commands.jump)tap('jump');
    if(commands.cast)cast();
    if(commands.equipment)toggleEquipment();
    if(commands.attack)tap('attack');
    if(commands.dash)tap('dash');
    if(commands.interact)tap('interact');
    if(commands.swap)tap('swap');
    if(commands.map)toggleMap();
  });

  useEffect(()=>{
    if(!playing||!canvas.current)return;
    setRendererReady(false);
    let ready=false;
    const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduceMotion=motionPreference.matches;
    let stopped=false, frame=0, last=0, accumulator=0, lastDraw=-1;
    let school:ReturnType<typeof openSchool>|undefined;
    const activeCanvas=canvas.current;
    const tickMs=1000/TICK_RATE;
    function draw(now:number){
      const current=game.current;
      if(!current||!school||stopped)return;
      try{
        const active=finisherCurrent.current;
        if(active&&(now>=active.until||document.hidden||active.cue!==current.finisherFx))clearFinisher();
        if(beginLesson(current))accumulator=0;
        if(!lessonOpen.current&&!meetingOpen.current&&!mapOpen.current&&!techniquesOpen.current&&!equipmentOpen.current&&!rosterOpen.current&&!controlsOpen.current&&!document.hidden){
          accumulator+=last?Math.min(90,now-last)*(finisherCurrent.current&&!motionPreference.matches ? .54 : 1):0;
          while(accumulator>=tickMs){
            const {held,taps,edges}=input.current;
            const combatEdge=edges.shift();
            const commands=[...held.values()];
            const direction=(Number(commands.includes('right'))-Number(commands.includes('left'))) as -1|0|1;
            const hp=current.player.hearts, enemy=current.guardian?.hp, attack=current.player.attack;
            const dash=current.player.dash, pendingJump=current.player.jumpBuffer>0||taps.has('jump');
            const joined=current.progress.akariJoined, hero=current.progress.hero, dawn=current.progress.daybreak;
            const previouslyVisited=current.progress.visited, previousNotice=current.notice, bossHp=current.cantor?.hp??currentBoss(current)?.hp;
            const previousBellMode=current.bell?.mode, previousWardenMode=current.warden?.mode;
            const previousWardenValves=current.warden?.valves;
            const previousKick=current.player.kickLock, previousStarTide=current.starTide;
            const previousPhase=current.guardian?.phase, previousGravity=current.player.gravity;
            const previousMirrors=current.progress.boundaryMirrors, previousGateMirror=current.gateWarden?.mirrors;
            const priorBell=current.lastBell?.mode, priorCantor=current.cantor?.mode, restoredNote=current.progress.belfryMemory;
            const previousGateMode=current.gateWarden?.mode;
            const previousClassroomPhase=current.classroomPhase, notebookRead=current.progress.classroomMemory;
            const previousBurst=current.burst, previousCast=current.combat.lastCast, priorFinisher=current.finisherFx, alreadyRecruited=current.progress.renJoined;
            holdThrough.current=lightJump(currentControls.current,current.tick,taps.has('jump'),holdThrough.current);
            const opening=prologueRef.current;
            const inspectOpening=!!opening&&taps.has('interact')&&prologueCanInspect(opening.step,current.player);
            stepChronicle(current,{direction,heldJump:commands.includes('jump')||holdThrough.current>current.tick,dive:commands.includes('dive')||taps.has('dive'),jump:taps.has('jump'),
              attack:!opening&&taps.has('attack'),dash:!opening&&taps.has('dash'),mobility:mobilityTap.current,interact:(!practice.current||echoPractice.current&&isFinalEchoAction(interactionAt(current)))&&taps.has('interact'),swap:taps.has('swap'),
              commandDirection:!opening&&combatEdge&&combatEdge!=='technique'?combatEdge:null,technique:!opening&&combatEdge==='technique',score:scoreTaps.current.shift()});
            if(opening){
              const step=advancePrologue(opening.step,current.player,inspectOpening);
              const inspect=prologueCanInspect(step,current.player);
              if(step!==opening.step||inspect!==opening.inspect){
                prologueRef.current={step,inspect};setPrologue(prologueRef.current);
                if(step==='done'||step==='inspect'&&opening.step==='land')current.burst={x:current.player.x,y:current.player.y-17,kind:'star',age:0};
                if(step==='done')playUiEffect('correct');
              }
            }
            taps.clear();mobilityTap.current=undefined;
            const castCue=current.combat.lastCast&&current.combat.lastCast!==previousCast?verifiedCastCue(current.combat.lastCast):null;
            if(castCue)playEffect(castCue.cue==='spell'?'flash':'shockwave');
            const accepted=current.finisherFx;
            if(accepted&&priorFinisher!==accepted){
              const reduced=motionPreference.matches;
              const entry={cue:accepted,until:now+(reduced?FINISHER_REDUCED_MS:FINISHER_CUTIN_MS),reduced};
              finisherCurrent.current=entry;showFinisher(entry);
            }
            if(priorBell!==current.lastBell?.mode&&current.lastBell){
              playEffect(current.lastBell.mode==='pulse'?'shockwave':current.lastBell.mode==='open'?'flash':'wind');
            }
            if(priorCantor!==current.cantor?.mode&&current.cantor){
              if(current.cantor.mode==='sweep')playEffect(current.cantor.tone==='low'?'shockwave':'wind');
              if(current.cantor.mode==='open')playEffect('flash');
            }
            if(!attack&&current.player.attack&&current.progress.hero!=='akari')playEffect('slash');
            if(attack===22&&current.star&&current.progress.hero==='akari')playEffect('flash');
            if(!previousKick&&current.player.kickLock)playEffect('wind');
            if(current.burst?.kind==='phase'&&previousBurst!==current.burst)playEffect('flash');
            if(previousStarTide!==current.starTide&&current.starTide)playEffect('wind');
            if(previousMirrors!==current.progress.boundaryMirrors)playEffect('flash');
            if(previousGateMirror&&previousGateMirror!==current.gateWarden?.mirrors&&current.gateWarden?.mirrors)playEffect('wind');
            if(previousGateMode!=='ray'&&current.gateWarden?.mode==='ray')playEffect('shockwave');
            if(previousGateMode!=='reflect'&&current.gateWarden?.mode==='reflect')playEffect('flash');
            if(previousGravity!==current.player.gravity)playEffect('wind');
            if(current.guardian?.kind==='dial'&&previousPhase!=='lunge'&&current.guardian.phase==='lunge')playEffect('shockwave');
            if(hero!==current.progress.hero)playUiEffect('select');
            const remainingBossHp=current.cantor?.hp??currentBoss(current)?.hp;
            if(bossHp!==undefined&&remainingBossHp!==undefined&&bossHp>remainingBossHp)playEffect('impact');
            if(previousBellMode!=='wave'&&current.bell?.mode==='wave')playEffect('shockwave');
            if(previousWardenMode!=='sweep'&&current.warden?.mode==='sweep')playEffect('shockwave');
            if(current.warden?.valves&&previousWardenValves!==current.warden.valves)playEffect('wind');
            if(enemy!==undefined&&current.guardian&&enemy>current.guardian.hp)playEffect('impact');
            if(current.guardian?.kind==='lantern'){
              if(previousPhase!=='charge'&&current.guardian.phase==='charge')playEffect('lightning');
              if(previousPhase!=='lunge'&&current.guardian.phase==='lunge')playEffect(current.guardian.strike==='sweep'?'slash':'flash');
            }
            if(current.guardian?.kind==='reef'&&previousPhase!=='lunge'&&current.guardian.phase==='lunge')playEffect('wind');
            if(hp>current.player.hearts || (current.notice==='defeat'&&shown.current?.notice!=='defeat'))playUiEffect('damage');
            const voiceHero=current.progress.hero;
            const victory=current.notice!==previousNotice&&(current.notice==='rootDefeated'||current.notice==='prismDefeated'||
              current.notice==='bellDefeated'||current.notice==='wardenDefeated'||current.notice==='gateDefeated'||current.notice==='belfryMemory');
            if(victory)playChronicleVoice(voiceHero,'victory');
            else if(hp>current.player.hearts||current.notice==='defeat'&&previousNotice!=='defeat')playChronicleVoice(voiceHero,'hurt');
            else if(castCue)playChronicleVoice(castCue.hero,castCue.cue,castCue.id);
            else if(current.player.attack>attack)playChronicleVoice(voiceHero,'attack');
            else if(hero!==voiceHero)playChronicleVoice(voiceHero,'swap');
            else if(!dash&&current.player.dash>0)playChronicleVoice(voiceHero,'dash');
            else if(pendingJump&&!current.player.jumpBuffer&&!current.player.swimming&&!current.player.grounded&&
              current.player.vy*current.player.gravity<-3.2)playChronicleVoice(voiceHero,'jump');
            if(previousClassroomPhase!==current.classroomPhase&&current.progress.room==='rememberedClassroom')playEffect('wind');
            if(practice.current)current.saveNeeded=false;
            if(current.saveNeeded){
              setSaveError(!syncSave(current));
              if(current.notice!==previousNotice&&current.notice&&['finisherLearned','leap','memory','guardian','joined','relay','sluice','rootDefeated','prismDefeated','treeMemory','wallKick','archiveMemory','canopySeed','lanternDefeated','phaseDash','tideBreath','reefDefeated','bellDefeated','canalCooled','kilnCooled','kilnDefeated','wardenDefeated','frostStep','starChart','gravitySeal','balanceLens','boundaryMark','gateDefeated','endEcho','notebookRestored','belfryMemory','renJoined'].includes(current.notice))playUiEffect('correct');
            }
            accumulator-=tickMs;
            const entered=current.progress.room;
            const firstVisit=!previouslyVisited.includes(entered);
            const interlude=!priorBell&&current.lastBell?'keeper':!dawn&&current.progress.daybreak?'daybreak':
              !joined&&current.progress.akariJoined?'akari':
              !notebookRead&&current.progress.classroomMemory?'notebook':
              !restoredNote&&current.progress.belfryMemory?'belfryRefrain':
              !alreadyRecruited&&current.progress.renJoined?'renArrival':
              firstVisit&&hasStory(entered)?entered:null;
            if(interlude){
              resetInput();meetingOpen.current=true;setDialogueIndex(0);setMeeting(interlude);accumulator=0;break;
            }
            if(beginLesson(current)){accumulator=0;break;}
            if(pendingRoster.current&&!current.player.attack&&!current.player.dash&&!current.player.hurt&&!current.combat.cast){
              pendingRoster.current=false;
              toggleRoster();
              accumulator=0;
              break;
            }
          }
        }else accumulator=0;
        last=now;
        const old=shown.current, view=getHud(current,old??undefined);
        if(!old||Object.keys(view).some((key)=>view[key as keyof typeof view]!==old[key as keyof typeof view])){
          shown.current=view;
          setHud(view);
        }
        if(lastDraw!==current.tick&&!document.hidden){
          school.draw(current,motionPreference.matches);
          activeCanvas.dataset.reChroniclePlayerX=String(Math.round(current.player.x));
          activeCanvas.dataset.reChroniclePlayerY=String(Math.round(current.player.y));
          lastDraw=current.tick;
          if(!ready){ready=true;setRendererReady(true);}
        }
        frame=requestAnimationFrame(draw);
      }catch(error){
        console.error('[RE:CHRONICLE]',error);
        setError(true);
      }
    }
    void Promise.all([loadPanorama(),loadHeroSprites()]).then(([panorama,art])=>{
      if(stopped||!game.current)return;
      setChronicleView(game.current,viewWidth);
      school=openSchool(activeCanvas,panorama,!reduceMotion,art,viewWidth);
      frame=requestAnimationFrame(draw);
    }).catch(error=>{
      if(stopped)return;
      console.error('[RE:CHRONICLE]',error);
      setError(true);
    });
    const down=(event:KeyboardEvent)=>{
      if(controlsOpen.current||event.altKey||event.ctrlKey||event.metaKey)return;
      const action=resolveChronicleKey(currentControls.current,event.code);
      const close=(run:()=>void)=>{if(!event.repeat){event.preventDefault();run();}};
      if(rosterOpen.current){if(event.code==='Escape'||action==='party')close(toggleRoster);return;}
      if(meetingOpen.current){if(event.code==='Escape')dismissMeeting();return;}
      if(mapOpen.current){if(event.code==='Escape'||action==='map')close(toggleMap);return;}
      if(equipmentOpen.current){if(event.code==='Escape'||action==='equipment')close(toggleEquipment);return;}
      if(techniquesOpen.current){if(event.code==='Escape'||action==='guide')close(toggleTechniques);return;}
      if(lessonOpen.current||event.altKey||event.ctrlKey||event.metaKey||
        event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement||event.target instanceof HTMLTextAreaElement)return;
      if(event.code==='Escape'&&finisherCurrent.current){close(clearFinisher);return;}
      if(event.code==='Space'&&event.target instanceof HTMLButtonElement)return;
      if(!action)return;
      if(action==='fold'||action==='hook'||action==='impulse'||action==='protection'){
        if(game.current?.mobility.ready)close(()=>{mobilityTap.current=action;});
        return;
      }
      if(action==='party'){close(toggleRoster);return;}
      if(action==='map'){close(toggleMap);return;}
      if(action==='equipment'){close(toggleEquipment);return;}
      if(action==='guide'){if(!prologueRef.current)close(toggleTechniques);return;}
      if(action==='cast'){close(cast);return;}
      event.preventDefault();press(event.code,action);
    };
    const up=(event:KeyboardEvent)=>{input.current.held.delete(event.code);};
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    // A released finger may land outside the button if capture was lost.
    const releasePointer=(event:globalThis.PointerEvent)=>input.current.held.delete(`pointer:${event.pointerId}`);
    window.addEventListener('pointerup',releasePointer,true);
    window.addEventListener('pointercancel',releasePointer,true);
    const leavePage=()=>{flushPendingProgress();resetInput();};
    window.addEventListener('pagehide',leavePage);
    window.addEventListener('blur',resetInput);
    document.addEventListener('visibilitychange',resetInput);
    return ()=>{
      stopped=true;cancelAnimationFrame(frame);school?.dispose();
      window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);
      window.removeEventListener('blur',resetInput);document.removeEventListener('visibilitychange',resetInput);
      window.removeEventListener('pointerup',releasePointer,true);
      window.removeEventListener('pointercancel',releasePointer,true);
      window.removeEventListener('pagehide',leavePage);
      // Rotation replaces the renderer, not the keyboard. Pointer captures and
      // gamepad samples are refreshed independently on the new surface.
      for(const id of input.current.held.keys())if(!resolveChronicleKey(currentControls.current,id))input.current.held.delete(id);
    };
  },[playing,viewWidth]);

  const bind=(command:Command)=>({
    onPointerDown:(event:PointerEvent<HTMLButtonElement>)=>{
      if(event.button!==0)return;
      event.preventDefault();
      // Safari can invalidate a pointer during a resize, before capture.
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* window release fallback */ }
      input.current.held.delete(`pointer:${event.pointerId}`);
      press(`pointer:${event.pointerId}`,command);
    },
    onPointerUp:(event:PointerEvent)=>{input.current.held.delete(`pointer:${event.pointerId}`);},
    onPointerCancel:(event:PointerEvent)=>{input.current.held.delete(`pointer:${event.pointerId}`);},
    onLostPointerCapture:(event:PointerEvent)=>{input.current.held.delete(`pointer:${event.pointerId}`);},
    onClick:(event:React.MouseEvent<HTMLButtonElement>)=>{if(event.detail===0)tap(command);},
  });

  // Secondary fingers do not reliably produce click events on mobile.
  const instant=(perform:()=>void)=>({
    onPointerDown:(event:PointerEvent<HTMLButtonElement>)=>{
      if(event.button!==0)return;
      event.preventDefault();
      perform();
    },
    onClick:(event:React.MouseEvent<HTMLButtonElement>)=>{if(event.detail===0)perform();},
  });
  const action=hud?.interaction;
  const contextLabels: Partial<Record<NonNullable<typeof action>, keyof typeof message>> = {
    seedWheelClosed:'examine',bellwellClosed:'examine',
    leap:'takeLeap', memory:'takeMemory', treeMemory:'takeMemory', wallKick:'takeMemory',
    archiveMemory:'takeMemory', canopySeed:'takeMemory', locked:'examine', hatchLocked:'examine',
    sluiceLocked:'examine', prismLocked:'examine', rootsLocked:'examine',
    archiveLocked:'examine', indexLocked:'examine', lanternLocked:'examine', phaseLocked:'examine', phaseDash:'takeMemory',
    tideLocked:'examine', tideBreath:'takeMemory', bellLocked:'examine',
    canalLocked:'examine', kilnLocked:'examine', remoteValve:'examine', wardenRemote:'examine', wardenLocked:'examine', frostStep:'takeFrostBoots',
    bootsLocked:'examine', chartLocked:'examine', starChart:'takeStarChart', gravitySeal:'takeGravitySeal', lensLocked:'examine', boundaryLocked:'examine', boundaryMark:'takeBoundaryMark', gateLocked:'examine', endEcho:'takeEndEcho',
    echoLocked:'examine', classroomLocked:'examine', daybreakLocked:'examine', tuneBelfry:'tuneBelfry',
    belfrySealLocked:'examine', resonanceReturnLocked:'examine', recruitRen:'recruitRen',
  };
  const interactionLabel=action?(contextLabels[action]??action):'examine';
  let goal:keyof typeof message='find';
  if(hud?.leap){
    if(hud.room==='furnaceWarden')goal=hud.forgeWardenDefeated?'frostGateGoal':hud.bossPhase===2?'wardenDual':'wardenGoal';
    else if(hud.room==='permafrost')goal=hud.frostStep?'frostClear':'frostGoal';
    else if(hud.room==='frostSpire')goal='spireGoal';
    else if(hud.room==='observatory')goal=hud.starChart?hud.balanceLens?'observatoryExit':'observatoryAdvance':hud.starTide===2?'observatoryChart':hud.starTide===1?'observatoryRelay':'observatoryGoal';
    else if(hud.room==='gravityGallery')goal=hud.balanceLens?'galleryClear':hud.dialReached?'galleryFight':hud.gravitySeal?'galleryFlip':'galleryGoal';
    else if(hud.room==='boundaryCastle'){
      const receiver=boundaryLightAt(hud.boundaryMirrors).receiver;
      goal=hud.boundaryMark?'castleClear':receiver==='west'?'castleWest':receiver==='east'?'castleEast':'castleGoal';
    }
    else if(hud.room==='twinGate')goal=hud.gateWardenDefeated?'gateExit':'gateGoal';
    else if(hud.room==='memoryEnd')goal=hud.endEcho?'endClear':'endFind';
    else if(hud.room==='rememberedClassroom')goal=hud.classroomMemory?'classroomClear':
      hud.classroomCenter?(hud.classroomPhase==='ruin'?'classroomFind':'classroomCross'):
      hud.classroomPhase==='ruin'?'classroomRuin':'classroomDusk';
    else if(hud.room==='furnace')goal=hud.forgeValves&CANAL_VALVE?'kilnEnter':'furnaceGoal';
    else if(hud.room==='kiln')goal=hud.forgeValves&KILN_VALVE?'kilnClear':'kilnGoal';
    else if(hud.room==='tidalVault')goal=hud.bellDefeated?'vaultClear':'vaultGoal';
    else if(hud.room==='temple')goal=hud.tideBreath?'tideGoal':'templeGoal';
    else if(hud.room==='clocktower')goal=hud.phaseDash?hud.pastGrate?'tideGateGoal':'phaseGoal':'clockGoal';
    else if(hud.room==='elcion')goal=hud.lanternDefeated?'elcionSafe':'elcionGoal';
    else if(hud.room==='library')goal=hud.archiveMemory?'indexGoal':hud.wallKick?'wallKickGoal':'libraryGoal';
    else if(hud.room==='tree')goal=!hud.treeMemory?'treeGoal':!hud.wallKick?'libraryEnter':!hud.canopySeed?'returnSeed':'treeOpened';
    else if(hud.room==='cavern')goal=hud.prismDefeated?'treeEnter':'prismFight';
    else if(hud.room==='basement')goal=!hud.akariJoined?'meet':hud.relays!==ALL_RELAYS?'relays':'caveGoal';
    else goal=hud.wallKick&&!hud.canopySeed?'returnSeed':hud.treeMemory?'libraryEnter':hud.prismDefeated?'treeEnter':
      hud.relays===ALL_RELAYS?'caveGoal':hud.recovered||hud.akariJoined?'explore':'recover';
  }
  if(hud?.room==='rememberedClassroom'&&hud.classroomMemory&&!hud.daybreak)
    goal=hud.bossType==='lastBell'?hud.bossPhase===1?'bellSlash':'bellStar':'bellReady';
  if(hud?.room==='hall'&&hud.daybreak)goal=hud.belfryMemory?'roam':'belfryFind';
  if(hud?.room==='rememberedClassroom'&&hud.daybreak)goal=hud.belfryMemory?'roam':'belfryDoorGoal';
  if(hud?.room==='echoBelfry')goal=hud.belfryMemory?'resonanceFind':hud.bossType==='cantor'?'belfryDuelGoal':'belfryTuneGoal';
  if(hud?.room==='resonanceWalk')goal=hud.renJoined?'resonanceFork':'resonanceMeet';
  if(hud?.room==='resonanceShaft')goal='resonanceAscent';
  if(hud?.room==='resonanceCistern')goal='resonanceSwim';
  if(hud?.room==='resonanceGallery')goal=hud.visited.includes('tideMarkFlume')?'resonanceShortcut':'tideTrailhead';
  if(hud?.room==='tideMarkFlume')goal='tideFlumeHint';
  if(hud?.room==='siltShaft')goal='tideShaftHint';
  if(hud?.room==='lanternMine')goal='tideMineHint';
  if(hud?.room==='oreWeir')goal='tideWeirHint';
  if(hud&&isDestinationRoom(hud.room))goal=hud.echoGoal??destinationGoal(hud.room);
  if(hud&&isEchoRoom(hud.room))goal=`${hud.room}Hint`;
  if(hud&&isSpineRoom(hud.room))goal=spineGoal(hud.room);
  if(hud&&isCrownRoom(hud.room))goal=hud.room==='cisternCanopy'&&hud.discovered.includes('sapwheelLatch')?'gardenFlowing':crownGoal(hud.room);
  if(hud&&isReachRoom(hud.room))goal=reachGoal(hud.room);
  const maxHp=hud?maxChronicleHealth(hud):0;
  const story=meeting?stories[meeting]:null;
  const bossName=hud?.bossType??'prism';
  const bossHint=bossName==='cantor'?
    hud?.bossMode==='open'?(hud.cantorTone==='low'?'cantorSlash':'cantorStar'):(hud?.cantorTone==='low'?'cantorLow':'cantorHigh'):
    bossName==='lastBell'?
    hud?.bossMode==='open'?hud.bossPhase===1?'bellSlash':'bellStar':hud?.bossWave==='ink'?'bellSidestep':'bellJump':
    hud?.bossMode==='open'?'prismOpen':hud?.bossMode==='fracture'?'prismShatter':
    hud?.bossMode==='venting'?'wardenWait':
    bossName==='gateWarden'?hud?.bossMode==='reflect'?'gateReflect':hud?.bossWave==='catwalk'?'gateCatwalk':'gateFloor':
    bossName==='warden'?hud?.bossWave==='catwalk'?'wardenCatwalk':'wardenFloor':
    hud?.bossMode==='surge'?hud.bossWave==='surface'?'bellRising':'bellFalling':
    bossName==='bell'?hud?.bossWave==='surface'?'bellSurface':'bellBottom':hud?.bossWave==='high'?'prismHigh':'prismLow';
  const bossMax=bossName==='cantor'?CANTOR_MAX_HP:bossName==='lastBell'?LAST_BELL_HP:bossName==='gateWarden'?GATE_WARDEN_HP:bossName==='warden'?FORGE_WARDEN_HP:bossName==='bell'?BELL_HP:PRISM_HP;
  const modal=!!meeting||lesson!==null||showMap||showTechniques||showEquipment||showRoster||showControls;
  const combatProfile=hud?getCombatProfile(hud.hero):null;
  const prefetchFinisher=hud&&(hud.finisherReady||practice.current)?hud.hero:null;
  useEffect(()=>{if(prefetchFinisher){const image=new Image();image.src=finisherArtUrl(prefetchFinisher);}},[prefetchFinisher]);
  const guest=hud&&isDungeons2Hero(hud.hero)?dungeons2Profile(hud.hero):null;
  const partyReady=!!hud&&dungeons2Unlocked(hud)&&!practice.current;
  const pickupItem=hud?.pickup?FIELD_ITEMS.find(item=>item.id===hud.pickup):null;
  const pickupName=hud?.pickup==='berry'?t('fieldBerry'):
    hud?.pickup==='dew'?t('fieldDew'):pickupItem?(languageMode==='ENGLISH'?pickupItem.nameEn:pickupItem.nameJa):null;
  const techniqueFeedback=hud?.castFeedback==='lowMp'?t('techniqueLowMp'):hud?.castFeedback==='cooldown'?t('techniqueCooldown'):
    hud?.castFeedback==='locked'?null:hud?.lastTechnique?label(CHRONICLE_TECHNIQUES[hud.lastTechnique].label,languageMode):null;
  const galleryArt=viewWidth===PORTRAIT_WIDTH?portraitArt:resonanceArt;
  const switchButton=hud?.akariJoined&&<button className={fullscreen?'rc-switch rc-emblem rc-emblem--swap':'rc-switch'} ref={rosterButton} {...instant(partyReady?toggleRoster:()=>tap('swap'))} disabled={error||!!meeting}
            aria-label={`${t(partyReady?'crossoverRoster':'switchHero')} · ${t(hud.hero)}`} aria-haspopup={partyReady?'dialog':undefined}><ChronicleActionIcon glyph="swap"/><span className={fullscreen?'rc-emblem-caption':undefined}>{fullscreen?t('switchHero'):t(hud.hero)}</span></button>;
  const interactButton=(prologue?.inspect||hud?.interaction&&(!practice.current||echoPractice.current&&isFinalEchoAction(hud?.interaction)))&&
    <button className="rc-interact" {...instant(()=>tap('interact'))} disabled={error||!!meeting}>
      <ChronicleActionIcon glyph="hand"/>{t(prologue?'prologueInspect':interactionLabel)} <kbd>{key('interact')}</kbd>
    </button>;
  const openingCopy=prologue?.step==='move'?'prologueIntro':prologue?.step==='jump'?'prologueJump':prologue?.step==='land'?'prologueLand':prologue?.step==='inspect'?'prologueLook':'prologueDone';
  return <main className="re-chronicle" data-adventure-screen data-gamepad-navigation-root data-rc-touch-hand={controlProfile.hand} data-rc-high-contrast={controlProfile.contrast||undefined}
    lang={languageMode==='ENGLISH'?'en':'ja'}>
    {endingOpen&&<Ending t={t} replay={panel==='daybreak'} onExit={panel==='daybreak'?()=>setPanel(null):dismissMeeting}/>}
    {!hud&&panel==='daybreak'?null:!hud&&panel?<section className="rc-gallery rc-gallery-practice" inert={showControls} style={{backgroundImage:`url("${galleryArt}")`}}>
      <img className="rc-practice-art" src={galleryArt} alt=""/>
      <button className="rc-back" onClick={()=>setPanel(null)} data-gamepad-back><ArrowLeft size={18}/>{t('back')}</button>
      <div className="rc-gallery-copy">
        <h2>{t(panel)}</h2>
        <p>{t('practiceHint')}</p>
        <div className="rc-duo">
          <button type="button" onClick={trainPrologue}><Feather/><span>{t('prologue')}<small>{t('prologueHint')}</small></span></button>
          <button data-gamepad-autofocus onClick={()=>train('ronin')}><Sword/><span>{t('ronin')}<small>{t('studentMove')}</small></span></button>
          <button onClick={()=>train('akari')}><Sparkles/><span>{t('akari')}<small>{t('mageMove')}</small></span></button>
          {titleSave&&finalEchoRehearsal(titleSave)&&<button type="button" data-rc-echo-rehearsal onClick={trainEcho}><Feather/><span>{t('echoPractice')}<small>{t('echoPracticeHint')}</small></span></button>}
          {!!titleSave?.renJoined&&<button onClick={()=>train('ren')}><Sword/><span>{t('ren')}<small>{t('renMove')}</small></span></button>}
        </div>
      </div>
    </section>:!hud ? <section className="rc-title" inert={showControls} style={{backgroundImage:`linear-gradient(90deg,#10111ce8,#10111c35 68%,#10111c04),url("${titleArt}")`}}>
      <button className="rc-back" onClick={onBack} data-gamepad-back><ArrowLeft size={18}/>{t('back')}</button>
      <div className="rc-leaves" aria-hidden="true">{Array.from({length:13},(_,i)=>
        <i key={i} style={{left:(i*37%97)+'%',animationDelay:-i*1.31+'s',animationDuration:(8+i%5)+'s'}}/>)}</div>
      <div className="rc-title-copy">
        <h1><span>GAKURO</span>RE:CHRONICLE</h1>
        <p>{t('subtitle')}</p>
        <div className="rc-title-actions">
          {hasSave&&<button className="rc-primary" data-gamepad-autofocus onClick={()=>start(readChronicleSave()??newChronicleProgress())}>{t('continue')}</button>}
          <NewChronicleAdventure language={languageMode} label={t('new')} primary={!hasSave} onStart={()=>start(newChronicleProgress())}/>
          {!hasSave&&<button type="button" onClick={trainPrologue}>{t('prologue')}</button>}
          <button onClick={()=>setPanel('practice')}>{t('practice')}</button>
          <button data-rc-open-controls type="button" onClick={toggleControlPanel}>{controlSettingsHeading(languageMode)}</button>
          {titleSave?.daybreak&&<button onClick={()=>setPanel('daybreak')}>{t('daybreak')}</button>}
          <ChronicleSlotDesk language={languageMode} name={id=>t(id)} onChange={()=>setTitleSave(readChronicleSave())}/>
        </div>
      </div>
    </section> : <section className="rc-field" data-rc-prologue={prologue?.step} data-fullscreen={fullscreen||undefined} data-re-chronicle-room={hud.room} data-re-chronicle-echo-rehearsal={echoPractice.current||undefined} data-re-chronicle-echo-phase={hud.echoPhase?"reflection":undefined} data-re-chronicle-echo-ending={hud.finalEcho?.epilogue} data-re-chronicle-belfry-memory={!!hud.belfryMemory} data-re-chronicle-hero={hud.hero}
      data-re-chronicle-ren-joined={hud.renJoined} data-re-chronicle-technique={hud.lastTechnique??undefined}
      data-re-chronicle-relays={hud.relays} data-re-chronicle-wall-kick={hud.wallKick}
      data-re-chronicle-gravity={hud.gravity} data-re-chronicle-phase-dash={hud.phaseDash} data-re-chronicle-swimming={hud.swimming}
      data-gamepad-live={error||modal?undefined:'re-chronicle'}>
      <header className="rc-hud" inert={modal}>
        <button className="rc-back" onClick={returnToTitle} data-gamepad-back aria-label={t('back')}><ArrowLeft size={19}/></button>
        <span key={hud.hero} className={'rc-face rc-face-'+(guest?'guest':hud.hero)} style={{backgroundImage:`url("${guest?partyPortrait(hud.hero):hud.hero==='ren'?REN_STORY_ART:resonanceArt}")`}} role="img" aria-label={t(hud.hero)}/>
        <div className="rc-location"><h2>{t(prologue?'prologue':practice.current?'practice':hud.room)}</h2><p><Flag size={13}/>{t(practice.current?hud.hero:goal)}</p></div>
        {hud.room==='basement'&&hud.akariJoined&&<div className="rc-relays" aria-label={`${t('relays')} ${Number(!!(hud.relays&1))+Number(!!(hud.relays&2))}/2`}>
          {[1,2].map(bit=><Sparkles key={bit} size={14} className={hud.relays&bit?'rc-lit':''}/>)}
        </div>}
        {practice.current?<button onClick={()=>prologue?trainPrologue():echoPractice.current?trainEcho():train(hud.hero)}>{t('practiceRetry')}</button>:<button ref={mapButton} className="rc-map-button" onClick={toggleMap} aria-label={t('map')} title={`${t('map')} (${key('map')})`}><MapIcon size={17}/></button>}
        {!practice.current&&<button className="rc-equipment-toggle" type="button" ref={equipmentButton}
          onClick={toggleEquipment} disabled={error} aria-label={t('equipment')} title={`${t('equipment')} (${key('equipment')} / LT)`}>
          <ChronicleActionIcon glyph="gear"/>
        </button>}
        {!prologue&&<button ref={techniquesButton} className="rc-technique-meter" onClick={toggleTechniques}
          disabled={error} aria-label={t('techniqueGuide')} title={`${t('techniqueGuide')} (${key('guide')})`}>
          <span aria-hidden="true">MP {hud.mp}</span><progress max={hud.maxMp} value={hud.mp} aria-label={`MP ${hud.mp}/${hud.maxMp}`}/>
        </button>}
        <button type="button" data-rc-open-controls className="rc-configure-button" onClick={toggleControlPanel} aria-label={controlSettingsHeading(languageMode)} title={controlSettingsHeading(languageMode)}><SlidersHorizontal size={17}/></button>
        <div className="rc-vitals" aria-label={`HP ${hud.hearts}/${maxHp}`}>
          {Array.from({length:maxHp},(_,i)=><Heart size={15} key={i} className={i<hud.hearts?'rc-full-heart':''}/>)}
          {hud.leap&&<Feather className="rc-leap-icon" aria-label={t('leap')} size={16}/>}
          {hud.wallKick&&<Footprints className="rc-wall-icon" aria-label={t('wallKick')} size={15}/>}
          {hud.roomLesson.shield&&<ShieldCheck className="rc-leap-icon" role="img" aria-label={t('lessonShield')} size={15} data-room-lesson-shield/>}
        </div>
      </header>
      <div className="rc-view">
        {(hud.room==='basement'||game.current?.progress.surveyKit?.calibrated)&&!practice.current&&!lesson&&!meeting&&!showMap&&!showTechniques&&!showEquipment&&!error&&<ChronicleSurveyPanel getGame={()=>game.current} language={languageMode}/>}
        {(hud.room==='library'||hud.room==='furnace'||game.current?.progress.companions)&&!practice.current&&!lesson&&!meeting&&!showMap&&!showTechniques&&!showEquipment&&!error&&<ChronicleCompanionPanel getGame={()=>game.current} language={languageMode}/>}
        {(['hall','library','furnace'].includes(hud.room))&&!practice.current&&!lesson&&!meeting&&!showMap&&!showTechniques&&!showEquipment&&!error&&<ChronicleWaystation getGame={()=>game.current} language={languageMode}/>}
        {hud.room==='hall'&&hud.cleared&&!practice.current&&!lesson&&!meeting&&!showMap&&!showTechniques&&!showEquipment&&!error&&<InkPress getGame={()=>game.current} language={languageMode}/>}
        <canvas ref={canvas} width={viewWidth} height={VIEW_HEIGHT} aria-label={t(hud.room)}/>
        {prologue&&!modal&&!error&&<section className="rc-prologue-card" aria-label={t('prologue')}>
          <header><Feather size={16} aria-hidden="true"/>{t('prologue')}
            <small>{prologue.step==='move'?1:prologue.step==='jump'||prologue.step==='land'?2:3} / 3</small>
          </header>
          <p role="status">{t(openingCopy)}</p>
          {prologue.step==='done'&&<button className="rc-primary" type="button" onClick={returnToTitle}>{t('prologueLeave')}</button>}
        </section>}
        {!rendererReady&&!error&&<p className="rc-render-error" role="status" data-rc-render-loading>{t('loadingField')}</p>}
        {error&&<p className="rc-render-error" role="alert">{t('unavailable')}</p>}
        {finisher&&!modal&&!error&&<FinisherCutIn cue={finisher.cue} key={finisher.cue.hero+':'+finisher.cue.tick}
          hero={t(finisher.cue.hero)} move={label(CHRONICLE_TECHNIQUES[finisher.cue.id].label,languageMode)}
          reduced={finisher.reduced} skip={clearFinisher} label={t('techniqueFinish')} skipLabel={t('finisherSkip')}/>}
        {(hud.notice||saveError)&&<p className="rc-notice" role="status" data-finisher-reward={hud.notice==='finisherLearned'?hud.finisherReward:undefined}>
          {!saveError&&hud.notice==='finisherLearned'&&hud.finisherReward&&<strong>{t(hud.finisherReward)} · {label(CHRONICLE_TECHNIQUES[getCombatProfile(hud.finisherReward).finisher].label,languageMode)}　</strong>}{t(saveError?'unsaved':hud.notice!)}</p>}
        {!!hud.bossMode&&hud.bossMode!=='dormant'&&hud.bossMode!=='cleared'&&<div className="rc-boss" data-boss={bossName} data-tone={hud.cantorTone} data-phase={hud.bossPhase} data-mode={hud.bossMode}>
          <div><b>{t(bossName)}</b><span>{t(bossHint)}</span></div>
          <progress max={bossMax} value={hud.bossHp} aria-label={t(bossName)}/>
          {bossName==='gateWarden'&&<div className="rc-coolant">
            <span data-open={hud.gateMirrors===hud.bossWave}><Sparkles size={12} aria-hidden="true"/>
              {t(hud.gateMirrors==='floor'?'gateLower':'gateRaised')}</span>
          </div>}
          {bossName==='warden'&&<div className="rc-coolant">
            <span data-open={!!(hud.wardenValves&WARDEN_WHEEL)}><Droplets size={12} aria-hidden="true"/>{t('handCircuit')}</span>
            {hud.bossPhase===2&&<span data-open={!!(hud.wardenValves&WARDEN_REMOTE)}><Sparkles size={12} aria-hidden="true"/>{t('starCircuit')}</span>}
            <progress aria-label={t('wardenHeat')} max={20} value={hud.wardenHeat}/>
          </div>}
        </div>}
        {hud.enemyHint&&<p className="rc-attack-hint" role="status">{t(hud.enemyHint==='beam'?'lanternBeam':'lanternSweep')}</p>}
        {hud.gearWarning&&<p className="rc-attack-hint" role="status">{t('gearWarning')}</p>}
        {hud.reefWarning&&<p className="rc-attack-hint" role="status">{t('reefWarning')}</p>}
        {(hud.kilnWarning||hud.ventWarning)&&<p className="rc-attack-hint" role="status">{t(hud.kilnWarning?'kilnWarning':'ventWarning')}</p>}
        {hud.room==='gravityGallery'&&hud.gravitySeal&&<div className="rc-gravity" role="status">
          {hud.gravity<0?<ArrowUp size={14} aria-hidden="true"/>:<ArrowDown size={14} aria-hidden="true"/>}
          {t(hud.gravity<0?'gravityCeiling':'gravityFloor')}
        </div>}
        {hud.dialReached&&(hud.dialPhase==='charge'||hud.dialPhase==='rest')&&
          <p className="rc-attack-hint" role="status">{t(hud.dialPhase==='charge'?'dialWarning':'dialOpen')}</p>}
        {hud.swimming&&<div className="rc-oxygen" data-low={!hud.tideBreath&&hud.air<=5}>
          <Droplets size={14} aria-hidden="true"/>{hud.tideBreath?<span>{t('air')} ∞</span>:
            <><span>{t('air')}</span><progress aria-label={t('air')} max={20} value={hud.air}/></>}
        </div>}
        {!modal&&!error&&!practice.current&&game.current&&<ChronicleScorePanel progress={hud} language={languageMode}
          view={scoreHud(game.current)} atRest={hud.interaction==='rest'} send={action=>{if(scoreTaps.current.length<8)scoreTaps.current.push(action);}}/>}
        {!modal&&pickupName&&<p className="rc-equipment-pickup" role="status" data-item-id={hud.pickup}>
          <Gem size={13} aria-hidden="true"/>{t('gainedItem')}: {pickupName}
        </p>}
        {!modal&&techniqueFeedback&&<p className="rc-technique-feedback" data-technique-feedback={hud.castFeedback??undefined} aria-hidden={finisher?true:undefined} role="status">{techniqueFeedback}</p>}
        {showEquipment&&game.current&&<ChronicleEquipment progress={game.current.progress} languageMode={languageMode}
          hero={{name:t(hud.hero),portraitUrl:partyPortrait(hud.hero)}}
          vitals={{hp:hud.hearts,maxHp,mp:hud.mp,maxMp:hud.maxMp}}
          onEquip={changeEquipment} onClose={toggleEquipment}/>}
        {showRoster&&<CrossoverRoster hero={hud.hero} renJoined={hud.renJoined} language={languageMode} onSelect={pickHero} onClose={toggleRoster}/>}
        {showTechniques&&combatProfile&&<section className="rc-technique-guide" role="dialog" aria-modal="true"
          aria-label={t('techniqueGuide')} data-gamepad-modal>
          <div className="rc-technique-guide-card">
            <header><div><small>{t(hud.hero)} · {t('techniqueStyle')}: {label(combatProfile.label,languageMode)}</small><h2>{t('techniqueGuide')}</h2></div>
              <button onClick={toggleTechniques} data-gamepad-back data-gamepad-autofocus autoFocus>{t('back')}</button></header>
            <p data-technique-notebook>{t('techniqueNotes')} · {t(hud.techniqueJournal?.scores.includes(hud.hero)?'techniqueDiscovered':'techniqueUnseen')}</p>
            <div className="rc-technique-guide-moves">
              <article><small>{t('techniqueCast')}</small>
                <h3>{label(CHRONICLE_TECHNIQUES[combatProfile.spell].label,languageMode)}</h3>
                <kbd>{key('cast')} / RT</kbd><span>MP {CHRONICLE_TECHNIQUES[combatProfile.spell].cost}</span>
                <small data-technique-studied={hasTechniqueCast(hud,hud.hero,combatProfile.spell)}>{t(hasTechniqueCast(hud,hud.hero,combatProfile.spell)?'techniqueProven':'techniqueReady')}</small>
                <p>{t('techniquePlain')}</p>
              </article>
              <article data-finisher-learned={hud.finisherReady}><small>{t('techniqueFinish')}</small>
                <h3>{label(CHRONICLE_TECHNIQUES[combatProfile.finisher].label,languageMode)}</h3>
                <kbd>{combatCommandKeys(combatProfile.command,hud.face).join(' · ')} · {key('cast')} / RT</kbd>
                <span>MP {CHRONICLE_TECHNIQUES[combatProfile.finisher].cost}</span>
                <small data-technique-studied={hasTechniqueCast(hud,hud.hero,combatProfile.finisher)}>{t(hud.finisherReady?'finisherStateLearned':practice.current?'finisherRehearsal':'finisherStateLocked')}</small>
                <p>{hud.finisherReady||practice.current?t('techniqueInput'):label(FINISHER_SEALS[hud.hero].hint,languageMode)}</p>
                {CHRONICLE_TECHNIQUES[combatProfile.finisher].kind==='guard'&&<small>{t('finisherGuard')}</small>}
              </article>
            </div>
            <p>{t('techniqueRegen')}</p><small>{t('techniqueNoteHint')}</small>
          </div>
        </section>}
        {showMap&&<ChronicleMap progress={hud} notes={getChronicleFieldNotes(hud)} language={languageMode} name={t} onClose={toggleMap}/>}
        {story&&!endingOpen&&<section className={illustratedJoin?'rc-meeting rc-join-art':'rc-meeting'} role="dialog" aria-modal="true" aria-label={t(story.aria)} data-gamepad-modal
          style={illustratedJoin?undefined:{backgroundImage:`linear-gradient(90deg,#141222f5,#14122271 64%,#14122215),url("${story.art}")`}}>
          {illustratedJoin&&<img src={story.art} alt=""/>}
          <div className="rc-meeting-copy">
            <h2>{t(story.heading)}</h2>
            {recruitLine?<div className="rc-recruit-lines" aria-live="polite" data-chronicle-join-cue={recruitLine.cue}>
              <strong>{t(recruitLine.speaker)}</strong><p>{t(recruitLine.cue)}</p>
            </div>:<p>{t(story.body)}{meeting==='belfryRefrain'&&<> {t('crossoverReady')}</>}</p>}
            <div className="rc-recruit-actions">
              <button className="rc-primary" onClick={recruitment&&dialogueIndex<recruitment.length-1?()=>setDialogueIndex(i=>i+1):dismissMeeting} data-gamepad-autofocus autoFocus>
                {t(recruitment&&dialogueIndex<recruitment.length-1?'nextLine':story.confirm)}</button>
              {recruitment&&dialogueIndex<recruitment.length-1&&<button onClick={dismissMeeting}>{t('skipDialogue')}</button>}
            </div>
          </div>
        </section>}
      </div>
      <div className="rc-controls" aria-label={t('controls')} inert={modal}>
        <div className="rc-movement rc-directions" role="group" aria-label={t('move')}>
          <button className="rc-emblem rc-direction rc-direction--up" aria-label={t('directionUp')} {...bind('jump')} disabled={error}><ChronicleActionIcon glyph="up"/></button>
          <button className="rc-emblem rc-direction rc-direction--left" aria-label="←" {...bind('left')} disabled={error}><ChronicleActionIcon glyph="left"/></button>
          <button className="rc-emblem rc-direction rc-direction--right" aria-label="→" {...bind('right')} disabled={error}><ChronicleActionIcon glyph="right"/></button>
          <button className="rc-command-down rc-emblem rc-direction rc-direction--down" aria-label={t('directionDown')} {...bind('dive')} disabled={error}><ChronicleActionIcon glyph="down"/></button>
        </div>
        <div className="rc-context">
          {!fullscreen&&interactButton}
          {!fullscreen&&switchButton}
          {hud.mobilityReady&&<ChronicleMobilityPanel keyLabel={key} language={languageMode} ready={{folded:hud.mobilityFolded,ward:hud.mobilityWard,charged:hud.mobilityCharged,hooked:hud.mobilityHooked,message:hud.mobilityMessage}} onAction={action=>{mobilityTap.current=action;}} disabled={error||modal}/>}
        </div>
        <div className="rc-actions rc-control-group">
          {fullscreen&&interactButton}
          <button className="rc-emblem rc-emblem--dash" {...bind(hud.swimming?'dive':'dash')} disabled={error}>
            <ChronicleActionIcon glyph={hud.swimming?'dive':'dash'}/><span className="rc-emblem-caption">{t(hud.swimming?'dive':hud.phaseDash?'phaseLabel':'dash')}</span>
          </button>
          <button className="rc-emblem rc-emblem--attack" {...bind('attack')} disabled={error||!!meeting}>
            <ChronicleActionIcon glyph={guest?(guest.design.style==='bow'?'staff':guest.design.style==='shield'?'gear':guest.design.style):hud.hero==='akari'?'staff':hud.hero==='ren'?'spear':'blade'}/>
            <span className="rc-emblem-caption">{guest?label(guest.design.normal,languageMode):t(hud.hero==='akari'?'starShot':hud.hero==='ren'?'renThrust':'slash')}</span>
          </button>
          {fullscreen&&switchButton}
          <button className="rc-technique-cast rc-emblem rc-emblem--cast" onPointerDown={event=>{if(event.button===0){event.preventDefault();cast();}}}
            onClick={event=>{if(event.detail===0)cast();}} disabled={error||!!meeting} title={t('techniqueControls')}>
            <ChronicleActionIcon glyph="spell"/><span className="rc-emblem-caption">{t('techniqueButton')}</span>
          </button>
          <button className="rc-emblem rc-emblem--jump" {...bind('jump')} disabled={error}>
            <ChronicleActionIcon glyph={hud.swimming?'up':'jump'}/><span className="rc-emblem-caption">{t(hud.swimming?'rise':'jump')}</span>
          </button>
        </div>
      </div>
      {prologue?<p className="rc-keyboard">{key('left')}/{key('right')} {t('moveLabel')} · {key('jump')} {t('jumpLabel')} · {key('interact')} {t('examine')}</p>:
      <p className="rc-keyboard">{hud.swimming?
          <>{key('jump')} {t('riseLabel')} · {key('dive')} {t('diveLabel')}</>:
          <>{key('left')}/{key('right')} {t('moveLabel')} · {key('jump')} {t('jumpLabel')} · {key('attack')} {t('attackLabel')} · {key('dash')} {t('dashLabel')} · {key('interact')} {t('examine')}</>}
        {' · '}{key('map')} {t('map')} · {key('equipment')} {t('equipment')} · {key('cast')} {t('techniqueCast')} · {key('guide')} {t('techniqueGuide')}
        {hud.akariJoined&&<> · {key('swap')} {t('switchHero')}{partyReady&&<> · {key('party')} {t('crossoverRoster')}</>}</>}
      </p>}
      {lesson!==null&&<AdventureProblemSheet key={lesson}
        heading={t('roomLesson')} mode={challenge.problemMode} modePool={challenge.problemModePool} languageMode={languageMode}
        answerMode={challenge.answerMode} assignment={challenge.assignment} isChallenge onClose={()=>finishLesson(lesson,null)}
        onAnswerResult={challenge.onAnswerResult}
        onObserveAnswerResult={result=>{
          const round=lessonSession.current;
          if(!round||round.id!==lesson)return;
          round.total++;if(!result.correct)round.wrong++;
        }} onComplete={score=>finishLesson(lesson,score)}/>}
    </section>}
    {showControls&&<ChronicleInputSettings profile={controlProfile} language={languageMode} setProfile={installInputProfile} close={toggleControlPanel}/>}
  </main>;
}

const endingPages=[
  {art:classroomNotebookArt,heading:'firstWord',body:'reply'},
  {art:daybreakArt,heading:'daybreak',body:'finale'},
  {art:treeArt,heading:'leavesReturn',body:'returned'},
  {art:titleArt,heading:'credits',body:'thanks'},
] as const;

function Ending({t,replay,onExit}:{t:(key:keyof typeof message)=>string;replay:boolean;onExit:()=>void}){
  const [index,setIndex]=useState(0);
  const page=endingPages[index],last=index===endingPages.length-1;
  return <section className="rc-ending" role="dialog" aria-modal="true" data-gamepad-modal aria-label={t('daybreak')}>
    <img key={index} src={page.art} alt=""/>
    <div className="rc-leaves" aria-hidden="true">{Array.from({length:10},(_,i)=>
      <i key={i} style={{left:(i*37%97)+'%',animationDelay:-i*1.7+'s',animationDuration:(8+i%5)+'s'}}/>)}</div>
    <div className="rc-finale-text" aria-live="polite">
      <small>{last?'RE:CHRONICLE   /   FIN':(index+1)+'   /   '+endingPages.length}</small>
      <h2>{t(page.heading)}</h2>
      {last&&<div className="rc-credits">
        <div>{t('cast')}　{t('ronin')}　·　{t('akari')}</div>
        <div>GAKURO　·　YUSUKE ISHIGE</div>
        <div>PixelCore　·　xikhar　 /　 ImageGen</div>
      </div>}
      <p>{t(page.body)}</p>
      <button className="rc-primary" autoFocus data-gamepad-autofocus
        onClick={()=>last?onExit():setIndex(index+1)}>{t(last?replay?'back':'roam':'nextPage')}</button>
    </div>
    {!last&&<button className="rc-back" onClick={onExit} data-gamepad-back>{t(replay?'back':'roam')}</button>}
  </section>;
}

