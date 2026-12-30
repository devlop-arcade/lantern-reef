# Lantern Reef

A stationary WebXR dive for Meta Quest 3. Find eight glowing jellyfish to summon a giant manta ray.

## Play

Open [Lantern Reef](https://devlop-arcade.github.io/lantern-reef/) in Quest Browser and select **Enter VR**. Aim either controller at a jellyfish and pull the trigger. Follow the arrows by turning in place. Once the manta appears, wait three seconds and pull the trigger to dive again.

For desktop and mobile, open index.html in a WebGL 2 browser. Drag to turn and click or tap to collect.

## Development

Use Node.js 22 or newer. Run `npm ci`, edit game.js or shell.html, then run `npm run build`. Commit the generated index.html along with your edits. It includes Three.js and its license, with no runtime CDN dependencies.

## Publishing

Choose **GitHub Actions** in [Pages settings](https://github.com/devlop-arcade/lantern-reef/settings/pages). Every push to `main` rebuilds the game and publishes only the bundled index.html. [View deployments or run the workflow manually](https://github.com/devlop-arcade/lantern-reef/actions/workflows/pages.yml).

Test headset tracking, both triggers, haptics, replay, frame rate and VR re-entry on hardware.
