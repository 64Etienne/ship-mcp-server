# Day one: things that wait on other people

Start these before you write the server. Each one can wait on DNS, a human reviewer or an administrator, so each one can block a finished product.

Rules checked on 2026-12-22 carry a link. Items marked "observed" come from publishing our own connectors between October and December 2026.

## Contents

- [Decisions that are hard to undo](#decisions-that-are-hard-to-undo)
- [Domain and organisation](#domain-and-organisation)
- [Logo](#logo)
- [Public pages](#public-pages)
- [If you read from another company's API](#if-you-read-from-another-companys-api)

## Decisions that are hard to undo

| Decide | Why it is hard to undo |
| --- | --- |
| The name people see | It spreads to the site, the registry, README files and every directory. We renamed one of our connectors and had to fix each place by hand (observed Nov 2026). |
| The server URL | It is the OAuth `resource`, the token audience and the identity in directories. In the OpenAI portal the origin of a published plugin cannot change ([submission](https://developers.openai.com/plugins/deploy/submission)). |
| The directory slug | Permanent once published in the Claude directory ([submission](https://claude.com/docs/connectors/building/submission)). |
| The registry name | `com.example/product` is tied to a domain you must prove. |
| Remote or local | A remote server is the recommended kind for a Claude listing ([build](https://claude.com/docs/connectors/building/index)). We first shipped one product as local only, and lost about a month (observed 2026). |

Name the product after the task people search for, not after an internal code name. Avoid "MCP" and "Plugin" in the name: OpenAI asks for names without them ([guidelines](https://developers.openai.com/plugins/plugin-guidelines)).

You do not need to open-source a paid engine to be listed. A remote connector needs a URL and public pages, not a public repository.

## Domain and organisation

1. Buy the domain. Put the site on the apex and decide the server URL, for example `https://example.com/mcp` or `https://mcp.example.com/mcp`.
2. **Claude developer portal** (`https://claude.ai/directory/manage`). You need a paid Claude plan. On Team and Enterprise you need to be an Owner or hold the Directory permission.
3. Prove the domain: Help and appeals, Ownership proof, Prove a domain. The portal gives a TXT record for the apex. Leave it in place. The value expired after about 30 days when unused (observed Dec 2026).
4. Then use **Request verified** in Help and appeals. This is a status for your organisation, it needs a proven domain and a paid plan, and a person decides ([publish](https://claude.com/docs/directory/publish)). It is not the "Verified" label on a connector listing, which you cannot apply for.
   - Replace any prefilled legal name with the exact registered name.
   - A request by e-mail got no reply for us. The button did. Replies appear on the case page only (observed Dec 2026).
   - Without this status, a plugin of ours with a local server and script files was refused, and waited about two months (observed Dec 2026).
5. **MCP registry**: create the Ed25519 key and publish its TXT record now. See [08-registry-and-directories.md](08-registry-and-directories.md).
6. **OpenAI**: verify your identity, as a person or a business, before the day you submit. See [07-chatgpt.md](07-chatgpt.md).

Allow up to 48 hours for DNS. Several TXT records can live on the same name, so add records and never replace the existing ones.

## Logo

- Serve the real logo as the favicon of the main domain and of the server's domain. A letter in a coloured square was treated as a placeholder and our listing came back with changes requested (observed Dec 2026).
- Keep a square PNG at a stable https URL ending in `.png`, at least 256 px. Prepare a 512 px or larger version for plugins.
- Third-party favicon caches are slow. Change the icon weeks before you submit, not the same day.

## Public pages

Every directory asks for these. Put them online first, readable without signing in or running JavaScript.

| Page | Must contain |
| --- | --- |
| Documentation | What it does, how to add it, at least three working example prompts, tool list, troubleshooting, data handling, contact |
| Privacy policy | Data categories, purposes, recipients, retention, user controls. Use [the outline](../assets/templates/privacy-outline.md) |
| Support | A contact that a person reads |
| Terms | Needed if you charge. Name the exact legal entity |

## If you read from another company's API

- Ask what an ordinary employee can authorise alone. In Microsoft Entra, the default user consent policy for new tenants blocks employees from consenting to Graph permissions such as `Mail.Read`, `Files.Read.All` and `Sites.Read.All` ([Microsoft](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies)). Plan an administrator consent path, and write the message the employee can forward.
- Check that the API's terms allow your use. The Claude directory wants connectors to your own first-party API or a legitimate proxy, on a matching domain ([review criteria](https://claude.com/docs/connectors/building/review-criteria)).
- Apply for the provider's own app review early.

## Gate

Do not move on until: the domain is proven or the proof is in progress, the logo is live, the three pages exist, and the final server URL is written down.
