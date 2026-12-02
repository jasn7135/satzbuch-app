import { homeView } from "../app/dom.js";
import { state } from "../app/state.js";
import { t } from "../i18n/i18n.js";
import { nutritionEntriesOn } from "../model/nutrition-log.js";
import { totalsOf } from "../model/nutrition.js";
import { isPlanEmpty } from "../model/plan.js";
import { allSets, liftedVolume } from "../model/sessions.js";
import { missingForecastInputs } from "../model/strength-forecast.js";
import { isWeighInDue } from "../model/weight.js";
import { describeCalorieBalance } from "./nutrition/nutrition-labels.js";
import { renderCalorieRing } from "./nutrition/nutrition-screen.js";
import { firstName, renderAvatar } from "./profile/profile-screen.js";
import { renderSupplementsTodayCard, renderWaterCard } from "./supplements/supplement-cards.js";
import { renderWeighInCard } from "./weigh-in.js";
import { ICONS } from "../svg/icons.js";
import { playAnimation } from "../ui/animation.js";
import { renderMiniRing, setCardHtml } from "../ui/components.js";
import { addDays, startOfWeek, todayIso, todayWeekday, toIsoDate, WEEKDAY_LABELS, WEEKDAYS } from "../utils/dates.js";
import { formatInteger, formatShortDate, formatTonnes, longDateFormat } from "../utils/format.js";
import { escapeHtml } from "../utils/text.js";

const homeElements = {};

export function greeting(now) {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return t("greeting.morning");
  if (hour >= 11 && hour < 18) return t("greeting.day");
  if (hour >= 18 && hour < 23) return t("greeting.evening");
  return t("greeting.night");
}

function timeOfDayIcon(now) {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return ICONS.sunrise;
  if (hour >= 11 && hour < 18) return ICONS.sun;
  if (hour >= 18 && hour < 21) return ICONS.sunset;
  return ICONS.moon;
}

export function buildHomeView() {
  homeView.innerHTML = `
    <div class="home-hero">
      <div class="home-hero-top">
        <p class="eyebrow home-date"><span class="time-symbol" id="time-symbol" aria-hidden="true"></span><span id="home-date"></span></p>
        <button class="home-avatar" type="button" data-action="open-profile" aria-label="${t("home.openProfile")}">
          <span class="avatar" id="home-avatar" aria-hidden="true"></span>
        </button>
      </div>
      <h1 class="home-greeting" id="home-greeting"></h1>
    </div>
    <h2 class="visually-hidden">${t("home.today")}</h2>
    <div class="home-grid">
      <section class="panel-card today-card is-hero" id="today-card" aria-label="${t("home.trainingToday")}"></section>
      <section class="group today-card" id="supplements-today-card" aria-label="${t("home.supplementsToday")}"></section>
      <section class="group today-card" id="nutrition-today-card" aria-label="${t("home.nutritionToday")}"></section>
      <section class="group today-card water-card" id="water-today-card" aria-label="${t("supplements.waterLabel")}"></section>
      <section class="group today-card" id="weigh-in-today-card" aria-label="${t("body.weighInLabel")}" hidden></section>
    </div>
    <h2 class="section-title">${t("home.thisWeek")}</h2>
    <div class="week-board">
      <section class="group" id="week-overview" aria-label="${t("home.trainingsThisWeek")}"></section>
      <div class="group stat-grid home-facts" id="home-facts"></div>
    </div>
    <div id="home-hint"></div>`;
  Object.assign(homeElements, {
    symbol: document.getElementById("time-symbol"),
    avatar: document.getElementById("home-avatar"),
    date: document.getElementById("home-date"),
    greeting: document.getElementById("home-greeting"),
    grid: homeView.querySelector(".home-grid"),
    todayCard: document.getElementById("today-card"),
    nutritionCard: document.getElementById("nutrition-today-card"),
    supplementsCard: document.getElementById("supplements-today-card"),
    waterCard: document.getElementById("water-today-card"),
    weighInCard: document.getElementById("weigh-in-today-card"),
    weekOverview: document.getElementById("week-overview"),
    facts: document.getElementById("home-facts"),
    hint: document.getElementById("home-hint"),
  });
}

