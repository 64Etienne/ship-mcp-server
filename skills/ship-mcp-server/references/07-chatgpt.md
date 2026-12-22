# ChatGPT and Codex

Checked on 2026-12-22 against OpenAI's [submission guide](https://developers.openai.com/plugins/deploy/submission), [plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines), [authentication](https://developers.openai.com/plugins/build/auth) and [security and privacy](https://developers.openai.com/plugins/guides/security-privacy). There is also a guide for [submitting a Claude plugin](https://developers.openai.com/plugins/guides/submit-claude-plugin).

The same server can serve Claude and ChatGPT. The package, the review and the commercial rules differ.

## How it works

- You upload a plugin ZIP at `https://platform.openai.com/plugins`. ChatGPT and Codex share the directory.
- You need a verified identity (individual or business) and the right to manage apps in the project. Projects with EU data residency cannot submit plugins with an MCP server, so use a global project.
- One MCP server is connected per plugin. Its origin cannot change later.
- One version is in review at a time. After approval you still have to select **Publish**.

## Package

- The MCP configuration holds the server URL and the authentication type: none, OAuth or mixed, with the client mode (provided, DCR or CIMD). Copy the current shape from the submission guide.
- API keys, fixed bearer tokens and static headers are not accepted. No secret in the ZIP.
- Icons, including the primary logo, are files inside the package.
- Names must not contain "MCP" or "Plugin".

## Prove the domain

The portal gives a token. Serve exactly that text, as plain text, at the URL it shows: `/.well-known/openai-apps-challenge` on the server's host or an allowed parent. Answer 200 without a redirect or sign-in, and leave it in place.

## Review material

- Five positive test cases and three negative ones. A negative case is a request where your tools should not be used.
- A video walkthrough and release notes.
- A reviewer account that works with no MFA, no code by e-mail or SMS, no magic link and no private network. See [05-email-and-login.md](05-email-and-login.md).
- Explicit booleans for `readOnlyHint`, `destructiveHint` and `openWorldHint` on each tool.
- A privacy policy that lists data categories, purposes, recipients, retention and controls.

## Selling

These rules are much stricter than on your own site:

- No prices, trials or promotions in descriptions.
- Selling inside the app is for physical goods only. No digital subscriptions, no plan table, no upgrade pitch.
- You may say that a feature needs a plan and link to an information page. Do not link to a checkout.

If the server is shared with Claude, write the "needs a plan" answer to meet the stricter rule and use it everywhere.

## Technical differences

- `resource` is sent in the OAuth requests. Bind the token to it.
- CIMD is used first if you advertise it. DCR still works. Keep the client that was registered for your plugin valid.
- Advertise `offline_access`. One of our connectors got no refresh token until we did (observed Nov 2026).
- Put important content in both `content` and `structuredContent`.
- Tools are scanned every day. A new or changed tool goes live after automated checks, so keep the old input schema working in the meantime.

## Gate

The eight test cases pass in ChatGPT with the reviewer account, in a fresh browser profile, on the day you submit.
