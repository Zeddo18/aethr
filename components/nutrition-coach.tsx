"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

export function NutritionCoach() {
  const [question, setQuestion] = useState("");
  const [includeDiary, setIncludeDiary] = useState(false);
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
      const response = await fetch("/api/coach/nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: question.trim(), includeDiary }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Nutrition Coach is unavailable.");
      setAnswer(data.answer);
      setNotice(data.notice || "");
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Nutrition Coach is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5" aria-label="Nutrition Coach">
      <header>
        <div className="flex items-center gap-2 text-accent">
          <Sparkles size={22} aria-hidden />
          <span className="text-sm">AETHR specialist coach</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-semibold">Nutrition Coach</h1>
        <p className="mt-2 text-sm text-muted">
          Ask for balanced meal ideas, nutrition explanations or help understanding food labels.
          English and Taglish are welcome.
        </p>
      </header>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-accent" size={20} aria-hidden />
          <p className="text-sm text-muted">
            Your question is sent to OpenAI for an answer. Your food diary is private by default. You choose whether
            to share the last seven days with the coach for this question. AETHR does not save chat history.
          </p>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <label htmlFor="nutrition-coach-question" className="label">What would you like help with?</label>
        <textarea
          id="nutrition-coach-question"
          value={question}
          onChange={event => setQuestion(event.target.value)}
          maxLength={800}
          rows={4}
          className="field"
          placeholder="Example: Suggest a balanced, affordable lunch using common Filipino foods."
          required
        />
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={includeDiary}
            onChange={event => setIncludeDiary(event.target.checked)}
            className="mt-1 size-4 accent-[var(--accent)]"
          />
          <span>
            Share my food diary from the last 7 days for this answer.
            <span className="mt-1 block text-xs text-muted">
              Only dates, meal types, food names, portions and logged nutrition values are sent to OpenAI for this answer. This choice resets when the page reloads.
            </span>
          </span>
        </label>
        <button type="submit" className="btn w-full" disabled={busy || !question.trim()}>
          <Send size={17} aria-hidden /> {busy ? "Thinking…" : "Ask Nutrition Coach"}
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
        Educational wellness guidance only, not medical advice. AETHR does not provide restrictive
        calorie targets, weight-loss or muscle-gain prescriptions, or nutrition targets for minors.
      </p>
    </section>
  );
}
