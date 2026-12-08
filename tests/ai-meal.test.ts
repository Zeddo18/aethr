import { describe, expect, it } from "vitest";
import { validateParsedMeal } from "../lib/ai/meal";

describe("AI meal validation", () => {
  it("accepts measured food and time", () => {
    const parsed = validateParsedMeal({ meal: "lunch", time: "12:30", foods: [{ name: "soy sauce", grams: 20 }] });
    expect(parsed.foods).toEqual([{ name: "soy sauce", grams: 20 }]);
    expect(parsed.time).toBe("12:30");
  });
  it("keeps unknown quantities unknown", () => {
    expect(validateParsedMeal({ meal: null, time: null, foods: [{ name: "rice", grams: null }] }).foods[0].grams).toBeNull();
  });
  it("rejects impossible quantities", () => {
    expect(() => validateParsedMeal({ meal: null, time: null, foods: [{ name: "rice", grams: -4 }] })).toThrow();
  });
  it("rejects fabricated ingredient lists", () => {
    expect(() => validateParsedMeal({ meal: "lunch", time: null, foods: [] })).toThrow();
    expect(() => validateParsedMeal({ meal: null, time: null, foods: Array.from({ length: 11 }, () => ({ name: "rice", grams: 20 })) })).toThrow();
  });
  it("accepts only canonical JPEG, PNG or WebP images within the actual 3 MiB decoded limit", async () => {
    const { isAllowedMealImageDataUrl } = await import("../lib/ai/request-guards");
    const valid = Buffer.from([0xff, 0xd8, 0xff]).toString("base64");
    expect(isAllowedMealImageDataUrl(`data:image/jpeg;base64,${valid}`)).toBe(true);
    expect(isAllowedMealImageDataUrl(`data:image/gif;base64,${valid}`)).toBe(false);
    expect(isAllowedMealImageDataUrl("data:image/jpeg;base64,%%%")).toBe(false);
    expect(isAllowedMealImageDataUrl(`data:image/jpeg;base64,${Buffer.alloc(3 * 1024 * 1024 + 1).toString("base64")}`)).toBe(false);
  });

  it("allows only the bounded default meal-analysis model", async () => {
    const { getAllowedMealAnalysisModel } = await import("../lib/ai/request-guards");
    expect(getAllowedMealAnalysisModel(undefined)).toBe("gpt-4o-mini");
    expect(getAllowedMealAnalysisModel("gpt-4o-mini")).toBe("gpt-4o-mini");
    expect(getAllowedMealAnalysisModel("gpt-4.1")).toBeNull();
    expect(getAllowedMealAnalysisModel("")).toBe("gpt-4o-mini");
  });

  it("limits nutrition lookups to five distinct foods and two concurrent requests", async () => {
    const { searchNutritionForMeal } = await import("../lib/ai/meal");
    const names = ["Rice", "Chicken", "Rice", "Egg", "Beans", "Milk", "Fish", "Bread"];
    let active = 0;
    let peak = 0;
    const calls: string[] = [];
    const lookup = async (name: string) => {
      calls.push(name);
      active += 1;
      peak = Math.max(peak, active);
      await Promise.resolve();
      active -= 1;
      return [{ name, kcal: 100, protein: null, carbs: null, fat: null, source: "test", basis: "per 100 g" as const }];
    };

    const results = await searchNutritionForMeal(names.map(name => ({ name, grams: null })), lookup);
    expect(calls).toEqual(["Rice", "Chicken", "Egg", "Beans", "Milk"]);
    expect(peak).toBeLessThanOrEqual(2);
    expect(results).toHaveLength(names.length);
    expect(results[0]).toEqual(results[2]);
    expect(results[6]).toEqual([]);
    expect(results[7]).toEqual([]);
  });

  it("continues nutrition suggestions when an external lookup rejects", async () => {
    const { searchNutritionForMeal } = await import("../lib/ai/meal");
    const results = await searchNutritionForMeal(
      [{ name: "Rice", grams: null }, { name: "Egg", grams: null }],
      async name => {
        if (name === "Rice") throw new Error("provider unavailable");
        return [];
      },
    );
    expect(results).toEqual([[], []]);
  });

});
