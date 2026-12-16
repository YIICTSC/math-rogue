import {allPostcards,type Postcard} from './endingAlbum'
// Every postcard listed here has an optimized WebP; locked cards do not load it.
export const albumArtwork:ReadonlySet<Postcard>=new Set<Postcard>(allPostcards)
