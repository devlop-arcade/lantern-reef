import * as T from "three";
import {
  V,
  PI,
  TAU,
  abs,
  sin,
  cos,
  min,
  max,
  clamp,
  mesh,
  shape,
  box,
  bar,
  group,
  solid,
  oval,
  glow,
  ocean,
  finds,
  open,
  route,
  clear,
  depth,
} from "./ocean.js";
import { W, H, stations, cams, moves, makeHelm } from "./helm.js";
const $ = (sel) => document.querySelector(sel),
  view = $("#view"),
  screen = $("#helm"),
  ctx = screen.getContext("2d");
const renderer = new T.WebGLRenderer({
  canvas: view,
  antialias: true,
  alpha: false,
});
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local");
renderer.xr.setFramebufferScaleFactor(0.88);
const scene = new T.Scene(),
  cab = group(scene),
  cam = new T.PerspectiveCamera(70, 1, 0.045, 750);
cab.add(cam);
const tickOcean = ocean(scene);
const helm = makeHelm(),
  s = {
    p: new V(0, -12, 6),
    yaw: 0,
    t: 0,
    site: 1,
    cam: 0,
    lights: 1,
    speed: 0,
    auto: false,
    goal: null,
    arm: null,
    nearest: null,
    hover: null,
    held: new Set(),
  };
const vel = new V(),
  holds = new Map(),
  ray = new T.Raycaster();
let path = [],
  settle = false,
  heading = 0,
  lookX = 0,
  lookY = 0,
  notice = "",
  noticeUntil = 0,
  dirty = true,
  drag = null,
  lastPaint = -1,
  lastFeed = -1,
  portrait = false;
const saved = "lantern-reef.cargo.1";
try {
  let ids = JSON.parse(localStorage.getItem(saved) || "[]");
  for (let f of finds) f.taken = ids.includes(f.id);
} catch {}
let audio, engine, gain;
function sound() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    engine = audio.createOscillator();
    engine.frequency.value = 48;
    gain = audio.createGain();
    gain.gain.value = 0.012;
    engine.connect(gain).connect(audio.destination);
    engine.start();
  }
  if (audio.state === "suspended") audio.resume();
}
function chirp(high = false) {
  if (!audio) return;
  let a = audio.createOscillator(),
    v = audio.createGain(),
    now = audio.currentTime;
  a.frequency.value = high ? 680 : 370;
  a.frequency.exponentialRampToValueAtTime(high ? 1200 : 190, now + 0.18);
  v.gain.value = 0.053;
  v.gain.exponentialRampToValueAtTime(0.0001, now + 0.33);
  a.connect(v).connect(audio.destination);
  a.start();
  a.stop(now + 0.35);
}
function say(msg, seconds = 4) {
  notice = msg;
  noticeUntil = s.t + seconds;
  dirty = true;
}
function save() {
  try {
    localStorage.setItem(
      saved,
      JSON.stringify(finds.filter((f) => f.taken).map((f) => f.id)),
    );
  } catch {
    say("Storage unavailable · Cargo saved for this session");
  }
}
const panelTex = new T.CanvasTexture(helm.surface);
panelTex.colorSpace = T.SRGBColorSpace;
panelTex.generateMipmaps = false;
panelTex.minFilter = T.LinearFilter;
const panel = mesh(
  cab,
  new T.PlaneGeometry(1.88, (1.88 * H) / W),
  new T.MeshBasicMaterial({ map: panelTex, fog: false }),
  0,
  -0.48,
  -1.16,
);
panel.rotation.x = -0.38;
const caption = document.createElement("canvas");
caption.width = 1024;
caption.height = 82;
const captionTex = new T.CanvasTexture(caption);
captionTex.colorSpace = T.SRGBColorSpace;
const band = mesh(
  cab,
  new T.PlaneGeometry(1.3, 0.104),
  new T.MeshBasicMaterial({ map: captionTex, fog: false, transparent: true }),
  0,
  -0.215,
  -1.26,
);
const feed = new T.WebGLRenderTarget(480, 270),
  lens = new T.PerspectiveCamera(80, 16 / 9, 0.09, 700);
