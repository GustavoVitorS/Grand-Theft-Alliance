# MVC architecture

## Canonical source

- `src/models`: world geometry and traffic, mission progression, campaign state and persistence.
- `src/controllers/game-controller.js`: orchestration of gameplay and game state; existing mechanics retained.
- `src/controllers/input-controller.js`: keyboard/mouse and normalized touch state.
- `src/controllers/mobile-controller.js`: pointer capture, joystick geometry, touch actions and orientation lifecycle.
- `src/views`: Canvas 2D renderer and DOM UI.
- `src/services`: pure geometry helpers, asset loading, fixed-step loop and procedural audio.
- `src/css`: desktop/game style and dedicated mobile layout.
- `src/launcher.js`: selects ES modules over HTTP or the classic generated runtime for file URLs.

## Maintenance

Use four-space indentation and descriptive method/module names. Comments document the major subsystem boundaries and non-obvious invariants. No framework or runtime dependencies were introduced. The controller intentionally retains the existing gameplay methods rather than rewriting the simulation before release.

The generated `src/generated/offline.bundle.js` is not a second source tree. Run `python3 tools/build_offline.py` after editing any runtime module or localization/mission/sprite data, then run `npm test`. The bundle is committed for offline compatibility.

## Input flow

Pointer and keyboard events -> Input controller -> fixed-step game controller -> models -> renderer/UI. The touch adapter shares the simulation rather than duplicating it. Orientation suspension is separate from UI pause, so rotating the phone cannot inadvertently dismiss an inventory or dialogue.

## Historical files

Archived prompts, reports and v0.4.0 mission definitions in `docs` remain reference material and may mention the former paths. All active imports and launcher paths use the new source tree.
