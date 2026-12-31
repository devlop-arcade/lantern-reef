# Lantern Reef

[Play Lantern Reef](https://devlop-arcade.github.io/lantern-reef/) · [Send to Meta Quest](https://www.oculus.com/open_url/?url=https%3A%2F%2Fdevlop-arcade.github.io%2Flantern-reef%2F)

Pilot a research sub beneath migrating whales, through the grand atrium of the SS Meridian and down the rift to Squid Basin. Switch on high beams near a school of fish, watch the crabs among the rubble and look for a moray eel. A diving whale can churn up a vortex. In deep water, a luminous squid can bump the hull.

## At the helm

Select **Enter VR** from the Quest browser while seated and facing forward. Aim at a control and squeeze either trigger. You can play the whole expedition with one controller.

- **Navigate** with the thumbstick. Squeeze grip to brake and hold grip while moving the stick vertically to change depth. The small helm stick has four arrows for thrust and steering, a center brake and separate + and − ballast controls.
- **Autopilot** takes you to any of six stations. Tap the station name to cycle through them and select **Go to site**. Steer manually or select **Stop** to take over.
- **Lights** cycles low, high and off. **Camera** cycles port, starboard, keel, overhead, aft, claw and off. The secondary display updates at a reduced frame rate.
- In VR, the cabin reacts to impacts while your headset controls the view. On a phone or desktop, drag to look around and double-click to face forward.

## Recover all 12 finds

1. Press **Next Item** to follow the nearest unknown signal, or investigate a sonar contact manually.
2. Within 12 m, press **Scan**. Some deposits need a sustained scan or a second echo. Follow the instrument prompts until the rotating image and name appear.
3. Select the illuminated **Claw**. Wait for the arm to align. Hold to cut, tap repeatedly for pulses or turns, or tap when the indicator enters the green zone. **Cancel** stows the arm.
4. Wait for the jaws to close and the arm to retract. Finds and field notes appear in **Dive log & help** outside VR. Cargo persists locally in this browser when storage is available.

## Emergency reset

Turn behind the seat or select **Look aft** on a screen. Break the glass with one trigger press, release, then grab the red lever and pull downward or hold for about a second. Breaking the glass alone keeps your cargo safe. Completing the pull sounds the alarm, flashes the lights, fades to black and clears all cargo before restarting in Whale Sound.

## Keyboard

| Action | Keys |
|---|---|
| Forward / reverse | W / S |
| Turn | A / D |
| Rise / dive | Q / E |
| Brake or cancel | Space |
| Change station | Left / right arrows |
| Autopilot / next item | P / N |
| Scan / claw | R / F |
| Camera / lights | C / L |

## Development

Use Node.js 22 or newer. Run `npm ci`, `node --test navigation.test.mjs`, and `npm run build`. Commit the bundled index.html alongside source edits. It contains Three.js and its license. Open index.html directly for screen play, or serve over HTTPS for immersive WebXR. The [Pages workflow](https://github.com/devlop-arcade/lantern-reef/actions/workflows/pages.yml) rebuilds and publishes the single page on pushes to main.

For headset QA check seated alignment, one-controller operation, frame rate at the wreck, each scan and claw mode, haptics, the rear lever, and VR exit and re-entry.
