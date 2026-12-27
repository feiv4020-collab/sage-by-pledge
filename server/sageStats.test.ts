import assert from "node:assert/strict";
import * as S from "./sageStats";
import { buildDemoHistory } from "./sageDemoData";
const tz = "Africa/Lagos", now = new Date("2026-12-22T10:00:00+01:00"), today = S.localDate(now, tz);
assert.equal(today, "2026-12-22");
const { sessions, quizzes, ledger } = buildDemoHistory(today, tz);
const wk = (k: S.RangeKey) => S.getRange(k, now, tz);
// ranges: Dec 22 2026 is a Tuesday
assert.equal(wk("this_week").start, "2026-12-21"); assert.equal(wk("last_week").start, "2026-12-14"); assert.equal(wk("last_week").end, "2026-12-20");
// consistency per demo week (days -21..-15, -14..-8, -7..-1)
const c = (a: number, b: number) => S.consistency(sessions, S.addDays(today, a), S.addDays(today, b), today);
const w1 = c(-21, -15), w2 = c(-14, -8), w3 = c(-7, -1);
assert.equal((w1 as any).value.ratePct, 57); assert.equal((w2 as any).value.ratePct, 71); assert.equal((w3 as any).value.ratePct, 86);
// last_7_days vs previous 7 days: 83% (5 of 6 resolved days) vs 71% => +12
const ch = S.changeVsPrevious(sessions, wk("last_7_days"), today) as any;
assert.equal(ch.status, "ok"); assert.deepEqual([ch.value.currentPct, ch.value.previousPct, ch.value.changePoints], [83, 71, 12]);
// this_week has only 1 resolved day (Mon): too early
assert.equal(S.consistency(sessions, wk("this_week").start, wk("this_week").end, today).status, "insufficient_data");
// best time: evenings
const bt = S.bestTimeWindow(sessions, tz) as any;
assert.equal(bt.status, "ok"); assert.equal(bt.value.window, "20:00-22:00"); assert.equal(bt.value.completionRatePct, 100); console.log("best window", JSON.stringify(bt.value));
// streaks, quiz, ledger
console.log("streaks", JSON.stringify(S.streaks(sessions, today).value));
console.log("quiz", JSON.stringify(S.quizAverage(quizzes)));
console.log("ledger", JSON.stringify(S.ledgerSummary(ledger).value));
console.log("forfeited last_7", JSON.stringify(S.forfeited(ledger, wk("last_7_days"), tz).value));
// brand-new user
assert.equal(S.bestTimeWindow([], tz).status, "insufficient_data"); assert.equal(S.quizAverage([]).status, "insufficient_data");
// number check
const res = [ch, S.ledgerSummary(ledger)];
assert.equal(S.checkNumbers("Your consistency rose from 71% to 83%, up 12 points.", res).ok, true);
assert.equal(S.checkNumbers("You are 700% more likely to succeed.", res).ok, false);
assert.equal(S.checkNumbers("You have forfeited ₦600 so far.", res).ok, true);
assert.equal(S.checkNumbers("You forfeited ₦9,999.", res).ok, false);
console.log("ALL TESTS PASSED");