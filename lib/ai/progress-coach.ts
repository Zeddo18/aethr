export type ProgressCoachMeal = { eaten_on: string };
export type ProgressCoachWorkout = { started_at: string; finished_at: string | null };
export type ProgressCoachActivity = {
  started_at: string;
  activity_type: string;
  duration_seconds: number;
  distance_km: number | string;
};

function manilaDate(value: string): string | null {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (key: string) => parts.find(part => part.type === key)?.value ?? "";
  return get("year") + "-" + get("month") + "-" + get("day");
}

function weekIndex(date: string, startDate: string, endDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < startDate || date > endDate) return null;
  const days = (Date.parse(date + "T12:00:00Z") - Date.parse(startDate + "T12:00:00Z")) / 86400000;
  return Number.isInteger(days) && days >= 0 && days < 28 ? Math.floor(days / 7) : null;
}

/** Aggregate raw user records into four weekly counts before any AI provider call. */
export function buildProgressCoachContext(
  startDate: string,
  endDate: string,
  meals: ProgressCoachMeal[],
  workouts: ProgressCoachWorkout[],
  activities: ProgressCoachActivity[],
): { context: string; partial: boolean } {
  const weeks = Array.from({ length: 4 }, (_, index) => ({
    week: "Week " + (index + 1),
    food_logging_days: 0,
    completed_workouts: 0,
    movement_sessions: 0,
    movement_minutes: 0,
    movement_km: 0,
    runs: 0,
    walks: 0,
    treadmill_sessions: 0,
  }));
  const mealDays = new Set<number>();
  for (const meal of meals.slice(0, 500)) {
    const index = weekIndex(meal?.eaten_on ?? "", startDate, endDate);
    if (index !== null) mealDays.add(index * 100 + Number(meal.eaten_on.slice(-2)));
  }
  for (let index = 0; index < 4; index++) {
    weeks[index].food_logging_days = Array.from(mealDays).filter(value => Math.floor(value / 100) === index).length;
  }
  for (const workout of workouts.slice(0, 100)) {
    if (!workout || !workout.finished_at) continue;
    const date = manilaDate(workout.started_at);
    const index = date ? weekIndex(date, startDate, endDate) : null;
    if (index !== null) weeks[index].completed_workouts++;
  }
  for (const activity of activities.slice(0, 100)) {
    if (!activity || !["run", "walk", "treadmill"].includes(activity.activity_type)) continue;
    const date = manilaDate(activity.started_at);
    const index = date ? weekIndex(date, startDate, endDate) : null;
    const seconds = Number(activity.duration_seconds);
    const distance = Number(activity.distance_km);
    if (index === null || !Number.isFinite(seconds) || seconds < 0 || seconds > 86400 ||
        !Number.isFinite(distance) || distance < 0 || distance > 1000) continue;
    weeks[index].movement_sessions++;
    weeks[index].movement_minutes += Math.round(seconds / 60);
    weeks[index].movement_km += distance;
    if (activity.activity_type === "run") weeks[index].runs++;
    if (activity.activity_type === "walk") weeks[index].walks++;
    if (activity.activity_type === "treadmill") weeks[index].treadmill_sessions++;
  }
  const normalized = weeks.map(week => ({
    ...week,
    movement_km: Math.round(week.movement_km * 10) / 10,
  }));
  return {
    context: JSON.stringify(normalized),
    partial: meals.length >= 500 || workouts.length >= 100 || activities.length >= 100,
  };
}

export function validateProgressCoachQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const question = value.trim();
  return question && question.length <= 800 ? question : null;
}

export function validateProgressCoachAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const answer = value.trim();
  return answer && answer.length <= 3000 ? answer : null;
}
