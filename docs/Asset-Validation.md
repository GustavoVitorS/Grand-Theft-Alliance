# Asset validation — 0.4.1

All seven named source PNGs were recovered from the provided mixed archive and copied unchanged to `assets/images/lot-18/`. All have alpha channels. Connected-component inspection found exactly 272 large components across the seven sheets (32+40+32+40+48+48+32). The generated sheet dimensions were not the requested target dimensions.

The runtime derivatives were assembled from individual isolated alpha components, grouped into rows, scaled and anchored within 96/128 px cells. Directional mirroring was used for repeated or reversed directions in the seated and Luna firing sheets. The generated Luna fire sheet differs in visual proportions from the Luna aim sheet; the runtime uses an aim-derived five-frame sequence plus the game's muzzle effect instead. The normalized generated fire sheet remains available for review.

Existing compact bench and shared passenger source art was extracted into runtime sheets. The bench source is low-resolution and has imperfect spacing, so only the six full frames in its top sequence were used. Passenger source is also low resolution. These are functional candidates, not visual approvals.

Motorcycle composition previews were inspected separately with all eight orientations for Jacob, Luna and the NPC. They are not browser screenshots. Final rider/passenger and sofa seating alignment, bench pose and direction accuracy require real-browser acceptance. No original PNG was overwritten.


## 0.4.3 passenger recovery

Restored original `motorcycle-passenger-shared.png` (887 × 1774). Connected-component extraction recovered 32 Jacob and 28 Luna frames; missing east reconstructed by mirroring west. Both new 512 × 1024 runtime atlases contain 32 complete alpha cells. Source retained; old derivatives retained for reference only. See `Motorcycle-Composition.png`.
