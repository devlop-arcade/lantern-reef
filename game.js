import { specimen, survey, claw, beginGrip, operate } from "./salvage.js";
import { cabin } from "./cabin.js";
import { wildlife } from "./wildlife.js";
import * as T from "three";
import {
  V,
  PI,
  abs,
  sin,
  cos,
  min,
  max,
  clamp,
  mesh,
  box,
  group,
  solid,
  oval,
  ocean,
  finds,
  open,
  route,
  clear,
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
finds.forEach((f) => specimen(scene, f));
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
    lock: null,
    scan: null,
    prize: null,
    broken: false,
    pull: 0,
    emergency: 0,
    rock: 0,
    fade: 0,
    nearest: null,
    hover: null,
    held: new Set(),
  };
const vel = new V(),
  holds = new Map(),
  ray = new T.Raycaster();
let leverStart = null;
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
const caption = document.createElement("canvas");
caption.width = 1024;
caption.height = 82;
const captionTex = new T.CanvasTexture(caption);
captionTex.colorSpace = T.SRGBColorSpace;
const band = mesh(
  cab,
  new T.PlaneGeometry(1.37, 0.105),
  new T.MeshBasicMaterial({ map: captionTex, fog: false, transparent: true }),
  0,
  -0.401,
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
const { frame, warning, hit: hitSafety, tick: tickCab } = cabin(cab, panel);
const animals = wildlife(scene);
const { root: manipulator, animate: moveClaw } = claw(cab);
const axisUp = new V(0, 1, 0);
const wave = mesh(
  scene,
  new T.SphereGeometry(1, 24, 14),
  new T.MeshBasicMaterial({
    color: 0x68ffd7,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }),
);
const scanLamp = new T.PointLight(0x69ffe3, 0, 4);
scene.add(scanLamp);
const fxProfile = {
  ping: [870, 260, 0.61, 0.066],
  motor: [73, 146, 0.65, 0.048],
  clamp: [180, 49, 0.16, 0.16],
  bump: [97, 19, 0.86, 0.29],
  wake: [62, 23, 1.67, 0.19],
  glass: [3000, 670, 0.43, 0.063],
  alarm: [338, 305, 0.46, 0.069],
  complete: [540, 940, 0.52, 0.065],
};
function fx(key) {
  const [start, end, duration, level] = fxProfile[key];
  if (["bump", "wake", "glass", "clamp", "complete"].includes(key))
    for (let source of renderer.xr.getSession()?.inputSources || [])
      source.gamepad?.hapticActuators?.[0]?.pulse?.(
        key === "bump" ? 0.8 : 0.38,
        key === "bump" ? 230 : 110,
      );
  if (!audio) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    now = audio.currentTime;
  o.type = ["glass", "clamp", "motor"].includes(key) ? "triangle" : "sine";
  o.frequency.setValueAtTime(start, now);
  o.frequency.exponentialRampToValueAtTime(end, now + duration);
  v.gain.setValueAtTime(0.0001, now);
  v.gain.exponentialRampToValueAtTime(level, now + 0.016);
  v.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  o.connect(v);
  v.connect(audio.destination);
  o.start();
  o.stop(now + duration);
  if (key === "glass" || key === "wake" || key === "bump") {
    const buffer = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * duration),
        audio.sampleRate,
      ),
      data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let src = audio.createBufferSource(),
      filter = audio.createBiquadFilter();
    src.buffer = buffer;
    filter.type = key === "glass" ? "highpass" : "lowpass";
    filter.frequency.value =
      key === "glass" ? 4100 : key === "wake" ? 540 : 220;
    src.connect(filter);
    filter.connect(v);
    src.start();
  }
}
function finish(f) {
  f.taken = true;
  f.g.visible = false;
  s.prize = f;
  s.awardUntil = s.t + 7;
  s.arm = s.goal = s.lock = s.nearest = null;
  save();
  fx("complete");
  dirty = true;
  const count = finds.filter((i) => i.taken).length;
  say(
    count === 12
      ? "All 12 finds recovered · Survey complete"
      : f.name + " aboard · " + f.story,
    6.6,
  );
}
function resetRun() {
  brake();
  holds.clear();
  animals.reset();
  for (let f of finds) {
    f.taken = false;
    f.halo.visible = f.beam.visible = false;
    f.veil.scale.y = 1;
    f.g.position.copy(f.p);
    f.obj.rotation.set(0, 0, 0);
  }
  Object.assign(s, {
    t: 0,
    arm: null,
    goal: null,
    lock: null,
    scan: null,
    prize: null,
    nearest: null,
    awardUntil: 0,
    hover: null,
    speed: 0,
    site: 1,
    cam: 0,
    lights: 1,
    yaw: 0,
    broken: false,
    brokenAt: 0,
    pull: 0,
    emergency: 0,
    rock: 0,
    fade: 1,
  });
  s.p.set(0, -12, 6);
  lookX = lookY = 0;
  drag = null;
  lastFeed = lastPaint = -1;
  save();
  say("New expedition  ·  Whale Sound", 4);
}
function emergency(dt) {
  if (!s.emergency) {
    if (s.broken && s.held.has("lever")) {
      // A downward stroke pulls the lever. Holding steady works with limited reach.
      let travel = 0;
      if (leverStart) {
        let { id, y } = leverStart;
        travel = id.isObject3D
          ? (y - new V(0, 0, -1).applyQuaternion(id.quaternion).y) / 0.32
          : (leverStart.current - y) / Math.min(160, innerHeight * 0.23);
      }
      s.pull = clamp(Math.max(travel, s.pull + dt / 1.18), 0, 1);
    } else {
      leverStart = null;
      s.pull = Math.max(0, s.pull - dt * 2);
    }
    if (s.pull >= 1) {
      brake();
      s.emergency = s.t;
      s.alarm = -1;
      s.scan = s.arm = s.lock = null;
      dirty = true;
    }
  }
  if (s.emergency) {
    let elapsed = s.t - s.emergency;
    if (elapsed < 2.2 && Math.floor(elapsed * 1.35) !== s.alarm) {
      s.alarm = Math.floor(elapsed * 1.35);
      fx("alarm");
    }
    if (elapsed > 3.84) resetRun();
  }
  s.fade = Math.max(0, s.fade - dt / 1.36);
}
function scanTick() {
  s.nearest = findNearest(12, true);
  if (s.prize && s.t > s.awardUntil) s.prize = null;
  if (
    s.lock &&
    (s.lock.taken || s.lock.p.distanceTo(s.p) > 13 || !clear(s.p, s.lock.p)) &&
    !s.arm
  )
    s.lock = null;
  wave.visible = !!s.scan;
  scanLamp.intensity = 0;
  if (s.scan) {
    let a = s.scan,
      f = a.item;
    const elapsed = s.t - a.last;
    a.last = s.t;
    if (!a.paused && (a.style !== "hold" || s.held.has("scan")))
      a.u = clamp(a.u + elapsed / a.duration, 0, 1);
    if (a.style === "echo" && a.pass === 1 && a.u >= 0.5) {
      a.u = 0.5;
      a.paused = true;
    }

    let sweep = a.u * (2 + (f.id % 3));
    if (Math.floor(sweep) !== a.pulse) {
      fx("ping");
      a.pulse = Math.floor(sweep);
    }
    wave.position.copy(s.p);
    wave.scale.setScalar(0.1 + (sweep % 1) * 14);
    wave.material.opacity = 0.18 * (1 - (sweep % 1));
    scanLamp.position.copy(f.p).add(new V(0, 1.36 - 2.62 * (sweep % 1), 1.12));
    scanLamp.intensity = 9;
    if (a.u >= 1) {
      wave.visible = false;
      s.scan = null;
      s.lock = f;
      s.goal = null;
      settle = false;
      fx("complete");
      dirty = true;
      say("Identified  ·  " + f.name + "  ·  Select CLAW", 3.5);
    }
  }
  if (s.lock) {
    scanLamp.position.copy(s.lock.g.position).add(new V(0, 0.75, 0.88));
    scanLamp.intensity = 3.2;
  }
  survey(s);
}
function act(key) {
  if (!key || s.emergency) return;
  dirty = true;
  if (key === "glass" && !s.broken) {
    brake();
    s.broken = true;
    s.brokenAt = s.t;
    fx("glass");
    say("Pull down or hold the lever to reset the entire run", 5);
    return;
  }
  if (key === "lever") return;
  if (key === "item" && (s.arm || s.scan)) key = "brake";
  if (key === "lights") {
    s.lights = (s.lights + 1) % 3;
    chirp();
    say(
      ["Searchlights off", "Searchlights low", "Searchlights high"][s.lights],
      1.6,
    );
    return;
  }
  if (key === "camera") {
    s.cam = (s.cam + 1) % cams.length;
    lastFeed = -1;
    chirp();
    say(s.cam ? cams[s.cam] + " camera" : "Camera stowed", 1.6);
    return;
  }
  if (s.arm) {
    if (key === "brake") {
      s.arm = null;
      fx("motor");
      say("Claw stowed");
      return;
    }
    if (key === "claw" && s.arm.phase === "release") {
      operate(s, say);
      fx("clamp");
    }
    return;
  }
  if (key === "brake") {
    brake();
    s.scan = null;
    s.goal = null;
    s.lock = null;
    s.prize = null;
    say("Holding position", 1.8);
    return;
  }
  if (s.scan) {
    if (key === "scan" && s.scan.paused) {
      s.scan.paused = false;
      s.scan.pass++;
      fx("ping");
    }
    return;
  }
  if (moves.includes(key)) {
    s.auto = false;
    settle = false;
    path = [];
    s.goal = s.prize = null;
    return;
  }
  chirp();
  switch (key) {
    case "prev":
    case "next":
      brake();
      s.goal = s.prize = s.lock = null;
      s.site =
        (s.site + stations.length + (key === "next" ? 1 : -1)) %
        stations.length;
      say(
        "Course set  ·  " + stations[s.site].name + "  ·  Select GO TO SITE",
        2.4,
      );
      break;
    case "pilot":
      if (s.auto) {
        brake();
        say("Holding position");
      } else {
        s.lock = s.prize = null;
        plan(s.goal || stations[s.site]);
      }
      break;
    case "item":
      if (s.auto) {
        brake();
        say("Holding position");
        break;
      }
      s.prize = null;
      s.lock = null;
      s.goal = findNearest(Infinity);
      if (s.goal) plan(s.goal);
      else say("Survey complete  ·  12 of 12 aboard");
      break;
    case "scan": {
      let f =
        s.goal && s.goal.p.distanceTo(s.p) <= 12 && clear(s.p, s.goal.p)
          ? s.goal
          : findNearest(12, true);
      if (!f) {
        say("No signal within 12 m · Use NEXT ITEM");
        break;
      }
      const align = !!s.goal;
      brake();
      settle = align;
      s.prize = s.lock = null;
      s.scan = {
        item: f,
        last: s.t,
        duration: 2.8 + 0.44 * (f.id % 5),
        u: 0,
        pulse: -1,
        pass: 1,
        paused: false,
        style: [2, 5, 10].includes(f.id)
          ? "hold"
          : [3, 7, 11].includes(f.id)
            ? "echo"
            : "sweep",
      };
      say("Scanning  ·  " + f.cover, s.scan.duration);
      break;
    }
    case "claw":
      if (!s.lock) {
        say("Scan an object to unlock the claw");
        break;
      }
      brake();
      beginGrip(s);
      fx("motor");
      say("Aligning jaws  ·  " + s.lock.name, 2.4);
      break;
  }
}
function message() {
  if (s.emergency) return "EMERGENCY RESET";
  if (isAft() && !s.pull)
    return s.broken
      ? "Pull down or hold the lever to reset the entire run"
      : "Emergency reset  ·  Break glass to access lever";
  if (s.pull > 0)
    return "Pulling reset lever  ·  " + Math.round(100 * s.pull) + "%";
  if (s.scan) {
    let a = s.scan;
    if (a.paused) return a.item.cover + "  ·  Tap SCAN for a second echo";
    if (a.style === "hold")
      return "Hold SCAN to penetrate " + a.item.cover.toLowerCase();
    return "Scanning  ·  " + a.item.cover;
  }
  if (s.arm) {
    let { item: f, phase } = s.arm;
    if (phase === "release") {
      if (f.mode === "time")
        return (
          f.task + "  ·  " + (s.arm.window ? "CLAW NOW" : "Wait for green")
        );
      return f.task + "  ·  " + (f.mode === "hold" ? "Hold CLAW" : "Tap CLAW");
    }
    return (
      {
        approach: "Aligning jaws",
        grip: "Grip confirmed",
        return: "Retracting arm",
      }[phase] +
      "  ·  " +
      f.name
    );
  }
  if (s.t < noticeUntil) return notice;

  if (s.lock) return s.lock.name + "  ·  CLAW ready";
  if (s.auto)
    return (
      "Autopilot  ·  " + (s.goal ? "Unknown signal" : stations[s.site].name)
    );
  if (s.nearest && !s.prize) return "Signal in range  ·  Select SCAN";
  return "";
}
function isAft() {
  if (!renderer.xr.isPresenting) return cos(lookX) < -0.28;
  let v = cam.getWorldDirection(new V()).applyAxisAngle(axisUp, -s.yaw);
  return v.z > 0.28;
}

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
  say("Autopilot  ·  " + (goal.id != null ? "Unknown signal" : goal.name), 2.2);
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

