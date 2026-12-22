# Sign-in, login codes and e-mail

A connector is lost if the login code never arrives. The person sees an empty inbox and leaves.

## Prefer a provider sign-in

If your users have Microsoft 365 or Google Workspace, offer that first. It needs no e-mail. Keep a code by e-mail for everyone else.

Remember that employees may be unable to approve your app alone. See [01-day-one.md](01-day-one.md).

## Rules for codes

- 6 to 8 digits, 10 minutes, one use, a handful of attempts, then a new code.
- Store a keyed hash. Bind the code to the browser session that asked for it.
- Limit requests by address, by domain and by IP.
- Give the same answer whether or not the account exists.
- Prefer codes to magic links. Mail scanners open links, and links open in a different browser from the one where the OAuth flow is waiting.
- Keep the OAuth request alive while the person looks for the code. Ten minutes is a sensible minimum.
- Write "Check your junk folder" next to the field, with the sender's address and a "Send again" button.

## Getting into the inbox

In December 2026 we made 31 real sends to our own mailboxes, with several variants. The two clearest groups:

| Message | Outlook result |
| --- | --- |
| Styled HTML: colours, button, tables | 6 of 7 in junk |
| Plain text or bare HTML | 10 of 10 in the inbox |

This is a small test from one sender. Your result depends on your domain's reputation with each mail provider. Use the method more than the numbers:

1. Authenticate the domain: SPF, DKIM and DMARC, all passing and aligned.
2. Send from a subdomain used only for this, so that marketing mail cannot damage it.
3. Write like a person: a clear subject, two sentences, the code, who you are. No image, no tracking pixel, no shortened link.
4. Test in real Outlook and Gmail mailboxes that have never received your mail. Provider dashboards say "delivered" for the junk folder too.
5. Change one thing at a time. Record the date, the variant, the mailbox and the folder.
6. Repeat before each launch. A new domain with no history is the hardest case, so start sending weeks ahead.

## A demo account for reviewers

Reviewers cannot read your users' mailboxes, and OpenAI refuses accounts that need MFA, a code by e-mail or SMS, or a magic link ([submission](https://developers.openai.com/plugins/deploy/submission)).

- Create a separate demo tenant with fictional data, clearly marked as such.
- Give the account a sign-in that needs no mailbox. Limit that path to this one account, on the server.
- Keep its secret in the server environment. Never put it in the repository, a public page or the Claude portal.
- Prove by test that the account sees nothing outside its tenant.
- Turn off real side effects: mail, payments, filings.
- Write a script that resets the data, and run it before each review.
- Change the secret when the review ends.

## Gate

A person outside your company, on their own Outlook or Gmail account, signs in on the first attempt while you watch without helping.
