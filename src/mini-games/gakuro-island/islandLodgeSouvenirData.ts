/** The lodge collection is separate from inventory and all game currencies. */
export const LODGE_POSTCARD='seaside-postcard' as const;
export type LodgeSouvenir=typeof LODGE_POSTCARD;
export function parseLodgeSouvenir(value:unknown):LodgeSouvenir|undefined{
 return value===LODGE_POSTCARD?LODGE_POSTCARD:undefined;
}
