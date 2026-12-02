import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pathPattern,patternBase,type PatternPathStyle} from './islandPathPatterns';

function tint(geo:T.BufferGeometry,hex:string){
 const c=new T.Color(hex),rgb=new Float32Array(geo.getAttribute('position').count*3);
 for(let i=0;i<rgb.length;i+=3){rgb[i]=c.r;rgb[i+1]=c.g;rgb[i+2]=c.b;}
 geo.setAttribute('color',new T.BufferAttribute(rgb,3));
 return geo;
}
export function createPathPatternGeometry(style:PatternPathStyle,low:boolean){
 const base=tint(new T.BoxGeometry(.90,.024,.90).translate(0,.017,0),patternBase[style]);
 if(low)return base;
 const parts=[base];
 for(const {points,color} of pathPattern[style]){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
  // Indexed so it can be merged with the existing plate layout. Facing +Y
  // and only a shallow offset so the paint and cursor never Z-fight.
  const surface=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,style==='brick'?.0395:.032,0);
  parts.push(tint(surface,color));
 }
 const merged=mergeGeometries(parts);
 if(!merged){for(const part of parts.slice(1))part.dispose();return base;}
 for(const part of parts)part.dispose();
 return merged;
}
