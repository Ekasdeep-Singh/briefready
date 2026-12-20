# Static hosting

BriefReady is a static, browser-only workspace. Build with `pnpm build` and deploy `dist/`. Client messages, edits, and checklist state live only in memory and are discarded on reload. Clipboard operations and checklist downloads intentionally write outside that in-memory workspace at the user's request.

Enforce HTTPS at the host, redirect HTTP to HTTPS, and set these response headers for the production build (not Vite's development server):

```text
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

If embedding is required, replace `frame-ancestors 'none'` with the exact allowed origins. The application does not make network requests after loading; the page must already be loaded to work offline. This is not an installed offline cache.

The parser does not execute pasted instructions or use any external model. Its instruction-line filter is heuristic. Quote verification checks the original character range and normalized wording, not truth, intent, or authorship. Review flagged gaps and exported Markdown before sharing.

Do not paste passwords, keys, or sensitive personal information. Exported and copied content prefixes formula-like input lines with an apostrophe; the exports are text and Markdown, not spreadsheet files. When importing into a spreadsheet, treat content as text.
