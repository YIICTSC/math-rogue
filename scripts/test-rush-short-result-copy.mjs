import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Narrow inventory for known result-caption leaks, not a ban on game-specific controls.
const base=new URL('../src/mini-games/after-school-rush/pocket/',import.meta.url);
const captionCases=[
  ["shadow-breeze-mail/ShadowBreezeMail.tsx","T","clear","shortClear",["届けることができました。","Delivery complete.","おてがみが とどいた。"]],
  ["shadow-breeze-mail/ShadowBreezeMail.tsx","T","lose","shortLoss",["うまくよけられませんでした。","Not enough clean dodges.","うまく よけられなかった。"]],
  ["rain-garden-relay/RainGardenRelay.tsx","copy","clear","shortClear",["両方の苗が育ちました。","Both beds are in bloom.","りょうほうの なえが そだった。"]],
  ["rain-garden-relay/RainGardenRelay.tsx","copy","over","shortLoss",["苗を育てきれませんでした。","The seedlings did not finish growing.","なえを そだてきれなかった。"]],
  ["satellite-relay/SatelliteRelay.tsx","T","clear","shortClear",["中継局に灯りがともりました。","The corridor is lit.","あかりが ともった。"]],
  ["satellite-relay/SatelliteRelay.tsx","T","loss","shortLoss",["時間切れ。","Time is up.","じかんぎれ。"]],
  ["catacomb-archive/CatacombArchive.tsx","T","clear","shortClear",["標本をすべて回収しました。","All specimens cataloged.","かせきを ぜんぶ みつけた。"]],
  ["catacomb-archive/CatacombArchive.tsx","T","lose","shortLoss",["時間切れ。","Time is up.","じかん おわり。"]],
  ["rift-glowlane/RiftGlowlane.tsx","T","clear","shortClear",["すべての光がつながりました。","All relays are connected.","ひかりが ぜんぶ つながった。"]],
  ["rift-glowlane/RiftGlowlane.tsx","T","lose","shortLoss",["時間切れ。","Time is up.","じかん おわり。"]],
  ["sirene-tide-lantern/SireneTideLantern.tsx","T","clear","shortClear",["鐘が鳴りました！","The bell is ringing!","かねが なった！"]],
  ["sirene-tide-lantern/SireneTideLantern.tsx","T","lose","shortLoss",["潜水終了。","Dive ended.","もぐり おわり。"]],
  ["trolly-fish/TrollyFishPilot.tsx","T","miss","shortLoss",["配達が終わりました。","The flight is over.","びんが おわった。"]],
  ["fast-aurora-circuit/FastAuroraCircuitPilot.tsx","T","miss","shortLoss",["コースを完走できませんでした。","Circuit ended.","ゴールに つかなかった。"]],
  ["mystic-balloon-canopy-lab/MysticBalloonCanopyPilot.tsx","T","miss","shortLoss",["飛行を終えました。","The flight has ended.","ひこうが おわった。"]],
  ["pixelportal/PixelPortalPilot.tsx","T","miss","shortLoss",["底に落ちました。","You fell into the trench.","したに おちた。"]],
  ["jelliboi/JelliBoiPilot.tsx","T","miss","shortLoss",["体に魚がぶつかりました。","A fish bumped your bell.","からだに さかなが あたった。"]],
  ["ardubuggy/ArduBuggyPilot.tsx","T","miss","shortLoss",["探査を終了しました。","Survey ended.","たんさを おわった。"]],
  ["microtd-garden-lab/MicroTdGardenLab.tsx","S","lost","shortLost",["守り切れませんでした。","The garden was flooded.","まもれなかった。"]],
  ["tackle-box/TackleBoxPilot.tsx","T","caught","shortCaught",["魚が釣れました！","Fish caught!","さかなが つれた！"]],
  ["tackle-box/TackleBoxPilot.tsx","T","escaped","shortEscaped",["魚が逃げました。","The fish escaped.","さかなが にげた。"]],
];
const lcdCases=[
  ["rain-garden-relay/RainGardenRelay.tsx","cfg.languageMode!=='ENGLISH',trial)"],
  ["rain-garden-relay/rainVisual.ts","if(!trial){txt('A',28,39"],
  ["rift-glowlane/RiftGlowlane.tsx","m.languageMode!=='ENGLISH',clock,trial)"],
  ["rift-glowlane/glowVisual.ts","if(!paused&&!trial){ascii('A'"],
  ["sirene-tide-lantern/SireneTideLantern.tsx","m.languageMode!=='ENGLISH',clock,trial)"],
  ["sirene-tide-lantern/tideVisual.ts","if(!paused&&!trial){txt('A'"],
  ["mystic-balloon-canopy-lab/MysticBalloonCanopyPilot.tsx","m.languageMode!=='ENGLISH',trial)"],
  ["mystic-balloon-canopy-lab/canopyVisual.ts","if(!trial)mid(wordset.retry"],
  ["mystic-balloon-canopy-lab/canopyVisual.ts","if(!trial)mid(wordset.next"],
  ["octet-night/octetVisual.ts","if(s.phase===P.Clear&&!s.trial){ascii('A'"],
  ["logix/LogixPilot.tsx","st.languageMode!=='ENGLISH',trial)"],
  ["logix/logixVisual.ts","if(!s.complete||!trial){const a=s.complete?L('next'):'B'"],
];
const checked=new Set();
const noActionHint=/(?:[AB]\s*(?:で|か|を|to\b|continues|tries|selects|returns|opens|retries)|\b(?:press|retry|next course|for the next)\b|もういちど|さいちょうせん)/iu;
for(const [file,dict,full,short,expected] of captionCases){
  const source=readFileSync(new URL(file,base),'utf8');
  assert(source.includes('(trial?'+dict+'.'+short+':'+dict+'.'+full+')'),file+' short and full result paths stay distinct');
  const literals=source.match(new RegExp('^\\s*'+short+':(\\[[^\\n]+\\]),','m'));
  assert(literals,file+' has a status-only caption in the source');
  assert.deepEqual(JSON.parse(literals[1]),expected,file+' preserves Japanese, English and kana outcome wording');
  assert(expected.every(s=>!noActionHint.test(s)),file+' does not instruct the host-controlled player to use A/B');
  const fullLine=source.split('\n').find(line=>line.trimStart().startsWith(full+':['));
  assert(fullLine&&noActionHint.test(fullLine),file+' retains the original functional full-mode action hint');
  checked.add(file);
}
for(const [file,guard] of lcdCases){
  const source=readFileSync(new URL(file,base),'utf8');
  assert(source.includes(guard),file+' guards the terminal LCD action prompt without changing full-mode input');
}
assert.equal(checked.size,14);
assert.equal(captionCases.length,21);
console.log('PASS shipped Rush result copy for 14 figcaptions and six LCD guard paths');
