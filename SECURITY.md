# NEURIX public launch security gates

Public or multi-user deployment is **NOT READY**.

Required before enabling public mode:

- Verified registration and sign-in
- Secure server-owned sessions and CSRF protection
- Account ID derived only from verified server sessions
- Per-account campaign, calendar, workstyle, media, OAuth, and render isolation
- Encrypted provider/social credentials at rest
- Private per-account object storage
- Per-account/IP rate limits and quotas
- Audit logging and secret-safe error handling
- HTTPS and secure cookies
- Independent security review
- Social-platform app review, scope approval, and compliant publishing consent

The server must not be publicly bound or run with public mode enabled until these gates are satisfied.
