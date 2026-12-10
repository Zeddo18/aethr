export type NutritionCoachMeal = {
  eaten_on: string;
  meal: string;
  name: string;
  amount_g: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
};

/**
 * Minimize optional diary context before sending it to the AI provider.
 * No IDs, notes, profile fields, location or account identifiers are included.
 */
export function buildNutritionCoachContext(rows: NutritionCoachMeal[]): string {
  const safe = rows.slice(0, 40).flatMap(row => {
    if (!row || typeof row !== "object" ||
        typeof row.eaten_on !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.eaten_on) ||
        typeof row.meal !== "string" || !["breakfast", "lunch", "dinner", "snack"].includes(row.meal) ||
        typeof row.name !== "string" || !row.name.trim()) return [];
    const numbers = [row.amount_g, row.calories, row.protein_g, row.carbs_g, row.fat_g];
    if (!numbers.every(value => typeof value === "number" && Number.isFinite(value) && value >= 0)) return [];
    return [{
      date: row.eaten_on,
      meal: row.meal,
      food: row.name.trim().slice(0, 80),
      amount_g: Math.min(row.amount_g, 10000),
      calories: Math.min(row.calories, 10000),
      protein_g: Math.min(row.protein_g, 1000),
      carbs_g: Math.min(row.carbs_g, 1000),
      fat_g: Math.min(row.fat_g, 1000),
    }];
  });
  return JSON.stringify(safe);
}

export function validateNutritionCoachQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const question = value.trim();
  if (!question || question.length > 800) return null;
  return question;
}

export function validateNutritionCoachAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const answer = value.trim();
  if (!answer || answer.length > 3000) return null;
  return answer;
}