function updateGreeting(shouldAnimate) {
  const now = new Date();
  const name = firstName();
  const text = name ? `${greeting(now)}, ${name}` : greeting(now);
  homeElements.date.textContent = longDateFormat.format(now);
  homeElements.symbol.innerHTML = timeOfDayIcon(now);
  renderAvatar(homeElements.avatar);
  if (shouldAnimate) playAnimation(homeElements.symbol, "symbol-in");
  if (!shouldAnimate && homeElements.greeting.dataset.text === text) return;
  homeElements.greeting.dataset.text = text;
  homeElements.greeting.setAttribute("aria-label", text);
  homeElements.greeting.innerHTML = text.split(" ")
    .map((word, index) => `<span class="greeting-word" style="--order: ${index}" aria-hidden="true">${escapeHtml(word)}</span>`)
    .join(" ");
}

function sessionOn(dayIndex) {
  const sessionId = `${toIsoDate(new Date())}_${dayIndex}`;
  return state.sessions.find((session) => session.id === sessionId) ?? null;
}

function nextPlannedDay(fromDay) {
  for (let offset = 1; offset <= WEEKDAYS.length; offset += 1) {
    const dayIndex = (fromDay + offset) % WEEKDAYS.length;
    if (state.plan.days[dayIndex].exercises.length > 0) return dayIndex;
  }
  return null;
}

export function renderTodayCardContent({ visual = "", label, title, text, action, actionLabel, buttonClass = "button-filled" }) {
  return `
    <div class="today-main">
      ${visual}
      <div class="today-text">
        <p class="today-label">${escapeHtml(label)}</p>
        <p class="today-title">${escapeHtml(title)}</p>
        ${text ? `<p class="today-meta">${escapeHtml(text)}</p>` : ""}
      </div>
    </div>
    <button class="${buttonClass}" type="button" data-action="${action}">${escapeHtml(actionLabel)}</button>`;
}

function describeNextTraining(today) {
  const nextDay = nextPlannedDay(today);
  if (nextDay === null) return "";
  const name = state.plan.days[nextDay].name;
  return t("home.nextTraining", { day: `${WEEKDAYS[nextDay]}${name ? `, ${name}` : ""}` });
}

function renderTodayCard() {
  if (isPlanEmpty(state.plan)) {
    return renderTodayCardContent({ label: t("tab.training"), title: t("home.noPlan"), text: t("home.noPlanText"), action: "start-plan", actionLabel: t("onboarding.createPlan") });
  }
  const today = todayWeekday();
  const day = state.plan.days[today];
  if (day.exercises.length === 0) {
    return renderTodayCardContent({ label: t("tab.training"), title: t("training.restDay"), text: describeNextTraining(today), action: "open-training", actionLabel: t("home.viewPlan"), buttonClass: "button-tinted" });
  }
  const session = sessionOn(today);
  const total = day.exercises.length;
  const done = day.exercises.filter((exercise) => session?.exercises[exercise.id]?.sets?.length).length;
  const actionLabel = done === 0 ? t("home.startTraining") : done < total ? t("home.continueTraining") : t("home.viewTraining");
  return renderTodayCardContent({
    visual: renderMiniRing({ fraction: done / total, label: `${done}/${total}`, ariaLabel: t("training.ringAria", { done, total }) }),
    label: done === total ? t("home.trainingDone") : t("tab.training"),
    title: day.name || WEEKDAYS[today],
    text: `${t("count.exercises", { count: total })}${done > 0 ? t("home.doneCount", { count: done }) : ""}`,
    action: "start-training",
    actionLabel,
  });
}

function describeTodayNutrition(totals) {
  const { kcal: calorieGoal, protein: proteinGoal } = state.nutrition.goals;
  if (totals.kcal === 0) return calorieGoal ? t("home.nothingLoggedGoal", { goal: formatInteger(calorieGoal) }) : t("home.nothingLogged");
  const parts = [calorieGoal ? describeCalorieBalance(totals.kcal, calorieGoal) : ""];
  if (proteinGoal) parts.push(t("home.proteinOfGoal", { protein: formatInteger(totals.protein), goal: formatInteger(proteinGoal) }));
  else if (totals.protein > 0) parts.push(t("home.protein", { protein: formatInteger(totals.protein) }));
  return parts.filter(Boolean).join(" · ") || t("home.nothingLogged");
}

