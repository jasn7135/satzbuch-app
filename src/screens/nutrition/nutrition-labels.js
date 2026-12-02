import { MACROS } from "../../config/options.js";
import { t } from "../../i18n/i18n.js";
import { formatInteger, formatNumber } from "../../utils/format.js";

export function describeCalorieBalance(kcal, goal) {
  const difference = goal - kcal;
  if (difference > 0) return t("calories.remaining", { remaining: formatInteger(difference), goal: formatInteger(goal) });
  if (difference === 0) return t("calories.exact");
  return t("calories.over", { over: formatInteger(-difference) });
}

export function describeEntryMacros(entry) {
  const parts = MACROS.filter((macro) => entry[macro.key] > 0).map((macro) => `${macro.shortLabel}\u00a0${formatNumber(entry[macro.key])}\u00a0g`);
  return parts.length ? parts.join(" · ") : t("macros.none");
}

export function mealLabel(time) {
  const hour = Number(time.slice(0, 2));
  if (hour >= 4 && hour < 11) return t("meal.breakfast");
  if (hour >= 11 && hour < 15) return t("meal.lunch");
  if (hour >= 17 && hour < 22) return t("meal.dinner");
  return t("meal.snack");
}

export function describeEntryDetails(entry) {
  const amount = entry.grams ? `${formatInteger(entry.grams)}\u00a0g` : "";
  return [amount, describeEntryMacros(entry)].filter(Boolean).join(" · ");
}
