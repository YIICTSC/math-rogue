import {OUTDOOR_THEME_IDS,OUTDOOR_THEME_NAMES} from './islandOutdoorThemeCatalog';
import {islandCatalogIndex} from './islandCatalogSearch';

export const filterIslandOutdoorProps=islandCatalogIndex(OUTDOOR_THEME_IDS,id=>OUTDOOR_THEME_NAMES[id]);
