"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

export function WorkoutCoach() {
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
      const response = await fetch("/api/coach/workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), includeHistory }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Workout Coach is unavailable.");
      setAnswer(data.answer);
      setNotice(data.notice || "");
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Workout Coach is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5" aria-label="Workout Coach">
      <header>
        <div className="flex items-center gap-2 text-accent">
          <Sparkles size={22} aria-hidden />
          <span className="text-sm">AETHR specialist coach</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold">Workout Coach</h1>
        <p className="mt-2 text-sm text-muted">
          Ask about strength training, exercise technique, recovery and balanced workout ideas.
          English and Taglish are welcome.
        </p>
      </header>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={20} aria-hidden />
          <p className="text-sm text-muted">
            Your workout history is private by default. Your question is sent to OpenAI.
            You choose whether to share recent workout titles and logged sets for this answer.
            AETHR does not save chat history.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <label htmlFor="workout-coach-question" className="label">What would you like help with?</label>
        <textarea
          id="workout-coach-question"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          maxLength={800}
          rows={4}
          className="field"
          placeholder="Example: Help me plan a balanced full-body routine with dumbbells."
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
            Share my workout history from the last 14 days for this answer.
            <span className="mt-1 block text-xs text-muted">
              Only workout titles, dates, completion status, exercise names, sets, reps and logged weights are sent. This choice resets when the page reloads.
            </span>
          </span>
        </label>
        <button type="submit" className="btn w-full" disabled={busy || !question.trim()}>
          <Send size={17} aria-hidden /> {busy ? "Thinking…" : "Ask Workout Coach"}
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
        Educational exercise guidance only, not medical advice. Do not train through pain.
        Stop an aggravating activity and seek qualified care for concerning symptoms.
      </p>
    </section>
  );
}
