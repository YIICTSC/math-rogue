import {FANTASIA_VILLAGE,type FantasiaSnapshot} from './fantasiaEngine';
import {DAY_MINUTES,FANTASIA_DAWN_MINUTE,FANTASIA_TIME_CYCLE,validFantasiaMinute} from './fantasiaTime';

const house=FANTASIA_VILLAGE[0];
export const FANTASIA_INN=Object.freeze({x:house.x,z:house.z+3.25,reach:.98});
export function canUseFantasiaInn(pose:Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>|null):boolean{
 return !!pose&&pose.location==='village'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-FANTASIA_INN.x,pose.position.z-FANTASIA_INN.z)<=FANTASIA_INN.reach;
}
export function nextFantasiaMorning(minute:number):number|null {
 if(!validFantasiaMinute(minute))return null;
 const today=Math.floor(minute/DAY_MINUTES)*DAY_MINUTES+FANTASIA_DAWN_MINUTE;
 return (minute<today?today:today+DAY_MINUTES)%FANTASIA_TIME_CYCLE;
}

export const fantasiaInnWords={
 interact:['宿の受付','Inn reception','やどの うけつけ'],
 offer:['朝まで宿で休みますか？ この世界の時計を進め、いまの場所で保存します。','Rest until morning? This advances the world clock and saves you here.','あさまで やどで やすむ？ このせかいの とけいを すすめて、いまの ばしょで ほぞんするよ。'],
 confirm:['朝まで休む','Rest until morning','あさまで やすむ'],
 cancel:['やめる','Cancel','やめる'],
 back:['戻る','Back','もどる'],
 rested:['朝になりました。ここで保存しました。','Morning has come. Saved here.','あさに なったよ。ここで ほぞんしたよ。'],
 failed:['保存できなかったので、時刻は変わっていません。','Could not save, so the clock has not changed.','ほぞんできなかったので、とけいは すすんで いません。'],
 foreign:['別の画面でセーブが変わりました。時刻は変わっていません。タイトルから開き直してください。','The save changed in another screen. The clock has not changed. Reopen from the title.','べつの がめんで セーブが かわったよ。とけいは すすんで いません。タイトルから ひらきなおしてね。'],
} as const;
