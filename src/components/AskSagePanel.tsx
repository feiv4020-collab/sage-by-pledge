import { useEffect, useRef, useState } from "react";
import { Check, MessageCircle, Send, X } from "lucide-react";
import type {
  AppStateResponse,
  LearnerMode,
  SageChatReply,
  SageChatTurn,
  SagePanelMessage,
  SageProposal,
} from "../types";

const DEMO_SUGGESTED_QUESTIONS = [
  "How did I do this week?",
  "When should I study?",
  "Why was I charged for Tuesday?",
];

const NEW_SUGGESTED_QUESTIONS = [
  "How does Pledge work?",
  "Can I change my plan?",
];

function formatProposalTitle(p: SageProposal): string {
  if (p.kind === "reduce_daily_minutes") return `Lower daily limit to ${p.value} minutes`;
  if (p.kind === "move_time_window") return `Move study window to ${p.value}`;
  return `Extend deadline by ${p.value} ${Number(p.value) === 1 ? "day" : "days"}`;
}

function SageAvatar({ soft = false }: { soft?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-display font-bold select-none ${
        soft
          ? "bg-[var(--sage-accent-soft)] text-[var(--sage-accent)]"
          : "neo-well-sm text-[var(--sage-accent)]"
      }`}
    >
      S
    </span>
  );
}

interface AskSagePanelProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  activeMode: LearnerMode;
  onStateUpdated: (next: AppStateResponse) => void;
}

export function AskSagePanel({
  open,
  onOpen,
  onClose,
  activeMode,
  onStateUpdated,
}: AskSagePanelProps) {
  const [messages, setMessages] = useState<SagePanelMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const isCareFlag =
    lastAssistant?.flag === "distress" || lastAssistant?.flag === "crisis";
  const suggestedQuestions =
    activeMode === "new" ? NEW_SUGGESTED_QUESTIONS : DEMO_SUGGESTED_QUESTIONS;

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    if (!sending) inputRef.current?.focus();
  }, [open, messages, sending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sending) return;

    setError(null);
    const history: SageChatTurn[] = messages.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const userMsg: SagePanelMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/sage/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ message: text, history }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Sage could not reply right now.");
      }
      const reply = json as SageChatReply;
      const assistantMsg: SagePanelMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: reply.answer,
        basis: Array.isArray(reply.basis) ? reply.basis : [],
        proposal: reply.proposal,
        proposalStatus: reply.proposal ? "pending" : undefined,
        flag: reply.flag,
        toolsUsed: reply.toolsUsed,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      setError((e as Error).message || "Sage could not reply right now.");
    } finally {
      setSending(false);
    }
  }

  async function handleConfirmProposal(msgId: string, proposal: SageProposal) {
    if (applyingId) return;
    setApplyingId(msgId);
    setError(null);
    try {
      const res = await fetch("/api/sage/apply-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(proposal),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Could not apply this change.");
      }
      if (json.state) onStateUpdated(json.state as AppStateResponse);
      setMessages((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, proposalStatus: "applied" } : m))
      );
    } catch (e) {
      setError((e as Error).message || "Could not apply this change.");
    } finally {
      setApplyingId(null);
    }
  }

  function handleDismissProposal(msgId: string) {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, proposalStatus: "dismissed" } : m))
    );
  }

  return (
    <>
      {/* Persistent floating Ask Sage button accessible from any screen */}
      {!open && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open Ask Sage"
          className="neo-btn-primary fixed bottom-5 right-5 z-40 px-5 py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer min-h-[46px]"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Ask Sage</span>
        </button>
      )}

      {/* Overlay panel */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/25 dark:bg-black/45 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Sage"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <aside className="sage-enter neo-card w-full sm:max-w-[430px] h-full sm:h-[min(680px,calc(100vh-2rem))] sm:my-auto rounded-none sm:rounded-[20px] flex flex-col overflow-hidden">
            {/* Panel header */}
            <div className="px-5 py-4 border-b sage-divider flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <SageAvatar />
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold leading-tight truncate">
                    Ask Sage
                  </h2>
                  <p className="text-[11px] text-[var(--sage-subtle)] truncate">
                    {activeMode === "demo"
                      ? "Demo learner · sample data, not your own activity"
                      : "New learner · no history yet"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask Sage"
                className="neo-btn w-9 h-9 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4"
              aria-live="polite"
            >
              {messages.length === 0 && (
                <div className="neo-well-sm p-4 flex items-start gap-3">
                  <SageAvatar />
                  <p className="text-sm leading-relaxed text-[var(--sage-muted)]">
                    {activeMode === "new"
                      ? "Once you've studied for a few days, I can show you real trends. For now I can explain how Pledge works or adjust your plan."
                      : "Ask about your progress, best study window, money rules, or a lighter plan. Every number comes directly from your stats."}
                  </p>
                </div>
              )}

              {messages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end sage-enter">
                      <div className="max-w-[85%] px-4 py-2.5 text-sm leading-relaxed bg-[var(--sage-accent)] text-[var(--sage-accent-text)] rounded-2xl rounded-br-md">
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  );
                }

                const careStyle = msg.flag === "distress" || msg.flag === "crisis";
                return (
                  <div key={msg.id} className="flex items-start gap-2.5 sage-enter">
                    <SageAvatar soft={careStyle} />
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                      <div
                        className={`px-4 py-3 text-sm leading-relaxed rounded-2xl rounded-bl-md ${
                          careStyle
                            ? "bg-[var(--sage-accent-soft)] text-[var(--sage-text)] py-3.5"
                            : "neo-well-sm text-[var(--sage-text)]"
                        }`}
                      >
                        <p className="whitespace-pre-line">{msg.text}</p>
                      </div>

                      {msg.basis && msg.basis.length > 0 && (
                        <p className="text-[11px] leading-snug text-[var(--sage-subtle)] px-1">
                          {msg.basis.join(" · ")}
                        </p>
                      )}

                      {msg.proposal && (
                        <div className="neo-card-sm p-3.5 flex flex-col gap-2.5">
                          <div>
                            <p className="text-xs font-semibold text-[var(--sage-text)]">
                              Suggested change: {formatProposalTitle(msg.proposal)}
                            </p>
                            {msg.proposal.reason && (
                              <p className="text-xs text-[var(--sage-muted)] mt-1 leading-relaxed">
                                {msg.proposal.reason}
                              </p>
                            )}
                          </div>

                          {msg.proposalStatus === "applied" ? (
                            <p className="text-xs font-medium text-[var(--sage-accent)] flex items-center gap-1.5">
                              <Check className="w-3.5 h-3.5" />
                              <span>Applied to your plan</span>
                            </p>
                          ) : msg.proposalStatus === "dismissed" ? (
                            <p className="text-xs text-[var(--sage-subtle)]">Dismissed</p>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={applyingId === msg.id}
                                onClick={() => handleConfirmProposal(msg.id, msg.proposal!)}
                                className="neo-btn-primary px-3.5 py-2 text-xs font-semibold cursor-pointer min-h-[36px] disabled:opacity-60"
                              >
                                {applyingId === msg.id ? "Applying..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                disabled={applyingId === msg.id}
                                onClick={() => handleDismissProposal(msg.id)}
                                className="neo-btn px-3.5 py-2 text-xs font-medium cursor-pointer min-h-[36px] disabled:opacity-60"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-2.5 sage-enter">
                  <SageAvatar />
                  <div className="neo-well-sm px-4 py-3 rounded-2xl rounded-bl-md flex items-center gap-1.5 text-xs text-[var(--sage-muted)]">
                    <span>Sage is thinking</span>
                    <span className="inline-flex gap-1 ml-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-subtle)] animate-pulse" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-subtle)] animate-pulse [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sage-subtle)] animate-pulse [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}

              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-[var(--sage-danger-soft)] text-[var(--sage-danger)] text-xs">
                  {error}
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Suggested questions + composer */}
            <div className="px-5 pt-3 pb-4 border-t sage-divider flex flex-col gap-3 shrink-0">
              {!isCareFlag && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending}
                      onClick={() => sendMessage(q)}
                      className="neo-btn px-3 py-1.5 text-xs font-medium text-[var(--sage-text)] cursor-pointer min-h-[34px] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Sage a question..."
                  aria-label="Ask Sage a question"
                  className="neo-input flex-1 px-3.5 py-2.5 text-sm min-h-[44px]"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="neo-btn-primary px-4 py-2.5 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
