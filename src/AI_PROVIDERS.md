[Reading 57 lines from start (total: 57 lines, 0 remaining)]

# NEURIX free AI and research providers

## AI chat providers (optional keys)

- Google Gemini API: defaults to gemini-3.5-flash; gemini-3.1-flash-lite is also allowlisted. Both are listed as Free Tier text models in Google's current pricing documentation. Free-tier content may be used to improve Google products; never send confidential/private data.
- Groq: defaults to openai/gpt-oss-120b; only that model and openai/gpt-oss-20b are allowlisted. Groq Free tier has model-specific rate limits.
- OpenRouter: only automatic free routing (openrouter/free) or model IDs ending in :free are accepted. It defaults to openrouter/free. Free requests are rate-limited; do not buy credits to raise limits.
- No paid provider fallback is implemented. ChatGPT/OpenAI API and Claude/Anthropic API are not enabled as free providers.

Each provider requires the user's own API key, stored locally as a Windows user environment variable. Restart NEURIX after changing keys. Never paste keys into ChatGPT, source files, screenshots or public repositories.

Official provider references:
- Gemini free pricing: https://ai.google.dev/gemini-api/docs/pricing
- Gemini API keys: https://aistudio.google.com/app/apikey
- Groq models and limits: https://console.groq.com/docs/models and https://console.groq.com/docs/rate-limits
- Groq API keys: https://console.groq.com/keys
- OpenRouter free models and limits: https://openrouter.ai/collections/free-models
- OpenRouter automatic free router: https://openrouter.ai/openrouter/free
- OpenRouter API keys: https://openrouter.ai/settings/keys

## AI one-command video creation

The video creator can use one selected free AI provider to create a title, narration script, screen captions, post caption and hashtags, then render local footage. It uses one provider call only. English audio is available because this PC has Microsoft David and Zira (en-US); Roman Urdu/Hindi scripts and captions are generated without audio until a suitable local speech voice is installed. It does not publish or connect a TikTok account.

## AI Council

The AI Council sends the same prompt to every configured provider in parallel and displays separate responses. Failed providers are shown individually; no key or no configured provider does not trigger a paid fallback. This is a comparison stage, not a claimed consensus or autonomous agent-to-agent conversation.

## Parallel live web search (enabled)

NEURIX connects to the official Parallel MCP endpoint https://mcp.parallel.ai/mcp using Streamable HTTP. Anonymous web_search calls work without an account, API key, or paid subscription. The AI Chat Hub renders result cards with clickable sources.

Free anonymous access has lower rate limits. NEURIX only calls the free web_search tool; authenticated/paid web_research is not configured. No API key or billing account was added.

## TikTok account connection and publishing (not yet enabled)

- TikTok Login Kit uses OAuth 2.0. A developer app, Login Kit product, registered redirect URI, client key/secret and user consent are required.
- Direct Post requires the Content Posting API product, approval for the video.publish scope, and the target user to grant that scope.
- New/unaudited API clients can post only in private viewing mode until TikTok audits the client.
- A compliant flow must first query creator info and show the account's allowed privacy options, then obtain clear user consent before uploading/publishing.
- Store client secrets and access/refresh tokens server-side only; validate OAuth state, support token refresh and revocation. Never request or store the user's TikTok password.
- No TikTok app credentials, account connection or publishing endpoint are configured in NEURIX yet.

Official TikTok references:
- Login Kit OAuth: https://developers.tiktok.com/docs/en/login-kit-overview
- Scope approval: https://developers.tiktok.com/docs/en/scopes-overview
- Direct Post requirements: https://developers.tiktok.com/docs/en/content-posting-api-get-started
- Direct Post privacy restrictions: https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post

## Current implementation status

- AI Chat Hub includes single-provider chat plus an AI Council button that queries every configured free-tier provider in parallel and displays separate answers.
- AI video creation uses one configured free-tier provider per video; no paid fallback or auto-publishing.
- Gemini, Groq, and OpenRouter free-tier connectors are implemented; API keys are not configured yet.
- OpenRouter auto free-model selection is enabled by default; paid model IDs are blocked.
- Parallel anonymous free MCP web_search is integrated and has passed a live smoke test.
- No API subscriptions, purchases, billing upgrades, or account connections were started.

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]