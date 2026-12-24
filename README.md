# Solstice Crown: 3D Open-World Cartographer & Rover Expedition

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?ref=e6t2yqk1)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/Past-Tang/best-open-world-game-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?ref=e6t2yqk1)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/Past-Tang/best-open-world-game-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?ref=e6t2yqk1)

**Solstice Crown** is a complete, 100% original, zero-network 3D open-world exploration game built for the [make.fun Best Open World Game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000?ref=e6t2yqk1). Cross **Aurelia Sound & Crown Peak** seamlessly **on foot** or behind the wheel of your **Nomad 4x4 Expedition Rover**, plot multi-stop routes on a live topographic world map that matches the 3D coastline and road network 1:1, drive across the monumental **Helios Span Viaduct**, ford shallow turquoise sandbars, and climb alpine granite switchbacks to calibrate three horizon relays.

## Open-World Highlights

- **Seamless Foot & 4x4 Vehicle Traversal**: Step up to your parked **Nomad 4x4 Rover** and press `E` to transition instantaneously between weighted third-person foot climbing and 4-wheel spring-suspension driving.
- **Meaningful Route & Surface Trade-Offs**:
  - **Ochre Switchback Highways & Helios Span Viaduct** deliver `100%` tire grip, high top speed, and low fuel draw.
  - **Shallow Turquoise Sandbar Fords & Coastal Meadows** allow bold off-road shortcuts to **Basalt Arch Island** with hydro-drag and wheel spray.
  - **Steep Alpine Granite Trails (`>30°` incline)** up **Mount Solis** exceed rover traction limits—rewarding explorers who park at the **Upper Trailhead** and ascend the carved cliffside stairs on foot.
- **1:1 Cartographic World Map & Multi-Waypoint Route Planner (`M`)**: Generated directly from the live 3D heightfield and spline network, complete with elevation contours, click-to-plot multi-stop waypoints, a live **Route Elevation Profile**, and in-world 3D glowing route chevrons.
- **Iconic Horizon Landmarks & Expedition Tasks**: Navigate by sight toward **Pharos Tide-Gate Lighthouse**, **Helios Span Viaduct**, **Zenith Astral Observatory Spire**, **Verdant Windmill Terrace**, and **Basalt Arch Ruins**, while recovering six field survey caches across seven named archipelago regions.
- **Weighted Horizon-Framing Camera**: Speed-reactive chase FOV, 4-corner rover suspension roll and pitch lean, terrain anti-clipping, and directional bearing callouts keep distant horizon landmarks legible at every scale.
- **100% Offline & Procedural**: Zero external network requests, vendored Three.js ES module (`game/vendor/three.min.js`), faceted contour-shaded procedural terrain and water foam, and a real-time WebAudio soundscape (engine RPM hum, gravel/pavement tire roll, footsteps, alpine wind, and harmonic relay chimes).

## Controls

| Input | On Foot | Nomad 4x4 Rover | Cartographic Map (`M`) |
| :--- | :--- | :--- | :--- |
| `W A S D` / `Arrows` | Move & climb trails | Throttle, brake/reverse, steer | Pan / close with `Esc` |
| `Mouse Drag` / `Move` | Orbit horizon camera | Orbit chase camera | Click anywhere to plot route |
| `Shift` | Trail sprint | Turbo torque boost | Append multi-stop waypoint |
| `Space` | Jump ledges | Drift handbrake | Clear custom waypoints |
| `E` | Enter Rover / Calibrate Relay | Exit Rover on shoulder | — |
| `M` | Toggle Cartographic Map | Toggle Cartographic Map | Close Cartographic Map |
| `1` – `5` | Quick-plot landmark route | Quick-plot landmark route | Select landmark destination |
| `R` | Recover to nearest overlook | Right & recover Rover to road | — |

## Modular Source Architecture (`game/src/`)

- `open-world-game.js` — Deterministic simulation loop, foot/vehicle transitions, and lighting pipeline.
- `world/terrain-and-biomes.js` — Analytical peninsula/bay/gorge/peak heightmap, roadbed carving, and stylized ocean foam.
- `world/roads-trails-and-viaduct.js` — Ochre highway splines, elevated Helios Span Viaduct deck physics, and alpine foot trails.
- `world/horizon-landmarks.js` — Procedural 3D architecture for all five horizon landmarks and collectible survey caches.
- `entities/explorer-on-foot.js` — Articulated explorer character with momentum, slope climb capability, and stride animation.
- `entities/nomad-rover-vehicle.js` — 4-wheel suspension 4x4 rover with surface traction physics, chassis roll/pitch, and dust trails.
- `navigation/world-map-and-route-planner.js` — Topographic minimap, interactive world map (`M`), elevation profile, and 3D route chevrons.
- `quests/expedition-tasks-and-discovery.js` — Multi-stage relay calibration tasks, biome discovery banners, and survey cache log.
- `camera/horizon-framing-camera.js` — Weighted third-person camera with speed-reactive FOV, horizon bias, and terrain anti-clip.
- `audio/procedural-webaudio-soundscape.js` — Offline WebAudio synthesis for engine RPM, tire gravel, footsteps, wind, and chimes.
- `ui/input-and-hud-controller.js` — Keyboard/mouse input handler and telemetry HUD synchronization.

## Running Locally & Building the Dossier

```bash
# Play locally at http://127.0.0.1:8080
node serve.ts

# Build deterministic submission output & dossier.json
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

Released under the [MIT License](./LICENSE).
