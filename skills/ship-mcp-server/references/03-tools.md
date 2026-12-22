# Tool design

Checked against the MCP specification 2026-07-28 and the Claude and OpenAI docs on 2026-12-22.

## Contents

- [Choose the tools](#choose-the-tools)
- [Names and descriptions](#names-and-descriptions)
- [Annotations](#annotations)
- [Results and errors](#results-and-errors)
- [Consent before writes](#consent-before-writes)
- [Things never to ask for](#things-never-to-ask-for)

## Choose the tools

- One tool per user intention, not one per API endpoint. "Find the customer and their open orders" beats three lookups that the model must chain.
- Separate reading from writing. Claude's review does not accept a catch-all tool with a `method` parameter that can do both ([review criteria](https://claude.com/docs/connectors/building/review-criteria)).
- Avoid free-form query tools. If you need one, the description must name or link the target API documentation.
- The tool list may depend on what the person is authorised to do. It must not depend on the connection. Return it in a stable order so that prompts stay cacheable.
- Put the order of work in the server's `instructions` field, not in tool descriptions.
- Some kinds of product are not accepted in the Claude directory, such as money transfers and AI generation of images, video or audio. Read the criteria before you build.

## Names and descriptions

- At most 64 characters for Claude, although the spec allows 128. Use `verb_noun`, such as `search_invoices`.
- Say what the tool does, what it returns, and when it does not apply. Two or three sentences.
- Describe. Do not instruct. These get a listing refused: orders about the model's behaviour, mentions of other tools to call or avoid, pointers to outside instructions, hidden text, promotion.
- For a write tool that accepts free text, say where the text goes. A review flagged ours for not naming a target API until the description said that the text is saved in our own service and that no external API is called (observed Dec 2026).
- Describe each parameter, with its format and an example. Prefer enums to free text. Validate on the server anyway.

```json
{
  "name": "search_invoices",
  "title": "Search invoices",
  "description": "Finds invoices in the signed-in user's Example account by customer, status or date. Returns up to 20 results with number, amount, status and link. Does not read drafts.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "customer": { "type": "string", "description": "Name or part of a name, e.g. \"Northwind\"" },
      "status": { "type": "string", "enum": ["open", "paid", "late"] },
      "since": { "type": "string", "description": "YYYY-MM-DD. Default: 90 days ago" }
    },
    "additionalProperties": false
  },
  "annotations": {
    "title": "Search invoices",
    "readOnlyHint": true,
    "destructiveHint": false,
    "openWorldHint": false
  }
}
```

## Annotations

Set every hint explicitly on every tool. The defaults assume the worst: `readOnlyHint` false, `destructiveHint` **true**, `idempotentHint` false, `openWorldHint` **true** ([schema](https://modelcontextprotocol.io/specification/2026-07-28/schema)).

| Hint | True when |
| --- | --- |
| `readOnlyHint` | Nothing changes, including "last seen" markers the user would notice |
| `destructiveHint` | It can delete or overwrite something. Creating a new item is not destructive |
| `idempotentHint` | Calling twice with the same input changes nothing more |
| `openWorldHint` | It touches things outside your own system, such as sending mail or searching the web |

- Claude's review requires a title and the applicable read-only or destructive hint on each tool.
- OpenAI wants explicit booleans for `readOnlyHint`, `destructiveHint` and `openWorldHint` ([guidelines](https://developers.openai.com/plugins/plugin-guidelines)).
- Put the title in both places: `title` and `annotations.title`. The Claude portal reported a missing title when only the first was set (observed Dec 2026).
- Hints are not a security control. Clients must treat them as untrusted, and your server must check permissions itself.
- "Read only" in the listing form must agree with the annotations.

## Results and errors

- If you return `structuredContent`, also put the same content in a text block, and the reverse. Some clients show the model only one of the two (observed Nov 2026).
- Keep results small. Hosted Claude accepts about 150,000 characters per result and 240 seconds per call, and Claude Code 25,000 tokens by default ([limits](https://claude.com/docs/connectors/building/index)). Paginate, return ids and links, and say how many items were left out.
- Leave out internal ids, trace ids and session ids. OpenAI's guidelines exclude them, and the model does not need them.
- Return an `isError: true` result with a sentence that says what to do next: "No project named X. Projects you can see: A, B." An HTTP 500 tells the model nothing.
- An ordinary refusal is not an error. "Your plan does not include exports" or "no result" should be a normal result: `isError` counts in the error rate shown for your Claude listing.
- On 2026-07-28, list results need `ttlMs` and `cacheScope`. Use `private` when the list depends on the person ([caching](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)).

## Consent before writes

Clients ask for permission in different ways, and some people allow everything. Do not count on the client for actions that matter.

1. **Preview, then commit.** The first call returns what would happen and changes nothing. The second call carries `confirm: true` or, better, a short-lived handle that is bound to the user and to the exact content shown.
2. **Name the effect.** "This will e-mail 14 people", with the list, not "Proceed?".
3. **Check permission again at commit.** Time has passed and the handle came back through the model.
4. **Make retries safe.** Networks fail after the write. Accept an idempotency key or detect duplicates.
5. **Leave a trace and an undo** when you can. Say in the result what changed and how to reverse it.
6. **Put irreversible acts on your own site.** Payment, deletion of an account and legal filings belong behind a link, with the person signed in.

A `confirm` flag shows intent only if the model really asked. The model fills it in, and injected text can make it do so. For high-risk actions, use a page on your site.

## Things never to ask for

Do not take passwords, one-time codes, card data, government identifiers or health records as tool parameters. Link accounts on your site, through OAuth or a one-time link. OpenAI's rules exclude these categories ([security and privacy](https://developers.openai.com/plugins/guides/security-privacy)), and a conversation is a bad place for them everywhere.

## Gate

Read the tool list aloud as if you were a stranger. For each tool: is the effect clear, are the hints true, does a wrong call return something useful?
