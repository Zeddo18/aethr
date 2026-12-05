"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { isDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { isRecordId, parseOptionalNumber } from "@/lib/validation";

const MEALS = ["breakfast", "lunch", "dinner", "snack"];

function readEntry(formData: FormData, editing = false) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 120);
  const meal = String(formData.get("meal") ?? "");
  const date = String(formData.get("date") ?? "");
  const maxCalories = editing ? 9999.9 : 9999;
  const maxMacro = editing ? 99999.9 : 999;
  const calories = parseOptionalNumber(formData.get("calories"), 0, maxCalories);
  const protein = parseOptionalNumber(formData.get("protein_g"), 0, maxMacro);
  const carbs = parseOptionalNumber(formData.get("carbs_g"), 0, maxMacro);
  const fat = parseOptionalNumber(formData.get("fat_g"), 0, maxMacro);
  const amount = parseOptionalNumber(formData.get("amount_g"), 0.1, editing ? 999999.9 : 10000);

  if (!name) return { error: "Enter a food name." };
  if (!MEALS.includes(meal) || !isDate(date)) return { error: "Something went wrong. Reload and try again." };
  if (calories === null || calories === "invalid") return { error: `Calories must be a number from 0 to ${maxCalories}.` };
  if (protein === "invalid" || carbs === "invalid" || fat === "invalid" || amount === "invalid") {
    return { error: "Check the amount and macro numbers." };
  }
  return { entry: {
    eaten_on: date, meal, name, calories,
    protein_g: protein ?? 0, carbs_g: carbs ?? 0, fat_g: fat ?? 0, amount_g: amount,
  } };
}

function refreshDiary() {
  revalidatePath("/nutrition");
  revalidatePath("/dashboard");
  revalidatePath("/progress");
}

export async function addEntry(_: FormState, formData: FormData): Promise<FormState> {
  const result = readEntry(formData);
  if (!result.entry) return { error: result.error };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("meal_entries").insert({ ...result.entry, user_id: user.id });
  if (error) return { error: "Couldn't save this food. Try again." };
  refreshDiary();
  return { message: "Food added." };
}

export async function editEntry(_: FormState, formData: FormData): Promise<FormState> {
  const id = formData.get("id");
  if (!isRecordId(id)) return { error: "Invalid food entry." };
  if (["amount_g", "protein_g", "carbs_g", "fat_g"].some(field => typeof formData.get(field) !== "string")) {
    return { error: "Reload this food entry and try again." };
  }
  const result = readEntry(formData, true);
  if (!result.entry) return { error: result.error };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.from("meal_entries").update(result.entry)
    .eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
  if (error) return { error: "Couldn't update this food. Try again." };
  if (!data) return { error: "This food entry is no longer available. Reload the diary." };
  refreshDiary();
  return { message: "Food updated." };
}

export async function deleteEntry(_: FormState, formData: FormData): Promise<FormState> {
  const id = formData.get("id");
  if (!isRecordId(id)) return { error: "Invalid food entry." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.from("meal_entries").delete()
    .eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
  if (error) return { error: "Couldn't delete this food. Try again." };
  if (!data) return { error: "This food entry is no longer available. Reload the diary." };
  refreshDiary();
  return { message: "Food deleted." };
}
