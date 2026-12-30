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
ocean(new Scene());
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
    assert(start.distanceTo(i.p) < 14 && clear(start, i.p), i.name);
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
