import { type Biome, type Good, type Text } from './content';
import { changeStanding } from './factions';
import { fieldSkill } from './frontierState';
import { worldCell } from './landscape';
import { advance, awardExperience, awardInspiration, note, type Adventure } from './state';
import { addressKey, dayAt, townAt, type Address } from './world';

export const LANDMARKS = {
 academy:{name:['星灯の校門','Starlamp Gate','ほしあかりの こうもん'],xy:[2,-10],title:['鐘の間隔','Bell intervals','かねの かんかく'],clue:['鐘は6分ごと、見回りの灯りは8分ごと。同時に鳴った今から、次に重なるのは？','The bell rings every 6 minutes and a watch lamp flashes every 8. When will they coincide again?','かねは6ふんごと、あかりは8ふんごと。つぎに おなじに なるのは？'],answers:[['14分','14 minutes','14ふん'],['24分','24 minutes','24ふん'],['48分','48 minutes','48ふん']],correct:1,explain:['6と8の最小公倍数は24。','The least common multiple of 6 and 8 is 24.','6と8の さいしょうこうばいすうは24。'],goods:'thread'},
 grove:{name:['鈴葉の森','Bellleaf Grove','すずはの もり'],xy:[-10,2],title:['種守の苗床','Seedkeeper nursery','たねもりの なえどこ'],clue:['同じ苗を日なたと日陰で育てる。光の影響だけを確かめるため、何をそろえる？','Identical seedlings grow in sun and shade. What should stay equal to test only light?','ひなたと ひかげで なえを そだてる。ひかりだけを くらべるには？'],answers:[['鉢と水の量','Pots and water','はちと みずの りょう'],['光の量だけ','Only light','ひかりの りょうだけ'],['水をやらない','No water','みずを やらない']],correct:0,explain:['光以外の条件をそろえると、差を比較できる。','Control the other conditions to compare the effect of light.','ひかり いがいの じょうけんを そろえる。'],goods:'seed'},
 coast:{name:['虹貝の浜','Prismshell Beach','にじがいの はま'],xy:[14,2],title:['渡し舟の記録','Ferry log','わたしぶねの きろく'],clue:['渡し舟に12箱を積める。3往復で運べるのは何箱？ 帰りは空荷。','The ferry carries 12 boxes outward each round trip and returns empty. How many in 3 round trips?','わたしぶねは12はこずつ。かえりは から。3おうふくで なんはこ？'],answers:[['15箱','15 boxes','15はこ'],['72箱','72 boxes','72はこ'],['36箱','36 boxes','36はこ']],correct:2,explain:['片道だけ荷物を運ぶので12×3＝36。','Only the outward trip carries cargo: 12 × 3 = 36.','ゆきだけ はこぶので12×3＝36。'],goods:'fish'},
 alpine:{name:['雪笛峠','Snowflute Pass','ゆきぶえとうげ'],xy:[2,-10],title:['雪の観測柱','Snow gauge','ゆきの かんそくちゅう'],clue:['朝の気温は−4℃、昼は3℃。何度上がった？','Morning temperature is −4°C; noon is 3°C. How many degrees did it rise?','あさは マイナス4ど、ひるは3ど。なんど あがった？'],answers:[['1℃','1°C','1ど'],['7℃','7°C','7ど'],['−7℃','−7°C','マイナス7ど']],correct:1,explain:['0℃まで4℃、そこから3℃。合計7℃。','Four degrees to zero, then three more: seven.','0どまで4ど、そこから3ど。あわせて7ど。'],goods:'ore'},
 ember:{name:['火花谷','Spark Valley','ひばなだに'],xy:[2,14],title:['冷める工房','Cooling workshop','さめる こうぼう'],clue:['同じ温度の木の持ち手と金属の持ち手。金属のほうが冷たく感じるのはなぜ？','Wood and metal handles are at the same temperature. Why does metal feel colder?','おなじ おんどの きと きんぞく。きんぞくの ほうが つめたいのは なぜ？'],answers:[['熱を伝えやすいから','It conducts heat better','ねつを つたえやすいから'],['温度が必ず低いから','It is always colder','いつも おんどが ひくいから'],['光を出すから','It emits light','ひかりを だすから']],correct:0,explain:['金属は熱を伝えやすく、手から熱が移りやすい。','Metal conducts heat readily, taking heat from your hand.','きんぞくは ての ねつを うばいやすい。'],goods:'timber'},
 sky:{name:['雲の港','Cloud Harbor','くもの みなと'],xy:[14,2],title:['風見の航路図','Wind-route chart','かざみの こうろず'],clue:['地図の1cmは実際の200m。航路図の4cmは何m？','One centimetre on a chart equals 200 metres. How long is a 4 cm route?','ちずの1センチは200メートル。4センチは なんメートル？'],answers:[['204m','204 m','204メートル'],['50m','50 m','50メートル'],['800m','800 m','800メートル']],correct:2,explain:['縮尺に合わせて200×4＝800m。','Multiply by the map scale: 200 × 4 = 800 m.','200×4＝800メートル。'],goods:'lantern'},
} satisfies Record<Biome,{name:Text;xy:[number,number];title:Text;clue:Text;answers:Text[];correct:number;explain:Text;goods:Good}>;
export type LandmarkRecord={place:Address;observed:number;solved?:number;choice?:'guild'|'supplies';attempt?:number;};
export type LandmarkTrail={location:Address;cell:number;event:boolean};
export type LandmarkAction={type:'landmark';cell:number;event:boolean;operation:'observe'|'answer'|'guild'|'supplies';answer?:number};
export const landmarkHere=(s:Adventure)=>LANDMARKS[townAt(s.location).biome];
export const landmarkCell=(s:Adventure)=>worldCell(...landmarkHere(s).xy);
export const landmarkTrailHere=(s:Adventure)=>s.landmarkTrail&&addressKey(s.landmarkTrail.location)===addressKey(s.location)?s.landmarkTrail:undefined;
export function applyLandmark(s:Adventure,a:LandmarkAction){
 if(s.delve||a.cell!==landmarkCell(s)||typeof a.event!=='boolean')return false;
 const biome=townAt(s.location).biome,story=LANDMARKS[biome],day=dayAt(s.time);
 const ledger=s.fieldwork.landmarks??={},record=ledger[biome];
 if(a.operation==='observe'){
   if(record)return false;
   ledger[biome]={place:{...s.location},observed:day};
   advance(s,1);
   note(s,story.title,'story');
 }else if(a.operation==='answer'){
   if(!record||record.solved||record.attempt===day||!Number.isSafeInteger(a.answer)||a.answer!<0||a.answer!>=story.answers.length)return false;
   record.attempt=day;
   advance(s,1);
   if(a.answer===story.correct){record.solved=day;awardExperience(s,5);awardInspiration(s);note(s,story.explain,'good');}
   else note(s,['観測を見直した。明日もう一度試せる。','Review your observations. Try again tomorrow.','みなおしたよ。あした もういちど。'],'risk');
 }else if(a.operation==='guild'||a.operation==='supplies'){
   if(!record?.solved||record.choice)return false;
   record.choice=a.operation;
   if(a.operation==='guild'){changeStanding(s,biome,2);note(s,['調査記録を地元の組合に託した。','You entrusted the survey to the local guild.','きろくを くみあいに とどけた。'],'good');}
   else {s.goods[story.goods]+=2+Number(fieldSkill(s,'appraisal'));note(s,['調査記録と引き換えに特産品を受け取った。','You received local goods for your survey.','きろくと ひきかえに とくさんひんを もらった。'],'good');}
 }else return false;
 s.fieldwork.landmarks=ledger;
 s.landmarkTrail={location:{...s.location},cell:a.cell,event:a.event};
 return true;
}
