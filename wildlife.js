import * as T from "three";
import {
  V,
  TAU,
  PI,
  abs,
  sin,
  cos,
  shape,
  oval,
  bar,
  solid,
  bake,
  group,
  finds,
} from "./ocean.js";
import { smooth } from "./salvage.js";
function crab(parent) {
  let root = group(parent),
    body = group(root),
    feet = [],
    claws = [];
  let shell = 0xd04019,
    bright = 0xf87936;
  oval(body, shell, 0, 0.24, 0, 0.43, 0.21, 0.33);
  for (let side of [-1, 1]) {
    let legs = group(root),
      pincer = group(root, side * 0.45, 0.24, 0.27);
    feet.push(legs);
    claws.push(pincer);
    for (let i = 0; i < 4; i++) {
      let k = new V(side * (0.53 + 0.08 * sin(i)), 0.27, 0.18 - i * 0.17);
      bar(legs, shell, new V(0, 0.19, 0), k, 0.065, 0.051);
      bar(
        legs,
        bright,
        k,
        new V(side * 0.78, 0, 0.23 - i * 0.22),
        0.051,
        0.018,
      );
    }
    oval(body, 0x1b1021, side * 0.18, 0.395, 0.18, 0.075, 0.085, 0.072);
    oval(body, solid(0xffffc5), side * 0.18, 0.42, 0.24, 0.023, 0.03, 0.023);
    bar(
      pincer,
      shell,
      new V(-side * 0.2, 0, -0.21),
      new V(0, 0.13, 0.14),
      0.058,
    );
    oval(pincer, bright, 0, 0.16, 0.14, 0.13, 0.14, 0.17);
    bar(
      pincer,
      bright,
      new V(0, 0.22, 0.21),
      new V(-side * 0.11, 0.3, 0.37),
      0.083,
      0.02,
    );
    bar(
      pincer,
      bright,
      new V(0, 0.14, 0.21),
      new V(-side * 0.12, 0.12, 0.37),
      0.063,
      0.015,
    );
    bake(legs);
    bake(pincer);
  }
  bake(body);
  return {
    root,
    tick(t) {
      feet.forEach((leg, i) => {
        leg.rotation.y = 0.14 * sin(15 * t + i * PI);
        claws[i].rotation.x = 0.32 * sin(t * 2.3 + i * 2);
      });
    },
  };
}
function eel(parent) {
  const root = group(parent),
    head = group(root),
    tail = [];
  oval(head, 0x3e9167, 0, 0, 0, 0.18, 0.2, 0.37);
  oval(head, 0x203526, 0, -0.051, 0.26, 0.16, 0.044, 0.18);
  oval(head, 0x9ec54d, 0, -0.105, 0.21, 0.15, 0.049, 0.2);
  for (let side of [-1, 1])
    oval(head, solid(0xffca53), 0.14 * side, 0.087, 0.13, 0.042, 0.042, 0.057);
  bake(head);
  let geo = new T.SphereGeometry(1, 8, 6),
    skin = new T.MeshLambertMaterial({ color: 0x598743 });
  for (let i = 0; i < 15; i++) {
    let r = 0.174 - i * 0.0096;
    tail.push(shape(root, geo, skin, 0, 0, 0, r, r * 1.08, 0.24));
  }
  return {
    root,
    tick(t) {
      let x = (i) => 0.29 * sin(t * 3 + i * 0.61),
        y = (i) => 0.1 * cos(i * 0.28 + t * 1.9);
      head.position.set(x(0), y(0), 0);
      head.rotation.y = -0.72 * cos(t * 3);
      tail.forEach((o, i) => {
        o.position.set(x(i + 1), y(i + 1), -(i + 1) * 0.2);
        o.rotation.y = -0.72 * cos(t * 3 + (i + 1) * 0.61);
      });
    },
  };
}
export function wildlife(world) {
  const fishGeometry = new T.IcosahedronGeometry(1),
    n = 66;
  const school = new T.InstancedMesh(
    fishGeometry,
    new T.MeshLambertMaterial({ flatShading: true }),
    n * 2,
  );
  const tmp = new T.Object3D(),
    forward = new V(),
    origin = new V(),
    local = new V(),
    up = new V(0, 1, 0);
  school.frustumCulled = false;
  world.add(school);
  const members = Array.from({ length: n }, (_, i) => {
    school.setColorAt(
      2 * i,
      new T.Color([0xfeb03f, 0x61ceef, 0xc4fff9][i % 3]),
    );
    school.setColorAt(2 * i + 1, new T.Color(0xff954c));
    return {
      x: 14 * sin(i * 32.7),
      y: 4.1 * cos(i * 13.4),
      z: 9 * sin(i * 75.6),
      flee: new V(),
      cool: 0,
    };
  });
  const crabs = [crab(world), crab(world)],
    moray = eel(world);
  const wake = new T.BufferGeometry(),
    bits = new Float32Array(420 * 3);
  wake.setAttribute("position", new T.BufferAttribute(bits, 3));
  const disk = document.createElement("canvas");
  disk.width = disk.height = 32;
  const ctx = disk.getContext("2d");
  ctx.beginPath();
  ctx.arc(16, 16, 13, 0, TAU);
  ctx.fillStyle = "#ffffff4f";
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(10, 10, 3, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  const foam = new T.Points(
    wake,
    new T.PointsMaterial({
      map: new T.CanvasTexture(disk),
      color: 0xb9fffc,
      size: 0.094,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  foam.frustumCulled = false;
  world.add(foam);
  let event = null,
    whaleReady = 4,
    squidReady = 0,
    previousPower = 0;
  function place(o, x, y, z, s) {
    o.position.set(x, y, z).applyAxisAngle(up, s.yaw).add(s.p);
  }
  function reset() {
    event = null;
    whaleReady = 4;
    squidReady = 0;
    previousPower = 0;
    members.forEach((m) => {
      m.flee.setScalar(0);
      m.cool = 0;
    });
  }
  function tick(s, dt, { whales, squids }, fx) {
    let { t, p, yaw, lights } = s;
    forward.set(-sin(yaw), 0, -cos(yaw));
    school.visible = p.y > -71;
    if (school.visible) {
      let reef = p.z > -110;
      origin.set(
        9 * sin(t * 0.38),
        reef ? -13 : -40,
        reef ? -16 + 7 * cos(t * 0.27) : -193,
      );
      for (let i = 0; i < n; i++) {
        let f = members[i],
          dir = cos(t * 0.38) > 0 ? 1 : -1;
        tmp.position
          .set(f.x + sin(t + i), f.y + 0.6 * sin(i + t), f.z)
          .add(origin)
          .add(f.flee);
        local.copy(tmp.position).sub(p);
        let d = local.length(),
          inBeam = local.dot(forward) > d * (lights === 2 ? 0.79 : 0.91);
        if (
          lights &&
          inBeam &&
          d < lights * 18 &&
          (t > f.cool || lights > previousPower)
        ) {
          let side = Math.sign(local.x * forward.z - local.z * forward.x) || 1;
          f.flee.x += forward.z * side * (4 + (i % 6)) * dt * 9;
          f.flee.z -= forward.x * side * (4 + (i % 6)) * dt * 9;
          f.flee.y += Math.sign(local.y) * dt * 27;
          f.cool = t - 0.01;
        } else {
          if (f.cool > 0 && f.cool < t && t - f.cool < 0.2) f.cool = t + 2.7;
          f.flee.multiplyScalar(Math.exp(-dt * 0.43));
        }
        tmp.rotation.y =
          (f.flee.lengthSq() > 0.5
            ? Math.atan2(-f.flee.z, f.flee.x)
            : dir === 1
              ? 0
              : PI) +
          0.14 * sin(10 * t + i);
        tmp.scale.set(0.34, 0.155, 0.083);
        tmp.updateMatrix();
        school.setMatrixAt(i * 2, tmp.matrix);
        tmp.translateX(-0.35);
        tmp.scale.set(0.12, 0.17, 0.045);
        tmp.updateMatrix();
        school.setMatrixAt(i * 2 + 1, tmp.matrix);
      }
      school.instanceMatrix.needsUpdate = true;
    }
    previousPower = lights;
    // Animals inhabit the rubble around the nearest survey patch.
    const near = finds.reduce((a, f) =>
      a.p.distanceToSquared(p) < f.p.distanceToSquared(p) ? a : f,
    );
    const visible = near.p.distanceTo(p) < 24;
    crabs.forEach(({ root, tick }, i) => {
      root.visible =
        visible && (!i || near.id % 3 === 0) && near.id !== 5 && near.id !== 8;
      if (!root.visible) return;
      let direction = i ? 1 : -1,
        phase = t * 1.2 + i * PI + near.id;
      root.position
        .copy(near.p)
        .add(
          new V(
            direction * (1.15 + sin(phase) * 0.49),
            [3, 4].includes(near.id) ? -0.44 : -0.59,
            0.24 + 0.19 * cos(phase),
          ),
        );
      root.rotation.y = -direction * 0.47;
      tick(t + i);
    });
    moray.root.visible = visible && near.id % 3 !== 1;
    if (moray.root.visible) {
      moray.root.position
        .copy(near.p)
        .add(new V(-1.85, 0.33 * sin(t * 0.91), 0.54 + 1.28 * sin(0.85 * t)));
      moray.root.rotation.y = 1.1 + 0.4 * cos(t * 0.85);
      moray.tick(t);
    }
    foam.visible = false;
    s.rock = 0;
    if (!event && !s.arm && !s.scan && !s.emergency) {
      if (p.z > -81 && p.y > -26 && !s.lock && t > whaleReady) {
        event = { start: t, type: "whale" };
        whaleReady = t + 58;
      } else if (p.y < -210 && p.z < -308 && !s.lock && t > squidReady) {
        event = { start: t, type: "squid" };
        squidReady = t + 52;
      }
    }
    s.encounter = event?.type;
    if (!event) return;
    let age = t - event.start,
      whale = event.type === "whale",
      hit = whale ? 4.45 : 4.9;
    let k = age - hit;
    let impulse = k < 0 ? 0 : Math.exp(-k * 1.14);
    if (k >= 0 && !event.hit) {
      event.hit = true;
      fx(whale ? "wake" : "bump");
    }
    s.rock = impulse * sin(k * (whale ? 6 : 9)) * (whale ? 0.051 : 0.063);
    if (whale) {
      let { root, tail } = whales[0];
      let p0 = root.position.clone(),
        amount = smooth(age / 2.5) * (1 - smooth((age - 6.8) / 4));
      place(root, 16.25 + k * 5.8, 3.3, -7.6 + 1.2 * k, s);
      root.position.lerp(p0, 1 - amount);
      root.rotation.y += (yaw - 0.22 - root.rotation.y) * amount;
      root.rotation.z *= 1 - amount;
      tail.rotation.z +=
        amount *
        (-0.37 + 0.99 * smooth((k + 0.57) / 0.58) - 0.77 * smooth(k / 1.2));
      if (k > -0.16 && k < 4.6) {
        foam.visible = true;
        place(foam, 0, 0, -5, s);
        foam.material.opacity =
          (s.arm || s.scan || s.lock ? 0.38 : 0.94) *
          (1 - smooth((k - 1.1) / 3.5));
        for (let i = 0; i < 420; i++) {
          let f = i / 420,
            r = (0.39 + f * 2.93) * (1 + 0.21 * k),
            a = TAU * f * 6 + k * (5 - 2 * f) + 0.15 * sin(i);
          bits[3 * i] = cos(a) * r;
          bits[3 * i + 1] = (f - 0.5) * 6 + 0.22 * cos(i) + 0.36 * k;
          bits[3 * i + 2] = sin(a) * r;
        }
        wake.attributes.position.needsUpdate = true;
      }
    } else {
      let { root } = squids[0],
        amount = smooth(age / hit) * (1 - smooth(k / 5.7));
      let p0 = root.position.clone();
      place(root, -1.54 + 1.62 * k, 2.12, -4.58 - 0.75 * abs(k), s);
      root.position.lerp(p0, 1 - amount);
      root.rotation.y += (yaw - 0.23 - root.rotation.y) * amount;
      root.rotation.z += 0.21 * amount * sin(age * 1.7);
    }
    if (age > 11) event = null;
  }
  return { tick, reset };
}
