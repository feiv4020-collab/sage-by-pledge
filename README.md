# Sage by Pledge

**An AI learning coach that builds your plan, tracks your real progress, and never invents a statistic.**

ForgeHacks December 2026 · Track: **AI + Education**

**Live app:** https://sage-by-pledge.ai.studio

![Architecture](architecture.png)

## The problem

Most people who start learning a skill quit within days. They do not know what to study each day, they get pulled away by distractions, and nothing tells them honestly how they are doing. Generic AI coaches make this worse: they hand out confident percentages that were never calculated ("you're 700% more likely to succeed").

## What Sage does

1. **Onboarding conversation.** A calm, scripted chat asks nine short questions (goal, level, why it matters, daily minutes, best time of day, main distraction, what stopped you before, comfortable stake).
2. **A personal 28-day plan.** Gemini turns your answers into four 7-day weeks of small daily lessons, each with an objective and a search phrase for a beginner video. Week 1 is deliberately lighter. You review it and press Confirm or Adjust.
3. **Real insights from your own data.** Consistency, change versus the previous period, streaks, your best time of day (with sample size), quiz average and money secured or forfeited, all calculated by code.
4. **Ask Sage.** Ask "How did I do this week?" or "When should I study?" and get an answer built from your data, with a "Based on…" line under it. Sage can propose plan changes, but only you can confirm them.

## How AI is used (and why it is not just a wrapper)

| Where | What the model does | What code does |
|---|---|---|
| Plan generation | Writes lesson titles, objectives and week themes as JSON | Validates the JSON with a schema, enforces 28 days, per-day minute limits and a lighter week 1; retries once with the error; falls back to a safe starter plan |
| Ask Sage | Chooses which of six read-only tools to call and writes a short answer | Calculates every number, runs the tools, caps tool rounds at 4, and checks every number in the answer against the tool results |
| Onboarding | Nothing. The question order is fixed in code, so it cannot derail | Name parsing, validation, storage |

**Anti-hallucination loop:** the model never does arithmetic. After it answers, `checkNumbers` extracts every figure and confirms it appears in a tool result. If not, the model must rewrite; if it still fails, Sage replies with a plain summary built only from the tool data.

## Safeguards

- **Pre-checks run in code, before the model:** prompt-injection attempts, requests to move or refund money, financial distress, self-harm language and over-long messages get fixed, kind replies. The model is not called.
- **Read-only tools.** Sage cannot move, capture or refund money and cannot edit data. Plan changes are proposals that need the learner's confirmation.
- **Scoped data.** Tools take no user id. The server checks the learner's sign-in token and builds the data context only for that account. Firestore rules let each user read and write only their own documents.
- **"Too early to tell."** Each metric has a minimum amount of data. Below it, the stats engine returns `insufficient_data` and Sage says so instead of guessing.
- **API key stays on the server.**

## Tech stack

React front end · Node/Express server · Firebase Authentication (Google sign-in) and Firestore · Gemini API (`gemini-3.5-flash-lite`, backup `gemini-4-hydrogen`) with function calling and JSON output · zod for validation · built with Google AI Studio Build.

## Run it locally

```bash
npm install
# environment variables (server side only)
#   GEMINI_API_KEY          your Gemini API key
#   SAGE_MODEL              e.g. gemini-3.5-flash-lite
#   SAGE_FALLBACK_MODEL     optional backup model
npm run dev
```

Tests (plain TypeScript, no network needed):

```bash
npx tsx server/sageStats.test.ts     # stats engine + number checker
npx tsx server/sagePlan.test.ts      # retries, backup model, fallback plan
npx tsx server/sageAgent.test.ts     # tools, guardrails, hallucination catch
```

Health check: open `/api/sage/health` to confirm the key and model respond (returns the HTTP status, never the key).

## Accounts and demo modes

Sign in with Google and your profile, plan and chat are saved to your account, so you can return from another device. You can also try the app without signing in.

- **Demo learner:** 21 days of clearly labelled demo history (rising consistency, evening sessions strongest, one abandoned session) so insights are real calculations on sample data.
- **New learner:** an empty profile, to show that Sage says "too early to tell" instead of inventing trends.

## What existed before the hackathon and what is new

- **Existing (built before the event):** *Pledge*, a web app prototype with a Focus Chamber, a quiz check and Stripe card holds in test mode (hosted separately).
- **Built during this hackathon (this repository):** everything named Sage: the onboarding conversation, AI plan generation and validation, the stats engine, the number checker, the Ask Sage agent with its tools and guardrails, the demo data, the dashboard and the tests.

## Known limitations (honest list)

- Sage runs on its own demo data. Connecting it to Pledge's live sessions and ledger through an API is the next step.
- Free-tier model quotas can run out; the app retries, switches to a backup model, and falls back to a starter plan so a user is never stuck.
- The browser version cannot block other apps on a phone.
- The "Find videos" button opens a YouTube search filtered to the learner's time slot. A ranked top-3 picker (`server/sageVideos.ts`, tested) is built and needs only a YouTube API key.
- Insights need a few days of history. Sage says so until there is enough data.

## Responsible design notes

Stakes in Pledge are meant to be explained plainly, capped, and only for adults. Sage never encourages anyone to risk more than they are comfortable losing, and it responds to signs of distress with care instead of pushing a plan.
