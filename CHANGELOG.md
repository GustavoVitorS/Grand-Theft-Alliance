# Changelog

## v0.4.5 — Audio & Mobile Controls

- Rebalanced procedural music and sound effects on a common mixer with perceptual volume, dynamics compression and a 65% default for new settings. Existing volume preferences remain intact.
- Added original SVG action icons, round mobile buttons, a larger attack button and safe-area-aware placement.
- Improved analog joystick dead zone, proportional vehicle speed, faster steering, brake response and reverse clearance for blocked rotations.
- Preserved assets, six-mission campaign, desktop input and existing saves.
- Rebuilt offline bundle and added five regression cases. See the test report for device-validation limits.

## v0.4.4 — MVC & Mobile

- Reorganized canonical source into `models`, `controllers`, `views`, and `services`; added module responsibility comments and readable indentation to HTML, JavaScript, CSS, JSON, and tests.
- Split input, audio, assets, and game-loop responsibilities into dedicated modules.
- Added a landscape-first mobile orientation gate, fullscreen/orientation request on user gesture, and a manual rotation fallback.
- Added a multitouch joystick, touch aiming/attack, hero switching, vehicle entry/exit, interaction, reload, special ability, run/crouch, roll/brake, inventory, map, missions and pause.
- Added dedicated touch controls for the existing button-mashing/QTE training mechanic.
- Compacted mobile HUD, dialogs and menu; preserved desktop controls and campaign.
- Rebuilt the classic offline bundle from the relocated source. No production dependency added.
- Preserved all 517 existing asset files byte-for-byte and all six mission definitions.
- 30 automated tests passed; isolated Chromium touch/layout tests passed. Full browser gameplay and physical-device tests remain pending.

## 0.4.3 — Motorcycle visual hotfix

- Recovered passenger sprites from the original high-resolution sheet (32 Jacob and 28 Luna frames; Luna east reconstructed by mirroring west).
- Calibrated seat and hip anchors for all three motorcycle models and eight occupied headings; corrected rider depth order and synchronized vehicle and rider directions.
- Kept the original six missions, controls, save namespace and all other 0.4.2 gameplay behavior.


## 0.4.2 — Public Demo hotfix

- Add coordinated collision recovery for blocked traffic, opposite-side separation, and directed-lane rejoin.
- Remove right-button aim input; the left mouse button is the sole attack/fire input.
- Fix companion path oscillation and movement-to-idle transitions with distance hysteresis.
- Face both seated protagonists toward the visible front of the sofa and correct seat/exit anchors; suppress the ground selection ring while seated.
- Disable rain rendering in interiors; stop rain audio immediately on entering.
- Prevent the opening training interaction from being overwritten by the regular gameplay update.
- Remove the bank aftermath illustration from the active ending; retain the Vincent reveal and continuation scene.
- Regenerate the offline bundle, update control instructions, and preserve v0.4.1 save keys.
- Add targeted regression tests; 23/23 Node cases passed. Real-browser playthrough remains unverified.


## 0.4.1 — Public Demo release candidate

- Reduce active campaign to six missions; archive the former campaign and preserve old saves under their original storage keys.
- Queue pointer-down attack events; distinguish rifle aim/fire from pistol states and preserve ammunition and reload behavior.
- Add companion target pursuit and attack cooldown, damage protection, encounter separation and checkpoint health recovery.
- Switch vehicles to directional arcade WASD with acceleration, braking and rotation.
- Add local traffic blockage recovery and moving motorcycle NPC overlays; adjust rider scale/anchors and use separate passenger sheets.
- Use body-only sofa animations, reverse stand-up transition and indoor camera zoom.
- Add in-world bench press with key-edge mashing, timed QTE, five repetitions and cancellation.
- Move boundary signs inward and update release documentation.
- Normalize seven lot-18 source sheets, preserving originals; use a consistent Luna aim-derived firing sheet with existing muzzle effect because the generated firing sheet differed in appearance.

**Validation:** automated tests and local static HTTP sample checks passed. Real-browser visual acceptance, complete gameplay playthrough, and FPS measurement are pending.

# Changelog

## v0.4.0 — Pre-alpha incremental build

### Added
- Lane loops, intersection reservation and non-overlapping traffic signals.
- Traffic pedestrian braking and off-camera blocked-vehicle recovery.
- New world markers, boundary signs, separated tree art and police-search overlay.
- NPC hurt/panic/fall/down state handling and single collectible drops.
- Independent interior props and collision, apartment seating/TV interaction, arcade repetition activity and park discovery.
- Remastered story and portrait aliases, normalized runtime derivatives, 95 original update PNGs in lots 10–17.
- Five new automated regression tests.

### Changed
- Dodge now moves over a 0.55-second action instead of jumping instantly.
- Companion movement has distance hysteresis and persistent animation progression.
- Police use an aiming state between controlled shots.
- Offline bundle regenerated; package and menu version updated.

### Preserved
- All 240 original PNGs and 81 original runtime sheets byte-for-byte.
- Six districts, 14 mission definitions, original transitions, dual protagonists, save schema, audio, native Canvas architecture.

### Known limitations
- Browser execution blocked by environment policy; no certified FPS or visual playthrough.
- Some generated sprite sheets did not match the requested partition. Existing animation art retained; generic NPC falls use a rotated same-identity sprite. Motorcycle passenger sheet is staged; the runtime uses individual rider sheets for both characters.
- Traffic loops are a bounded grid routing implementation, not a complete dynamic destination planner; recovery is off-camera only.
- Interior training is a UI repetition challenge; full bench-press and TV idle animation sheets are staged. Dedicated gym and lounge scenes are references only.
- Some additional road, vehicle, vegetation and UI assets are staged, not activated.
- Visual consistency and approval of the narrative remaster are provisional pending manual review.
