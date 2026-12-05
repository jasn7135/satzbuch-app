// Shapes of the stored data, used by JSDoc annotations in src/model (type checking only, never shipped).

type IsoDate = string;
type IntakeTime = "morning" | "noon" | "evening" | "preWorkout" | "postWorkout" | "bedtime";

interface SupplementSchedule {
  times: IntakeTime[];
  weekdays: number[];
}

interface PastSchedule extends SupplementSchedule {
  until: IsoDate;
}

interface Supplement extends SupplementSchedule {
  id: string;
  name: string;
  category: string;
  brand: string;
  dose: { amount: number; unit: string };
  note: string;
  stock: { packageSize: number; remaining: number } | null;
  nutrient: string;
  createdOn: IsoDate;
  pastSchedules: PastSchedule[];
}

/** Taken intake times per day and supplement id. */
type SupplementIntakes = Record<IsoDate, Record<string, IntakeTime[]>>;

interface NutritionEntry extends Macros {
  id: string;
  date: IsoDate;
  time: string;
  name: string;
  grams: number | null;
  kcal: number;
  planItemId?: string;
  isDayTotal?: true;
}

interface EnergyRecommendation {
  expenditure: { value: number } | null;
  goalType: string;
  weeklyChange: number;
  kcal: number | null;
  isFloored: boolean;
  protein: { suggested: number; low: number; high: number } | null;
  fat: number | null;
  carbs: number | null;
}

interface Macros {
  protein: number;
  carbs: number;
  fat: number;
}
