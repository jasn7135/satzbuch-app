import { state } from "../../app/state.js";
import { t } from "../../i18n/i18n.js";
import { BODY_FAT_CATEGORIES, bodyFatCategoryIndex, estimateBodyFat, fatFreeMassIndex, leanBodyMass } from "../../model/body-metrics.js";
import { formatInteger, formatOneDecimal } from "../../utils/format.js";
import { escapeHtml } from "../../utils/text.js";

function describeBodyFatMethod(bodyFat) {
  return bodyFat.method === "navy" ? t("bodyFat.methodNavy") : t("bodyFat.methodBmi");
}

function describeCategoryRange(categories, index) {
  const category = categories[index];
  return index === categories.length - 1 ? t("bodyFat.rangeFrom", { min: category.min }) : `${category.min}–${category.max - 1} %`;
}

function renderBodyFatGauge(percent, categories, activeIndex) {
  const low = categories[0].min;
  const high = categories.at(-1).max;
  const position = ((Math.min(high, Math.max(low, percent)) - low) / (high - low)) * 100;
  const segments = categories.map((category, index) => `<span class="fat-gauge-segment${index === activeIndex ? " is-active" : ""}" data-style="flex-grow: ${category.max - category.min}"></span>`).join("");
  return `
    <div class="fat-gauge" aria-hidden="true">
      <div class="fat-gauge-track">${segments}</div>
      <span class="fat-gauge-rail" data-style="--position: ${position.toFixed(1)}%"><span class="fat-gauge-marker"></span></span>
    </div>
    <div class="fat-gauge-scale" aria-hidden="true"><span>${low} %</span><span>${high} %</span></div>`;
}

function renderBodyFact(label, value) {
  return `<div class="body-fact"><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function renderBodyFatFacts(profile, bodyFat) {
  const leanMass = leanBodyMass(profile, bodyFat);
  if (leanMass === null) return "";
  const facts = [
    renderBodyFact(t("bodyFat.fatMass"), `${formatOneDecimal(profile.bodyWeight - leanMass)} kg`),
    renderBodyFact(t("bodyFat.leanMass"), `${formatOneDecimal(leanMass)} kg`),
  ];
  if (bodyFat.method === "navy") facts.push(renderBodyFact("FFMI", formatOneDecimal(fatFreeMassIndex(profile, bodyFat))));
  return `<dl class="body-facts">${facts.join("")}</dl>`;
}

function missingBodyFatInputs(profile) {
  return [
    profile.bodyWeight === null ? t("bodyFat.missing.weight") : "",
    profile.height === null ? t("bodyFat.missing.height") : "",
    profile.birthDate ? "" : t("bodyFat.missing.birthDate"),
    profile.sex ? "" : t("bodyFat.missing.sex"),
  ].filter(Boolean);
}

function renderMissingBodyFat(profile) {
  const missing = missingBodyFatInputs(profile);
  const reason = missing.length ? t("bodyFat.missing", { fields: missing.join(", ") }) : t("bodyFat.unreliable");
  return `
    <p class="body-fat-label">${t("bodyFat.label")}</p>
    <p class="body-fat-title">${t("bodyFat.notEstimated")}</p>
    <p class="body-fat-text">${escapeHtml(reason)}</p>
    <button class="button-tinted" type="button" data-action="open-profile">${t("common.completeInProfile")}</button>`;
}

export function renderBodyFatPanel() {
  const profile = state.profile;
  const bodyFat = estimateBodyFat(profile);
  if (!bodyFat) return renderMissingBodyFat(profile);
  const percent = Math.round(bodyFat.percent);
  const categories = BODY_FAT_CATEGORIES[profile.sex];
  const index = bodyFatCategoryIndex(percent, categories);
  return `
    <div class="body-fat-head">
      <div>
        <p class="body-fat-label">${t("bodyFat.label")}</p>
        <p class="body-fat-value">${formatInteger(percent)}<span class="unit"> %</span></p>
      </div>
      <div class="body-fat-category">
        <p class="body-fat-category-name">${escapeHtml(categories[index].label)}</p>
        <p class="body-fat-label">${escapeHtml(describeCategoryRange(categories, index))}</p>
      </div>
    </div>
    ${renderBodyFatGauge(percent, categories, index)}
    ${renderBodyFatFacts(profile, bodyFat)}
    <p class="body-fat-method">${escapeHtml(t("bodyFat.source", { method: describeBodyFatMethod(bodyFat) }))}</p>`;
}
