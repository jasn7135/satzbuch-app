import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { describeBmi, healthyWeightRange, waistToHeight } from "../../model/body-metrics.js";
import { expenditureEstimate, restingCalories } from "../../model/energy.js";
import { weightTrend } from "../../model/weight.js";
import { renderBodyFatPanel } from "./body-fat-panel.js";
import { statsElements } from "./stats-screen.js";
import { renderWeightForecastCard } from "./weight-forecast-card.js";
import { renderWeighInCard, renderWeighInList } from "../weigh-in.js";
import { ICONS } from "../../svg/icons.js";
import { renderInfoRow, renderTileGrid, setCardHtml, setTileValue } from "../../ui/components.js";
import { formatInteger, formatNumber, formatOneDecimal, formatSignedNumber } from "../../utils/format.js";
import { roundToStep } from "../../utils/numbers.js";
import { escapeHtml } from "../../utils/text.js";

const BODY_TILES = [
  { id: "stat-body-weight", label: t("body.tile.weight") },
  { id: "stat-weight-trend", label: t("body.tile.trend") },
];

const BODY_EXPLANATION = t("body.explanation");

export function renderBodyPanel() {
  return `
    <div class="stats-panel" id="stats-panel-body" role="tabpanel" aria-labelledby="segment-body" hidden>
      <section class="group body-fat-card" aria-label="${t("bodyFat.label")}">
        <div class="body-fat-panel" id="body-fat-panel"></div>
      </section>
      ${renderTileGrid(BODY_TILES)}
      <section class="group today-card" id="weigh-in-card" aria-label="${t("body.weighInLabel")}"></section>
      <h2 class="section-title">${t("body.historyTitle")}</h2>
      <section class="group" id="weight-forecast-card"></section>
      <h2 class="section-title">${t("body.valuesTitle")}</h2>
      <section class="group" id="body-values-card"></section>
      <h2 class="section-title">${t("body.weighInsTitle")}</h2>
      <section class="group" id="weigh-in-list"></section>
      <details class="explainer">
        <summary>${ICONS.chevron}${t("common.howCalculated")}</summary>
        <p class="note">${escapeHtml(BODY_EXPLANATION)}</p>
      </details>
    </div>`;
}

function bodyValueRows(profile) {
  const rows = [];
  const bmi = describeBmi(profile);
  if (bmi) rows.push([t("body.bmi"), `${formatOneDecimal(bmi.value)} · ${bmi.category}`]);
  const range = healthyWeightRange(profile);
  if (range) rows.push([t("body.healthyWeight"), `${formatInteger(range.low)}–${formatInteger(range.high)} kg`]);
  const waistRatio = waistToHeight(profile);
  if (waistRatio) rows.push([t("body.waistToHeight"), `${formatNumber(Math.round(waistRatio.value * 100) / 100)} · ${waistRatio.category}`]);
  const resting = restingCalories(profile);
  if (resting !== null) rows.push([t("body.restingEnergy"), t("common.approx", { value: `${formatInteger(roundToStep(resting, 10))} kcal` })]);
  const expenditure = expenditureEstimate(profile);
  if (expenditure) rows.push([t("body.totalEnergy"), t("common.approx", { value: `${formatInteger(roundToStep(expenditure.value, 10))} kcal` })]);
  return rows;
}

function missingBodyInputs(profile) {
  return [
    profile.bodyWeight === null ? t("bodyFat.missing.weight") : "",
    profile.height === null ? t("bodyFat.missing.height") : "",
    profile.birthDate ? "" : t("bodyFat.missing.birthDate"),
    profile.sex ? "" : t("bodyFat.missing.sex"),
    profile.measurements.waist === null ? t("body.missing.waistNeck") : "",
  ].filter(Boolean);
}

function renderBodyValuesCard() {
  const rows = bodyValueRows(state.profile).map(([label, value]) => renderInfoRow(label, value)).join("");
  const missing = missingBodyInputs(state.profile);
  const hint = missing.length === 0 ? "" : `
    <div class="forecast-hint${rows ? " is-separated" : ""}">
      <p>${escapeHtml(t("body.missingAll", { fields: missing.join(", ") }))}</p>
      <button class="button-tinted" type="button" data-action="open-profile">${t("common.completeInProfile")}</button>
    </div>`;
  return `${rows}${hint}`;
}

export function renderBodyStats() {
  const profile = state.profile;
  const trend = weightTrend();
  setCardHtml(statsElements.bodyFatPanel, renderBodyFatPanel());
  setTileValue("stat-body-weight", profile.bodyWeight, formatOneDecimal);
  setTileValue("stat-weight-trend", trend ? trend.weeklyChange : null, formatSignedNumber);
  setCardHtml(statsElements.weighInCard, renderWeighInCard());
  setCardHtml(statsElements.weightForecastCard, renderWeightForecastCard());
  setCardHtml(statsElements.bodyValuesCard, renderBodyValuesCard());
  setCardHtml(statsElements.weighInList, renderWeighInList());
}
