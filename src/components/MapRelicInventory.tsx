import React, { useEffect, useId, useRef } from 'react';
import { Gem, X } from 'lucide-react';
import type { LanguageMode, Player } from '../types';
import { trans } from '../utils/textUtils';
import { getCraneLegacyBattleBonuses, getCraneRelicText } from '../mini-games/crane-game/craneRelics';
import { RelicIcon } from './ItemIcon';

type Props = { player: Player; languageMode: LanguageMode; onClose: () => void };
const copy = (mode: LanguageMode, ja: string, hira: string, en: string) =>
    mode === 'ENGLISH' ? en : mode === 'HIRAGANA' ? hira : ja;

export default function MapRelicInventory({ player, languageMode, onClose }: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    const legacy = getCraneLegacyBattleBonuses(player);
    const label = copy(languageMode, '所持レリック', 'しょじ レリック', 'Owned Relics');
    const close = copy(languageMode, '閉じる', 'とじる', 'Close');
    const legacyEffects = [
        legacy.strength > 0 ? copy(languageMode, `戦闘開始時の筋力 +${legacy.strength}`, `せんとう かいしじの きんりょく +${legacy.strength}`, `Opening Strength +${legacy.strength}`) : '',
        legacy.block > 0 ? copy(languageMode, `戦闘開始時のブロック +${legacy.block}`, `せんとう かいしじの ブロック +${legacy.block}`, `Opening Block +${legacy.block}`) : '',
        legacy.draw > 0 ? copy(languageMode, `戦闘開始時のドロー +${legacy.draw}`, `せんとう かいしじの ドロー +${legacy.draw}`, `Opening Draw +${legacy.draw}`) : '',
    ].filter(Boolean);
    const dismiss = () => {
        // Drop the native modal's inert state before focusing the map trigger.
        if (dialogRef.current?.open) dialogRef.current.close();
        onClose();
    };
    useEffect(() => {
        const node = dialogRef.current;
        if (!node) return;
        if (!node.open) node.showModal();
        node.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
        return () => { if (node.open) node.close(); };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-modal="true"
            data-map-relic-inventory
            data-gamepad-modal
            data-gamepad-navigation-root
            onCancel={event => { event.preventDefault(); dismiss(); }}
            className="m-auto w-[min(94vw,44rem)] max-h-[min(88dvh,36rem)] overflow-auto rounded-xl border-2 border-amber-500/65 bg-slate-950 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/85"
        >
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-amber-500/25 bg-slate-900 px-4 py-2 sm:px-6">
                <h2 id={titleId} className="flex items-center gap-2 text-lg font-black text-amber-200">
                    <Gem size={21} aria-hidden="true" /> {label}
                    <span className="rounded bg-amber-900/55 px-2 text-sm tabular-nums">{player.relics.length}</span>
                </h2>
                <button type="button" aria-label={close} title={close} data-gamepad-initial-choice onClick={dismiss}
                    className="grid min-h-11 min-w-11 place-items-center rounded border border-slate-600 text-slate-100 transition-colors hover:border-amber-300 focus-visible:outline-2 focus-visible:outline-amber-200">
                    <X size={20} aria-hidden="true" />
                </button>
            </header>
            <div className="px-3 py-3 sm:px-5">
                {!player.relics.length && legacyEffects.length === 0 && (
                    <p className="px-2 py-6 text-center text-sm text-slate-300">{copy(languageMode, 'まだレリックを持っていません。', 'まだ レリックを もっていません。', 'You do not have any relics yet.')}</p>
                )}
                <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
                    {player.relics.map(relic => {
                        const crane = getCraneRelicText(relic.id, languageMode);
                        const name = crane?.name ?? trans(relic.name, languageMode);
                        const description = crane?.description ?? trans(relic.description, languageMode);
                        return <li key={relic.id} data-owned-relic-id={relic.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 p-2.5">
                            <div className="h-12 w-12 shrink-0 rounded border border-amber-500/30 bg-slate-950 p-1">
                                <RelicIcon id={relic.id} alt="" />
                            </div>
                            <div className="min-w-0 text-left [overflow-wrap:anywhere]">
                                {crane && <p className="text-[10px] font-bold uppercase leading-tight text-cyan-300">{copy(languageMode, 'クレーン景品', 'クレーン けいひん', 'Crane prize')}</p>}
                                <strong className="block text-sm text-amber-100">{name}</strong>
                                <p className="text-xs leading-relaxed text-slate-200">{description}</p>
                            </div>
                        </li>;
                    })}
                </ul>
                {legacyEffects.length > 0 && (
                    <section data-crane-legacy-bonuses className="mt-2 rounded-lg border border-slate-700 bg-slate-900 p-3 text-left">
                        <h3 className="text-xs font-bold text-amber-200">{copy(languageMode, '以前のクレーン景品から引き継いだ効果', 'まえの クレーンけいひんから ひきついだ こうか', 'Legacy crane bonuses')}</h3>
                        <p className="mt-1 text-xs text-slate-200">{legacyEffects.join(' ／ ')}</p>
                    </section>
                )}
            </div>
        </dialog>
    );
}
