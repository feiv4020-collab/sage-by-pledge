// server/sageDemoData.ts  (deterministic 21-day history for the DEMO account only)
import { addDays } from "./sageStats";
import type { SessionRow, QuizRow, LedgerRow } from "./sageStats";
export function buildDemoHistory(today: string, tz = "Africa/Lagos", dailyShareMinor = 10000) {
  // [status, local start hour]  oldest day first (days -21 to -1)
  const pattern: [SessionRow["status"], number | null][] = [
    ["completed", 20], ["missed", null], ["completed", 21], ["abandoned", 9], ["missed", null], ["completed", 20], ["completed", 8],
    ["completed", 20], ["completed", 21], ["missed", null], ["completed", 20], ["completed", 21], ["completed", 9], ["missed", null],
    ["completed", 20], ["completed", 21], ["completed", 20], ["completed", 21], ["missed", null], ["completed", 20], ["completed", 21],
  ];
  const quizScores = [2, 2, 3, 2, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3];
  const sessions: SessionRow[] = [], quizzes: QuizRow[] = [], ledger: LedgerRow[] = [];
  let q = 0;
  const at = (date: string, hour: number) => new Date(`${date}T${String(hour).padStart(2, "0")}:05:00+01:00`); // Lagos is UTC+1
  pattern.forEach(([status, hour], i) => {
    const date = addDays(today, i - 21), id = `demo-${i + 1}`;
    sessions.push({ id, scheduledDate: date, startedAt: hour == null ? null : at(date, hour), status, minutesWatched: status === "completed" ? 30 : status === "abandoned" ? 6 : 0, plannedMinutes: 30 });
    if (status === "completed") {
      const score = quizScores[q++];
      if (i === 0) quizzes.push({ sessionId: id, attemptNumber: 1, score: 1, total: 3, submittedAt: at(date, 21) });
      quizzes.push({ sessionId: id, attemptNumber: i === 0 ? 2 : 1, score: i === 0 ? 2 : score, total: 3, submittedAt: at(date, 21) });
      ledger.push({ entryType: "secured", amountMinor: dailyShareMinor, createdAt: at(date, 22) });
    } else ledger.push({ entryType: "forfeited", amountMinor: dailyShareMinor, createdAt: at(date, 23) });
  });
  [-21, -14, -7].forEach(d => ledger.push({ entryType: "held", amountMinor: dailyShareMinor * 7, createdAt: at(addDays(today, d), 8) }));
  sessions.push({ id: "demo-today", scheduledDate: today, startedAt: null, status: "scheduled", minutesWatched: 0, plannedMinutes: 30 });
  return { sessions, quizzes, ledger };
}