import { useId, useRef, useState, type CSSProperties } from 'react';
import { assetUrl } from '../../utils/assetPaths';
import type { Localize } from './art';
import { POCKET_ORIGINS } from './pocket/genreCatalog';
import type { LicensedPocketKey } from './pocket/licensedEntries';
import { getRushGameplayThumb, selectRushGameplayThumbs } from './pocket/gameplayThumbs';
import './rush-title.css';

const art = 'sprites/after-school-rush/arduboy-title-';
const nativeTitleIds=Object.keys(POCKET_ORIGINS);
const sourceNotices = 'https://github.com/YIICTSC/math-rogue/tree/main/public/arcade';

function GameTitleStrip({ ids, direction }: {ids: readonly string[];direction:'left'|'right';}) {
  if(!ids.length)return null;
  const pages=Array.from({length:Math.ceil(ids.length/4)},(_,index)=>ids.slice(index*4,index*4+4));
  const reelStyle={'--rush-reel-pages':pages.length} as CSSProperties;
  return <div className="asr-title-strip" data-scroll-direction={direction} data-rush-reel-pages={pages.length} style={reelStyle} aria-hidden="true">
    <div className="asr-title-strip-track">
      <div className="asr-title-strip-reel">
        {pages.map((page,index)=><div className="asr-title-strip-page" key={index}>
          {page.map(id=>{
            const src=getRushGameplayThumb(id);
            return src?<figure key={id} data-rush-title-shot={id}>
              <img src={src} alt="" decoding="async" loading="lazy" width={256} height={128}/>
              <figcaption>{POCKET_ORIGINS[id as LicensedPocketKey].title}</figcaption>
            </figure>:null;
          })}
        </div>)}
      </div>
    </div>
  </div>;
}
export function RushTitle({ l, title, onStart, onLibrary }: {
  l: Localize;
  title: string;
  onStart: () => void;
  onLibrary: () => void;
}) {
  const [selection]=useState(()=>selectRushGameplayThumbs(nativeTitleIds,32));
  const upper=selection.slice(0,16),lower=selection.slice(16,32);
  const about = useRef<HTMLDialogElement>(null);
  const aboutTrigger = useRef<HTMLButtonElement>(null);
  const aboutLabelId = useId();
  const aboutLabel = l('Arduboyとは', 'About Arduboy', 'Arduboyとは');

  return (
    <section className="asr-rush-home">
      <GameTitleStrip ids={upper} direction="left" />
      <div className="asr-rush-illustration">
        <picture>
          <source media="(orientation: portrait)" srcSet={assetUrl(art + 'portrait.webp')} />
          <img src={assetUrl(art + 'landscape.webp')} alt="" fetchPriority="high" />
        </picture>
        <h1 className="asr-rush-wordmark" aria-label={title}>
          <span>{l('ミニゲーム', 'MINI-GAME', 'みにげーむ')}</span>
          <span>{l('ラッシュ', 'RUSH', 'らっしゅ')}</span>
        </h1>
      </div>
      <div className="asr-rush-sidebar">
        <div className="asr-rush-menu">
          <button type="button" className="asr-rush-start" data-asr-open-start data-gamepad-initial-choice onClick={onStart}>
            {l('スタート', 'Start', 'スタート')}
          </button>
          <button type="button" onClick={onLibrary}>{l('図鑑', 'Game Library', 'ずかん')}</button>
          <button type="button" ref={aboutTrigger} aria-haspopup="dialog" onClick={() => about.current?.showModal()}>
            {aboutLabel}
          </button>
        </div>
        <footer className="asr-rush-credit">
          {l('Arduboyの原作者のみなさまに敬意を。各作品のライセンスに従い、学習ローグ向けに移植・アレンジしています。', 'With respect to the original Arduboy creators. Each game is ported and adapted for Learning Rogue under its own license.', 'Arduboyの げんさくしゃの みなさまに けいいを。さくひんごとの ライセンスに したがい、がくしゅうローグむけに いしょく・アレンジしています。')}
        </footer>
      </div>
      <GameTitleStrip ids={lower} direction="right" />
      <div className="asr-rush-scroll-end" aria-hidden="true" />
      <dialog ref={about} className="asr-rush-about" aria-labelledby={aboutLabelId}
        data-gamepad-modal data-gamepad-initial-scope="rush-about" onClose={() => aboutTrigger.current?.focus()}>
        <div className="asr-rush-about-content">
          <h2 id={aboutLabelId}>{aboutLabel}</h2>
          <p>{l('Arduboyは、モノクロの有機EL画面で遊べるカードサイズの携帯ゲーム機です。方向キーと2つのボタンで、コミュニティが制作・公開したさまざまなゲームを楽しめます。', 'Arduboy is a credit-card-sized handheld with a monochrome OLED screen. Its directional pad and two buttons let you play games made and shared by the community.', 'Arduboyは、しろくろの ゆうきELがめんで あそべる カードサイズの ゲームきです。ほうこうキーと ふたつの ボタンで、みんなが つくって こうかいした ゲームを たのしめます。')}</p>
          <p>{l('ラッシュで出会った作品は、図鑑から全編を遊べます。原作者は図鑑、原作ソースとライセンスは各作品の配布資料で確認できます。', 'Play the full versions of games you encounter in Rush from the Game Library. Find the original creators in the library and each game’s source and license in its distribution notices.', 'ラッシュで であった さくひんは、ずかんから ぜんぺんを あそべます。げんさくしゃは ずかん、げんさくの ソースと ライセンスは さくひんごとの はいふしりょうで かくにんできます。')}</p>
          <nav aria-label={l('関連リンク', 'Related links', 'かんれんリンク')}>
            <a href="https://www.arduboy.com/" target="_blank" rel="noopener noreferrer">{l('Arduboy公式サイト', 'Official Arduboy site', 'Arduboyこうしきサイト')}</a>
            <a href="https://community.arduboy.com/" target="_blank" rel="noopener noreferrer">{l('Arduboyコミュニティ', 'Arduboy community', 'Arduboyコミュニティ')}</a>
            <a href={sourceNotices} target="_blank" rel="noopener noreferrer">{l('作品別の出典・ライセンス', 'Game sources and licenses', 'さくひんごとの しゅってん・ライセンス')}</a>
          </nav>
          <form method="dialog">
            <button type="submit" data-gamepad-back data-gamepad-initial-choice autoFocus>{l('閉じる', 'Close', 'とじる')}</button>
          </form>
        </div>
      </dialog>
    </section>
  );
}