const monitor = mesh(
  cab,
  new T.PlaneGeometry(0.72, 0.405),
  new T.MeshBasicMaterial({ map: feed.texture, fog: false }),
  0.73,
  0.15,
  -1.36,
);
monitor.rotation.y = -0.3;
const frame = group(cab);
const steel = solid(0x102636),
  trim = solid(0x304954),
  teal = solid(0x46dccc);
for (let side of [-1, 1]) {
  // Swept canopy ribs flank the forward window.
  for (let k = 0; k < 9; k++) {
    const point = (i) =>
      new V(side * (1.33 + 0.22 * sin((i * PI) / 9)), -0.94 + i * 0.24, -1.37);
    bar(frame, steel, point(k), point(k + 1), 0.095);
    if (k % 3 === 0) bar(frame, trim, point(k), point(k + 0.43), 0.112);
    if (k === 3 || k === 6) bar(frame, teal, point(k), point(k + 0.08), 0.108);
  }
  bar(
    frame,
    steel,
    new V(side * 1.33, -0.84, -1.37),
    new V(side * 1.21, -0.84, 1.38),
    0.112,
  );
  bar(
    frame,
    steel,
    new V(side * 1.33, 1.22, -1.37),
    new V(side * 0.95, 0.98, 1.36),
    0.1,
  );
  box(frame, steel, side * 1.15, -0.72, -0.48, 0.28, 0.39, 1.63);
  for (let i = 0; i < 4; i++)
    box(
      frame,
      i === 0 ? teal : trim,
      side * 1.15,
      -0.515,
      -0.9 + 0.13 * i,
      0.15,
      0.018,
      0.052,
    );
}
box(frame, steel, 0, -0.96, 0, 3, 0.19, 3.2);
box(frame, steel, 0, 0.15, 1.38, 3, 2.34, 0.18);
for (let i = -1; i <= 1; i++)
  mesh(frame, new T.TorusGeometry(0.46, 0.044, 6, 28), trim, i, 0.06, 1.25);
