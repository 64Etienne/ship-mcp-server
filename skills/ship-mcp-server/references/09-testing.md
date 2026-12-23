# Testing

Checked on 2026-12-22 against [Claude's testing page](https://claude.com/docs/connectors/building/testing), [troubleshooting](https://claude.com/docs/connectors/building/troubleshooting) and the [Inspector CLI](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/cli).

Test in this order. Each layer hides the faults of the next.

## 1. Public surface

```sh
node scripts/check-mcp.mjs https://mcp.example.com/mcp
curl -i https://mcp.example.com/mcp
```

Run them from a network that is not yours. For `curl`, 401 or 405 shows that the server is reachable. A timeout, a 502 or an HTML page shows a proxy or firewall problem. Claude needs public IPv4 on port 443: a server on another port behind a tunnel failed for us with "no response" (observed 2026).

## 2. Protocol

```sh
npx @modelcontextprotocol/inspector --cli https://mcp.example.com/mcp \
  --transport http --method tools/list --strict
npx @modelcontextprotocol/inspector --cli https://mcp.example.com/mcp \
  --transport http --method tools/call --tool-name search_invoices --tool-arg status=open
```

Run each once with `--protocol-era legacy` and once with `--protocol-era modern`. Legacy was the default on the date above.

Call each tool with good input, missing input, wrong types, an unknown id, an id from another tenant and a very long string.

## 3. Automated tests to keep

- 401 with the header, no token accepted in the query string.
- Token for another audience, expired, altered, or a refresh token used as an access token: all refused.
- Authorization code used twice, refresh token used twice.
- Redirect URI with one extra character: refused, with no redirect.
- Foreign `Origin`: 403. No `Origin`: accepted.
- The two-tenant test from [04-security.md](04-security.md).
- Each tool has a title and three explicit hints, a name of 64 characters or fewer, and unique names.
- `server.json` description of 100 characters or fewer.

## 4. Real clients

Do the full path in each client that you name on your site: add, sign in, read, write, refuse a write, disconnect, reconnect.

| Client | Look at |
| --- | --- |
| Claude on the web | Sign-in, permission prompts, result size |
| Claude on a phone | The consent page on a small screen, the e-mail code when switching apps |
| Claude Code | Loopback redirect on a random port |
| ChatGPT | Refresh token, `structuredContent` |
| A Team or Enterprise workspace | An Owner adds, a member connects |

Then wait. Come back after the access token has expired and call a tool. Many sign-in faults appear only then.

## 5. Cached tool lists

You deploy a new tool and the client does not show it. Before you search for a bug:

1. Ask the server directly with the Inspector. If the tool is missing there, it is your deployment.
2. Start a new conversation.
3. Disconnect and reconnect the connector. This is what worked for us (observed 2026).
4. In a directory form, reconnect and select the tools again.

Design for it: people will keep calling with the old schema for a while. Add optional parameters, do not rename or remove, and answer a call to a retired tool with a sentence that names its replacement.

## 6. Does the model use it well?

Write ten requests in the words of your users, without the product name. Add five where your tools should stay out. Run them in a fresh conversation. Record which tool was called, with what input, and whether the answer was right. When it goes wrong, fix the description or the result before you add a tool.

## 7. One full working session in the real client

Do this for every server and after every change of a tool. Green tests and the Inspector did not show the problems below; twenty minutes in Claude did (observed Dec 2026).

1. Open the public listing, not a development link. Press Connect and create an account from zero, like a stranger.
2. Remove or switch off older connectors with a similar name first. With two of them on the same account, Claude picked the old one and our test proved nothing.
3. Do a day of work in plain words: save something, change it, use it in a **new** conversation, ask for the main result.
4. After each step, check who can see what was saved. Our rule was saved, but hidden from the team that needed it.
5. Leave out one fact that people often do not have. Our tool refused to save a customer file without a contact address: make such fields optional and ask later.
6. Ask for the obvious next request ("let everyone in Sales see it"). If no tool can do it, the model will try another tool and may damage the data.

Fix, deploy, and run the same session again. Delete what the test left behind.

## Reading errors

- Claude shows a reference that starts with `ofid_` for some failures. Keep it: it helps when you report the problem.
- "Connected, but no tools" usually means that `tools/list` failed after sign-in. Look at your server log for that second.
- "Works in the Inspector, not in Claude" usually means one of: a firewall in front of the server, `resource` not equal to the URL, `issuer` mismatch, or a slow cold start.

## Gate

A person who has never seen the product adds it, signs in and gets a useful answer in their own account, without help.
