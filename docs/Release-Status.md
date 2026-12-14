# v0.4.5 release status

**Release candidate — real-device acceptance still required.**

- 35/35 automated Node tests passed.
- Isolated Chromium mobile controls verified at five landscape sizes.
- Offline Web Audio sample demonstrated increased signal level with mute preserved.
- Full browser gameplay, physical device audio and driving feel have not been certified.
- The existing save key, missions, game art and desktop controls are preserved.
- No remote repository changes were made by this update.

## Historical v0.4.4 status

# v0.4.4 release status

**Release candidate — not a fully device-certified release.**

- Passed: 30 Node regression tests, including all 26 existing test cases and four additional mobile-input tests.
- Passed: touch input through the actual game update loop in the offline DOM-shim test (movement, one queued shot, switch, training repetition).
- Passed: isolated Chromium mobile HTML/CSS/input fixture; four landscape viewport sizes, real multitouch, tap attack, training buttons, orientation suspension.
- Passed: static HTTP checks in a nested directory, valid imports, 95 sprite references, 517 asset files unchanged, six mission definitions unchanged.
- Not executed: full campaign in a real browser via HTTP (local navigation blocked by environment policy), full visual gameplay on a physical Android/iOS device, hardware FPS benchmarks.
- Orientation locking is browser dependent; manual rotation fallback is part of the shipped interface.
- The previous motorcycle composition and visual acceptance limitations remain. No claim of full visual certification.
- GitHub Pages has not been deployed; publish only after acceptance testing.
