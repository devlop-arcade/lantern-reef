import * as T from "three";
import {
  group,
  mesh,
  bar,
  box,
  oval,
  solid,
  bake,
  V,
  PI,
  TAU,
  cos,
  sin,
  clamp,
  glow,
} from "./ocean.js";
// Use the same printed legends for the raised switches and the screen controls.
function buildSwitches(panel) {
  const width = panel.geometry.parameters.width,
    pixel = width / 1664;
  const caps = [];
  const barrel = solid(0x14222b);
  for (let [key, x, y, w, h, round] of [
    ["lights", 498, 81, 155, 56],
    ["camera", 498, 169, 155, 56],
    ["item", 1258, 69, 321, 63],
    ["scan", 1174, 167, 83, 83, true],
    ["claw", 1341, 167, 83, 83, true],
    ["rise", 1627, 85, 35, 62],
    ["dive", 1627, 167, 35, 62],
  ]) {
    let root = group(panel, (x - 832) * pixel, (126 - y) * pixel, 0);
    const face = round
      ? new T.CircleGeometry((w * pixel) / 2, 32)
      : new T.PlaneGeometry(w * pixel, h * pixel);
    const uv = face.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (x + w * (uv.getX(i) - 0.5)) / 1664,
        1 - (y + h * (0.5 - uv.getY(i))) / 252,
      );
    let cap = mesh(root, face, panel.material, 0, 0, 0.023);
    cap.userData.control = key;
    if (round) {
      mesh(
        root,
        new T.CylinderGeometry(
          (w * pixel) / 2,
          (w * pixel) / 2 + 0.004,
          0.023,
          32,
          1,
          true,
        ),
        barrel,
        0,
        0,
        0.0115,
      ).rotation.x = PI / 2;
    } else box(root, barrel, 0, 0, 0.011, w * pixel, h * pixel, 0.022);
    caps.push({ key, root });
  }
  return (s) => {
    for (let { key, root } of caps) root.scale.z = s.held.has(key) ? 0.24 : 1;
  };
}
export function cabin(cab, panel) {
  const switches = buildSwitches(panel);

  const frame = group(cab),
    shell = group(frame),
    aft = group(frame, 0, 0, 1.56);
  aft.rotation.y = PI;
  const hull = 0x142633,
    steel = 0x3a5260,
    edge = 0x758e95,
    black = 0x08151e,
    brass = 0xbc873d,
    rubber = 0x1c2f35;
  // Broad glass canopy. The structural ribs sweep back beyond the seat.
  box(shell, solid(hull), 0, -1.23, 0, 3.88, 0.18, 3.75);
  box(shell, solid(hull), 0, 1.44, 0.32, 3.9, 0.13, 3.36);
  box(shell, solid(black), 0, 0.08, 1.73, 3.94, 2.9, 0.22);
  const strip = solid(0x7df4d5);
  for (let side of [-1, 1]) {
    const point = (i) =>
      new V(
        side * (1.45 + 0.42 * sin((i * PI) / 12)),
        -1.16 + (2.58 * i) / 12,
        -1.24 + 0.31 * sin((i * PI) / 12),
      );
    for (let i = 0; i < 12; i++) {
      let a = point(i),
        b = point(i + 1);
      bar(shell, solid(hull), a, b, 0.087);
      if (i % 3 === 1)
        bar(shell, solid(steel), a, a.clone().lerp(b, 0.34), 0.105);
    }
    for (let y of [-0.88, 1.25]) {
      bar(
        shell,
        solid(steel),
        new V(side * 1.46, y, -1.24),
        new V(side * 1.77, y, 1.62),
        0.079,
      );
      bar(
        shell,
        solid(black),
        new V(side * 1.52, y - 0.088, -1.22),
        new V(side * 1.84, y - 0.088, 1.62),
        0.044,
      );
    }
    box(shell, solid(hull), side * 1.77, 0.03, 1.06, 0.24, 2.79, 1.52);
    bar(
      shell,
      solid(edge),
      new V(side * 1.59, -1.17, 0.28),
      new V(side * 1.72, 1.36, 0.28),
      0.069,
    );
    box(shell, solid(steel), side * 1.39, -0.97, -0.14, 0.83, 0.55, 2.51);
    box(shell, solid(black), side * 1.34, -0.69, -0.21, 0.78, 0.063, 2.28);
    for (let j = 0; j < 12; j++)
      box(
        shell,
        solid(j === 2 ? 0xf4b448 : steel),
        side * 1.33,
        -0.651,
        -0.29 + j * 0.062,
        0.49,
        0.03,
        0.039,
      );
    for (let y of [-0.42, 1.0]) {
      box(shell, solid(hull), side * 1.66, y, 0.95, 0.185, 0.29, 1.13);
      box(shell, strip, side * 1.55, y, 0.95, 0.024, 0.038, 0.85);
    }
    for (let j = 0; j < 3; j++) {
      let x = side * (1.48 - j * 0.17);
      bar(
        shell,
        solid(j === 1 ? brass : steel),
        new V(x, -1.1, 1.38),
        new V(x, 1.38, 1.38),
        0.065,
      );
      for (let y of [-0.87, 0.84, 1.15])
        bar(
          shell,
          solid(edge),
          new V(x, y, 1.38),
          new V(x, y + 0.062, 1.38),
          0.087,
        );
    }
    // Padded seat and armrests, with the release visible over the low back.
    box(shell, solid(rubber), side * 0.41, -0.41, 0.02, 0.117, 0.13, 0.69);
    bar(
      shell,
      solid(steel),
      new V(side * 0.4, -0.78, 0.19),
      new V(side * 0.4, -0.43, 0.19),
      0.04,
    );
    if (side === 1)
      for (let j = 0; j < 7; j++)
        box(
          shell,
          solid(j % 2 ? 0x1c333b : 0x213c47),
          0,
          -0.68 + j * 0.065,
          0.42,
          0.71,
          0.062,
          0.13,
        );
  }
  box(shell, solid(black), 0, -0.68, 0, 0.84, 0.14, 0.71);
  box(shell, solid(steel), 0, -0.94, 0.1, 0.49, 0.56, 0.42);
  box(shell, solid(hull), 0, -1.056, -1.23, 2.15, 0.4, 0.59);
  let dash = box(shell, solid(steel), 0, -0.75, -1.23, 1.98, 0.36, 0.124);
  dash.rotation.x = -0.54;
  panel.position.set(0, -0.686, -1.13);
  panel.rotation.x = -0.54;
  // Light strips and rails behind and under the console.
  for (let side of [-1, 1]) {
    bar(
      shell,
      solid(steel),
      new V(side * 1.06, -0.87, -1.25),
      new V(side * 1.02, -0.66, -1.17),
      0.045,
    );
    bar(
      shell,
      solid(brass),
      new V(side * 1.02, -0.66, -1.17),
      new V(side * 1.02, -0.51, -1.32),
      0.035,
    );
    box(shell, strip, side * 0.73, -0.918, -0.919, 0.44, 0.015, 0.012);
  }
  // Recessed ventilation slots, shock mounts and an inset status rail.
  for (let side of [-1, 1]) {
    const x = side * 0.57;
    box(shell, solid(black), x, -0.998, -0.922, 0.84, 0.2, 0.032);
    for (let j = 0; j < 10; j++)
      box(
        shell,
        solid(steel),
        x - 0.314 + j * 0.07,
        -0.998,
        -0.899,
        0.031,
        0.14,
        0.025,
      );
    for (let a of [-1, 1])
      oval(
        shell,
        solid(edge),
        x + a * 0.39,
        -0.998,
        -0.905,
        0.015,
        0.015,
        0.015,
      );
    bar(
      shell,
      solid(black),
      new V(side * 1.028, -0.63, -1.2),
      new V(side * 1.016, -0.548, -1.283),
      0.038,
    );
    // Struts curve into the corners without crossing the viewing area.
    const curve = (i) =>
      new V(side * (1.76 - 0.27 * (i / 8) ** 2), 0.17 + 0.124 * i, -1.49);
    for (let i = 0; i < 8; i++) {
      const a = curve(i),
        b = curve(i + 1);
      bar(shell, solid(hull), a, b, 0.072);
      bar(
        shell,
        solid(steel),
        a.add(new V(-side * 0.048, 0, 0.032)),
        b.add(new V(-side * 0.048, 0, 0.032)),
        0.02,
      );
    }
    bar(shell, solid(hull), curve(0), new V(1.71 * side, -0.86, -1.35), 0.072);
    bar(shell, solid(hull), curve(8), new V(1.39 * side, 1.395, -1.31), 0.072);
  }
  box(shell, solid(steel), 0, -0.975, -0.918, 0.245, 0.139, 0.021);
  for (let j = 0; j < 3; j++)
    oval(
      shell,
      j === 2 ? solid(brass) : strip,
      (j - 1) * 0.072,
      -0.975,
      -0.889,
      0.02,
      0.02,
      0.02,
    );
  // Bake fixed cabin lighting so trim stays legible even at maximum depth.
  function finishMetal(node) {
    bake(node);
    for (let part of node.children) {
      let { normal, color, position } = part.geometry.attributes;
      for (let i = 0; i < normal.count; i++) {
        let light =
          0.44 +
          0.56 *
            Math.max(
              0,
              normal.getY(i) * 0.83 +
                normal.getZ(i) * 0.48 -
                normal.getX(i) * 0.29,
            );
        let edge = Math.pow(
          Math.max(
            0,
            0.42 * normal.getY(i) +
              0.88 * normal.getZ(i) -
              0.21 * normal.getX(i),
          ),
          18,
        );
        let falloff = 1 - 0.13 * Math.abs(position.getX(i));
        for (let j = 0; j < 3; j++) {
          let k = 3 * i + j;
          color.array[k] = (color.array[k] * light + 0.074 * edge) * falloff;
        }
      }
    }
  }
  finishMetal(shell);
  // Rear pressure hatch and glass-guarded emergency trip.
  const hatch = group(aft);
  function rim(x, y, z, r, d, c) {
    mesh(hatch, new T.TorusGeometry(r, d, 6, 36), solid(c), x, y, z);
  }
  rim(0.49, 0.25, 0.008, 0.723, 0.087, hull);
  rim(0.49, 0.25, 0.055, 0.612, 0.044, steel);
  for (let i = 0; i < 16; i++)
    oval(
      hatch,
      solid(edge),
      0.49 + 0.687 * sin((i * PI) / 8),
      0.25 + 0.687 * cos((i * PI) / 8),
      0.09,
      0.032,
      0.032,
      0.033,
    );
  rim(0.49, 0.24, 0.12, 0.27, 0.032, brass);
  for (let i = 0; i < 3; i++)
    box(hatch, solid(brass), 0.49, 0.24, 0.1, 0.046, 0.53, 0.042).rotation.z =
      (i * PI) / 3;
  box(hatch, solid(steel), -0.56, 0.15, 0.045, 0.65, 1.05, 0.13);
  box(hatch, solid(0x772620), -0.56, 0.15, 0.123, 0.58, 0.986, 0.06);
  box(hatch, solid(black), -0.56, 0.13, 0.16, 0.49, 0.65, 0.06);
  box(hatch, solid(steel), -0.56, 0.12, 0.2, 0.07, 0.53, 0.026);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      oval(
        hatch,
        solid(edge),
        -0.56 + 0.27 * i,
        0.15 + 0.438 * j,
        0.157,
        0.021,
        0.021,
        0.019,
      );
  for (let i = 0; i < 10; i++)
    box(
      hatch,
      solid(i % 2 ? black : 0xfbb43b),
      -0.78 + 0.049 * i,
      -0.28,
      0.17,
      0.049,
      0.055,
      0.013,
    ).rotation.z = -0.3;
  finishMetal(hatch);
  function placard(text, width, height, x, y, z, color) {
    let c = document.createElement("canvas");
    c.width = 768;
    c.height = 128;
    let ctx = c.getContext("2d");
    ctx.fillStyle = "#0b171e";
    ctx.fillRect(0, 0, 768, 128);
    ctx.fillStyle = color;
    ctx.font = "bold 82px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, 384, 94, 734);
    let tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return mesh(
      aft,
      new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map: tex, fog: false }),
      x,
      y,
      z,
    );
  }
  placard("RESET RUN", 0.48, 0.085, -0.56, 0.553, 0.172, "#ffb1a3");
  placard("LR–07    /    AFT", 0.69, 0.115, 0.48, 0.68, 0.14, "#c4cfc9");
  const pullHint = placard(
    "PULL DOWN",
    0.48,
    0.077,
    -0.56,
    -0.193,
    0.19,
    "#ffcc89",
  );
  const resetHint = placard(
    "BREAK GLASS",
    0.472,
    0.08,
    -0.56,
    0.071,
    0.45,
    "#ffe7b2",
  );
  const lever = group(aft, -0.56, 0.12, 0.23);
  bar(lever, solid(edge), new V(), new V(0, 0.182, 0.13), 0.028);
  bar(
    lever,
    solid(0xec4b32),
    new V(-0.16, 0.182, 0.13),
    new V(0.16, 0.182, 0.13),
    0.05,
  );
  const cover = box(
    aft,
    new T.MeshBasicMaterial({
      color: 0x87dfff,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
    }),
    -0.56,
    0.13,
    0.434,
    0.49,
    0.65,
    0.018,
  );
  const shardGroup = group(aft, -0.56, 0.13, 0.44);
  for (let i = 0; i < 23; i++) {
    let shard = mesh(
      shardGroup,
      new T.OctahedronGeometry(0.047),
      new T.MeshBasicMaterial({
        color: 0xaaf6ff,
        transparent: true,
        opacity: 0.72,
      }),
    );
    shard.scale.set(1, 1.45, 0.14);
  }
  const beacon = solid(0x74231a),
    red = glow(aft, 0xff311e, 0.92, -0.56, 0.79, 0.19);
  box(aft, beacon, -0.56, 0.79, 0.068, 0.29, 0.115, 0.16);
  const warning = mesh(
    cab,
    new T.SphereGeometry(2.6, 20, 14),
    new T.MeshBasicMaterial({
      side: T.BackSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    }),
  );
  warning.renderOrder = 999;
  const leverTarget = box(
    aft,
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    -0.56,
    0.16,
    0.375,
    0.48,
    0.59,
    0.12,
  );
  const border = group(aft);
  for (let i of [-1, 1])
    box(
      border,
      solid(0xb5e3ee),
      -0.56 + i * 0.245,
      0.13,
      0.442,
      0.008,
      0.65,
      0.01,
    );
  return {
    frame,
    warning,
    hit(ray, s) {
      let h = ray.intersectObject(s.broken ? leverTarget : cover, false)[0];
      if (h) return { key: s.broken ? "lever" : "glass", distance: h.distance };
    },
    tick(s) {
      switches(s);
      let elapsed = s.t - s.brokenAt;
      pullHint.visible = s.broken && !s.emergency;
      resetHint.visible = border.visible = cover.visible = !s.broken;
      shardGroup.visible = s.broken && elapsed < 0.8;
      if (shardGroup.visible)
        shardGroup.children.forEach((o, i) => {
          o.position.set(
            0.225 * sin(i * 12) + sin(i) * elapsed * 0.52,
            0.28 * cos(i * 8) - elapsed * elapsed * 2.7,
            0.16 * elapsed,
          );
          o.rotation.set(i + elapsed * 7, i * 0.1 + elapsed * 3, i * 2);
        });
      lever.rotation.x = 2.03 * s.pull;
      let flash = s.emergency
        ? 0.5 + 0.5 * cos((s.t - s.emergency) * TAU * 1.35)
        : 0;
      red.visible = s.broken;
      red.material.opacity = s.emergency ? flash : 0.27;
      beacon.color.set(s.broken ? 0xff321a : 0x74231a);
      warning.visible = !!s.emergency;
      if (s.emergency) {
        let time = s.t - s.emergency;
        warning.material.color.set(time < 2.2 ? 0xea220e : 0x000000);
        warning.material.opacity =
          time < 2.2 ? 0.06 + 0.29 * flash : clamp((time - 2.2) / 1.15, 0, 1);
      }
    },
  };
}
