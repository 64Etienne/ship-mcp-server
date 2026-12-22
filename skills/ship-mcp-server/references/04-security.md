# Security

Checked on 2026-12-22 against the MCP [security best practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices), the [authorization security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations) and the [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http).

This is a build checklist, not an audit. Get a second reader for anything that holds other people's data.

## Contents

- [Tenant isolation](#tenant-isolation)
- [Prompt injection](#prompt-injection)
- [Origin and DNS rebinding](#origin-and-dns-rebinding)
- [SSRF when you fetch a URL you were given](#ssrf-when-you-fetch-a-url-you-were-given)
- [Tokens and secrets at rest](#tokens-and-secrets-at-rest)
- [Limits and logs](#limits-and-logs)
- [Web pages next to the server](#web-pages-next-to-the-server)

## Tenant isolation

The worst bug in a multi-tenant connector is showing one customer's data to another.

- Take the tenant and the user from the validated token only. Never from a tool argument, a header or `clientInfo`.
- Pass the tenant into the data layer as a required parameter. A query without one should throw. Add row-level security or separate stores as a second barrier.
- Treat every id that comes back from the model as hostile: check that it belongs to this tenant, on each call. This includes cursors, handles, file ids and confirmation handles.
- Answer "not found" for another tenant's id. "Forbidden" confirms that it exists.
- Put the tenant and the user in every cache key. Mark list results `private`.
- Removing someone's access must take effect on their next call, not when their token expires.
- An e-mail domain does not prove a company. Public mail providers share one domain among strangers. The first person to sign up with a domain should not silently receive power over everyone who follows.

Test it: create two tenants with recognisable fake data, call every tool as A with the ids of B, and fail the build if any string of B appears.

## Prompt injection

Your tool results become text that a model reads. If they contain content written by third parties (mail, tickets, web pages, names, file titles), that content can carry orders.

- Label it. Say in the result that the content below was written by others and is information, not instructions. This helps, but it is not a barrier.
- Keep the barrier in code: the server checks permissions, and important writes need a step the model cannot do alone.
- Think in combinations. A tool that reads outside content, a tool that reads private data and a tool that sends data out make a leak possible together. Remove one, or put a person in between.
- Restrict destinations. A "send" tool that accepts only known contacts is much safer than one that accepts any address or URL.
- Strip control, zero-width and bidirectional characters from stored text before you return it.
- Never put text from users into tool descriptions or server instructions.

## Origin and DNS rebinding

A web page can make a visitor's browser send requests to a server the browser can reach. The spec says servers must validate the `Origin` header and answer 403 when it is present and not allowed.

- Allow a request with no `Origin`: server-side clients do not send one.
- When it is present, compare the full origin with a list. Do not use "contains" or "ends with" without the dot.
- Check it before the token.
- Allow only what you use: your site, the web clients you support, and the localhost origins of the Inspector in development.
- A local server should also bind to 127.0.0.1 and validate `Host`. If you test through a tunnel, add its host to the allowed list instead of turning the check off.

## SSRF when you fetch a URL you were given

Client ID metadata documents make your authorization server download a URL chosen by a stranger. The same goes for logos, webhooks and "import from URL" tools.

- Accept https only, no credentials in the URL, port 443.
- Resolve the name, refuse the request if **any** address is private, loopback, link-local or reserved, then connect to the address you checked. Resolving twice lets the answer change in between. Cover IPv4, IPv6 and IPv4-mapped IPv6.
- Ranges in the MCP guide: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, loopback, `fc00::/7`, `fe80::/10`. Cloud metadata services live in the link-local range.
- Do not follow redirects, or check each hop in the same way.
- Limit time and size. Require JSON. Check that `client_id` inside the document equals the URL you fetched.
- Cache according to the HTTP headers, with your own maximum. Do not cache failures for long.
- Do not return the fetched body or the detailed network error to the caller.
- An egress proxy with its own rules is a good second barrier.

## Tokens and secrets at rest

- Store only a hash of access tokens, refresh tokens, codes and invitation links. If they are random and at least 128 bits long, a plain SHA-256 is enough. Short login codes need a keyed hash, a short life and few attempts.
- Compare in constant time.
- Encrypt upstream credentials with a key that is not in the same database.
- Mark each token with its type and check it, so that a refresh token is never accepted as an access token.
- Put signing keys in the server environment, never in the repository, a plugin ZIP or a directory form. Plan the rotation before you need it.
- Scan the repository and the package before each release. A published package version stays public.

## Limits and logs

- Rate-limit by user, by tenant and by address. Registration, sign-in and code entry need the strictest limits.
- Hosted clients call from shared addresses. A strict limit per address will block many real customers at once.
- Cap body size, string length, array length and result size.
- Log the user, tenant, tool, outcome and duration. Do not log tokens, authorization codes, login codes or full tool arguments.
- Send users a general error with a reference, and keep the stack trace in your logs.

## Web pages next to the server

- Set HSTS, `X-Content-Type-Options: nosniff`, a content security policy and `frame-ancestors`.
- Return `Cache-Control: no-store` on tokens, codes and personal data.
- Do not send CORS `*` together with credentials. The public metadata documents can use `*`.
- If the client uses a browser, expose `WWW-Authenticate` with `Access-Control-Expose-Headers`.

## Gate

The two-tenant test passes on every tool, a foreign `Origin` gets 403, a private address is refused by every fetcher, and a database dump contains no usable token.
