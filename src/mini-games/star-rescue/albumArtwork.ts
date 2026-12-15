import type {Postcard} from './endingAlbum'
// Only shipped artwork is listed here. Other earned cards use existing art;
// the browser never probes missing images or reads an image path from a save.
export const albumArtwork:ReadonlySet<Postcard>=new Set<Postcard>([])
