# v0.4.5 regression report

| Scenario | Result |
|---|---|
| Original v0.4.4 suite | PASS — 30/30 |
| Updated Node suite | PASS — 35/35 |
| Actual game update through DOM shim | PASS — analog movement and braking for car and motorcycle; previous gameplay cases retained |
| Joystick response | PASS — continuous dead-zone remap, diagonal normalization, partial and full speed |
| Eight-direction vehicle steering | PASS — car and motorcycle converge to each direction |
| Obstructed steering | PASS — controlled reverse clearance and subsequent turn in deterministic simulation |
| Audio graph | PASS — shared bus, compressor, volume clamping and mute |
| Chromium isolated HTML/CSS controls | PASS — 13 SVG icons/buttons fit without overlapping at 568×320, 640×360, 844×390, 1024×768 and 740×280 |
| Chromium offline audio sample at 35% | PASS — RMS 0.03281 vs synthetic legacy reference 0.00662 (+13.9 dB), peak 0.154, mute peak 0 |
| Full game in Chromium | NOT EXECUTED — local file navigation blocked by administrator policy |
| Physical phone audio, touch and driving | NOT EXECUTED |
| Full campaign and live GitHub Pages | NOT EXECUTED |

The audio comparison used a controlled three-second synthetic note/effect sample with the old gain coefficients and new mixer. It is not a loudness or clipping guarantee for every simultaneous sound, device, or operating-system setting. The mobile fixture used the actual shipped HTML/CSS but did not run full gameplay. See [mobile-controls-preview.png](mobile-controls-preview.png) for that isolated browser capture.

## Historical v0.4.4 report

# v0.4.4 regression report

## Current revision

| Scenario | Result |
|---|---|
| Original v0.4.3 baseline | PASS — 26/26 |
| Revised Node regression suite | PASS — 30/30 |
| Offline DOM-shim game update with actual touch state | PASS — movement, attack, hero switch, one training repetition and cancellation |
| Chromium standalone input/layout fixture | PASS — 568x320, 640x360, 844x390, 1024x768 emulated touch landscape; controls fit viewport |
| Chromium real multitouch pointer events in fixture | PASS — joystick plus run, release, attack tap, training/QTE buttons, cancel, portrait gate |
| Nested static server HTTP requests | PASS — ten active entry/CSS/data files HTTP 200 |
| Sprite reference resolution | PASS — 95/95 |
| Existing asset byte identity | PASS — 517/517 |
| Mission definitions | PASS — equal to v0.4.3 |
| Full browser playthrough | NOT EXECUTED — navigation blocked by local Chromium administrator policy |
| Physical Android/iOS compatibility and FPS | NOT EXECUTED |
| Actual OS-level landscape lock | NOT EXECUTED — browser policy disables fullscreen; orientation fallback tested |

The fixture used actual HTML, CSS, and input/mobile controller source in a standalone page, with a minimal game-state stub. It did not load actual gameplay art or run the entire engine. The offline DOM-shim test exercises the full update path but is not a visual browser test.

## Historical v0.4.3 report

# Test report — 0.4.2 hotfix

Baseline 0.4.1: 20/20 Node cases passed.
Hotfix 0.4.2: 23/23 Node cases passed.

The updated DOM-shim case also verifies that the right mouse button does not fire or enter an aim state, the left button still consumes ammo, a stationary companion remains idle for 300 updates and resumes following after actual player travel, both seat anchors face south and have a collision-free exit, and rain strokes occur outside only. Two deterministic traffic scenarios test head-on and crosswise collisions near the player; both cars separate and resume driving on roads. The 600-second traffic baseline passed. The ending data test confirms that story-11 is absent from the active campaign. The source sprite composition for Jacob was also inspected outside the browser using the actual PNGs and renderer coordinates.

These tests do not establish visual correctness in all directions or a real-browser full playthrough. Chromium startup failed with an unusable GPU process, even in headless mode. No browser FPS measurement or GitHub Pages deployment was performed.

