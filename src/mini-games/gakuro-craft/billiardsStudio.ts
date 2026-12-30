import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SportsSceneProps, Pull } from './SportsScene3D';

const R = 0.018,
  opening = 0.065,
  up = new T.Vector3(0, 1, 0);
const palette = [
  '#fff9ed',
  '#ffba00',
  '#0943b6',
  '#d41616',
  '#66219a',
  '#f96a06',
  '#087451',
  '#841929',
  '#0d0d12',
];
const pockets = [-1, 0, 1].flatMap((x) => [-0.5, 0.5].map((z) => ({ x, z })));

export function billiardsStudio(scene: T.Scene) {
  const camera = new T.PerspectiveCamera(33, 1, 0.008, 25);
  const maps: T.Texture[] = [];
  function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    maps.push(map);
    return map;
  }
  // Bright overhead panels and warm wall lights reflected in the lacquer and resin.
  const studio = paint(512, 256, (c) => {
    c.scale(0.5, 0.5);
    c.fillStyle = '#17202a';
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = '#115044';
    c.fillRect(0, 263, 1024, 249);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#fffefa';
      c.fillRect(i * 256 + 42, 63, 170, 26);
      c.fillStyle = '#f8bf72';
      c.fillRect(i * 256 + 60, 205, 14, 42);
    }
  });
  studio.mapping = T.EquirectangularReflectionMapping;
  scene.environment = studio;
  scene.environmentIntensity = 0.58;
  let seed = 83;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const wood = paint(1024, 128, (c) => {
    c.fillStyle = '#68351e';
    c.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 1600; i++) {
      const y = random() * 128;
      c.strokeStyle = random() > 0.54 ? '#1e080626' : '#ee9d501b';
      c.lineWidth = random() * 1.5;
      c.beginPath();
      for (let x = 0; x <= 1024; x += 8) c.lineTo(x, y + Math.sin(x * 0.012 + y * 0.08) * 3 + random() * 0.6);
      c.stroke();
    }
  });
  const falloff = Array.from({ length: 513 }, (_, d) => 1 - 0.52 * Math.exp((-d * 60) / 1024));
  const nap = paint(2048, 1024, (c) => {
    const data = c.createImageData(2048, 1024);
    for (let i = 0; i < data.data.length; i += 4) {
      const x = Math.abs(((i / 4) % 2048) / 1024 - 1),
        z = Math.abs(Math.floor(i / 8192) / 1024 - 0.5);
      const edge = Math.min(1 - x, 0.5 - z);
      const light = (1.24 - 0.38 * x * x - 1.12 * z * z) * falloff[edge * 1024];
      const n = random() * 64 - 32;
      data.data[i] = (15 + n * 0.35) * light;
      data.data[i + 1] = (115 + n) * light;
      data.data[i + 2] = (105 + n) * light;
      data.data[i + 3] = 255;
    }
    c.putImageData(data, 0, 0);
  });
  nap.repeat.set(0.5, 1);
  nap.offset.set(0.5, 0.5);
  nap.wrapS = nap.wrapT = T.ClampToEdgeWrapping;
  const mat = (color: string, roughness = 0.5, metalness = 0, map?: T.Texture) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map: map ?? null });
  const walnut = mat('#ffffff', 0.29, 0, wood),
    gold = mat('#f5c779', 0.28, 0.78),
    leather = mat('#231c19', 0.64);
  const cloth = mat('#ffffff', 0.98, 0, nap),
    rubber = mat('#11675d', 0.9),
    ivory = mat('#fff3d1', 0.3);
  function add(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent: T.Object3D = scene) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const box = (w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, r = 0.004) =>
    add(new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z);
  // A single distant wall keeps the low camera enclosed without extra light passes.
  const wall = paint(1024, 512, (c) => {
    c.fillStyle = '#142023';
    c.fillRect(0, 0, 1024, 512);
    c.fillStyle = '#261914';
    c.fillRect(0, 315, 1024, 197);
    for (let x = 0; x < 1024; x += 128) {
      c.strokeStyle = '#100e0c';
      c.lineWidth = 6;
      c.strokeRect(x + 12, 343, 104, 146);
      c.strokeStyle = '#493225';
      c.lineWidth = 3;
      c.strokeRect(x + 16, 347, 96, 138);
      c.fillStyle = '#121a1c';
      c.fillRect(x, 0, 3, 315);
    }
    c.fillStyle = '#100d0b';
    c.fillRect(0, 311, 1024, 20);
    c.fillStyle = '#795335';
    c.fillRect(0, 313, 1024, 4);
    for (const x of [256, 768]) {
      const glow = c.createRadialGradient(x, 207, 3, x, 207, 190);
      glow.addColorStop(0, '#ffcf85cc');
      glow.addColorStop(0.24, '#f69e4a66');
      glow.addColorStop(1, '#f0974500');
      c.fillStyle = glow;
      c.fillRect(x - 190, 17, 380, 380);
      c.shadowColor = '#ffb65c';
      c.shadowBlur = 24;
      c.fillStyle = '#ffdfa0';
      c.fillRect(x - 8, 179, 16, 55);
      c.shadowBlur = 0;
      c.fillStyle = '#382217';
      c.fillRect(x - 12, 174, 24, 6);
      c.fillRect(x - 12, 233, 24, 6);
    }
  });
  wall.repeat.x = 4;
  const room = add(
    new T.CylinderGeometry(3.25, 3.25, 2.6, 64, 1, true),
    new T.MeshBasicMaterial({ map: wall, side: T.BackSide }),
    0,
    0.605,
  );
  room.rotation.y = Math.PI / 4;

  const floor = paint(512, 512, (c) => {
    for (let y = 0; y < 512; y += 64)
      for (let x = -128; x < 512; x += 256) {
        c.fillStyle = ['#251e1c', '#302523', '#241d1c', '#302625'][Math.floor(random() * 4)];
        const left = x + (y % 128 ? 128 : 0);
        c.fillRect(left, y, 255, 63);
        for (let i = 0; i < 150; i++) {
          c.fillStyle = '#10070725';
          c.fillRect(left, y + random() * 63, random() * 255, 1);
        }
      }
  });
  floor.repeat.set(8, 8);
  add(new T.PlaneGeometry(18, 18), mat('#a59a94', 0.75, 0, floor), 0, -0.69).rotation.x = -Math.PI / 2;
  box(2.19, 0.145, 1.19, walnut, 0, -0.115, 0, 0.024);
  box(2.18, 0.008, 1.18, gold, 0, -0.164, 0);
  for (const x of [-0.88, 0.88]) for (const z of [-0.4, 0.4]) box(0.14, 0.54, 0.14, walnut, x, -0.42, z, 0.02);
  // Cut the bed around the same six capture circles as the simulation.
  const bed = new T.Shape();
  bed.moveTo(-1.08, -0.58);
  bed.lineTo(1.08, -0.58);
  bed.lineTo(1.08, 0.58);
  bed.lineTo(-1.08, 0.58);
  bed.closePath();
  for (const { x, z } of pockets) {
    const hole = new T.Path();
    hole.absarc(x, -z, opening, 0, 2 * Math.PI, false);
    bed.holes.push(hole);
    add(
      new T.CylinderGeometry(opening, 0.05, 0.09, 40, 1, true),
      new T.MeshBasicMaterial({ color: 0x0c0908, side: T.DoubleSide }),
      x,
      -0.044,
      z,
    );
    add(new T.CircleGeometry(0.066, 40), new T.MeshBasicMaterial({ color: 0x030303 }), x, -0.04, z).rotation.x =
      -Math.PI / 2;
    add(new T.TorusGeometry(opening + 0.001, 0.004, 10, 48), leather, x, 0.001, z).rotation.x = Math.PI / 2;
    box(0.14, 0.07, 0.044, leather, x, -0.002, Math.sign(z) * 0.59, 0.012);
    if (x) box(0.044, 0.07, 0.18, leather, x * 1.09, -0.002, Math.sign(z) * 0.52, 0.012);
  }
  add(new T.ShapeGeometry(bed, 32), cloth).rotation.x = -Math.PI / 2;
  const shadow = paint(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#000e');
    grad.addColorStop(0.38, '#0009');
    grad.addColorStop(1, '#0000');
    c.fillStyle = grad;
    c.fillRect(0, 0, 128, 128);
  });
  const shade = new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false });
  for (const side of [-1, 1]) {
    for (const x of [-0.5, 0.5]) {
      box(0.874, 0.058, 0.05, rubber, x, 0.003, side * 0.525, 0.008);
      box(0.868, 0.081, 0.065, walnut, x, -0.004, side * 0.579, 0.009);
      box(0.858, 0.002, 0.003, gold, x, 0.037, side * 0.555);
    }
    box(0.05, 0.058, 0.874, rubber, side * 1.025, 0.003, 0, 0.008);
    box(0.868, 0.081, 0.065, walnut, side * 1.079, -0.004, 0, 0.009).rotation.y = Math.PI / 2;
    box(0.003, 0.002, 0.858, gold, side * 1.055, 0.037, 0);
    for (const d of [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]) {
      if (d) box(0.013, 0.002, 0.013, ivory, d, 0.037, side * 0.578).rotation.y = Math.PI / 4;
      if (Math.abs(d) < 0.5) box(0.013, 0.002, 0.013, ivory, side * 1.078, 0.037, d).rotation.y = Math.PI / 4;
    }
  }
  const sphere = new T.SphereGeometry(R, 40, 28);
  const balls = Array.from({ length: 16 }, (_, i) => {
    const tex = paint(512, 256, (c) => {
      c.fillStyle = palette[i > 8 ? i - 8 : i];
      c.fillRect(0, 0, 512, 256);
      if (i > 8) {
        c.fillStyle = palette[0];
        c.fillRect(0, 0, 512, 80);
        c.fillRect(0, 176, 512, 80);
      }
      if (i)
        for (const x of [128, 384]) {
          c.fillStyle = palette[0];
          c.beginPath();
          c.arc(x, 128, 39, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#14131a';
          c.textAlign = 'center';
          c.font = 'bold 53px Arial';
          c.fillText(String(i), x, 146);
          if (i === 6 || i === 9) c.fillRect(x - 13, 150, 26, 3);
        }
    });
    const resin = mat('#ffffff', 0.12, 0, tex);
    resin.envMapIntensity = 2.2;
    const body = add(sphere, resin);
    body.rotation.set(-0.86, 0.26 * Math.sin(i * 4), 0.25 * Math.cos(i));
    const contact = add(new T.PlaneGeometry(0.083, 0.083), shade);
    contact.rotation.x = -Math.PI / 2;
    return { body, contact, initialized: false };
  });
  const stick = new T.Group();
  scene.add(stick);
  function segment(start: number, end: number, a: number, b: number, m: T.Material) {
    add(new T.CylinderGeometry(a, b, end - start, 24), m, 0, -(start + end) / 2, 0, stick);
  }
  segment(0, 0.005, 0.005, 0.005, mat('#38798b'));
  segment(0.005, 0.027, 0.005, 0.0052, ivory);
  segment(0.027, 0.61, 0.0052, 0.011, mat('#e5b87a', 0.35));
  segment(0.61, 0.625, 0.011, 0.011, gold);
  segment(0.625, 0.97, 0.011, 0.014, walnut);
  segment(0.97, 1.16, 0.014, 0.014, leather);
  const guide = new T.MeshBasicMaterial({
    color: 0xfff5d5,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const line = add(new T.PlaneGeometry(1, 0.0035), guide);
  const ghost = add(new T.RingGeometry(0.016, 0.019, 40), guide);
  ghost.rotation.x = -Math.PI / 2;
  const target = new T.Vector3(),
    eye = new T.Vector3();
  let first = true,
    wasClose = false;
  function update(v: SportsSceneProps, p: Pull | null, aspect: number, dt: number, reduced: boolean) {
    const pool = v.pool!;
    for (const b of pool.balls) {
      const item = balls[b.id];
      if (!item) continue;
      const { body, contact } = item;
      body.visible = contact.visible = !b.potted;
      if (b.potted) {
        item.initialized = false;
        continue;
      }
      const dx = b.x * 2 - 1 - body.position.x,
        dz = b.y - 0.5 - body.position.z;
      const roll = item.initialized && pool.moving && !v.paused && Math.hypot(dx, dz) < 0.35;
      const f = roll ? 1 - Math.exp(-dt * 32) : 1;
      if (roll && !reduced && Math.hypot(dx, dz) > 1e-6)
        body.rotateOnWorldAxis(new T.Vector3(dz, 0, -dx).normalize(), (f * Math.hypot(dx, dz)) / R);
      body.position.set(body.position.x + dx * f, R, body.position.z + dz * f);
      contact.position.set(body.position.x, 0.0004, body.position.z);
      item.initialized = true;
    }
    const origin = balls[0].body.position;
    const angle = v.aim ?? 0,
      back = new T.Vector3(-Math.cos(angle), 0, -Math.sin(angle));
    const close = v.close && !pool.moving && !v.placing && balls[0].body.visible;
    room.visible = !!close;
    camera.aspect = aspect;
    camera.fov = close ? 46 : v.top ? 10 : 31;
    camera.updateProjectionMatrix();
    if (close) {
      target.copy(origin).addScaledVector(back, -0.28);
      eye.copy(origin).addScaledVector(back, 0.36);
      eye.y = 0.163;
    } else {
      const pitch = v.top ? Math.PI / 2 : Math.atan(1.74 / aspect) + 0.14;
      const sin = Math.sin(pitch),
        cos = Math.cos(pitch),
        tan = Math.tan((camera.fov * Math.PI) / 360);
      const distance = Math.max(1.15 / (tan * aspect), (0.66 * sin) / tan) + 0.63 * cos + 0.05;
      eye.set(0, distance * sin - (v.top ? 0 : 0.115), distance * cos);
      target.set(0, v.top ? 0 : -0.115, 0);
    }
    if (!p || first) {
      const blend = first || reduced || !wasClose || !close ? 1 : 1 - Math.exp(-dt * 18);
      wasClose = !!close;
      camera.position.lerp(eye, blend);
      camera.up.set(0, close ? 1 : 0, close ? 0 : -1);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      first = false;
    }
    stick.visible =
      line.visible =
      ghost.visible =
        !!v.myTurn && !pool.moving && !v.paused && !v.placing && balls[0].body.visible;
    if (!stick.visible) return;
    const len = p ? Math.hypot(p.x - p.endX, p.z - p.endZ) : 0;
    const a = p && len > 0.001 ? Math.atan2(p.z - p.endZ, p.x - p.endX) : angle;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    stick.quaternion.setFromUnitVectors(up, new T.Vector3(dx, -0.065, dz).normalize());
    stick.position
      .copy(origin)
      .addScaledVector(new T.Vector3(dx, -0.065, dz), -0.024 - Math.min(0.2, len * 0.33));
    stick.position.y += (v.spinY ?? 0) * 0.009;
    stick.position.x -= dz * (v.spinX ?? 0) * 0.009;
    stick.position.z += dx * (v.spinX ?? 0) * 0.009;
    // Stop the initial tangent at first contact, including the cue ball radius.
    let distance = Math.min(
      Math.abs(dx) < 1e-8 ? Infinity : ((dx > 0 ? 1 : -1) * (1 - R) - origin.x) / dx,
      Math.abs(dz) < 1e-8 ? Infinity : ((dz > 0 ? 1 : -1) * (0.5 - R) - origin.z) / dz,
    );
    function clip(x: number, z: number, r: number) {
      x -= origin.x;
      z -= origin.z;
      const t = x * dx + z * dz,
        h = r * r - (x * dz - z * dx) ** 2;
      if (t > 0 && h >= 0) distance = Math.min(distance, t - Math.sqrt(h));
    }
    balls.slice(1).forEach(({ body }) => {
      if (body.visible) clip(body.position.x, body.position.z, 2 * R);
    });
    for (const pocket of pockets) clip(pocket.x, pocket.z, opening);
    distance = Math.max(0, distance);
    line.rotation.set(-Math.PI / 2, -a, 0, 'YXZ');
    line.scale.x = distance;
    line.position.set(origin.x + (dx * distance) / 2, 0.001, origin.z + (dz * distance) / 2);
    ghost.position.set(origin.x + dx * distance, 0.0012, origin.z + dz * distance);
  }
  function dispose() {
    scene.environment = null;
    maps.forEach((m) => m.dispose());
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
  }
  return { camera, update, dispose };
}
