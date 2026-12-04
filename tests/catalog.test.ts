import { describe, it, expect } from "vitest";
import {
  INDIAN_MEAL_CATALOG,
  getMealsForDay,
  swapMealOption,
  LAZY_DAY_ROUTINE,
  getDefaultPlanForLevel,
} from "@/lib/catalog";

describe("Indian meal catalog", () => {
  it("never returns egg or meat options for vegetarian profile", () => {
    for (let offset = 0; offset < 7; offset++) {
      const dayMeals = getMealsForDay("veg", [], offset);
      for (const meal of Object.values(dayMeals)) {
        expect(meal.diet_tag).toBe("veg");
      }
    }
  });

  it("includes veg + egg options for eggetarian, never meat/chicken/fish", () => {
    const allowed = INDIAN_MEAL_CATALOG.filter((m) => m.diet_tag === "eggetarian");
    expect(allowed.length).toBeGreaterThanOrEqual(2);
    for (let offset = 0; offset < 7; offset++) {
      const dayMeals = getMealsForDay("eggetarian", [], offset);
      for (const meal of Object.values(dayMeals)) {
        expect(["veg", "eggetarian"]).toContain(meal.diet_tag);
      }
    }
  });

  it("filters out disliked ingredients and swaps cleanly to a different meal", () => {
    const first = getMealsForDay("veg", ["paneer"], 0);
    expect(first.lunch.ingredients.join(" ").toLowerCase()).not.toContain("paneer");
    expect(first.dinner.ingredients.join(" ").toLowerCase()).not.toContain("paneer");

    const swapped = swapMealOption("breakfast", first.breakfast.title, "veg", ["paneer"]);
    expect(swapped.title).not.toBe(first.breakfast.title);
    expect(swapped.diet_tag).toBe("veg");
  });
});

describe("workout routines", () => {
  it("provides a 7-day belly/thigh fat-loss split and a <= 5 min Lazy-Day rescue routine", () => {
    const plan = getDefaultPlanForLevel("beginner");
    expect(plan).toHaveLength(7);
    const totalLazySec = LAZY_DAY_ROUTINE.reduce((acc, ex) => acc + (ex.duration_sec ?? 45), 0);
    expect(totalLazySec).toBeLessThanOrEqual(300);
    expect(LAZY_DAY_ROUTINE.length).toBeGreaterThanOrEqual(4);
  });
});
