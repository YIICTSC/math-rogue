import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type Part = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;

// Only the museum specimens' untextured, opaque MeshStandardMaterial palette
// participates. Freeze each rigid piece in its own group's coordinates, not in
// world coordinates: each tail and wing retains its own live pivot and transform.
export function mergeMuseumInsectParts(
 root: T.Group,
 sourcePalette: ReadonlySet<T.Material>,
 atlasMaterial: T.MeshStandardMaterial,
 own: (geometry: T.BufferGeometry) => void,
): void {
 const visit = (group: T.Group) => {
  const parts: Part[] = [];
  for (const node of group.children) {
   if (node instanceof T.Group) visit(node);
   if (!(node instanceof T.Mesh) || Array.isArray(node.material) || !sourcePalette.has(node.material)) continue;
   const geometry = node.geometry as T.BufferGeometry;
   const position = geometry.getAttribute('position');
   const normal = geometry.getAttribute('normal');
   if (!node.visible || node.castShadow || node.receiveShadow || !node.frustumCulled ||
       node.renderOrder || node.layers.mask !== group.layers.mask ||
       !(position instanceof T.BufferAttribute) || !(normal instanceof T.BufferAttribute) ||
       position.itemSize !== 3 || normal.itemSize !== 3 || position.count !== normal.count ||
       geometry.drawRange.start !== 0 || geometry.drawRange.count < (geometry.index?.count ?? position.count) ||
       !(position.array instanceof Float32Array) || !(normal.array instanceof Float32Array) ||
       Object.keys(geometry.morphAttributes).length > 0) continue;
   node.updateMatrix();
   if (node.matrix.determinant() > 0) parts.push(node as Part);
  }
  if (parts.length < 2) return;
  const geometries = parts.map(part => {
   const source = part.geometry;
   const position = source.getAttribute('position') as T.BufferAttribute;
   const normal = source.getAttribute('normal') as T.BufferAttribute;
   const temporary = new T.BufferGeometry()
    .setAttribute('position', position.clone()).setAttribute('normal', normal.clone());
   // Preserve the indexed vertices of the rounded parts. Some custom wing
   // surfaces are non-indexed; use identity indices rather than expanding them.
   if (source.index) temporary.setIndex(source.index.clone());
   else temporary.setIndex(position.count <= 65536
    ? new T.Uint16BufferAttribute(Uint16Array.from({length:position.count},(_,i)=>i),1)
    : new T.Uint32BufferAttribute(Uint32Array.from({length:position.count},(_,i)=>i),1));
   const colors = new Float32Array(position.count * 3);
   const {r,g,b} = part.material.color; // Three stores color in working linear space.
   for(let i=0;i<colors.length;i+=3){colors[i]=r;colors[i+1]=g;colors[i+2]=b;}
   temporary.setAttribute('color',new T.BufferAttribute(colors,3));
   return temporary.applyMatrix4(part.matrix);
  });
  const merged = mergeGeometries(geometries);
  for (const geometry of geometries) geometry.dispose();
  if (!merged) return;
  merged.computeBoundingSphere();
  own(merged);
  group.remove(...parts);
  group.add(new T.Mesh(merged, atlasMaterial));
 };
 visit(root);
}
