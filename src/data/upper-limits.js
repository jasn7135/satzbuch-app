/**
 * Tolerable Upper Intake Levels (UL) for adults, copied unchanged from
 * EFSA, "Overview on Tolerable Upper Intake Levels as derived by the Scientific
 * Committee on Food (SCF) and the EFSA Panel on Dietetic Products, Nutrition and
 * Allergies (NDA)", Version 11 (August 2025), Tables 1 and 3.
 * https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf
 *
 * Only nutrients with an adult UL are listed. Biotin, vitamin B1, B2, B12, C and K
 * have no UL; iron and manganese only have "safe levels", which EFSA says must not
 * be read as a risk threshold, so they are left out on purpose.
 */
export const UPPER_LIMIT_SOURCE = {
  label: "EFSA, Overview on Tolerable Upper Intake Levels, Version 11 (August 2025)",
  url: "https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf",
};

export const ADULT_UPPER_LIMITS = {
  vitaminD: { label: "Vitamin D", amount: 100, unit: "ug", iuPerUnit: 40, scope: "all" },
  vitaminA: { label: "Vitamin A (Retinol)", amount: 3000, unit: "ug", scope: "all" },
  vitaminE: { label: "Vitamin E", amount: 300, unit: "mg", scope: "all" },
  vitaminB6: { label: "Vitamin B6", amount: 12, unit: "mg", scope: "all" },
  folicAcid: { label: "Folsäure", amount: 1000, unit: "ug", scope: "supplements" },
  nicotinamide: { label: "Nicotinamid", amount: 900, unit: "mg", scope: "all" },
  nicotinicAcid: { label: "Nicotinsäure", amount: 10, unit: "mg", scope: "all" },
  calcium: { label: "Calcium", amount: 2500, unit: "mg", scope: "all" },
  magnesium: { label: "Magnesium", amount: 250, unit: "mg", scope: "supplements" },
  zinc: { label: "Zink", amount: 25, unit: "mg", scope: "all" },
  selenium: { label: "Selen", amount: 255, unit: "ug", scope: "all" },
  iodine: { label: "Jod", amount: 600, unit: "ug", scope: "all" },
  copper: { label: "Kupfer", amount: 5, unit: "mg", scope: "all" },
};
