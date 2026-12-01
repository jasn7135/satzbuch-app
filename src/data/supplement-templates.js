/**
 * Quick-start entries. They fill name, category, unit and a typical intake time,
 * never a dose: the user copies the dose from their own package.
 */
export const SUPPLEMENT_TEMPLATES = [
  { id: "vitamin-d3", name: "Vitamin D3", category: "vitamin", unit: "iu", times: ["morning"], nutrient: "vitaminD" },
  { id: "magnesium", name: "Magnesium", category: "mineral", unit: "mg", times: ["evening"], nutrient: "magnesium" },
  { id: "zinc", name: "Zink", category: "mineral", unit: "mg", times: ["evening"], nutrient: "zinc" },
  { id: "omega-3", name: "Omega-3", category: "omega3", unit: "capsule", times: ["morning"], nutrient: "" },
  { id: "creatine", name: "Kreatin-Monohydrat", category: "creatine", unit: "g", times: ["morning"], nutrient: "" },
  { id: "whey", name: "Whey-Protein", category: "protein", unit: "scoop", times: ["postWorkout"], nutrient: "" },
  { id: "electrolytes", name: "Elektrolyte", category: "electrolytes", unit: "scoop", times: ["preWorkout"], nutrient: "" },
  { id: "caffeine", name: "Koffein", category: "stimulant", unit: "mg", times: ["preWorkout"], nutrient: "" },
  { id: "vitamin-b12", name: "Vitamin B12", category: "vitamin", unit: "ug", times: ["morning"], nutrient: "" },
  { id: "multivitamin", name: "Multivitamin", category: "vitamin", unit: "tablet", times: ["morning"], nutrient: "" },
];
