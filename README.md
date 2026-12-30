# Lantern Reef
[Play in a browser](https://devlop-arcade.github.io/lantern-reef/) · [Send to Meta Quest](https://www.oculus.com/open_url/?url=https%3A%2F%2Fdevlop-arcade.github.io%2Flantern-reef%2F)

Pilot a research sub from Whale Sound to the 240 m Squid Basin. The four-funnel SS Meridian has an open passage through its grand atrium. Follow the glowing jellyfish down the rift. Look up for whales, and switch on high beams in the deep.

## At the helm

- Select **Enter VR** from the Quest browser while seated and facing forward. Both controllers have the same controls. One is enough.
- Aim at the dashboard and press the trigger. Hold a helm button for thrust or use the thumbstick. Squeeze grip to stop autopilot and hold it while moving the stick up or down to change depth. Look around with your head.
- Use the arrows to select one of six stations and engage **Autopilot**. Manual input takes over. Select **Stop** for an immediate halt. The sub turns and dives during travel.
- Gold sonar blips mark nearby salvage. The cyan marker indicates your destination. **Find sample** pilots to the nearest uncollected item. Choose **Grab** within 14 m of an unobstructed find. The closest reachable object comes aboard. Collect all 12 or continue exploring.
- **Lights** cycles low, high and off. **Camera** cycles port, starboard, keel, overhead, aft, claw and off. The secondary display updates at a reduced frame rate.
- Cargo persists in local browser storage when available. Use **Dive log & help** outside VR to see the inventory or reset it.

On a phone or desktop, hold the buttons, drag the view to look around and double click to face forward. Keyboard shortcuts:

| Action | Keys |
|---|---|
| Forward / reverse | W / S |
| Turn | A / D |
| Rise / dive | Q / E |
| Brake | Space |
| Change destination | Left / right arrows |
| Pilot / find sample / claw | P / N / F |
| Camera / lights | C / L |

## Development

Use Node.js 22 or newer. Run `npm ci`, `node --test navigation.test.mjs`, and `npm run build`. Commit the bundled index.html alongside source edits. It contains Three.js and its license. Open index.html directly for screen play, or serve over HTTPS for immersive WebXR. The [Pages workflow](https://github.com/devlop-arcade/lantern-reef/actions/workflows/pages.yml) rebuilds and publishes the single page on pushes to main.

For headset QA check seated alignment, each trigger and thumbstick, camera switching, frame rate at the wreck, and VR exit/re-entry.
