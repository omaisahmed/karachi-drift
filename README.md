# Karachi Drift – 3D Arcade Racing

A browser-based low-poly 3D arcade racer set in Karachi. Next.js (App Router) + React + TypeScript + Three.js
(`@react-three/fiber`) + Zustand + Tailwind + lucide-react.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Controls
| Action | Keyboard | Touch |
| --- | --- | --- |
| Accelerate / Brake | W, Up / S, Down | GAS / BRAKE |
| Steer | A, D / Left, Right | arrow pads |
| Nitro | Shift | NITRO |
| Drift (hold while steering) | Space | DRIFT |
| Horn | H | horn pad |
| Pause | Esc / P | pause button |
| Camera distance | C | Settings |

## What is in the box
- **5 Karachi locations**: Shahrah-e-Faisal, Mazar-e-Quaid (marble mausoleum landmark), Clifton & Sea View
  (day / sunset), Saddar, Karachi Harbour. All procedural, with generic made-up signage.
- **4 modes**: Free Drive, Time Trial (checkpoints add time), Traffic Rush (car health), Coin Hunt (60 s, streaks).
- **9 vehicles** (6 cars, 3 bikes) built from low-poly geometry in code; buy them in the Garage with earned coins.
- **Traffic AI** with pooling: hatchbacks, sedans, vans, rickshaws, chingchi, buses, trucks, motorcycles.
- Progress (coins, unlocks, selection, settings, best distances) is saved in `localStorage`.
- Audio is synthesised with WebAudio (engine, nitro, horn, crash, coins, screech, music) – no audio files.

## Architecture
- `src/game/engine` – run state machine (`GameManager`), config, input, mesh writer, RNG.
- `src/game/environment` + `src/game/locations` – chunked procedural city; ~13 road chunks are recycled around the player.
- `src/game/vehicles` – vehicle geometry factory and the arcade driving model (road-space, speed-dependent steering, drift slip angle).
- `src/game/traffic`, `src/game/systems` – traffic AI, coins, collisions, nitro, drift, audio.
- `src/components` – React UI layered over the single WebGL canvas (HUD, menus, touch controls).

## Notes
- Physics is a custom deterministic road-space model rather than a rigid-body engine, so Rapier is not a dependency.
- Vehicles and city are generated procedurally; there are no GLB or audio asset files to license.

## Map data

The road shapes of every location (`src/data/realRoads.ts`: Shahrah-e-Faisal, Clifton, Saddar, Harbour, Mazar-e-Quaid, SITE, North Nazimabad, Gulshan-e-Iqbal, Korangi) are derived from OpenStreetMap data, © OpenStreetMap contributors, available under the ODbL (https://www.openstreetmap.org/copyright).
