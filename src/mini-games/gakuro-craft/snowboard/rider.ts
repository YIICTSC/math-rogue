import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Run } from './slope';

export function rider() {
  const root = new T.Group(),
    flip = new T.Group(),
    body = new T.Group();
  root.add(flip);
  flip.add(body);
  const mat = (color: number, roughness = 0.72, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const jacket = mat(0xf3420b),
    panel = mat(0xa91c0b),
    pants = mat(0x152236),
    rubber = mat(0x0d1320),
    white = mat(0xe4f3fa),
    lime = mat(0xe5ff3f),
    lens = mat(0xfd8112, 0.15, 0.45);
  const sphere = new T.SphereGeometry(1, 20, 14);
  function mesh(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    parent: T.Object3D = body,
  ) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  function puff(x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) {
    const o = mesh(sphere, m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material, r = 0.025) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  const deck = new T.Shape();
  deck.moveTo(-0.151, -0.68);
  deck.quadraticCurveTo(0, -0.99, 0.151, -0.68);
  deck.lineTo(0.151, 0.68);
  deck.quadraticCurveTo(0, 0.99, -0.151, 0.68);
  deck.closePath();
  const geo = new T.ExtrudeGeometry(deck, { depth: 0.028, bevelEnabled: false, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  const v = geo.attributes.position;
  for (let i = 0; i < v.count; i++) v.setY(i, v.getY(i) + 2.6 * Math.max(0, Math.abs(v.getZ(i)) - 0.58) ** 2);
  geo.computeVertexNormals();
  mesh(geo, mat(0xff4c09), 0, 0, 0);
  box(0, 0.03, 0, 0.286, 0.009, 1.14, rubber);
  for (const sign of [-1, 1]) {
    box(0, 0.05, sign * 0.31, 0.34, 0.06, 0.168, lime).rotation.y = sign * 0.25;
    box(0.025, 0.129, sign * 0.31, 0.32, 0.16, 0.15, rubber, 0.045).rotation.y = sign * 0.25;
    box(0.036, 0.175, sign * 0.31, 0.075, 0.085, 0.16, white).rotation.y = sign * 0.25;
  }
  const suit = new T.Group();
  body.add(suit);
  suit.position.y = 0.68;
  function part(x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material, r = 0.05) {
    const o = box(x, y, z, w, h, d, m, r);
    suit.add(o);
    return o;
  }
  part(0, 0.015, 0, 0.38, 0.22, 0.405, pants, 0.09);
  part(0, 0.29, 0, 0.395, 0.57, 0.496, jacket, 0.137);
  part(0, 0.105, 0, 0.4, 0.115, 0.492, panel, 0.05);
  part(0, 0.16, 0, 0.402, 0.03, 0.492, white, 0.01);
  part(-0.123, 0.513, 0.045, 0.32, 0.203, 0.413, panel, 0.088);
  part(-0.1, 0.53, 0.032, 0.33, 0.178, 0.43, jacket, 0.08);
  part(-0.196, 0.32, 0, 0.13, 0.38, 0.3, rubber, 0.06);
  part(-0.25, 0.326, 0, 0.088, 0.315, 0.26, pants, 0.038);
  part(-0.301, 0.34, 0, 0.02, 0.034, 0.14, lime, 0.009);
  const head = new T.Group();
  suit.add(head);
  head.position.set(0.09, 0.707, -0.052);
  head.rotation.y = 0.99;
  const helmet = mesh(sphere, white, 0, 0.04, 0, head);
  helmet.scale.set(0.158, 0.168, 0.166);
  const face = mesh(sphere, rubber, 0.03, -0.033, 0, head);
  face.scale.set(0.142, 0.144, 0.15);
  mesh(new T.CylinderGeometry(0.166, 0.164, 0.052, 28), rubber, 0, 0.046, 0, head);
  const visor = mesh(sphere, lens, 0.121, 0.024, 0, head);
  visor.scale.set(0.064, 0.079, 0.159);
  for (let i = -1; i <= 1; i++)
    mesh(new RoundedBoxGeometry(0.07, 0.012, 0.018, 1, 0.004), pants, -0.08, 0.17, i * 0.052, head).rotation.z =
      0.55;
  const limbs = [-1, 1].map((sign) => {
    const upper = puff(0, 0, 0, 0.098, 0.22, 0.103, pants),
      lower = puff(0, 0, 0, 0.092, 0.205, 0.096, pants);
    const arm = puff(0, 0, 0, 0.087, 0.2, 0.091, jacket),
      fore = puff(0, 0, 0, 0.075, 0.17, 0.081, jacket),
      glove = puff(0, 0, 0, 0.074, 0.102, 0.073, rubber);
    const patch = puff(0, 0, 0, 0.092, 0.043, 0.093, white);
    return { upper, lower, arm, fore, glove, patch, sign };
  });
  const axis = new T.Vector3(0, 1, 0);
  function limb(o: T.Mesh, a: T.Vector3, b: T.Vector3) {
    o.position.lerpVectors(a, b, 0.5);
    o.scale.y = a.distanceTo(b) * 0.64;
    o.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize());
  }
  function pose(s: Run, ground: number) {
    const turn = s.vx / Math.max(8, s.v),
      grab = s.grab > 0 ? Math.sin((s.grab / 0.42) * Math.PI) : 0;
    const bend = grab * 0.21 + (s.brake ? 0.11 : 0) + (s.air ? 0.05 : 0.014 * Math.sin(s.d * 0.52));
    const roll = s.flip ? Math.PI * 2 * (1 - s.flip / 0.79) : 0;
    root.rotation.set(
      -0.245 + ground,
      -Math.atan2(s.vx, Math.max(7, s.v * 0.82)) + 0.31 + 0.65 * turn,
      -turn * 0.31,
      'YXZ',
    );
    flip.position.y = 0.65;
    flip.rotation.set(roll, s.spin ? Math.PI * 2 * (1 - s.spin / 0.54) : 0, grab * 0.47);
    body.position.y = -0.65;
    suit.position.set(-0.065, 0.705 - bend, 0.024);
    suit.rotation.set(-0.18 - 0.34 * grab, 0.22, 0.1 - 0.32 * grab);
    for (const { upper, lower, arm, fore, glove, patch, sign: k } of limbs) {
      const hip = new T.Vector3(-0.067, 0.7 - bend, k * 0.115),
        knee = new T.Vector3(0.144 + bend * 0.42, 0.413 - bend * 0.4, k * 0.267),
        foot = new T.Vector3(-0.023, 0.156, k * 0.31);
      limb(upper, hip, knee);
      limb(lower, knee, foot);
      const shoulder = new T.Vector3(0, 1.12 - bend, k * 0.198 - 0.05);
      const elbow = new T.Vector3(-0.046, 0.926 - bend, k * (0.44 + 0.1 * Number(!!s.air)));
      const hand = new T.Vector3(
        0.1,
        0.76 - bend + turn * k * 0.23 + (s.air ? 0.28 : 0),
        k * (s.air ? 0.78 : 0.57),
      );
      if (k > 0) {
        hand.lerp(new T.Vector3(0.12, 0.09, 0.33), grab);
        elbow.y -= grab * 0.18;
      }
      limb(arm, shoulder, elbow);
      limb(fore, elbow, hand);
      glove.position.copy(hand);
      patch.position.lerpVectors(shoulder, elbow, 0.68);
      patch.quaternion.copy(arm.quaternion);
    }
  }
  return { root, pose };
}
