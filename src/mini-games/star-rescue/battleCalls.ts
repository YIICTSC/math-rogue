// Same voice actor/character IDs as PAPER_CAPTAINS. Results and radio remain on their own queue.
// Exact Japanese source dialogue from docs/*-voice-lines.md, Dungeons Chronicles's
// voice-generation.json, and Go Home Dash's hero-voice-build.json.
// Duration (ms) was measured from the repository Ogg granule and sample rate.
export type BattleCall = {url:string;ja:string;hira:string;en:string;duration:number;event:'fire'|'damage'}
export const battleCalls: Record<string,readonly BattleCall[]> = {
  "high-school-warrior": [
    {"url":"sfx/high-school-voices/WARRIOR/attack-2.ogg","ja":"ぶち抜く！","hira":"ぶちぬく！","en":"Break through!","duration":1050,"event":"fire"},
    {"url":"sfx/high-school-voices/WARRIOR/damage-3.ogg","ja":"まだだ！","hira":"まだだ！","en":"Not yet!","duration":1350,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-warrior/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1865,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-warrior/damage.ogg","ja":"まだ走れる！","hira":"まだ はしれる！","en":"I can keep going!","duration":1560,"event":"damage"},
  ],
  "high-school-caretaker": [
    {"url":"sfx/high-school-voices/CARETAKER/attack-4.ogg","ja":"今なら届く！","hira":"いまなら とどく！","en":"It'll reach now!","duration":1050,"event":"fire"},
    {"url":"sfx/high-school-voices/CARETAKER/damage-4.ogg","ja":"まだ守れるよ！","hira":"まだ まもれるよ！","en":"I can still protect everyone!","duration":1000,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-caretaker/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1893,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-caretaker/damage.ogg","ja":"だいじょうぶ！","hira":"だいじょうぶ！","en":"I'm all right!","duration":1320,"event":"damage"},
  ],
  "high-school-assassin": [
    {"url":"sfx/high-school-voices/ASSASSIN/attack-1.ogg","ja":"そこだ。","hira":"そこだ。","en":"There.","duration":1350,"event":"fire"},
    {"url":"sfx/high-school-voices/ASSASSIN/damage-4.ogg","ja":"まだ問題ない。","hira":"まだ もんだいない。","en":"Still no problem.","duration":1000,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-assassin/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1866,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-assassin/damage.ogg","ja":"油断したな。","hira":"ゆだんしたな。","en":"I let my guard down.","duration":2800,"event":"damage"},
  ],
  "high-school-mage": [
    {"url":"sfx/high-school-voices/MAGE/attack-1.ogg","ja":"反応開始！","hira":"はんのう かいし！","en":"Reaction initiated!","duration":1350,"event":"fire"},
    {"url":"sfx/high-school-voices/MAGE/damage-5.ogg","ja":"まだ検証できる！","hira":"まだ けんしょうできる！","en":"I can keep testing!","duration":1450,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-mage/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":1875,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-mage/damage.ogg","ja":"想定の範囲内よ。","hira":"そうていの はんいないよ。","en":"Within expected limits.","duration":1840,"event":"damage"},
  ],
  "high-school-dodgeball": [
    {"url":"sfx/high-school-voices/DODGEBALL/attack-5.ogg","ja":"決めるぜ！","hira":"きめるぜ！","en":"I've got this!","duration":870,"event":"fire"},
    {"url":"sfx/high-school-voices/DODGEBALL/damage-5.ogg","ja":"立て直す！","hira":"たてなおす！","en":"I'll recover!","duration":870,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-dodgeball/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1861,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-dodgeball/damage.ogg","ja":"まだまだだ！","hira":"まだまだだ！","en":"I'm not done yet!","duration":1240,"event":"damage"},
  ],
  "high-school-bard": [
    {"url":"sfx/high-school-voices/BARD/attack-1.ogg","ja":"ターゲット、確認！","hira":"ターゲット、かくにん！","en":"Target confirmed!","duration":1350,"event":"fire"},
    {"url":"sfx/high-school-voices/BARD/damage-2.ogg","ja":"音声、乱れました！","hira":"おんせい、みだれました！","en":"The audio is breaking up!","duration":1800,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-bard/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1877,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-bard/damage.ogg","ja":"音は止めない！","hira":"おとは とめない！","en":"The sound stays on!","duration":1360,"event":"damage"},
  ],
  "high-school-librarian": [
    {"url":"sfx/high-school-voices/LIBRARIAN/attack-4.ogg","ja":"物語を進めます。","hira":"ものがたりを すすめます。","en":"On to the next chapter.","duration":1500,"event":"fire"},
    {"url":"sfx/high-school-voices/LIBRARIAN/damage-4.ogg","ja":"想定外の展開です。","hira":"そうていがいの てんかいです。","en":"An unexpected turn.","duration":1350,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-librarian/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1866,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-librarian/damage.ogg","ja":"まだ終わらない。","hira":"まだ おわらない。","en":"It's not over yet.","duration":1720,"event":"damage"},
  ],
  "high-school-chef": [
    {"url":"sfx/high-school-voices/CHEF/attack-3.ogg","ja":"豪快に行くぜ！","hira":"ごうかいに いくぜ！","en":"Going all in!","duration":1050,"event":"fire"},
    {"url":"sfx/high-school-voices/CHEF/damage-4.ogg","ja":"手元が狂ったか！","hira":"てもとが くるったか！","en":"My hand slipped!","duration":1000,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-chef/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":1871,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-chef/damage.ogg","ja":"焦がしちまった！","hira":"こがしちまった！","en":"I scorched it!","duration":3000,"event":"damage"},
  ],
  "high-school-gardener": [
    {"url":"sfx/high-school-voices/GARDENER/attack-4.ogg","ja":"道を開こう！","hira":"みちを ひらこう！","en":"Let's clear the way!","duration":1050,"event":"fire"},
    {"url":"sfx/high-school-voices/GARDENER/damage-5.ogg","ja":"踏ん張らないと！","hira":"ふんばらないと！","en":"I have to hang on!","duration":1000,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/high-school-gardener/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1865,"event":"fire"},
    {"url":"sfx/go-home-dash/high-school-gardener/damage.ogg","ja":"折れたりしない！","hira":"おれたりしない！","en":"I won't break!","duration":1960,"event":"damage"},
  ],
  "magic-akari": [
    {"url":"sfx/magic-voices/AKARI/attack-3.ogg","ja":"星の力で！","hira":"ほしの ちからで！","en":"With the power of the stars!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/AKARI/damage-2.ogg","ja":"まだ平気！","hira":"まだ へいき！","en":"I'm still okay!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-akari/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1976,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-akari/damage.ogg","ja":"まだ行ける！","hira":"まだ いける！","en":"I can keep going!","duration":1080,"event":"damage"},
  ],
  "magic-shizuku": [
    {"url":"sfx/magic-voices/SHIZUKU/attack-1.ogg","ja":"照準、完了。","hira":"しょうじゅん、かんりょう。","en":"Target locked.","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/SHIZUKU/damage-3.ogg","ja":"体勢を立て直す。","hira":"たいせいを たてなおす。","en":"Regaining control.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-shizuku/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1091,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-shizuku/damage.ogg","ja":"問題ないわ。","hira":"もんだいないわ。","en":"I'm fine.","duration":2400,"event":"damage"},
  ],
  "magic-hiyori": [
    {"url":"sfx/magic-voices/HIYORI/attack-1.ogg","ja":"お願い、届いて！","hira":"おねがい、とどいて！","en":"Please let it reach!","duration":1080,"event":"fire"},
    {"url":"sfx/magic-voices/HIYORI/damage-2.ogg","ja":"大丈夫です。","hira":"だいじょうぶです。","en":"I'm okay.","duration":980,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-hiyori/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":2029,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-hiyori/damage.ogg","ja":"まだ、がんばれるよ！","hira":"まだ、がんばれるよ！","en":"I can still do this!","duration":2200,"event":"damage"},
  ],
  "magic-tsubasa": [
    {"url":"sfx/magic-voices/TSUBASA/attack-3.ogg","ja":"勝負だ！","hira":"しょうぶだ！","en":"Let's do this!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/TSUBASA/damage-3.ogg","ja":"まだまだ！","hira":"まだまだ！","en":"Not done yet!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-tsubasa/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1876,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-tsubasa/damage.ogg","ja":"へこたれないよ！","hira":"へこたれないよ！","en":"I won't give in!","duration":1400,"event":"damage"},
  ],
  "magic-rei": [
    {"url":"sfx/magic-voices/REI/attack-3.ogg","ja":"逃がさない。","hira":"にがさない。","en":"You won't get away.","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/REI/damage-3.ogg","ja":"油断しただけ。","hira":"ゆだんしただけ。","en":"I only let my guard down.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-rei/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1915,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-rei/damage.ogg","ja":"この程度。","hira":"このていど。","en":"That's all?","duration":1680,"event":"damage"},
  ],
  "magic-madoka": [
    {"url":"sfx/magic-voices/MADOKA/attack-1.ogg","ja":"えっと、今です！","hira":"えっと、いまです！","en":"Um, now!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/MADOKA/damage-3.ogg","ja":"記録、続行です。","hira":"きろく、ぞっこうです。","en":"Continuing the log.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-madoka/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1329,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-madoka/damage.ogg","ja":"おっと、びっくり！","hira":"おっと、びっくり！","en":"Whoa, that startled me!","duration":2200,"event":"damage"},
  ],
  "magic-koharu": [
    {"url":"sfx/magic-voices/KOHARU/attack-2.ogg","ja":"通します。","hira":"とおします。","en":"I'm making a way through.","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/KOHARU/damage-3.ogg","ja":"風は止まりません。","hira":"かぜは とまりません。","en":"The wind won't stop.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-koharu/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":1864,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-koharu/damage.ogg","ja":"まだ平気だよ。","hira":"まだ へいきだよ。","en":"I'm still okay.","duration":2640,"event":"damage"},
  ],
  "magic-mirai": [
    {"url":"sfx/magic-voices/MIRAI/attack-1.ogg","ja":"ショータイム！","hira":"ショータイム！","en":"Showtime!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/MIRAI/damage-3.ogg","ja":"まだ幕は下ろさない！","hira":"まだ まくは おろさない！","en":"The curtain isn't coming down yet!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-mirai/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1910,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-mirai/damage.ogg","ja":"まだ決めるよ！","hira":"まだ きめるよ！","en":"I can still pull this off!","duration":1200,"event":"damage"},
  ],
  "magic-sera": [
    {"url":"sfx/magic-voices/SERA/attack-1.ogg","ja":"光よ、導いて！","hira":"ひかりよ、みちびいて！","en":"Light, show me the way!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/SERA/damage-2.ogg","ja":"希望は消えません。","hira":"きぼうは きえません。","en":"Hope won't fade.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-sera/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1910,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-sera/damage.ogg","ja":"まだ諦めません！","hira":"まだ あきらめません！","en":"I won't give up yet!","duration":1600,"event":"damage"},
  ],
  "magic-ren": [
    {"url":"sfx/magic-voices/REN/attack-3.ogg","ja":"ここで決める！","hira":"ここで きめる！","en":"I'll settle it here!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/REN/damage-2.ogg","ja":"まだ守れる！","hira":"まだ まもれる！","en":"I can still protect everyone!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-ren/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1866,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-ren/damage.ogg","ja":"まだ平気だ！","hira":"まだ へいきだ！","en":"I'm still okay!","duration":1680,"event":"damage"},
  ],
  "magic-soma": [
    {"url":"sfx/magic-voices/SOMA/attack-1.ogg","ja":"執行する。","hira":"しっこうする。","en":"Executing.","duration":1150,"event":"fire"},
    {"url":"sfx/magic-voices/SOMA/damage-3.ogg","ja":"計画を修正する。","hira":"けいかくを しゅうせいする。","en":"Adjusting the plan.","duration":1350,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-soma/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":1891,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-soma/damage.ogg","ja":"問題ない。進むぞ。","hira":"もんだいない。すすむぞ。","en":"No problem. Keep going.","duration":2200,"event":"damage"},
  ],
  "magic-minato": [
    {"url":"sfx/magic-voices/MINATO/attack-3.ogg","ja":"今なら届く！","hira":"いまなら とどく！","en":"It'll reach now!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/MINATO/damage-3.ogg","ja":"へこたれません！","hira":"へこたれません！","en":"I won't give in!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-minato/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1864,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-minato/damage.ogg","ja":"まだ行けるよ！","hira":"まだ いけるよ！","en":"I can keep going!","duration":1440,"event":"damage"},
  ],
  "magic-riku": [
    {"url":"sfx/magic-voices/RIKU/attack-3.ogg","ja":"そこ、空いてるよ。","hira":"そこ、あいてるよ。","en":"There's an opening.","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/RIKU/damage-3.ogg","ja":"まだ読み切れる。","hira":"まだ よみきれる。","en":"I can still read this.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-riku/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1878,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-riku/damage.ogg","ja":"修正しよう。","hira":"しゅうせいしよう。","en":"Let's correct course.","duration":2640,"event":"damage"},
  ],
  "magic-yamato": [
    {"url":"sfx/magic-voices/YAMATO/attack-1.ogg","ja":"食らいやがれ！","hira":"くらいやがれ！","en":"Take that!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/YAMATO/damage-2.ogg","ja":"まだ終わってねえ！","hira":"まだ おわってねえ！","en":"It isn't over yet!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-yamato/shoot.ogg","ja":"まっすぐに！","hira":"まっすぐに！","en":"Straight ahead!","duration":1871,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-yamato/damage.ogg","ja":"へっ、平気だ！","hira":"へっ、へいきだ！","en":"Heh, I'm fine!","duration":1600,"event":"damage"},
  ],
  "magic-leon": [
    {"url":"sfx/magic-voices/LEON/attack-1.ogg","ja":"見せてあげよう！","hira":"みせてあげよう！","en":"Let me show you!","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/LEON/damage-3.ogg","ja":"まだ喝采は早い！","hira":"まだ かっさいは はやい！","en":"Too soon for applause!","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-leon/shoot.ogg","ja":"狙いはここ！","hira":"ねらいは ここ！","en":"This is my mark!","duration":1981,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-leon/damage.ogg","ja":"まだ舞えるさ！","hira":"まだ まえるさ！","en":"I can still dance!","duration":1680,"event":"damage"},
  ],
  "magic-elliot": [
    {"url":"sfx/magic-voices/ELLIOT/attack-1.ogg","ja":"星門を開きます。","hira":"せいもんを ひらきます。","en":"Opening the star gate.","duration":1250,"event":"fire"},
    {"url":"sfx/magic-voices/ELLIOT/damage-2.ogg","ja":"問題ありません。","hira":"もんだいありません。","en":"No problem.","duration":1250,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-elliot/shoot.ogg","ja":"射線よし！","hira":"しゃせん よし！","en":"Clear shot!","duration":1866,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-elliot/damage.ogg","ja":"だいじょうぶです！","hira":"だいじょうぶです！","en":"I'm all right!","duration":1600,"event":"damage"},
  ],
  "magic-sakuya": [
    {"url":"sfx/magic-voices/SAKUYA/attack-3.ogg","ja":"終わらせる。","hira":"おわらせる。","en":"I'll end this.","duration":850,"event":"fire"},
    {"url":"sfx/magic-voices/SAKUYA/damage-2.ogg","ja":"この程度か。","hira":"このていどか。","en":"Is that all?","duration":1100,"event":"damage"},
    {"url":"sfx/dungeons-chronicles/magic-sakuya/shoot.ogg","ja":"そこを通す！","hira":"そこを とおす！","en":"I'll get it through there!","duration":1873,"event":"fire"},
    {"url":"sfx/go-home-dash/magic-sakuya/damage.ogg","ja":"かすり傷だ。","hira":"かすりきずだ。","en":"It's just a scratch.","duration":2200,"event":"damage"},
  ],
}
