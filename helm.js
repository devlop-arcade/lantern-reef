import { sites, finds, TAU, PI, cos, sin, clamp } from "./ocean.js";
import { Vector3 } from "three";
export const stations = sites.map(([name, x, y, z]) => ({
  name,
  p: new Vector3(x, y, z),
}));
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
export const W = 1664,
  H = 252;
const mint = "#7effdc",
  amber = "#ffc773",
  dim = "#779a9b",
  white = "#dfebdf";
export function makeHelm() {
  const surface = document.createElement("canvas");
  surface.width = W;
  surface.height = H;
  const c = surface.getContext("2d");
  let controls = [];
  const grad = (y, h, ...colors) => {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  };
  function rect(x, y, w, h, r, col, line, lw = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = col;
    c.fill();
    if (line) {
      c.lineWidth = lw;
      c.strokeStyle = line;
      c.stroke();
    }
  }
  function text(
    str,
    x,
    y,
    size,
    color = white,
    align = "center",
    face = "monospace",
  ) {
    c.font = "bold " + size + "px " + face;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y);
  }
  function line(x, y, u, v, col, w = 2) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function disk(x, y, r, col, border, lw = 2) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = col;
    c.fill();
    if (border) {
      c.lineWidth = lw;
      c.strokeStyle = border;
      c.stroke();
    }
  }
  const hot = (key, x, y, w, h) => controls.push({ key, x, y, w, h });
  function bolt(x, y) {
    disk(x, y, 8, "#101918", "#65747b");
    disk(x, y - 1, 6, grad(y - 7, 13, "#a7b8bc", "#425355"));
    line(x - 4, y + 2, x + 4, y - 3, "#21272c", 2.5);
  }
  // Draw the actual triangle mesh as a rotating sonar silhouette with a wire overlay.
  function model(f, u, time) {
    c.save();
    c.translate(685, 127);
    const t = 0.76 * sin(time * 0.93),
      range = 168 * u - 84;
    c.beginPath();
    c.rect(-77, -84, 154, range + 84);
    c.clip();
    for (const o of f.obj.children) {
      let a = o.geometry.attributes.position;
      c.beginPath();
      for (let i = 0; i < a.count; i++) {
        let x = a.getX(i),
          y = -a.getY(i) * 100,
          z = a.getZ(i);
        let px = (x * cos(t) + z * sin(t)) * 99;
        if (i % 3 === 0) c.moveTo(px, y);
        else c.lineTo(px, y);
        if (i % 3 === 2) c.closePath();
      }
      c.lineWidth = 0.95;
      c.strokeStyle = "#78ffdc";
      c.stroke();
    }
    c.restore();
    if (u < 1) line(614, 127 + range, 756, 127 + range, mint, 3);
  }
  function draw(s) {
    const { t, p, yaw, nearest, goal, auto, arm, lock, scan } = s;
    const contact = arm?.item || lock || scan?.item || s.prize;
    controls = [];
    c.clearRect(0, 0, W, H);
    rect(
      0,
      1,
      W,
      H,
      30,
      grad(0, H, "#718089", "#273842", "#121d23", "#07131b"),
      "#06202d",
      3,
    );
    for (let [x, w] of [
      [9, 380],
      [395, 206],
      [607, 456],
      [1069, 379],
      [1454, 201],
    ]) {
      rect(
        x,
        13,
        w,
        226,
        15,
        grad(0, 217, "#43525b", "#2f414b", "#192a34"),
        "#0b1a22",
        4,
      );
      for (let a of [x + 15, x + w - 15]) for (let b of [29, 222]) bolt(a, b);
    }
    // Binnacle, heading-up sonar and depth counter.
    disk(
      132,
      126,
      106,
      grad(25, 197, "#c1c6b7", "#434d4c", "#0d161c", "#819099"),
      "#0c181f",
      4,
    );
    disk(132, 126, 97, "#061b1d", "#061117", 5);
    for (let i = 0; i < 60; i++) {
      let a = (i * TAU) / 60,
        r = i % 5 ? 88 : 81;
      line(
        132 + r * sin(a),
        126 - r * cos(a),
        132 + 91 * sin(a),
        126 - 91 * cos(a),
        i % 5 ? dim : white,
        2,
      );
    }
    for (let r of [26, 53, 80]) disk(132, 126, r, "#082b2b55", "#26544f");
    for (let i = 0; i < 24; i++) {
      let a = t * 1.56 - i * 0.045;
      c.beginPath();
      c.moveTo(132, 126);
      c.arc(132, 126, 79, a - 0.05, a);
      c.fillStyle = "rgba(61,255,182," + (0.19 - i * 0.007) + ")";
      c.fill();
    }
    for (let f of finds) {
      if (f.taken) continue;
      let v = f.p.clone().sub(p),
        a = Math.atan2(v.x, -v.z) + yaw;
      let r = Math.min(76, v.length() * 1.5);
      if (r >= 76 && f !== goal) continue;
      disk(132 + sin(a) * r, 126 - cos(a) * r, 5, f === goal ? amber : mint);
    }
    text("▲", 132, 126, 17, mint);
    for (let [i, [key, value]] of [
      ["DEPTH", Math.round(-p.y) + "m"],
      ["KNOTS", (s.speed * 1.944).toFixed(1)],
      ["CARGO", finds.filter((f) => f.taken).length + "/12"],
    ].entries()) {
      let y = 47 + i * 65;
      text(key, 304, y, 17);
      rect(252, y + 11, 104, 35, 5, "#051719", "#516168");
      text(value, 304, y + 30, 26, i === 2 ? amber : mint);
    }
    function keycap(key, x, y, w, h, label, lit = false, size = 21) {
      const down = s.held.has(key),
        glow = lit || s.hover === key;
      hot(key, x, y, w, h);
      rect(x, y, w, h, 10, "#081014", "#63717a");
      let dy = down ? 8 : 4;
      rect(
        x + 5,
        y + dy,
        w - 10,
        h - dy - 7,
        6,
        lit
          ? grad(y, h, "#ffdf97", "#ffad44", "#be6822")
          : grad(y, h, "#61727d", "#30424a", "#182730"),
        glow ? amber : "#0f1e25",
      );
      text(
        label,
        x + w / 2,
        y + h / 2 + dy - 2,
        size,
        lit ? "#301b0c" : glow ? amber : white,
        "center",
        "Arial",
      );
    }
    keycap(
      "lights",
      414,
      46,
      168,
      70,
      ["LIGHTS  ○", "LIGHTS  I", "LIGHTS  II"][s.lights],
      s.lights === 2,
    );
    keycap(
      "camera",
      414,
      134,
      168,
      70,
      s.cam ? cams[s.cam].toUpperCase() : "CAMERA",
    );
    rect(628, 33, 414, 186, 17, "#030b10", "#657980", 3);
    rect(635, 39, 400, 174, 13, grad(40, 170, "#113538", "#061b1f", "#09282a"));
    for (let j = 0; j < 39; j++)
      line(641, 47 + 4 * j, 1030, 47 + 4 * j, "#5885781e", 1);
    if (contact) {
      let u = scan?.u ?? 1;
      c.save();
      c.beginPath();
      c.rect(637, 42, 147, 162);
      c.clip();
      c.translate(25, 0);
      model(contact, u, t);
      c.restore();
      let a = arm;
      text(
        scan
          ? "ANALYSING"
          : a
            ? a.phase.toUpperCase()
            : lock
              ? "IDENTIFIED"
              : "ARCHIVED",
        798,
        70,
        20,
        mint,
        "left",
      );
      text(
        scan ? Math.floor(100 * u) + "%" : contact.name,
        798,
        112,
        26,
        white,
        "left",
        "Arial",
      );
      text(
        scan
          ? scan.paused
            ? "Tap SCAN again"
            : scan.style === "hold"
              ? "Hold SCAN"
              : "Sweep in progress"
          : a && a.phase === "release"
            ? a.item.mode.toUpperCase() +
              "  " +
              (a.item.mode === "hold"
                ? Math.round(a.progress * 100) + "%"
                : a.step + "/" + a.item.amount)
            : lock
              ? Math.round(-contact.p.y) +
                " m  /  " +
                contact.mode.toUpperCase()
              : "Sample secured",
        798,
        148,
        19,
        amber,
        "left",
      );
      rect(798, 175, 211, 10, 4, "#0d4c4a");
      if (a?.phase === "release" && a.item.mode === "time") {
        rect(929, 175, 80, 10, 3, mint);
        rect(798 + 202 * (a.meter ?? 0), 169, 8, 22, 3, white);
      } else
        rect(
          798,
          175,
          Math.max(2, 211 * (scan ? u : a ? a.progress : 1)),
          10,
          4,
          mint,
        );
    } else {
      let site = stations[s.site],
        dist = (goal || site).p.distanceTo(p);
      text(
        auto
          ? "AUTO  /  " + Math.round(dist) + " m"
          : "HDG " +
              String(
                ((Math.round((-yaw * 180) / PI) % 360) + 360) % 360,
              ).padStart(3, "0") +
              "°",
        654,
        67,
        19,
        mint,
        "left",
      );
      text("LR–07", 1015, 67, 18, dim, "right");
      text(
        goal ? "Unknown signal" : site.name,
        834,
        108,
        29,
        white,
        "center",
        "Arial",
      );
      line(650, 135, 1018, 135, "#39615e");
      text("‹", 658, 109, 30, mint);
      text("›", 1012, 109, 30, mint);
    }
    hot("prev", 625, 40, 110, 99);
    hot("next", 735, 40, 304, 99);
    if (!contact) {
      text(
        auto
          ? "■   STOP"
          : goal && nearest
            ? "SIGNAL IN RANGE"
            : goal
              ? "▶   RESUME"
              : "▶   GO TO SITE",
        834,
        171,
        22,
        amber,
      );
      hot(goal && nearest && !auto ? "scan" : "pilot", 634, 136, 402, 81);
    } else controls.splice(-2);
    keycap(
      "item",
      1091,
      31,
      334,
      77,
      auto ? "STOP" : arm || scan ? "CANCEL" : "NEXT ITEM",
      !auto && !nearest && !lock && !arm && !scan,
      26,
    );
    for (let [i, key, label, lit] of [
      [
        0,
        "scan",
        "SCAN",
        !!nearest &&
          !lock &&
          !arm &&
          (!scan || scan.paused || scan.style === "hold"),
      ],
      [1, "claw", "CLAW", !!lock && (!arm || arm.phase === "release")],
    ]) {
      let x = 1174 + 167 * i,
        y = 167;
      hot(key, x - 77, 109, 154, 124);
      const active = lit && (arm?.item.mode !== "time" || arm.window);
      const tint = i ? amber : mint;
      disk(x, y, 54, "#0c181d", "#748485", 4);
      disk(x, y, 47, grad(y - 44, 90, "#41545e", "#102028"));
      if (active) {
        c.shadowColor = tint;
        c.shadowBlur = 17 + 8 * sin(t * 4);
      }
      disk(
        x,
        y + (s.held.has(key) ? 4 : 0),
        42,
        active
          ? grad(y - 45, 86, "#fffde2", tint, i ? "#db7a1f" : "#39b6a6")
          : grad(y - 45, 86, "#5a707b", "#22343e", "#15262d"),
        s.hover === key || active ? tint : "#111d24",
        4,
      );
      c.shadowBlur = 0;
      text(label, x, y + 2, 21, active ? "#091e22" : white, "center", "Arial");
    }
    // A four-way stick and a separate ballast rocker.
    disk(1531, 125, 56, "#111c22", "#74828a", 4);
    for (let i = 0; i < 4; i++)
      disk(1531, 125, 48 - i * 9, "#13212a", "#273b46", 3);
    const down = (k) => +s.held.has(k);
    let x = 1531 + 22 * (down("right") - down("left")),
      y = 125 + 21 * (down("reverse") - down("forward"));
    disk(
      x,
      y,
      25,
      grad(y - 24, 50, "#d9dfd9", "#70848c", "#283b48"),
      "#07141f",
      3,
    );
    for (let [key, x, y, label] of [
      ["left", 1480, 125, "‹"],
      ["right", 1582, 125, "›"],
      ["forward", 1531, 56, "▲"],
      ["reverse", 1531, 196, "▼"],
    ]) {
      hot(key, x - 31, y - 32, 62, 64);
      text(label, x, y, 25, s.hover === key ? amber : white);
    }
    hot("brake", 1509, 100, 44, 52);
    keycap("rise", 1605, 47, 44, 77, "+", false, 27);
    keycap("dive", 1605, 129, 44, 77, "−", false, 27);
  }
  return {
    draw,
    surface,
    hit: (x, y) =>
      controls.find(
        (v) => x >= v.x && y >= v.y && x < v.x + v.w && y < v.y + v.h,
      )?.key,
  };
}
