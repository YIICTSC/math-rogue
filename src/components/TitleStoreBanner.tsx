import { useId, useRef, useState } from 'react';
import { assetUrl } from '../utils/assetPaths';
import './titleStoreBanner.css';
import type { LanguageMode } from '../types';

export type StorePlatform = 'ios' | 'android' | 'steam';

type BrowserDevice = {
    userAgent?: string;
    platform?: string;
    maxTouchPoints?: number;
    userAgentData?: { platform?: string; mobile?: boolean };
};

export const TITLE_STORE_LINKS = {
    ios: { href: 'https://apps.apple.com/jp/app/id6793312973', name: 'App Store', device: 'iPhone / iPad', color: '#a5f3fc' },
    android: { href: 'https://play.google.com/store/apps/details?id=jp.yusukeishige.learningrogue&hl=ja&gl=JP', name: 'Google Play', device: 'Android', color: '#a7f3d0' },
    steam: { href: 'https://store.steampowered.com/app/5013100/LEARNING_ROGUE/', name: 'Steam', device: 'PC', color: '#c4b5fd' },
} as const;

export function detectTitleStore(device?: BrowserDevice): StorePlatform | null {
    if (!device) return null;
    const ua = device.userAgent ?? '';
    const platform = device.userAgentData?.platform || device.platform || '';
    if (/iPhone|iPad|iPod|^iOS$/i.test(platform) || /iPhone|iPad|iPod/i.test(ua)) return 'ios';
    // iPad Safari can request a desktop website and report MacIntel/Macintosh.
    if ((device.maxTouchPoints ?? 0) > 1 && (/^Mac/i.test(platform) || /Macintosh/i.test(ua))) return 'ios';
    if (/Android/i.test(ua) || /^Android$/i.test(platform)) return 'android';
    if (device.userAgentData?.mobile || /Mobile|Windows Phone|BB10|BlackBerry/i.test(ua)) return null;
    if (/Win|Mac|Linux|CrOS|Chrome OS/i.test(platform) || /Windows|Macintosh|Linux|CrOS/i.test(ua)) return 'steam';
    return null;
}

export default function TitleStoreBanner({ languageMode }: { languageMode: LanguageMode }) {
    const kind = detectTitleStore(typeof navigator === 'undefined' ? undefined : navigator);
    const [imageError, setImageError] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const headingId = useId();
    const message = (ja: string, en: string, hi: string) => languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hi : ja;
    const tagline = message('時間制限なしで遊べる', 'Play without time limits', 'じかんせいげんなしで あそべる');
    const title = message('学習ローグ', 'Learning Rogue', 'がくしゅうローグ');
    const choose = message('ストアを選ぶ', 'Choose a store', 'ストアを えらぶ');
    const links = () => (Object.keys(TITLE_STORE_LINKS) as StorePlatform[]).map(platform => {
        const store = TITLE_STORE_LINKS[platform];
        const label = message(`${store.name}で見る`, `View on ${store.name}`, `${store.name}で みる`);
        return <a key={platform} href={store.href} target="_blank" rel="noopener noreferrer"
            className="title-store-promo__link" aria-label={`${label} (${store.device})`}
            data-title-store={platform} data-recommended={platform === kind || undefined}
            onClick={() => dialog.current?.close()}>
            <span>{store.name}</span>
        </a>;
    });

    return (
        <section className="title-store-promo start-menu-ios-launch-banner mt-2 block w-full overflow-hidden rounded border-2 border-cyan-200/80 bg-slate-950/80 p-1 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
            aria-label={`${title} · ${tagline}`}>
            <div className="title-store-promo__body" data-image-unavailable={imageError || undefined}>
                {imageError ? <p className="title-store-promo__fallback">{tagline}</p> : (
                    <img className="title-store-promo__image block h-auto w-full object-cover" src={assetUrl('banners/learning-rogue-store-banner.webp')}
                        width={2164} height={727} alt={`${title} · ${tagline}`} draggable={false} decoding="async" onError={() => setImageError(true)} />
                )}
                {kind ? (
                    <a className="title-store-promo__open" href={TITLE_STORE_LINKS[kind].href} target="_blank" rel="noopener noreferrer"
                        data-title-store={kind} aria-label={message(`${TITLE_STORE_LINKS[kind].name}で見る`, `View on ${TITLE_STORE_LINKS[kind].name}`, `${TITLE_STORE_LINKS[kind].name}で みる`)} />
                ) : (
                    <button type="button" className="title-store-promo__open" aria-label={choose} aria-haspopup="dialog"
                        onClick={() => dialog.current?.showModal()} />
                )}
            </div>
            <dialog ref={dialog} className="title-store-promo__dialog" aria-labelledby={headingId}>
                <h2 id={headingId}>{choose}</h2>
                <div className="title-store-promo__choices">{links()}</div>
                <button type="button" onClick={() => dialog.current?.close()}>{message('閉じる', 'Close', 'とじる')}</button>
            </dialog>
        </section>
    );
}
