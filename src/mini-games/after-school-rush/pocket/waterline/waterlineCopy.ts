import type {LanguageMode} from '../../../../types';
import {gameText} from '../../copy';
import type {WaterlineScreen} from './waterlineCore';

const modes=[
 ['回転','Rotate','かいてん'],['スライド','Slide','スライド'],['回転＋スライド','Rotate and slide','かいてん と スライド'],
] as const;
const difficulty=[
 ['とてもやさしい','Very Easy','とても やさしい'],['やさしい','Easy','やさしい'],['ふつう','Normal','ふつう'],
 ['むずかしい','Hard','むずかしい'],['とてもむずかしい','Very Hard','とても むずかしい'],['ランダム','Random','ランダム'],
] as const;
const playHints=[
 ['十字キーで移動。Aを離して管を回す。Bで中断。','Move with the D-pad. Release A to turn a pipe. B to pause.','じゅうじキーで いどう。Aを はなして くだを まわす。Bで ちゅうだん。'],
 ['周りの矢印に合わせてAを離し、列や行をずらす。Bで中断。','On an arrow, release A to shift a row or column. B to pause.','まわりの やじるしで Aを はなすと、れつや ぎょうが ずれる。Bで ちゅうだん。'],
 ['管は回転、周りの矢印は列・行をずらす。Bで中断。','A turns pipes and shifts rows or columns on arrows. B to pause.','くだは まわす。やじるしは れつや ぎょうを ずらす。Bで ちゅうだん。'],
] as const;
export const waterCopy={
 title:['学ロ水路','Waterline','がくロ すいろ'],canvas:['左に水路盤面、右に手数と通水数','Water board on the left; moves and linked pipes on the right','ひだりに すいろ。みぎに てかずと つながった くだの かず。'],
 back:['戻る','Back','もどる'],up:['上','Up','うえ'],left:['左','Left','ひだり'],down:['下','Down','した'],right:['右','Right','みぎ'],
 error:['水路を読み込めませんでした','Could not load the puzzle','すいろを よみこめませんでした'],loading:['読み込み中…','Loading…','よみこみちゅう…'],
 controls:['ゲーム操作','Game controls','ゲームそうさ'],original:['原作','Based on','げんさく'],source:['出典','Source','しゅってん'],
 start:['スタート','Start','スタート'], random:['ランダムの盤面','Random puzzle','ランダムの ばんめん'],connect:['水路をつなぐ','Link the pipes','すいろを つなぐ'],
 quit:['終了しますか？','Leave this puzzle?','おわりますか？'], clear:['水路がつながった！','Water is flowing!','すいろが つながった！'],
 complete:['全25面達成','All 25 stages cleared','ぜん25めん クリア'],
 trial:['Aを離して管を回し、水を全部につなごう。','Release A to turn pipes and connect the entire board.','Aを はなして くだを まわし、みずを ぜんぶに つなごう。'],
 startButton:['Aでスタート','A to start','Aで スタート'],modeButton:['十字キーで遊び方を選び、Aで決定。','Choose a mode with the D-pad, then press A.','じゅうじキーで あそびかたを えらび、Aで けってい。'],
 difficultyButton:['十字キーで難しさを選び、Aで決定。','Choose a difficulty with the D-pad, then press A.','じゅうじキーで むずかしさを えらび、Aで けってい。'],
 randomButton:['左右で別の盤面。Aで開始。','Left or right for a fresh board. A to start.','さゆうで べつの ばんめん。Aで かいし。'],
 levelButton:['左右でレベルを選び、Aで開始。','Choose a level with left or right. A to start.','さゆうで レベルを えらび、Aで かいし。'],
 quitButton:['Aで再開、Bでレベル選択へ。','A to resume, B to return to level select.','Aで さいかい。Bで レベルせんたくへ。'],
 next:['Aで次の面へ。','A for the next puzzle.','Aで つぎの めんへ。'],titleButton:['A／Bでタイトルへ。','A or B for the title menu.','Aか Bで タイトルへ。'],
} as const;

export function waterText(lang:LanguageMode,s:WaterlineScreen|undefined,trial:boolean){
 const l=(c:Parameters<typeof gameText>[1])=>gameText(lang,c),k=waterCopy;
 if(!s)return {status:l(k.loading),hint:l(k.title)};
 const level=s.stage+'/'+s.stageCount;
 const phaseStatus=[k.start,modes[s.mode],difficulty[s.difficulty],s.difficulty===5?k.random:(['レベル '+level,'Level '+level,'レベル '+level] as const),k.connect,k.quit,k.clear,k.complete] as const;
 const hints=[k.startButton,k.modeButton,k.difficultyButton,s.difficulty===5?k.randomButton:k.levelButton,playHints[s.mode],k.quitButton,k.next,k.titleButton];
 return {status:l(phaseStatus[s.phase]??k.start),hint:l(trial?(s.phase===6?k.clear:k.trial):hints[s.phase]??k.startButton)};
}
