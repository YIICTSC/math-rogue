export const sourceAssetDirectories = [
  'sprites/high-school/sheets',
  'sprites/magic/generated-sources',
  'sprites/magic/sheets',
  'sprites/magic/cards/male-sheets',
  'sprites/magic/cards/sheets',
  'sprites/magic/events/character-sheets',
  'sprites/magic/events/friendship-male-sheets',
  'sprites/magic/events/romance-sheets',
  'sprites/magic/events/romance/generated-sheets',
  'sprites/magic/events/romance-review',
  'sprites/magic/events/double-romance/review',
  'sprites/magic/events/sheets',
  'sprites/magic/references',
];

export const sourceAssetFiles = [
  // Frontier rooms/decks/yards share procedural QuarterMaterials now. The original
  // sheet stays in the source tree, and stale generated copies stay out of runtime packs.
  'sprites/frontier-quarter/buildkit.png',
  'sprites/frontier-quarter/codex/webp/buildkit.webp',
  // The hen actor uses its generated, pixel-exact WebP; keep only the source in Git.
  'sprites/frontier-quarter/codex/cx-000007.png',
  'sprites/frontier-quarter/codex/cx-000008.png',
  'sprites/frontier-quarter/codex/cx-000009.png',
  'sprites/frontier-quarter/codex/cx-000010.png',
  'sprites/frontier-quarter/codex/cx-000011.png',
  'sprites/frontier-quarter/codex/cx-000012.png',
  'sprites/frontier-quarter/codex/cx-000013.png',
  'sprites/frontier-quarter/codex/cx-000014.png',
  'sprites/frontier-quarter/codex/cx-000015.png',
  'sprites/frontier-quarter/codex/cx-000016.png',
  'sprites/frontier-quarter/codex/cx-000017.png',
  'sprites/frontier-quarter/codex/cx-000018.png',
  'sprites/frontier-quarter/codex/cx-000019.png',
  'sprites/frontier-quarter/codex/cx-000020.png',
  'sprites/frontier-quarter/codex/cx-000021.png',
  'sprites/frontier-quarter/codex/cx-000022.png',
  'sprites/frontier-quarter/codex/cx-000023.png',
  'sprites/frontier-quarter/codex/cx-000024.png',
  'sprites/frontier-quarter/codex/cx-000025.png',
  'sprites/frontier-quarter/codex/cx-000026.png',
  'sprites/frontier-quarter/codex/cx-000027.png',
  'sprites/frontier-quarter/codex/cx-000028.png',
  'sprites/furai-sfc-v2-armor1-source.webp',
  'sprites/furai-sfc-v2-armor2-source.webp',
  'sprites/furai-sfc-v2-effects-source.webp',
  'sprites/furai-sfc-v2-enemy-source.webp',
  'sprites/furai-sfc-v2-hero-source.webp',
  'sprites/furai-sfc-v2-items1-source.webp',
  'sprites/furai-sfc-v2-items2-source.webp',
  'sprites/furai-sfc-v2-weapons1-source.webp',
  'sprites/furai-sfc-v2-weapons2-source.webp',
  'sprites/learning-rogue-logo-emblem-source.webp',
  'sprites/magic/magic-heroines-cutout-preview.webp',
  'sprites/magic/magic-humanoids-preview.webp',
  'sprites/magic/magic-monsters-preview.webp',
  'sprites/magic/title-background-preview.webp',
  'sprites/magic/effects/transformation-sheet-source.webp',
];

export const isSourceAsset = (relativePath) =>
  sourceAssetFiles.includes(relativePath)
  || sourceAssetDirectories.some(directory => relativePath === directory || relativePath.startsWith(`${directory}/`));
