# NEURIX repository monitoring handoff

Updated: 2026-12-02 UTC

## Repository state

- Repository: `janvi311657-dot/neurix`
- Default branch: `main`
- Current work is isolated in draft PRs; no PR was merged during this review.
- Public deployment remains disabled.

## Active pull requests

- [PR #1 — Recover NEURIX v0.34 source](https://github.com/janvi311657-dot/neurix/pull/1)
  - Head: `source-recovery-neurix-v0.34`
  - Base: `feature/local-neurix-scaffold`
  - Draft; source recovery remains under audit.
- [PR #2 — Social Workspace foundation](https://github.com/janvi311657-dot/neurix/pull/2)
  - Head: `feature/neurix-app-foundation`
  - Base: `main`
  - Draft; social publishing, OAuth, live inbox and analytics integrations are not enabled.

## Verified work in this review

- Added `.github/workflows/neurix-source-recovery.yml` to run Node tests, JavaScript syntax checks, Python compile checks and legacy Python parser/action tests.
- Removed captured file-reader headers and local machine execution metadata from recovered source and documentation. Repository code search returned no matches for the captured machine name, device identifier, or execution-log marker.
- Fixed whitespace/command normalization in the legacy `src/server.py` parser and normalized search-query casing to match its regression tests.
- [Latest source-recovery CI run](https://github.com/janvi311657-dot/neurix/actions/runs/46839936179) passed: Weather/World Clock tests, JavaScript syntax, Python compilation and all 25 legacy Python tests.
- [PR #2 Node 18/20 checks](https://github.com/janvi311657-dot/neurix/actions/runs/46813202400) passed. The prompt-injection review thread is resolved.

## Verification limits

- The recorded 329-check v0.34 Windows regression suite has not been rerun in this GitHub CI review. It requires the local Windows/FFmpeg environment and must be run there.
- No direct access to the user's PC, browser, private GitHub notifications, or inaccessible agent sessions is implied.
- The Weather/World Clock remains a standalone demo in the recovered branch; it has not been integrated into the main application.
- No production authentication, server-owned sessions, verified tenant isolation or encrypted per-account credential storage has been completed.

## Next priorities

1. Run the full v0.34 `node self_test.js` suite from the recovered `src` directory on the Windows PC with its required FFmpeg setup.
2. Complete a route-by-route security and dependency audit of recovered `src/server.js` and its modules.
3. Review how the recovered v0.34 app and Social Workspace PR #2 should be combined without overwriting either branch's work.
4. Only then decide whether and how to integrate Weather/World Clock into the actual application UI.
5. Keep public deployment blocked until authentication, server-owned sessions, tenant isolation, secure credential storage and independent security review are complete.
