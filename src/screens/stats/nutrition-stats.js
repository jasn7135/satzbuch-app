import { state } from "../../app/state.js";
import { ENERGY_PER_KG_BODY_WEIGHT } from "../../config/limits.js";
import { MACROS } from "../../config/options.js";
import { t } from "../../i18n/i18n.js";
import { describeExpenditureSource, intakeOutlook } from "../../model/energy.js";
import { dailyNutritionTotalsBetween } from "../../model/nutrition-log.js";
import { weightTrend } from "../../model/weight.js";
import { statsElements } from "./stats-screen.js";
import { niceCeiling, renderBarChart, renderChart } from "../../ui/charts.js";
import { renderCardHeading, renderCardMessage, renderInfoRow, renderTileGrid, setCardHtml, setTileValue } from "../../ui/components.js";
import { addDays, parseIsoDate, todayIso, toIsoDate } from "../../utils/dates.js";
import { chartDateFormat, formatBodyWeight, formatInteger, formatShortDate, formatSigned, formatWeeklyChange } from "../../utils/format.js";
import { roundToStep, sum } from "../../utils/numbers.js";
import { escapeHtml } from "../../utils/text.js";

const NUTRITION_CHART_DAYS = 14;
const CALORIE_GOAL_TOLERANCE = 0.1;
const OUTLOOK_WEEKS = 4;

const NUTRITION_TILES = [
  { id: "stat-average-kcal", label: t("nutritionStats.tile.kcal") },
  { id: "stat-average-protein", label: t("nutritionStats.tile.protein") },
  { id: "stat-logged-days", label: t("nutritionStats.tile.logged") },
  { id: "stat-goal-days", label: t("nutritionStats.tile.goal") },
];

export function renderNutritionPanel() {
  return `
    <div class="stats-panel" id="stats-panel-nutrition" role="tabpanel" aria-labelledby="segment-nutrition" hidden>
      ${renderTileGrid(NUTRITION_TILES)}
      <p class="note">${t("nutritionStats.note")}</p>
      <h2 class="section-title">${t("nutritionStats.last14")}</h2>
      <div class="card-stack">
        <section class="group chart-card" id="calorie-card"></section>
        <section class="group chart-card" id="protein-card"></section>
      </div>
      <h2 class="section-title">${t("nutritionStats.balance")}</h2>
      <section class="group" id="balance-card"></section>
      <h2 class="section-title">${t("nutritionStats.macros")}</h2>
      <section class="group chart-card" id="macro-card"></section>
    </div>`;
}

function recentNutritionDays() {
  const today = todayIso();
  return dailyNutritionTotalsBetween(toIsoDate(addDays(parseIsoDate(today), 1 - NUTRITION_CHART_DAYS)), today);
}

function averageOfLoggedDays(days, key) {
  const logged = days.filter((day) => day.hasEntries);
  return logged.length ? sum(logged.map((day) => day[key])) / logged.length : null;
}

function countDaysInCalorieGoal(days) {
  const goal = state.nutrition.goals.kcal;
  if (!goal) return null;
  return days.filter((day) => day.hasEntries && Math.abs(day.kcal - goal) <= goal * CALORIE_GOAL_TOLERANCE).length;
}

function dayLabels(days) {
  return days.map((day, index) => (index === days.length - 1 ? t("format.today") : chartDateFormat.format(parseIsoDate(day.date))));
}

function renderDailyNutritionChart(days, { key, unit, goal, emptyText, headlineSuffix, caption }) {
  const average = averageOfLoggedDays(days, key);
  if (average === null) return renderCardMessage(emptyText);
  const chart = renderBarChart({
    values: days.map((day) => day[key]),
    labels: dayLabels(days),
    readouts: days.map((day) => `${formatShortDate(day.date)}: ${day.hasEntries ? `${formatInteger(day[key])} ${unit}` : t("nutritionStats.nothingLogged")}`),
    scale: niceCeiling,
    formatTick: formatInteger,
    ariaLabel: t("nutritionStats.chartAria", { caption, average: formatInteger(average), unit }),
    reference: goal ? { value: goal, label: t("weight.goal") } : null,
  });
  return renderChart({ headline: t("nutritionStats.average", { value: `${formatInteger(average)} ${headlineSuffix}` }), caption, ...chart });
}

function renderCalorieChart(days) {
  return renderDailyNutritionChart(days, {
    key: "kcal",
    unit: "kcal",
    goal: state.nutrition.goals.kcal,
    emptyText: t("nutritionStats.kcalEmpty"),
    headlineSuffix: t("nutritionStats.kcalSuffix"),
    caption: t("nutritionStats.kcalCaption"),
  });
}

