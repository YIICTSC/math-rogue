import type {FantasiaSnapshot} from './fantasiaEngine';

/** A low mosaic in the existing open ruin courtyard. Keep its artwork and prompt aligned. */
export const RUIN_COURT_RELIEF=Object.freeze({x:36,z:-12.4,reach:1.65});
export function canReadRuinCourtRelief(pose:Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>|null):boolean{
 return !!pose&&pose.location==='ruin'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-RUIN_COURT_RELIEF.x,pose.position.z-RUIN_COURT_RELIEF.z)<=RUIN_COURT_RELIEF.reach;
}
export const ruinCourtWords={
 interact:['中庭の水路図を調べる','Examine the courtyard water map','なかにわの みずのみちを しらべる'],
 title:['雨を分ける石図','The Rain Channels','あめを わける いしず'],
 context:['古い遺跡・石柱の中庭','Ancient ruins · Pillared courtyard','ふるい いせき・いしばしらの なかにわ'],
 text:['中央の丸いくぼみから溝が二手に分かれる。この中庭は、屋根に落ちた雨水を集める場所だったようだ。',
  'Two grooves lead away from the round hollow. This court once gathered rain from the roofs.',
  'まんなかの まるい くぼみから、みぞが ふたつに わかれる。ここは、やねの あまみずを あつめる ばしょだったようだ。'],
 clue:['一本は村のほうへ、もう一本は畑のほうへ。石門の奥には、暮らしを支えた仕組みが残っていた。',
  'One branch points toward the village, the other toward the fields. The gate sheltered a place that helped everyday life.',
  'ひとつは むらへ、もうひとつは はたけへ。いしもんの おくに、くらしを ささえた しくみが のこっていた。'],
 hint:['探索に戻り、石柱のあいだを進んで中庭の床を調べられます。',
  'Return to exploration and walk between the pillars to examine the courtyard floor.',
  'たんけんに もどり、いしばしらの あいだを すすんで、なかにわの ゆかを しらべよう。'],
} as const;
