"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { deleteEntry, editEntry } from "@/app/(app)/nutrition/actions";
import { MutationError, useMutationForm } from "@/components/mutation-feedback";

export type DiaryEntry = {
  id: string; meal: string; name: string; amount_g: number | null;
  calories: number; protein_g: number; carbs_g: number; fat_g: number;
};

const nutritionFields = [
  ["amount_g", "Amount (g)"], ["calories", "Calories"], ["protein_g", "Protein (g)"],
  ["carbs_g", "Carbs (g)"], ["fat_g", "Fat (g)"],
] as const;

function EditFood({ entry, date, close }: { entry: DiaryEntry; date: string; close: () => void }) {
  const [name, setName] = useState(entry.name);
  const [meal, setMeal] = useState(entry.meal);
  const [numbers, setNumbers] = useState(() => Object.fromEntries(
    nutritionFields.map(([key]) => [key, String(entry[key] ?? "")]),
  ));
  const { state, action, pending, onSubmit } = useMutationForm(editEntry, close, true);

  return (
    <form action={action} onSubmit={onSubmit} className="grid grid-cols-2 gap-3 border-t border-line pt-3">
      <input type="hidden" name="id" value={entry.id} />
      <input type="hidden" name="date" value={date} />
      <label className="col-span-2 text-sm">Food name
        <input name="name" className="field" required maxLength={120} value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label className="text-sm">Meal
        <select name="meal" className="field" value={meal} onChange={e => setMeal(e.target.value)}>
          <option value="breakfast">Breakfast</option><option value="lunch">Lunch</option>
          <option value="dinner">Dinner</option><option value="snack">Snack</option>
        </select>
      </label>
      {nutritionFields.map(([key, label]) => (
        <label key={key} className="min-w-0 text-sm">{label}
          <input name={key} className="field" inputMode="decimal" required={key === "calories"}
            value={numbers[key]} onChange={e => setNumbers(previous => ({ ...previous, [key]: e.target.value }))} />
        </label>
      ))}
      <div className="col-span-2 space-y-2">
        <MutationError state={state} />
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
          <button className="btn-ghost" type="button" onClick={close} disabled={pending}>Cancel</button>
        </div>
      </div>
    </form>
  );
}

export function FoodEntry({ entry, date }: { entry: DiaryEntry; date: string }) {
  const [editing, setEditing] = useState(false);
  const remove = useMutationForm(deleteEntry, undefined, true);
  return (
    <li className="space-y-3 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words">{entry.name}</p>
          <p className="text-xs text-muted">
            {entry.amount_g ? `${entry.amount_g} g · ` : ""}
            P {Math.round(entry.protein_g)} · C {Math.round(entry.carbs_g)} · F {Math.round(entry.fat_g)}
          </p>
        </div>
        <span className="shrink-0 text-sm">{Math.round(entry.calories)} kcal</span>
      </div>
      {editing ? <EditFood entry={entry} date={date} close={() => setEditing(false)} /> : (
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" type="button" aria-label={`Edit ${entry.name}`}
            disabled={remove.pending} onClick={() => setEditing(true)}>Edit</button>
          <form action={remove.action} onSubmit={remove.onSubmit}>
            <input type="hidden" name="id" value={entry.id} />
            <button className="btn-ghost" aria-label={`Delete ${entry.name}`} disabled={remove.pending}>
              <Trash2 size={18} aria-hidden /> {remove.pending ? "Deleting…" : "Delete"}
            </button>
          </form>
        </div>
      )}
      <MutationError state={remove.state} />
    </li>
  );
}
