// Exact release bundle: Actions 49828263218 / artifact 17017549135.
// The values are decoded OGG lengths plus 140ms; no other asset gets a new floor.
const STANDARD_APPROVED_DURATION_FLOORS: Readonly<Record<string, number>> = Object.freeze({
    'high-school/hs_00/skill': 2870,
    'high-school/hs_01/defeat': 3350,
    'high-school/hs_03/attack': 2870,
    'high-school/hs_07/defense': 3030,
    'high-school/hs_08/attack': 2870,
    'high-school/hs_14/attack': 2870,
    'high-school/hs_17/defense': 2870,
    'high-school/hs_24/attack': 2870,
    'high-school/hs_36/damage': 3030,
    'high-school/hs_36/skill': 2870,
    'high-school/hs_37/defense': 3190,
    'high-school/hs_52/defense': 3030,
    'magic/mg_03/attack': 2870,
    // Five re-recorded clips exceed the 2.6s default; leave headroom for full playback.
    'magic/mg_13/damage': 2860,
    'magic/mg_13/defeat': 3400,
    'magic/mg_13/skill': 2790,
    'magic/mg_19/damage': 3110,
    'magic/mg_19/defeat': 3090,
});

export function getHumanoidEnemyVoiceDurationMs(
    profile: { theme: string; id: string; voiceSet?: 'standard' | 'vacation' },
    safeAction: string,
    maxDurationMs: number,
): number {
    if (profile.voiceSet === 'vacation') return Math.max(maxDurationMs, 7500);
    const floor = STANDARD_APPROVED_DURATION_FLOORS[`${profile.theme}/${profile.id}/${safeAction}`] ?? 0;
    return floor ? Math.max(maxDurationMs, floor) : maxDurationMs;
}
