import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import type { ChatMessage, LearnerProfile, OnboardingStepId } from "../types";

type StepDef = {
  id: OnboardingStepId;
  prompt: string;
  placeholder: string;
  chips?: { label: string; value: string }[];
  inputMode?: "text" | "numeric";
  allowCustom?: boolean;
};

const STEPS: StepDef[] = [
  {
    id: "name",
    prompt: "First, what should I call you?",
    placeholder: "Type your first name...",
    allowCustom: true,
  },
  {
    id: "goal",
    prompt: "What would you like to learn over the next four weeks?",
    placeholder: "e.g., Clear copywriting, Python basics, SQL, UI design...",
    chips: [
      { label: "Copywriting", value: "Clear, persuasive copywriting" },
      { label: "Python basics", value: "Python programming basics" },
      { label: "Data analysis", value: "Practical data analysis with spreadsheets and SQL" },
    ],
    allowCustom: true,
  },
  {
    id: "level",
    prompt: "Where are you starting from right now?",
    placeholder: "Choose a level below",
    chips: [
      { label: "Beginner", value: "Beginner" },
      { label: "Intermediate", value: "Intermediate" },
      { label: "Advanced", value: "Advanced" },
    ],
    allowCustom: false,
  },
  {
    id: "whyItMatters",
    prompt: "Why does learning this matter to you right now?",
    placeholder: "A short sentence is plenty...",
    chips: [
      { label: "Build a new career skill", value: "To build a practical skill for my career" },
      { label: "Ship a personal project", value: "To finish a small personal project" },
      { label: "Feel more confident", value: "To feel more confident working on this independently" },
    ],
    allowCustom: true,
  },
  {
    id: "dailyMinutes",
    prompt: "How many minutes can you realistically give on most days?",
    placeholder: "Choose minutes per day",
    chips: [
      { label: "15 min", value: "15" },
      { label: "30 min", value: "30" },
      { label: "45 min", value: "45" },
      { label: "60 min", value: "60" },
      { label: "90 min", value: "90" },
    ],
    inputMode: "numeric",
    allowCustom: false,
  },
  {
    id: "bestTimeOfDay",
    prompt: "What time of day usually works best for quiet focus?",
    placeholder: "e.g., 7am before work, evenings after dinner...",
    chips: [
      { label: "Early morning", value: "Early morning" },
      { label: "Lunchtime", value: "Lunchtime" },
      { label: "Afternoon", value: "Afternoon" },
      { label: "Evening (8pm–10pm)", value: "Evening (8pm–10pm)" },
    ],
    allowCustom: true,
  },
  {
    id: "mainDistraction",
    prompt: "What is your biggest distraction when it is time to study?",
    placeholder: "Be honest — naming it helps...",
    chips: [
      { label: "Social media", value: "Social media apps" },
      { label: "Phone notifications", value: "Phone notifications and messages" },
      { label: "Tiredness", value: "Feeling tired after the day" },
      { label: "Unclear next step", value: "Not knowing exactly what to study next" },
    ],
    allowCustom: true,
  },
  {
    id: "pastAttempts",
    prompt: "If you have tried learning this before, what stopped you?",
    placeholder: "e.g., Started too big, got busy after day 3...",
    chips: [
      { label: "Quit after a few days", value: "Started strong, then stopped after a few days" },
      { label: "Too many resources", value: "Got overwhelmed by too many tutorials at once" },
      { label: "Busy schedule", value: "My week got busy and I lost the routine" },
      { label: "First time trying", value: "This is my first serious try" },
    ],
    allowCustom: true,
  },
  {
    id: "pledgeAmount",
    prompt: "How much would you be comfortable putting on the line each week? Small amounts work best.",
    placeholder: "e.g., ₦500 / week or Just practice (₦0)",
    chips: [
      { label: "₦500 / week", value: "₦500 / week" },
      { label: "₦700 / week", value: "₦700 / week" },
      { label: "₦1,000 / week", value: "₦1,000 / week" },
      { label: "₦2,000 / week", value: "₦2,000 / week" },
      { label: "Just practice (₦0)", value: "₦0 / week" },
    ],
    allowCustom: true,
  },
];

