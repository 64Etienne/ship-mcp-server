# The official registry and other directories

Checked on 2026-12-22 against the [MCP registry docs](https://modelcontextprotocol.io/registry/about) and the [server.json schema of 2025-12-11](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json). The registry is in preview, so expect changes.

## Contents

- [Publish a remote server](#publish-a-remote-server)
- [Mistakes to avoid](#mistakes-to-avoid)
- [Third-party directories](#third-party-directories)

## Publish a remote server

Start from [server.json](../assets/templates/server.json).

| Field | Rule |
| --- | --- |
| `name` | `com.example/product`. Reverse domain, one slash, 3 to 200 characters |
| `description` | **100 characters at most** |
| `title` | 100 characters at most |
| `version` | A single version, no range. Published versions are immutable |
| `remotes` | `{"type": "streamable-http", "url": "https://..."}` |
| `icons` | https URL, with type and sizes |

Count the description before you publish. A 111-character one was refused with HTTP 422 (observed Dec 2026):

```sh
node -e 'const s=require("./server.json");console.log(s.description.length)'
```

Prove the domain by DNS. You need OpenSSL 3: the LibreSSL that ships with macOS does not work here.

```sh
openssl genpkey -algorithm Ed25519 -out key.pem
PUBLIC_KEY="$(openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "v=MCPv1; k=ed25519; p=${PUBLIC_KEY}"   # TXT record at the apex of example.com
```

When the record is visible:

```sh
PRIVATE_KEY="$(openssl pkey -in key.pem -noout -text | grep -A3 "priv:" | tail -n +2 | tr -d ' :\n')"
mcp-publisher login dns --domain example.com --private-key "${PRIVATE_KEY}"
mcp-publisher publish
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers?search=com.example/product"
```

- Keep `key.pem` out of the repository. Whoever has it can publish under your domain.
- No access to DNS? Serve the same string at `https://example.com/.well-known/mcp-registry-auth`, with status 200 and no redirect ([authentication](https://modelcontextprotocol.io/registry/authentication)).
- The `io.github.user/*` namespace needs only a GitHub sign-in. A domain namespace says more about who you are.
- To publish from CI, see [GitHub Actions](https://modelcontextprotocol.io/registry/github-actions).

## Mistakes to avoid

- **Two copies of `server.json`.** Publishing from a second repository whose copy had no `remotes` would have removed our remote from the latest version. Keep one source, and publish only from there.
- **Prerelease versions.** `1.2.3-1` sorts before `1.2.3`, so it does not become the latest ([versioning](https://modelcontextprotocol.io/registry/versioning)).
- **Package and registry out of step.** If you also ship an npm package, publish the same version in both. The package must carry the registry name in `mcpName`.
- **Thinking that it lists you in Claude.** It does not.
- **Marketing entries.** The [moderation policy](https://modelcontextprotocol.io/registry/moderation-policy) allows removal of spam. One entry per real server.

## Third-party directories

Many sites copy the registry ([aggregators](https://modelcontextprotocol.io/registry/registry-aggregators)). Publish there first, wait a few days, then claim or correct the pages that appeared. This is what we observed in December 2026. Check again before you rely on it:

- One directory created our page within the hour, others took days.
- Copies come from `remotes`. An entry without it is often skipped.
- Health robots get your 401 and can show "unhealthy". Look for a way to give them a test profile, or accept it. Never open the server to please a robot.
- One marketplace refuses remote endpoints in its free form. Link your documentation page there.
- A page that returns 403 or 429 to a script may be fine in a browser. Do not report a listing as gone before you look.
- Links from curated lists are often `nofollow`. They bring readers, not search ranking.
- We found no need to pay for any listing.

Keep one table: directory, URL, date, text used, who can edit. When the name, URL or tool list changes, update every row. Claim "works with X" only after you have tested X.

## Gate

The registry returns your latest version with its `remotes`, and the listing table exists.
