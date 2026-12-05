// @ts-check
import { ADULT_UPPER_LIMITS } from "../data/upper-limits.js";

const MICROGRAMS_PER_UNIT = { ug: 1, mg: 1000 };

function microgramsOf(amount, unit, limit) {
  if (unit === "iu") return limit.iuPerUnit ? amount / limit.iuPerUnit : null;
  return MICROGRAMS_PER_UNIT[unit] ? amount * MICROGRAMS_PER_UNIT[unit] : null;
}

/**
 * Compares what one supplement provides per scheduled day with the EFSA adult UL.
 * Returns null when no UL exists for the chosen nutrient or the unit cannot be
 * converted (for example capsules). Purely informative, never a recommendation.
 */
export function upperLimitCheck(item) {
  const limit = ADULT_UPPER_LIMITS[item.nutrient];
  if (!limit) return null;
  const perIntake = microgramsOf(item.dose.amount, item.dose.unit, limit);
  if (perIntake === null) return null;
  const dailyMicrograms = perIntake * item.times.length;
  const limitMicrograms = limit.amount * MICROGRAMS_PER_UNIT[limit.unit];
  return {
    nutrientLabel: limit.label,
    limitAmount: limit.amount,
    limitUnit: limit.unit,
    dailyAmount: dailyMicrograms / MICROGRAMS_PER_UNIT[limit.unit],
    isAbove: dailyMicrograms > limitMicrograms,
    appliesToSupplementsOnly: limit.scope === "supplements",
  };
}
