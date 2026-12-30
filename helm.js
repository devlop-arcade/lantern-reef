import { V, TAU, PI, cos, sin, finds, sites, min, max } from "./ocean.js";
export const cams = [
  "Off",
  "Port",
  "Starboard",
  "Keel",
  "Overhead",
  "Aft",
  "Claw",
];
export const moves = ["left", "right", "forward", "reverse", "rise", "dive"];
export const stations = sites.map(([name, x, y, z]) => ({
  name,
  p: new V(x, y, z),
}));
export const W = 1560,
  H = 330;
const cyan = "#77f5e4",
  ice = "#d3faff",
  gray = "#8cabbf",
  gold = "#ffbe5b",
  night = "#071622";
export function makeHelm() {
  const surface = document.createElement("canvas");
  surface.width = W;
  surface.height = H;
  const c = surface.getContext("2d"),
    buttons = [];
  function panel(x, y, w, h, r, fill, line, thick = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = thick;
      c.stroke();
    }
  }
  function label(
    text,
    x,
    y,
    size,
    color = ice,
    align = "center",
    mono = false,
  ) {
    c.font =
      "bold " + size + "px " + (mono ? "monospace" : "Arial, sans-serif");
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.fillText(text, x, y);
  }
  function disk(x, y, r, fill, stroke) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 2;
      c.stroke();
    }
  }
  function line(x, y, u, v, color, w = 2) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function button(
    key,
    x,
    y,
    w,
    h,
    title,
    color = ice,
    active = false,
    size = 23,
  ) {
    let hover = state.hover === key || state.held.has(key);
    let tint = active ? color : hover ? "#285261" : "#183344";
    panel(x, y + 5, w, h, 11, "#02080e");
    panel(x, y, w, h, 11, tint, active ? color : hover ? cyan : "#386072");
    label(title, x + w / 2, y + h / 2 + 1, size, active ? night : color);
    buttons.push({ key, x, y, w, h });
  }
  let state;
  function draw(s) {
    state = s;
    buttons.length = 0;
    const { p, yaw, t, site, goal, auto, nearest, arm, cam, lights, notice } =
      s;
    let target = goal || stations[site],
      d = target.p.distanceTo(p),
      n = finds.filter((i) => i.taken).length;
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#385868");
    g.addColorStop(0.045, "#152c3e");
    g.addColorStop(1, "#050f1a");
    c.clearRect(0, 0, W, H);
    panel(0, 0, W, H, 26, g, "#628394", 3);
    for (let [x, w] of [
      [15, 393],
      [418, 594],
      [1022, 523],
    ])
      panel(x, 16, w, 300, 16, night, "#325263");
    // Heading-up sonar. Bearing to the selected station remains visible beyond scan range.
    let x = 157,
      y = 165;
    disk(x, y, 128, "#0a2531", "#3b6874");
    for (let k = 0; k < 60; k++) {
      let a = (k * TAU) / 60,
        r = k % 5 === 0 ? 112 : 120;
      line(
        x + r * sin(a),
        y - r * cos(a),
        x + 125 * sin(a),
        y - 125 * cos(a),
        k % 5 ? "#32606a" : cyan,
      );
    }
    for (let r of [40, 75, 108]) disk(x, y, r, null, "#19505a");
    line(x - 109, y, x + 109, y, "#17424e");
    line(x, y - 109, x, y + 109, "#17424e");
    for (let i = 0; i < 18; i++) {
      let a = t * 1.73 - i * 0.041;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, 107, a - 0.045, a);
      c.fillStyle = "rgba(82,254,206," + (0.18 - i * 0.01) + ")";
      c.fill();
    }
    for (let item of [...finds, target]) {
      let v = item.p.clone().sub(p),
        dist = v.length(),
        a = Math.atan2(v.x, -v.z) + yaw,
        r = min(101, dist * 1.39);
      if (item !== target && (item.taken || dist > 71)) continue;
      disk(
        x + r * sin(a),
        y - r * cos(a),
        item === target ? 8 : 5,
        item === target ? cyan : gold,
      );
    }
    c.beginPath();
    c.moveTo(x, y - 13);
    c.lineTo(x - 9, y + 9);
    c.lineTo(x, y + 4);
    c.lineTo(x + 9, y + 9);
    c.fillStyle = ice;
    c.fill();
    for (let [j, [name, value]] of [
      ["DEPTH", Math.round(-p.y) + "m"],
      ["SPEED", s.speed.toFixed(1)],
      [
        "HDG",
        String(((Math.round((-yaw * 180) / PI) % 360) + 360) % 360).padStart(
          3,
          "0",
        ) + "°",
      ],
      ["CARGO", n + "/12"],
    ].entries()) {
      label(name, 344, 46 + j * 70, 17, gray);
      label(value, 344, 76 + j * 70, 29, j === 3 ? gold : cyan, "center", true);
    }
    label("0 1   /   NAVIGATION", 445, 44, 17, gray, "left", true);
    label(Math.round(d) + " m", 986, 44, 21, cyan, "right", true);
    button("prev", 438, 68, 70, 64, "‹", cyan, false, 39);
    button("next", 922, 68, 70, 64, "›", cyan, false, 39);
    label(target.name, 715, 100, 33, ice);
    button(
      "pilot",
      438,
      148,
      268,
      64,
      auto ? "Stop pilot" : "Autopilot",
      auto ? gold : cyan,
      true,
      25,
    );
    button(
      "scan",
      720,
      148,
      272,
      64,
      n === 12 ? "All recovered" : "Find sample",
      gold,
      false,
      25,
    );
    button(
      "lights",
      438,
      229,
      157,
      64,
      "Lights " + ["off", "I", "II"][lights],
      lights ? cyan : gray,
    );
    button(
      "camera",
      607,
      229,
      193,
      64,
      cam ? cams[cam] : "Camera",
      cam ? cyan : ice,
    );
    button(
      "claw",
      812,
      229,
      180,
      64,
      arm
        ? "Retrieving"
        : nearest
          ? "Grab  " + Math.round(p.distanceTo(nearest.p)) + "m"
          : "Claw",
      gold,
      !!nearest && !arm,
    );
    label("0 2   /   HELM", 1047, 44, 17, gray, "left", true);
    label(
      auto ? "AUTO" : s.speed > 0.15 ? "MANUAL" : "HOLD",
      1520,
      44,
      19,
      auto ? gold : cyan,
      "right",
      true,
    );
    button("forward", 1164, 67, 175, 66, "▲  Ahead");
    button("left", 1041, 145, 110, 67, "←", ice, false, 28);
    button("brake", 1164, 145, 175, 67, "Stop", "#ffa685");
    button("right", 1352, 145, 110, 67, "→", ice, false, 28);
    button("reverse", 1164, 227, 175, 66, "▼  Back");
    button("rise", 1360, 67, 164, 66, "↑  Rise", cyan);
    button("dive", 1360, 227, 164, 66, "↓  Dive", cyan);
    for (let k = 0; k < 8; k++)
      panel(1054 + k * 10, 235, 6, 42, 3, k < s.speed / 2 ? cyan : "#204353");
    label("m/s", 1092, 287, 16, gray);
    for (let i = 0; i < 3; i++)
      disk(1065 + i * 28, 101, 7, i < lights ? gold : "#24495d");
    disk(1500, 179, 12, arm ? gold : nearest ? cyan : "#24495d", "#456471");
  }
  return {
    surface,
    draw,
    hit: (x, y) =>
      buttons.find(
        (b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h,
      )?.key,
  };
}