function renderProteinChart(days) {
  return renderDailyNutritionChart(days, {
    key: "protein",
    unit: "g",
    goal: state.nutrition.goals.protein,
    emptyText: t("nutritionStats.proteinEmpty"),
    headlineSuffix: t("nutritionStats.proteinSuffix"),
    caption: t("nutritionStats.proteinCaption"),
  });
}

function renderMacroSplitCard(days) {
  const logged = days.filter((day) => day.hasEntries);
  const macroCalories = MACROS.map((macro) => sum(logged.map((day) => day[macro.key])) * macro.kcalPerGram);
  const totalCalories = sum(macroCalories);
  if (totalCalories === 0) return renderCardMessage(t("nutritionStats.macroEmpty"));
  const shares = macroCalories.map((calories) => calories / totalCalories);
  const segments = MACROS.map((macro, index) => `<span class="macro-segment macro-segment-${macro.key}" data-style="flex-grow: ${shares[index].toFixed(4)}"></span>`).join("");
  const legend = MACROS.map((macro, index) => `
    <li class="legend-row">
      <span class="legend-swatch macro-segment-${macro.key}" aria-hidden="true"></span>
      <span class="legend-label">${macro.label}</span>
      <span class="legend-value">${t("nutritionStats.average", { value: `${formatInteger(sum(logged.map((day) => day[macro.key])) / logged.length)} g` })} · ${Math.round(shares[index] * 100)} %</span>
    </li>`).join("");
  return `
    <p class="chart-headline">${t("nutritionStats.split")}</p>
    <p class="chart-caption">${t("nutritionStats.splitCaption")}</p>
    <div class="macro-bar" role="img" aria-label="${MACROS.map((macro, index) => t("nutritionStats.macroShare", { label: macro.label, percent: Math.round(shares[index] * 100) })).join(", ")}">${segments}</div>
    <ul class="legend-list">${legend}</ul>`;
}

function describeBalanceHeadline(outlook) {
  const change = Math.round(outlook.weeklyChange * 10) / 10;
  if (change === 0) return t("nutritionStats.stable");
  return t("nutritionStats.expected", { change: formatSigned(change, "kg") });
}

function renderBalanceRows(outlook) {
  const { expenditure, dailyBalance } = outlook;
  const rows = [
    renderInfoRow(t("nutritionStats.eaten"), `${formatInteger(outlook.intake)} kcal`),
    renderInfoRow(t("body.totalEnergy"), `${t("common.approx", { value: `${formatInteger(roundToStep(expenditure.value, 10))} kcal` })} (± ${formatInteger(roundToStep(expenditure.error, 10))})`),
    renderInfoRow(t("nutritionStats.balanceRow"), t("nutritionStats.perDay", { value: formatSigned(roundToStep(dailyBalance, 10), "kcal") })),
  ];
  const trend = weightTrend();
  if (trend) rows.push(renderInfoRow(t("nutritionStats.weightTrend"), formatWeeklyChange(trend.weeklyChange)));
  if (state.profile.bodyWeight !== null) {
    rows.push(renderInfoRow(t("weight.inWeeks", { count: OUTLOOK_WEEKS }), t("common.approx", { value: formatBodyWeight(state.profile.bodyWeight + outlook.weeklyChange * OUTLOOK_WEEKS) })));
  }
  return rows.join("");
}

function renderBalanceCard() {
  const outlook = intakeOutlook();
  if (!outlook) {
    return renderCardMessage(t("nutritionStats.balanceEmpty"));
  }
  return `
    ${renderCardHeading(describeBalanceHeadline(outlook), t("nutritionStats.basedOn", { days: t("count.days", { count: outlook.loggedDays }) }))}
    <div class="forecast-details">${renderBalanceRows(outlook)}</div>
    <p class="card-footnote">${escapeHtml(t("nutritionStats.footnote", { source: describeExpenditureSource(outlook.expenditure), kcal: formatInteger(ENERGY_PER_KG_BODY_WEIGHT) }))}</p>`;
}

export function renderNutritionStats() {
  const days = recentNutritionDays();
  setTileValue("stat-average-kcal", averageOfLoggedDays(days, "kcal"));
  setTileValue("stat-average-protein", averageOfLoggedDays(days, "protein"));
  setTileValue("stat-logged-days", days.filter((day) => day.hasEntries).length);
  setTileValue("stat-goal-days", countDaysInCalorieGoal(days));
  setCardHtml(statsElements.calorieCard, renderCalorieChart(days));
  setCardHtml(statsElements.proteinCard, renderProteinChart(days));
  setCardHtml(statsElements.balanceCard, renderBalanceCard());
  setCardHtml(statsElements.macroCard, renderMacroSplitCard(days));
}
