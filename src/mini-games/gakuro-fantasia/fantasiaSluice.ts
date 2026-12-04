import {canUnlockWaterDivider} from './fantasiaDiscoveryIds';

export const SLUICE_COMPLETE='north-sluice-v1';
export type FantasiaSluiceCompletion=typeof SLUICE_COMPLETE;
export type SluiceTrial='light'|'heavy';
export type SluiceChoice='deep'|'both';
export type SluiceFlow='dry'|SluiceChoice;
export function canTrySluice(findings:readonly unknown[],victory:boolean):boolean{
 return canUnlockWaterDivider(findings,victory)&&findings.includes('waterDivider');
}
export function normalizeSluiceCompletion(value:unknown,findings:readonly unknown[],victory:boolean):FantasiaSluiceCompletion|undefined{
 return value===SLUICE_COMPLETE&&canTrySluice(findings,victory)?SLUICE_COMPLETE:undefined;
}
export function checkSluiceFlow(trial:SluiceTrial,choice:SluiceChoice):boolean{
 return (trial==='light'&&choice==='deep')||(trial==='heavy'&&choice==='both');
}

export const sluiceWords={
 enter:['分水溝で雨を流す','Test the rain channels','みぞに あめを ながしてみる'],
 light:['小雨：水は少しだけ。どの溝に流す？','Light rain: there is only a little water. Which channels should flow?','こさめ：みずは すこしだけ。どの みぞに ながす？'],
 heavy:['大雨：水かさが上がった。どの溝に流す？','Heavy rain: the water has risen. Which channels should flow?','おおあめ：みずが ふえたよ。どの みぞに ながす？'],
 deep:['深い溝だけ','Deep channel only','ふかい みぞだけ'],
 both:['深い溝と浅い溝','Deep and shallow channels','ふかい みぞと あさい みぞ'],
 lightWrong:['まだ浅い溝の高さまで水が届いていない。もう一度試そう。','The water has not reached the shallow channel yet. Try again.','まだ あさい みぞまで みずが とどかないよ。もういちど やってみよう。'],
 heavyWrong:['増えた水は浅い溝の高さにも届く。もう一度試そう。','The rising water can reach the shallow channel now. Try again.','ふえた みずは あさい みぞにも とどくよ。もういちど やってみよう。'],
 lightOk:['深い溝が光った。次は水が増えたとき。','The deep channel lights up. Now try with more water.','ふかい みぞが ひかったよ。つぎは みずが ふえた とき。'],
 done:['二つの溝が光った。水の分かれ方を確かめた。','Both channels light up. You worked out how the water splits.','ふたつの みぞが ひかったよ。みずの わかれかたが わかったね。'],
 saveError:['結果を保存できませんでした。もう一度試せます。','The result could not be saved. You can try again.','ほぞんできなかったよ。もういちど ためせます。'],
 back:['探索へ戻る','Return to exploration','たんけんへ もどる'],
} as const;
