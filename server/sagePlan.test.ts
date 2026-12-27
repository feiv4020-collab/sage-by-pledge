import assert from "node:assert/strict";
import { generateSagePlan, fallbackPlan, retryDelayMs, PlanSchema } from "./sagePlan";
retryDelayMs.base = 0;
process.env.GEMINI_API_KEY = "test-key"; process.env.SAGE_MODEL = "m1";
const p = { goal: "copywriting", level: "beginner", whyItMatters: "career", dailyMinutes: 30, bestTimeOfDay: "evening", mainDistraction: "TikTok", pastAttempts: "quit day 2" };
const good = fallbackPlan(p); // a valid plan shape
const reply = (obj: unknown, status = 200) => ({ ok: status === 200, status, text: async () => "", json: async () => ({ candidates: [{ content: { parts: [{ text: typeof obj === "string" ? obj : JSON.stringify(obj) }] } }] }) }) as any;
const realFetch = globalThis.fetch; let calls: string[] = [];
const run = async (script: any[]) => { calls = []; let i = 0; globalThis.fetch = (async (url: string) => { calls.push(String(url)); return script[Math.min(i++, script.length - 1)](); }) as any; return generateSagePlan(p); };
(async () => {
  assert.equal(PlanSchema.safeParse(good).success, true);
  assert.equal((await run([() => reply(good)])).source, "model");                                  // clean success
  assert.equal((await run([() => reply(null, 503), () => reply(null, 503), () => reply(good)])).source, "model"); // busy twice, then ok (retried inside callModel)
  assert.equal((await run([() => reply("not json"), () => reply(good)])).source, "retry");        // invalid once, valid on retry
  assert.equal((await run([() => reply("nope"), () => reply({ weeks: [] })])).source, "fallback"); // invalid twice -> fallback
  assert.equal((await run([() => reply(null, 503)])).source, "fallback");                          // always busy -> fallback
  assert.equal((await run([() => reply(null, 403)])).source, "fallback");                          // bad key -> no endless retries
  const tooLong = JSON.parse(JSON.stringify(good)); tooLong.weeks[1].days[0].minutes = 90;
  assert.equal((await run([() => reply(tooLong), () => reply(tooLong)])).source, "fallback");      // exceeds daily minutes
  process.env.SAGE_FALLBACK_MODEL = "m2";
  const r = await run([() => reply(null, 503), () => reply(null, 503), () => reply(null, 503), () => reply(good)]);
  assert.equal(r.source, "model"); assert.ok(calls.some(u => u.includes("/m2:")));                  // falls over to second model
  // quota exhausted on the first model: go to the second model immediately, without retrying the first
  process.env.SAGE_FALLBACK_MODEL = "m2";
  const quota = () => ({ ok: false, status: 429, text: async () => "You exceeded your current quota", json: async () => ({}) }) as any;
  const q = await run([quota, () => reply(good)]);
  assert.equal(q.source, "model"); assert.equal(calls.filter(u => u.includes("/m1:")).length, 1); assert.ok(calls.some(u => u.includes("/m2:")));
  delete process.env.GEMINI_API_KEY; assert.equal((await run([() => reply(good)])).source, "fallback"); // missing key
  globalThis.fetch = realFetch; console.log("sagePlan: ALL TESTS PASSED");
})();
