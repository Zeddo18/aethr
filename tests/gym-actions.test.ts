import { beforeEach, expect, it, vi } from "vitest";
import { addSet, deleteSet, finishWorkout, saveTemplate, startFromTemplate, startWorkout } from "../app/(app)/gym/actions";

const { from, revalidate } = vi.hoisted(() => ({ from: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "owner" } } }) }, from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidate }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const id = "11111111-1111-4111-8111-111111111111";
function form(values: Record<string, string> = {}) {
  const fields = new FormData();
  for (const [key, value] of Object.entries({ id, ...values })) fields.set(key, value);
  return fields;
}

function query(data: unknown, error: unknown = null) {
  return {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), is: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(), delete: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data, error }), insert: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data, error }), single: vi.fn().mockResolvedValue({ data, error }),
    then: (resolve: (value: { data: unknown; error: unknown }) => unknown) => Promise.resolve({ data, error }).then(resolve),
  };
}

beforeEach(() => vi.resetAllMocks());

it("removes an owned set and refreshes workout and progress views only on confirmation", async () => {
  const db = query({ id });
  from.mockReturnValue(db);
  expect(await deleteSet(undefined, form())).toEqual({ message: "Workout set removed." });
  expect(from).toHaveBeenCalledWith("workout_sets");
  expect(db.eq.mock.calls).toEqual([["id", id], ["user_id", "owner"]]);
  expect(revalidate.mock.calls).toContainEqual(["/gym"]);
  expect(revalidate.mock.calls).toContainEqual(["/progress"]);
});

it("completes an active owned session and prevents a repeated finish from rewriting history", async () => {
  const db = query(null);
  const session: { finished_at: string | null } = { finished_at: null };
  db.maybeSingle.mockImplementation(async () => {
    if (session.finished_at) return { data: null, error: null };
    session.finished_at = db.update.mock.calls[0][0].finished_at;
    return { data: { id }, error: null };
  });
  from.mockReturnValue(db);
  expect(await finishWorkout(undefined, form())).toHaveProperty("message");
  expect(db.is).toHaveBeenCalledWith("finished_at", null);
  expect(db.eq.mock.calls).toEqual([["id", id], ["user_id", "owner"]]);
  const completedAt = session.finished_at;
  revalidate.mockClear();
  expect(await finishWorkout(undefined, form())).toHaveProperty("error");
  expect(session.finished_at).toBe(completedAt);
  expect(revalidate).not.toHaveBeenCalled();
});

it.each([deleteSet, finishWorkout])("reports database errors and zero affected rows as failures", async action => {
  from.mockReturnValueOnce(query(null, { message: "database unavailable" })).mockReturnValueOnce(query(null));
  expect(await action(undefined, form())).toHaveProperty("error");
  expect(await action(undefined, form())).toHaveProperty("error");
  expect(revalidate).not.toHaveBeenCalled();
});

it("does not save a set when workout status cannot be read or the workout already finished", async () => {
  const unavailable = query(null, { message: "database unavailable" });
  const finished = query({ id, finished_at: "2026-01-02" });
  from.mockReturnValueOnce(unavailable).mockReturnValueOnce(finished);
  const fields = form({ session_id: id, exercise_name: "Squat", repetitions: "10", weight_kg: "25" });
  expect(await addSet(undefined, fields)).toHaveProperty("error");
  expect(await addSet(undefined, fields)).toHaveProperty("error");
  expect(from.mock.calls).toEqual([["workout_sessions"], ["workout_sessions"]]);
  expect(revalidate).not.toHaveBeenCalled();
});

it("reports a failed set save and confirms a successful save with the next set number", async () => {
  const fields = form({ session_id: id, exercise_name: "Squat", repetitions: "10", weight_kg: "25" });
  const session = query({ id, finished_at: null });
  const previous = query([{ set_number: 2 }]);
  const rejected = query(null, { code: "23505" });
  const saved = query(null);
  from.mockReturnValueOnce(session).mockReturnValueOnce(previous).mockReturnValueOnce(rejected)
    .mockReturnValueOnce(session).mockReturnValueOnce(previous).mockReturnValueOnce(saved);
  expect(await addSet(undefined, fields)).toHaveProperty("error");
  expect(revalidate).not.toHaveBeenCalled();
  expect(await addSet(undefined, fields)).toEqual({ message: "Saved Squat: set 3." });
  expect(saved.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: "owner", session_id: id, set_number: 3 }));
});

it("reports failures to start directly or from a template and confirms committed starts", async () => {
  const template = query({ name: "Strength" });
  const rejected = query(null, { message: "database unavailable" });
  const saved = query(null);
  from.mockReturnValueOnce(rejected).mockReturnValueOnce(rejected).mockReturnValueOnce(template)
    .mockReturnValueOnce(rejected).mockReturnValueOnce(saved).mockReturnValueOnce(template).mockReturnValueOnce(saved);
  expect(await startWorkout(undefined, form({ title: "Strength" }))).toHaveProperty("error");
  expect(await startFromTemplate(undefined, form())).toHaveProperty("error");
  expect(await startFromTemplate(undefined, form())).toHaveProperty("error");
  expect(revalidate).not.toHaveBeenCalled();
  expect(await startWorkout(undefined, form({ title: "Strength" }))).toHaveProperty("message");
  expect(await startFromTemplate(undefined, form())).toHaveProperty("message");
  expect(saved.insert).toHaveBeenCalledTimes(2);
});

it("does not create a template when reading or saving an exercise fails", async () => {
  const fields = form({ title: "Strength", exercises: "Squat" });
  from.mockReturnValueOnce(query(null, {})).mockReturnValueOnce(query([])).mockReturnValueOnce(query(null, {}));
  expect(await saveTemplate(undefined, fields)).toHaveProperty("error");
  expect(await saveTemplate(undefined, fields)).toHaveProperty("error");
  expect(from.mock.calls).toEqual([["exercises"], ["exercises"], ["exercises"]]);
  expect(revalidate).not.toHaveBeenCalled();
});

it("saves templates only after links succeed and cleans up a failed template by owner and ID", async () => {
  const exercises = query([{ id: "exercise", name: "Squat" }]);
  const template = query({ id });
  const links = query(null);
  const rejected = query(null, {});
  const cleanup = query({ id });
  const fields = form({ title: "Strength", exercises: "Squat\nsquat" });
  from.mockReturnValueOnce(exercises).mockReturnValueOnce(template).mockReturnValueOnce(rejected).mockReturnValueOnce(cleanup)
    .mockReturnValueOnce(exercises).mockReturnValueOnce(template).mockReturnValueOnce(links);
  expect(await saveTemplate(undefined, fields)).toHaveProperty("error");
  expect(cleanup.eq.mock.calls).toEqual([["id", id], ["user_id", "owner"]]);
  expect(revalidate).not.toHaveBeenCalled();
  expect(await saveTemplate(undefined, fields)).toEqual({ message: "Template saved." });
  expect(links.insert).toHaveBeenCalledWith([{ template_id: id, exercise_id: "exercise", sort_order: 0 }]);
});
