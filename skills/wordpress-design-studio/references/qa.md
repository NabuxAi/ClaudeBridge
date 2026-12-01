# Design Studio QA

1. Verify destination and rights to reference. Source is visual inspiration, not authorization to copy logos, distinctive illustrations or private user data.
2. Inspect actual plugin list, active theme, installed builder versions and registered editor blocks/widgets.
3. Model produces original plan with heading hierarchy, original copy, functional CTA intent, color and section structure; reject invented prices and testimonials.
4. Structural preview is not a live screenshot; label appropriately.
5. User confirms creation of a new draft; verify returned status draft and stable post ID.
6. Open draft in native WordPress editor and check save/reload without missing modules or serialized corruption.
7. Test browser rendering and responsive breakpoints at 320, 375, 768, 1024 and 1440 pixels.
8. Review RTL where relevant, keyboard navigation, contrast, alt text and accessible labels.
9. Ensure no published page, active theme, plugin state, or payment workflow was changed.
10. After any timeout, check WordPress drafts before retrying; do not duplicate pages.
11. Include verified passes, skipped tests and blockers in the final result.

## Regression tests

- Unknown builder, unpaired WordPress and unconfigured vision provider return clear errors.
- Private URLs, oversized or mismatched image formats and invalid builder IDs are rejected.
- Site ID and user ID must match the preview when applying.
- A preview can be applied only once.
- Active Elementor without required widgets cannot be selected automatically.
- Visual Composer, Bricks, Divi and Oxygen cannot be treated as supported writers without version-tested adapters.
- A draft is never published by the current Design Studio workflow.
