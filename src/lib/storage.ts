export type FoodEntry = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  meal: "breakfast" | "lunch" | "dinner" | "snack";
  timestamp: number;
};

export type Goals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  weightGoal: "lose" | "maintain" | "gain";
};

const ENTRIES_KEY = "ct_entries_v1";
const GOALS_KEY = "ct_goals_v1";
const FAVORITES_KEY = "ct_favorites_v1";

export const defaultGoals: Goals = {
  calories: 2000,
  protein: 150,
  carbs: 200,
  fat: 65,
  weightGoal: "maintain",
};

export function loadEntries(): FoodEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(ENTRIES_KEY) || "[]");
  } catch {
    return [];
  }
}
export function saveEntries(e: FoodEntry[]) {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(e));
  window.dispatchEvent(new Event("ct:update"));
}
export function loadGoals(): Goals {
  if (typeof window === "undefined") return defaultGoals;
  try {
    return { ...defaultGoals, ...JSON.parse(localStorage.getItem(GOALS_KEY) || "{}") };
  } catch {
    return defaultGoals;
  }
}
export function saveGoals(g: Goals) {
  localStorage.setItem(GOALS_KEY, JSON.stringify(g));
  window.dispatchEvent(new Event("ct:update"));
}
export function loadFavorites(): FoodEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
  } catch {
    return [];
  }
}
export function saveFavorites(f: FoodEntry[]) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(f));
  window.dispatchEvent(new Event("ct:update"));
}

export function isSameDay(ts: number, ref = Date.now()) {
  const a = new Date(ts);
  const b = new Date(ref);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
