import { homeScreen, navActions, navBack, navBar, navTitle, nutritionScreen, profileScreen, screens, statsScreen, supplementsScreen, tabTrack, trainingScreen } from "./dom.js";
import { t } from "../i18n/i18n.js";
import { state } from "./state.js";
import { renderHome } from "../screens/home.js";
import { renderNutrition } from "../screens/nutrition/nutrition-screen.js";
import { renderProfile } from "../screens/profile/profile-screen.js";
import { renderStats } from "../screens/stats/stats-screen.js";
import { renderSupplements } from "../screens/supplements/supplements-screen.js";
import { selectedDayTitle } from "../screens/training/selected-day.js";
import { renderTraining } from "../screens/training/training-screen.js";
import { ICONS } from "../svg/icons.js";
import { playAnimation, playEntrance } from "../ui/animation.js";

const COMPACT_TITLE_OFFSET = 44;

const TAB_SCREENS = {
  home: homeScreen,
  training: trainingScreen,
  nutrition: nutritionScreen,
  supplements: supplementsScreen,
  stats: statsScreen,
  profile: profileScreen,
};

const TABS = [
  { id: "home", label: t("tab.home"), icon: ICONS.home },
  { id: "training", label: t("tab.training"), icon: ICONS.training },
  { id: "nutrition", label: t("tab.nutrition"), icon: ICONS.nutrition },
  { id: "supplements", label: t("tab.supplements"), shortLabel: t("tab.supplementsShort"), icon: ICONS.capsule },
  { id: "stats", label: t("tab.stats"), icon: ICONS.stats },
  { id: "profile", label: t("tab.profile"), icon: ICONS.person, isRailOnly: true },
];

let tabIndicator = null;

let tabButtons = [];

const TAB_TITLES = {
  home: t("tab.home"),
  nutrition: t("tab.nutrition"),
  supplements: t("tab.supplements"),
  stats: t("tab.stats"),
  profile: t("tab.profile"),
};

const NAV_ACTION_BUTTONS = {
  edit: `<button class="nav-button" type="button" data-action="start-editing">${t("nav.edit")}</button>`,
  done: `<button class="nav-button is-prominent" type="button" data-action="stop-editing">${t("nav.done")}</button>`,
  none: "",
};

export function buildNavBack() {
  navBack.innerHTML = `${ICONS.chevronLeft}<span>${t("tab.home")}</span>`;
}

export function buildTabBar() {
  const buttons = TABS.map((tab) => `
    <button class="tab${tab.isRailOnly ? " is-rail-only" : ""}" type="button" data-action="select-tab" data-tab="${tab.id}">
      ${tab.icon}
      ${tab.shortLabel ? `<span class="tab-label-short">${tab.shortLabel}</span><span class="tab-label-long">${tab.label}</span>` : `<span>${tab.label}</span>`}
    </button>`).join("");
  tabTrack.innerHTML = `<span class="tab-indicator" id="tab-indicator" aria-hidden="true"></span>${buttons}`;
  tabTrack.style.setProperty("--tab-count", TABS.filter((tab) => !tab.isRailOnly).length);
  tabIndicator = document.getElementById("tab-indicator");
  tabButtons = [...tabTrack.querySelectorAll(".tab")];
}

function activeScreen() {
  return TAB_SCREENS[state.activeTab];
}

function navActionMode() {
  if (state.activeTab !== "training") return "none";
  return state.isEditing ? "done" : "edit";
}

export function updateNav() {
  navBar.dataset.tab = state.activeTab;
  navTitle.textContent = state.activeTab === "training" ? selectedDayTitle() : TAB_TITLES[state.activeTab];
  const mode = navActionMode();
  if (navActions.dataset.mode === mode) return;
  navActions.dataset.mode = mode;
  navActions.innerHTML = NAV_ACTION_BUTTONS[mode];
  if (mode !== "none") playAnimation(navActions, "fade-in");
}

export function updateCompactNav() {
  navBar.classList.toggle("is-compact", activeScreen().scrollTop > COMPACT_TITLE_OFFSET);
}

export function updateTabBar() {
  const activeIndex = tabButtons.findIndex((button) => button.dataset.tab === state.activeTab);
  tabIndicator.style.setProperty("--index", activeIndex);
  tabTrack.classList.toggle("is-on-rail-only-tab", TABS[activeIndex]?.isRailOnly === true);
  tabButtons.forEach((button) => {
    if (button.dataset.tab === state.activeTab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
}

export function renderTab(tab, { isEntering = false } = {}) {
  if (tab === "home") renderHome({ animateGreeting: isEntering });
  if (tab === "nutrition") renderNutrition();
  if (tab === "supplements") renderSupplements();
  if (tab === "stats") renderStats();
  if (tab === "profile") renderProfile();
}

export function selectTab(tab) {
  if (!TAB_SCREENS[tab]) return;
  if (tab === state.activeTab) {
    activeScreen().scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  state.activeTab = tab;
  for (const screen of screens) {
    const isActive = screen.dataset.tab === tab;
    screen.hidden = !isActive;
    if (isActive) playEntrance(screen);
  }
  renderTab(tab, { isEntering: true });
  updateTabBar();
  playAnimation(tabIndicator, "indicator-moving");
  updateNav();
  updateCompactNav();
}

export function render() {
  renderTraining();
  renderTab(state.activeTab);
  updateNav();
}