function renderNutritionTodayCard() {
  const totals = totalsOf(nutritionEntriesOn(todayIso()));
  return renderTodayCardContent({
    visual: renderCalorieRing(totals.kcal, state.nutrition.goals.kcal),
    label: t("tab.nutrition"),
    title: `${formatInteger(totals.kcal)} kcal`,
    text: describeTodayNutrition(totals),
    action: "add-nutrition-today",
    actionLabel: t("home.addEntry"),
    buttonClass: "button-tinted",
  });
}

function trainedDatesThisWeek() {
  const weekStartIso = toIsoDate(startOfWeek(new Date()));
  const today = todayIso();
  return new Set(state.sessions.map((session) => session.date).filter((date) => date >= weekStartIso && date <= today));
}

function renderWeekOverview() {
  const today = todayWeekday();
  const monday = startOfWeek(new Date());
  const trainedDates = trainedDatesThisWeek();
  const plannedDays = state.plan.days.filter((day) => day.exercises.length > 0).length;
  const cells = WEEKDAYS.map((weekday, index) => {
    const isDone = trainedDates.has(toIsoDate(addDays(monday, index)));
    const isPlanned = state.plan.days[index].exercises.length > 0;
    const status = isDone ? "is-done" : isPlanned ? "is-planned" : "is-rest";
    const statusLabel = isDone ? t("home.trained") : isPlanned ? t("home.planned") : t("home.restDay");
    return `
      <li class="week-cell ${status}${index === today ? " is-today" : ""}" style="--order: ${index}" aria-label="${escapeHtml(`${weekday}: ${statusLabel}`)}">
        <span class="week-cell-label" aria-hidden="true">${WEEKDAY_LABELS[index]}</span>
        <span class="week-cell-mark" aria-hidden="true">${isDone ? ICONS.check : ""}</span>
      </li>`;
  }).join("");
  const caption = plannedDays > 0
    ? t("home.weekDone", { done: trainedDates.size, count: plannedDays })
    : t("home.weekCount", { count: trainedDates.size });
  return `<ol class="week-cells">${cells}</ol><p class="week-caption">${escapeHtml(caption)}</p>`;
}

function describeLastTraining() {
  const last = state.sessions[0];
  if (!last) return t("home.noneYet");
  const planName = state.plan.days[last.day].name;
  return `${formatShortDate(last.date)}${planName ? `, ${planName}` : ""}`;
}

function renderFactTile(label, value) {
  return `<div class="stat-tile"><p class="stat-label">${escapeHtml(label)}</p><p class="stat-value">${escapeHtml(value)}</p></div>`;
}

function renderHomeFacts() {
  const weekStartIso = toIsoDate(startOfWeek(new Date()));
  const weekVolume = liftedVolume(allSets(state.sessions.filter((session) => session.date >= weekStartIso)));
  return [
    renderFactTile(t("home.liftedThisWeek"), formatTonnes(weekVolume)),
    renderFactTile(t("home.lastTraining"), describeLastTraining()),
    renderFactTile(t("home.totalTrainings"), formatInteger(state.sessions.length)),
  ].join("");
}

function renderProfileHint() {
  if (missingForecastInputs().length === 0) return "";
  return `
    <section class="group home-hint">
      <div class="forecast-hint">
        <p>${t("home.profileHint")}</p>
        <button class="button-tinted" type="button" data-action="open-profile">${t("home.completeProfile")}</button>
      </div>
    </section>`;
}

export function renderHome({ animateGreeting = false, isStreakBumped = false, isWaterGoalJustReached = false } = {}) {
  const today = todayIso();
  updateGreeting(animateGreeting);
  setCardHtml(homeElements.todayCard, renderTodayCard());
  setCardHtml(homeElements.supplementsCard, renderSupplementsTodayCard(today, { isStreakBumped }));
  setCardHtml(homeElements.nutritionCard, renderNutritionTodayCard());
  setCardHtml(homeElements.waterCard, renderWaterCard(today, { isGoalJustReached: isWaterGoalJustReached }));
  homeElements.weighInCard.hidden = !isWeighInDue();
  if (!homeElements.weighInCard.hidden) setCardHtml(homeElements.weighInCard, renderWeighInCard());
  setCardHtml(homeElements.weekOverview, renderWeekOverview());
  setCardHtml(homeElements.facts, renderHomeFacts());
  setCardHtml(homeElements.hint, renderProfileHint());
}
