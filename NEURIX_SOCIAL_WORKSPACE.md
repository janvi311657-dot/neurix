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

No AI provider credentials or social OAuth connections are configured yet; the AI provider adapter is present, but live analytics, messaging and publishing integrations are not active. “Scheduled” is only an internal planning status. No post is published. Draft data is stored in the current browser's localStorage.

## Production gates

Do not deploy publicly until authentication, tenant isolation, authorization, encrypted provider credentials, secure OAuth callbacks, CSRF protections, rate limits, audit logs, and private media storage are implemented and tested.

## AI Content Generation (provider adapter)
The Content Studio now includes an AI generation action and an editable output field. The server reads provider credentials only from environment variables:
- `NEURIX_AI_MODEL` (required)
- `NEURIX_AI_API_KEY` (required for cloud providers)
- `NEURIX_AI_BASE_URL` (optional; defaults to the OpenAI API-compatible endpoint)

For a free local setup, an OpenAI-compatible local Ollama server can be used by setting `NEURIX_AI_BASE_URL=http://127.0.0.1:11434/v1` and the installed local model name; no API key is required for this loopback endpoint.

No API key is stored in browser code or committed to Git. If the model or required cloud credentials are not configured, the endpoint returns a clear 503 response and the user can still create and edit manual drafts. The generation endpoint has a request-size limit, basic per-process rate limiting, and a 45-second upstream timeout. This remains a local prototype, not a production multi-user service.
