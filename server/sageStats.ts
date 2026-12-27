// server/sageStats.ts  (pure functions: no database, no model, no UI)
export type SessionRow = { id?: string; scheduledDate: string; startedAt: Date | null; status: "completed" | "abandoned" | "missed" | "scheduled"; minutesWatched: number; plannedMinutes: number };
export type QuizRow = { sessionId: string; attemptNumber: number; score: number; total: number; submittedAt: Date };
export type LedgerRow = { entryType: "held" | "secured" | "forfeited" | "released" | "captured"; amountMinor: number; createdAt: Date };
export type Ok<T> = { status: "ok"; value: T; basis: string };
export type Insufficient = { status: "insufficient_data"; needed: string; have: number; basis: string };
export type Result<T> = Ok<T> | Insufficient;
export type RangeKey = "this_week" | "last_week" | "last_7_days" | "this_month";
export type Range = { key: RangeKey; start: string; end: string; label: string; prev: { start: string; end: string } };

const MIN_SCHEDULED = 3, MIN_QUIZZES = 3, MIN_STARTED = 10, MIN_WINDOW = 3;

// ---- dates (all calendar logic uses the user's timezone) ----
export const localDate = (d: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const localHour = (d: Date, tz: string) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(d));
const toUTC = (s: string) => new Date(`${s}T00:00:00Z`);
export const addDays = (s: string, n: number) => { const d = toUTC(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dow = (s: string) => (toUTC(s).getUTCDay() + 6) % 7; // Monday = 0
const monthStart = (s: string) => `${s.slice(0, 7)}-01`;

export function getRange(key: RangeKey, now: Date, tz: string): Range {
  const today = localDate(now, tz);
  if (key === "this_week") { const s = addDays(today, -dow(today)); return { key, start: s, end: today, label: "this week", prev: { start: addDays(s, -7), end: addDays(s, -1) } }; }
  if (key === "last_week") { const s = addDays(today, -dow(today) - 7); return { key, start: s, end: addDays(s, 6), label: "last week", prev: { start: addDays(s, -7), end: addDays(s, -1) } }; }
  if (key === "last_7_days") { const s = addDays(today, -6); return { key, start: s, end: today, label: "the last 7 days", prev: { start: addDays(s, -7), end: addDays(s, -1) } }; }
  const s = monthStart(today), pe = addDays(s, -1);
  return { key, start: s, end: today, label: "this month", prev: { start: monthStart(pe), end: pe } };
}

const insufficient = (needed: string, have: number, basis: string): Insufficient => ({ status: "insufficient_data", needed, have, basis });
const resolved = (rows: SessionRow[], start: string, end: string, today: string) =>
  rows.filter(r => r.status !== "scheduled" && r.scheduledDate >= start && r.scheduledDate <= end && r.scheduledDate <= today);

// ---- metrics ----
export function consistency(rows: SessionRow[], start: string, end: string, today: string, label = `${start} to ${end}`): Result<{ completed: number; scheduled: number; ratePct: number }> {
  const r = resolved(rows, start, end, today), c = r.filter(x => x.status === "completed").length;
  const basis = `Based on ${r.length} scheduled days (${label})`;
  if (r.length < MIN_SCHEDULED) return insufficient(`at least ${MIN_SCHEDULED} scheduled days`, r.length, basis);
  return { status: "ok", value: { completed: c, scheduled: r.length, ratePct: Math.round((100 * c) / r.length) }, basis };
}

export function changeVsPrevious(rows: SessionRow[], range: Range, today: string): Result<{ currentPct: number; previousPct: number; changePoints: number }> {
  const cur = consistency(rows, range.start, range.end, today, range.label);
  const prev = consistency(rows, range.prev.start, range.prev.end, today, "the previous period");
  const basis = `Comparing ${range.label} with the period before it`;
  if (cur.status !== "ok") return insufficient(`at least ${MIN_SCHEDULED} scheduled days in ${range.label}`, cur.have, basis);
  if (prev.status !== "ok") return insufficient(`at least ${MIN_SCHEDULED} scheduled days in the previous period`, prev.have, basis);
  return { status: "ok", value: { currentPct: cur.value.ratePct, previousPct: prev.value.ratePct, changePoints: cur.value.ratePct - prev.value.ratePct }, basis };
}

export function forfeited(ledger: LedgerRow[], range: Range, tz: string): Ok<{ forfeitedMinor: number; entries: number }> {
  const f = ledger.filter(l => l.entryType === "forfeited" && localDate(l.createdAt, tz) >= range.start && localDate(l.createdAt, tz) <= range.end);
  return { status: "ok", value: { forfeitedMinor: f.reduce((s, l) => s + l.amountMinor, 0), entries: f.length }, basis: `Ledger entries from ${range.start} to ${range.end}` };
}

export function ledgerSummary(ledger: LedgerRow[]): Ok<{ heldMinor: number; securedMinor: number; forfeitedMinor: number; releasedMinor: number; atRiskMinor: number }> {
  const sum = (t: LedgerRow["entryType"]) => ledger.filter(l => l.entryType === t).reduce((s, l) => s + l.amountMinor, 0);
  const held = sum("held"), secured = sum("secured"), forf = sum("forfeited"), rel = sum("released");
  return { status: "ok", value: { heldMinor: held, securedMinor: secured, forfeitedMinor: forf, releasedMinor: rel, atRiskMinor: Math.max(0, held - secured - forf - rel) }, basis: "All ledger entries for this goal" };
}

export function bestTimeWindow(rows: SessionRow[], tz: string): Result<{ window: string; completionRatePct: number; sessionsInWindow: number; totalStartedSessions: number; allWindows: { window: string; completionRatePct: number; sessions: number }[] }> {
  const started = rows.filter(r => r.startedAt && (r.status === "completed" || r.status === "abandoned"));
  const basis = `Based on ${started.length} sessions you started`;
  if (started.length < MIN_STARTED) return insufficient(`at least ${MIN_STARTED} started sessions`, started.length, basis);
  const buckets = new Map<number, { c: number; n: number }>();
  for (const r of started) { const b = Math.floor(localHour(r.startedAt!, tz) / 2) * 2; const x = buckets.get(b) ?? { c: 0, n: 0 }; x.n++; if (r.status === "completed") x.c++; buckets.set(b, x); }
  const fmt = (b: number) => `${String(b).padStart(2, "0")}:00-${String((b + 2) % 24).padStart(2, "0")}:00`;
  const all = [...buckets.entries()].filter(([, x]) => x.n >= MIN_WINDOW).map(([b, x]) => ({ window: fmt(b), completionRatePct: Math.round((100 * x.c) / x.n), sessions: x.n, raw: x.c / x.n }));
  if (!all.length) return insufficient(`at least ${MIN_WINDOW} sessions in one 2-hour window`, 0, basis);
  all.sort((a, b) => b.raw - a.raw || b.sessions - a.sessions);
  const best = all[0];
  return { status: "ok", value: { window: best.window, completionRatePct: best.completionRatePct, sessionsInWindow: best.sessions, totalStartedSessions: started.length, allWindows: all.map(({ window, completionRatePct, sessions }) => ({ window, completionRatePct, sessions })) }, basis };
}

export function quizAverage(quizzes: QuizRow[]): Result<{ averagePct: number; quizzes: number }> {
  const last = new Map<string, QuizRow>();
  for (const q of quizzes) { const p = last.get(q.sessionId); if (!p || q.attemptNumber > p.attemptNumber) last.set(q.sessionId, q); }
  const arr = [...last.values()], basis = `Based on ${arr.length} quizzes (final attempt each)`;
  if (arr.length < MIN_QUIZZES) return insufficient(`at least ${MIN_QUIZZES} quizzes`, arr.length, basis);
  return { status: "ok", value: { averagePct: Math.round((100 * arr.reduce((s, q) => s + q.score / q.total, 0)) / arr.length), quizzes: arr.length }, basis };
}

export function streaks(rows: SessionRow[], today: string): Ok<{ longest: number; current: number }> {
  const r = rows.filter(x => x.status !== "scheduled" && x.scheduledDate <= today).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  let longest = 0, run = 0;
  for (const x of r) { run = x.status === "completed" ? run + 1 : 0; longest = Math.max(longest, run); }
  return { status: "ok", value: { longest, current: run }, basis: `Based on ${r.length} scheduled days so far` };
}

// ---- number check: every number the model writes must come from a tool result ----
const nums = (s: string) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(x => Number(x.replace(/,/g, ""))).filter(n => !Number.isNaN(n));
export function allowedNumbers(results: unknown[]): number[] {
  const out = new Set<number>([0, 1]);
  const add = (n: number) => { for (const v of [n, Math.abs(n), Math.round(n), n / 100, Math.abs(n) <= 1 ? n * 100 : n]) out.add(Number(v.toFixed(2))); };
  const walk = (v: unknown) => { if (typeof v === "number") add(v); else if (typeof v === "string") nums(v).forEach(add); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  results.forEach(walk);
  return [...out];
}
export function checkNumbers(answer: string, results: unknown[]): { ok: boolean; offending: number[] } {
  const allowed = allowedNumbers(results);
  const offending = nums(answer).filter(n => !allowed.some(a => Math.abs(a - n) < 0.051));
  return { ok: offending.length === 0, offending };
}