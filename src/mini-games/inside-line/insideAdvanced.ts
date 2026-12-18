export const INSIDE_TURN_SECONDS=[0,...Array.from({length:24},(_,i)=>(i+1)*5)];
export const INSIDE_DEFAULT_TURN_TIMES={question:20,answer:15} as const;
export type InsideTurnKey='question'|'answer';
export type InsideTurnTimes=Record<InsideTurnKey,number>;
export const INSIDE_EXTRA_ROLES={
 analyst:{label:['鑑識係','Analyst'],focus:['ことばの手がかりを集める','Find word clues'],action:['文字数を調べる','Check length'],detail:['自分の手番に1回、お題の表示上の文字数を自分だけが確認できる。','Once on your turn, privately see how many characters the displayed answer contains.']},
 timekeeper:{label:['時計係','Timekeeper'],focus:['考える時間を確保する','Make time to think'],action:['手番を10秒延ばす','Add 10 seconds'],detail:['自分の手番を1回だけ最大10秒延長。ラウンド全体の制限時間は延びない。','Once, add up to ten seconds to your turn. The overall round clock never changes.']},
 followup:{label:['聞き込み役','Interviewer'],focus:['ひとつの手がかりを掘り下げる','Follow up on a clue'],action:['次の質問を予約する','Queue a follow-up'],detail:['質問する前に1回使える。回答をもらうと、続けて自分の質問の番になる。パスや不正解の推理では続けられない。','Use once before asking. After the answer, get a second consecutive question. Passing or guessing incorrectly forfeits the follow-up.']},
 ally:{label:['共犯者','Accomplice'],focus:['正体を隠す側で勝つ','Win with the Insider'],action:['インサイダーを援護する','Support the Insider'],detail:['インサイダーが勝つと一緒に勝利。お題もインサイダーの正体も知らされず、専用ボタンはありません。質問や投票で援護します。','You win if the Insider wins. No private answer or identity is given, and there is no special button. Help through questions and votes.']},
 seer:{label:['占い師','Seer'],focus:['正体についての手がかりを得る','Learn a clue about someone'],action:['1人を占う','Read one player'],detail:['自分の質問の番に1回、回答者と自分を除く1人を選び、インサイダー本人かどうかを自分だけ確認できます。','Once on your turn, check privately whether one other player (excluding the Answerer) is the Insider.']},
} as const;
export type InsideExtraRole=keyof typeof INSIDE_EXTRA_ROLES;
export const INSIDE_EXTRA_ROLE_IDS=Object.keys(INSIDE_EXTRA_ROLES) as InsideExtraRole[];
export function isInsideExtraRole(id:unknown):id is InsideExtraRole{
 return typeof id==='string'&&Object.hasOwn(INSIDE_EXTRA_ROLES,id);
}
export type InsideAdvanceSettings={enabled:boolean;roles:InsideExtraRole[]};
