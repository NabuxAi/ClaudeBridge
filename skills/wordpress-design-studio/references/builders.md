# Page-builder comparison and adapter gates

| Editor | Detection | Verified write | Risk / limitation |
|---|---|---|---|
| Gutenberg | list_block_types; test render_blocks | create_block_page (draft) | Portable native blocks; theme influences final appearance |
| Elementor | Active elementor/elementor.php and list_elementor_widgets | elementor_page_create (draft) | Native section/column format; verify container-era page compatibility |
| WPBakery | Active js_composer/js_composer.php | Experimental shortcode draft via create_pages | Must validate visual rendering and edit/re-save |
| Visual Composer Website Builder | Separate plugin; NOT WPBakery | No validated writer | Never treat WPBakery shortcodes as a compatible data format |
| Bricks | Active Bricks theme | No validated writer | Requires version-specific serialization or official API |
| Divi | Active Divi theme or builder plugin | No validated writer | Divi versions differ; no blind meta injection |
| Beaver Builder | Active Beaver Builder | No validated writer | Needs tested API for row/module data |
| Oxygen | Active Oxygen | No validated writer | Private editor storage; avoid direct writes |
| Custom scoped code | WordPress core / child theme | Gutenberg core/html draft | Greater visual control; worse editing experience |

## Decision logic

Compare only physically available builders. Weigh (a) actual support; (b) visual fidelity; (c) editable output; (d) runtime speed; (e) maintenance burden and (f) installed theme/plugin fit. An unsupported builder is unavailable regardless of its numerical attractiveness. For existing pages prefer native editor when verified; for a new portable draft prefer Gutenberg if no better verified option exists.

## Required tools

- Before calling a writer, confirm the connector has signed access and that the site is paired.
- Validate block names in WordPress registry.
- Validate Elementor widget slugs, including button, heading and text-editor.
- Only create new draft pages; never switch theme, overwrite page, or publish automatically.
- If a builder API fails, preserve the old site and report exact blocker.
