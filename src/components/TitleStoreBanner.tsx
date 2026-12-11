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
    if (!kind) return null;
    const store = TITLE_STORE_LINKS[kind];
    const label = languageMode === 'ENGLISH' ? `View on ${store.name}` : `${store.name}${languageMode === 'HIRAGANA' ? 'で みる' : 'で見る'}`;
    const title = languageMode === 'ENGLISH' ? 'Learning Rogue' : languageMode === 'HIRAGANA' ? 'がくしゅうローグ' : '学習ローグ';

    return (
        <a
            href={store.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${title} · ${label} (${store.device})`}
            data-title-store={kind}
            className="start-menu-ios-launch-banner mt-2 block w-full overflow-hidden rounded border-2 border-cyan-200/80 bg-slate-950/80 p-1 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-transform hover:scale-[1.015] hover:border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-300"
        >
            <span className="flex h-full min-h-10 items-center gap-2 rounded px-2 py-1 text-left leading-tight sm:gap-3 sm:px-3"
                style={{ background: `linear-gradient(110deg, ${store.color}30, #0f172a 72%)` }}>
                <svg aria-hidden="true" focusable="false" viewBox="0 0 64 44" className="h-8 w-12 shrink-0 sm:h-9 sm:w-14"
                    fill="none" stroke={store.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 8v6M7 11h6m43 18v6m-3-3h6" opacity=".6" />
                    {kind === 'ios' && <>
                        <rect x="22" y="4" width="21" height="36" rx="5" fill="#0f172a" />
                        <path d="M29 8h7m-7 27h7m-9-14 4 4 7-8" />
                    </>}
                    {kind === 'android' && <>
                        <rect x="20" y="4" width="25" height="36" rx="4" fill="#0f172a" />
                        <path d="M25 27h15v-6a7.5 7.5 0 0 0-15 0Zm3-13-2-3m11 3 2-3m-9 10h.01m5 0h.01m-5 14h5" />
                    </>}
                    {kind === 'steam' && <>
                        <rect x="13" y="6" width="38" height="25" rx="3" fill="#0f172a" />
                        <path d="M13 26h38m-19 5v6m-9 0h18m-15-16h7m-3.5-3.5v7m9-4h.01m4-3h.01" />
                    </>}
                </svg>
                <span className="min-w-0 text-white">
                    <span className="block text-[10px] font-medium sm:text-xs" style={{ color: store.color }}>{title} · {store.device}</span>
                    <span className="block text-xs font-bold sm:text-sm">{label}</span>
                </span>
                <span aria-hidden="true" className="ml-auto shrink-0 font-bold" style={{ color: store.color }}>↗</span>
            </span>
        </a>
    );
}
