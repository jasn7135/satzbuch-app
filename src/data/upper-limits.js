import { t } from "../i18n/i18n.js";

/**
 * Tolerable Upper Intake Levels (UL) for adults, copied unchanged from
 * EFSA, "Overview on Tolerable Upper Intake Levels as derived by the Scientific
 * Committee on Food (SCF) and the EFSA Panel on Dietetic Products, Nutrition and
 * Allergies (NDA)", Version 11 (August 2025), Tables 1 and 3.
 * https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf
 *
 * A selection of nutrients that are common in supplements and have an adult UL.
 * Biotin, vitamin B1, B2, B12, C and K have no UL; iron and manganese only have
 * "safe levels", which EFSA says must not be read as a risk threshold. Niacin is
 * left out because its UL applies only to certain forms and sources.
 */
export const UPPER_LIMIT_SOURCE = {
  label: "EFSA, Overview on Tolerable Upper Intake Levels, Version 11 (August 2025)",
  url: "https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf",
};

export const ADULT_UPPER_LIMITS = {
  vitaminD: { label: t("nutrient.vitaminD"), amount: 100, unit: "ug", iuPerUnit: 40, scope: "all" },
  vitaminA: { label: t("nutrient.vitaminA"), amount: 3000, unit: "ug", scope: "all" },
  vitaminE: { label: t("nutrient.vitaminE"), amount: 300, unit: "mg", scope: "all" },
  vitaminB6: { label: t("nutrient.vitaminB6"), amount: 12, unit: "mg", scope: "all" },
  folicAcid: { label: t("nutrient.folicAcid"), amount: 1000, unit: "ug", scope: "supplements" },
  calcium: { label: t("nutrient.calcium"), amount: 2500, unit: "mg", scope: "all" },
  magnesium: { label: t("nutrient.magnesium"), amount: 250, unit: "mg", scope: "supplements" },
  zinc: { label: t("nutrient.zinc"), amount: 25, unit: "mg", scope: "all" },
  selenium: { label: t("nutrient.selenium"), amount: 255, unit: "ug", scope: "all" },
  iodine: { label: t("nutrient.iodine"), amount: 600, unit: "ug", scope: "all" },
  copper: { label: t("nutrient.copper"), amount: 5, unit: "mg", scope: "all" },
};
