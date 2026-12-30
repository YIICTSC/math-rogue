import * as T from 'three';
import range from './range.webp';
import pine from './pine.webp';
import { rider } from './rider';
import { forest, center, clamp, features, height, lanes, LENGTH, split, type Run } from './slope';

function texture(size: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d')!);
  return new T.CanvasTexture(canvas);
}
export function mountain(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.075, 345);
  scene.fog = new T.FogExp2(0xc9e0f8, 0.0082);
  const loader = new T.TextureLoader(),
    back = loader.load(range),
    fir = loader.load(pine);
  back.colorSpace = fir.colorSpace = T.SRGBColorSpace;
  scene.background = back;
  scene.add(new T.HemisphereLight(0xfffaff, 0x88abe1, 1.65));
  const sun = new T.DirectionalLight(0xfff1d6, 2.35);
  sun.position.set(-8, 11, -6);
  scene.add(sun);
  const player = rider();
  scene.add(player.root);
  let seed = 107;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const grain = texture(512, (c) => {
    const im = c.createImageData(512, 512);
    for (let i = 0; i < im.data.length; i += 4) {
      const y = i >> 11,
        x = (i / 4) % 512;
      const n = 241 + rand() * 14 + 4 * Math.sin(x * 0.51 + y * 0.19) + 4 * Math.sin(y * 0.13 + x * 0.047);
      im.data[i] = im.data[i + 1] = im.data[i + 2] = n;
      im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.anisotropy = 4;
  const snow = new T.MeshBasicMaterial({ map: grain, vertexColors: true });
  const pineMat = new T.MeshBasicMaterial({ map: fir, alphaTest: 0.42, side: T.DoubleSide });
  const pane = new T.PlaneGeometry(1, 1),
    dummy = new T.Object3D();
  const patch = texture(128, (c) => {
    const g = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    g.addColorStop(0, '#102950b5');
    g.addColorStop(0.65, '#27458166');
    g.addColorStop(1, '#28478000');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const shadowMat = new T.MeshBasicMaterial({ map: patch, transparent: true, depthWrite: false });
  const shadow = new T.Mesh(pane, shadowMat);
  scene.add(shadow);
  function chunk(start: number) {
    const group = new T.Group();
    scene.add(group);
    const verts = [],
      colors = [],
      uv = [],
      indices = [];
    const trees = forest(start);
    for (let j = 0; j <= 64; j++) {
      const d = start + j * 1.5,
        paths = lanes(d),
        c = center(d);
      for (let i = 0; i <= 144; i++) {
        const x = i * 1.5 - 108,
          idx = verts.length / 3,
          y = height(x, d),
          r = Math.abs(x - c);
        const lane = Math.min(...paths.map((l) => Math.abs(x - l)));
        const rough = clamp((lane - 6) / 9, 0, 1);
        const wave = rough * (0.22 * Math.sin(1.2 * x + 0.4 * d) + 0.15 * Math.cos(d * 0.66 - x));
        verts.push(x, y + wave, -d);
        uv.push(x * 0.23, d * 0.23);
        const dx = height(x + 0.5, d) - height(x - 0.5, d);
        let shade =
          0.205 -
          0.16 * dx -
          0.04 * Math.sin(d * 0.046) +
          rough * (0.11 + rand() * 0.075) +
          0.22 * clamp((r - 39) / 22, 0, 1);
        if (lane > 6 && lane < 8.1) shade += 0.137;
        if (lane < 5.9) shade -= 0.076;
        shade += 0.044 * Math.cos(x * 0.27 + d * 0.11) + 0.025 * rand();
        for (const tree of trees) {
          const z = tree.d - d;
          if (z < -2 || z > tree.h * 0.94) continue;
          const side = Math.abs(x - tree.x - z * 0.77);
          if (side < tree.h * 0.27) shade += 0.43 * (1 - side / (tree.h * 0.27)) * (1 - z / tree.h);
        }
        shade = clamp(shade, 0, 0.85);
        colors.push(1.025 - 0.94 * shade, 1.048 - 0.7 * shade, 1.06 - 0.32 * shade);
        if (i && j) indices.push(idx - 146, idx - 145, idx, idx - 146, idx, idx - 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    group.add(new T.Mesh(g, snow));
    const grove = new T.InstancedMesh(pane, pineMat, trees.length);
    trees.forEach(({ x, d, h }, i) => {
      dummy.position.set(x, height(x, d) + h * 0.45, -d);
      // The shared dummy also stamps slope-aligned board trails. Reset all axes
      // before building a streamed tree (its trunk must stay parallel to world Y).
      dummy.rotation.set(0, (rand() - 0.5) * 0.64, 0, 'XYZ');
      dummy.scale.set(h * 0.65, h, 1);
      dummy.updateMatrix();
      grove.setMatrixAt(i, dummy.matrix);
    });
    group.add(grove);
    return { group, grove, g };
  }
  const chunks = new Map<number, ReturnType<typeof chunk>>();
  const blue = new T.MeshBasicMaterial({ color: 0x007ee4 }),
    orange = new T.MeshBasicMaterial({ color: 0xff5214 }),
    ivory = new T.MeshBasicMaterial({ color: 0xfffcfa }),
    navy = new T.MeshBasicMaterial({ color: 0x12233c });
  const cube = new T.BoxGeometry();
  function block(p: T.Group, m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    const o = new T.Mesh(cube, m);
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  const markers = features.map((f) => {
    const group = new T.Group();
    scene.add(group);
    group.position.set(f.x, height(f.x, f.d), -f.d);
    const color = f.jump ? orange : blue;
    for (const k of [-1, 1]) {
      block(group, color, 0.16, 5, 0.16, k * 6, 1.8, 0);
      block(group, color, 1.06, 2.9, 0.08, k * 6.49, 2.85, 0);
      for (const y of [2.5, 3.15]) block(group, ivory, 0.78, 0.26, 0.12, k * 6.5, y, 0).rotation.z = k * 0.42;
    }
    if (f.jump) {
      const up = height(f.x, f.d - 9) - height(f.x, f.d);
      const pitch = Math.atan2(2.25 - up, 9);
      block(group, ivory, 12, 0.46, 9 / Math.cos(pitch), 0, (2.25 + up) * 0.5 - 0.23, 4.5).rotation.x = pitch;
      block(group, orange, 12, 0.16, 0.35, 0, 2.24, 0.12).rotation.x = pitch;
      for (const z of [2, 4.5, 7])
        for (const k of [-1, 1])
          block(group, orange, 2.25, 0.06, 0.39, k, 2.31 - z * Math.tan(pitch), z).rotation.set(
            pitch,
            -k * 0.48,
            0,
            'XYZ',
          );
    } else {
      block(group, blue, 12, 0.45, 0.26, 0, 4, 0);
      for (const k of [-1, 0, 1]) block(group, ivory, 1.3, 0.18, 0.3, k * 3, 4, 0);
    }
    return { group, d: f.d };
  });
  // Paired piste markers lead into each fork well before the next ramp is visible.
  for (let base = 0; base < LENGTH; base += 480)
    for (let off = 88; off < 419; off += 32) {
      const d = base + off;
      const group = new T.Group();
      scene.add(group);
      for (const [i, x] of lanes(d).entries()) {
        const pole = x + (i === 0 ? -7 : 7);
        const y = height(pole, d);
        block(group, navy, 0.088, 2, 0.088, pole, y + 0.77, -d);
        block(group, [blue, ivory, orange][i], 0.32, 0.87, 0.13, pole, y + 1.72, -d);
      }
      markers.push({ group, d });
    }
  const end = new T.Group();
  scene.add(end);
  end.position.set(0, height(0, LENGTH), -LENGTH);
  for (let i = -9; i <= 9; i++) {
    block(end, navy, 0.23, 14, 0.3, i * 10, 3, 0);
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 10; k++) block(end, (k + j) % 2 ? ivory : navy, 1, 1, 0.3, i * 10 + k, 9 + j, 0);
  }
  const mist = texture(32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffffffff');
    g.addColorStop(0.43, '#ffffffcc');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 32, 32);
  });
  const flakes = new Float32Array(165 * 3);
  const powderGeo = new T.BufferGeometry();
  powderGeo.setAttribute('position', new T.BufferAttribute(flakes, 3));
  const spray = new T.Points(
    powderGeo,
    new T.PointsMaterial({
      size: 0.117,
      map: mist,
      transparent: true,
      opacity: 0.71,
      color: 0xffffff,
      depthWrite: false,
    }),
  );
  spray.frustumCulled = false;
  scene.add(spray);
  let width = 0,
    h = 0,
    px = 0,
    d = 0,
    air = 0,
    last = 0,
    zoom = 0;
  const trail = new T.InstancedMesh(
    pane,
    new T.MeshBasicMaterial({ color: 0x7da4c8, transparent: true, opacity: 0.34, depthWrite: false }),
    88,
  );
  trail.count = 0;
  trail.frustumCulled = false;
  scene.add(trail);
  let stamp = 0,
    lastD = -100,
    lastX = 0;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(s: Run, dt: number) {
    const w = canvas.clientWidth,
      hh = canvas.clientHeight;
    if (!w || !hh) return;
    if (width !== w || hh !== h) {
      width = w;
      h = hh;
      camera.aspect = w / h;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2100000 / (w * h))));
      renderer.setSize(w, h, false);
    }
    const blend = 1 - Math.exp(-dt * 28);
    if (Math.abs(d - s.d) > 10) {
      d = s.d;
      px = s.x;
      air = s.y;
    }
    d += (s.d - d) * blend;
    px += (s.x - px) * blend;
    air += (s.y - air) * blend;
    const section = Math.floor(d / 96);
    for (let i = section - 1; i <= section + 3; i++) if (!chunks.has(i)) chunks.set(i, chunk(i * 96));
    for (const [i, v] of chunks)
      if (i < section - 1 || i > section + 3) {
        scene.remove(v.group);
        v.g.dispose();
        v.grove.dispose();
        chunks.delete(i);
      }
    for (const m of markers) m.group.visible = m.d > d - 18 && m.d < d + 225;
    end.visible = d > LENGTH - 200;
    const ramp = features.find((f) => f.jump && Math.abs(f.x - px) < 6 && f.d >= d && f.d - d < 9);
    const lift = ramp
      ? Math.max(
          0,
          height(ramp.x, ramp.d) +
            2.25 +
            ((height(ramp.x, ramp.d - 9) - height(ramp.x, ramp.d) - 2.25) * (ramp.d - d)) / 9 -
            height(px, d),
        )
      : 0;
    const ground = height(px, d),
      y = ground + Math.max(lift, air) + 0.105;
    player.root.position.set(px, y, -d);
    const tilt = height(px, d + 0.5) - height(px, d - 0.5);
    player.pose(s, ramp && !s.air ? 0.245 : clamp(tilt + 0.245, -0.23, 0.23));
    shadow.position.set(px + 0.27, ground + lift + 0.074, -d + 0.25);
    shadow.rotation.set(-Math.PI / 2 + tilt, 0, 0);
    shadow.scale.set(1.6 + air * 0.18, 2.84, 1);
    shadowMat.opacity = 1 / (1 + air * 0.58);
    const turn = s.vx / Math.max(8, s.v);
    if (d < lastD) {
      stamp = 0;
      trail.count = 0;
      lastD = -100;
    }
    if (d - lastD > 0.22) {
      const len = Math.hypot(px - lastX, d - lastD);
      if (air < 0.27 && !ramp && len < 3) {
        dummy.position.set(
          (px + lastX) / 2,
          height((px + lastX) / 2, (d + lastD) / 2) + 0.058,
          -(d + lastD) / 2,
        );
        dummy.rotation.set(-Math.PI / 2 + tilt, -Math.atan2(px - lastX, d - lastD), 0, 'YXZ');
        dummy.scale.set(0.19, len * 1.22, 1);
        trail.setMatrixAt(stamp++ % 88, dummy.matrix.compose(dummy.position, dummy.quaternion, dummy.scale));
        trail.count = Math.min(stamp, 88);
        trail.instanceMatrix.needsUpdate = true;
      }
      lastD = d;
      lastX = px;
    }
    if (!s.paused) last += dt;
    spray.visible = !reduced && air < 0.3 && s.time > 0;
    for (let i = 0; i < flakes.length; i += 3) {
      const q = (last * 2.75 + i * 0.1243) % 1;
      flakes[i] = px + Math.sin(i * 7) * q * (0.45 + Math.abs(turn)) - 0.85 * q * turn;
      flakes[i + 1] = y + q * (1.3 + Math.sin(i) * 0.8) * (1 - q) + 0.73 * q;
      flakes[i + 2] = -d + 0.35 + q * 2.6;
    }
    powderGeo.attributes.position.needsUpdate = true;
    const boost = s.boost > s.time;
    zoom += ((boost && !reduced ? 6 : 0) - zoom) * (1 - Math.exp(-dt * 7));
    camera.fov = 58 + Math.min(12, Math.max(0, 1.15 - camera.aspect) * 14) + zoom;
    camera.updateProjectionMatrix();
    const gap = 4.22 + Math.max(0, 1 - camera.aspect) * 1.35;
    camera.position.set(px - turn * 2.1, ground + 2.75 + gap * 0.23 + Math.max(air * 0.81, lift), -d + gap);
    camera.lookAt(px + turn * 3.7, ground - 1.35 + air * 0.72, -d - 7.6);
    const rx = Math.min(1, camera.aspect / 3);
    back.repeat.set(rx * 0.76, 0.76);
    back.offset.set((1 - rx * 0.76) * (0.225 + turn * 0.16 + 0.12 * Math.sin(d * 0.006)), 0.004);
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      trail.dispose();
      for (const c of chunks.values()) c.grove.dispose();
      const geometry = new Set<T.BufferGeometry>(),
        materials = new Set<T.Material>();
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points) {
          geometry.add(o.geometry);
          materials.add(o.material);
        }
      });
      geometry.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      [back, fir, grain, patch, mist].forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
