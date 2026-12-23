# Claude directory

Checked on 2026-12-22 against [submission](https://claude.com/docs/connectors/building/submission), [review criteria](https://claude.com/docs/connectors/building/review-criteria), [publish](https://claude.com/docs/directory/publish), [status](https://claude.com/docs/directory/submission-status), [managing a listing](https://claude.com/docs/connectors/building/managing-your-listing) and the [directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy). These pages change often. Read them again on the day you submit.

## Contents

- [You may not need a listing yet](#you-may-not-need-a-listing-yet)
- [What you can submit](#what-you-can-submit)
- [Prepare](#prepare)
- [Submit](#submit)
- [After approval](#after-approval)
- [When changes are requested](#when-changes-are-requested)
- [The plugin](#the-plugin)

## You may not need a listing yet

Anyone can add your server by URL as a custom connector, with no review. On Team and Enterprise plans an Owner adds it for the organisation, and members then connect. This link opens the dialog already filled in:

```
https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=NAME&connectorUrl=URL_ENCODED_SERVER_URL
```

Use it for your first users. Submit once the sign-in and the tools are stable.

## What you can submit

- A **connector**: your remote server, by URL.
- A **plugin**: a repository folder with a manifest, a `.mcp.json` that points at the same URL, and skills that teach the workflow. It is worth submitting both.
- Skills alone are not a submission type. MCPB desktop extensions are no longer accepted as new submissions.

New connectors are scanned automatically and approved as **Community** by default. Anthropic may move a listing to **Verified** review. There is no application for that label.

## Prepare

The form lived in one browser tab and lost our text (observed Dec 2026). Write everything in files first, with [the checklist](../assets/templates/submission-checklist.md) and [the reviewer notes](../assets/templates/reviewer-notes.md).

| Field | Limit |
| --- | --- |
| Name | 100 characters |
| One-liner | 200 characters |
| Description | 2,000 characters |
| Categories | 1 to 5 |
| Slug | Permanent |

The policy also asks for a privacy policy, a support contact, documentation with troubleshooting, at least three working example prompts and endpoints that you control.

Say these things plainly in the description. Leaving some of them out sent our listings back for changes (observed Dec 2026):

- What needs a paid plan with you.
- Where the data goes and where it is stored.
- If results mention your own paid service: which tools do it and where. Advertising and primarily promotional content are not allowed, so keep this to a fact and offer a way to turn it off.
- If you handle recordings or data about third parties: who is told, the source, the legal basis and how to object. A link to the privacy policy alone was not enough for one of ours. Say it in the description and in the README.

## Submit

1. Open `https://claude.ai/directory/manage`, then Submit new, then MCP connector.
2. Connect the server in the form. Check that the tool list is the current one. If it is not, disconnect, reconnect and select the tools again.
3. Fill in listing, use cases, company, authentication, data handling, tests and compliance. The number of steps varies.
4. Select "Read only" or "Read and write" to match the annotations.
5. Do not type credentials into the portal. Community listings need no test account. If you are moved to Verified review, Anthropic asks for one.
6. After an edit, save, refresh the copy that reviewers see, then submit again. Saving alone put our listing back in draft (observed Dec 2026).

## After approval

- **Approved is not live.** Select **Publish**. It took up to an hour to appear for us (observed Dec 2026).
- Check the portal at least once a week. One decision waited two days before we saw it.
- Deploying changed tools needs no new review, but the tool names on the listing need an edit.
- Add tracking parameters to your site links from the first submission. Links from the directory gave us no referrer (observed Dec 2026).
- Health: an error rate up to 2% is shown as healthy, above 5% as degraded. Results with `isError` count.
- The listing link is `https://claude.ai/directory/connectors/SLUG`.
- A listing in the MCP registry does not add you to Claude, and the reverse.

## When changes are requested

1. Read the whole message. The cause can be outside the server: logo, description, a public page.
2. Decide between fixing and appealing **before** you edit. Editing after "Changes requested" removed our right to appeal that decision (observed Dec 2026).
3. Fix the cause everywhere, then submit. Do not argue in the description.
4. Record the date, the message and the fix in your own log.

A case we hit: "no logo, or only a placeholder". Replace the favicon of the main domain, set the icon URL to a real PNG, wait for favicon caches, then submit again. Ours then passed in minutes (observed Dec 2026).

## The plugin

Checked against the [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist) and [plugin structure](https://claude.com/docs/plugins/build).

- `.claude-plugin/plugin.json` with a specific, permanent, lowercase name. Raise `version` on each release.
- A README of at least 40 words outside code blocks: what it does, how to use it, what data it sends. A license.
- `.mcp.json` with `"type": "http"` and your https URL. No keys: everyone who installs the plugin gets its files.
- If a person must provide a secret, declare it in `userConfig` with `"sensitive": true`. Reading it from an environment variable was flagged as using a credential from the user's machine (observed Dec 2026).
- `claude plugin validate ./your-plugin` must pass.
- Put a real square icon in place before you first save. In our case the first icon stuck (observed Dec 2026).
- Avoid local servers, hooks and script files unless you need them. They bring a stricter review.

## After every push

Open `https://claude.ai/directory/manage` a few minutes after each push or edit. In our case the automatic review took three to five minutes (observed Dec 2026).

- A connector and a plugin are two entries, even when they share a name. Each has its own state.
- "See what to fix" on a plugin that is still published means that a newer version was refused. The old one stays live.
- `name`, `displayName` and `author` in `plugin.json` must stay equal to the live version. We changed only the contact address inside `author` and the version was refused.
- "Ready to publish" is not published. Press **Publish update**, then check which version is marked **Serving**.

## Gate

You submitted, the status is **Published**, and a colleague found the listing by searching for the task, not the name.
