import * as T from "three";
const $ = (s) => document.querySelector(s),
  R = Math.random,
  { sin, cos, PI } = Math,
  tau = 2 * PI,
  V = T.Vector3;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(70, 1, 0.025, 90),
  renderer = new T.WebGLRenderer({ antialias: true });
const canvas = renderer.domElement;
document.body.append(canvas);
renderer.xr.enabled = true;
function resize() {
  if (renderer.xr.isPresenting) return;
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
cam.position.y = 1.55;
scene.fog = new T.FogExp2(0x076591, 0.067);
scene.add(new T.HemisphereLight(0xcfffff, 0x9875ff, 1.85));
const sun = new T.DirectionalLight(0xfff6c8, 2);
sun.position.set(3, 10, 2);
scene.add(sun);
function mesh(geo, mat, parent = scene, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  parent.add(o);
  o.position.set(x, y, z);
  return o;
}
const flat = (color) => new T.MeshBasicMaterial({ color }),
  lit = (color) => new T.MeshLambertMaterial({ color, flatShading: true });
const time = { value: 0 };
mesh(
  new T.SphereGeometry(60, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { t: time },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;uniform float t;void main(){
vec3 d=normalize(p);float h=smoothstep(-.35,.82,d.y);
vec3 c=mix(vec3(.012,.065,.24),vec3(.01,.79,.88),h);
float a=atan(d.x,-d.z)+d.y*.15;
float beam=pow(.5+.5*sin(24.*a+sin(37.*a+t*.21)+t*.13),5.);
c+=vec3(.23,.45,.42)*(beam*.35+.14*sin(a*9.+t*.1)+.24)*h;
float l=max(dot(d,normalize(vec3(.32,.8,-1.))),0.);
c+=vec3(.6,1.,.85)*(pow(l,15.)*.52+pow(l,120.));
gl_FragColor=vec4(c,1.);}`,
  }),
);
// Batch the reef into a few draw calls.
const rock = new T.IcosahedronGeometry(1, 0),
  stem = new T.CylinderGeometry(0.68, 1, 1, 6),
  ball = new T.IcosahedronGeometry(1, 1);
const batches = new Map(),
  tmp = new T.Object3D();
function piece(g, c, x, y, z, w, h, b, tilt = 0, turn = 0) {
  tmp.position.set(x, y, z);
  tmp.scale.set(w, h, b);
  tmp.rotation.set(0, turn, tilt, "YXZ");
  tmp.updateMatrix();
  if (!batches.has(g)) batches.set(g, []);
  batches.get(g).push([tmp.matrix.clone(), new T.Color(c)]);
}
const floor = new T.PlaneGeometry(80, 80, 100, 100);
floor.rotateX(-PI / 2);
const pos = floor.attributes.position;
for (let i = 0; i < pos.count; i++) {
  let x = pos.getX(i),
    z = pos.getZ(i);
  pos.setY(i, -0.14 + 0.09 * sin(x * 2 + z) + 0.06 * cos(z * 3) + 0.04 * R());
}
floor.computeVertexNormals();
mesh(floor, lit(0x229fa6));
function branch(x, y, z, h, a, c, n) {
  let dx = -sin(a) * h,
    dy = cos(a) * h;
  piece(
    stem,
    c,
    x + dx / 2,
    y + dy / 2,
    z,
    0.055 * h + 0.01,
    h,
    0.055 * h + 0.01,
    a,
  );
  if (n)
    for (let s of [-1, 1])
      branch(
        x + dx,
        y + dy,
        z + 0.09 * s,
        h * (0.62 + R() * 0.25),
        a * 0.65 + s * (0.27 + R() * 0.56),
        c,
        n - 1,
      );
  else piece(rock, 0xffbf88, x + dx, y + dy, z, 0.04, 0.065, 0.04);
}
for (let i = 0; i < 175; i++) {
  let a = i * 2.4,
    r = 3.9 + R() ** 1.5 * 17,
    x = r * sin(a),
    z = r * cos(a),
    s = 0.3 + R() * 0.9;
  let y = s * (r > 7 ? R() * 4 + 0.3 : 0.12 + Math.abs(sin(a)) * 0.64);
  piece(
    rock,
    [0x174373, 0x202666, 0x225889][i % 3],
    x,
    -0.25,
    z,
    s * 1.55,
    y + 0.25,
    s * 1.25,
    0,
    a,
  );
  if (i % 3 === 0)
    branch(
      x,
      y - 0.1,
      z,
      s * 0.65,
      0,
      [0xff456c, 0xff883b, 0xdb49dc][(i % 5) % 3],
      3,
    );
  else
    for (let j = -3; j <= 3; j++) {
      let h = s * (0.17 + 0.46 * R());
      piece(
        ball,
        [0x1adcbe, 0x993cdd, 0xfe547e, 0x07afcc][i % 4],
        x + j * s * 0.115,
        y + h * 0.48 - 0.19,
        z + 0.2 * R(),
        0.11 * s,
        h,
        0.13 * s,
        -j * 0.28,
      );
    }
}
for (let i = 0; i < 450; i++) {
  let a = R() * tau,
    r = 0.95 + R() * 6,
    h = 0.05 + R() * 0.34;
  piece(
    rock,
    i % 2 ? 0x26e7ab : 0x089999,
    r * sin(a),
    h * 0.4 - 0.09,
    r * cos(a),
    0.047,
    h,
    0.04,
    R() - 0.5,
  );
}
for (let [g, data] of batches) {
  let m = new T.InstancedMesh(g, lit(0xffffff), data.length);
  data.forEach(([mat, col], i) => {
    m.setMatrixAt(i, mat);
    m.setColorAt(i, col);
  });
  scene.add(m);
}
const dots = new T.BufferGeometry(),
  coords = [];
for (let i = 0; i < 1700; i++)
  coords.push(R() * 24 - 12, R() * 13 - 2, R() * 24 - 12);
dots.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
const dust = new T.Points(
  dots,
  new T.PointsMaterial({
    size: 0.024,
    color: 0xaaffff,
    transparent: true,
    opacity: 0.62,
  }),
);
scene.add(dust);
const fish = [];
for (let i = 0; i < 34; i++) {
  let f = new T.Group(),
    s = 0.1 + R() * 0.18;
  scene.add(f);
  f.scale.setScalar(s);
  mesh(ball, lit([0xffb226, 0xff6472, 0x3bdbff][i % 3]), f).scale.set(
    1,
    0.53,
    0.3,
  );
  mesh(rock, lit(0xffcf54), f, -1, 0, 0).scale.set(0.48, 0.53, 0.12);
  mesh(ball, flat(0x092039), f, 0.53, 0.1, 0.2).scale.setScalar(0.12);
  fish.push(f);
}
const glow = document.createElement("canvas");
glow.width = glow.height = 128;
const ctx = glow.getContext("2d"),
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
grad.addColorStop(0, "white");
grad.addColorStop(0.32, "#ffffff88");
grad.addColorStop(1, "#ffffff00");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const map = new T.CanvasTexture(glow);
function halo(parent, color, size) {
  let o = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  o.scale.setScalar(size);
  parent.add(o);
  return o;
}
let finalAngle = 0,
  count = 0,
  playing = false,
  endTime = 0,
  t = 0;
const jellies = [];
for (let i = 0; i < 8; i++) {
  const j = new T.Group();
  scene.add(j);
  let c = [0xff619e, 0xffaf38, 0x3effed, 0xc784ff][i % 4];
  const dome = mesh(
    new T.SphereGeometry(0.26, 26, 12, 0, tau, 0, PI * 0.54),
    new T.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.74,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    j,
  );
  mesh(ball, flat(0xfff9ca), j, 0, 0.06, 0).scale.set(0.145, 0.104, 0.145);
  mesh(new T.TorusGeometry(0.254, 0.014, 6, 32), flat(0xfffbd1), j).rotation.x =
    PI / 2;
  for (let k = 0; k < 9; k++) {
    let a = (tau * k) / 9,
      pts = [];
    for (let n = 0; n < 10; n++)
      pts.push(
        new V(
          0.18 * cos(a) + 0.038 * sin(a + n * 0.8),
          -n * (0.031 + 0.015 * R() + 0.01 * sin(a)),
          0.18 * sin(a),
        ),
      );
    mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.009, 4, false),
      flat(c),
      j,
    );
  }
  j.userData = { light: halo(j, c, 1.5), dome };
  jellies.push(j);
}
// Manta travels along local -Z, with independently flexing fins.
const manta = new T.Group();
scene.add(manta);
mesh(ball, lit(0x124579), manta).scale.set(0.88, 0.28, 1.35);
mesh(ball, lit(0xb7fff9), manta, 0, -0.12, 0).scale.set(0.85, 0.2, 1.29);
const wings = [];
for (let s of [-1, 1]) {
  let g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        s * 0.36,
        0,
        -1,
        s * 1.3,
        0.06,
        -0.82,
        s * 3,
        0,
        0.5,
        s * 1.18,
        0,
        0.48,
        s * 0.36,
        0,
        1,
      ],
      3,
    ),
  );
  g.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4]);
  g.computeVertexNormals();
  let mat = lit(0x206fc1);
  mat.side = T.DoubleSide;
  let w = mesh(g, mat, manta);
  wings.push(w);
  for (let k = 0; k < 10; k++)
    mesh(
      ball,
      flat(0x69ffef),
      w,
      s * (0.8 + k * 0.16),
      -0.035,
      -0.53 + k * 0.103,
    ).scale.set(0.05, 0.025, 0.08);
  mesh(ball, lit(0x157fa2), manta, s * 0.52, -0.04, -1).scale.set(
    0.14,
    0.14,
    0.61,
  );
  mesh(ball, flat(0xffdc91), manta, s * 0.65, 0.02, -0.82).scale.setScalar(
    0.085,
  );
}
mesh(stem, lit(0x144678), manta, 0, 0, 2).scale.set(0.035, 2.6, 0.035);
manta.children.at(-1).rotation.x = PI / 2;
const label = document.createElement("canvas");
label.width = 1024;
label.height = 128;
const pen = label.getContext("2d"),
  texture = new T.CanvasTexture(label);
texture.colorSpace = T.SRGBColorSpace;
const panel = mesh(
  new T.PlaneGeometry(1.65, 0.206),
  new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  }),
);
panel.renderOrder = 10;
let last = "";
function status(msg) {
  if (last === msg) return;
  last = msg;
  $("#status").textContent = msg;
  pen.clearRect(0, 0, 1024, 128);
  pen.fillStyle = "#01203abc";
  pen.beginPath();
  pen.roundRect(0, 0, 1024, 128, 64);
  pen.fill();
  pen.textAlign = "center";
  pen.font = "bold 48px sans-serif";
  pen.fillStyle = "white";
  pen.fillText(msg, 512, 80);
  texture.needsUpdate = true;
}
let audio;
function sound() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
}
function pop() {
  if (!audio) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    now = audio.currentTime;
  o.frequency.value = 310 + count * 30;
  o.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
  v.gain.value = 0.085;
  v.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(now + 0.29);
}
const ray = new T.Raycaster(),
  pointer = new T.Vector2(5, 5),
  aim = new V();
function target() {
  let best = null,
    min = 0.45;
  for (let j of jellies)
    if (j.visible) {
      let d = ray.ray.distanceToPoint(j.position);
      if (d < min) {
        best = j;
        min = d;
      }
    }
  return best;
}
function reset() {
  count = 0;
  for (let j of jellies) j.visible = true;
  manta.visible = false;
}
function take(j, source) {
  if (!playing) return;
  if (count === 8) {
    if (t - endTime > 3) reset();
    return;
  }
  if (!j) return;
  count++;
  j.visible = false;
  pop();
  source?.gamepad?.hapticActuators?.[0]?.pulse?.(0.45, 90);
  if (count === 8) {
    endTime = t;
    (renderer.xr.isPresenting
      ? renderer.xr.getCamera()
      : cam
    ).getWorldDirection(view);
    finalAngle = Math.atan2(view.x, -view.z);
    manta.visible = true;
  }
}
function point(c) {
  ray.ray.origin.setFromMatrixPosition(c.matrixWorld);
  ray.ray.direction.set(0, 0, -1).transformDirection(c.matrixWorld);
  return target();
}
const hands = [0, 1].map((i) => {
  let c = renderer.xr.getController(i);
  scene.add(c);
  let line = mesh(
    stem,
    new T.MeshBasicMaterial({
      color: 0xadfff4,
      transparent: true,
      opacity: 0.65,
    }),
    c,
  );
  line.rotation.x = PI / 2;
  let dot = mesh(ball, flat(0xffec98), c);
  dot.scale.setScalar(0.025);
  c.addEventListener("select", (e) => take(point(c), e.data));
  return { c, line, dot };
});
let yaw = 0,
  pitch = 0,
  drag;
function mouse(e) {
  pointer.set(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  ray.setFromCamera(pointer, cam);
  return target();
}
canvas.onpointerdown = (e) => {
  if (!playing) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, yaw, pitch };
};
canvas.onpointermove = (e) => {
  if (!playing) return;
  if (drag) {
    yaw = drag.yaw + (e.clientX - drag.x) * 0.005;
    pitch = T.MathUtils.clamp(
      drag.pitch + (e.clientY - drag.y) * 0.005,
      -1.4,
      1.4,
    );
    cam.rotation.set(pitch, yaw, 0, "YXZ");
    cam.updateMatrixWorld();
  }
  canvas.style.cursor = mouse(e) ? "pointer" : "grab";
};
canvas.onpointerup = (e) => {
  if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8)
    take(mouse(e));
  drag = null;
};
canvas.onpointercancel = () => (drag = null);
function start(vr) {
  reset();
  playing = true;
  $("header").hidden = $("footer").hidden = true;
  $("#status").hidden = vr;
}
$("#play").onclick = () => {
  sound();
  start(false);
};
if (navigator.xr)
  navigator.xr
    .isSessionSupported("immersive-vr")
    .then((ok) => {
      if (ok) {
        $("#vr").hidden = false;
        $("#play").textContent = "Play on screen";
        $("#help").textContent =
          "Point and pull either trigger in VR · Drag and tap on screen";
      }
    })
    .catch(() => {});
$("#vr").onclick = async () => {
  try {
    sound();
    const session = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    await renderer.xr.setSession(session);
    start(true);
  } catch (e) {
    $("#help").textContent =
      "Could not enter VR. Allow headset access and try again.";
  }
};
renderer.xr.addEventListener("sessionend", () => {
  playing = false;
  reset();
  $("header").hidden = $("footer").hidden = false;
  cam.position.set(0, 1.55, 0);
  cam.rotation.set(0, 0, 0);
  yaw = pitch = 0;
  resize();
});
const view = new V(),
  eye = new V(),
  delta = new V();
let prev = 0;
reset();
renderer.setAnimationLoop((ms) => {
  t += Math.min(0.05, Math.max(0, (ms - prev) / 1000));
  prev = ms;
  time.value = t;
  const vr = renderer.xr.isPresenting;
  dust.position.y = sin(t * 0.24) * 1.3;
  dust.rotation.y = t * 0.012;
  fish.forEach((f, i) => {
    let a = t * (i < 17 ? 0.21 : -0.16) + i * 0.105,
      r = 5 + (i % 6) * 0.46;
    f.position.set(
      r * sin(a),
      2.55 + 0.68 * sin(i * 61) + 0.21 * sin(t + i),
      -r * cos(a),
    );
    f.rotation.y = -a + (i < 17 ? 0 : PI) + sin(7 * t + i) * 0.14;
  });
  jellies.forEach((j, i) => {
    let a =
        [0, -0.65, 0.64, -1.36, 1.42, 2.18, -2.35, 3.08][i] +
        0.09 * sin(0.45 * t + i),
      r = 3.05 + 0.52 * cos(i * 3 + t * 0.32);
    j.position.set(
      r * sin(a),
      [1.54, 2.18, 1.26, 1.73, 2.4, 1.64, 2.23, 1.34][i] +
        0.17 * sin(1.44 * t + i),
      -r * cos(a),
    );
    j.scale.setScalar(0.95 + 0.06 * sin(3 * t + i));
    j.rotation.y = t * 0.32;
    j.userData.light.scale.setScalar(1.45);
  });
  cam.updateMatrixWorld();
  if (vr) {
    for (let { c, line, dot } of hands)
      if (c.visible) {
        let j = point(c),
          len = j
            ? Math.max(0.03, ray.ray.origin.distanceTo(j.position) - 0.23)
            : 2.2;
        line.scale.set(0.004, len, 0.004);
        line.position.z = -len / 2;
        dot.position.z = -len;
        dot.visible = !!j;
        if (j) j.userData.light.scale.setScalar(2.3);
      }
  } else {
    ray.setFromCamera(pointer, cam);
    let j = target();
    if (j) j.userData.light.scale.setScalar(2.3);
  }
  panel.visible = vr && playing;
  if (playing) {
    if (vr) renderer.xr.updateCamera(cam);
    const camera = vr ? renderer.xr.getCamera() : cam;
    camera.getWorldPosition(eye);
    camera.getWorldDirection(view);
    let smallest = 10,
      angle = 0;
    for (let j of jellies)
      if (j.visible) {
        delta.copy(j.position).sub(eye);
        let a = Math.atan2(
          view.x * delta.z - view.z * delta.x,
          view.x * delta.x + view.z * delta.z,
        );
        if (Math.abs(a) < smallest) {
          smallest = Math.abs(a);
          angle = a;
        }
      }
    const hint =
      smallest < Math.min(0.49, cam.aspect * 0.55) || (vr && smallest < 0.49)
        ? ""
        : angle < 0
          ? "  ·  ← Turn left"
          : "  ·  Turn right →";
    status(
      count === 8
        ? t - endTime < 3
          ? "The manta has arrived!"
          : (vr ? "Pull trigger" : "Tap") + " to dive again"
        : count +
            " / 8" +
            (hint ||
              (vr ? "  ·  Aim and pull trigger" : "  ·  Drag to look around")),
    );
    panel.position.copy(eye).addScaledVector(view, 2);
    panel.position.y -= 0.73;
    panel.quaternion.copy(camera.quaternion);
    if (count === 8) {
      let a = finalAngle - 0.33 + (t - endTime) * 0.35;
      manta.position.set(4.8 * sin(a), 2.86 + 0.42 * sin(a * 2), -4.8 * cos(a));
      manta.rotation.y = -PI / 2 - a;
      wings.forEach(
        (w, i) => (w.rotation.z = (i ? 1 : -1) * 0.35 * sin(t * 2)),
      );
    }
  }
  renderer.render(scene, cam);
});
