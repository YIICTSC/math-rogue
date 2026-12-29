import {assetUrl} from '../../../utils/assetPaths';
import type {ResidentRole} from './content';
import {individualResidentArt,individualResidentUrl} from './residentIndividualArt';

type Frames={file:string;feet:readonly (readonly [number,number])[];width:number};
// Same resident role IDs and portrait identity. Each direction is an
// independent ImageGen sprite, not a flipped portrait or fabricated silhouette.
export const RESIDENT_FULL_BODY:Partial<Record<ResidentRole,Frames>>={
 host:{file:'cx-000023',width:91,feet:[[54,96],[46,96],[54,94],[46,94]]},
 broker:{file:'cx-000024',width:90,feet:[[58,96],[34,96],[57,93],[38,93]]},
 smith:{file:'cx-000025',width:95,feet:[[53,94],[45,94],[54,93],[49,94]]},
 keeper:{file:'cx-000026',width:92,feet:[[51,95],[50,95],[51,94],[51,94]]},
 reader:{file:'cx-000027',width:90,feet:[[55,98],[45,98],[54,97],[46,97]]},
 grower:{file:'cx-000028',width:105,feet:[[54,90],[47,90],[52,85],[47,85]]},
};
export const fullBodyDirection=(dir:number)=>((Math.trunc(dir)%4)+4)%4;
export const fullBodyUrl=(file:string)=>assetUrl('sprites/frontier-quarter/codex/webp/codex/'+file+'.webp');
export function fullBodyFrame(role:ResidentRole,dir=0,residentId?:string){
 const individual=individualResidentArt(residentId,role);
 const source=individual??RESIDENT_FULL_BODY[role];if(!source)return;
 const direction=fullBodyDirection(dir);
 return {file:source.file,url:individual?individualResidentUrl(individual.file):fullBodyUrl(source.file),direction,foot:source.feet[direction],width:source.width,center:50,individualId:individual?.id};
}
