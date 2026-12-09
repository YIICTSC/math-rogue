import type {ClassroomAssignment,ClassroomQuestion,LocalizedClassroomText} from '../src/mini-games/gakuro-island/islandClassroomWire';
type Text=LocalizedClassroomText;
type Choice=readonly [prompt:Text,answer:Text,wrong1:Text,wrong2:Text];
const t=(ja:string,en:string,hi:string):Text=>[ja,en,hi];
const data:Record<'language'|'science'|'society'|'code',readonly Choice[]>={
 language:[
  [t('「静か」の反対に近い意味は？','What is the opposite of “quiet”?','「しずか」の はんたいは？'),t('にぎやか','Noisy','にぎやか'),t('やさしい','Kind','やさしい'),t('きれい','Neat','きれい')],
  [t('「早い」の反対のことばは？','What is the opposite of “early”?','「はやい」の はんたいは？'),t('遅い','Late','おそい'),t('浅い','Shallow','あさい'),t('軽い','Light','かるい')],
  [t('道を教えてもらった。まず何と言う？','Someone showed you the way. What do you say?','みちを おしえてもらった。まず なんという？'),t('ありがとう','Thank you','ありがとう'),t('おやすみ','Good night','おやすみ'),t('さようなら','Goodbye','さようなら')],
  [t('「ぜんぶ」と意味が近いのは？','Which means the same as “all”?','「ぜんぶ」と おなじ いみは？'),t('すべて','Everything','すべて'),t('少し','A little','すこし'),t('半分','Half','はんぶん')],
 ],
 science:[
  [t('植物が光を受けて養分を作るとき、主に使うのは？','Which part usually makes food for a plant using light?','しょくぶつが ひかりで ようぶんを つくるのは？'),t('葉','Leaves','はっぱ'),t('根','Roots','ね'),t('種','Seeds','たね')],
  [t('氷がとけると何になる？','What does ice become when it melts?','こおりが とけると なにに なる？'),t('水','Water','みず'),t('砂','Sand','すな'),t('塩','Salt','しお')],
  [t('磁石につくものはどれ？','Which does a magnet attract?','じしゃくに つくものは？'),t('鉄のくぎ','Iron nail','てつの くぎ'),t('木のえだ','Twig','きの えだ'),t('ガラス玉','Glass marble','ガラスだま')],
  [t('地面に影ができるのはなぜ？','Why does a shadow form on the ground?','じめんに かげが できるのは なぜ？'),t('物が光をさえぎるから','Something blocks light','ものが ひかりを さえぎるから'),t('地面が光を出すから','The ground gives off light','じめんが ひかりを だすから'),t('風が光を運ぶから','Wind carries light','かぜが ひかりを はこぶから')],
 ],
 society:[
  [t('ふつうの地図で上が北なら、右はどの方角？','On a map with north at the top, which way is right?','ちずの うえが きたなら、みぎは どっち？'),t('東','East','ひがし'),t('西','West','にし'),t('南','South','みなみ')],
  [t('町の歴史の資料を見たい。どこへ行く？','Where might you find exhibits on a town’s history?','まちの れきしを しらべるには？'),t('博物館','Museum','はくぶつかん'),t('駐車場','Car park','ちゅうしゃじょう'),t('交番','Police box','こうばん')],
  [t('みんなで使う公園で、ごみはどうする？','What should you do with your rubbish in a public park?','みんなの こうえんで、ごみは どうする？'),t('持ち帰るか指定の場所に捨てる','Take it home or use the proper bin','もちかえるか、きめられた ばしょに すてる'),t('遊具の下に置く','Leave it under the playground equipment','ゆうぐの したに おく'),t('花だんに置く','Leave it in a flower bed','はなだんに おく')],
  [t('郵便を届けるため、封筒に書くのは？','What helps a letter reach its destination?','おてがみが とどくように、ふうとうに なにを かく？'),t('相手の住所','The recipient’s address','あいての じゅうしょ'),t('今日の天気','Today’s weather','きょうの てんき'),t('好きな色','Your favourite colour','すきな いろ')],
 ],
 code:[
  [t('同じ命令を5回行うときに便利な命令は？','What helps you run the same instruction five times?','おなじ めいれいを 5かい するには？'),t('くり返す','Repeat','くりかえす'),t('止める','Stop','とめる'),t('消す','Delete','けす')],
  [t('「土が乾いたときだけ水をやる」は何を使う？','What helps you water only when the soil is dry?','つちが かわいた ときだけ みずを やるには？'),t('もし〜なら','If… then','もし〜なら'),t('ずっと回る','Spin forever','ずっと まわる'),t('すぐ終わる','End now','すぐ おわる')],
  [t('北を向いて右に90度回ると、どちら向き？','Face north and turn right 90°. Which way now?','きたを むいて みぎに 90ど まわると？'),t('東','East','ひがし'),t('西','West','にし'),t('南','South','みなみ')],
  [t('「前へ2歩」「後ろへ1歩」の順で動くと、どこに着く？','Go forward 2 steps, then back 1. Where do you end up?','まえに 2ほ、うしろに 1ぽ。どこに つく？'),t('始めた所の1歩前','One step ahead of the start','はじめた ところの 1ぽ まえ'),t('始めた所の1歩後ろ','One step behind the start','はじめた ところの 1ぽ うしろ'),t('始めた所','At the start','はじめた ところ')],
 ],
};
export function classroomProblem(a:ClassroomAssignment,turn:number):{view:ClassroomQuestion;correct:number}{
 const salt=a.id*31+turn*13;
 let item:Choice;
 if(a.subject==='math'){
  const x=salt%16+3,y=(a.id+turn*3)%9+2,total=x+y;
  item=[t(x+'＋'+y+'はいくつ？','What is '+x+' + '+y+'?',x+'＋'+y+'は いくつ？'),
   t(String(total),String(total),String(total)),t(String(total-1),String(total-1),String(total-1)),t(String(total+2),String(total+2),String(total+2))];
 }else item=data[a.subject][salt%data[a.subject].length];
 const rotation=salt%3,choices=[item[1],item[2],item[3]];
 return {view:{id:a.id,turn,subject:a.subject,prompt:item[0],choices:choices.slice(rotation).concat(choices.slice(0,rotation))},
  correct:(3-rotation)%3};
}
