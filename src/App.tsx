import { useCallback, useEffect, useState } from "react";
import { TopBar, type Screen } from "./components/TopBar";
import { WelcomeView } from "./components/WelcomeView";
import { OnboardingView } from "./components/OnboardingView";
import { PlanPreviewView } from "./components/PlanPreviewView";
import { DashboardView } from "./components/DashboardView";
import { AskSagePanel } from "./components/AskSagePanel";
import type { AppStateResponse, LearnerMode, LearnerProfile } from "./types";

const THEME_STORAGE_KEY = "sage-theme";

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark") return true;
      if (saved === "light") return false;
      return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    } catch {
      return false;
    }
  });

  const [screen, setScreen] = useState<Screen>("welcome");
  const [appState, setAppState] = useState<AppStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [switchingMode, setSwitchingMode] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  const loadState = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/state", { credentials: "same-origin" });
      if (!res.ok) throw new Error("Unable to load Sage state.");
      const data = (await res.json()) as AppStateResponse;
      setAppState(data);
    } catch (e) {
      setError((e as Error).message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
  }, [loadState]);

  async function handleSwitchMode(mode: LearnerMode) {
    if (!appState || mode === appState.activeMode || switchingMode) return;
    setSwitchingMode(true);
    setError(null);
    try {
      const res = await fetch("/api/mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ mode }),
      });
      if (!res.ok) throw new Error("Could not switch learner mode.");
      const data = (await res.json()) as AppStateResponse;
      setAppState(data);
      // Keep user on a meaningful screen for the selected mode
      if (screen === "welcome") {
        setScreen("dashboard");
      } else if (screen === "plan") {
        const nextPayload = mode === "demo" ? data.demo : data.learner;
        if (!nextPayload.draft && !nextPayload.confirmed) {
          setScreen("dashboard");
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSwitchingMode(false);
    }
  }

  async function handleGeneratePlan(profile: Omit<LearnerProfile, "pledgeAmountMinor" | "currency">) {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/plan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(profile),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not generate plan.");
      setAppState(json.state as AppStateResponse);
      setScreen("plan");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleConfirmPlan() {
    setConfirming(true);
    setError(null);
    try {
      const res = await fetch("/api/plan/confirm", {
        method: "POST",
        credentials: "same-origin",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not confirm plan.");
      setAppState(json.state as AppStateResponse);
      setScreen("dashboard");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConfirming(false);
    }
  }

  async function handleResetLearner() {
    setError(null);
    try {
      const res = await fetch("/api/learner/reset", {
        method: "POST",
        credentials: "same-origin",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not reset profile.");
      setAppState(json.state as AppStateResponse);
      setScreen("onboarding");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const activeMode: LearnerMode = appState?.activeMode ?? "demo";
  const currentPayload = appState ? (activeMode === "demo" ? appState.demo : appState.learner) : null;
  const hasPlan = Boolean(currentPayload?.draft || currentPayload?.confirmed);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        screen={screen}
        onNavigate={(next) => {
          setError(null);
          setScreen(next);
        }}
        hasPlan={hasPlan}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        activeMode={activeMode}
        onSwitchMode={handleSwitchMode}
        switchingMode={switchingMode}
      />

      <main className="flex-1 w-full">
        {loading ? (
          <div className="w-full max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
            <div className="neo-card p-10 text-center text-sm text-[var(--sage-muted)]">
              Loading Sage...
            </div>
          </div>
        ) : !appState || !currentPayload ? (
          <div className="w-full max-w-[720px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
            <div className="neo-card p-8 text-center flex flex-col items-center gap-4">
              <p className="text-sm text-[var(--sage-danger)]">{error || "Could not load app state."}</p>
              <button
                type="button"
                onClick={loadState}
                className="neo-btn-primary px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Try again
              </button>
            </div>
          </div>
        ) : screen === "welcome" ? (
          <WelcomeView
            dark={dark}
            onStartOnboarding={async () => {
              if (activeMode !== "new") {
                await handleSwitchMode("new");
              }
              setScreen("onboarding");
            }}
            onOpenDemoDashboard={async () => {
              if (activeMode !== "demo") {
                await handleSwitchMode("demo");
              }
              setScreen("dashboard");
            }}
          />
        ) : screen === "onboarding" ? (
          <OnboardingView
            onComplete={handleGeneratePlan}
            generating={generating}
            error={error}
          />
        ) : screen === "plan" ? (
          <PlanPreviewView
            isDemo={currentPayload.isDemo}
            draft={currentPayload.draft}
            confirmed={currentPayload.confirmed}
            onConfirm={handleConfirmPlan}
            onRegenerate={handleGeneratePlan}
            onStartOnboarding={() => setScreen("onboarding")}
            onOpenDashboard={() => setScreen("dashboard")}
            busy={generating || confirming}
            error={error}
          />
        ) : (
          <DashboardView
            payload={currentPayload}
            onStartOnboarding={async () => {
              if (activeMode !== "new") {
                await handleSwitchMode("new");
              }
              setScreen("onboarding");
            }}
            onOpenPlan={() => setScreen("plan")}
            onAskSage={() => setAskOpen(true)}
            onResetLearner={handleResetLearner}
          />
        )}
      </main>

      <AskSagePanel
        open={askOpen}
        onOpen={() => setAskOpen(true)}
        onClose={() => setAskOpen(false)}
        activeMode={activeMode}
        onStateUpdated={(next) => setAppState(next)}
      />
    </div>
  );
}
