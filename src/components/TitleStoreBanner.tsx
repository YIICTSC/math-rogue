import { useState } from 'react';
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
    const promise = languageMode === 'ENGLISH' ? 'Play without time limits' : languageMode === 'HIRAGANA' ? 'じかんせいげんなしで あそべる' : '時間制限なしで遊べる';
    const title = languageMode === 'ENGLISH' ? 'Learning Rogue' : languageMode === 'HIRAGANA' ? 'がくしゅうローグ' : '学習ローグ';

    return (
        <section className="title-store-promo start-menu-ios-launch-banner" aria-label={`${title} · ${promise}`}>
            <div className="title-store-promo__body" data-image-unavailable={imageError || undefined}>
                {imageError ? <p className="title-store-promo__fallback">{promise}</p> : (
                    <img className="title-store-promo__image" src={assetUrl('banners/learning-rogue-store-banner.webp')}
                        width={2164} height={727} alt={`${title} · ${promise}`} decoding="async" onError={() => setImageError(true)} />
                )}
                <div className="title-store-promo__links">
                    {(Object.keys(TITLE_STORE_LINKS) as StorePlatform[]).map(platform => {
                        const store = TITLE_STORE_LINKS[platform];
                        const label = languageMode === 'ENGLISH' ? `View on ${store.name}` : `${store.name}${languageMode === 'HIRAGANA' ? 'で みる' : 'で見る'}`;
                        return <a key={platform} href={store.href} target="_blank" rel="noopener noreferrer"
                            className="title-store-promo__link" aria-label={`${label} (${store.device})`}
                            data-title-store={platform} data-recommended={platform === kind || undefined}>
                            <span className="title-store-promo__label">{store.name}</span>
                        </a>;
                    })}
                </div>
            </div>
        </section>
    );
}
