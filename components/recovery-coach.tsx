"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

export function RecoveryCoach() {
  const [question, setQuestion] = useState("");
  const [includeHistory, setIncludeHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    setBusy(true);
    setError("");
    setAnswer("");
    setNotice("");
    try {
      const response = await fetch("/api/coach/recovery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), includeHistory }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Recovery Coach is unavailable.");
      setAnswer(data.answer);
      setNotice(data.notice || "");
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Recovery Coach is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5" aria-label="Recovery Coach">
      <header>
        <div className="flex items-center gap-2 text-accent">
          <Sparkles size={22} aria-hidden />
          <span className="text-sm">AETHR specialist coach</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold">Recovery Coach</h1>
        <p className="mt-2 text-sm text-muted">
          Ask about rest routines, sleep consistency, relaxation and balancing activity with recovery.
          English and Taglish are welcome.
        </p>
      </header>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={20} aria-hidden />
          <p className="text-sm text-muted">
            Your recovery journal is private by default. Your question is sent to OpenAI.
            You choose whether to share recent sleep-duration and wellness reflections for this answer.
            Journal notes and exact sleep timestamps are excluded. AETHR does not save chat history.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <label htmlFor="recovery-coach-question" className="label">What would you like help with?</label>
        <textarea
          id="recovery-coach-question"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          maxLength={800}
          rows={4}
          className="field"
          placeholder="Example: What are some gentle ways to wind down after a busy day?"
          required
        />
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={includeHistory}
            onChange={event => setIncludeHistory(event.target.checked)}
            className="mt-1 size-4 accent-[var(--accent)]"
          />
          <span>
            Share my recovery journal from the last 14 days for this answer.
            <span className="mt-1 block text-xs text-muted">
              Only date, sleep duration, energy, rest feeling and activity feeling are sent. Notes and exact sleep timestamps are excluded. This choice resets when the page reloads.
            </span>
          </span>
        </label>
        <button type="submit" className="btn w-full" disabled={busy || !question.trim()}>
          <Send size={17} aria-hidden /> {busy ? "Thinking…" : "Ask Recovery Coach"}
        </button>
      </form>

      {error && <p role="alert" className="rounded-xl border border-line p-4 text-sm text-red-400">{error}</p>}
      {answer && (
        <section className="rounded-2xl border border-line bg-surface p-5" aria-label="Coach response">
          <div className="mb-3 flex items-center gap-2 text-accent">
            <MessageCircle size={18} aria-hidden />
            <h2 className="font-semibold">Coach response</h2>
          </div>
          <p className="whitespace-pre-wrap text-sm leading-7">{answer}</p>
          {notice && <p className="mt-4 border-t border-line pt-3 text-xs text-muted">{notice}</p>}
        </section>
      )}

      <p className="text-xs leading-5 text-muted">
        Educational wellness guidance only, not medical or mental-health care.
        For persistent or concerning symptoms, speak with a qualified healthcare professional.
      </p>
    </section>
  );
}
