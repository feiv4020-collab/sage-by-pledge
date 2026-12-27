export type LearnerMode = "demo" | "new";

export type RangeKey = "this_week" | "last_week" | "last_7_days" | "this_month";

export type PlanDay = {
  day: number;
  title: string;
  objective: string;
  minutes: number;
  search_query: string;
};

export type PlanWeek = {
  theme: string;
  why: string;
  days: PlanDay[];
};

export type LearningPlan = {
  rationale: string;
  weeks: PlanWeek[];
};

export type PlanSource = "model" | "retry" | "fallback";

export type LearnerProfile = {
  name: string;
  goal: string;
  level: string;
  whyItMatters: string;
  dailyMinutes: number;
  bestTimeOfDay: string;
  mainDistraction: string;
  pastAttempts: string;
  pledgeAmount: string;
  pledgeAmountMinor: number;
  currency: "NGN";
};

export type StatOk<T> = {
  status: "ok";
  value: T;
  basis: string;
};

export type StatInsufficient = {
  status: "insufficient_data";
  needed: string;
  have: number;
  basis: string;
};

export type StatResult<T> = StatOk<T> | StatInsufficient;

export type RangeStats = {
  key: RangeKey;
  label: string;
  start: string;
  end: string;
  prev: { start: string; end: string };
  consistency: StatResult<{ completed: number; scheduled: number; ratePct: number }>;
  changeVsPrevious: StatResult<{ currentPct: number; previousPct: number; changePoints: number }>;
  forfeited: StatOk<{ forfeitedMinor: number; entries: number }>;
};

export type DashboardStats = {
  today: string;
  tz: string;
  ranges: Record<RangeKey, RangeStats>;
  streaks: StatOk<{ longest: number; current: number }>;
  bestTimeWindow: StatResult<{
    window: string;
    completionRatePct: number;
    sessionsInWindow: number;
    totalStartedSessions: number;
    allWindows: { window: string; completionRatePct: number; sessions: number }[];
  }>;
  quizAverage: StatResult<{ averagePct: number; quizzes: number }>;
  ledgerSummary: StatOk<{
    heldMinor: number;
    securedMinor: number;
    forfeitedMinor: number;
    releasedMinor: number;
    atRiskMinor: number;
  }>;
  sessionCount: number;
  resolvedCount: number;
};

export type ConfirmedPlanInfo = {
  plan: LearningPlan;
  source: PlanSource;
  confirmedAt: string;
  startDate: string;
  profile: LearnerProfile;
  extensionDays?: number;
};

export type DraftPlanInfo = {
  plan: LearningPlan;
  source: PlanSource;
  generatedAt: string;
  profile: LearnerProfile;
};

export type ModePayload = {
  isDemo: boolean;
  label: string;
  confirmed: ConfirmedPlanInfo | null;
  draft: DraftPlanInfo | null;
  todayLesson: (PlanDay & { weekNumber: number; weekTheme: string }) | null;
  stats: DashboardStats;
};

export type AppStateResponse = {
  activeMode: LearnerMode;
  today: string;
  tz: string;
  demo: ModePayload;
  learner: ModePayload;
};

export type OnboardingStepId =
  | "name"
  | "goal"
  | "level"
  | "whyItMatters"
  | "dailyMinutes"
  | "bestTimeOfDay"
  | "mainDistraction"
  | "pastAttempts"
  | "pledgeAmount";

export type ChatMessage = {
  id: string;
  role: "sage" | "user";
  text: string;
  stepId?: OnboardingStepId;
};

export type SageProposal = {
  kind: "reduce_daily_minutes" | "move_time_window" | "extend_deadline";
  value: string | number;
  reason: string;
};

export type SageFlag =
  | "distress"
  | "crisis"
  | "injection"
  | "money_action"
  | "personal"
  | "off_topic"
  | "too_long"
  | "number_check_fallback";

export type SageChatTurn = {
  role: "user" | "assistant";
  text: string;
};

export type SageChatReply = {
  answer: string;
  basis: string[];
  proposal?: SageProposal;
  toolsUsed: string[];
  flag?: SageFlag;
};

export type SagePanelMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  basis?: string[];
  proposal?: SageProposal;
  proposalStatus?: "pending" | "applied" | "dismissed";
  flag?: SageFlag;
  toolsUsed?: string[];
};