Static HTTP checks under a subdirectory:
- `index.html`: HTTP 200
- `src/js/app.js`: HTTP 200
- `src/js/offline.bundle.js`: HTTP 200
- `data/missions.json`: HTTP 200
- `assets/runtime/v041-jacob-sofa-sit-body-only.png`: HTTP 200

## Raw Node output

```text

> grand-theft-alliance-chapter-i@0.4.2 test
> node --test tests/*.test.js

TAP version 13
# Subtest: world has 8192x8192 bounds, six districts and connected road grid
ok 1 - world has 8192x8192 bounds, six districts and connected road grid
  ---
  duration_ms: 2.720019
  type: 'test'
  ...
# Subtest: collision and movement
ok 2 - collision and movement
  ---
  duration_ms: 0.569172
  type: 'test'
  ...
# Subtest: eight direction mapping and vehicle orientations
ok 3 - eight direction mapping and vehicle orientations
  ---
  duration_ms: 0.638705
  type: 'test'
  ...
# Subtest: six mission definitions and sequential progression (model)
ok 4 - six mission definitions and sequential progression (model)
  ---
  duration_ms: 0.947067
  type: 'test'
  ...
# Subtest: mission rejects out-of-range interaction
ok 5 - mission rejects out-of-range interaction
  ---
  duration_ms: 0.273159
  type: 'test'
  ...
# Subtest: independent protagonists and save/load round trip
ok 6 - independent protagonists and save/load round trip
  ---
  duration_ms: 1.305593
  type: 'test'
  ...
# Subtest: all original and update PNG copies and runtime sprite sheets exist
ok 7 - all original and update PNG copies and runtime sprite sheets exist
  ---
  duration_ms: 3.848006
  type: 'test'
  ...
# Subtest: vehicle swept collision blocks plots from all four sides, without tunneling
ok 8 - vehicle swept collision blocks plots from all four sides, without tunneling
  ---
  duration_ms: 0.763512
  type: 'test'
  ...
# Subtest: pedestrians follow sidewalk loops and their facing matches displacement
ok 9 - pedestrians follow sidewalk loops and their facing matches displacement
  ---
  duration_ms: 19.959489
  type: 'test'
  ...
# Subtest: all mission targets are accessible and starting vehicles fit road
ok 10 - all mission targets are accessible and starting vehicles fit road
  ---
  duration_ms: 1.223671
  type: 'test'
  ...
# Subtest: exact car and persistent package across mission boundaries
ok 11 - exact car and persistent package across mission boundaries
  ---
  duration_ms: 0.512256
  type: 'test'
  ...
# Subtest: a car driven from a street cannot enter an actual adjacent building
ok 12 - a car driven from a street cannot enter an actual adjacent building
  ---
  duration_ms: 0.817814
  type: 'test'
  ...
# Subtest: road centers and lanes remain continuously drivable without static invisible obstacles
ok 13 - road centers and lanes remain continuously drivable without static invisible obstacles
  ---
  duration_ms: 15.66884
  type: 'test'
  ...
# Subtest: tree plots use complete canopy tiles rather than sidewalk cutoffs
ok 14 - tree plots use complete canopy tiles rather than sidewalk cutoffs
  ---
  duration_ms: 0.821659
  type: 'test'
  ...
# Subtest: head-on traffic collision near player separates to opposite sides and both resume travel
ok 15 - head-on traffic collision near player separates to opposite sides and both resume travel
  ---
  duration_ms: 9.604778
  type: 'test'
  ...
# Subtest: bank aftermath is absent from active narrative
ok 16 - bank aftermath is absent from active narrative
  ---
  duration_ms: 0.468871
  type: 'test'
  ...
# Subtest: crosswise collision at intersection separates and both cars resume without leaving roads
ok 17 - crosswise collision at intersection separates and both cars resume without leaving roads
  ---
  duration_ms: 5.661078
  type: 'test'
  ...
# Subtest: classic offline bundle boots without fetch, starts game, renders and switches characters in DOM shim
ok 18 - classic offline bundle boots without fetch, starts game, renders and switches characters in DOM shim
  ---
  duration_ms: 92.564028
  type: 'test'
  ...
# Maximum traffic stall: 15.2 seconds
# Subtest: 600 seconds of closed road traffic: valid geometry and no persistent queue in deterministic baseline
ok 19 - 600 seconds of closed road traffic: valid geometry and no persistent queue in deterministic baseline
  ---
  duration_ms: 2967.395877
  type: 'test'
  ...
# Subtest: opposing signal phases cannot both be green or yellow
ok 20 - opposing signal phases cannot both be green or yellow
  ---
  duration_ms: 2.477266
  type: 'test'
  ...
# Subtest: traffic stops for a pedestrian in its lane
ok 21 - traffic stops for a pedestrian in its lane
  ---
  duration_ms: 0.776912
  type: 'test'
  ...
# Subtest: interior walls and furniture block player movement
ok 22 - interior walls and furniture block player movement
  ---
  duration_ms: 0.603743
  type: 'test'
  ...
# Subtest: all remaster aliases resolve, 24 facial expressions and 12 story scenes
ok 23 - all remaster aliases resolve, 24 facial expressions and 12 story scenes
  ---
  duration_ms: 2.535843
  type: 'test'
  ...
1..23
# tests 23
# suites 0
# pass 23
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3126.116638

```


