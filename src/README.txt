NEURIX PERSONAL AI
Version 0.34

START
1. NEURIX and ChatGPT open automatically after this Windows user signs in (a per-user Startup shortcut is installed).
2. If needed, double-click START_NEURIX.bat; it checks the local health endpoint and avoids launching a duplicate server.
3. NEURIX opens at http://127.0.0.1:8765.
4. Keep this PC on while using the local app.

FEATURES
- Content Calendar: save, edit and remove local platform-specific post plans with title, planned local date/time, caption, notes and draft/ready/planned workflow status. Search plans by text and filter by platform or status. Updates/deletes are scoped to the browser profile UUID and use atomic local writes. This is a planning board only; it does not auto-publish or connect platform schedulers.
- Content Repurpose Studio: turn one source post, idea or transcript into distinct review-ready drafts for up to eight selected platforms using the configured free-tier AI provider. Preserves source facts, flags uncertainty, and never publishes automatically. Copy drafts, download a plain-text copy, or prepare the exact generated response in the Content Calendar as an editable draft; the user must choose a platform/date, review and save manually.
- PC Control: allowlisted commands for supported websites, Windows apps, folders and web searches.
- One-Command Video Creator: selected free AI can write script, captions, post caption and hashtags, then render local footage. English gets offline voiceover; Roman Urdu/Hindi get text and captions only on this PC. Manual video rendering and local music remain available.
- Long Video Clip Studio: upload an authorized MP4/MOV/WebM/M4V file up to 250 MB, preview the source video in-browser, probe it with FFprobe, detect scene changes with FFmpeg, rank up to five 15/20-second candidate windows, preview each suggested moment, manually adjust both start and end times (15- or 20-second duration enforced), render selected clips as verified 1080×1920 MP4s and download them locally. Ranking is based on scene-change activity, not semantic speech understanding or guaranteed virality; review candidates before export. Uploads remain on this PC.
- Every NEURIX render is limited to 15 or 20 seconds, vertical 1080×1920 at 30 FPS; the UI, API, single renderer and batch renderer enforce the same limit.
- Location/title overlay: optional top title for the opening 3.8 seconds, plus styled timed captions. AI-generated video titles flow into the final export.
- Batch Video Creator: sequential local exports, up to 50 jobs.
- Social Growth Center: plan campaigns and record platform-reported results; generated video packages can be handed off into a reviewable campaign draft. The dashboard calculates combined, per-campaign and platform-wise cost per 1K views, cost per click, cost per follower, clicks per 1K reach, and budget use. Campaign history supports live text filtering by title, platform, goal and country, plus local CSV export with spreadsheet-formula injection protection. Zero/missing denominators remain unavailable; no external benchmarks or fake analytics are invented.
- NEURIX AI Coach: the existing AI Chat Hub is branded as NEURIX AI Coach, retaining Gemini, Groq and OpenRouter free-only connectors, workstyle memory and AI Council; no vidIQ account or external AI Coach dependency is used.
- Performance: homepage HTML is held in memory, uses a short private browser cache with ETag/304 revalidation, local responses expose timing headers, and hidden feature panels load their data only when first opened to reduce homepage startup requests.
- Personal Workstyle Memory: saves each browser profile's preferred language, tone, answer detail, initiative and explicit recurring instructions; applies them to AI chat, AI Council and AI video prompts. Stores preferences only, not full chat transcripts; users can view, edit or clear the profile.
- Important deployment limit: current profile identity is browser-local for this single-PC prototype, not an authenticated customer account. Add proper sign-in/session authentication and bind profile storage to the verified account ID before public multi-client deployment.
- AI Council: asks configured free-tier providers in parallel, shows each answer, and synthesizes agreement, disagreement and uncertainty when at least two providers succeed.
- Licensed Video Finder: searches Wikimedia Commons for MP4/WEBM/MOV/MKV video-only assets, filters to Public Domain/CC0/CC BY/CC BY-SA, lets users select and download up to eight clips locally, and records attribution. Can auto-fill the search from the video idea; requires the PC to reach Wikimedia Commons.
- TikTok Connect & Publish: desktop OAuth Login Kit, PKCE/state verification, access-token refresh, creator privacy lookup, confirmed video upload and publish-status checks. Requires your registered developer app credentials and approved scope.
- Parallel Live Research: anonymous free web_search through the official Parallel MCP endpoint.

AI SETUP
API keys are optional. Configure keys locally as Windows user environment variables, then restart NEURIX. Never paste API keys into ChatGPT or source files.
Use each provider's Free tier only. Do not upgrade Groq, add a payment method, or purchase OpenRouter credits. Gemini free-tier data may be used to improve Google's products. Do not send private or confidential information to external AI providers.
AI Council's synthesis is a separate free-tier request to the first successful provider when two or more providers answer; it is not autonomous agent-to-agent conversation or guaranteed consensus. Always review the independent answers and cited source/license terms.

VIDEO AND TIKTOK
Use footage you own or are authorized to use. AI video package generation needs one configured free API provider. The video is rendered locally. The TikTok panel supports Login Kit + Direct Post after app setup. Register http://127.0.0.1:8765/tiktok/callback in the Desktop Login Kit settings and set TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET and TIKTOK_REDIRECT_URI as local Windows user environment variables. NEURIX stores user tokens under the current Windows user's AppData and keeps the client secret server-side in an environment variable. The user must grant video.publish. Unreviewed clients are restricted to private posting. The app loads TikTok-returned creator privacy choices and asks for explicit confirmation before uploading.

PRIVACY AND LIMITS
- The local server binds to 127.0.0.1, accepts only loopback clients and approved localhost Host headers, and rejects non-JSON API bodies. A startup guard blocks public mode and non-loopback binding until authentication and per-account isolation exist.
- This is still a single-PC prototype, not a public multi-user service. Browser UUIDs are not authentication. Do not expose the server to a LAN, reverse proxy or public internet; secure sign-in, server-owned sessions and per-account data isolation are not implemented yet.
- Video rendering stays on this PC.
- Social Growth Center records manual metrics; it does not buy views or fetch analytics. TikTok posting is a separate, user-confirmed panel.
- PC commands are allowlisted; arbitrary shell commands are not exposed through PC Control.
- Provider free quotas, available models and policies can change.

TESTING
Run: node self_test.js
The test checks health, security headers, TikTok OAuth/PKCE/token refresh, creator privacy, mocked Direct Post upload/chunk/status checks, Commons license filtering/download attribution, actual FFmpeg title-overlay export, Clip Studio upload/scene-analysis/render/download round trip, UI syntax, provider safeguards, AI Council synthesis, campaign data safety, safe PC commands and 15–20 second renderer validation. Latest full regression: 317 checks passed. Public launch remains blocked until secure authentication and per-account isolation are implemented.

LEGACY FILES
server.py, aixora.py and test_aixora.py belong to an earlier Python prototype. START_NEURIX.bat launches the current server.js app.

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]