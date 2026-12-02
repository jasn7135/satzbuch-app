import { t } from "../../i18n/i18n.js";
import { doseUnit, INTAKE_TIMES, isEveryDay, SUPPLEMENT_CATEGORIES } from "../../model/supplements.js";
import { stockStatus, stockUnitLabel } from "../../model/supplement-log.js";
import { ICONS } from "../../svg/icons.js";
import { WEEKDAY_LABELS } from "../../utils/dates.js";
import { formatNumber } from "../../utils/format.js";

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
  if (isEveryDay(weekdays)) return t("supplement.everyDay");
  if (weekdays.length === WORKDAYS.length && WORKDAYS.every((day) => weekdays.includes(day))) return t("supplement.weekdaysOnly");
  return weekdays.map((day) => WEEKDAY_LABELS[day]).join(", ");
}

export function describeSchedule(item) {
  const times = item.times.map((time) => intakeTimeLabel(time).toLowerCase()).join(t("supplement.timesJoin"));
  return `${times}, ${describeWeekdays(item.weekdays)}`;
}

export function describeStreak(days) {
  return t("count.days", { count: days });
}

/** Short stock text for badges, or null when nothing needs attention. */
export function stockBadge(item) {
  const { status, daysLeft } = stockStatus(item);
  if (status === "empty") return { tone: "critical", text: t("supplement.stockEmpty") };
  if (status === "low") return { tone: "warning", text: t("supplement.stockLasts", { count: Math.max(daysLeft, 1) }) };
  return null;
}

export function describeStock(item) {
  if (!item.stock) return t("supplement.stockNotTracked");
  const { status, daysLeft } = stockStatus(item);
  const amount = t("supplement.stockAmount", { remaining: formatNumber(item.stock.remaining), size: formatNumber(item.stock.packageSize), unit: stockUnitLabel(item) });
  return status === "empty" ? t("supplement.stockAmountEmpty", { amount }) : t("supplement.stockAmountLasts", { amount, days: describeStreak(daysLeft) });
}

export function formatLitres(ml) {
  return ml >= 1000 ? `${formatNumber(Math.round(ml / 10) / 100)} l` : `${formatNumber(ml)} ml`;
}
