import { appShell } from "../app/dom.js";
import { render, selectTab } from "../app/navigation.js";
import { state } from "../app/state.js";
import { EARLIEST_BIRTH_DATE, NAME_MAX_LENGTH } from "../config/limits.js";
import { ACTIVITY_OPTIONS, EXPERIENCE_OPTIONS, isOptionValue, SEX_OPTIONS } from "../config/options.js";
import { t } from "../i18n/i18n.js";
import { isPlanEmpty } from "../model/plan.js";
import { parseBodyWeight, parseHeight } from "../model/profile-input.js";
import { isValidBirthDate, normalizeProfile, withWeightEntry } from "../model/profile.js";
import { greeting, renderHome } from "./home.js";
import { renderBodyFields, renderWeightInput } from "./profile/body-fields.js";
import { saveProfile } from "./profile/profile-screen.js";
import { startPlanSetup, useSamplePlan } from "./training/training-screen.js";
import { ICONS } from "../svg/icons.js";
import { playAnimation } from "../ui/animation.js";
import { clearFieldError, showFieldError } from "../ui/field-errors.js";
import { updateDateDisplay } from "../ui/forms.js";
import { closeSheet } from "../ui/sheet.js";
import { parseIsoDate, toIsoDate } from "../utils/dates.js";
import { fullDateFormat } from "../utils/format.js";
import { escapeHtml, sanitizeName } from "../utils/text.js";

const onboardingLayer = document.getElementById("onboarding");
export const onboardingBack = document.getElementById("onboarding-back");
const onboardingProgress = document.getElementById("onboarding-progress");
export const onboardingPage = document.getElementById("onboarding-page");

function onboardingSteps() {
  const steps = ["welcome", "name", "birth", "body"];
  return isPlanEmpty(state.plan) ? [...steps, "plan", "ready"] : [...steps, "ready"];
}

export function maybeStartOnboarding() {
  if (state.onboarding || state.profile.name) return;
  state.onboarding = { stepIndex: 0, steps: onboardingSteps(), ...state.profile, planChoice: "sample" };
  closeSheet();
  onboardingLayer.hidden = false;
  onboardingLayer.classList.remove("is-leaving");
  appShell.inert = true;
  renderOnboardingStep(0);
}

function currentOnboardingStep() {
  return state.onboarding.steps[state.onboarding.stepIndex];
}

function renderOnboardingStep(direction) {
  const { stepIndex, steps } = state.onboarding;
  onboardingBack.hidden = stepIndex === 0;
  onboardingProgress.style.setProperty("--fill-fraction", ((stepIndex + 1) / steps.length).toFixed(3));
  onboardingPage.innerHTML = ONBOARDING_TEMPLATES[currentOnboardingStep()]();
  if (direction !== 0) playAnimation(onboardingPage, direction > 0 ? "slide-in-from-right" : "slide-in-from-left");
  focusOnboardingInput();
}

function focusOnboardingInput() {
  const nameInput = document.getElementById("onboarding-name");
  if (nameInput) setTimeout(() => nameInput.focus(), 350);
}

function renderFeature(icon, title, text, order) {
  return `
    <li data-style="--order: ${order}">
      <span class="feature-icon" aria-hidden="true">${icon}</span>
      <div><p class="feature-title">${title}</p><p class="feature-text">${text}</p></div>
    </li>`;
}

function renderOnboardingFooter(label, { isDisabled = false, secondary = "" } = {}) {
  return `
    <div class="ob-footer">
      <button class="button-filled" id="onboarding-next" type="button" data-action="onboarding-next"${isDisabled ? " disabled" : ""}>${label}</button>
      ${secondary}
    </div>`;
}

