import { doseUnit, INTAKE_TIMES, isEveryDay, SUPPLEMENT_CATEGORIES } from "../../model/supplements.js";
import { stockStatus, stockUnitLabel } from "../../model/supplement-log.js";
import { ICONS } from "../../svg/icons.js";
import { WEEKDAY_LABELS } from "../../utils/dates.js";
import { countLabel, formatNumber } from "../../utils/format.js";

const WORKDAYS = [0, 1, 2, 3, 4];

export function intakeTimeLabel(time) {
  return INTAKE_TIMES.find((option) => option.value === time)?.label ?? "";
}

const CATEGORY_ICONS = {
  vitamin: ICONS.tablet,
  mineral: ICONS.crystal,
  protein: ICONS.shaker,
  creatine: ICONS.bolt,
  omega3: ICONS.fish,
  electrolytes: ICONS.dropPlus,
  stimulant: ICONS.cup,
  other: ICONS.capsule,
};

export function categoryIcon(category) {
  return CATEGORY_ICONS[category] ?? ICONS.capsule;
}

export function categoryLabel(category) {
  return SUPPLEMENT_CATEGORIES.find((option) => option.value === category)?.label ?? "";
}

export function describeDose({ amount, unit }) {
  const option = doseUnit(unit);
  const label = amount === 1 && option.singular ? option.singular : option.label;
  return `${formatNumber(amount)} ${label}`;
}

export function describeWeekdays(weekdays) {
  if (isEveryDay(weekdays)) return "täglich";
  if (weekdays.length === WORKDAYS.length && WORKDAYS.every((day) => weekdays.includes(day))) return "Mo bis Fr";
  return weekdays.map((day) => WEEKDAY_LABELS[day]).join(", ");
}

export function describeSchedule(item) {
  const times = item.times.map((time) => intakeTimeLabel(time).toLowerCase()).join(" und ");
  return `${times}, ${describeWeekdays(item.weekdays)}`;
}

export function describeStreak(days) {
  return countLabel(days, "Tag", "Tage");
}

/** Short stock text for badges, or null when nothing needs attention. */
export function stockBadge(item) {
  const { status, daysLeft } = stockStatus(item);
  if (status === "empty") return { tone: "critical", text: "Vorrat leer" };
  if (status === "low") return { tone: "warning", text: daysLeft <= 1 ? "Reicht noch 1 Tag" : `Reicht noch ${daysLeft} Tage` };
  return null;
}

export function describeStock(item) {
  if (!item.stock) return "Nicht erfasst";
  const { status, daysLeft } = stockStatus(item);
  const amount = `${formatNumber(item.stock.remaining)} von ${formatNumber(item.stock.packageSize)} ${stockUnitLabel(item)}`;
  return status === "empty" ? `${amount}, leer` : `${amount}, reicht etwa ${describeStreak(daysLeft)}`;
}

export function formatLitres(ml) {
  return ml >= 1000 ? `${formatNumber(Math.round(ml / 10) / 100)} l` : `${formatNumber(ml)} ml`;
}
