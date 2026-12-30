import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const V = T.Vector3,
  PI = Math.PI,
  TAU = 2 * PI,
  { sin, cos, abs, min, max, sqrt } = Math,
  clamp = T.MathUtils.clamp;
let seed = 12345;
const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const sites = [
  ["Whale Sound", 0, -12, 6, 0],
  ["SS Meridian", 0, -35, -85, 0],
  ["Grand Atrium", 0, -42, -143, 0],
  ["Rift Edge", 0, -48, -210, 0],
  ["Midnight Wall", -5, -134, -276, 0],
  ["Squid Basin", 0, -240, -327, 0],
];
export const finds = [
  ["Sun coral", -3, -13, -5],
  ["Nautilus", 6, -17, -42],
  ["Whalebone", -7, -21, -69],
  ["Deck bell", 8, -38, -112],
  ["Brass compass", -4, -44, -145],
  ["Ship’s wheel", 5, -44, -161],
  ["Porcelain", -2, -50, -200],
  ["Rift quartz", 14, -58, -229],
  ["Vent glass", -11, -133, -284],
  ["Star sponge", 9, -187, -303],
  ["Squid pearl", -9, -245, -343],
  ["Abyss opal", -15, -252, -388],
].map(([name, x, y, z], id) => ({ name, id, p: new V(x, y, z) }));
const smooth = (a, b, x) => {
  let u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
export function depth(x, z) {
  let s = -z,
    w = 34 + 6 * sin(s * 0.064) + 4 * sin(s * 0.17);
  return (
    22 +
    33 * smooth(15, 121, s) +
    209 * smooth(209, 301, s) * (1 - smooth(w, w + 20, abs(x))) +
    1.2 * sin(x * 0.21) * cos(s * 0.1) +
    0.6 * sin(x * 0.48 + s * 0.32)
  );
}
export const walls = [];
export function open(p) {
  let { x, y, z } = p;
  if (abs(x) > 139 || z > 85 || z < -460 || y > -2 || y < -depth(x, z) + 2)
    return false;
  for (let b of walls) if (b.containsPoint(p)) return false;
  return true;
}
export function clear(a, b) {
  let n = Math.ceil(a.distanceTo(b) / 0.7),
    v = new V();
  for (let i = 1; i <= n; i++)
    if (!open(v.lerpVectors(a, b, i / n))) return false;
  return true;
}
// Route around the hull, its decks and the sloping seabed. Replan only on new commands.
export function route(a, b) {
  if (clear(a, b)) return [b];
  // The marked survey corridor stays inside the swim-through and clear of the rim.
  const lane = [
    [0, -12, 6],
    [0, -25, -57],
    [0, -41, -116],
    [0, -41, -178],
    [0, -47, -224],
    [0, -102, -258],
    [0, -163, -281],
    [0, -226, -309],
    [0, -241, -354],
  ].map((v) => new V(...v));
  if (a.z < b.z) lane.reverse();
  const i = lane.findIndex((p) => clear(a, p)),
    j = lane.findLastIndex((p) => clear(p, b));
  if (i >= 0 && j >= 0) {
    let chain = [a, ...lane.slice(min(i, j), max(i, j) + 1), b],
      way = [];
    if (i > j) chain = [a, ...lane.slice(j, i + 1).reverse(), b];
    for (let k = 0; k < chain.length - 1;) {
      let l = chain.length - 1;
      while (l > k && !clear(chain[k], chain[l])) l--;
      if (l === k) break;
      way.push(chain[l]);
      k = l;
    }
    if (way.at(-1) === b) return way;
  }
  let heap = [],
    best = new Map();
  function push(p, g, prev) {
    let id = p.x + "," + p.y + "," + p.z;
    if (!open(p) || g >= (best.get(id) ?? Infinity)) return;
    best.set(id, g);
    let o = { p, g, f: g + 1.13 * p.distanceTo(b), prev, id },
      i = heap.length;
    while (i && heap[(i - 1) >> 1].f > o.f) {
      heap[i] = heap[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    heap[i] = o;
  }
  let start = a.clone().divideScalar(4).round().multiplyScalar(4);
  for (let x = -4; x <= 4; x += 4)
    for (let y = -4; y <= 4; y += 4)
      for (let z = -4; z <= 4; z += 4) {
        let p = start.clone().add(new V(x, y, z));
        if (clear(a, p)) push(p, p.distanceTo(a), null);
      }
  for (let tries = 0; heap.length && tries < 40000; tries++) {
    let o = heap[0],
      tail = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let k = 2 * i + 1;
        if (heap[k + 1]?.f < heap[k].f) k++;
        if (heap[k].f >= tail.f) break;
        heap[i] = heap[k];
        i = k;
      }
      heap[i] = tail;
    }
    if (o.g !== best.get(o.id)) continue;
    if (clear(o.p, b)) {
      let list = [b];
      while (o) {
        list.unshift(o.p);
        o = o.prev;
      }
      let result = [],
        p = a;
      while (list.length) {
        let i = list.length - 1;
        while (i && !clear(p, list[i])) i--;
        p = list[i];
        result.push(p);
        list.splice(0, i + 1);
      }
      return result;
    }
    for (let x = -4; x <= 4; x += 4)
      for (let y = -4; y <= 4; y += 4)
        for (let z = -4; z <= 4; z += 4) {
          if (!x && !y && !z) continue;
          let p = o.p.clone().add(new V(x, y, z));
          if (open(p) && clear(o.p, p)) push(p, o.g + o.p.distanceTo(p), o);
        }
  }
  return [];
}
export function group(parent, x = 0, y = 0, z = 0) {
  let o = new T.Group();
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(
    g,
    typeof m === "object" ? m : new T.MeshLambertMaterial({ color: m }),
  );
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export const solid = (color) => new T.MeshBasicMaterial({ color });
const unit = new T.BoxGeometry(),
  rock = new T.DodecahedronGeometry(1),
  egg = new T.SphereGeometry(1, 16, 10);
export function shape(parent, g, m, x, y, z, w, h, d) {
  let o = mesh(parent, g, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export const box = (p, ...args) => shape(p, unit, ...args),
  oval = (p, ...args) => shape(p, egg, ...args);
export function bar(p, color, a, b, r, r2 = r) {
  let v = b.clone().sub(a),
    o = mesh(p, new T.CylinderGeometry(r2, r, v.length(), 8), color);
  o.position.lerpVectors(a, b, 0.5);
  o.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize());
  return o;
}
// Static colored meshes share one vertex-color draw per material and sector.
function bake(root) {
  let batches = [[], []];
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    g.deleteAttribute("uv");
    let n = g.attributes.position.count,
      colors = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) o.material.color.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    batches[+!!o.material.isMeshBasicMaterial].push(g);
  });
  root.clear();
  batches.forEach((a, i) => {
    if (a.length)
      mesh(
        root,
        mergeGeometries(a),
        new (i ? T.MeshBasicMaterial : T.MeshLambertMaterial)({
          vertexColors: true,
          side: T.DoubleSide,
        }),
      );
  });
}
let glowMap;
export function glow(parent, color, size, x = 0, y = 0, z = 0) {
  if (!glowMap) {
    let c = document.createElement("canvas");
    c.width = c.height = 128;
    let ctx = c.getContext("2d"),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let [k, a] of [
      [0, 1],
      [0.12, 0.65],
      [0.35, 0.2],
      [1, 0],
    ])
      g.addColorStop(k, "rgba(255,255,255," + a + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    glowMap = new T.CanvasTexture(c);
  }
  let o = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  o.scale.setScalar(size);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
function liner(world) {
  const hull = group(world),
    rust = 0x864633,
    iron = 0x243a46,
    bone = 0xa3a591,
    brass = 0xe49842,
    ink = 0x071821;
  function block(c, x, y, z, w, h, d) {
    walls.push(
      new T.Box3()
        .setFromCenterAndSize(new V(x, y, z), new V(w, h, d))
        .expandByScalar(1.35),
    );
    return box(hull, c, x, y, z, w, h, d);
  }
  // A 202 m liner with open-ended atrium and a broken skylight.
  block(rust, 0, -54, -154, 178, 10, 31);
  block(iron, 0, -48, -154, 178, 3, 32);
  block(0x896044, 0, -46.55, -154, 178, 0.28, 32);
  for (let sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      let w = 31 - 4.6 * i,
        x = sign * (91 + i * 4);
      block(iron, x, -48, -154, 4, 3, w);
      block(rust, x, -54, -154, 4, 9, w * 0.93);
    }
    block(iron, sign * 49, -40, -154, 80, 13, 32);
    block(bone, sign * 39, -31, -154, 60, 6, 27);
    block(bone, sign * 35, -26, -154, 53, 4, 21);
    block(0x394f55, sign * 36, -23.7, -154, 56, 1, 22);
    for (let deck = 0; deck < 3; deck++) {
      let y = -44.6 + deck * 4.1;
      for (let i = 0; i < 20; i++)
        for (let side of [-1, 1]) {
          let x = sign * (11 + i * 4),
            z = -154 + side * 16.12;
          box(hull, ink, x, y, z, 1.58, 1.36, 0.3);
          if (rand() < 0.22)
            box(hull, rust, x + 0.6, y - 1, z, 0.22, 1.85, 0.34);
        }
    }
    for (let side of [-1, 1]) {
      for (let i = 0; i < 18; i++) {
        let x = sign * (11 + i * 3.23);
        box(hull, ink, x, -30.5, -154 + side * 13.6, 2.45, 2.24, 0.25);
        if (i < 16)
          box(hull, ink, x, -25.8, -154 + side * 10.56, 2.65, 1.74, 0.25);
      }
      box(hull, rust, sign * 49, -34, -154 + side * 16.1, 80, 0.48, 0.45);
      for (let i = 0; i < 39; i++)
        box(
          hull,
          bone,
          sign * (10 + i * 2),
          -33,
          -154 + side * 15.8,
          0.12,
          1.8,
          0.15,
        );
      box(hull, bone, sign * 49, -32.1, -154 + side * 15.8, 79, 0.15, 0.15);
    }
    for (let z of [-140, -148, -156, -164, -169]) {
      let x = sign * 8.8;
      block(brass, x, -40, z, 1, 13, 1);
      for (let y of [-45.8, -35.5]) box(hull, brass, x, y, z, 2, 1, 2);
      box(hull, solid(0xffb65e), x - sign * 0.62, -41, z, 0.25, 1.3, 0.42);
    }
    for (let i = 0; i < 4; i++)
      box(
        hull,
        0x674132,
        sign * (7.5 + i * 0.4),
        -46 + i * 0.24,
        -154,
        1,
        0.5,
        13,
      );
    for (let x of [22, 49]) {
      let p = new V(sign * x, -23, -154),
        q = new V(sign * x, -9, -154);
      bar(hull, brass, p, q, 3.7);
      bar(hull, ink, q, new V(q.x, -12, q.z), 3.82);
      walls.push(
        new T.Box3().setFromCenterAndSize(
          new V(q.x, -16, -154),
          new V(10, 17, 10),
        ),
      );
    }
    let x = sign * 79;
    block(iron, x, -22, -154, 0.55, 24, 0.55);
    bar(hull, iron, new V(x, -12, -154), new V(sign * 97, -46, -154), 0.1);
    box(hull, iron, x, -15, -154, 1, 0.5, 13);
  }
  for (let z of [-140, -148, -164, -169]) block(iron, 0, -34, z, 18, 1.7, 1.5);

  // Broken lifeboat davits, hanging weed and the brass gallery.
  for (let side of [-1, 1])
    for (let k = 0; k < 7; k++) {
      let x = side * (16 + 6.25 * k);
      oval(hull, rust, x, -27, -141, 2.83, 0.63, 1);
      oval(hull, 0x233032, x, -26.7, -141, 2.56, 0.41, 0.81);
      for (let j of [-1, 1])
        bar(
          hull,
          iron,
          new V(x + j * 2, -28, -142),
          new V(x + j * 2, -25, -140.5),
          0.094,
        );
    }
  for (let i = 0; i < 86; i++) {
    let x = (rand() - 0.5) * 166;
    if (abs(x) < 10) continue;
    let length = rand() * 3.3;
    bar(
      hull,
      0x235949,
      new V(x, -33.7, -137.64),
      new V(x + 0.33, -33.7 - length, -137.5),
      0.18,
      0.017,
    );
  }
  for (let side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      let z = -141.5 - i * 4;
      box(hull, 0x18303a, side * 8.91, -40, z, 0.32, 4.65, 3.15);
      for (let x of [8.7, 8.55]) {
        let o = mesh(
          hull,
          new T.TorusGeometry(x === 8.7 ? 1.16 : 0.94, 0.067, 5, 18),
          brass,
          x * side,
          -40,
          z,
        );
        o.rotation.y = PI / 2;
      }
      box(hull, 0x14404a, side * 8.61, -40, z, 0.14, 1.45, 1.45);
    }
    for (let z of [-140, -148, -164, -169]) {
      for (let i = 0; i < 6; i++) {
        let a = (i * PI) / 12;
        let x = 8.4 - 4 * (1 - cos(a)),
          y = -39 + 4 * sin(a);
        let b = a + PI / 12;
        bar(
          hull,
          brass,
          new V(x * side, y, z),
          new V(side * (8.4 - 4 * (1 - cos(b))), -39 + 4 * sin(b), z),
          0.19,
        );
      }
    }
    for (let j = 0; j < 26; j++)
      box(hull, 0x82543d, side * 5.85, -46.35, -139 - j * 1.19, 4.6, 0.11, 1.1);
    box(hull, brass, side * 3.25, -46.29, -154, 0.14, 0.08, 31);
  }
  box(hull, 0x762836, 0, -46.34, -154, 6.33, 0.11, 31);
  for (let z of [-148, -164]) {
    bar(hull, brass, new V(0, -34, z), new V(0, -36, z), 0.09);
    let o = mesh(
      hull,
      new T.TorusGeometry(1.5, 0.093, 5, 18),
      brass,
      0,
      -36,
      z,
    );
    o.rotation.x = PI / 2;
    for (let k = 0; k < 10; k++) {
      let x = 1.5 * cos((TAU * k) / 10),
        dz = 1.5 * sin((TAU * k) / 10);
      bar(hull, brass, new V(0, -35, z), new V(x, -36, z + dz), 0.04);
      oval(hull, solid(0xffc16e), x, -36.27, z + dz, 0.13, 0.33, 0.13);
    }
    walls.push(
      new T.Box3().setFromCenterAndSize(new V(0, -35, z), new V(5.7, 5.5, 5.7)),
    );
  }
  for (let i = 0; i < 75; i++) {
    let x = (rand() - 0.5) * 172,
      z = -136 - rand() * 2;
    if (abs(x) < 10) continue;
    shape(
      hull,
      rock,
      rand() < 0.5 ? 0x6b493b : 0x426965,
      x,
      -54,
      z,
      rand() * 3,
      rand() * 3,
      rand() * 3,
    );
  }
  bake(hull);
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 160;
  let ctx = c.getContext("2d");
  ctx.font = "bold 114px Georgia";
  ctx.fillStyle = "#eee3b0";
  ctx.textAlign = "center";
  ctx.fillText("M E R I D I A N", 512, 117);
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  mesh(
    hull,
    new T.PlaneGeometry(22, 3.44),
    new T.MeshLambertMaterial({ map: tex, alphaTest: 0.4 }),
    -41,
    -38.6,
    -137.65,
  );
  return hull;
}