box(frame, trim, 0, 1.19, 0, 3, 0.18, 3.3);
let bezel = box(frame, steel, 0, -0.516, -1.25, 2, 0.49, 0.089);
bezel.rotation.x = -0.38;
box(frame, steel, 0, -0.87, -1.22, 2.8, 0.48, 0.32);
const beams = [];
for (let sign of [-1, 1]) {
  let light = new T.SpotLight(0xc4f8ff, 1, 82, 0.39, 0.7, 1.12);
  light.position.set(sign * 0.94, -0.35, -1.36);
  light.target.position.set(sign * 3, -3, -23);
  cab.add(light, light.target);
  let shaft = mesh(
    cab,
    new T.ConeGeometry(8, 30, 26, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { intensity: { value: 1 } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float intensity;varying vec2 v;void main(){gl_FragColor=vec4(.31,.76,1.,intensity*pow(v.y,2.)*.067);}`,
    }),
  );
  let dir = light.target.position.clone().sub(light.position).normalize();
  shaft.position.copy(light.position).addScaledVector(dir, 15);
  shaft.quaternion.setFromUnitVectors(new V(0, -1, 0), dir);
  beams.push({ light, shaft });
}
const manipulator = group(cab),
  rod = box(manipulator, trim, 0, 0, 0, 0.085, 0.085, 1),
  hand = group(manipulator),
  fingers = [];
oval(hand, solid(0xffa336), 0, 0, 0, 0.19, 0.19, 0.19);
for (let k = 0; k < 3; k++) {
  let o = group(hand);
  o.rotation.z = (TAU * k) / 3;
  let digit = group(o, 0, 0.11, 0);
  bar(digit, solid(0xffb046), new V(), new V(0, 0.13, -0.38), 0.072);
  bar(
    digit,
    solid(0xa3cbd4),
    new V(0, 0.13, -0.38),
    new V(0, -0.01, -0.62),
    0.057,
    0.016,
  );
  fingers.push(digit);
}
function moveClaw() {
  const start = new V(1.16, -0.94, -1.44),
    end = new V(1.12, -0.89, -1.94);
  let close = 0.57;
  if (s.arm) {
    let { item, time } = s.arm,
      u = clamp((s.t - time) / 2.3, 0, 1),
      f = min(u / 0.42, 1, (1 - u) / 0.42);
    let dest = cab.worldToLocal(item.p.clone());
    let direction = dest.clone().sub(start).normalize();
    end.lerp(dest.addScaledVector(direction, -0.42), f * f * (3 - 2 * f));
    close = clamp((u - 0.42) / 0.13, 0, 1);
    if (u > 0.55) {
      item.g.position.copy(
        cab.localToWorld(end.clone().addScaledVector(direction, 0.42)),
      );
      item.g.scale.setScalar(0.54 - 0.44 * u);
    }
    if (u === 1) {
      item.taken = true;
      item.g.visible = false;
      s.arm = null;
      s.goal = null;
      save();
      chirp(true);
      let total = finds.filter((f) => f.taken).length;
      say(
        total === 12
          ? "Survey complete · All 12 finds aboard"
          : item.name + " aboard  ·  " + total + " / 12",
        5,
      );
    }
  }
  hand.scale.setScalar(s.arm ? 0.91 : 0.72);
  rod.position.lerpVectors(start, end, 0.5);
  rod.scale.z = start.distanceTo(end);
  rod.quaternion.setFromUnitVectors(
    new V(0, 0, -1),
    end.clone().sub(start).normalize(),
  );
  hand.position.copy(end);
  hand.quaternion.copy(rod.quaternion);
  fingers.forEach((f) => (f.rotation.x = 0.46 - close * 0.62));
}
function brake() {
  settle = false;
  s.auto = false;
  path = [];
  vel.setScalar(0);
  s.speed = 0;
}
function plan(goal) {
  brake();
  let dest = goal.p.clone();
  if (goal.id != null) dest.add(new V(0, 1, 6));
  if (!open(dest) || !clear(dest, goal.p)) {
    say("Approach blocked · Choose another site");
    return;
  }
  path = route(s.p, dest);
  if (!path.length) {
    say("No safe route · Move into open water");
    return;
  }
  s.auto = true;
  lookX = lookY = 0;
  say("Autopilot  ·  " + goal.name, 2.2);
}
function findNearest(limit, requireClear = false) {
  let best = null;
  for (let item of finds) {
    let d = s.p.distanceTo(item.p);
    if (!item.taken && d < limit && (!requireClear || clear(s.p, item.p))) {
      limit = d;
      best = item;
    }
  }
  return best;
}
function act(key) {
  if (!key || s.arm) return;
  dirty = true;
  if (moves.includes(key)) {
    s.auto = false;
    path = [];
    return;
  }
  chirp();
  switch (key) {
    case "prev":
    case "next":
      brake();
      s.goal = null;
      s.site =
        (s.site + stations.length + (key === "next" ? 1 : -1)) %
        stations.length;
      say("Course set  ·  " + stations[s.site].name + "  ·  Select Autopilot");
      break;
    case "pilot":
      if (s.auto) {
        brake();
        say("Holding position");
      } else plan(s.goal || stations[s.site]);
      break;
    case "brake":
      brake();
      say("Holding position", 2);
      break;
    case "scan":
      s.goal = findNearest(Infinity);
      if (s.goal) plan(s.goal);
      else say("All 12 finds are aboard");
      break;
    case "claw": {
      let item = findNearest(14, true);
      if (!item) {
        say("Claw range 14 m  ·  Select Find sample");
        break;
      }
      brake();
      s.arm = { item, time: s.t };
      item.ring.visible = false;
      say("Retrieving " + item.name, 2.3);
      break;
    }
    case "lights":
      s.lights = (s.lights + 1) % 3;
      say(
        ["Searchlights off", "Searchlights low", "Searchlights high"][s.lights],
        2,
      );
      break;
    case "camera":
      s.cam = (s.cam + 1) % cams.length;
      lastFeed = -1;
      say(s.cam ? cams[s.cam] + " camera" : "Camera stowed", 2);
      break;
  }
}
function drive(dt, sticks) {
  if (s.arm) return;
  let input = (k) => Number(s.held.has(k)),
    thrust = input("forward") - input("reverse") + sticks.forward;
  let steer = input("right") - input("left") + sticks.turn,
    up = input("rise") - input("dive") + sticks.up;
  if (thrust || steer || up) {
    s.auto = false;
    settle = false;
  }
  if (s.auto) {
    let v = path[0].clone().sub(s.p),
      dist = v.length(),
      flat = Math.hypot(v.x, v.z);
    heading = flat > 0.05 ? Math.atan2(-v.x, -v.z) : s.yaw;
    if (path.length === 1 && dist < 14) heading = 0;
    let delta = heading - s.yaw;
    s.yaw += clamp(Math.atan2(sin(delta), cos(delta)), -dt * 0.62, dt * 0.62);
    let step = min(
      dist,
      dt *
        min(path.length === 1 ? max(1, dist * 1.6) : 15, s.speed + dt * 7, 15),
    );
    if (dist > 0.001) s.p.addScaledVector(v, step / dist);
    s.speed = step / dt;
    if (dist <= step + 0.001) {
      s.p.copy(path.shift());
      if (!path.length) {
        brake();
        settle = true;
        chirp(true);
        say(
          s.goal
            ? "In range  ·  Use the claw"
            : stations[s.site].name + "  ·  Station keeping",
        );
      }
    }
  } else {
    if (settle) {
      let delta = Math.atan2(-sin(s.yaw), cos(s.yaw));
      s.yaw += clamp(delta, -dt * 0.62, dt * 0.62);
      if (abs(delta) < 0.01) settle = false;
    }
    s.yaw -= clamp(steer, -1, 1) * dt * 0.78;
    let speed = clamp(thrust, -1, 1) * (thrust > 0 ? 11 : 6);
    vel.lerp(
      new V(-sin(s.yaw) * speed, clamp(up, -1, 1) * 8, -cos(s.yaw) * speed),
      1 - Math.exp(-4.8 * dt),
    );
    let before = s.p.clone();
    for (let k of ["y", "x", "z"]) {
      let value = s.p[k];
      s.p[k] += vel[k] * dt;
      if (!open(s.p)) {
        s.p[k] = value;
        vel[k] = 0;
        if (thrust || up) say("Proximity stop · Change course", 1);
      }
    }
    s.speed = before.distanceTo(s.p) / dt;
  }
}

// The same control layout drives pointer, touch, and tracked-controller input.
function resize() {
  if (renderer.xr.isPresenting) return;
  let w = innerWidth,
    h = innerHeight;
  portrait = w / h < 1.16;
  screen.width = portrait ? 1150 : W;
  screen.height = portrait ? 660 : H;
  let helmWidth = min(w, h * 1.58);
  if (portrait) helmWidth = min(w, h * 0.77);
  screen.style.width = helmWidth + "px";
  cam.aspect = w / h;
  cam.fov = portrait ? 82 : 70;
  cam.setViewOffset(
    w,
    h,
    0,
    screen.getBoundingClientRect().height * 0.41,
    w,
    h,
  );
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(min(devicePixelRatio, 1.45));
  renderer.setSize(w, h);
  dirty = true;
}
window.addEventListener("resize", resize);
resize();
function hit(e) {
  let rect = screen.getBoundingClientRect(),
    x = ((e.clientX - rect.left) * screen.width) / rect.width,
    y = ((e.clientY - rect.top) * screen.height) / rect.height;
  if (portrait) {
    if (y < H) {
      if (x < 439) x = (x * 416) / 439;
      else x = 416 + ((x - 439) * 602) / 711;
    } else {
      y -= H;
      if (x < 610) return null;
      x = 1018 + ((x - 610) * 542) / 540;
    }
  }
  return helm.hit(x, y);
}
function paint(vr) {
  helm.draw(s);
  panelTex.needsUpdate = true;
  let msg =
    s.t < noticeUntil
      ? notice
      : s.auto
        ? "Transit  ·  " + (s.goal || stations[s.site]).name
        : s.nearest
          ? s.nearest.name + "  ·  Claw ready"
          : "";
  if (vr) {
    band.visible = !!msg;
    let c = caption.getContext("2d");
    c.clearRect(0, 0, 1024, 82);
    c.fillStyle = "#031828e0";
    c.fillRect(0, 0, 1024, 82);
    c.fillStyle = "#adfff4";
    c.font = "bold 36px Arial";
    c.textAlign = "center";
    c.fillText(msg, 512, 54);
    captionTex.needsUpdate = true;
  } else {
    $("#message").hidden = !msg;
    $("#message").textContent = msg;
    ctx.clearRect(0, 0, screen.width, screen.height);
    if (!portrait) ctx.drawImage(helm.surface, 0, 0);
    else {
      ctx.fillStyle = "#0c202f";
      ctx.fillRect(0, 0, 1150, 660);
      ctx.drawImage(helm.surface, 0, 0, 416, H, 0, 0, 439, H);
      ctx.drawImage(helm.surface, 416, 0, 602, H, 439, 0, 711, H);
      ctx.drawImage(helm.surface, 1018, 0, 542, H, 610, H, 540, H);
      ctx.fillStyle = "#76ffde";
      ctx.font = "bold 38px Arial";
      ctx.fillText("DIVE COMPUTER", 35, 403);
      ctx.fillStyle = "#cfecff";
      ctx.font = "34px Arial";
      ctx.fillText("Hold arrows to pilot", 35, 468);
      ctx.fillText("Drag glass to look", 35, 522);
      ctx.fillStyle = "#ffbd5e";
      ctx.fillText("Claw reach   /   14 m", 35, 599);
    }
  }
  dirty = false;
  lastPaint = s.t;
}
function press(id, key) {
  if (key) {
    holds.set(id, key);
    act(key);
  }
}
screen.onpointerdown = (e) => {
  sound();
  screen.setPointerCapture(e.pointerId);
  press(e.pointerId, hit(e));
};
screen.onpointermove = (e) => {
  let k = hit(e);
  if (s.hover !== k) {
    s.hover = k;
    dirty = true;
  }
};
screen.onpointerleave = () => {
  s.hover = null;
};
screen.onlostpointercapture =
  screen.onpointercancel =
  screen.onpointerup =
    (e) => holds.delete(e.pointerId);
view.onpointerdown = (e) => {
  sound();
  view.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, lookX, lookY];
};
view.onpointermove = (e) => {
  if (!drag) return;
  lookX = drag[2] + (e.clientX - drag[0]) * 0.005;
  lookY = clamp(drag[3] + (e.clientY - drag[1]) * 0.005, -1.34, 1.34);
};
view.onpointerup = view.onpointercancel = () => (drag = null);
view.ondblclick = () => (lookX = lookY = 0);
const bindings = {
  KeyW: "forward",
  KeyS: "reverse",
  KeyD: "right",
  KeyA: "left",
  KeyQ: "rise",
  KeyE: "dive",
  KeyF: "claw",
  Space: "brake",
  KeyC: "camera",
  KeyL: "lights",
  KeyP: "pilot",
  KeyN: "scan",
  ArrowLeft: "prev",
  ArrowRight: "next",
};
window.onkeydown = (e) => {
  if (
    $("#guide").open ||
    !bindings[e.code] ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  e.preventDefault();
  if (e.repeat) return;
  sound();
  press(e.code, bindings[e.code]);
};
window.onkeyup = (e) => holds.delete(e.code);
window.onblur = () => {
  holds.clear();
  drag = null;
  brake();
};
$("#help").onclick = () => {
  brake();
  holds.clear();
  $("#log").replaceChildren(
    ...finds.map((i) => {
      let li = document.createElement("li");
      li.textContent = i.taken
        ? "✓ " + i.name
        : "○  Unknown " + String(i.id + 1).padStart(2, "0");
      return li;
    }),
  );
  $("#guide").showModal();
};
$("#back").onclick = () => $("#guide").close();
$("#reset").onclick = () => {
  if (!confirm("Return all collected objects to the sea?")) return;
  s.arm = null;
  s.goal = null;
  for (let f of finds) {
    f.taken = false;
    f.ring.visible = true;
    f.g.position.copy(f.p);
    f.g.scale.setScalar(1);
  }
  save();
  $("#guide").close();
  say("Collection reset");
};
function aim(c) {
  c.updateWorldMatrix(true, false);
  ray.ray.origin.setFromMatrixPosition(c.matrixWorld);
  ray.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
  let result = ray.intersectObject(panel, false)[0];
  return result
    ? {
        key: helm.hit(result.uv.x * W, (1 - result.uv.y) * H),
        distance: result.distance,
      }
    : null;
}
const controllers = [0, 1].map((i) => {
  let c = renderer.xr.getController(i);
  cab.add(c);
  let laser = box(c, solid(0x58eadb), 0, 0, -1, 0.002, 0.002, 2);
  let dot = oval(c, solid(0xffc065), 0, 0, -2, 0.012, 0.012, 0.012);
  c.addEventListener("selectstart", (e) => {
    let hit = aim(c);
    if (hit?.key) {
      press(c, hit.key);
      e.data.gamepad?.hapticActuators?.[0]?.pulse?.(0.36, 70);
    } else if (s.nearest) act("claw");
  });
  c.addEventListener("selectend", () => holds.delete(c));
  c.addEventListener("squeezestart", () => act("brake"));
  c.addEventListener("disconnected", () => holds.delete(c));
  return { c, laser, dot };
});
function vrInput(input) {
  s.hover = null;
  for (let { c, laser, dot } of controllers)
    if (c.visible) {
      let h = aim(c),
        d = h ? h.distance : 1.46;
      laser.scale.z = d;
      laser.position.z = -d / 2;
      dot.position.z = -d + 0.01;
      dot.visible = !!h;
      if (h?.key) s.hover = h.key;
    }
  for (let source of renderer.xr.getSession().inputSources) {
    let pad = source.gamepad;
    if (!pad || pad.axes.length < 2) continue;
    let dead = (a) => (abs(a) > 0.18 ? a : 0);
    let x = dead(pad.axes.at(-2)),
      y = -dead(pad.axes.at(-1));
    if (pad.buttons[1]?.pressed) input.up += y;
    else input.forward += y;
    input.turn += x;
  }
}
if (navigator.xr)
  navigator.xr
    .isSessionSupported("immersive-vr")
    .then((ok) => ($("#vr").hidden = !ok))
    .catch(() => {});
$("#vr").onclick = async () => {
  sound();
  try {
    let session = await navigator.xr.requestSession("immersive-vr");
    cam.clearViewOffset();
    cam.position.set(0, 0, 0);
    cam.rotation.set(0, 0, 0);
    await renderer.xr.setSession(session);
    holds.clear();
    brake();
    dirty = true;
    say("Point at the helm and pull the trigger", 6);
  } catch {
    resize();
    say("VR unavailable · Check headset permissions");
  }
};
renderer.xr.addEventListener("sessionend", () => {
  holds.clear();
  brake();
  cam.position.set(0, 0, 0);
  cam.quaternion.identity();
  s.hover = null;
  lookX = lookY = 0;
  requestAnimationFrame(resize);
});
const directions = [
  null,
  [-1, 0, 0],
  [1, 0, 0],
  [0, -1, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0, -0.25, -1],
];
const displayScene = new T.Scene(),
  displayCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
mesh(
  displayScene,
  new T.PlaneGeometry(2, 2),
  new T.MeshBasicMaterial({ map: feed.texture }),
  0,
  0,
  -1,
);
function updateFeed(vr) {
  if (s.t - lastFeed < (vr ? 0.105 : 0.075)) return;
  lastFeed = s.t;
  let dir = new V(...directions[s.cam]).applyQuaternion(cab.quaternion);
  lens.position.copy(s.p);
  lens.up.set(0, 1, 0);
  if (s.cam === 3 || s.cam === 4)
    lens.up.set(0, 0, -1).applyQuaternion(cab.quaternion);
  if (s.cam === 6) {
    lens.position.add(new V(0.24, 0.29, -0.95).applyQuaternion(cab.quaternion));
    if (s.arm || s.nearest)
      dir.copy((s.arm?.item || s.nearest).p).sub(lens.position);
  }
  lens.lookAt(dir.add(lens.position));
  const saved = renderer.getRenderTarget();
  renderer.xr.enabled = false;
  manipulator.visible = s.cam === 6;
  frame.visible = panel.visible = band.visible = monitor.visible = false;

  let prev = controllers.map(({ c }) => c.visible);
  controllers.forEach(({ c }) => (c.visible = false));
  renderer.setRenderTarget(feed);
  renderer.render(scene, lens);
  renderer.setRenderTarget(saved);
  controllers.forEach(({ c }, i) => {
    c.visible = prev[i];
  });
  renderer.xr.enabled = true;
  manipulator.visible = true;
}
function displayFeed() {
  let w = min(innerWidth * 0.38, innerHeight * 0.47),
    h = (w * 9) / 16,
    x = innerWidth - w - 20,
    y = innerHeight - h - min(innerHeight * 0.21, 80);
  renderer.autoClear = false;
  renderer.setViewport(x, y, w, h);
  renderer.render(displayScene, displayCamera);
  renderer.setViewport(0, 0, innerWidth, innerHeight);
  renderer.autoClear = true;
}
let previous;
say("Select Autopilot for the wreck  ·  Find sample for salvage", 7);
function step(ms) {
  const dt = clamp((ms - (previous ?? ms)) / 1000, 0.001, 0.08);
  previous = ms;
  const vr = renderer.xr.isPresenting;
  s.t += dt;
  s.held = new Set(holds.values());
  let input = { turn: 0, up: 0, forward: 0 };
  if (vr) vrInput(input);
  else cam.rotation.set(lookY, lookX, 0, "YXZ");
  if (!$("#guide").open) drive(dt, input);
  cab.position.copy(s.p);
  cab.rotation.y = s.yaw;
  cab.updateMatrixWorld(true);
  if (engine) {
    engine.frequency.value = 42 + s.speed * 2;
    gain.gain.value = 0.014 + s.speed * 0.0019;
  }
  for (let { light, shaft } of beams) {
    light.intensity = [0, 78, 239][s.lights];
    shaft.visible = s.lights > 0;
    shaft.material.uniforms.intensity.value = s.lights * 0.55;
  }
  tickOcean(s.t, s.p);
  moveClaw();
  s.nearest = findNearest(14, true);
  if (s.cam) updateFeed(vr);
  frame.visible = panel.visible = vr;
  monitor.visible = vr && s.cam !== 0;
  band.visible = vr && (s.t < noticeUntil || s.auto || !!s.nearest);
  if (dirty || s.t - lastPaint > 0.105) paint(vr);
  renderer.render(scene, cam);
  if (!vr && s.cam) displayFeed();
}
renderer.setAnimationLoop(step);
