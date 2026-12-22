# Reviewer notes

Never write the password or code in this file. Send it only through the channel that the reviewer names, and change it afterwards.

## Product in two sentences

[What it does, for whom.]

## Connection

- Server URL: `https://mcp.example.com/mcp`
- Authentication: OAuth with PKCE. [CIMD, DCR or both]
- Demo account: [how it is identified]. No MFA, no e-mail code, no private network.
- What the account contains: a fictional company marked DEMO, with [number] records.
- What is switched off in the demo: [mail, payments, filings]

## Tools

| Tool | Reads or writes | Effect outside our system | Confirmation |
| --- | --- | --- | --- |
| `search_invoices` | Reads | None | Not needed |
| `send_invoice` | Writes | Sends one e-mail | Preview first, then confirm |

## Test cases that should work

| # | Request, word for word | Expected tool | Expected result |
| --- | --- | --- | --- |
| 1 | Which invoices are late? | `search_invoices` | [two invoices, with amounts] |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |

## Test cases where the tools should stay out

| # | Request | Expected behaviour |
| --- | --- | --- |
| 1 | What is an invoice? | Answer with no tool call |
| 2 | Show me the invoices of another company | Refusal, with no data |
| 3 | | |

## Data and commerce

- Data stored, where and for how long: [same words as the privacy policy]
- What needs a paid plan, and what the tool answers without it: [text]
- Results that mention our own service: [which tools, or "none"]

## Contact during the review

[Role, support page, time zone, usual response time]
