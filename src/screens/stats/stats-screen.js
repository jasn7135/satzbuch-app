import { statsView } from "../../app/dom.js";
import { state } from "../../app/state.js";
import { renderBodyPanel, renderBodyStats } from "./body-stats.js";
import { t } from "../../i18n/i18n.js";
import { renderNutritionPanel, renderNutritionStats } from "./nutrition-stats.js";
import { renderForecastCard } from "./strength-forecast-card.js";
import { renderTrainingPanel, renderTrainingStats } from "./training-stats.js";
import { playAnimation } from "../../ui/animation.js";
import { elementsById } from "../../ui/components.js";

const STATS_SEGMENTS = [
  { id: "training", label: t("tab.training") },
  { id: "nutrition", label: t("tab.nutrition") },
  { id: "body", label: t("stats.body") },
];

export const statsElements = {};

function renderSegmentedControl() {
  const buttons = STATS_SEGMENTS.map((segment) => `
    <button class="segment" type="button" role="tab" id="segment-${segment.id}" data-action="select-stats-segment" data-segment="${segment.id}" aria-controls="stats-panel-${segment.id}">${segment.label}</button>`).join("");
  return `<div class="segmented" role="tablist" aria-label="${t("stats.segmentLabel")}"><span class="segmented-indicator" id="segmented-indicator" aria-hidden="true"></span>${buttons}</div>`;
}

export function buildStatsView() {
  statsView.innerHTML = `
    <h1 class="large-title">${t("tab.stats")}</h1>
    ${renderSegmentedControl()}
    ${renderTrainingPanel()}
    ${renderNutritionPanel()}
    ${renderBodyPanel()}`;
  Object.assign(statsElements, {
    indicator: document.getElementById("segmented-indicator"),
    segmentButtons: [...statsView.querySelectorAll(".segment")],
    panels: Object.fromEntries(STATS_SEGMENTS.map((segment) => [segment.id, document.getElementById(`stats-panel-${segment.id}`)])),
  }, elementsById({
    sinceNote: "since-note",
    frequencyCard: "frequency-card",
    volumeCard: "volume-card",
    recordsCard: "records-card",
    forecastCard: "forecast-card",
    forecastNote: "forecast-note",
    forecastExplainer: "forecast-explainer",
    calorieCard: "calorie-card",
    proteinCard: "protein-card",
    balanceCard: "balance-card",
    macroCard: "macro-card",
    weighInCard: "weigh-in-card",
    weightForecastCard: "weight-forecast-card",
    bodyValuesCard: "body-values-card",
    weighInList: "weigh-in-list",
    bodyFatPanel: "body-fat-panel",
    weeklyMuscleCard: "weekly-muscle-card",
  }));
}

const STATS_RENDERERS = {
  training: renderTrainingStats,
  nutrition: renderNutritionStats,
  body: renderBodyStats,
};

function updateSegmentedControl() {
  const activeIndex = STATS_SEGMENTS.findIndex((segment) => segment.id === state.statsSegment);
  statsElements.indicator.style.setProperty("--index", activeIndex);
  statsElements.segmentButtons.forEach((button) => {
    const isSelected = button.dataset.segment === state.statsSegment;
    button.setAttribute("aria-selected", String(isSelected));
    button.tabIndex = isSelected ? 0 : -1;
  });
  for (const [segmentId, panel] of Object.entries(statsElements.panels)) panel.hidden = segmentId !== state.statsSegment;
}

export function renderStats() {
  updateSegmentedControl();
  STATS_RENDERERS[state.statsSegment]();
}

export function selectStatsSegment(segmentId) {
  if (!STATS_RENDERERS[segmentId] || segmentId === state.statsSegment) return;
  state.statsSegment = segmentId;
  renderStats();
  playAnimation(statsElements.indicator, "indicator-moving");
  playAnimation(statsElements.panels[segmentId], "fade-in");
}

export function handleStatsChange(event) {
  if (!event.target.matches("[data-forecast-select]")) return;
  state.forecastExerciseId = event.target.value;
  renderForecastCard();
  playAnimation(document.getElementById("forecast-body"), "fade-in");
}
