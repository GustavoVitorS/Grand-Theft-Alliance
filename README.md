<div align="center">

<img src="docs/cover.png" alt="Grand Theft Alliance — Chapter I: The Price of Loyalty — Vigu Studio cover" width="420">

# Grand Theft Alliance — Chapter I
### The Price of Loyalty

**Loyalty has a price. In Blackwater Bay, everyone has a debt.**

An independent 2D open-world action-adventure game built with native web technologies.

![Version](https://img.shields.io/badge/version-v0.4.5-8b5cf6?style=for-the-badge)
![Status](https://img.shields.io/badge/status-public_demo_candidate-f59e0b?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-222222?style=for-the-badge)
[![YouTube](https://img.shields.io/badge/YouTube-Vigu_Studio-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@ViguStudio)

[**Watch Vigu Studio on YouTube**](https://www.youtube.com/@ViguStudio) · [Play locally](#getting-started) · [Development tutorial](#how-we-built-the-game) · [Roadmap](#roadmap) · [Contribute](#contributing)

</div>

---

## About the project

**Grand Theft Alliance (GTA)** is an original narrative-driven browser game developed by **Gustavo Vitor de Souza / Vigu Studio**. It combines the freedom of a top-down open world with a crime-drama story, arcade combat, illustrated cutscenes and detailed pixel-art environments.

Our challenge was to see how far HTML5, CSS3 and vanilla JavaScript could take a game project without relying on a commercial game engine, a framework or a backend. We used AI-assisted creative production and programming, followed by asset processing, iterative debugging and regression testing.

This repository is intended to share that journey with developers, artists, students and players. The Public Demo is the beginning of Chapter I, not the finished story.

> Grand Theft Alliance is an independent project. It is not a Rockstar Games product, an official Grand Theft Auto release, or a continuation of Gustavo Guanabara's game. Its characters, setting and story are original to this project. The cover is a conceptual game-case mockup, not a console release.

## The story

Welcome to **Blackwater Bay**, a city where personal loyalty, ambition and survival collide.

Jacob Carter reported corruption and lost his military career. Luna Park refused to abandon a patient and lost her professional license. With bills mounting, an old friend, Vincent Moretti, offers them an opportunity that seems like a way out.

Their first jobs pull them deeper into a world of uncertain alliances. As the truth begins to emerge, they must decide whom they can trust.

### Characters

| Character | Role |
| --- | --- |
| **Jacob Carter** | Playable protagonist; a former serviceman whose past follows him into Blackwater Bay. |
| **Luna Park** | Playable protagonist; a former medical professional who stands by her own principles. |
| **Vincent Moretti** | Narrative character and old friend whose connections shape the protagonists' journey. |

The unidentified figures on the cover represent mysteries and possibilities for future chapters. They are not additional playable characters in this demo.

## Current version — v0.4.5 Public Demo

| Area | Included in this build |
| --- | --- |
| Campaign | Six main missions, illustrated dialogue and a cliffhanger ending |
| World | Blackwater Bay, an 8,192 × 8,192 game-unit map with six districts and free exploration |
| Characters | Two playable protagonists, character switching and companion behavior |
| Combat | Melee, pistol, rifle, ammunition, reloads and character abilities |
| Vehicles | Cars and motorcycles, driver/passenger composition, fuel and damage |
| City simulation | Pedestrians, traffic signals, NPC traffic, collision recovery and police pursuit |
| Interiors | Interactive apartment, seating, TV interaction and a bench-press activity |
| Minigame | Button mashing, timed quick-time events (QTEs) and repetition tracking |
| Interface | HUD, minimap, full map, inventory, mission list and pause menu |
| Presentation | Pixel-art gameplay, illustrated story scenes, remastered expressions and procedural audio |
| Persistence | Browser-local saves and checkpoints |
| Languages | English (EN-US) and Brazilian Portuguese (PT-BR) |
| Desktop | Keyboard and mouse |
| Mobile | Landscape-first interface, multitouch joystick and on-screen action buttons |
| Architecture | MVC-oriented ES modules, dedicated services and readable source formatting |

### What changed in v0.4.5?

- Rebalanced procedural music and sound effects using a shared perceptual-volume mixer and dynamics compression, with a higher default volume of 65%. Existing saved volume choices and mute are preserved.
- Redesigned mobile action controls into a compact circular cluster, with original SVG icons, bilingual labels and an enlarged attack button.
- Improved analog joystick response, proportional vehicle speed, steering, braking and reverse clearance when rotation is obstructed.
- Preserved the campaign, artwork, desktop controls, browser-local saves and community documentation.

### Previous update — v0.4.4

- Reorganized the JavaScript source into models, views, controllers and services.
- Improved indentation, spacing and subsystem comments in HTML, CSS, JavaScript, JSON and tests.
- Added mobile controls, responsive HUD and dialogs, and dedicated touch buttons for training.
- Added fullscreen and landscape-orientation requests, with manual rotation fallback.
- Retained all six mission definitions and all 517 existing asset files from v0.4.3.
- Rebuilt the offline runtime and preserved the desktop input path.

The motorcycle sprite and seat-alignment fixes from v0.4.3 and previous combat, traffic, companion and interior fixes remain part of this version.

**Release status:** this is a Public Demo release candidate, not a fully device-certified release. The features above are implemented in the source; some still require complete visual and gameplay acceptance testing.

See the [Changelog](CHANGELOG.md), [Release Status](docs/Release-Status.md) and [Test Report](docs/Test-Report.md).

### Campaign

| # | Mission | Objective |
| --- | --- | --- |
| 01 | Grand Theft | Take control of the marked car. |
| 02 | The Delivery | Deliver the same vehicle to the garage. |
| 03 | Hostile Territory | Defeat three rivals. |
| 04 | The Package | Collect the mysterious package. |
| 05 | Last Delivery | Deliver the package to the contact. |
| 06 | The Price of Loyalty | Complete the final encounter, escape danger and return to safety. |

After the ending, Blackwater Bay remains available for free exploration. Earlier mission definitions are preserved in the [campaign archive](docs/Archived-v040-missions.json), not active in the demo.

## Getting started

The game requires a modern browser with JavaScript and Canvas support. No installation of a game engine, database, framework, or Node.js runtime is required to play.

### Play on desktop

1. Download or clone the repository once it is published.
2. Extract it if you downloaded a ZIP.
3. Open the folder containing `index.html` in VS Code.
4. Start a local static server from that directory:

```bash
python3 -m http.server 8768 --bind 127.0.0.1
```

5. Open [http://127.0.0.1:8768](http://127.0.0.1:8768) in your browser.
6. Enable sound if desired and select **New Game**.

Press `Ctrl+C` in the terminal to stop the server. The included offline bundle also supports opening `index.html` directly, but HTTP is recommended for development.

### Play on mobile

Open the hosted game in a modern mobile browser when the GitHub Pages deployment is available. Tap the fullscreen control when prompted and hold your phone horizontally. Automatic orientation locking depends on the browser and operating system; rotate manually if necessary.

To test before deploying, connect the phone and computer to the same trusted Wi-Fi network. Run the following command from the project root instead of the loopback-only server:

```bash
python3 -m http.server 8768 --bind 0.0.0.0
```

On Linux, use `hostname -I` to identify the computer's local network address. On the phone, open `http://YOUR-LAN-IP:8768`, replacing `YOUR-LAN-IP` with that address. Stop the server when finished.

### Controls

| Desktop input | Mobile equivalent | Action |
| --- | --- | --- |
| WASD / arrow keys | Joystick | Move or drive in eight directions |
| Shift | Run | Sprint |
| Ctrl | Crouch | Crouch |
| Space | Roll / Brake | Dodge on foot or brake in a vehicle |
| Mouse movement | Touch the world | Set attack direction |
| Left mouse button | Attack | Melee or fire the equipped weapon |
| R | Reload | Reload weapon |
| E | Vehicle | Enter or exit a vehicle |
| F | Interact | Interact, collect, sit or stand |
| T | Switch | Switch Jacob and Luna |
| Q | Special | Character ability |
| I | Inventory | Manage items and equipment |
| M | Map | Open world map |
| Tab | Missions | View mission list |
| Esc | Pause / Cancel | Pause, close UI or cancel training |

Equip the pistol or rifle in the inventory before firing. The right mouse button is disabled for combat.

**Bench press:** interact with the equipment, press Space repeatedly to build strength, then press F inside the timing window. Complete five repetitions. On mobile, use the dedicated Power and Confirm buttons.

**Saves:** progress is stored locally in the browser and is specific to its origin. Saves from localhost do not automatically transfer to GitHub Pages or another device.

## How we built the game

This section is both a development retrospective and a practical guide for anyone who wants to learn how to build a browser game with a similar workflow.

### 1. Find the inspiration and define an original direction

The starting point was Gustavo Guanabara's experiment with building a browser-based GTA-inspired game through AI-assisted development. His work demonstrated how creative ideas and native web technologies could be combined into an accessible game project.

- [Gustavo Guanabara's original project on GitHub](https://github.com/gustavoguanabara/gta)
- [Original game presentation — Curso em Vídeo](https://www.youtube.com/watch?v=QIRH31j42yw)
- [Behind the scenes: building a game with AI](https://www.youtube.com/watch?v=fQgaISS2xMk)

Rather than simply reproducing that game, we defined a separate universe: Blackwater Bay, Jacob, Luna, Vincent and an original narrative about the price of loyalty. Classic Gangstar-era mobile games also influenced our top-down gameplay direction.

**Try it yourself:** write a one-page design brief before writing code. Define the genre, core gameplay loop, target device, protagonist, art style and a small achievable first release.

### 2. Establish the art direction

We created a master art brief to maintain consistent proportions, character identities, colors and a top-down three-quarter perspective for gameplay. Cinematic illustrations use a separate graphic-novel treatment for story scenes.

We then organized asset production into numbered lots with unique names and individual prompts. The initial catalog covered 240 images across nine lots, including characters, animation sheets, buildings, vehicles, NPCs, effects, interface art and cutscenes. Further lots expanded the artwork and repaired missing animations.

A simplified example of the kind of prompt used during production:

```text
Create an original HD pixel-art gameplay spritesheet.
Character: Jacob Carter, red wavy hair, short beard,
military-green jacket, black shirt and jeans.
Camera: orthographic top-down three-quarter view.
Animation: eight-direction idle loop.
Grid: 4 columns x 8 rows, one complete sprite per cell.
Keep scale, foot anchor and character identity consistent.
Output: transparent RGBA PNG, no labels or visible grid.
```

The example describes a target layout, not a guarantee that a generated image will already meet it.

### 3. Generate and validate the game assets

AI-generated artwork was produced in batches using ChatGPT image generation. We reviewed the outputs, requested corrections where identities or expressions changed, and prepared the files for the engine.

The crucial part is **not just generating images, but making them usable in a game**:

1. Name each image according to the asset catalog.
2. Verify real alpha transparency and remove unintended backgrounds.
3. Inspect the number and order of sprite cells.
4. Normalize frame dimensions, scale, directional mapping and anchors.
5. Preserve source images and place processed runtime derivatives separately.
6. Register the resulting images in the asset and sprite manifests.

For example, the v0.4.3 motorcycle update recovered cropped passenger frames, reconstructed a missing direction and calibrated the rider positions against the actual motorcycle sprites. The [motorcycle composition sheet](docs/Motorcycle-Composition.png) documents this work.

Relevant directories and manifests:

- [`assets/images/`](assets/images/) — numbered source asset lots.
- [`assets/runtime/`](assets/runtime/) — processed runtime imagery.
- [`data/assets.json`](data/assets.json) — asset references.
- [`data/sprites.json`](data/sprites.json) — sprite configuration.

See [Asset Validation](docs/Asset-Validation.md) for integration notes.

### 4. Build the engine with native web technologies

With the art production underway, the engine development brief defined the world, player movement, camera, collisions, animation, combat, vehicles, NPC behavior, missions, inventory and save systems.

HTML provides the canvas and interface, CSS handles visual presentation, and JavaScript implements the game logic. Canvas 2D draws the world and animated entities. JSON separates mission and asset definitions from the code.

Our implementation uses a fixed-step game update loop and a renderer. Keyboard, mouse and touch input all feed the same game simulation rather than maintaining separate desktop and mobile engines.

Start small if you are building your own version: draw one player sprite, make it move, add a camera and collisions, then expand into NPCs and missions. Test each system before combining it with the next.

The project's original [engine development prompt](docs/Prompt-03.txt) is included as historical reference.

### 5. Iterate through real gameplay feedback

The first builds were not finished games. Testing exposed vehicle alignment, blocked traffic, weapon input, companion animation, sofa composition and interior weather issues.

Instead of starting over, we kept the working foundation and made incremental updates:

| Version | Development milestone |
| --- | --- |
| v0.3.0 | Established the open-world foundation, character switching and original campaign. |
| v0.4.0 | Expanded artwork, traffic, interiors and remastered narrative presentation. |
| v0.4.1 | Reduced the active demo campaign to six missions and revised combat, vehicles and training. |
| v0.4.2 | Targeted collision recovery, companion idle behavior, mouse input, seating and indoor weather. |
| v0.4.3 | Recovered motorcycle passenger sprites and corrected composition. |
| v0.4.5 | Audio mix, mobile control redesign and analog vehicle steering. |\n| v0.4.4 | Reorganized the codebase around MVC and added a mobile touch interface. |

The historical update briefs are preserved in [`docs/`](docs/). They describe earlier objectives, which are not necessarily all present in the current demo.

### 6. Refactor for maintainability and add mobile support

Before preparing the project for publication, we separated responsibilities into models, controllers, views and services. We replaced compact source formatting with readable indentation and meaningful comments at subsystem boundaries.

The mobile interface uses pointer events, a virtual joystick and action buttons. It requests landscape orientation after a user gesture where supported and pauses gameplay while the phone is in portrait mode.

The core game state and mission definitions remain shared between both platforms. This allows developers to improve the simulation without implementing every feature twice.

### 7. Test, document and prepare static hosting

Every change should be checked against existing features. Automated tests cover model behavior, input and selected runtime integration, while visual testing is needed to catch incorrect animation and rendering.

To rebuild the generated offline runtime and run the regression suite:

```bash
python3 tools/build_offline.py
npm test
```

Python and a modern Node.js version with the built-in test runner are development tools only. There are no production package dependencies.

Finally, the project is structured for GitHub Pages, which can host the game as static files without an application server.

## Project architecture

```text
.
├── assets/
│   ├── images/                    # Numbered art and sprite lots
│   └── runtime/                   # Processed runtime assets
├── data/
│   ├── assets.json
│   ├── localization.json
│   ├── missions.json
│   └── sprites.json
├── docs/                          # Architecture, prompts, reports and cover
├── src/
│   ├── controllers/
│   │   ├── game-controller.js
│   │   ├── input-controller.js
│   │   └── mobile-controller.js
│   ├── models/
│   │   ├── missions.js
│   │   ├── state.js
│   │   └── world.js
│   ├── views/
│   │   ├── renderer.js
│   │   └── ui.js
│   ├── services/
│   │   ├── assets.js
│   │   ├── audio-service.js
│   │   ├── core.js
│   │   └── game-loop.js
│   ├── css/
│   │   ├── game.css
│   │   └── mobile.css
│   ├── generated/
│   │   └── offline.bundle.js
│   └── launcher.js
├── tests/
├── tools/
├── .editorconfig
├── .nojekyll
├── index.html
├── package.json
├── CHANGELOG.md
└── README.md
```

**Input → Controller → Models → Views**, with shared services for assets, audio and timing.

The generated offline bundle is not a separate source tree. Make changes to the canonical modules or data, then rebuild it. Do not manually edit the generated bundle.

See [Architecture](docs/Architecture.md) for more detail.

## Testing and known limitations

The shipped [v0.4.5 test report](docs/Test-Report.md) records the following:

| Verification | Reported result |
| --- | --- |
| Node regression suite | 35/35 passed |
| Touch input through the game update loop | Passed in a DOM-shim environment |
| Isolated Chromium mobile layout/input fixture | Passed at five emulated landscape resolutions (v0.4.5 controls fixture) |
| Sprite reference resolution | 95/95 |
| Existing asset preservation | 517/517 |\n| Audio sample at 35% | +13.9 dB RMS compared with a synthetic legacy-mix reference; peak below full scale in that sample |\n| Vehicle steering | Passed analog-speed, eight-direction, braking and blocked-rotation regression scenarios |
| Full browser campaign | Not executed in the reported environment |
| Physical Android/iOS gameplay and FPS | Not executed |
| OS-level automatic landscape lock | Not fully verified |
| Actual GitHub Pages deployment | Not yet verified |

The isolated mobile fixture did not render or run a complete game campaign. These results do not guarantee that every animation, mission or device works flawlessly.

Priority improvements before declaring a stable release:

- Verify all six missions end to end using actual keyboard, mouse and touch controls.
- Continue refining traffic recovery, companion behavior, combat responsiveness and motorcycle alignment.
- Inspect sprite consistency, interiors and minigame animation across both protagonists.
- Test low-end phones, Safari on iOS, Android browsers and different aspect ratios.
- Reduce initial download size and improve asset loading without sacrificing visual quality.
- Improve accessibility, touch ergonomics and performance measurement.

## Roadmap

The following plans are proposed directions, not confirmed release dates or features already present.

| Phase | Planned direction |
| --- | --- |
| Demo stabilization | Real-device testing, bug fixes, balancing and performance improvements |
| Blackwater Bay expansion | New districts, larger roads and more explorable interiors, shops and points of interest |
| New characters | Additional allies, rivals, civilians and potentially playable characters with their own stories |
| More activities | Gym challenges, street races, social activities and other arcade minigames |
| Deeper city simulation | Improved traffic routing, NPC schedules and more varied police behavior |
| Campaign continuation | New main and side missions, consequences of previous events and the next narrative chapter |
| Community development | Better contributor tools, asset guidelines, documentation and regression coverage |

Our goal is to expand gradually while preserving the lightweight web stack and the identity of the game. New content should never come at the cost of a working core experience.

## Contributing

**We want this project to become a collaborative learning experience.**

Whether you are learning JavaScript, creating pixel art, writing stories or testing games, there are meaningful ways to help:

- Report reproducible gameplay or mobile bugs.
- Improve collision detection, traffic AI, animation and input handling.
- Optimize rendering, loading time and memory usage.
- Create original sprites, vehicles, interiors or environmental assets.
- Suggest missions, dialogue, accessibility improvements and translations.
- Add regression tests and improve documentation.

Before submitting code or art, discuss the idea with the maintainers through an issue once the repository is available. Keep contributions focused, follow the current MVC structure, use readable four-space indentation, and include tests or screenshots where relevant.

A typical contribution workflow is to fork the repository, create a focused branch, implement and test the change, then open a pull request for review. Please confirm the project's licensing terms before modifying or redistributing its contents.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the proposed contribution guidelines.

## Deploying to GitHub Pages

For maintainers, after validating the build and reviewing licensing:

1. Upload or push the project files to the root of the repository, including the hidden `.nojekyll` file.
2. Keep `index.html`, `assets/`, `data/` and `src/` at that root.
3. Open repository **Settings → Pages**.
4. Select **Deploy from a branch**, then `main` and `/ (root)`.
5. Save and open the deployment URL GitHub provides.
6. Verify startup, asset requests, missions, desktop input and mobile controls on the published site.

The game uses relative asset and module paths to support repository subdirectory hosting. No Python server is required for visitors to GitHub Pages.

## Credits and acknowledgements

- **Creator and developer:** [Gustavo Vitor de Souza](https://github.com/GustavoVitorS) — Vigu Studio.
- **Creative and technical assistance:** ChatGPT, including concept development, image generation, implementation support and iterative debugging.
- **Initial inspiration:** Gustavo Guanabara / Curso em Vídeo and the [Guanabara GTA project](https://github.com/gustavoguanabara/gta).
- **Art direction inspiration:** classic top-down crime-action games and the Gangstar-era mobile game aesthetic.

Thank you to everyone who plays, reports issues, shares ideas or helps improve the project.

## License and rights

The goal is to release the project for community collaboration. However, the supplied package does not yet contain a selected open-source license. Public repository visibility alone does not grant open-source rights.

The Open Source artwork on the conceptual cover expresses the intended direction, not an official certification or an existing license grant. The maintainer must select and publish appropriate license terms for the code and artwork before representing the project as licensed open source.

See [Rights Notice](docs/Rights-Notice.md). Third-party names and trademarks remain the property of their respective owners.

---

<div align="center">

### Follow the journey

Development videos, behind-the-scenes content, updates and future chapters will be shared on the **Vigu Studio** YouTube channel.

[![Subscribe to Vigu Studio](https://img.shields.io/badge/Subscribe-Vigu_Studio-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@ViguStudio)

If you enjoy the project, consider starring the repository, sharing it with friends and joining the development conversation.

**Built with creativity, curiosity and vanilla JavaScript.**

**TO BE CONTINUED...**

</div>
