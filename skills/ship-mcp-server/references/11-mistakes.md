# Symptom, cause, fix

Real faults from building and publishing our connectors, plus common ones from the official docs. "Observed" means that we saw it ourselves between October and December 2026.

## Connecting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "No response from URL", but it works on your machine | Port other than 443, private or IPv6-only address, or a firewall | Public A record, port 443, allow the provider's range. Test with `curl -i` from outside |
| No sign-in window opens | The server answers 200 or 403 without a token | Answer 401 with `WWW-Authenticate: Bearer resource_metadata="..."` |
| "Please sign in" appears as text | The tool returned it inside a 200 | Send the 401 before the SDK handles the call |
| Sign-in fails straight away | `resource` or `issuer` differs by a path or a slash | Compare the strings exactly. Run the check script |
| The client refuses before the browser opens | `S256` is not advertised | Add `code_challenge_methods_supported: ["S256"]` |
| A fix changes nothing | Discovery documents are cached for minutes | Wait five minutes, then connect again |
| `invalid_client` at the token endpoint | The client uses another authentication method (observed) | Accept `none`, `client_secret_post` and `client_secret_basic` |
| The token endpoint sees an empty body | It parses only JSON | Accept form encoding |
| People sign in again each hour | No refresh token, or `offline_access` not advertised (observed) | Issue refresh tokens and advertise the scope |
| Random sign-outs | The reply to a refresh was lost and the retry looked like a replay | Allow a short grace period on the previous token |
| Works in the Inspector, fails in a web client | `Origin` list too strict, or the header is not exposed | Add the client's origin. Expose `WWW-Authenticate` |
| Employees see "needs admin approval" | Their company blocks user consent for those permissions | Provide an administrator consent link and a message to forward |
| A member of a Team workspace cannot add it | Only an Owner can | Write a separate instruction for Owners |

## Tools

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| A new tool does not appear | The client kept the old list (observed) | Check with the Inspector, then disconnect and reconnect |
| "Missing title annotation" | The title is only at the top level (observed) | Set `annotations.title` too |
| Each call asks for confirmation | Hints missing, so the worst case applies | Set all the hints explicitly |
| The model says that it got nothing | The content is only in `content` or only in `structuredContent` (observed) | Fill both |
| The model calls the wrong tool | Two descriptions overlap | Merge the tools, or say when each one does not apply |
| The error rate rises with no fault | Ordinary refusals are returned as `isError` (observed) | Return a normal result |
| A duplicate record after a timeout | The write succeeded and the client retried | Idempotency key |

## Directories

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "No logo, or only a placeholder" | Letter favicon on the main domain (observed) | Real logo everywhere, then wait for caches |
| The form lost its text | The draft lived in the browser tab (observed) | Write in files, then paste |
| Approved, but nobody finds it | Nobody selected Publish (observed) | Publish, then check the public link |
| Edits are not reviewed | Saved, but not submitted again (observed) | Refresh the reviewers' copy and submit |
| Appeal no longer offered | The listing was edited first (observed) | Decide on the appeal before you edit |
| Plugin refused for a credential | A secret is read from the environment (observed) | `userConfig` with `sensitive: true` |
| Registry answers 422 | Description over 100 characters (observed) | Count it in CI |
| The remote disappears from the registry entry | Published from a copy without `remotes` | One source for `server.json` |
| Old name still visible for weeks | Directories copy, they do not follow (observed) | Keep a table of listings and edit each one |

## People and money

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Sign-ups stop at the code | The mail is in junk (observed) | Plain message, real mailbox tests, a "check junk" hint |
| The checkout button does nothing | `form-action` blocks the redirect (observed) | Allow the checkout origin |
| Paid, but still locked | Access depends on the return page or an old token | Webhook, and read the plan at each call |
| Good traffic, no sale | The loss may be before anyone sees the price | Measure each step, fix the first big loss |
| The plugin update is refused | `author` changed since the live version (observed) | Restore it, raise `version`, push again |
| All tests pass, users get stuck | Nobody did a full session in the real client (observed) | [09-testing.md](09-testing.md), section 7 |
| Months lost waiting | Domain, logo and verification started last (observed) | Do [01-day-one.md](01-day-one.md) first |
