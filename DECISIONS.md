# Architectural Decisions (`DECISIONS.md`)

## Key Choices

1. **Laravel REST API + React SPA + Server-Rendered Public Sites (`/site/{slug}`)**
   - The Studio UI (intake, fact verification, split-pane section editor) is built as a React + Tailwind SPA backed by Laravel REST endpoints (`/api/*`).
   - Published business websites at `/site/{slug}` are server-rendered directly by Laravel Blade (`PublicSiteController`) from the same MySQL `website_sections` JSON records. This ensures published public URLs load instantly, share cleanly, and work without requiring client-side API hydration or React routing collisions.

2. **Explicit 3-Stage Pipeline (`Intake -> Verify Facts -> Studio & Publish`)**
   - Instead of going straight from prompt to website (where LLMs quietly invent missing phone numbers, hours, or prices), the pipeline enforces a mandatory **Fact Verification Gate**.
   - Every extracted fact is stored in `project_facts` with a `source_id` and `source_label`. Ambiguities (duplicate businesses, conflicting sources, blocked social URLs, missing essentials) are persisted in `project_clarifications` and surfaced to the owner before generation.

3. **Zero-Extra-Key Web Search + Multimodal Price List Reading**
   - Uses Gemini (`gemini-3.5-flash-lite`) with `google_search` grounding plus Bing RSS and DuckDuckGo HTML fallbacks in `IngestionService` so live web search works out of the box with a single `GEMINI_API_KEY` (even on free-tier keys where Google Search Grounding has zero quota).
   - Uploaded PDFs are parsed locally with `smalot/pdfparser`, while uploaded menu/price-list photos are transcribed using Gemini Vision (`inlineData`). Any image URLs placed in generated sections are validated against `project_assets` in MySQL so the model can never inject unverified external stock URLs.

4. **Graceful Degradation for Anti-Scraping Social Sites**
   - Social networks (Instagram, Facebook, LinkedIn) routinely block automated HTTP clients or show login walls. `IngestionService` detects HTTP 401/403/429/999 and login-wall patterns, marks the source `blocked`, keeps the outbound profile URL for the site footer/contact section, and generates an inline paste-text fallback in the verification gate.

## What Was Cut (Scope Tradeoffs for 24-Hour Delivery)

- **Asynchronous Queue Workers:** Ingestion and Gemini calls run synchronously on request (`QUEUE_CONNECTION=sync`) rather than via Laravel Horizon/Redis job polling, keeping local setup minimal (two terminal commands) while sacrificing progress streaming on very large PDF batches.
- **User Accounts & Custom Domains:** No multi-tenant auth or custom DNS mapping; projects are managed directly via the workspace switcher and published under `/site/{slug}`.
- **Headless Browser Scraping (Playwright/Puppeteer):** Direct HTTP + DOM extraction + Gemini Search Grounding was chosen over running a headless Chromium pool, which avoids heavy runtime setup and reduces failure surface while handling blocked sites explicitly via user fallback.
- **Drag-and-Drop Section Reordering & Multi-Page Sites:** Generated websites focus on a single responsive editorial page (`Hero`, `About`, `Offerings`, `Gallery`, `Contact`) with visibility toggles and per-section AI regeneration.

## What's Next

1. **Background Job Pipeline + SSE Progress:** Move URL scraping, PDF OCR, and AI auditing into Laravel queued jobs with real-time progress events so large uploads feel instant.
2. **Scanned PDF OCR Fallback:** Automatically rasterize image-only PDFs and pass pages to Gemini Vision instead of asking the user to upload a screenshot.
3. **Multi-Page & Lead Capture Forms:** Support `/menu`, `/about`, `/contact` sub-routes and an inquiry form persisted in MySQL with owner email notifications.
4. **Custom Domains & Versioning History:** Store section revision snapshots to allow one-click rollback and bind custom domains per published business.
