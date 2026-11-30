# Developer handoff

## Current repository state

- Repository: `janvi311657-dot/neurix`
- Branch: `main`
- Application version context: NEURIX v0.34
- Security status: local-only prototype, public launch blocked
- External provider keys: do not store in repository or chat
- TikTok credentials and tokens: do not store in repository or chat

## Verified source priorities

1. Reconstruct the full NEURIX application source from the previously supplied source bundle.
2. Verify `server.js`, `index.html`, AI routing, renderer modules, TikTok mock/scaffold, media licensing, Clip Studio, Calendar, Social Growth, and security modules.
3. Remove personal campaign, workstyle, uploaded media, render, backup, and token artifacts.
4. Add `.env.example` and local setup instructions.
5. Run syntax checks and `npm test`.
6. Keep public deployment disabled until authentication and tenant isolation are implemented.

## Never upload

- Real API keys or session cookies
- TikTok access/refresh tokens or client secrets
- `data/workstyles/**`
- `data/social_campaigns.json`
- `data/content_calendar.json`
- `renders/**`
- `uploads/**`
- `*.bak`
- Personal downloaded media or generated videos

## Completion status

The repository was initially empty. Safe setup documentation has been added; full application source reconstruction remains a distinct implementation task.
