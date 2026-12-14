# Contributing to Grand Theft Alliance

Thank you for your interest in helping Vigu Studio develop Grand Theft Alliance.

These proposed guidelines are intended for the community repository. Before modifying or redistributing source code or artwork, verify the licensing terms selected by the maintainer. See [Rights Notice](docs/Rights-Notice.md).

## Report a bug

Open an issue with the version, browser, operating system, device, steps to reproduce, expected behavior and actual behavior. Include a screenshot or short recording where possible. For mobile bugs, include screen orientation and device resolution. Do not post personal information or private save data.

## Propose a feature

Describe the problem, the proposed solution and its scope. Discuss significant changes to the map, story, characters, engine or assets before beginning implementation.

## Prepare a pull request

Once the contribution terms have been established:

1. Fork the repository and create a focused branch, for example `fix/motorcycle-passenger-alignment`.
2. Preserve HTML5, CSS3, vanilla JavaScript, Canvas 2D and the existing MVC organization.
3. Edit canonical modules under `src/`, not the generated offline bundle.
4. Use four-space indentation, descriptive names and comments for non-obvious decisions.
5. Preserve existing asset sources; validate transparency, sprite cells, directions, scale and anchors for new artwork.
6. Update both supported languages for new player-facing text.
7. Rebuild the offline runtime and run tests from the project root:

   ```bash
   python3 tools/build_offline.py
   npm test
   ```

8. Test affected gameplay on desktop and, where applicable, mobile. Report exactly what was and was not tested.
9. Submit a pull request explaining the change, test results, known limitations and relevant screenshots.

Please keep unrelated changes in separate pull requests. Do not add external runtime dependencies or third-party assets without discussing their technical and licensing implications.

## Community standards

Treat other contributors with respect. Constructive feedback, reproducible bug reports and clear explanations are welcome. Avoid harassment, personal attacks and misleading claims of compatibility or test coverage.

Every contribution, from a small documentation fix to a new gameplay system, can help improve the project.
