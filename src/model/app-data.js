// @ts-check
import { normalizeCustomExercises } from "./custom-exercises.js";
import { normalizeCustomFoods } from "./custom-foods.js";
import { createEmptyMealPlan, normalizeMealPlan } from "./meal-plan.js";
import { createEmptyNutrition, normalizeNutrition } from "./nutrition.js";
import { createEmptyPlan, normalizePlan } from "./plan.js";
import { normalizeProfile } from "./profile.js";
import { normalizeSessions } from "./sessions.js";
import { createEmptyHydration, normalizeHydration } from "./hydration.js";
import { normalizeIntakes } from "./supplement-log.js";
import { normalizeSupplements } from "./supplements.js";
import { todayIso } from "../utils/dates.js";

function normalizeSupplementData(raw, today) {
  const items = normalizeSupplements(raw?.items);
  return { items, intakes: normalizeIntakes(raw?.intakes, items, today) };
}

export function normalizeAppData(raw, today = todayIso()) {
  const customExercises = normalizeCustomExercises(raw?.customExercises);
  return {
    plan: normalizePlan(raw?.plan, customExercises),
    customExercises,
    profile: normalizeProfile(raw?.profile),
    sessions: normalizeSessions(Array.isArray(raw?.sessions) ? raw.sessions : []),
    nutrition: normalizeNutrition(raw?.nutrition),
    mealPlan: normalizeMealPlan(raw?.mealPlan),
    customFoods: normalizeCustomFoods(raw?.customFoods),
    supplements: normalizeSupplementData(raw?.supplements, today),
    hydration: normalizeHydration(raw?.hydration, today),
  };
}

export function createEmptyData() {
  return { plan: createEmptyPlan(), customExercises: [], profile: normalizeProfile(null), sessions: [], nutrition: createEmptyNutrition(), mealPlan: createEmptyMealPlan(), customFoods: [], supplements: { items: [], intakes: {} }, hydration: createEmptyHydration() };
}
