import { Moon, Sun } from "lucide-react";
import type { LearnerMode } from "../types";

export type Screen = "welcome" | "onboarding" | "plan" | "dashboard";

interface TopBarProps {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  hasPlan: boolean;
  dark: boolean;
  onToggleTheme: () => void;
  activeMode: LearnerMode;
  onSwitchMode: (mode: LearnerMode) => void;
  switchingMode: boolean;
}

const NAV_ITEMS: { id: Screen; label: string }[] = [
  { id: "welcome", label: "Welcome" },
  { id: "onboarding", label: "Onboarding" },
  { id: "plan", label: "Plan" },
  { id: "dashboard", label: "Dashboard" },
];

export function TopBar({
  screen,
  onNavigate,
  hasPlan,
  dark,
  onToggleTheme,
  activeMode,
  onSwitchMode,
  switchingMode,
}: TopBarProps) {
  return (
    <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5">
      <header className="flex items-center justify-between gap-4 sm:gap-8 pb-4 border-b sage-divider">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate("welcome")}
          className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--sage-accent)] rounded"
        >
          Sage
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active = screen === item.id;
            const muted = item.id === "plan" && !hasPlan;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors border-b-2 ${
                  active
                    ? "border-[var(--sage-accent)] text-[var(--sage-text)] font-semibold"
                    : muted
                      ? "border-transparent text-[var(--sage-subtle)] hover:text-[var(--sage-text)]"
                      : "border-transparent text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary utility action (Light/Dark toggle) */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
          className="neo-btn px-3.5 py-2 flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{dark ? "Light" : "Dark"}</span>
        </button>
      </header>

      {/* Mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-between gap-2 pt-3 pb-1 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const active = screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 px-3 py-2 text-xs font-medium rounded-lg cursor-pointer min-h-[40px] ${
                active
                  ? "neo-well-sm text-[var(--sage-accent)] font-semibold"
                  : "text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Workspace toolbar: visible Demo learner / New learner switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4">
        <div
          className="neo-well-sm p-1 inline-flex items-center gap-1"
          role="group"
          aria-label="Learner mode"
        >
          <button
            type="button"
            disabled={switchingMode}
            onClick={() => onSwitchMode("demo")}
            className={`px-3.5 py-2 text-xs font-medium rounded-[9px] whitespace-nowrap shrink-0 cursor-pointer transition-all min-h-[36px] ${
              activeMode === "demo"
                ? "neo-btn text-[var(--sage-text)] font-semibold"
                : "text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
            }`}
          >
            Demo learner
          </button>
          <button
            type="button"
            disabled={switchingMode}
            onClick={() => onSwitchMode("new")}
            className={`px-3.5 py-2 text-xs font-medium rounded-[9px] whitespace-nowrap shrink-0 cursor-pointer transition-all min-h-[36px] ${
              activeMode === "new"
                ? "neo-btn text-[var(--sage-text)] font-semibold"
                : "text-[var(--sage-muted)] hover:text-[var(--sage-text)]"
            }`}
          >
            New learner
          </button>
        </div>

        <p className="text-xs text-[var(--sage-muted)]">
          {activeMode === "demo"
            ? "Demo learner · 21 days of sample history loaded"
            : "New learner · fresh profile with no history yet"}
        </p>
      </div>
    </div>
  );
}
