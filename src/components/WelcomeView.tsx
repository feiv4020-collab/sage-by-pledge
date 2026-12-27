import { ArrowRight } from "lucide-react";

interface WelcomeViewProps {
  dark: boolean;
  onStartOnboarding: () => void;
  onOpenDemoDashboard: () => void;
}

export function WelcomeView({ dark, onStartOnboarding, onOpenDemoDashboard }: WelcomeViewProps) {
  return (
    <section className="sage-enter w-full max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 sm:pt-14 sm:pb-24">
      <div className="neo-card px-6 py-10 sm:px-14 sm:py-16 text-center flex flex-col items-center">
        <div className="mb-8 sm:mb-10 w-full flex justify-center">
          <img
            key={dark ? "dark-logo" : "light-logo"}
            src={dark ? "/pledge-logo-animated-dark.svg" : "/pledge-logo-animated.svg"}
            alt="Pledge"
            referrerPolicy="no-referrer"
            className="h-10 sm:h-12 w-auto select-none"
          />
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15] max-w-xl mb-5">
          Meet Sage, your calm learning coach.
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-[var(--sage-muted)] max-w-lg mb-10">
          I help you turn one learning goal into a gentle four-week plan you can actually keep.
          When the data is thin, I will tell you plainly instead of guessing.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
          <button
            type="button"
            onClick={onStartOnboarding}
            className="neo-btn-primary px-7 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
          >
            <span>Start onboarding</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenDemoDashboard}
            className="neo-btn px-7 py-3.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
          >
            Open demo dashboard
          </button>
        </div>

        <p className="mt-8 text-xs text-[var(--sage-subtle)]">
          Nine short questions · Four 7-day pledge cycles · Honest progress tracking
        </p>
      </div>
    </section>
  );
}
