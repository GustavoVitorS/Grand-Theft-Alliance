# Grand Theft Alliance — Chapter I: The Price of Loyalty

**Vigu Studio · Pre-alpha 0.3.0**

An original 2D open-world action and narrative game set in Blackwater Bay, built with native HTML5, CSS3, ES modules and Canvas 2D. This is an incremental engineering build, not the finished Chapter I release.

## Getting started

Extract the entire ZIP into a new directory. The archive now contains index.html at its root, without an extra nested game folder. Open `index.html` directly for the offline build, which uses a classic script with embedded JSON data instead of module requests. Alternatively (recommended for development and consistent browser storage), open the extracted directory in VS Code and start an HTTP server:

```bash
python3 -m http.server 8080
```

Visit <http://localhost:8080> in a modern desktop browser. No installation, Node.js runtime, build step, third-party game engine, or Internet connection is required for gameplay. Node.js is optional for running the developer tests.

Click Enable sound to activate the original procedural menu and gameplay score (browser autoplay policies require a user gesture). Select New Game, advance or skip the illustrated prologue, and press F at the first objective. The starter vehicle is parked nearby. Use T to switch between Jacob and Luna. Vincent is a narrative character.

## Deploy to GitHub Pages

1. Copy the contents of this extracted directory (not the outer directory itself) to the root of your GitHub repository. Keep `index.html`, `.nojekyll`, `src/`, `data/` and `assets/` together.
2. Push to your chosen branch.
3. In repository Settings → Pages, choose Deploy from a branch, select your branch and `/ (root)`, then Save.
4. Open the Pages URL displayed by GitHub. No Python server is needed for visitors.

Asset and module URLs are relative to the project directory, so a project website under a repository subpath is supported. The local HTTP smoke test returned 200 for the index, scripts, JSON and selected images at such a subpath. Actual GitHub deployment is not performed by this archive.

For local development, run `python3 -m http.server 8080` from the same directory as `index.html`, or use the included `start.sh` (`bash start.sh`). If you previously ran the server from a parent directory, stop it with Ctrl+C first.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrow keys | On foot: up/left/down/right, facing follows movement. In vehicles: W accelerate, S brake/reverse, A/D steer |
| Shift | Sprint |
| Ctrl | Crouch |
| Space | Dodge / handbrake |
| Mouse | Aim and attack |
| R | Reload |
| F | Interact / objective / shop / enter or leave a basic interior |
| E | Enter or exit nearby vehicle |
| Q | Special ability |
| T | Switch active protagonist |
| I | Inventory |
| M | Full map |
| Tab | Missions / activate a side mission |
| Esc | Pause or close a dialog |

## Implementation

- Data-driven 8192 × 8192 world; six districts; a procedural road and block network drawn with supplied atlases.
- Two independently tracked protagonists with eight-way movement, shared vehicle occupancy, companion following and melee assistance, character animation metadata, stamina, health and inventory.
- Arcade vehicle controls, fuel, basic collision damage and simple traffic.
- Sidewalk-bound pedestrian routes, arcade combat, wanted-level search zones, pursuit officers with reactive shooting sprites, and arcade vehicle/pedestrian impacts.
- Ten sequential main missions and four selectable side missions, with interaction, mission item collection/delivery, exact-vehicle and driving objectives, combat encounters, an escape stage, timed side race, rewards and illustrated story scenes.
- Bilingual menu, HUD, inventory, mission objectives and dialogue data (some in-world labels and English mission names are intentionally not translated).
- LocalStorage auto-save and manual slots; four quality presets; 30/60 FPS caps; procedural UI/game audio.
- 240 optimized image copies and 81 derived sprite sheets. Original input ZIP is not altered or duplicated in this package.

## Architecture

`src/js/core.js` — assets, input, timing and procedural sound.  
`src/js/world.js` — deterministic world model, collision and traffic.  
`src/js/state.js` — game state, item data and persistence.  
`src/js/missions.js` — data-driven mission model.  
`src/js/renderer.js` — Canvas world/HUD-map rendering and camera.  
`src/js/ui.js` — DOM view and menu/dialogue controller.  
`src/js/app.js` — game controller and integration.  
`data/` — asset manifest, sprite metadata, localization and mission data.

