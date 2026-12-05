"use client";

import { useEffect, useId, useState } from "react";
import { CheckCircle2, Trash2 } from "lucide-react";
import { addSet, deleteSet, finishWorkout, saveTemplate, startFromTemplate, startWorkout } from "@/app/(app)/gym/actions";
import { MutationError, useMutationForm } from "@/components/mutation-feedback";

const rowActions = {
  remove: { action: deleteSet, label: "Remove", busy: "Removing…", icon: Trash2 },
  finish: { action: finishWorkout, label: "Finish", busy: "Finishing…", icon: CheckCircle2 },
  start: { action: startFromTemplate, label: "Start", busy: "Starting…" },
} as const;

export function WorkoutAction({ kind, id, name }: { kind: keyof typeof rowActions; id: string; name: string }) {
  const config = rowActions[kind];
  const Icon = "icon" in config ? config.icon : null;
  const { state, action, pending, onSubmit } = useMutationForm(config.action, undefined, true);
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-1">
      <input name="id" type="hidden" value={id} />
      <button type="submit" className="btn-ghost border border-line text-sm" disabled={pending}
        aria-label={`${config.label} ${name}`}>
        {Icon && <Icon size={17} aria-hidden />} {pending ? config.busy : config.label}
      </button>
      <MutationError state={state} />
    </form>
  );
}

type EntryProps = { sessionId: string; suggestedNames: string[]; lastExercise?: string };
export function StartWorkout() {
  const { state, action, pending: busy, onSubmit } = useMutationForm(startWorkout, () => setTitle(""));
  const [title, setTitle] = useState("");
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <label className="label" htmlFor="workout-title">Start a workout</label>
      <input id="workout-title" className="field" name="title" maxLength={100}
        placeholder="Upper body, full body, leg day…" required value={title} onChange={e => setTitle(e.target.value)} />
      <button className="btn w-full" disabled={busy}>{busy ? "Starting…" : "Start workout"}</button>
      {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      {state?.message && <p role="status" className="text-sm text-accent">{state.message}</p>}
    </form>
  );
}

export function SetEntry({ sessionId, suggestedNames, lastExercise }: EntryProps) {
  const { state, action, pending: busy, onSubmit } = useMutationForm(addSet, () => setReps("10"));
  const fieldId = useId();
  const [exercise, setExercise] = useState(lastExercise ?? "");
  const [reps, setReps] = useState("10");
  const [weight, setWeight] = useState("0");
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <h3 className="font-display text-lg font-semibold">Log a set</h3>
      <input type="hidden" name="session_id" value={sessionId} />
      <label className="label" htmlFor={`${fieldId}-exercise`}>Exercise</label>
      <input id={`${fieldId}-exercise`} list={`${fieldId}-options`} className="field" name="exercise_name"
        value={exercise} maxLength={100} onChange={e => setExercise(e.target.value)}
        placeholder="Squat, push-up, dumbbell press…" required />
      <datalist id={`${fieldId}-options`}>{suggestedNames.map(n => <option key={n} value={n} />)}</datalist>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor={`${fieldId}-reps`}>Repetitions</label>
          <input id={`${fieldId}-reps`} className="field" type="number" inputMode="numeric"
            name="repetitions" min={1} max={100} value={reps} onChange={e=>setReps(e.target.value)} required /></div>
        <div><label className="label" htmlFor={`${fieldId}-weight`}>Weight (kg)</label>
          <input id={`${fieldId}-weight`} className="field" type="number" inputMode="decimal" step="0.01"
            name="weight_kg" min={0} max={10000} value={weight} onChange={e=>setWeight(e.target.value)} required /></div>
      </div>
      <button disabled={busy} className="btn w-full">{busy ? "Saving…" : "Save set"}</button>
      {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      {state?.message && <p role="status" className="text-sm text-accent">{state.message}</p>}
    </form>
  );
}

export function TemplateEntry() {
  const [title, setTitle] = useState("");
  const [exercises, setExercises] = useState("");
  const { state, action, pending: busy, onSubmit } = useMutationForm(saveTemplate, () => {
    setTitle("");
    setExercises("");
  });
  return (
    <details className="rounded-2xl border border-line bg-surface">
      <summary className="cursor-pointer px-4 py-4 font-semibold">Create a workout template</summary>
      <form action={action} onSubmit={onSubmit} className="space-y-3 border-t border-line p-4">
        <label className="label" htmlFor="template-title">Template name</label>
        <input id="template-title" name="title" className="field" required maxLength={100} placeholder="Push day"
          value={title} onChange={e => setTitle(e.target.value)} />
        <label className="label" htmlFor="template-exercises">Exercises — one per line</label>
        <textarea id="template-exercises" name="exercises" rows={5} className="field" required
          value={exercises} onChange={e => setExercises(e.target.value)}
          placeholder={"Bench press\nIncline dumbbell press\nTriceps extension"} />
        <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save template"}</button>
        {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
        {state?.message && <p role="status" className="text-sm text-accent">{state.message}</p>}
      </form>
    </details>
  );
}

export function RestTimer() {
  const [seconds, setSeconds] = useState(0);
  const [until, setUntil] = useState<number | null>(null);
  useEffect(() => {
    if (until === null) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) setUntil(null);
    };
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [until]);
  return (
    <section aria-label="Rest timer" className="rounded-2xl border border-line bg-surface p-4">
      <h3 className="font-semibold">Rest timer</h3>
      <p role="timer" className="my-3 font-display text-3xl tabular-nums">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
      <div className="flex flex-wrap gap-2">
        {[60,90,120].map(n => <button type="button" key={n}
          onClick={() => {setSeconds(n);setUntil(Date.now()+n*1000);}}
          className="btn-ghost border border-line">{n}s</button>)}
        <button type="button" className="btn-ghost border border-line"
          onClick={() => {setUntil(null);setSeconds(0);}}>Reset</button>
      </div>
      <p className="mt-2 text-xs text-muted">Timer updates while this page stays open. It does not send background notifications.</p>
    </section>
  );
}
