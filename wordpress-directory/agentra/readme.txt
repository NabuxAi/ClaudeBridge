=== Agentra ===
Contributors: nabuxai
Tags: mcp, artificial intelligence, drafts, content management, editorial workflow
Requires at least: 6.5
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPL-2.0-or-later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Read editable WordPress content and prepare plain-text drafts with an authenticated MCP client.

== Description ==

Agentra exposes a narrow MCP JSON-RPC endpoint for editorial workflows. It works with an MCP client that supports Streamable HTTP JSON responses and WordPress Application Passwords. Every request runs under the authenticated user's normal WordPress capabilities.

The tools read site information, list editable posts and pages, read editable content, create drafts, and update existing drafts. Draft content is treated as plain text. Agentra never publishes posts, edits executable files, installs software, runs shell commands, or proxies arbitrary REST requests. This directory edition is intentionally separate from the self-hosted developer tooling.

Agentra has no telemetry, no automatic external connections, no paid feature locks, and no account requirement beyond WordPress.

Source and build instructions: https://github.com/NabuxAi/wp-agentra

== Installation ==

1. Install and activate Agentra.
2. Open Tools > Agentra to find the MCP endpoint.
3. On your WordPress profile, create a revocable Application Password for a dedicated editorial account.
4. Configure your MCP client with the endpoint and HTTP Basic authentication using that account and its Application Password. Use HTTPS.
5. Start with site_info and tools/list. Review all drafts in the WordPress editor.

== Frequently Asked Questions ==

= Can Agentra publish content or execute PHP? =

No. It only reads content the authenticated user can edit and creates or updates plain-text drafts. Publishing is performed separately in WordPress by an authorized editor.

= Does the plugin send data to an external service? =

No. Agentra initiates no external connections. When you connect a client, that client receives the requested content. Review your client's privacy policy before sharing private content.

= How do I revoke access? =

Revoke the Application Password from the WordPress profile. Deactivate Agentra to disable the endpoint entirely.

== Changelog ==

= 1.0.0 =
* Initial editorial MCP edition.
