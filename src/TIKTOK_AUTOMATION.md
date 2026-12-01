# NEURIX One-Command TikTok Creator

## User experience
The user enters one natural-language command in Roman Urdu, Hindi, or English, e.g. "Make a hotel TikTok with a cinematic edit, English voiceover, captions, and hashtags".

## Pipeline
1. Parse brief: subject, audience, style, duration, language, CTA, account and posting preference.
2. Gather assets: use user-provided footage or assets with permission/licensing. Never download/reupload third-party clips without authorization; offer licensed stock or original generation.
3. Build vertical 9:16 edit: clip selection, timeline, pacing, cuts, transitions, text overlays, sound design and safe margins.
4. Generate voiceover and subtitle transcript in requested language. On the current PC, only English Microsoft David/Zira voices are installed; Roman Urdu/Hindi can generate text and captions but must not be sent to English TTS as if they were supported voices.
5. Generate caption, hook, description and relevant hashtag suggestions; do not promise virality.
6. Render and verify: resolution, frame rate, audio, subtitle timing, duration, and content safety checks.
7. Preview/export HD file; posting remains a separate user-approved feature.

## TikTok account connection and publishing
- TikTok Login Kit uses OAuth 2.0. Register a developer app, enable Login Kit and configure the exact redirect URI before connecting accounts.
- Direct Post additionally requires the Content Posting API product, approval for the video.publish scope, and the user to authorize that scope.
- Before Direct Post, query creator info and display all privacy settings returned by TikTok; accept only a privacy level from the API response.
- An unaudited app can test Direct Post but published videos are restricted to private viewing until TikTok completes its audit.
- Obtain explicit user consent for each upload/post. The user must be able to review the video, caption, hashtags and privacy setting before publication.
- OAuth state must be random and validated to prevent CSRF. Exchange authorization code server-side; keep client secret and refresh/access tokens off the browser. Support refresh and revocation. Never ask for TikTok passwords.
- The Direct Post initialize endpoint is limited to six calls per minute per user access token.
- Do not bypass login, CAPTCHA, platform restrictions, or automate browser actions against unsupported endpoints.

## Cost-first implementation
- Reuse local editing tools when practical, but avoid demanding heavy local AI on a low-VRAM PC.
- Prefer free-tier API use. Disclose any external API cost before use; never add billing or make purchases without approval.
- Keep the pipeline modular: asset acquisition, edit/render, speech, captions, metadata, publishing.

## MVP status (NEURIX v0.14)
- Local MP4/MOV/MKV/WEBM rendering: implemented and tested.
- English voiceover, captions and local music: implemented and tested.
- Sequential batch render: implemented and tested.
- AI script/caption/post-caption/hashtag generation: wired to the optional configured free-tier provider; AI package parsing is locally tested. Real model generation needs the user's API key.
- TikTok OAuth and Direct Post: not implemented; requires developer app credentials and scope approval.

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]