/** Full outfits replace the authored uniform; bags, bows and other accessories layer over it. */
export const ISLAND_GARMENT_LOOKS=['festivalHappi','nordicKnit','antiqueVest','deckBib','schoolTie','mageMantle','cityRaincoat','keeperPeacoat','greenhouseSmock','tramUniform','rangerAnorak','planetariumTunic'] as const;
export type IslandGarmentLook=typeof ISLAND_GARMENT_LOOKS[number];
export const isIslandGarmentLook=(value:unknown):value is IslandGarmentLook=>
 typeof value==='string'&&(ISLAND_GARMENT_LOOKS as readonly string[]).includes(value);
