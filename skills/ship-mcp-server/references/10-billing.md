# Selling a connector

Checked on 2026-12-22 where a link is given. The rest is our experience.

## Choose where the money is asked

Sell on your own site. The conversation can explain that a plan is needed, but the purchase belongs on a page where the person is signed in and sees the legal terms.

Directory rules differ. Claude's policy forbids advertising and primarily promotional content ([policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy)). OpenAI forbids selling digital subscriptions in the app, and also prices and upgrade pitches ([guidelines](https://developers.openai.com/plugins/plugin-guidelines)).

## Free, then paid

- Let people reach one useful result before you ask for payment. Someone who cannot sign in, or sees an empty product, will not pay.
- Limit by something people understand: seats, companies, documents. "Tool calls" means nothing to a buyer.
- When the limit is reached, keep existing data readable and exportable. Block new work, not access to what they own.
- Keep the administrator tools working past the limit, or nobody can fix the situation.

## What the tool answers at the limit

A normal result, not an error and not an HTTP 402:

> Exports need the Team plan. Your workspace is on the Free plan. An administrator can see the plans at https://example.com/plans

One sentence, a fact, a link to information. No countdown, no praise. Return it only when the person asked for that feature. Send it as a normal result, because `isError` counts in your error rate.

## Pitfalls

| Pitfall | What to do |
| --- | --- |
| **The checkout button does nothing.** A policy of `form-action 'self'` can block the redirect from your form to a hosted checkout. Browsers differ: Chrome blocks it ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/form-action)). It happened to us, and the server log showed nothing | Add only the checkout origin, for example `form-action 'self' https://checkout.stripe.com`, then test in Chrome, Safari and Firefox |
| **Local tests pass.** Without live keys the page never leaves your site | Walk to the real payment page, in production, with a normal account |
| **Access granted on the return page.** People can open that URL by hand, or close the tab before it loads | Grant access from the payment provider's signed webhook. Verify the signature on the raw body |
| **Webhooks repeat and arrive out of order** | Store event ids, and read the current state of the subscription again before acting |
| **The plan is read from the token.** It stays old until the token expires | Read the plan on the server at each call |
| **The payer is not the tenant.** Someone pays with a personal address | Tie the checkout to the tenant id on your side, not to the e-mail typed at payment |
| **Cancellation is hidden** | Link the billing portal from the product and the documentation |
| **Tax and invoices left for later** | Decide who is the seller of record before the first sale |

## Measure the steps

Count each one: listing viewed, connector added, sign-in finished, first useful call, second day of use, plan page seen, payment page reached, paid. Fix the first step that loses most people. If nobody finishes sign-in, changing the price will not help.

## Gate

You bought your own product in production, saw the access open, cancelled, and saw it close at the right date.
