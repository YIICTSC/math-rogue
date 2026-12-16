import type {ProtagonistModel} from '../../three/protagonistModel';
import type {HairLook} from './islandSalonData';
import {createIslandSalonHeroParts} from './islandSalonHeroParts';

export function createIslandHeroStyling(hero:ProtagonistModel){
 const salon=createIslandSalonHeroParts();
 let hasShown=false,lastGarment:string|undefined,lastHair:HairLook|undefined,lastPattern:string|undefined,applied=false;
 hero.enableIslandStyling();
 return {
  show(garment?:string,hair?:HairLook,pattern?:string){
   if(hasShown&&garment===lastGarment&&hair===lastHair&&pattern===lastPattern)return;
   const updateHair=!hasShown||hair!==lastHair;
   hasShown=true;lastGarment=garment;lastHair=hair;lastPattern=pattern;
   if(updateHair){
    applied=false;
    // Rebuild the base clothing mask before the salon decorates its retained triangles.
    hero.setIslandAppearanceDecorator(model=>{applied=salon.apply(model,hair);});
   }
   hero.setIslandGarment(garment,pattern);
  },
  get salonApplied(){return hero.ready&&applied;},
  detach(){applied=false;salon.detach();},
  dispose(){salon.dispose();},
 };
}