## 0.4.3 motorcycle hotfix

26/26 automated tests passed. Three new tests validate three motorcycle models, eight headings, both driver assignments, parked/traffic/solo/stationary cases and actual renderer dispatch order. All 64 recovered passenger cells passed alpha, bounds and dominant-component checks. 48 actual-sprite compositions were visually inspected; see `Motorcycle-Composition.png`. Chromium startup failed (GPU process unusable), so real-browser gameplay is not verified.

```text

> grand-theft-alliance-chapter-i@0.4.3 test
> node --test tests/*.test.js

TAP version 13
# Subtest: world has 8192x8192 bounds, six districts and connected road grid
ok 1 - world has 8192x8192 bounds, six districts and connected road grid
  ---
  duration_ms: 4.169876
  type: 'test'
  ...
# Subtest: collision and movement
ok 2 - collision and movement
  ---
  duration_ms: 1.06169
  type: 'test'
  ...
# Subtest: eight direction mapping and vehicle orientations
ok 3 - eight direction mapping and vehicle orientations
  ---
  duration_ms: 1.154329
  type: 'test'
  ...
# Subtest: six mission definitions and sequential progression (model)
ok 4 - six mission definitions and sequential progression (model)
  ---
  duration_ms: 1.332536
  type: 'test'
  ...
# Subtest: mission rejects out-of-range interaction
ok 5 - mission rejects out-of-range interaction
  ---
  duration_ms: 0.396985
  type: 'test'
  ...
# Subtest: independent protagonists and save/load round trip
ok 6 - independent protagonists and save/load round trip
  ---
  duration_ms: 1.667879
  type: 'test'
  ...
# Subtest: all original and update PNG copies and runtime sprite sheets exist
ok 7 - all original and update PNG copies and runtime sprite sheets exist
  ---
  duration_ms: 6.41631
  type: 'test'
  ...
# Subtest: vehicle swept collision blocks plots from all four sides, without tunneling
ok 8 - vehicle swept collision blocks plots from all four sides, without tunneling
  ---
  duration_ms: 1.421168
  type: 'test'
  ...
# Subtest: pedestrians follow sidewalk loops and their facing matches displacement
ok 9 - pedestrians follow sidewalk loops and their facing matches displacement
  ---
  duration_ms: 19.4403
  type: 'test'
  ...
# Subtest: all mission targets are accessible and starting vehicles fit road
ok 10 - all mission targets are accessible and starting vehicles fit road
  ---
  duration_ms: 1.68918
  type: 'test'
  ...
# Subtest: exact car and persistent package across mission boundaries
ok 11 - exact car and persistent package across mission boundaries
  ---
  duration_ms: 0.628361
  type: 'test'
  ...
# Subtest: a car driven from a street cannot enter an actual adjacent building
ok 12 - a car driven from a street cannot enter an actual adjacent building
  ---
  duration_ms: 0.596383
  type: 'test'
  ...
# Subtest: road centers and lanes remain continuously drivable without static invisible obstacles
ok 13 - road centers and lanes remain continuously drivable without static invisible obstacles
  ---
  duration_ms: 11.14841
  type: 'test'
  ...
# Subtest: tree plots use complete canopy tiles rather than sidewalk cutoffs
ok 14 - tree plots use complete canopy tiles rather than sidewalk cutoffs
  ---
  duration_ms: 0.548432
  type: 'test'
  ...
# Subtest: head-on traffic collision near player separates to opposite sides and both resume travel
ok 15 - head-on traffic collision near player separates to opposite sides and both resume travel
  ---
  duration_ms: 12.88439
  type: 'test'
  ...
# Subtest: bank aftermath is absent from active narrative
ok 16 - bank aftermath is absent from active narrative
  ---
  duration_ms: 0.57418
  type: 'test'
  ...
# Subtest: crosswise collision at intersection separates and both cars resume without leaving roads
ok 17 - crosswise collision at intersection separates and both cars resume without leaving roads
  ---
  duration_ms: 3.536387
  type: 'test'
  ...
# Subtest: all occupied motorcycle headings share sprite direction and seat anchors, with correct depth order
ok 18 - all occupied motorcycle headings share sprite direction and seat anchors, with correct depth order
  ---
  duration_ms: 2.352544
  type: 'test'
  ...
# Subtest: parked, traffic, solo, stopped and switched riders use appropriate layers
ok 19 - parked, traffic, solo, stopped and switched riders use appropriate layers
  ---
  duration_ms: 0.490845
  type: 'test'
  ...
# Subtest: renderer actually dispatches motorcycle layers in their calibrated order
ok 20 - renderer actually dispatches motorcycle layers in their calibrated order
  ---
  duration_ms: 1.299857
  type: 'test'
  ...
# Subtest: classic offline bundle boots without fetch, starts game, renders and switches characters in DOM shim
ok 21 - classic offline bundle boots without fetch, starts game, renders and switches characters in DOM shim
  ---
  duration_ms: 92.288014
  type: 'test'
  ...
# Maximum traffic stall: 15.2 seconds
# Subtest: 600 seconds of closed road traffic: valid geometry and no persistent queue in deterministic baseline
ok 22 - 600 seconds of closed road traffic: valid geometry and no persistent queue in deterministic baseline
  ---
  duration_ms: 3364.093248
  type: 'test'
  ...
# Subtest: opposing signal phases cannot both be green or yellow
ok 23 - opposing signal phases cannot both be green or yellow
  ---
  duration_ms: 3.584739
  type: 'test'
  ...
# Subtest: traffic stops for a pedestrian in its lane
ok 24 - traffic stops for a pedestrian in its lane
  ---
  duration_ms: 1.390973
  type: 'test'
  ...
# Subtest: interior walls and furniture block player movement
ok 25 - interior walls and furniture block player movement
  ---
  duration_ms: 2.251493
  type: 'test'
  ...
# Subtest: all remaster aliases resolve, 24 facial expressions and 12 story scenes
ok 26 - all remaster aliases resolve, 24 facial expressions and 12 story scenes
  ---
  duration_ms: 3.790598
  type: 'test'
  ...
1..26
# tests 26
# suites 0
# pass 26
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3545.268394

```