interface OnboardingViewProps {
  onComplete: (profile: Omit<LearnerProfile, "pledgeAmountMinor" | "currency">) => Promise<void>;
  generating: boolean;
  error: string | null;
}

export function OnboardingView({ onComplete, generating, error }: OnboardingViewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<OnboardingStepId, string>>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "sage-0", role: "sage", text: STEPS[0].prompt, stepId: STEPS[0].id },
  ]);
  const [draft, setDraft] = useState("");
  const [reacting, setReacting] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentStep = STEPS[stepIndex];
  const progressPct = Math.round(((stepIndex + (generating ? 1 : 0)) / STEPS.length) * 100);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    if (currentStep?.allowCustom && !reacting && !generating) {
      inputRef.current?.focus();
    }
  }, [messages, reacting, generating, currentStep]);

  async function submitAnswer(rawValue: string, displayLabel?: string) {
    const cleaned = rawValue.trim();
    if (!cleaned || reacting || generating) return;

    const step = STEPS[stepIndex];
    const nextAnswers = { ...answers, [step.id]: cleaned };
    setAnswers(nextAnswers);
    setDraft("");

    const shownText = step.id === "dailyMinutes" ? `${cleaned} minutes` : displayLabel || cleaned;
    setMessages((prev) => [
      ...prev,
      { id: `user-${step.id}-${Date.now()}`, role: "user", text: shownText, stepId: step.id },
    ]);

    setReacting(true);
    let reaction = "";
    let resolvedAnswers = nextAnswers;
    try {
      const res = await fetch("/api/sage/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepId: step.id,
          answer: cleaned,
          learnerName: step.id === "name" ? "" : nextAnswers.name || "",
        }),
      });
      if (res.ok) {
        const json = await res.json();
        reaction = typeof json.reaction === "string" ? json.reaction : "";
        if (step.id === "name" && typeof json.extractedName === "string" && json.extractedName.trim()) {
          resolvedAnswers = { ...nextAnswers, name: json.extractedName.trim() };
          setAnswers(resolvedAnswers);
        }
      }
    } catch {
      reaction = "";
    } finally {
      setReacting(false);
    }

    const nextIndex = stepIndex + 1;
    if (nextIndex < STEPS.length) {
      const nextStep = STEPS[nextIndex];
      setMessages((prev) => [
        ...prev,
        ...(reaction ? [{ id: `react-${step.id}-${Date.now()}`, role: "sage" as const, text: reaction }] : []),
        { id: `sage-${nextIndex}-${Date.now()}`, role: "sage" as const, text: nextStep.prompt, stepId: nextStep.id },
      ]);
      setStepIndex(nextIndex);
      return;
    }

    // Completed all 9 fixed questions -> generate draft plan
    setMessages((prev) => [
      ...prev,
      ...(reaction ? [{ id: `react-${step.id}-${Date.now()}`, role: "sage" as const, text: reaction }] : []),
      {
        id: `sage-done-${Date.now()}`,
        role: "sage" as const,
        text: "Thank you. I am shaping your four-week plan now — nothing is confirmed until you say so.",
      },
    ]);

    const parsedMins = Number(resolvedAnswers.dailyMinutes);
    await onComplete({
      name: resolvedAnswers.name || "Learner",
      goal: resolvedAnswers.goal || "Learning goal",
      level: resolvedAnswers.level || "Beginner",
      whyItMatters: resolvedAnswers.whyItMatters || "To build a steady habit",
      dailyMinutes: Number.isFinite(parsedMins) && parsedMins >= 10 ? parsedMins : 30,
      bestTimeOfDay: resolvedAnswers.bestTimeOfDay || "Evening",
      mainDistraction: resolvedAnswers.mainDistraction || "Phone notifications",
      pastAttempts: resolvedAnswers.pastAttempts || "First try",
      pledgeAmount: resolvedAnswers.pledgeAmount || "₦0 / week",
    });
  }

  function handleBack() {
    if (stepIndex === 0 || reacting || generating) return;
    const prevIdx = stepIndex - 1;
    const prevStep = STEPS[prevIdx];
    const keepIndex = messages.findIndex((m) => m.role === "sage" && m.stepId === prevStep.id);
    if (keepIndex >= 0) {
      setMessages(messages.slice(0, keepIndex + 1));
    }
    setStepIndex(prevIdx);
    setDraft(answers[prevStep.id] || "");
  }

  function handleRestart() {
    if (reacting || generating) return;
    setStepIndex(0);
    setAnswers({});
    setDraft("");
    setMessages([{ id: `sage-0-${Date.now()}`, role: "sage", text: STEPS[0].prompt, stepId: STEPS[0].id }]);
  }

  return (
    <section className="sage-enter w-full max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-16">
      <div className="neo-card p-5 sm:p-8 flex flex-col">
        {/* Header & fixed-order progress */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
              Set up your learning plan
            </h1>
            <p className="text-xs text-[var(--sage-muted)] mt-1">
              Question {Math.min(stepIndex + 1, STEPS.length)} of {STEPS.length}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {stepIndex > 0 && !generating && (
              <button
                type="button"
                onClick={handleBack}
                disabled={reacting}
                aria-label="Previous question"
                className="neo-btn px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer min-h-[38px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestart}
              disabled={reacting || generating}
              aria-label="Restart onboarding"
              className="neo-btn px-3 py-2 text-xs font-medium flex items-center gap-1.5 cursor-pointer min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>
          </div>
        </div>

        {/* Soft inset progress bar */}
        <div
          className="neo-well-sm h-2.5 w-full overflow-hidden p-0.5 mb-6"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[var(--sage-accent)] transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        {/* Conversation history */}
        <div
          className="flex flex-col gap-3.5 min-h-[260px] max-h-[420px] overflow-y-auto pr-1 pb-2"
          aria-live="polite"
        >
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"} sage-enter`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] px-4 py-3 text-sm sm:text-[15px] leading-relaxed ${
                    isUser
                      ? "bg-[var(--sage-accent)] text-[var(--sage-accent-text)] rounded-2xl rounded-br-md"
                      : "neo-well-sm text-[var(--sage-text)] rounded-2xl rounded-bl-md"
                  }`}
                >
                  {!isUser && (
                    <span className="block text-[11px] font-medium text-[var(--sage-subtle)] mb-0.5">
                      Sage
                    </span>
                  )}
                  <p>{msg.text}</p>
                </div>
              </div>
            );
          })}

          {(reacting || generating) && (
            <div className="flex justify-start">
              <div className="neo-well-sm px-4 py-3 rounded-2xl rounded-bl-md text-sm text-[var(--sage-muted)]">
                {generating ? "Building your 28-day draft plan..." : "Noting that down..."}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mt-4 px-4 py-3 rounded-xl bg-[var(--sage-danger-soft)] text-[var(--sage-danger)] text-xs sm:text-sm">
            {error}
          </div>
        )}

        {/* Active reply area */}
        {!generating && (
          <div className="mt-5 pt-5 border-t sage-divider flex flex-col gap-3">
            {currentStep.chips && currentStep.chips.length > 0 && (
              <div className="flex flex-wrap gap-2.5" role="group" aria-label="Quick replies">
                {currentStep.chips.map((chip) => (
                  <button
                    key={chip.value}
                    type="button"
                    disabled={reacting}
                    onClick={() => submitAnswer(chip.value, chip.label)}
                    className="neo-btn px-4 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer min-h-[42px]"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {currentStep.allowCustom !== false && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitAnswer(draft);
                }}
                className="flex items-center gap-3"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  inputMode={currentStep.inputMode || "text"}
                  disabled={reacting}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={currentStep.placeholder}
                  aria-label={currentStep.prompt}
                  className="neo-input flex-1 px-4 py-3 text-sm sm:text-[15px] min-h-[46px]"
                />
                <button
                  type="submit"
                  disabled={reacting || !draft.trim()}
                  className="neo-btn-primary px-5 py-3 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[46px] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span>Send</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
