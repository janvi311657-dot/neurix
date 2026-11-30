# NEURIX handoff — 2026-11-30

## Current work

A standalone Weather & World Clock prototype has been added on branch `feature/local-neurix-scaffold`.

Latest commit: `45c4a4d15bffd27287cb789307a1762edf5b4518`

Files added or updated:

- `weather_clock.js` — browser widget logic and Open-Meteo calls
- `weather-clock.html` — standalone demo page
- `WEATHER_CLOCK.md` — setup and integration notes
- `test/weather_clock.test.js` — basic module tests
- `package.json` — test/start scripts and jsdom development dependency
- `README.md` — brief project usage notes

## Important scope and verification notes

The original NEURIX application source was not present in the repository when this work began. This commit is a standalone feature prototype; it is **not** a reconstruction of the complete NEURIX application and has not been merged into `main`.

No local runtime or browser was available to execute `npm install`, `npm test`, or a browser smoke test during this GitHub-only task. Run those checks in a Node.js 20+ environment before integrating or deploying. The documented `npm start` script expects `server.js`; the original repository handoff says full application files are still missing, so do not assume that a working server is present.

The weather demo requests public forecast/geocoding data from Open-Meteo. The project remains a local-only prototype; do not enable public deployment or add credentials/secrets to the repository.

## Get the files

- Branch: https://github.com/janvi311657-dot/neurix/tree/feature/local-neurix-scaffold
- Download branch ZIP: https://github.com/janvi311657-dot/neurix/archive/refs/heads/feature/local-neurix-scaffold.zip
- Latest commit: https://github.com/janvi311657-dot/neurix/commit/45c4a4d15bffd27287cb789307a1762edf5b4518

## Suggested next steps

1. Download the branch ZIP or check out the branch.
2. Install Node.js 20+ and run `npm install` then `npm test`.
3. Run the demo over localhost and verify browser networking/CSP.
4. Review the widget and decide whether to integrate it into the recovered NEURIX app.
5. Recover/rebuild missing application modules as a separate task, then add integration and end-to-end tests.
6. Keep the app loopback-only until the security gates in `SECURITY.md` are satisfied.
