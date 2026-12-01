---
name: wordpress-design-studio
description: Create original editable WordPress designs from a website reference, screenshot, uploaded image or brief. Compare Gutenberg, Elementor, WPBakery, Visual Composer, Bricks, Divi, Beaver Builder, Oxygen and custom scoped solutions using the destination site's actual installed plugins and active theme. Choose an actual verified adapter; create a draft and test its browser rendering, responsive behavior, accessibility and RTL before publishing. Use for screenshot-to-WordPress, site-to-page, layout recreation, builder selection, design system extraction and page redesigns.
---

# WordPress Design Studio

Convert visual references to original WordPress drafts, never copy proprietary logos, text, illustrations or personal data. Do not claim pixel-identical fidelity from a generic preview.

## Workflow

1. Identify exact managed site and user-authorized reference: a public HTTPS URL, PNG/JPEG/WebP screenshot, brief, or existing site page. Reject private/internal URLs and unsupported images.
2. Query the signed connector for site_info, list_plugins, list_themes, list_block_types, and list_elementor_widgets when Elementor is active. Compare builders in references/builders.md, including actual availability and version compatibility.
3. Extract hierarchy, original copy, colors, typography, components, mobile breakpoints and RTL. If no image-capable model is configured, report unavailable; do not invent visual analysis.
4. Select a verified writer. New Gutenberg page uses render_blocks then create_block_page with draft status. Elementor uses elementor_page_create with registered widgets. WPBakery supports experimental shortcode drafts only when active and requires editor validation. Other builders lack verified native writing adapters and must be marked unavailable.
5. Show a structural preview with chosen builder, scores, tradeoffs and visual limitations. Do not conflate it with a browser screenshot.
6. Require explicit human action before writing. Only create an unpublished new page. No theme switch, plugin installation, existing page overwrite, payment action or deploy. YOLO is not implicit authorization to publish.
7. Verify draft ID/status, open editor, test native editing, render 320/375/768/1024/1440px, inspect responsiveness, keyboard access, heading order, RTL, missing media and basic SEO. Report honestly if checks could not run.
8. Keep a rollback story and audit record. Never automatically retry a remote write after timeout: the write may have succeeded.

## Integration boundary

- Browser communicates with authenticated DigiWP hub API; server uses signed connector to WordPress.
- Never put HMAC secrets, API tokens, admin passwords or private screenshots in client-side bundles or logs.
- Do not store full reference images in ordinary analytics.
- Avoid unregistered blocks, widgets and unsupported serialized builder data.
- If selected builder is unsupported, offer a Gutenberg draft or design specification, not fabricated support.

## See also

- references/builders.md for builder adapter comparison.
- references/qa.md for acceptance testing.
