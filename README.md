# NEURIX Personal AI

NEURIX is a local-first Windows personal AI, content, video, social planning, and PC-control workspace.

## Security status

NEURIX is currently a **single-PC prototype** and is **not public-launch ready**. It binds to loopback and must remain local-only until authentication, server-owned sessions, tenant isolation, and secure secret storage are implemented.

## Setup

1. Use Node.js 20 or newer.
2. Install FFmpeg and FFprobe.
3. Copy `.env.example` to the platform environment settings or Windows user environment variables.
4. Run `npm test`.
5. Run `npm start`.
6. Open `http://127.0.0.1:8765`.

## Development rules

- Never commit API keys, TikTok tokens, OAuth secrets, personal campaign data, browser profiles, uploads, renders, or backups.
- Keep PC control allowlisted and local-only.
- Keep public mode blocked until authentication and tenant isolation exist.
- Prefer free-tier providers and never activate paid plans or billing without explicit approval.
- Test every change before claiming completion.

## Local-only launch gate

Do not deploy this repository publicly as-is. A hosted deployment requires verified registration/sign-in, secure server-owned sessions, account-derived authorization IDs, per-account storage isolation, private media storage, encrypted credentials, rate limits, and an independent security review.
