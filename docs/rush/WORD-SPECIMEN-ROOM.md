# Word Specimen Room: Letter Trays / ことば標本室・ならべ札

Make several words with one reusable rack of six physical letter tiles. The
lower labels show the number of letters needed for each unfinished specimen.
Targets can be filled in any order. New valid words are accepted once; a
duplicate does not score or use ink. A submitted word returns its tiles,
whether right or wrong. Each physical tile may be included at most once,
but two identical characters on two different tiles may both be used.
Three words not on the current tray exhaust the ink. B returns the current
selection, or rotates the rack if empty. ↑ takes a tile; ↓ returns the last.
A submits. The monochrome contrast includes dashes, outlined tiles, and
cut-out stamp marks rather than relying only on color.

Eight full trays plus a pilot tray per language, with separate original
Japanese kana and English decks. Kana language changes both the LCD and
words, not just the outer labels. These are bounded classroom word lists
selected for approachable vocabulary; they are not a general-purpose
dictionary. The English decks are independently playable, not romanizations.
The narrow Arduboy reference is Term Twirl by Corruptio / Jay Chan at
a9b12b700a4dc8fb66d538e9bac3f79cd49e4290, MIT. No upstream data, dictionary,
code, visual or audio/media assets, game layout, or ROM was reused.

Integration:
- Key lab/pocket-word-specimens, puzzle/lab, chapter 8, ordinarily 18 seconds.
- Upper purpose JA: ちがう長さのことばを2つ作ろう。
- Upper purpose EN: Make two words of different lengths.
- Upper purpose kana: ちがう ながさの ことばを ふたつ つくろう。
- Pass the host Jikkuri flag as untimedTrial. For trials, true success reports
  onPlayable, onScore and onTrialEnd(true), strike failure reports only
  onTrialEnd(false); room cutoff is reflected but owned by the host.
- Short examples かさ then さかな; alternate さくら then すな. Either earns
  140. English CAT then STAR or CARE then TEA earns 180. くさか three times
  genuinely loses. Neither a duplicate nor a missing letter can produce a win.
- Full first Japanese tray なつ／みかん／なつみかん, score 240. Save
  learning-rogue:word-specimens:v1:ja becomes {open:2,best:240}; the :en key
  is independent. Real short play leaves these full-play saves untouched.
- Actual live two-letter stamped state screenshot is
  lab--pocket-word-specimens.webp (256 × 128). Add the four release files in
  public/arcade/word-specimens to the normal distribution manifests.
- Common PocketDeviceFrame, input and local SFX only; no independent BGM.
