import {LOOK_IDS,LOOKS} from './islandClothesData';
import {ISLAND_CATALOG_QUERY_LIMIT,islandCatalogIndex} from './islandCatalogSearch';

export const CLOTHES_QUERY_LIMIT=ISLAND_CATALOG_QUERY_LIMIT;
/** Browse in the original shop order without changing the active fitting. */
export const filterIslandClothes=islandCatalogIndex(LOOK_IDS,id=>LOOKS[id].names);
