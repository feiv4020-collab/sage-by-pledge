import { useState } from "react";
import { Check, SlidersHorizontal, ArrowRight, RotateCcw } from "lucide-react";
import type { ConfirmedPlanInfo, DraftPlanInfo, LearnerProfile } from "../types";

interface PlanPreviewViewProps {
  isDemo: boolean;
  draft: DraftPlanInfo | null;
  confirmed: ConfirmedPlanInfo | null;
  onConfirm: () => Promise<void>;
  onRegenerate: (profile: Omit<LearnerProfile, "pledgeAmountMinor" | "currency">) => Promise<void>;
  onStartOnboarding: () => void;
  onOpenDashboard: () => void;
  busy: boolean;
  error: string | null;
}

const MINUTE_OPTIONS = [15, 30, 45, 60, 90];

export function PlanPreviewView({
  isDemo,
  draft,
  confirmed,
  onConfirm,
  onRegenerate,
  onStartOnboarding,
  onOpenDashboard,
  busy,
  error,
}: PlanPreviewViewProps) {
  const [activeWeek, setActiveWeek] = useState(0);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const active = draft || confirmed;
  const isDraft = Boolean(draft);

  const [goalInput, setGoalInput] = useState(active?.profile.goal || "");
  const [minutesInput, setMinutesInput] = useState(active?.profile.dailyMinutes || 30);

  if (!active) {
    return (
      <section className="sage-enter w-full max-w-[820px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16">
        <div className="neo-card p-8 sm:p-12 text-center flex flex-col items-center">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-3">
            No learning plan yet
          </h1>
          <p className="text-sm sm:text-base text-[var(--sage-muted)] max-w-md mb-8">
            Answer nine short questions and Sage will draft a calm four-week plan tailored to your daily time.
          </p>
          <button
            type="button"
            onClick={onStartOnboarding}
            className="neo-btn-primary px-6 py-3 text-sm font-semibold flex items-center gap-2 cursor-pointer min-h-[46px]"
          >
            <span>Start onboarding</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    );
  }

  const week = active.plan.weeks[activeWeek] || active.plan.weeks[0];

  function openAdjust() {
    setGoalInput(active!.profile.goal);
    setMinutesInput(active!.profile.dailyMinutes);
    setAdjustOpen((prev) => !prev);
  }

  async function handleRegenerate(e: React.FormEvent) {
    e.preventDefault();
    const cleanedGoal = goalInput.trim();
    if (!cleanedGoal) return;
    await onRegenerate({
      name: active!.profile.name,
      goal: cleanedGoal,
      level: active!.profile.level,
      whyItMatters: active!.profile.whyItMatters,
      dailyMinutes: minutesInput,
      bestTimeOfDay: active!.profile.bestTimeOfDay,
      mainDistraction: active!.profile.mainDistraction,
      pastAttempts: active!.profile.pastAttempts,
      pledgeAmount: active!.profile.pledgeAmount,
    });
    setAdjustOpen(false);
    setActiveWeek(0);
  }

  return (
    <section className="sage-enter w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-16">
      <div className="neo-card p-6 sm:p-8 lg:p-10">
        {/* Top context line */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs text-[var(--sage-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span>{isDemo ? "Demo learner" : isDraft ? "Draft preview (not yet confirmed)" : "Confirmed plan"}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{active.profile.dailyMinutes} min/day max</span>
            <span aria-hidden="true">·</span>
            <span>{active.profile.level}</span>
          </div>
          {isDemo && <span>Sample data for walkthrough</span>}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b sage-divider">
          <div className="max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              {active.profile.goal}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--sage-muted)]">
              {active.plan.rationale}
            </p>
            <p className="mt-3 text-xs sm:text-sm font-medium text-[var(--sage-accent)]">
              Your plan runs as four 7-day pledge cycles
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!isDemo && isDraft && (
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className="neo-btn-primary px-6 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px] disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                <span>{busy ? "Saving..." : "Confirm plan"}</span>
              </button>
            )}

            {!isDemo && !isDraft && confirmed && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="neo-btn-primary px-6 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                <span>Open dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {!isDemo && (
              <button
                type="button"
                disabled={busy}
                onClick={openAdjust}
                className="neo-btn px-5 py-3 text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Adjust</span>
              </button>
            )}

            {isDemo && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="neo-btn-primary px-6 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[44px]"
              >
                <span>View dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Fallback notice required by spec */}
        {active.source === "fallback" && (
          <div className="mt-5 px-4 py-3 rounded-xl bg-[var(--sage-warn-soft)] text-[var(--sage-warn)] text-sm font-medium">
            I built a simple starter plan.
          </div>
        )}

        {error && (
          <div className="mt-5 px-4 py-3 rounded-xl bg-[var(--sage-danger-soft)] text-[var(--sage-danger)] text-sm">
            {error}
          </div>
        )}

        {/* Inline adjust drawer */}
        {adjustOpen && !isDemo && (
          <form
            onSubmit={handleRegenerate}
            className="sage-enter mt-6 neo-well p-5 sm:p-6 flex flex-col gap-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="adjust-goal" className="block text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Learning goal
                </label>
                <input
                  id="adjust-goal"
                  type="text"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="neo-input w-full px-4 py-3 text-sm min-h-[44px]"
                  placeholder="Update your goal..."
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--sage-muted)] mb-2">
                  Daily minutes
                </span>
                <div className="flex flex-wrap gap-2">
                  {MINUTE_OPTIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutesInput(m)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap cursor-pointer min-h-[40px] font-mono-num ${
                        minutesInput === m
                          ? "neo-btn-primary font-semibold"
                          : "neo-btn"
                      }`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={busy || !goalInput.trim()}
                className="neo-btn-primary px-5 py-2.5 text-sm font-semibold flex items-center gap-2 cursor-pointer min-h-[42px] disabled:opacity-60"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{busy ? "Regenerating..." : "Regenerate draft"}</span>
              </button>
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                className="neo-btn px-4 py-2.5 text-sm font-medium cursor-pointer min-h-[42px]"
              >
                Cancel
              </button>
              <span className="text-xs text-[var(--sage-subtle)]">
                Your plan is not confirmed until you press Confirm plan.
              </span>
            </div>
          </form>
        )}

        {/* Four week tabs */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="neo-well-sm p-1 inline-flex flex-wrap items-center gap-1" role="tablist" aria-label="Plan weeks">
            {active.plan.weeks.map((w, idx) => (
              <button
                key={w.theme + idx}
                type="button"
                role="tab"
                aria-selected={activeWeek === idx}
                onClick={() => setActiveWeek(idx)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-[9px] whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] transition-all ${
                  activeWeek === idx
                    ? "neo-btn text-[var(--sage-text)] font-semibold"
                    : "text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
                }`}
              >
                Week {idx + 1}
              </button>
            ))}
          </div>

          <p className="text-xs text-[var(--sage-muted)]">
            <span className="font-semibold text-[var(--sage-text)]">{week.theme}</span>
            <span aria-hidden="true"> · </span>
            {week.why}
          </p>
        </div>

        {/* 7 day cards */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {week.days.map((day) => (
            <article key={day.day} className="neo-card-sm p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--sage-subtle)] mb-2">
                  <span className="font-mono-num">Day {day.day}</span>
                  <span className="font-mono-num">{day.minutes} min</span>
                </div>
                <h2 className="font-display text-base font-semibold leading-snug mb-2">
                  {day.title}
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--sage-muted)]">
                  {day.objective}
                </p>
              </div>
              <p className="text-[11px] text-[var(--sage-subtle)] pt-3 border-t sage-divider truncate" title={day.search_query}>
                Search: {day.search_query}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