function drive(dt, sticks) {
  if (s.arm || s.emergency) return;
  if (s.scan) {
    if (settle) {
      let delta = Math.atan2(-sin(s.yaw), cos(s.yaw));
      s.yaw += clamp(delta, -dt * 0.62, dt * 0.62);
    }
    return;
  }
  let input = (k) => Number(s.held.has(k)),
    thrust = input("forward") - input("reverse") + sticks.forward;
  let steer = input("right") - input("left") + sticks.turn,
    up = input("rise") - input("dive") + sticks.up;
  if (thrust || steer || up) {
    s.goal = s.prize = null;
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
            ? "Signal in range  ·  Select SCAN"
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
  portrait = w / h < 1.17;
  screen.width = portrait ? 1057 : W;
  screen.height = portrait ? H * 2 : H;
  let helmWidth = min(w, h * 1.91);
  if (portrait) helmWidth = min(w, h * 1.11);
  screen.style.width = helmWidth + "px";
  cam.aspect = w / h;
  cam.fov = portrait ? 88 : 79;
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
    if (y < H) x = x < 601 ? x : 607 + (x - 601);
    else {
      x = 1063 + (x * 601) / 1057;
      y -= H;
    }
  }
  return helm.hit(x, y);
}
function paint(vr) {
  helm.draw(s);
  panelTex.needsUpdate = true;
  let msg = message();
  if (!vr) {
    let aft = isAft();
    screen.style.visibility = aft ? "hidden" : "visible";
    $("#aft").textContent = aft ? "Face front" : "Look aft";
  }
  if (vr) {
    band.visible = !!msg;
    let c = caption.getContext("2d");
    c.clearRect(0, 0, 1024, 82);
    c.fillStyle = "#031828e0";
    c.fillRect(0, 0, 1024, 82);
    c.fillStyle = "#adfff4";
    c.font = "bold 36px Arial";
    c.textAlign = "center";
    c.fillText(msg, 512, 54, 987);
    captionTex.needsUpdate = true;
  } else {
    $("#message").hidden = !msg;
    $("#message").textContent = msg;
    ctx.clearRect(0, 0, screen.width, screen.height);
    if (!portrait) ctx.drawImage(helm.surface, 0, 0);
    else {
      ctx.drawImage(helm.surface, 0, 0, 601, H, 0, 0, 601, H);
      ctx.drawImage(helm.surface, 607, 0, 456, H, 601, 0, 456, H);
      ctx.drawImage(helm.surface, 1063, 0, 601, H, 0, H, 1057, H);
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
  cam.updateMatrixWorld(true);
  ray.setFromCamera(
    {
      x: (2 * e.clientX) / innerWidth - 1,
      y: 1 - (2 * e.clientY) / innerHeight,
    },
    cam,
  );
  let safety = hitSafety(ray, s);
  if (safety) {
    drag = null;
    if (safety.key === "lever")
      leverStart = { id: e.pointerId, y: e.clientY, current: e.clientY };
    press(e.pointerId, safety.key);
    return;
  }
  drag = [e.clientX, e.clientY, lookX, lookY];
};
view.onpointermove = (e) => {
  if (leverStart?.id === e.pointerId) leverStart.current = e.clientY;
  if (!drag) return;
  lookX = drag[2] + (e.clientX - drag[0]) * 0.005;
  lookY = clamp(drag[3] + (e.clientY - drag[1]) * 0.005, -1.34, 1.34);
};
view.onpointerup =
  view.onpointercancel =
  view.onlostpointercapture =
    (e) => {
      drag = null;
      holds.delete(e.pointerId);
    };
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
  KeyN: "item",
  KeyR: "scan",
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
  if (s.emergency) return;
  brake();
  holds.clear();
  $("#log").replaceChildren(
    ...finds.map((i) => {
      let li = document.createElement("li");
      li.textContent = i.taken
        ? "✓ " + i.name + " · " + i.story
        : "○  Unknown " + String(i.id + 1).padStart(2, "0");
      return li;
    }),
  );
  $("#guide").showModal();
};
$("#back").onclick = () => $("#guide").close();
$("#aft").onclick = () => {
  sound();
  lookX = isAft() ? 0 : PI + (portrait ? 0.38 : 0);
  lookY = 0;
  dirty = true;
};

function aim(c) {
  c.updateWorldMatrix(true, false);
  ray.ray.origin.setFromMatrixPosition(c.matrixWorld);
  ray.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
  let safety = hitSafety(ray, s);
  if (safety) return safety;
  let result = ray
    .intersectObject(panel, true)
    .find((h) => h.object === panel || h.object.userData.control);
  return result
    ? {
        key:
          result.object.userData.control ||
          helm.hit(result.uv.x * W, (1 - result.uv.y) * H),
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
      if (hit.key === "lever")
        leverStart = {
          id: c,
          y: new V(0, 0, -1).applyQuaternion(c.quaternion).y,
        };
      press(c, hit.key);
      e.data.gamepad?.hapticActuators?.[0]?.pulse?.(0.36, 70);
    }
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
    say("Select NEXT ITEM to approach a signal", 6);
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
  let shade = warning.visible;
  warning.visible = false;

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
  warning.visible = shade;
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
say("NEXT ITEM  ·  Approach a signal, then scan it", 5);
function step(ms) {
  const dt = clamp((ms - (previous ?? ms)) / 1000, 0.001, 0.08);
  previous = ms;
  const vr = renderer.xr.isPresenting;
  if ($("#guide").open && !vr) return;
  s.t += dt;
  s.held = new Set(holds.values());
  let input = { turn: 0, up: 0, forward: 0 };
  if (vr) vrInput(input);
  else cam.rotation.set(lookY, lookX, 0, "YXZ");
  emergency(dt);
  drive(dt, input);
  cab.position.copy(s.p);
  cab.rotation.set(0, s.yaw, 0, "YXZ");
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
  const creatures = tickOcean(s.t, s.p);
  animals.tick(s, dt, creatures, fx);
  frame.rotation.z = vr ? s.rock * 0.62 : 0;
  if (!vr) cam.rotation.z = s.rock;
  scanTick();
  moveClaw(s, dt, fx, finish);
  tickCab(s);
  if (s.fade > 0) {
    warning.visible = true;
    warning.material.color.set(0);
    warning.material.opacity = s.fade;
  }
  if (s.cam && !s.emergency) updateFeed(vr);
  frame.visible = true;
  panel.visible = vr;
  monitor.visible = vr && s.cam !== 0;
  band.visible = vr && !!message();
  if (!vr) {
    const alpha = s.emergency
      ? clamp((s.t - s.emergency - 2.2) / 1.15, 0, 1)
      : s.fade;
    document.body.classList.toggle("blackout", alpha > 0.01);
    if (alpha > 0) document.body.style.setProperty("--fade", alpha);
  }
  if (dirty || s.t - lastPaint > 0.105) paint(vr);
  renderer.render(scene, cam);
  if (!vr && s.cam && !s.emergency && !isAft()) displayFeed();
}
renderer.setAnimationLoop(step);
