# DigiWP Design Studio — reference-to-WordPress MVP

Status: development branch, requires production review and a configured image-capable assistant model.

## End-to-end path

1. Site manager opens the assistant's Design Studio and chooses a public reference URL or a PNG/JPEG/WebP screenshot.
2. User consents to visual-provider processing. Screenshot files are compressed locally to fit the existing 1 MiB API request cap. Public reference sites use the connector's WordPress.com mShots capture tool.
3. Hub calls authenticated site-specific builder discovery. The server reads real WordPress plugin/theme/widget/block inventories and compares verified adapters. Unavailable inventories are reported as unknown, never as absent.
4. A configured OpenAI-compatible vision model converts the visual reference into an **original** design plan with hierarchy, palette, hero and useful sections. No third-party branded assets or invented prices are imported.
5. Server converts the plan to the chosen editor format and, for Gutenberg/HTML, validates its block structure via render_blocks.
6. Hub shows an **illustrative structural preview**, source type, selected builder, comparison scores (heuristics, not real performance benchmarks) and limitations.
7. On a separate user action, server creates a new **draft only**, verifies WordPress response, returns post ID and native edit URL, and audits the action. Existing live content, active theme and plugin state remain untouched.

## Available write adapters

- Gutenberg: validated page from registered blocks.
- Elementor: native section/column/widget document, if active and required widgets are present. Legacy sections are supported by the connector; do not claim native Flexbox container parity without version tests.
- WPBakery: experimental shortcode draft (requires active plugin and native editor round-trip test).
- WordPress core/html: editable only as a whole HTML block, for scoped prototype use.
- Visual Composer Website Builder, Bricks, Divi, Beaver and Oxygen: detection/comparison; no native write adapter enabled until serializer/API validation.

## WordPress Skill

Project playbook is under skills/wordpress-design-studio/SKILL.md and supporting references. It complements the existing block, security, theme, site audit and performance skills.

## Limits and follow-ups

- 50 workflows in the Assistant are **guided requests**, not 50 independent autonomous integrations. Users select a workflow to populate chat input, then intentionally send it.
- Preview cache/rate limiting is currently process-local (20-minute TTL, 6 previews/hour per user, 100 in-memory previews). Use a shared durable store and idempotency keys for multi-instance production before scaling.
- The screenshot-to-Gutenberg plan produces an illustrative in-app preview, not a live screenshot of the WordPress draft. Browser-rendered visual QA is a separate release gate.
- The hub must be deployed only with suitable key/model configuration. A text-only model may reject image requests. No key is shipped to the browser.
- Unsupported media formats and nonpublic URLs are rejected. DNS inspection is best-effort; the third-party screenshot service must also guard redirects and rebinding.
- Gutenberg/Elementor/shortcode drafts should be smoke-tested in isolated WordPress test installations and with real editor save/reload prior to production release.
- No production site migration or YOLO bulk change is performed by this branch.