// Elliptical cross sections along the swimming axis.
function body(parent, sections, top, belly) {
  let pts = [],
    colors = [],
    ix = [],
    N = 24;
  for (let i = 0; i < sections.length; i++) {
    let [x, y, h, w] = sections[i];
    for (let j = 0; j < N; j++) {
      let a = (j * TAU) / N,
        k = i * N + j,
        l = i * N + ((j + 1) % N);
      pts.push(x, y + h * cos(a), w * sin(a));
      let c = new T.Color(top).lerp(
        new T.Color(belly),
        smooth(0.24, 0.58, -cos(a)),
      );
      c.multiplyScalar(0.91 + 0.09 * rand()).toArray(colors, k * 3);
      if (i) ix.push(k - N, l - N, k, k, l - N, l);
    }
  }
  let g = new T.BufferGeometry();
  g.setIndex(ix);
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return mesh(
    parent,
    g,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
}
function whale(world) {
  const root = group(world),
    details = group(root),
    tail = group(root, -8, 0, 0),
    blue = 0x254363;
  body(
    root,
    [
      [-8, 0, 0.66, 0.56],
      [-6, 0, 1.06, 0.85],
      [-3, 0.02, 1.73, 1.46],
      [1, 0.04, 2.27, 2.06],
      [4, 0, 2.52, 2.27],
      [7, -0.03, 2.42, 2.25],
      [9, 0.09, 2, 2.04],
      [11, 0.24, 1.36, 1.54],
      [12, 0.2, 0.66, 0.95],
      [12.45, 0.32, 0.01, 0.01],
    ],
    blue,
    0xb6d3cf,
  );
  body(
    tail,
    [
      [-4, 0.1, 0.03, 0.07],
      [-3, 0.12, 0.3, 0.38],
      [0, 0, 0.66, 0.56],
    ],
    blue,
    0x738f9f,
  );
  for (let s of [-1, 1]) {
    let fluke = oval(tail, blue, -3.9, 0, s * 2.13, 1.18, 0.21, 2.8);
    fluke.rotation.y = -s * 0.44;
    let fin = oval(details, blue, 1, -1.17, s * 3.1, 3.62, 0.26, 0.88);
    fin.rotation.y = s * 0.56;
    fin.rotation.z = 0.25;
    oval(details, 0xb7d2cf, 1, -1.39, s * 3.1, 3.55, 0.14, 0.77).rotation.copy(
      fin.rotation,
    );
    oval(details, 0x061324, 7, 0.2, s * 2.23, 0.31, 0.26, 0.1);
    oval(details, solid(0xb6e8ef), 7.12, 0.26, s * 2.32, 0.064, 0.064, 0.04);
    let lip = [
      [6.4, -0.34, 2.19],
      [8, -0.35, 2.1],
      [10, -0.14, 1.8],
      [11.9, 0.1, 1],
      [12.4, 0.31, 0],
    ];
    for (let i = 1; i < lip.length; i++)
      bar(
        details,
        0x0a2036,
        new V(...lip[i - 1]).multiply(new V(1, 1, s)),
        new V(...lip[i]).multiply(new V(1, 1, s)),
        0.052,
      );
    for (let i = 0; i < 6; i++) {
      let f = i * 0.15;
      let pts = [
        [1, 2.27, 2.06],
        [4, 2.52, 2.27],
        [7, 2.44, 2.25],
        [9, 2, 2.04],
        [11, 1.36, 1.54],
      ].map(
        ([x, h, w]) =>
          new V(
            x,
            (x === 11 ? 0.24 : x === 9 ? 0.09 : 0) - h * cos(f),
            w * sin(f) * s,
          ),
      );
      mesh(
        details,
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, 0.032, 4),
        0x7795a1,
      );
    }
  }
  oval(details, blue, -4.1, 1.57, 0, 0.53, 1.13, 0.18).rotation.z = 0.68;
  bake(details);
  return { root, tail };
}
function squid(world, scale) {
  let root = group(world),
    skin = group(root),
    arms = [];
  root.scale.setScalar(scale);
  const violet = 0x532e8d;
  oval(skin, violet, 0, 4, 0, 2.15, 6.1, 2.18);
  oval(skin, 0x904596, 0, -1.85, 0, 2.23, 1.99, 2.12);
  for (let s of [-1, 1]) {
    oval(skin, 0xa249a1, s * 1.57, 7.13, 0, 1.65, 3.1, 0.43).rotation.z =
      s * 0.52;
    oval(skin, solid(0x76fffd), s * 1.42, -1.61, 1.37, 0.91, 0.93, 0.72);
    oval(skin, 0x12072c, s * 1.37, -1.58, 2, 0.45, 0.53, 0.22);
    glow(root, 0x31faff, 6, s * 1.45, -1.6, 2.17);
    for (let j = 0; j < 10; j++)
      oval(
        skin,
        solid(0xff86ed),
        s * (1.18 - 0.065 * j),
        0.32 + j * 0.9,
        1.76 * Math.sqrt(1 - ((j * 0.9 - 3.65) / 6.1) ** 2),
        0.17,
        0.24,
        0.19,
      );
  }
  bake(skin);
  for (let j = 0; j < 10; j++) {
    let a = (j * TAU) / 10,
      pts = [],
      p = group(root, 1.18 * sin(a), -2.6, 1.18 * cos(a));
    p.rotation.y = a;
    for (let i = 0; i < 13; i++)
      pts.push(
        new V(
          0.48 * sin(i * 0.6 + a),
          -i * (j % 5 === 0 ? 1.26 : 0.81),
          0.28 * i + 0.78 * sin(i * 0.51 + a),
        ),
      );
    for (let k = 1; k < pts.length; k++) {
      let r = 0.42 - 0.029 * k;
      bar(
        p,
        solid(k % 2 ? 0xac4ac7 : 0x883fc9),
        pts[k - 1],
        pts[k],
        r + 0.03,
        r,
      );
      if (k % 2 === 0)
        oval(
          p,
          solid(0x65fff3),
          ...pts[k].toArray(),
          r * 0.82,
          r * 0.78,
          r + 0.04,
        );
    }
    bake(p);
    arms.push(p);
  }
  glow(root, 0xc341ff, 36, 0, 2, 0);
  if (scale > 1) {
    let lamp = new T.PointLight(0xc166ff, 230, 26);
    root.add(lamp);
    lamp.position.set(0, 1, 4);
  }
  glow(root, 0x8750ff, 12, 0, 4, 2.42);
  return { root, arms };
}
function sample(world, item) {
  let g = group(world, ...item.p.toArray()),
    gold = solid(0xffbf52),
    aqua = solid(0x9bfffa);
  let ring = mesh(g, new T.TorusGeometry(0.98, 0.028, 5, 40), gold);
  const obj = group(g);
  if ([0, 7, 8, 9].includes(item.id)) {
    for (let j = -2; j <= 2; j++) {
      let o = shape(
        obj,
        new T.OctahedronGeometry(),
        j % 2 ? 0x7fffea : 0xff956c,
        0.19 * j,
        0,
        0,
        0.17,
        0.8 - 0.13 * abs(j),
        0.18,
      );
      o.rotation.z = -j * 0.29;
    }
  } else if ([3, 4, 5].includes(item.id)) {
    if (item.id === 3)
      mesh(obj, new T.CylinderGeometry(0.22, 0.59, 0.81, 12), 0xf4ab4d);
    else {
      mesh(obj, new T.TorusGeometry(0.48, 0.08, 8, 20), 0xec9448);
      for (let i = 0; i < 4; i++)
        box(obj, 0xffca79, 0, 0, 0, 0.062, 1.36, 0.075).rotation.z = i * 0.785;
    }
    oval(obj, gold, 0, item.id === 3 ? -0.44 : 0, 0, 0.14, 0.13, 0.13);
  } else if (item.id === 2) {
    bar(obj, 0xfff6d4, new V(-0.54, 0, 0), new V(0.54, 0, 0), 0.14);
    for (let s of [-1, 1])
      for (let k of [-1, 1])
        oval(obj, 0xfff6d4, s * 0.5, k * 0.1, 0, 0.17, 0.14, 0.16);
  } else {
    oval(obj, aqua, 0, 0, 0, 0.38, 0.38, 0.38);
    mesh(obj, new T.TorusGeometry(0.44, 0.08, 6, 22), 0xe18d57).rotation.x = 1;
  }
  glow(g, 0xff9c31, 3.7);
  Object.assign(item, { g, ring, obj });
}
export function ocean(world) {
  const ship = liner(world);
  finds.forEach((i) => sample(world, i));
  let sea = mesh(
    world,
    new T.SphereGeometry(610, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { t: { value: 0 }, lightness: { value: 1 } },
      vertexShader: `varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;uniform float t;uniform float lightness;void main(){
 vec3 d=normalize(p);float h=smoothstep(-.04,.75,d.y);
 float ca=sin(35.*d.x+10.*d.y+sin(d.z*52.+t*.25))*.5+.5;
 vec3 c=mix(vec3(.015,.21,.32),vec3(.07,.8,.83),smoothstep(.0,.85,d.y));
 float sun=pow(max(0.,dot(d,normalize(vec3(-.38,.74,-1.)))),14.);
 c+=vec3(.68,.93,.82)*sun*(.66+.4*ca)+vec3(.07,.2,.17)*pow(ca,6.)*h;
 gl_FragColor=vec4(mix(vec3(.003,.009,.042),c,lightness),1.);}`,
    }),
  );
  let hemi = new T.HemisphereLight(0xcaffff, 0x4974ad, 1.8),
    key = new T.DirectionalLight(0xffefc7, 1.7);
  key.position.set(-0.5, 1, 0.34);
  world.add(hemi, key);
  world.fog = new T.FogExp2(0x086084, 0.022);
  // Vent chimneys line both sides of the rift. Their glowing rims mark the descent.
  let vents = group(world);
  for (let k = 0; k < 70; k++) {
    let z = -221 - k * 3.25,
      x = (k % 2 ? 1 : -1) * (19 + rand() * 10),
      y = -depth(x, z),
      h = 2 + rand() * 11;
    let a = new V(x, y - 1, z),
      b = new V(x, y + h, z);
    bar(vents, 0x283553, a, b, 2.8, 1.15);
    bar(
      vents,
      solid(k % 3 ? 0x28c8d2 : 0xff8056),
      b,
      b.clone().add(new V(0, 0.28, 0)),
      1.12,
    );
    for (let n = 0; n < 9; n++) {
      let j = rand() * h;
      shape(
        vents,
        rock,
        solid(0x228daf),
        x + 1.5 * sin(n),
        y + j,
        z + 1.65 * cos(n),
        0.29,
        0.17,
        0.28,
      );
    }
    if (k % 4 === 0) glow(vents, 0x30fdff, 6, x, y + h + 0.34, z);
  }
  // Keep translucent halos out of the static mesh batch.
  for (let o of [...vents.children]) if (o.isSprite) world.attach(o);
  bake(vents);
  // Outcrops on the canyon walls follow the actual depth contour.
  const cliff = group(world),
    teeth = solid(0x48ded8),
    specks = solid(0x359dcc);
  for (let i = 0; i < 126; i++) {
    let side = i % 2 ? 1 : -1,
      z = -224 - rand() * 168;
    let y = -55 - (depth(0, z) - 58) * rand();
    let left = 0,
      right = 74;
    for (let k = 0; k < 10; k++) {
      let m = (left + right) / 2;
      if (depth(m, z) > -y) left = m;
      else right = m;
    }
    let x = side * left,
      size = rand() * 6 + 3;
    if (abs(x) < 21) continue;
    shape(cliff, rock, 0x244661, x, y, z, size, 1.2 + rand() * 3, size * 0.73);
    for (let j = 0; j < 7; j++) {
      let tip = new V(
        x - side * (size * (0.47 + rand() * 0.44)),
        y + rand() * 4,
        z + (rand() - 0.5) * size,
      );
      bar(
        cliff,
        0x177577,
        tip,
        tip.clone().add(new V(side, -3, 0)),
        0.08,
        0.38,
      );
      shape(
        cliff,
        rock,
        j % 3 ? teeth : specks,
        ...tip.toArray(),
        0.16,
        0.29,
        0.16,
      );
    }
  }
  bake(cliff);
  const jelly = group(world);
  for (let i = 0; i < 23; i++) {
    let x = (i % 2 ? 1 : -1) * (8 + rand() * 14),
      y = -52 - i * 6.9,
      z = -233 - i * 4.3;
    if (i >= 9 && i <= 14) {
      z -= 21;
      x *= 0.81;
    }
    let tint = solid(i % 3 === 0 ? 0xff80aa : 0x52f3e8);
    shape(jelly, rock, tint, x, y, z, 0.74, 0.46, 0.74);
    for (let n = -2; n < 3; n++) {
      let tip = new V(x + 0.2 * n, y, z);
      for (let k = 0; k < 4; k++) {
        let p = tip
          .clone()
          .add(new V(0.17 * sin(k + i + n), -0.56, 0.19 * cos(n + k)));
        bar(jelly, tint, tip, p, 0.043, 0.026);
        tip = p;
      }
    }
    glow(world, i % 3 === 0 ? 0xff4a84 : 0x3afcff, 6, x, y, z);
  }
  bake(jelly);
  let geo = new T.PlaneGeometry(340, 600, 136, 210);
  geo.rotateX(-PI / 2);
  geo.translate(0, 0, -190);
  let pos = geo.attributes.position,
    col = [];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getZ(i),
      y = -depth(x, z);
    pos.setY(i, y);
    let c = new T.Color(0x55aa9d).lerp(
      new T.Color(0x323957),
      smooth(15, 74, -y),
    );
    c.multiplyScalar(0.66 + rand() * 0.4 + 0.13 * sin(z * 0.5 + x * 0.8));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  mesh(
    world,
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  // Tapered coral branches, sponges and cliff outcrops.
  const reefParts = new Map();
  let transform = new T.Object3D();
  function plant(g, c, x, y, z, w, h, b, r = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, b);
    transform.rotation.z = r;
    transform.updateMatrix();
    if (!reefParts.has(g)) reefParts.set(g, []);
    reefParts.get(g).push([transform.matrix.clone(), new T.Color(c)]);
  }
  const stem = new T.CylinderGeometry(0.35, 1, 1, 5);
  for (let i = 0; i < 1320; i++) {
    let z = 70 - rand() * 528,
      x = (rand() - 0.5) * (i % 3 ? 102 : 286),
      y = -depth(x, z);
    if (abs(x) < 5 || abs(z + 154) < 18) continue;
    let s = 0.45 + rand() ** 2 * (abs(x) > 18 ? 4 : 1.7);
    plant(
      rock,
      y < -70 ? 0x303254 : 0x285269,
      x,
      y - 0.55,
      z,
      s * 1.46,
      s,
      s * 1.23,
    );
    if (i % 2 && y > -64) {
      let color = [0xff596e, 0xff8e28, 0x854ac9, 0x0cba99][(i % 8) >> 1];
      for (let j = -2; j <= 2; j++) {
        let h = 0.56 + rand() * 1.8;
        plant(
          stem,
          color,
          x + j * 0.31,
          y + s * 0.54 + 0.28 * h,
          z,
          0.19,
          h,
          0.22,
          -j * 0.32,
        );
        plant(
          rock,
          color,
          x + j * 0.31 + sin(j * 0.32) * h * 0.48,
          y + s * 0.54 + 0.28 * h + cos(j * 0.32) * h * 0.48,
          z,
          0.12,
          0.18,
          0.12,
        );
      }
    } else if (y < -72 && i % 3 === 1) {
      plant(stem, 0x3096ae, x, y + s, z, 0.49, 2.6, 0.46);
    }
  }
  const chunks = [];
  for (let [g, all] of reefParts)
    for (let offset = 0; offset < 6; offset++) {
      const data = all.filter(
        ([mat]) => Math.floor((70 - mat.elements[14]) / 90) === offset,
      );
      if (!data.length) continue;
      let o = new T.InstancedMesh(
        g,
        new T.MeshLambertMaterial({ flatShading: true }),
        data.length,
      );
      data.forEach(([m, c], i) => {
        o.setMatrixAt(i, m);
        o.setColorAt(i, c);
      });
      world.add(o);
      chunks.push([o, 25 - offset * 90]);
    }
  const whales = Array.from({ length: 5 }, () => whale(world)),
    squids = [squid(world, 1.35), squid(world, 0.87), squid(world, 0.66)];
  const shoal = group(world);
  for (let i = 0; i < 65; i++) {
    let x = rand() * 40 - 20,
      y = rand() * 10 - 5,
      z = rand() * 23 - 11;
    shape(shoal, rock, i % 2 ? 0xfbb743 : 0x95edf3, x, y, z, 0.38, 0.16, 0.1);
    shape(shoal, rock, 0xff804a, x - 0.39, y, z, 0.15, 0.19, 0.05);
  }
  bake(shoal);
  let dustGeo = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 1600; i++)
    points.push(rand() * 52 - 26, rand() * 52 - 26, rand() * 52 - 26);
  dustGeo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  let dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      color: 0x99ffff,
      size: 0.043,
      transparent: true,
      opacity: 0.41,
    }),
  );
  world.add(dust);
  return function animate(t, eye) {
    for (let [part, z] of chunks) part.visible = abs(z - eye.z) < 145;
    ship.visible = abs(eye.z + 154) < 122 && eye.y > -156;
    cliff.visible =
      jelly.visible =
      vents.visible =
        eye.z < -119 && eye.z > -492;
    shoal.visible = eye.z > -119 && eye.y > -110;
    let brightness = 1 - smooth(16, 172, -eye.y);
    hemi.intensity = 0.068 + 1.77 * brightness;
    key.intensity = 1.52 * brightness;
    world.fog.color
      .setRGB(0.00035, 0.00085, 0.0039)
      .lerp(new T.Color(0x043951), brightness);
    world.fog.density = 0.026 + 0.002 * (1 - brightness);
    sea.position.copy(eye);
    sea.material.uniforms.lightness.value = brightness;
    sea.material.uniforms.t.value = t;
    for (let i = 0; i < 3; i++)
      dust.position.setComponent(i, Math.round(eye.getComponent(i) / 20) * 20);
    dust.position.y += 2 * sin(0.34 * t);
    dust.rotation.y = t * 0.012;
    whales.forEach(({ root, tail }, i) => {
      let a = t * (i === 0 ? 0.084 : 0.054) + i * 2.6;
      root.scale.setScalar([1.37, 1.09, 1.66, 1.2, 1.4][i]);
      root.position.set(
        28 * sin(a),
        -6.9 + 1.05 * sin(0.4 * t + i),
        -12 - 23 * i - 13 * cos(a),
      );
      root.visible = root.position.distanceTo(eye) < 114;
      root.rotation.y = -Math.atan2(13 * sin(a), 28 * cos(a));
      root.rotation.z = 0.066 * cos(0.46 * t + i);
      tail.rotation.z = 0.35 * sin(t * 1.62 + i);
    });
    shoal.position.set(
      17 * sin(t * 0.16),
      -14 + 1.5 * sin(t * 0.41),
      -18 + 8 * sin(t * 0.2),
    );
    shoal.rotation.y = t * 0.086;
    squids.forEach(({ root, arms }, i) => {
      root.visible = eye.y < -110;
      root.position.set(
        9 * sin(t * 0.16 + i * 2),
        -240 + sin(t * 0.37 + i) * 3 + i * 13,
        -366 - i * 22 + 4 * sin(0.18 * t),
      );
      root.rotation.y = sin(0.16 * t + i) * 0.74;
      root.rotation.z = 0.25 * sin(0.4 * t + i);
      arms.forEach((a, k) => {
        a.rotation.order = "YXZ";
        a.rotation.x = 0.16 * sin(1.49 * t + k);
        a.rotation.z = 0.23 * cos(0.98 * t + k);
      });
    });
    for (let i of finds) {
      i.g.visible = !i.taken && i.p.distanceTo(eye) < 68;
      if (!i.g.visible) continue;
      i.ring.lookAt(eye);
      i.obj.rotation.y = t * 0.82;
      i.obj.position.y = 0.15 * sin(1.6 * t + i.id);
    }
  };
}
