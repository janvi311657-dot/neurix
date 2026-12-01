# NEURIX Social Workspace foundation

This branch adds a separate social-workspace UI foundation alongside the repository's existing local-first project documentation.

## Run

Node.js 18 or newer:
`npm start` → open `http://127.0.0.1:8765`

## Implemented in this branch

- Social workspace dashboard and channel placeholders
- Content Studio draft creation
- Review-first calendar with Draft/Scheduled filters
- Browser-local draft persistence
- AI team, inbox, analytics and research screens
- Local-only static server and `/healthz`

## Prototype limitations

No provider AI, social OAuth, account connection, live analytics, messaging, or publishing integration is active. “Scheduled” is only an internal planning status. No post is published. Draft data is stored in the current browser's localStorage.

## Production gates

Do not deploy publicly until authentication, tenant isolation, authorization, encrypted provider credentials, secure OAuth callbacks, CSRF protections, rate limits, audit logs, and private media storage are implemented and tested.
