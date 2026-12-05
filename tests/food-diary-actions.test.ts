import { beforeEach, expect, it, vi } from "vitest";
import { addEntry, deleteEntry, editEntry } from "../app/(app)/nutrition/actions";

const { from, revalidate } = vi.hoisted(() => ({ from: vi.fn(), revalidate: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: "owner" } } }) }, from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidate }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const id = "11111111-1111-4111-8111-111111111111";
function entry() {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    id, name: "Oats", meal: "lunch", date: "2026-01-02", calories: "160.5",
    amount_g: "", protein_g: "5.3", carbs_g: "27.2", fat_g: "3.1", user_id: "ignored",
  })) form.set(key, value);
  return form;
}

function mutation(response: { data: unknown; error: unknown }) {
  const query = {
    update: vi.fn().mockReturnThis(), delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(response),
  };
  from.mockReturnValue(query);
  return query;
}

beforeEach(() => vi.resetAllMocks());

it("updates only editable fields on the owned row and refreshes affected pages", async () => {
  const query = mutation({ data: { id }, error: null });
  expect(await editEntry(undefined, entry())).toEqual({ message: "Food updated." });
  expect(from).toHaveBeenCalledWith("meal_entries");
  expect(query.update).toHaveBeenCalledWith({
    name: "Oats", meal: "lunch", eaten_on: "2026-01-02", calories: 160.5,
    amount_g: null, protein_g: 5.3, carbs_g: 27.2, fat_g: 3.1,
  });
  expect(query.eq.mock.calls).toEqual([["id", id], ["user_id", "owner"]]);
  expect(revalidate.mock.calls).toContainEqual(["/nutrition"]);
});

it("rejects incomplete edits without wiping stored nutrition", async () => {
  const form = entry();
  form.delete("protein_g");
  expect(await editEntry(undefined, form)).toHaveProperty("error");
  expect(from).not.toHaveBeenCalled();
});

it("confirms deletion only after the owned row is returned", async () => {
  const query = mutation({ data: { id }, error: null });
  expect(await deleteEntry(undefined, entry())).toEqual({ message: "Food deleted." });
  expect(query.delete).toHaveBeenCalledOnce();
  expect(query.eq.mock.calls).toEqual([["id", id], ["user_id", "owner"]]);
  expect(revalidate.mock.calls).toContainEqual(["/dashboard"]);
});

it.each([editEntry, deleteEntry])("reports a database error or zero matching rows", async action => {
  mutation({ data: null, error: { message: "database unavailable" } });
  expect(await action(undefined, entry())).toHaveProperty("error");
  mutation({ data: null, error: null });
  expect(await action(undefined, entry())).toHaveProperty("error");
  expect(revalidate).not.toHaveBeenCalled();
});

it("adds food once for a submission and leaves the diary unchanged on an insert error", async () => {
  const insert = vi.fn().mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: {} });
  from.mockReturnValue({ insert });
  expect(await addEntry(undefined, entry())).toEqual({ message: "Food added." });
  expect(insert).toHaveBeenCalledOnce();
  revalidate.mockClear();
  expect(await addEntry(undefined, entry())).toHaveProperty("error");
  expect(revalidate).not.toHaveBeenCalled();
});
