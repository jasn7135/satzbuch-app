import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { classifyLift, FORECAST_HISTORY_WEEKS, forecastCandidates, forecastStrength, MIN_FORECAST_POINTS, missingForecastInputs, NEAR_CEILING_SHARE } from "../../model/strength-forecast.js";
import { repMaxFactor } from "../../model/strength.js";
import { statsElements } from "./stats-screen.js";
import { renderProjectionChart } from "../../ui/charts.js";
import { renderCardMessage, renderInfoRow } from "../../ui/components.js";
import { renderMenuSelect } from "../../ui/forms.js";
import { parseIsoDate } from "../../utils/dates.js";
import { chartDateFormat, formatInteger, formatKilograms, formatNumber, formatSigned } from "../../utils/format.js";
import { roundToStep } from "../../utils/numbers.js";
import { pointsWithin } from "../../utils/statistics.js";
import { escapeHtml } from "../../utils/text.js";

function renderForecastChart(points, forecast) {
  const lastDate = parseIsoDate(points.at(-1).date);
  const end = forecast.projection.at(-1);
  return renderProjectionChart({
    history: pointsWithin(points, lastDate, FORECAST_HISTORY_WEEKS * 7),
    projection: forecast.projection,
    reference: forecast.ceiling ? { value: forecast.ceiling, label: t("forecast.experiencedLevel") } : null,
    formatTick: (tick) => formatNumber(Math.round(tick)),
    formatValue: formatKilograms,
    ariaLabel: t("forecast.aria", { weight: formatKilograms(end.value) }),
    headline: t("weight.projectionHeadline", { weight: formatKilograms(end.value) }),
    caption: t("forecast.caption"),
    historyReadout: (point) => `${chartDateFormat.format(parseIsoDate(point.date))}: ${t("common.approx", { value: formatKilograms(point.value) })}`,
  });
}

function renderForecastDetails(forecast, lift) {
  const end = forecast.projection.at(-1);
  const practicalWeight = roundToStep(end.value / repMaxFactor(forecast.typicalReps), 2.5);
  const rate = Math.round(forecast.observedRate * 10) / 10;
  const rows = [
    [t("forecast.todayEstimate"), formatKilograms(forecast.current)],
    [t("forecast.recentPace"), rate === 0 ? t("forecast.noGain") : t("format.perWeek", { change: formatSigned(rate, "kg") })],
    [t("forecast.in12Weeks"), `${formatKilograms(end.value)} (${formatInteger(end.low)}–${formatInteger(end.high)} kg)`],
    [t("forecast.equivalent"), `${formatNumber(practicalWeight)} kg × ${forecast.typicalReps}`],
  ];
  if (lift) rows.push([t("forecast.recognisedAs"), lift.label]);
  if (forecast.ceiling) rows.push([t("forecast.experiencedLevel"), t("common.approx", { value: formatKilograms(forecast.ceiling) })]);
  return `<div class="forecast-details">${rows.map(([label, value]) => renderInfoRow(label, value)).join("")}</div>`;
}

function renderMissingInputsHint() {
  const missing = missingForecastInputs();
  if (missing.length === 0) return "";
  return `
    <div class="forecast-hint">
      <p>${escapeHtml(t("forecast.missing", { fields: missing.join(", ") }))}</p>
      <button class="button-tinted" type="button" data-action="open-profile">${t("common.completeInProfile")}</button>
    </div>`;
}

function describeForecastNotes(forecast, lift) {
  if (!forecast.isReady) return "";
  const notes = [t("forecast.note.base")];
  if (forecast.observedRate <= 0) notes.push(t("forecast.note.flat"));
  if (forecast.isCapped) notes.push(t("forecast.note.capped"));
  if (forecast.ceiling && forecast.current >= forecast.ceiling * NEAR_CEILING_SHARE) notes.push(t("forecast.note.nearCeiling"));
  if (!lift) notes.push(t("forecast.note.noReference"));
  if (forecast.ceiling) notes.push(t("forecast.note.ceiling"));
  notes.push(t("forecast.note.limits"));
  return notes.join(" ");
}

function showForecastNotes(notes) {
  statsElements.forecastNote.textContent = notes;
  statsElements.forecastExplainer.hidden = !notes;
}

export function renderForecastCard() {
  const candidates = forecastCandidates();
  if (candidates.length === 0) {
    statsElements.forecastCard.innerHTML = `${renderCardMessage(t("forecast.empty"))}${renderMissingInputsHint()}`;
    showForecastNotes("");
    return;
  }
  const selected = candidates.find((candidate) => candidate.id === state.forecastExerciseId) ?? candidates[0];
  state.forecastExerciseId = selected.id;
  const lift = classifyLift(selected.name);
  const forecast = forecastStrength(selected.points, lift);
  const options = candidates.map((candidate) => ({ value: candidate.id, label: candidate.name }));
  const pending = t("forecast.pending", { min: MIN_FORECAST_POINTS, workouts: t("count.workouts", { count: selected.points.length }) });
  statsElements.forecastCard.innerHTML = `
    <div class="form-row">
      <span class="form-label">${t("forecast.exercise")}</span>
      ${renderMenuSelect("forecast-exercise", "data-forecast-select", options, selected.id, t("forecast.exerciseLabel"))}
    </div>
    <div class="forecast-body" id="forecast-body">${forecast.isReady ? renderForecastChart(selected.points, forecast) : `<p class="chart-empty">${escapeHtml(pending)}</p>`}</div>
    ${forecast.isReady ? renderForecastDetails(forecast, lift) : ""}
    ${renderMissingInputsHint()}`;
  showForecastNotes(describeForecastNotes(forecast, lift));
}
