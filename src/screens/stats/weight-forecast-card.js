import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { goalArrival, MIN_WEIGHT_POINTS, plannedArrival, weighInPoints, WEIGHT_FORECAST_MILESTONES, weightProjection, weightTrend } from "../../model/weight.js";
import { describeProgress, renderChart, renderProjectionChart, renderTimeLineChart } from "../../ui/charts.js";
import { renderCardMessage, renderInfoRow } from "../../ui/components.js";
import { parseIsoDate } from "../../utils/dates.js";
import { chartDateFormat, formatBodyWeight, formatOneDecimal, formatSigned, formatWeeklyChange, fullDateFormat } from "../../utils/format.js";
import { pointsWithin } from "../../utils/statistics.js";

const WEIGHT_HISTORY_DAYS = 112;

function renderWeightHistoryChart(points) {
  const chart = renderTimeLineChart({
    points,
    readout: (point) => `${chartDateFormat.format(parseIsoDate(point.date))}: ${formatBodyWeight(point.value)}`,
    ariaLabel: t("weight.historyAria", { weight: formatBodyWeight(points.at(-1).value) }),
  });
  return renderChart({ headline: describeProgress(points, "kg"), caption: t("weight.historyCaption"), ...chart });
}

function goalReference() {
  const { targetWeight } = state.profile.goal;
  return targetWeight === null ? null : { value: targetWeight, label: t("weight.goal") };
}

function renderWeightProjectionChart(points, projection) {
  const end = projection.at(-1);
  return renderProjectionChart({
    history: pointsWithin(points, parseIsoDate(points.at(-1).date), WEIGHT_HISTORY_DAYS),
    projection,
    reference: goalReference(),
    formatTick: (tick) => formatOneDecimal(tick),
    formatValue: formatBodyWeight,
    ariaLabel: t("weight.projectionAria", { weight: formatBodyWeight(end.value) }),
    headline: t("weight.projectionHeadline", { weight: formatBodyWeight(end.value) }),
    caption: t("weight.projectionCaption"),
    historyReadout: (point) => `${chartDateFormat.format(parseIsoDate(point.date))}: ${formatBodyWeight(point.value)}`,
  });
}

function describeGoalArrival(trend, targetWeight) {
  const arrival = goalArrival(trend, targetWeight);
  if (arrival.status === "reached") return t("weight.arrival.reached");
  if (arrival.status === "flat") return t("weight.arrival.flat");
  if (arrival.status === "away") return t("weight.arrival.away");
  if (arrival.status === "beyond") return t("weight.arrival.beyond");
  return t("common.approx", { value: fullDateFormat.format(parseIsoDate(arrival.date)) });
}

function describeWeeklyShare(trend) {
  const percent = Math.round((trend.weeklyChange / trend.current) * 1000) / 10;
  return percent === 0 ? "" : ` (${formatSigned(percent, "%")})`;
}

function renderWeightForecastRows(trend, projection) {
  const rows = [renderInfoRow(t("weight.trend"), `${formatWeeklyChange(trend.weeklyChange)}${describeWeeklyShare(trend)}`)];
  for (const weeks of WEIGHT_FORECAST_MILESTONES) {
    const step = projection[weeks];
    rows.push(renderInfoRow(t("weight.inWeeks", { count: weeks }), `${formatBodyWeight(step.value)} (${formatOneDecimal(step.low)}–${formatOneDecimal(step.high)})`));
  }
  const { targetWeight } = state.profile.goal;
  if (targetWeight !== null) {
    rows.push(renderInfoRow(t("weight.goalRow", { weight: formatBodyWeight(targetWeight) }), describeGoalArrival(trend, targetWeight)));
    const planned = plannedArrival(state.profile);
    if (planned) rows.push(renderInfoRow(t("weight.withPace"), t("common.approx", { value: t("count.weeks", { count: planned.weeks }) })));
  }
  return rows.join("");
}

function describeTrendRequirement(points) {
  const remaining = Math.max(0, MIN_WEIGHT_POINTS - points.length);
  if (remaining > 0) return t("weight.missingEntries", { entries: t("count.entries", { count: remaining }) });
  return t("weight.needsSpread");
}

export function renderWeightForecastCard() {
  const points = weighInPoints(state.profile);
  if (points.length === 0) return renderCardMessage(t("weight.empty"));
  const trend = weightTrend();
  if (!trend) {
    const history = points.length > 1 ? `<div class="forecast-body">${renderWeightHistoryChart(points)}</div>` : "";
    return `${history}${renderCardMessage(describeTrendRequirement(points))}`;
  }
  const projection = weightProjection(trend);
  const capNote = trend.isCapped ? renderCardMessage(t("weight.capped")) : "";
  return `
    <div class="forecast-body">${renderWeightProjectionChart(points, projection)}</div>
    <div class="forecast-details">${renderWeightForecastRows(trend, projection)}</div>
    ${capNote}`;
}