const ONBOARDING_TEMPLATES = {
  welcome: () => `
    <div class="ob-body">
      <div class="app-glyph" aria-hidden="true">${ICONS.training}</div>
      <p class="ob-greeting">${greeting(new Date())}.</p>
      <h1 class="ob-title">${t("onboarding.welcome")}</h1>
      <ul class="feature-list">
        ${renderFeature(ICONS.calendar, t("onboarding.feature.plan"), t("onboarding.feature.planText"), 0)}
        ${renderFeature(ICONS.repeat, t("onboarding.feature.repeat"), t("onboarding.feature.repeatText"), 1)}
        ${renderFeature(ICONS.nutrition, t("onboarding.feature.food"), t("onboarding.feature.foodText"), 2)}
        ${renderFeature(ICONS.chart, t("onboarding.feature.progress"), t("onboarding.feature.progressText"), 3)}
      </ul>
    </div>
    ${renderOnboardingFooter(t("onboarding.next"))}`,
  name: () => `
    <div class="ob-body">
      <h1 class="ob-title">${t("onboarding.nameTitle")}</h1>
      <p class="ob-text">${t("onboarding.nameText")}</p>
      <div class="group">
        <input class="ob-input" id="onboarding-name" value="${escapeHtml(state.onboarding.name)}" placeholder="${t("onboarding.namePlaceholder")}" maxlength="${NAME_MAX_LENGTH}" autocomplete="name" enterkeyhint="next" aria-label="${t("common.name")}">
      </div>
    </div>
    ${renderOnboardingFooter(t("onboarding.next"), { isDisabled: !state.onboarding.name })}`,
  birth: () => `
    <div class="ob-body">
      <h1 class="ob-title">${t("onboarding.birthTitle")}</h1>
      <p class="ob-text">${t("onboarding.birthText")}</p>
      <div class="group">
        <div class="form-row">
          <span class="form-label" id="onboarding-birth-label">${t("profile.birthDate")}</span>
          <span class="date-display${state.onboarding.birthDate ? "" : " is-empty"}" id="onboarding-birth-display" aria-hidden="true">${state.onboarding.birthDate ? fullDateFormat.format(parseIsoDate(state.onboarding.birthDate)) : t("common.select")}</span>
          <input class="date-input" id="onboarding-birth" type="date" value="${state.onboarding.birthDate}" min="${EARLIEST_BIRTH_DATE}" max="${toIsoDate(new Date())}" aria-labelledby="onboarding-birth-label">
        </div>
      </div>
    </div>
    ${renderOnboardingFooter(t("onboarding.next"), { isDisabled: !state.onboarding.birthDate, secondary: `<button class="button-plain" type="button" data-action="onboarding-skip">${t("onboarding.later")}</button>` })}`,
  body: () => `
    <div class="ob-body">
      <h1 class="ob-title">${t("onboarding.bodyTitle")}</h1>
      <p class="ob-text">${t("onboarding.bodyText")}</p>
      <div class="group">${renderWeightInput("onboarding", "data-onboarding-field", state.onboarding.bodyWeight)}${renderBodyFields("onboarding", "data-onboarding-field", state.onboarding)}</div>
    </div>
    ${renderOnboardingFooter(t("onboarding.next"), { secondary: `<button class="button-plain" type="button" data-action="onboarding-skip">${t("onboarding.later")}</button>` })}`,
  plan: () => `
    <div class="ob-body">
      <h1 class="ob-title">${t("onboarding.planTitle")}</h1>
      <p class="ob-text">${t("onboarding.planText")}</p>
      <div class="choice-list" role="radiogroup" aria-label="${t("onboarding.start")}">
        ${renderPlanChoice("sample", t("onboarding.sample"), t("onboarding.sampleText"))}
        ${renderPlanChoice("own", t("onboarding.own"), t("onboarding.ownText"))}
      </div>
    </div>
    ${renderOnboardingFooter(t("onboarding.next"))}`,
  ready: () => `
    <div class="ob-body ob-centered">
      <div class="ready-mark" aria-hidden="true">${ICONS.check}</div>
      <h1 class="ob-title">${escapeHtml(t("onboarding.readyTitle", { name: state.onboarding.name.split(" ")[0] }))}</h1>
      <p class="ob-text">${t("onboarding.readyText")}</p>
    </div>
    ${renderOnboardingFooter(wantsOwnPlan(state.onboarding) ? t("onboarding.createPlan") : t("onboarding.toHome"))}`,
};

function wantsOwnPlan(onboarding) {
  return onboarding.steps.includes("plan") && onboarding.planChoice === "own";
}

function renderPlanChoice(choice, title, text) {
  const isSelected = state.onboarding.planChoice === choice;
  return `
    <button class="group choice${isSelected ? " is-selected" : ""}" type="button" role="radio" aria-checked="${isSelected}" data-action="onboarding-choose" data-choice="${choice}">
      <span class="choice-text"><span class="choice-title">${title}</span><span class="choice-sub">${text}</span></span>
      <span class="choice-mark" aria-hidden="true"></span>
    </button>`;
}

