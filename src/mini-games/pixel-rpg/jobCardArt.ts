// Only shipped job signature/mastery cards have dedicated artwork.
const illustratedJobs = new Set(["adventurer","swordsman","guardian","monk","mage","medic","archer","scout","scholar","alchemist","spellblade","spirit","chronist","tactician","cantor","beast","summoner","runes","astral","sage","phantom","skymage","drake","omni","cardmaster","seeker"]);
export function jobCardArtworkPath(techniqueId: string): string | undefined {
  const match = /^(job|master):([a-z]+)$/.exec(techniqueId);
  if (!match || !illustratedJobs.has(match[2])) return undefined;
  return `sprites/pixel-rpg/cards/pixel-rpg-${match[1]}-${match[2]}.webp`;
}
