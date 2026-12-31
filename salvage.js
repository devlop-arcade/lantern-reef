import * as T from "three";
import {
  V,
  group,
  shape,
  solid,
  oval,
  mesh,
  box,
  bar,
  bake,
  glow,
  PI,
  TAU,
  sin,
  cos,
  clamp,
  finds,
  depth,
} from "./ocean.js";
// Each recovery has a distinct trace, cover, release mechanism and handling profile.
const profiles = [
  [
    "Coral fan",
    "Trim the base",
    "hold",
    1.4,
    1,
    0xff794a,
    "A tiny colony shelters a translucent shrimp.",
  ],
  [
    "Shell spiral",
    "Wait for the shell to open",
    "time",
    1,
    1,
    0xffd69e,
    "Its chambers form a perfect spiral.",
  ],
  [
    "Sand drift",
    "Pulse away the sand",
    "pulse",
    3,
    1.2,
    0xeff3db,
    "Tooth marks run along the edge of the bone.",
  ],
  [
    "Anchor chain",
    "Unhook the chain",
    "twist",
    2,
    1.4,
    0xeaa745,
    "The casting still bears the name Meridian.",
  ],
  [
    "Rotted case",
    "Free the latch",
    "pulse",
    2,
    1,
    0xf5ba6a,
    "The needle still points north.",
  ],
  [
    "Cable snare",
    "Cut the cables",
    "hold",
    3.1,
    1.6,
    0xcd8339,
    "A worn brass spoke marks the captain’s grip.",
  ],
  [
    "Silt pocket",
    "Catch a lull in the surge",
    "time",
    1,
    1.7,
    0xe8fbfd,
    "A cobalt pattern emerges under the silt.",
  ],
  [
    "Crystal seam",
    "Rock it free",
    "twist",
    3,
    1.2,
    0x5ffaff,
    "A hairline fracture splits the light into two.",
  ],
  [
    "Thermal vent",
    "Grip between vent bursts",
    "time",
    2,
    1.1,
    0xef8fff,
    "The glass holds a bubble of ancient gas.",
  ],
  [
    "Living reef",
    "Separate the root",
    "hold",
    2.2,
    1.4,
    0xff8691,
    "Five branches close as the light fades.",
  ],
  [
    "Bivalve",
    "Ease the valves apart",
    "pulse",
    4,
    1.1,
    0x8dffdb,
    "A blue glow moves inside the pearl.",
  ],
  [
    "Basalt vault",
    "Release the stone",
    "twist",
    4,
    1.5,
    0x87a3ff,
    "Tiny flashes echo the squid’s markings.",
  ],
];
export const smooth = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x));
export function specimen(world, f) {
  const { id, p } = f,
    [cover, task, mode, amount, weight, color, story] = profiles[id];
  const g = group(world, ...p.toArray()),
    obj = group(g),
    base = group(world, ...p.toArray()),
    veil = group(base);
  const stone = new T.DodecahedronGeometry(1),
    gold = 0xe5a148;
  const hoop = (r, t, m) => mesh(obj, new T.TorusGeometry(r, t, 7, 28), m);
  if (id === 0 || id === 9) {
    for (let i = -2; i <= 2; i++) {
      let a = i * 0.66,
        b = new V(0.53 * sin(a), 0.58 * cos(a) - 0.05, 0);
      bar(obj, color, new V(0, -0.43, 0), b, 0.12, 0.064);
      if (id === 0)
        for (let j of [-1, 1])
          bar(
            obj,
            0xff9e4a,
            b,
            b.clone().add(new V(j * 0.11, 0.18, 0)),
            0.06,
            0.012,
          );
      else oval(obj, color, ...b.toArray(), 0.15, 0.18, 0.18);
    }
  } else if (id === 1) {
    oval(obj, 0xed9951, 0, 0, 0, 0.56, 0.52, 0.31);
    let path = Array.from(
      { length: 60 },
      (_, i) =>
        new V(
          0.009 * i * sin(0.26 * i),
          0.009 * i * cos(0.26 * i),
          0.28 - i * 0.0019,
        ),
    );
    mesh(
      obj,
      new T.TubeGeometry(new T.CatmullRomCurve3(path), 60, 0.043, 5),
      color,
    );
  } else if (id === 2) {
    bar(obj, color, new V(-0.51, 0, 0), new V(0.51, 0, 0), 0.11);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        oval(obj, color, i * 0.5, j * 0.09, 0, 0.15, 0.13, 0.12);
  } else if (id === 3) {
    mesh(obj, new T.CylinderGeometry(0.21, 0.49, 0.73, 18), color);
    hoop(0.46, 0.064, gold).rotation.x = PI / 2;
    obj.children[1].position.y = -0.35;
    oval(obj, gold, 0, -0.44, 0, 0.13, 0.13, 0.13);
    hoop(0.12, 0.04, color).position.y = 0.42;
  } else if (id === 4) {
    hoop(0.46, 0.061, color);
    oval(obj, 0xfce7bb, 0, 0, 0, 0.45, 0.45, 0.06);
    shape(
      obj,
      new T.OctahedronGeometry(),
      0xb22d20,
      0,
      0,
      0.079,
      0.08,
      0.41,
      0.03,
    ).rotation.z = -0.41;
    hoop(0.107, 0.025, gold).position.y = 0.57;
  } else if (id === 5) {
    hoop(0.46, 0.06, color);
    for (let k = 0; k < 4; k++)
      box(obj, color, 0, 0, 0, 0.061, 1.3, 0.061).rotation.z = (k * PI) / 4;
    oval(obj, gold, 0, 0, 0, 0.14, 0.14, 0.12);
  } else if (id === 6) {
    oval(obj, color, 0, 0, 0, 0.4, 0.5, 0.38);
    hoop(0.21, 0.074, 0x2e61cc).rotation.x = PI / 2;
    obj.children[1].position.y = 0.44;
    mesh(obj, new T.CylinderGeometry(0.2, 0.24, 0.29, 14), color, 0, 0.36, 0);
    hoop(0.4, 0.03, 0x31579a).rotation.x = PI / 2;
  } else if (id === 10) {
    oval(obj, solid(color), 0, 0, 0, 0.32, 0.32, 0.32);
  } else {
    for (let k = -1; k <= 1; k++)
      shape(
        obj,
        id === 7 ? new T.OctahedronGeometry() : stone,
        k ? color : 0xc9faff,
        0.25 * k,
        0,
        0,
        0.21,
        0.63 - Math.abs(k) * 0.23,
        0.19,
      ).rotation.z = -k * 0.31;
  }
  bake(obj);
  // Cover sits at the pickup, separate from the object so it stays behind.
  const floor = id === 4 || id === 5 ? -46.35 : -depthAt(p);
  const h = Math.max(0.4, p.y - floor);
  if (id === 4 || id === 5 || id === 3) {
    box(base, 0x58412c, 0, -h / 2 - 0.26, 0, 3.75, h - 0.36, 1.64);
    for (let i of [-1, 1])
      box(base, 0x976347, i * 0.73, -0.41, 0, 0.14, 0.49, 1.4);
  } else {
    const tint = id > 6 ? 0x2e364e : 0x355865;
    shape(base, stone, tint, 0, -h - 0.42, 0, 2.3, h, 1.85);
    // A flat shelf connects the hiding place and its inhabitants to the bottom.
    mesh(
      base,
      new T.CylinderGeometry(1.93, 2.35, h - 0.38, 10),
      tint,
      0,
      -0.59 - (h - 0.38) * 0.5,
      0,
    );
    for (let j = 0; j < 7; j++)
      shape(
        base,
        stone,
        j % 2 ? tint : 0x405969,
        1.74 * sin(j),
        -0.58,
        1.56 * cos(j),
        0.53,
        0.17 + 0.06 * (j % 3),
        0.49,
      );
  }
  bake(base);
  base.add(veil);
  for (let i = 0; i < 8; i++) {
    let a = (i - 3.5) * 0.32,
      r = 0.73 + 0.16 * sin(i * 3 + id);
    if ([0, 5, 9].includes(id)) {
      let top = new V(
        r * sin(a) + 0.21 * cos(i + id),
        0.45 + 0.3 * sin(i),
        r * cos(a),
      );
      bar(
        veil,
        id === 5 ? 0x835234 : 0x26755d,
        new V(r * sin(a), -0.81, r * cos(a)),
        top,
        0.14,
        0.03,
      );
    } else if ([3, 4].includes(id))
      box(veil, 0x745242, 0.21 * (i - 3.5), -0.12, 0.59, 0.19, 0.97, 0.14);
    else
      shape(
        veil,
        stone,
        [1, 10].includes(id) ? 0x746080 : id > 6 ? 0x334360 : 0x8a846f,
        r * sin(a),
        -0.33 + 0.1 * sin(i + id),
        r * cos(a),
        0.29,
        0.48 + 0.16 * cos(i),
        0.28,
      );
  }
  bake(veil);
  const halo = glow(g, color, 2.2),
    beam = mesh(
      base,
      new T.RingGeometry(0.96, 1, 54),
      new T.MeshBasicMaterial({
        color: 0x76ffda,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
  beam.position.z = 1;
  Object.assign(f, {
    cover,
    task,
    mode,
    amount,
    weight,
    color,
    story,
    g,
    obj,
    base,
    veil,
    beam,
    halo,
  });
}
function depthAt(p) {
  return depth(p.x, p.z);
}
export function survey(s) {
  for (let f of finds) {
    let nearby = s.p.distanceToSquared(f.p) < 65 ** 2,
      scanning = s.scan?.item === f,
      locked = s.lock === f;
    f.g.visible = nearby && !f.taken;
    f.base.visible = nearby;
    if (!nearby) continue;
    f.obj.visible = locked || (scanning && s.scan.u > 0.33);
    f.halo.visible = locked || scanning;
    f.beam.visible = scanning;
    let u = scanning ? s.scan.u : locked || f.taken ? 1 : 0;
    const reveal = smooth(u);
    if ([3, 4].includes(f.id)) f.veil.position.x = -1.83 * reveal;
    if ([1, 10].includes(f.id)) f.veil.rotation.x = -1.33 * reveal;
    f.veil.scale.y = 1 - 0.76 * reveal;
    f.veil.position.y = -0.5 * smooth(u);
    f.veil.rotation.y = [1, 4, 10].includes(f.id) ? smooth(u) * 2.65 : 0;
    if (scanning) {
      f.beam.scale.setScalar(0.15 + 1.41 * ((u * 3) % 1));
      f.beam.material.opacity = 1 - ((u * 3) % 1);
      f.beam.lookAt(s.p);
    }
    if (!s.arm || s.arm.item !== f) {
      f.g.position.copy(f.p);
      f.g.scale.setScalar(0.71);
      f.obj.rotation.y = locked ? 0.22 * sin(s.t) : 0.21;
      f.obj.rotation.z = 0;
    }
  }
}
export function beginGrip(s) {
  const item = s.lock;
  s.arm = {
    item,
    phase: "approach",
    time: s.t,
    progress: 0,
    step: 0,
    last: -10,
    turn: 0,
    window: false,
  };
}
export function operate(s, signal) {
  const a = s.arm;
  if (!a || a.phase !== "release") return;
  const f = a.item;
  if (f.mode === "hold") return;
  if (f.mode === "time" && !a.window) {
    signal("Wait for the green band", 0.65);
    return;
  }
  if (s.t - a.last < 0.26) return;
  a.last = s.t;
  a.step++;
  a.progress = a.step / f.amount;
}
export function claw(cab) {
  const root = group(cab),
    steel = solid(0x7598a5),
    dark = solid(0x18303c),
    orange = solid(0xe8902e);
  const wrist = group(root),
    jaws = [],
    links = [];
  for (let i = 0; i < 3; i++) {
    let o = group(wrist);
    o.rotation.z = (TAU * i) / 3;
    let digit = group(o, 0, 0.11, 0);
    bar(digit, orange, new V(), new V(0, 0.21, -0.42), 0.066, 0.049);
    bar(
      digit,
      steel,
      new V(0, 0.21, -0.42),
      new V(0, 0.06, -0.68),
      0.058,
      0.02,
    );
    oval(digit, dark, 0, 0.21, -0.42, 0.075, 0.075, 0.075);
    jaws.push(digit);
    let link = group(root);
    bar(
      link,
      i === 1 ? steel : dark,
      new V(),
      new V(0, 0, -1),
      0.085 - i * 0.014,
    );
    bar(link, orange, new V(0, 0, -0.12), new V(0, 0, -0.2), 0.093 - i * 0.014);
    links.push(link);
  }
  bar(wrist, steel, new V(0, 0, 0.22), new V(), 0.093, 0.21);
  bar(wrist, orange, new V(), new V(0, 0, -0.06), 0.22);
  // Sediment, bubbles or fragments expelled by the jaws.
  const debris = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial(),
    72,
  );
  debris.frustumCulled = false;
  root.add(debris);
  const flake = new T.Object3D();
  function plume(a, tip, elapsed) {
    let f = a.item;
    const pulse = f.mode === "pulse",
      swirl = f.mode === "twist",
      bubbles = f.mode === "time";
    let age = pulse ? a.time + elapsed - a.last : elapsed;
    if (pulse && age > 1.2) return;
    debris.visible = true;
    debris.material.color.set(
      bubbles ? 0x9cf9ff : swirl ? f.color : pulse ? 0xdaba88 : 0x72c988,
    );
    for (let i = 0; i < 72; i++) {
      let t = pulse
        ? clamp(age * 0.84 - i / 360, 0, 1)
        : (age * 0.64 + i / 72) % 1;
      let angle = i * 51.7 + (swirl ? t * 6 : 0);
      let r = 0.17 + t * (pulse ? 1.59 : 0.63);
      flake.position.copy(tip);
      flake.position.x += r * cos(angle);
      flake.position.z += r * sin(angle) - 0.41;
      flake.position.y +=
        t * (bubbles ? 2.6 : 0.69) + (sin(t * PI) * (i % 7)) / 13 - 0.31;
      flake.scale.setScalar((0.014 + 0.007 * (i % 4)) * sin(t * PI));
      flake.rotation.set(t * 3, angle, t * 4);
      flake.updateMatrix();
      debris.setMatrixAt(i, flake.matrix);
    }
    debris.instanceMatrix.needsUpdate = true;
  }
  const base = new V(1.14, -0.98, -1.39),
    home = new V(1.22, -1.12, -1.85),
    axis = new V(0, 0, -1);
  function animate(s, dt, fx, finish) {
    debris.visible = false;
    let tip = home.clone(),
      spread = 0.08,
      spin = 0;
    let a = s.arm;
    if (a) {
      let f = a.item,
        elapsed = s.t - a.time;
      const phase = (name) => {
        a.phase = name;
        a.time = s.t;
        fx("motor");
      };
      let dest = cab.worldToLocal(f.p.clone()),
        dir = dest.clone().sub(base).normalize();
      let target = dest.clone().addScaledVector(dir, -0.49);
      let reach = 1,
        pull = 0;
      if (a.phase === "approach") {
        let u = clamp(elapsed / (2.5 + f.weight * 0.8), 0, 1);
        reach = 0.85 * smooth(u * 1.65) + 0.15 * smooth((u - 0.59) / 0.41);
        spread = 0.19 + 0.39 * smooth(u * 2);
        if (u >= 1) phase("release");
      } else if (a.phase === "release") {
        let q = (a.meter =
          0.5 - 0.5 * cos(elapsed * (1.95 + 0.15 * (f.id % 4))));
        a.window = q > 0.62;
        if (f.mode === "hold" && s.held.has("claw"))
          a.progress = Math.min(1, a.progress + dt / f.amount);
        if (f.mode === "twist")
          a.turn += (a.step * PI * 0.7 - a.turn) * Math.min(1, dt * 5);
        spin = a.turn;
        spread =
          0.46 -
          0.3 * a.progress +
          (f.mode === "pulse" ? 0.13 * sin(elapsed * 6) : 0);
        if (f.mode === "time") spread = 0.3 + 0.22 * q;
        f.obj.rotation.z = spin;
        if (a.progress >= 1) phase("grip");
      } else if (a.phase === "grip") {
        spread = 0.24 - 0.22 * smooth(elapsed / 0.84);
        spin = a.turn;
        f.obj.rotation.z = spin;
        if (elapsed > 0.92) {
          phase("return");
          fx("clamp");
        }
      } else {
        spin = a.turn;
        spread = 0.02;
        pull = smooth(elapsed / (2.75 * f.weight + 0.65));
        reach = 1 - pull;
      }
      tip.lerp(target, reach);
      if (a.phase === "release") plume(a, tip, s.t - a.time);
      if (pull) {
        tip.y += sin(pull * PI) * (0.36 + f.weight * 0.27);
        tip.x += sin(pull * PI) * 0.19 * (f.id % 2 ? 1 : -1);
        let pin = tip
          .clone()
          .addScaledVector(tip.clone().sub(base).normalize(), 0.49);
        f.g.position.copy(cab.localToWorld(pin));
        f.g.scale.setScalar(0.71 - 0.38 * pull);
        f.obj.rotation.z = spin + pull * 0.6;
        if (pull >= 1) finish(f);
      }
    }
    let delta = tip.clone().sub(base),
      len = delta.length(),
      unit = delta.normalize();
    wrist.position.copy(tip);
    wrist.quaternion.setFromUnitVectors(axis, unit);
    wrist.rotateZ(spin);
    jaws.forEach((j) => (j.rotation.x = spread));
    links.forEach((o, i) => {
      o.position.copy(base).addScaledVector(unit, (i * len) / 3);
      o.quaternion.setFromUnitVectors(axis, unit);
      o.scale.z = len / 3 + 0.012;
    });
  }
  return { root, animate };
}
