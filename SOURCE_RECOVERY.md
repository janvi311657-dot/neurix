# NEURIX v0.34 Source Recovery

Recovered application source files are isolated in `src/`. Existing files on the base branch were not edited or deleted. `server.js` at repository root is a new entry point forwarding to `src/server.js`, so the existing `npm start` command can start the recovered app.

This is a source recovery/integration branch, not a deployment approval. The app currently enforces local-only access; public deployment remains blocked until authentication and isolation requirements are met. Review and run tests before merging.
