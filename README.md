# Ship an MCP server

A skill for Claude, and any agent that reads `SKILL.md`, that takes a remote MCP server from idea to paying users: design, sign-in, security, testing, directories and billing.

Writing the server is often the short part. What delays a launch is the rest: a domain nobody proved, a logo taken for a placeholder, an `issuer` with one slash too many, a login code in the junk folder, a checkout button that a security header blocks. We hit those while publishing our own connectors. This skill puts them in order, so you meet them early.

## What you get

- **A workflow with gates.** Seven steps, each with a test to pass before the next.
- **Eleven short references.** Day one, authentication, tools and consent, security, login e-mail, the Claude directory, ChatGPT, the MCP registry, testing, billing, and a table of symptoms with cause and fix.
- **Templates.** `server.json`, the two OAuth discovery documents, a privacy policy outline, reviewer notes, a submission checklist.
- **A check script.** No dependencies. It tests the public side of any remote MCP server and tells you what to fix.
- **Sources.** Rules link to the official page, with the date we checked. What we only observed is marked as such.

## Try the script alone

It needs Node 18 or later.

```sh
node skills/ship-mcp-server/scripts/check-mcp.mjs https://mcp.example.com/mcp
```

It checks HTTPS and DNS, the 401 and its `WWW-Authenticate` header, protected resource metadata, authorization server metadata, PKCE S256, client registration, the `Origin` check and the site icon. It sends only unauthenticated requests, registers nothing and calls no tool. Add `--json` for machine-readable output. The exit code is 1 when a check fails.

## Install

**Claude Code**, version 2.1.275 or later:

```
/plugin install ship-mcp-server --marketplace 64Etienne/ship-mcp-server
```

With an older version:

```
/plugin marketplace add 64Etienne/ship-mcp-server
/plugin install ship-mcp-server@ship-mcp-server
```

**By hand**, for Claude Code:

```sh
git clone https://github.com/64Etienne/ship-mcp-server.git
mkdir -p ~/.claude/skills
cp -r ship-mcp-server/skills/ship-mcp-server ~/.claude/skills/
```

For another agent, copy the same folder to the place where it looks for skills.

**Claude on the web**: make a ZIP with the skill folder at its top level, then upload it in the Skills settings.

```sh
cd ship-mcp-server/skills && zip -r ship-mcp-server.zip ship-mcp-server/
```

## Use

Ask in your own words:

- "I want to turn my invoicing API into a Claude connector. Where do I start?"
- "Claude says it can't connect to my server. Here is the URL."
- "Review my tool list before I submit it to the directory."
- "My listing came back with changes requested. What now?"

## Limits

- Rules were checked on 2026-12-22. Directories change them often, so read the linked page before you submit.
- It does not replace a security audit or legal advice.
- It covers remote servers. Local stdio servers are mentioned only in passing.
- Following it does not guarantee approval by any directory.

The skill has no server and collects nothing. The script talks only to the server you name and the addresses that its metadata points to. It refuses private and reserved addresses, unless you test a local server.

## Contributing

Corrections are welcome, above all when an official rule has changed. Include the link and the date you read it.

## Who made this

Built by the makers of [Firmlore](https://firmlore.tech), a company memory for AI assistants.

This project is independent. It is not affiliated with or endorsed by Anthropic, OpenAI or the Model Context Protocol project.

## License

MIT, see [LICENSE](LICENSE). It covers the files in this repository. The Firmlore name and logo are not covered by it.
