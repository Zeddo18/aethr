"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { workoutId, workoutInteger, workoutName, workoutWeight } from "@/lib/workout-validation";

export type GymState = { error?: string; message?: string } | undefined;
async function auth() {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  return { db, user };
}
function refresh() { revalidatePath("/gym"); revalidatePath("/dashboard"); revalidatePath("/progress"); }

export async function startWorkout(_: GymState, form: FormData): Promise<GymState> {
  const title = workoutName(form.get("title"));
  if (!title) return { error: "Enter a workout name (up to 100 characters)." };
  const { db, user } = await auth();
  const { error } = await db.from("workout_sessions").insert({ user_id: user.id, title });
  if (error) return { error: "Couldn't start the workout. Try again." };
  refresh();
  return { message: "Workout started. Add your first set below." };
}

export async function addSet(_: GymState, form: FormData): Promise<GymState> {
  const sessionId = form.get("session_id");
  const name = workoutName(form.get("exercise_name"));
  const reps = workoutInteger(form.get("repetitions"));
  const weight = workoutWeight(form.get("weight_kg"));
  if (!workoutId(sessionId) || !name || reps === null || weight === null)
    return { error: "Enter a valid exercise, repetitions (1–100) and weight (0–10000 kg)." };
  const { db, user } = await auth();
  const { data: session, error: sessionError } = await db.from("workout_sessions")
    .select("id,finished_at").eq("id", sessionId).eq("user_id", user.id).maybeSingle();
  if (sessionError) return { error: "Couldn't check the workout. Try again." };
  if (!session || session.finished_at) return { error: "This workout isn't active." };
  const { data: sets, error: readError } = await db.from("workout_sets")
    .select("set_number").eq("session_id", sessionId).eq("user_id", user.id)
    .eq("exercise_name", name).order("set_number", { ascending: false }).limit(1);
  if (readError) return { error: "Unable to load previous sets." };
  const next = (sets?.[0]?.set_number ?? 0) + 1;
  if (next > 100) return { error: "Maximum of 100 sets per exercise." };
  const { error } = await db.from("workout_sets").insert({
    user_id: user.id, session_id: sessionId, exercise_name: name,
    set_number: next, repetitions: reps, weight_kg: weight,
  });
  if (error) return { error: "Unable to save set. Try again." };
  refresh();
  return { message: `Saved ${name}: set ${next}.` };
}

export async function deleteSet(_: GymState, form: FormData): Promise<GymState> {
  const id = form.get("id");
  if (!workoutId(id)) return { error: "Invalid workout set." };
  const { db, user } = await auth();
  const { data, error } = await db.from("workout_sets").delete()
    .eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
  if (error) return { error: "Couldn't remove the set. Try again." };
  if (!data) return { error: "This set is no longer available to remove. Reload the workout." };
  refresh();
  return { message: "Workout set removed." };
}

export async function finishWorkout(_: GymState, form: FormData): Promise<GymState> {
  const id = form.get("id");
  if (!workoutId(id)) return { error: "Invalid workout." };
  const { db, user } = await auth();
  const { data, error } = await db.from("workout_sessions").update({ finished_at: new Date().toISOString() })
    .eq("id", id).eq("user_id", user.id).is("finished_at", null).select("id").maybeSingle();
  if (error) return { error: "Couldn't finish the workout. Try again." };
  if (!data) return { error: "This workout is no longer active. Reload the page to see its current status." };
  refresh();
  return { message: "Workout finished and saved to history." };
}

export async function saveTemplate(_: GymState, form: FormData): Promise<GymState> {
  const title = workoutName(form.get("title"));
  const raw = String(form.get("exercises") ?? "");
  const lines = raw.split("\n").filter(line => line.trim());
  const parsed = lines.map(workoutName);
  if (parsed.some(name => name === null)) return { error: "Each exercise name must be 100 characters or fewer." };
  const names = [...new Map(parsed.filter((name): name is string => name !== null)
    .map(name => [name.toLowerCase(), name])).values()];
  if (!title || names.length < 1 || names.length > 20) return { error: "Enter a template name and 1–20 exercise names (one per line)." };
  const { db, user } = await auth();
  const { data: existing, error: searchError } = await db.from("exercises")
    .select("id,name").eq("user_id", user.id);
  if (searchError) return { error: "Couldn't load your exercises. The template wasn't created." };
  const ids: string[] = [];
  for (const name of names) {
    const item = existing?.find(e => e.name.toLowerCase() === name.toLowerCase());
    if (item) { ids.push(item.id); continue; }
    const { data, error: insertError } = await db.from("exercises")
      .insert({ user_id: user.id, name }).select("id").single();
    if (insertError || !data) return { error: "Couldn't save an exercise. The template wasn't created." };
    ids.push(data.id);
  }
  const { data: template, error } = await db.from("workout_templates")
    .insert({ user_id: user.id, name: title }).select("id").single();
  if (error || !template) return { error: "Unable to save template." };
  const { error: linkError } = await db.from("workout_template_exercises")
    .insert(ids.map((exercise_id, sort_order) => ({ template_id: template.id, exercise_id, sort_order })));
  if (linkError) {
    const { data: removed, error: cleanupError } = await db.from("workout_templates").delete()
      .eq("id", template.id).eq("user_id", user.id).select("id").maybeSingle();
    if (cleanupError || !removed) {
      refresh();
      return { error: "Couldn't attach exercises or confirm cleanup. Check your templates before retrying." };
    }
    return { error: "Couldn't attach exercises. The incomplete template was removed." };
  }
  refresh();
  return { message: "Template saved." };
}

export async function startFromTemplate(_: GymState, form: FormData): Promise<GymState> {
  const id = form.get("id");
  if (!workoutId(id)) return { error: "Invalid workout template." };
  const { db, user } = await auth();
  const { data: template, error: templateError } = await db.from("workout_templates")
    .select("name").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (templateError) return { error: "Couldn't load the template. Try again." };
  if (!template) return { error: "This workout template is no longer available." };
  const { error } = await db.from("workout_sessions").insert({ user_id: user.id, title: template.name });
  if (error) return { error: "Couldn't start the workout from this template. Try again." };
  refresh();
  return { message: "Workout started from template." };
}