The implementation uses a compact MVC-inspired separation between state/world models, Canvas/DOM views and the game controller. Later releases should extend these modules instead of creating separate projects.

## Developer tests

```bash
npm test
```

Node 22 was used to check JavaScript syntax and run fifteen automated tests, including a DOM-shim integration test of offline startup, rendering calls, and character switching. A Chromium headless browser attempt failed because its GPU process could not launch; real browser rendering, audible playback, and FPS remain unverified. For gameplay, desktop keyboard and mouse are still required. Browser storage for file URLs is browser-dependent and is separate from HTTP saves.

## Scope and limitations

This build implements a foundation and simplified campaign, not all production requirements in Prompt 03. The map is procedural, plot-level collision shapes are conservative, mission objectives are still simplified, and the interiors, wanted AI, combat, effects, sound and traffic are preliminary. The atlas art is drawn using 256-pixel macro tiles, with 1024-pixel render-cache blocks; the 64-pixel tile and 512-pixel chunk constants are defined but a full 64-pixel tilemap and 512-pixel streaming system are not implemented. Full pathfinding, hand-authored mission setpieces, robust collision with every entity, detailed building depth layers, configurable key bindings, complete effects coverage, full localization and complete visual verification remain outstanding. Motorcycle riders use a composited crouching sprite, not a dedicated seated animation; police firing uses a reprocessed reaction sprite with an arcade shot effect. Interior NPCs have short visual patrol loops, not full interactive AI. The bank and park use abstract memory challenges. Existing saves are migrated to reset current mission stage and location, retaining completed missions and money; a new game is recommended. Read `docs/Release-Status.md` before treating the package as a completed game.

Art and project identity belong to their respective rights holders. No new license for the user's artwork is asserted.

## Rebuilding the offline bundle

After editing the ES modules or the three runtime JSON files, run `python3 tools/build_offline.py`. The launcher selects this generated classic bundle for file URLs and native ES modules for HTTP. Do not edit the generated bundle manually.

## 0.1.1 hotfix

- Full, uncropped menu artwork on wide screens; an image-first, scrollable menu on portrait screens.
- Local-file launcher; embedded runtime data avoids JSON fetch/CORS failures.
- Original procedural menu score and click sounds, user-gesture audio activation, menu music toggle, volume integration.
- Startup exceptions shown in the interface rather than leaving a frozen loading screen.
- Existing assets and game systems preserved. This is not the full production release or a touch-control implementation.

## 0.3.0 — Gameplay repair

- Rebuilt the street surface, continuous lane markings, sidewalks, and district-specific building plots from the original atlas artwork. Interior furniture and direction-key labels no longer serve as outdoor map tiles.
- Re-extracted 58 character animation sheets from original image copies; per-sheet direction mappings and actual row frame counts replace the universal direction assumption for the main cast and active pedestrians. Two unreliable NPC walk sheets are retained but not used by the active pedestrian roster.
- Walking follows screen-relative WASD; driving uses independent throttle/brake/steering and a corrected vehicle frame heading. Vehicle body collision is checked at multiple points and swept in small steps. Pedestrians patrol rectangular sidewalks rather than traffic lanes.
- Mission objectives now carry persistent mission-item flags; mission 3 requires its designated blue motorcycle. HUD shows stage, place, and estimated distance; GPS uses an orthogonal road route. Shop buy/sell actions are inside each item's card.
- The original procedural score continues in gameplay. A loop of filtered, generated noise fades in during rain and fades out when rain ends or gameplay pauses. Browser audio still requires a user gesture.
- Existing version-1 saves retain completed missions and money but reset the current mission stage and positions to the apartment; old saved vehicle coordinates are discarded to avoid spawning inside new geometry. A fresh game is recommended when testing this build.

The road grid is still deterministic/procedural, not a fully authored city; NPC crossing logic, detailed building/foliage occlusion, fine-grained collision polygons, vehicle-to-pedestrian physics, complete mission setpieces, and real-world browser QA remain pending.
