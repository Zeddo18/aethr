"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

export function ProgressCoach() {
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
      const response = await fetch("/api/coach/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), includeHistory }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Progress Coach is unavailable.");
      setAnswer(data.answer);
      setNotice(data.notice || "");
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Progress Coach is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5" aria-label="Progress Coach">
      <header>
        <div className="flex items-center gap-2 text-accent">
          <Sparkles size={22} aria-hidden />
          <span className="text-sm">AETHR specialist coach</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold">Progress Coach</h1>
        <p className="mt-2 text-sm text-muted">
          Reflect on your habits across food logging, workouts and movement.
          Get practical, balanced ideas without streak pressure or rankings.
          English and Taglish are welcome.
        </p>
      </header>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={20} aria-hidden />
          <p className="text-sm text-muted">
            Your progress data is private by default. Your question is sent to OpenAI.
            You choose whether to share a four-week aggregate summary for this answer.
            Raw meal, workout and activity records are summarized on the server first.
            AETHR does not save chat history.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <label htmlFor="progress-coach-question" className="label">What would you like help with?</label>
        <textarea
          id="progress-coach-question"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          maxLength={800}
          rows={4}
          className="field"
          placeholder="Example: Help me choose one realistic habit to focus on this week."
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
            Share my four-week progress summary for this answer.
            <span className="mt-1 block text-xs text-muted">
              Only weekly counts for food-logging days, completed workouts and movement sessions/minutes/distance are sent. No food names, calories, exercise names, sets, GPS or notes. This choice resets when the page reloads.
            </span>
          </span>
        </label>
        <button type="submit" className="btn w-full" disabled={busy || !question.trim()}>
          <Send size={17} aria-hidden /> {busy ? "Thinking…" : "Ask Progress Coach"}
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
        Educational habit-reflection guidance only, not medical advice.
        Your progress is personal; there are no required streaks or performance rankings.
      </p>
    </section>
  );
}
