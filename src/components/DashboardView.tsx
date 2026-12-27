import { useState } from "react";
import { ArrowRight, ExternalLink, MessageCircle } from "lucide-react";
import type { ModePayload, RangeKey } from "../types";
import { formatNaira, formatShortDate } from "./format";

interface DashboardViewProps {
  payload: ModePayload;
  onStartOnboarding: () => void;
  onOpenPlan: () => void;
  onAskSage: () => void;
  onResetLearner: () => Promise<void>;
}

const RANGE_TABS: { key: RangeKey; label: string }[] = [
  { key: "this_week", label: "This week" },
  { key: "last_week", label: "Last week" },
  { key: "last_7_days", label: "Last 7 days" },
  { key: "this_month", label: "This month" },
];

export function DashboardView({
  payload,
  onStartOnboarding,
  onOpenPlan,
  onAskSage,
  onResetLearner,
}: DashboardViewProps) {
  const [rangeKey, setRangeKey] = useState<RangeKey>("last_7_days");
  const { stats, confirmed, draft, todayLesson, isDemo } = payload;
  const activeRange = stats.ranges[rangeKey];

  const { consistency, changeVsPrevious, forfeited } = activeRange;
  const { streaks, bestTimeWindow, quizAverage, ledgerSummary } = stats;

  const hasLedgerEntries =
    ledgerSummary.value.heldMinor > 0 ||
    ledgerSummary.value.securedMinor > 0 ||
    ledgerSummary.value.forfeitedMinor > 0 ||
    ledgerSummary.value.releasedMinor > 0 ||
    forfeited.value.entries > 0;

  const consistencyOk = consistency.status === "ok";
  const changeOk = changeVsPrevious.status === "ok";
  const bestTimeOk = bestTimeWindow.status === "ok";
  const quizOk = quizAverage.status === "ok";
  const anyMetricUnlocked = consistencyOk || changeOk || bestTimeOk || quizOk;
  const showUnifiedUnlockCard = !isDemo && !anyMetricUnlocked;
  const showRangeControls = isDemo || consistencyOk || changeOk || hasLedgerEntries;
  const showMoneyCard = isDemo || hasLedgerEntries;
  const unlockProgressPct = Math.min(100, Math.round((stats.resolvedCount / 3) * 100));

  const lessonMinutes = todayLesson?.minutes ?? 0;
  const reservedMinutes = Math.min(10, Math.max(4, Math.round(lessonMinutes * 0.33)));
  const quizMinutes = Math.ceil(reservedMinutes / 2);
  const notesMinutes = reservedMinutes - quizMinutes;
  const watchMinutes = Math.max(5, lessonMinutes - reservedMinutes);
  const youtubeSearchUrl = todayLesson
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${todayLesson.search_query} tutorial`
      )}${watchMinutes <= 20 ? "&sp=EgIYAw%3D%3D" : ""}`
    : "";

  return (
    <section className="sage-enter w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-16 flex flex-col gap-6 sm:gap-8">
      {/* Mode banner for demo clarity */}
      {isDemo && (
        <div className="neo-well-sm px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <p className="text-[var(--sage-text)] font-medium">
            Demo learner · sample data, not your own activity
          </p>
          <span className="text-[var(--sage-muted)] font-mono-num">
            {stats.resolvedCount} resolved days · {stats.today}
          </span>
        </div>
      )}

      {/* Today's lesson card */}
      <div className="neo-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          {todayLesson && confirmed ? (
            <>
              <p className="text-xs text-[var(--sage-subtle)] mb-2 font-mono-num">
                Today&apos;s lesson · Week {todayLesson.weekNumber} ({todayLesson.weekTheme}) · Day {todayLesson.day} · {todayLesson.minutes} min
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2">
                {todayLesson.title}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--sage-muted)]">
                {todayLesson.objective}
              </p>
              <p className="mt-3 text-xs sm:text-sm font-medium text-[var(--sage-text)] font-mono-num">
                Your {lessonMinutes}-minute slot: {watchMinutes} watch · {quizMinutes} quiz · {notesMinutes} notes
              </p>
              <p className="mt-2 text-xs text-[var(--sage-subtle)]">
                Suggested tutorial search: {todayLesson.search_query}
              </p>
              <div className="mt-4 flex flex-col items-start gap-2">
                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn-primary px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap min-h-[44px]"
                >
                  <span>Find videos for this lesson</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-xs text-[var(--sage-muted)]">
                  Pick a video of about {watchMinutes} minutes or less.
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-[var(--sage-subtle)] mb-2">New learner · no history yet</p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2">
                {draft ? "Your draft plan is waiting for confirmation" : "No confirmed plan yet"}
              </h1>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--sage-muted)]">
                {draft
                  ? "Review your four-week draft plan and press Confirm plan before your first lesson begins."
                  : "Once you complete onboarding and confirm a plan, today's lesson will appear here. Below you can see how Sage handles thin history."}
              </p>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {confirmed ? (
            <button
              type="button"
              onClick={onOpenPlan}
              className="neo-btn px-5 py-3 text-sm font-medium whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              View 4-week plan
            </button>
          ) : draft ? (
            <button
              type="button"
              onClick={onOpenPlan}
              className="neo-btn-primary px-5 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <span>Review draft plan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="neo-btn-primary px-5 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <span>Start onboarding</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onAskSage}
            className="neo-btn px-5 py-3 text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <MessageCircle className="w-4 h-4 text-[var(--sage-accent)]" />
            <span>Ask Sage</span>
          </button>
        </div>
      </div>

      {/* Period selector */}
      {showRangeControls && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            className="neo-well-sm p-1 inline-flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="Stats time window"
          >
            {RANGE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={rangeKey === tab.key}
                onClick={() => setRangeKey(tab.key)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-[9px] whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] transition-all ${
                  rangeKey === tab.key
                    ? "neo-btn text-[var(--sage-text)] font-semibold"
                    : "text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs text-[var(--sage-muted)] font-mono-num">
            {formatShortDate(activeRange.start)} – {formatShortDate(activeRange.end)}
          </p>
        </div>
      )}

      {/* New learner calm unlock state (no metrics unlocked yet) */}
      {showUnifiedUnlockCard ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
          <article
            className={`neo-card p-6 sm:p-8 flex flex-col gap-5 ${
              showMoneyCard ? "lg:col-span-2" : "lg:col-span-3"
            }`}
          >
            <div className="flex flex-col gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                Your insights unlock as you study
              </h2>
              <p className="text-sm text-[var(--sage-muted)] font-mono-num">
                {stats.resolvedCount} of 3 scheduled days
              </p>
            </div>

            <div
              className="neo-well-sm h-2.5 w-full max-w-md overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.min(stats.resolvedCount, 3)}
              aria-valuemin={0}
              aria-valuemax={3}
              aria-label="Scheduled days completed toward unlocking insights"
            >
              {unlockProgressPct > 0 && (
                <div
                  className="h-full rounded-full bg-[var(--sage-accent)] transition-all"
                  style={{ width: `${unlockProgressPct}%` }}
                />
              )}
            </div>

            <ul className="flex flex-col gap-2.5 text-sm text-[var(--sage-muted)] pt-4 border-t sage-divider">
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-accent)] mt-2 shrink-0" aria-hidden="true" />
                <span>Consistency and trends unlock after 3 scheduled days</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-accent)] mt-2 shrink-0" aria-hidden="true" />
                <span>Best study time after 10 started sessions</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-accent)] mt-2 shrink-0" aria-hidden="true" />
                <span>Quiz average after 3 quizzes</span>
              </li>
            </ul>
          </article>

          {showMoneyCard && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-3">
                  Pledge amounts
                </h2>
                <dl className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">Secured</dt>
                    <dd className="font-mono-num font-semibold text-[var(--sage-accent)]">
                      {formatNaira(ledgerSummary.value.securedMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">Forfeited (total)</dt>
                    <dd className="font-mono-num font-semibold text-[var(--sage-danger)]">
                      {formatNaira(ledgerSummary.value.forfeitedMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">At risk</dt>
                    <dd className="font-mono-num font-semibold">
                      {formatNaira(ledgerSummary.value.atRiskMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t sage-divider text-xs">
                    <dt className="text-[var(--sage-muted)]">Forfeited ({activeRange.label})</dt>
                    <dd className="font-mono-num font-medium">
                      {formatNaira(forfeited.value.forfeitedMinor)}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="pt-3 border-t sage-divider text-[11px] leading-snug text-[var(--sage-subtle)] flex flex-col gap-0.5">
                <p>{ledgerSummary.basis}</p>
                <p>Period forfeited: {forfeited.basis}</p>
              </div>
            </article>
          )}
        </div>
      ) : (
        /* Stat cards grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {/* 1. Consistency */}
          {(isDemo || consistencyOk) && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Consistency ({activeRange.label})
                </h2>
                {consistency.status === "ok" ? (
                  <>
                    <p className="font-mono-num text-4xl font-semibold tracking-tight">
                      {consistency.value.ratePct}%
                    </p>
                    <p className="text-sm text-[var(--sage-muted)] mt-1.5 font-mono-num">
                      {consistency.value.completed} of {consistency.value.scheduled} scheduled days completed
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-semibold text-[var(--sage-text)]">
                      Too early to tell
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--sage-muted)] mt-1.5">
                      Need {consistency.needed} (currently {consistency.have}).
                    </p>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-snug text-[var(--sage-subtle)] pt-3 border-t sage-divider">
                {consistency.basis}
              </p>
            </article>
          )}

          {/* 2. Change vs previous period */}
          {(isDemo || changeOk) && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Change vs. previous period
                </h2>
                {changeVsPrevious.status === "ok" ? (
                  <>
                    <p className="font-mono-num text-4xl font-semibold tracking-tight">
                      {changeVsPrevious.value.changePoints >= 0 ? "+" : ""}
                      {changeVsPrevious.value.changePoints} pts
                    </p>
                    <p className="text-sm text-[var(--sage-muted)] mt-1.5 font-mono-num">
                      {changeVsPrevious.value.previousPct}% before → {changeVsPrevious.value.currentPct}% now
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-semibold text-[var(--sage-text)]">
                      Too early to tell
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--sage-muted)] mt-1.5">
                      Need {changeVsPrevious.needed} (currently {changeVsPrevious.have}).
                    </p>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-snug text-[var(--sage-subtle)] pt-3 border-t sage-divider">
                {changeVsPrevious.basis}
              </p>
            </article>
          )}

          {/* 3. Streaks */}
          <article className="neo-card p-6 flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-2">
                Streaks
              </h2>
              <div className="flex items-baseline gap-6">
                <div>
                  <p className="font-mono-num text-4xl font-semibold tracking-tight">
                    {streaks.value.current}
                  </p>
                  <p className="text-xs text-[var(--sage-muted)] mt-1">Current days</p>
                </div>
                <div className="pl-6 border-l sage-divider">
                  <p className="font-mono-num text-2xl font-semibold tracking-tight text-[var(--sage-muted)]">
                    {streaks.value.longest}
                  </p>
                  <p className="text-xs text-[var(--sage-muted)] mt-1">Longest run</p>
                </div>
              </div>
            </div>
            <p className="text-[11px] leading-snug text-[var(--sage-subtle)] pt-3 border-t sage-divider">
              {streaks.basis}
            </p>
          </article>

          {/* 4. Best time window */}
          {(isDemo || bestTimeOk) && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4 md:col-span-2 lg:col-span-1">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Best time window
                </h2>
                {bestTimeWindow.status === "ok" ? (
                  <>
                    <p className="font-mono-num text-3xl font-semibold tracking-tight">
                      {bestTimeWindow.value.window}
                    </p>
                    <p className="text-sm text-[var(--sage-muted)] mt-1.5 font-mono-num">
                      {bestTimeWindow.value.completionRatePct}% finished · {bestTimeWindow.value.sessionsInWindow} of{" "}
                      {bestTimeWindow.value.totalStartedSessions} started sessions
                    </p>
                    {bestTimeWindow.value.allWindows.length > 1 && (
                      <div className="mt-4 flex flex-col gap-2">
                        {bestTimeWindow.value.allWindows.slice(0, 3).map((w) => (
                          <div key={w.window} className="text-[11px] text-[var(--sage-muted)]">
                            <div className="flex justify-between font-mono-num mb-1">
                              <span>{w.window}</span>
                              <span>
                                {w.completionRatePct}% ({w.sessions})
                              </span>
                            </div>
                            <div className="neo-well-sm h-2 w-full overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--sage-accent)]"
                                style={{ width: `${Math.max(4, w.completionRatePct)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-semibold text-[var(--sage-text)]">
                      Too early to tell
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--sage-muted)] mt-1.5">
                      Need {bestTimeWindow.needed} (currently {bestTimeWindow.have}).
                    </p>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-snug text-[var(--sage-subtle)] pt-3 border-t sage-divider">
                {bestTimeWindow.basis}
              </p>
            </article>
          )}

          {/* 5. Quiz average */}
          {(isDemo || quizOk) && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Quiz average
                </h2>
                {quizAverage.status === "ok" ? (
                  <>
                    <p className="font-mono-num text-4xl font-semibold tracking-tight">
                      {quizAverage.value.averagePct}%
                    </p>
                    <p className="text-sm text-[var(--sage-muted)] mt-1.5 font-mono-num">
                      Across {quizAverage.value.quizzes} completed quizzes
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-2xl font-semibold text-[var(--sage-text)]">
                      Too early to tell
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--sage-muted)] mt-1.5">
                      Need {quizAverage.needed} (currently {quizAverage.have}).
                    </p>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-snug text-[var(--sage-subtle)] pt-3 border-t sage-divider">
                {quizAverage.basis}
              </p>
            </article>
          )}

          {/* 6. Pledge amounts (secured, forfeited, at-risk + selected period forfeited) */}
          {showMoneyCard && (
            <article className="neo-card p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="text-xs font-medium text-[var(--sage-muted)] mb-3">
                  Pledge amounts
                </h2>
                <dl className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">Secured</dt>
                    <dd className="font-mono-num font-semibold text-[var(--sage-accent)]">
                      {formatNaira(ledgerSummary.value.securedMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">Forfeited (total)</dt>
                    <dd className="font-mono-num font-semibold text-[var(--sage-danger)]">
                      {formatNaira(ledgerSummary.value.forfeitedMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[var(--sage-muted)]">At risk</dt>
                    <dd className="font-mono-num font-semibold">
                      {formatNaira(ledgerSummary.value.atRiskMinor)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t sage-divider text-xs">
                    <dt className="text-[var(--sage-muted)]">Forfeited ({activeRange.label})</dt>
                    <dd className="font-mono-num font-medium">
                      {formatNaira(forfeited.value.forfeitedMinor)}
                    </dd>
                  </div>
                </dl>
              </div>
              <div className="pt-3 border-t sage-divider text-[11px] leading-snug text-[var(--sage-subtle)] flex flex-col gap-0.5">
                <p>{ledgerSummary.basis}</p>
                <p>Period forfeited: {forfeited.basis}</p>
              </div>
            </article>
          )}
        </div>
      )}

      {/* Subtle footer action for resetting New learner */}
      {!isDemo && (confirmed || draft) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onResetLearner}
            className="text-xs text-[var(--sage-subtle)] hover:text-[var(--sage-text)] underline underline-offset-4 cursor-pointer py-2"
          >
            Reset new learner profile
          </button>
        </div>
      )}
    </section>
  );
}
