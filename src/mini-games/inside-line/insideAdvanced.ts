export const INSIDE_EXTRA_ROLES={
 analyst:{label:['鑑識係','Analyst'],focus:['ことばの手がかりを集める','Find word clues'],action:['文字数を調べる','Check length'],detail:['自分の手番に1回、お題の表示上の文字数を自分だけが確認できる。','Once on your turn, privately see how many characters the displayed answer contains.']},
 timekeeper:{label:['時計係','Timekeeper'],focus:['考える時間を確保する','Make time to think'],action:['手番を10秒延ばす','Add 10 seconds'],detail:['自分の手番を1回だけ最大10秒延長。ラウンド全体の制限時間は延びない。','Once, add up to ten seconds to your turn. The overall round clock never changes.']},
 followup:{label:['聞き込み役','Interviewer'],focus:['ひとつの手がかりを掘り下げる','Follow up on a clue'],action:['次の質問を予約する','Queue a follow-up'],detail:['質問する前に1回使える。回答をもらうと、続けて自分の質問の番になる。パスや不正解の推理では続けられない。','Use once before asking. After the answer, get a second consecutive question. Passing or guessing incorrectly forfeits the follow-up.']},
} as const;
export type InsideExtraRole=keyof typeof INSIDE_EXTRA_ROLES;
export const INSIDE_EXTRA_ROLE_IDS=Object.keys(INSIDE_EXTRA_ROLES) as InsideExtraRole[];
export function isInsideExtraRole(id:unknown):id is InsideExtraRole{
 return typeof id==='string'&&Object.hasOwn(INSIDE_EXTRA_ROLES,id);
}
export type InsideAdvanceSettings={enabled:boolean;roles:InsideExtraRole[]};
