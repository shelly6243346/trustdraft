# TrustDraft

TrustDraft is a security questionnaire desk for small B2B SaaS teams. It drafts answers from an approved library, shows a confidence score and the cited source, and routes the uncertain lines to a person before they are sent.

![TrustDraft sample desk, with a SIG Lite-style question for the fictional prospect Northwind Financial](docs/screenshot.png)

## Pain point

An enterprise prospect does not buy a small software product on a demo alone. Late in the deal they send a security questionnaire: SIG Lite, a CAIQ-style spreadsheet, a custom Excel file, or a newer set of questions about how the product uses AI.

The honest answers usually already exist. They live in a policy, a subprocessor list, last quarter’s reply, a SOC 2 that may still be in progress, and a carefully worded commitment not to train on customer data. Without someone whose job is security, a founder or a sales engineer rebuilds those sentences from inboxes and memory. The deal waits on the document.

A blank chat box makes this worse, not better. A reviewer can tell when a sentence was invented. The useful draft is one the company has already approved, with the evidence named beside it, and with a clear signal when the match is too weak to send.

## Target users

TrustDraft is for B2B software companies of about 5 to 100 people that sell to larger customers and do not have a security hire.

The person who feels it is the founder who still answers procurement, or the sales engineer who inherits the spreadsheet. The same desk is readable by a prospect: the sample Trust Center is the public version of the claims the questionnaire is about. Example Co, and every prospect in the demo, is fictional sample data.

## Why it's fundable now

Security reviews are still where software deals stall, and the products around that work are being funded as their own category.

[Evident Security](https://evident.security/blog/why-questionnaires-break-sales-cycles/) writes about why security questionnaires still break sales cycles in 2026: the form arrives after the technical win, and the seller’s side is rarely staffed to answer it at the speed procurement expects.

Teams are raising money specifically to take the review off that critical path. [Clearly AI raised an $8.4M seed on February 10, 2026](https://clearly-ai.com/blog/seed-round) to automate security and privacy reviews. [Vanta’s $150M Series D in July 2025, at a $4.15B valuation](https://www.vanta.com/resources/vanta-announces-series-d), is the larger version of the same job: trust and GRC software, which Vanta says now helps 12,000+ companies.

The category is still moving. An [AI security startup funding tracker updated in December 2026](https://huby.ai/blog/ai-security-market-tracker/) is keeping a running list of new companies and rounds. Public GitHub trending the same month shows AI security tooling surging, including [Shannon](https://github.com/KeygraphHQ/shannon) and [Decepticon](https://github.com/BitterSecurity/Decepticon).

TrustDraft is the narrow desk inside that wave. It is not a full compliance suite and it is not an offensive security agent. It is the place a small team keeps the answers it is willing to stand behind, fills the questionnaire it was just sent, and shows its work.

## How to run

No build step, no server, and no API key.

- Open `index.html` in a browser. From the landing page, choose **Try the demo** or **Open the app**.
- Or use GitHub Pages: [https://shelly6243346.github.io/trustdraft/](https://shelly6243346.github.io/trustdraft/)

The desk is `app/index.html`. Drafts are deterministic keyword matches against the Answer Library and run entirely in the browser. The waitlist and any edits are stored in `localStorage` on that computer. **Reset sample data** in the desk restores the original Example Co sample. Pricing on the marketing page is labeled as example pricing and is not a checkout.

JavaScript is required. If you are online, the pages load Outfit and Fraunces from Google Fonts; if those fonts cannot load, the layout falls back to fonts already on the device.

## Next steps

- Replace keyword matching with a model that may only quote or paraphrase the approved library, and must refuse when the library does not cover the question.
- Import the prospect’s original workbook, not only a CSV, and export back into that same shape.
- Let the assigned owner review on their own login, with a record of who approved each line.
- Attach the real evidence file (the bridge letter, the policy, the subprocessor list) so a citation opens the page it came from.
- Publish the Trust Center on the company’s own domain, from the same claims the desk already approved.

## Screenshot

The image above is the sample desk: Example Co answering a SIG Lite-style questionnaire for the fictional prospect Northwind Financial. The open question cites the SOC 2 report status, shows a high confidence score, and is waiting on review because the report is still in progress.
