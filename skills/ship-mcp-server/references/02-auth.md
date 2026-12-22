# Authentication

Checked against the MCP specification 2026-07-28 and the Claude and OpenAI docs on 2026-12-22. Use a maintained OAuth library or identity provider if you can. If you write your own, this page is the list to test against.

## Contents

- [Which protocol version](#which-protocol-version)
- [The discovery chain](#the-discovery-chain)
- [Client registration](#client-registration)
- [Tokens](#tokens)
- [The consent page](#the-consent-page)
- [Client differences](#client-differences)
- [Tools that work without an account](#tools-that-work-without-an-account)

## Which protocol version

Revision 2026-07-28 removed the `initialize` handshake, sessions and the GET stream. Servers implement `server/discover`, and each request carries its own version and capabilities ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)).

Support both eras for now. On the date above, Claude's docs said its client follows the 2025-03-26, 2025-06-18 and 2025-11-25 authorization specs ([build](https://claude.com/docs/connectors/building/index)), and the MCP Inspector CLI still used the legacy era by default ([protocol eras](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/protocol-eras)). A current SDK does most of this. Keep the server stateless in both.

## The discovery chain

1. A request without a valid token gets **401**, not 200 and not 403:

   ```http
   HTTP/1.1 401 Unauthorized
   WWW-Authenticate: Bearer resource_metadata="https://mcp.example.com/.well-known/oauth-protected-resource/mcp", scope="records:read"
   ```

2. The client reads the protected resource metadata (RFC 9728). Serve it at the path-based URL above and at the root `/.well-known/oauth-protected-resource`.
   - `resource` must equal the URL people paste, path included. A trailing slash is a different string.
   - Claude uses only the first entry of `authorization_servers`.
   - Do not list `offline_access` here.
3. The client reads the authorization server metadata (RFC 8414 or OpenID discovery).
   - `issuer` must be identical to the string in `authorization_servers`.
   - `code_challenge_methods_supported` must include `S256`. Clients must refuse to continue if the field is absent.
4. The client registers or presents its metadata document, then opens the browser, then exchanges the code.

Templates: [protected-resource.json](../assets/templates/protected-resource.json) and [authorization-server.json](../assets/templates/authorization-server.json).

If you host several products on one domain, give each its own path and its own resource metadata document.

Claude caches discovery documents for about five minutes, for all users of the same URL ([lazy authentication](https://claude.com/docs/connectors/building/lazy-authentication)). Wait before you conclude that a fix failed.

## Client registration

| Method | Status in the spec | What to do |
| --- | --- | --- |
| Client ID metadata documents (CIMD) | Recommended | Set `client_id_metadata_document_supported: true` and include `"none"` in `token_endpoint_auth_methods_supported`. Claude normally needs both to choose CIMD |
| Dynamic client registration (DCR) | Deprecated, still used | Keep it as a fallback while clients depend on it |
| Pre-registered client | Allowed | Fine for one known partner, painful for a public product |

Sources: [client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration), [Claude authentication](https://claude.com/docs/connectors/building/authentication).

DCR creates a client on each fresh connection, so the table grows. Rate-limit the endpoint, cap the field sizes, and expire clients that never finish a sign-in. Do not delete clients that hold a live refresh token: people would be signed out with no explanation.

With CIMD you fetch a URL chosen by a stranger. Read the SSRF section of [04-security.md](04-security.md) first.

Accept `none`, `client_secret_post` and `client_secret_basic` at the token endpoint. Clients vary: one of our connectors received `client_secret_post` from a hosted client that we expected to be public (observed Nov 2026).

## Tokens

| Rule | Detail |
| --- | --- |
| Audience | Read the `resource` parameter (RFC 8707), bind the token to it and reject any other audience. This is a MUST |
| No passthrough | Never forward the MCP token to another API. Hold separate credentials for upstream services |
| Location | `Authorization` header only. Never in the query string |
| Codes | One use, a few minutes, bound to client, redirect URI, resource and PKCE challenge. If a code is replayed, revoke what it issued |
| Refresh | Rotate for public clients. Return the new refresh token in the same response. If an old one is replayed, revoke the family |
| Lost responses | Networks drop replies. A short grace period on the previous refresh token avoids signing people out for a timeout |
| Dead refresh token | Answer `invalid_grant`. Any other code confuses clients |
| Missing scope | 403 with `error="insufficient_scope"`, the scope and `resource_metadata` |
| Request format | The token endpoint takes `application/x-www-form-urlencoded`. The registration endpoint takes JSON |
| Time | Claude allows 10 seconds for discovery, registration and token, and 30 seconds for refresh. A cold start can use all of it |

Return `iss` in the authorization response and advertise `authorization_response_iss_parameter_supported: true` (RFC 9207).

Advertise `offline_access` in the authorization server metadata if you issue refresh tokens on that scope. ChatGPT did not get a refresh token from one of our connectors until we did (observed Nov 2026).

## The consent page

- Show who is asking, the hostname of the redirect URI, and what the client will be able to do. The spec requires the hostname.
- Add a warning when every redirect URI is on localhost: any local program can claim that address.
- Client names are text from a stranger. Escape them, strip control characters and cap the length.
- Match redirect URIs exactly. The one exception is the port of a loopback address.
- Until the client and redirect URI are validated, show errors on your own page. Never redirect to an unchecked address.
- Set `frame-ancestors 'none'`, protect the form against CSRF and require a click for each new client, even if the person already has a session.

## Client differences

| Client | Redirect URI |
| --- | --- |
| Claude on web, desktop and mobile | `https://claude.ai/api/mcp/auth_callback` |
| Claude Code | `http://localhost/callback` and `http://127.0.0.1/callback`, any port |
| ChatGPT | Copy the one shown for your plugin. A stable one, `https://chatgpt.com/connector_platform_oauth_redirect`, applies to servers that advertise `iss` |

Sources: [Claude](https://claude.com/docs/connectors/building/authentication), [OpenAI](https://developers.openai.com/plugins/build/auth).

Claude does not support `client_credentials`. Do not use `clientInfo` to grant access: anyone can type any name.

A firewall in front of the server can block the provider's servers while your own tests pass. Allow the [published Anthropic egress range](https://platform.claude.com/docs/en/api/ip-addresses) and check the challenge pages of your CDN.

## Tools that work without an account

You can let people connect, list tools and use public tools, and ask for sign-in only when a protected tool is called. Claude starts sign-in only on an HTTP 401 with the header. A 200 response containing "please sign in" does nothing ([lazy authentication](https://claude.com/docs/connectors/building/lazy-authentication)). The check must therefore run before the SDK handles the call.

ChatGPT also supports per-tool `securitySchemes`, with the challenge returned in `_meta["mcp/www_authenticate"]` ([auth](https://developers.openai.com/plugins/build/auth)).

## Gate

`node scripts/check-mcp.mjs <url>` reports no failure, a real client signs in, a token for another audience is refused, and a refresh works after the access token expires.