export function goToOnboardingStep(direction) {
  const nextIndex = state.onboarding.stepIndex + direction;
  if (nextIndex >= state.onboarding.steps.length) {
    finishOnboarding();
    return;
  }
  state.onboarding.stepIndex = Math.max(0, nextIndex);
  renderOnboardingStep(direction);
}

export function advanceOnboarding() {
  if (currentOnboardingStep() === "name" && !state.onboarding.name) return;
  goToOnboardingStep(1);
}

const ONBOARDING_SKIPPED_FIELDS = {
  birth: ["birthDate"],
  body: ["bodyWeight", "height", "sex", "experience", "activity"],
};

export function skipOnboardingStep() {
  for (const field of ONBOARDING_SKIPPED_FIELDS[currentOnboardingStep()]) state.onboarding[field] = state.profile[field];
  goToOnboardingStep(1);
}

export function chooseOnboardingPlan(choice) {
  state.onboarding.planChoice = choice;
  onboardingPage.querySelectorAll(".choice").forEach((button) => {
    const isSelected = button.dataset.choice === choice;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-checked", String(isSelected));
  });
}

function updateOnboardingNumber(event, field, parse) {
  const parsed = parse(event.target.value);
  state.onboarding[field] = parsed.error ? null : parsed.value;
  if (!parsed.error) clearFieldError(event.target);
  else if (event.type === "change") showFieldError(event.target, parsed.error);
}

export function handleOnboardingInput(event) {
  if (event.target.id === "onboarding-name") {
    state.onboarding.name = sanitizeName(event.target.value, NAME_MAX_LENGTH);
    document.getElementById("onboarding-next").disabled = !state.onboarding.name;
  }
  if (event.target.id === "onboarding-birth") {
    const value = event.target.value;
    state.onboarding.birthDate = isValidBirthDate(value) ? value : "";
    updateDateDisplay(document.getElementById("onboarding-birth-display"), state.onboarding.birthDate);
    document.getElementById("onboarding-next").disabled = !state.onboarding.birthDate;
  }
  const bodyField = event.target.dataset.onboardingField;
  if (bodyField === "bodyWeight") updateOnboardingNumber(event, "bodyWeight", parseBodyWeight);
  if (bodyField === "height") updateOnboardingNumber(event, "height", parseHeight);
  if (bodyField === "sex" && isOptionValue(SEX_OPTIONS, event.target.value)) state.onboarding.sex = event.target.value;
  if (bodyField === "experience" && isOptionValue(EXPERIENCE_OPTIONS, event.target.value)) state.onboarding.experience = event.target.value;
  if (bodyField === "activity" && isOptionValue(ACTIVITY_OPTIONS, event.target.value)) state.onboarding.activity = event.target.value;
}

export function handleOnboardingKeydown(event) {
  if (event.key !== "Enter" || !event.target.matches("input")) return;
  event.preventDefault();
  if (event.target.id === "onboarding-name") advanceOnboarding();
  else event.target.blur();
}

function finishOnboarding() {
  const { name, birthDate, sex, experience, activity, bodyWeight, height, planChoice, steps } = state.onboarding;
  const choosesPlan = steps.includes("plan");
  const startsWithOwnPlan = wantsOwnPlan(state.onboarding);
  const isNewWeight = bodyWeight !== null && bodyWeight !== state.profile.bodyWeight;
  const weightLog = isNewWeight ? withWeightEntry(state.profile.weightLog, toIsoDate(new Date()), bodyWeight) : state.profile.weightLog;
  state.onboarding = null;
  saveProfile(normalizeProfile({ ...state.profile, name, birthDate, sex, experience, activity, height, weightLog }));
  if (choosesPlan && planChoice === "sample") useSamplePlan();
  onboardingLayer.classList.add("is-leaving");
  onboardingLayer.addEventListener("animationend", () => {
    onboardingLayer.hidden = true;
    onboardingLayer.classList.remove("is-leaving");
  }, { once: true });
  appShell.inert = false;
  render();
  if (startsWithOwnPlan) startPlanSetup();
  else if (state.activeTab === "home") renderHome({ animateGreeting: true });
  else selectTab("home");
}
