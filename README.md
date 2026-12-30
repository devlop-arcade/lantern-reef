# Lantern Reef

A stationary WebXR dive for Meta Quest 3. Find eight glowing jellyfish to summon a giant manta ray.

## Play

Open the HTTPS site in Quest Browser and select **Enter VR**. Aim either controller at a jellyfish and pull the trigger. Follow the arrows by turning in place. Once the manta appears, wait three seconds and pull the trigger to dive again.

For desktop and mobile, open index.html in a WebGL 2 browser. Drag to turn and click or tap to collect.

## Development

Use Node.js 22 or newer. Run `npm ci`, edit game.js or shell.html, then run `npm run build`. Commit the generated index.html along with your edits. It includes Three.js and its license, with no runtime CDN dependencies.

## Publishing

[Pages settings](https://github.com/devlop-arcade/lantern-reef/settings/pages) — select **Deploy from a branch**, **main** and **/ (root)**. Private repository Pages availability depends on the organization plan. Check the published URL in settings.

Test headset tracking, both triggers, haptics, replay, frame rate and VR re-entry on hardware.
