import { specimen, beginGrip, operate, claw, survey } from "./salvage.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { V, sites, finds, open, clear, route, ocean } from "./ocean.js";

// Materialize the same hull geometry and collision volumes as the browser.
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      fillText() {},
      fillRect() {},
      createRadialGradient() {
        return { addColorStop() {} };
      },
    }),
  }),
};
const world = new Scene();
ocean(world);
finds.forEach((f) => specimen(world, f));
const destinations = [
  ...sites.map(([name, x, y, z]) => new V(x, y, z)),
  ...finds.map((f) => f.p.clone().add(new V(0, 1, 6))),
];
test("all stations and salvage approaches are accessible in both directions", () => {
  for (const [i, start] of destinations.entries()) {
    assert(open(start));
    for (const [j, end] of destinations.entries()) {
      if (i === j) continue;
      let path = route(start, end),
        pos = start;
      for (const stop of path) {
        assert(clear(pos, stop), "Obstruction from " + i + " to " + j);
        pos = stop;
      }
      assert(pos.equals(end), "Route failed from " + i + " to " + j);
    }
  }
});
test("claw can reach every object from its approach", () => {
  for (let i of finds) {
    const start = destinations[i.id + sites.length];
    assert(start.distanceTo(i.p) < 12 && clear(start, i.p), i.name);
  }
});
test("solid hull, seabed, surface and boundary stop the boat", () => {
  for (let p of [
    [32, -38, -154],
    [0, -270, -333],
    [0, 0, 1],
    [145, -8, 0],
  ])
    assert(!open(new V(...p)));
});

test("Hidden samples require identification, then a deliberate claw action", () => {
  const cab = new Scene(),
    { animate } = claw(cab);
  const s = { t: 0, held: new Set(), p: cab.position };
  const modes = new Set();
  for (let item of finds) {
    s.p.copy(item.p).add(new V(0, 1, 6));
    s.held.clear();
    s.arm = s.scan = s.lock = null;
    survey(s);
    assert(!item.obj.visible && !item.halo.visible);
    s.lock = item;
    survey(s);
    assert(item.obj.visible && item.halo.visible);
    modes.add(item.mode);
    beginGrip(s);
    let secured = null;
    const tick = () => {
      s.t += 0.04;
      animate(
        s,
        0.04,
        () => {},
        (f) => {
          secured = f;
        },
      );
    };
    for (let i = 0; i < 150; i++) tick();
    assert.equal(s.arm.phase, "release");
    assert.equal(s.arm.progress, 0);
    if (item.mode === "time") {
      while (s.arm.window) tick();
      operate(s, () => {});
      assert.equal(s.arm.progress, 0);
    }
    s.held.add("claw");
    for (let i = 0; i < 400 && !secured; i++) {
      if (item.mode !== "time" || s.arm.window) operate(s, () => {});
      tick();
    }
    assert.equal(secured, item, item.name);
    assert.equal(s.arm.phase, "return");
  }
  assert.equal(modes.size, 4);
});
