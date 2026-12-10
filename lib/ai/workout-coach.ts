export type WorkoutCoachSession = {
  id: string;
  title: string;
  started_at: string;
  finished_at: string | null;
};
export type WorkoutCoachSet = {
  session_id: string;
  exercise_name: string;
  set_number: number;
  repetitions: number;
  weight_kg: number;
};

/** Reduce optional workout history to recent, bounded, non-identifying context. */
export function buildWorkoutCoachContext(
  sessions: WorkoutCoachSession[],
  sets: WorkoutCoachSet[],
): string {
  const sessionIndex = new Map<string, number>();
  const allowedSessions = sessions.slice(0, 12).flatMap((session, index) => {
    if (!session || typeof session.id !== "string" || typeof session.title !== "string" || !session.title.trim() ||
        typeof session.started_at !== "string" || !Number.isFinite(Date.parse(session.started_at)) ||
        (session.finished_at !== null &&
          (typeof session.finished_at !== "string" || !Number.isFinite(Date.parse(session.finished_at))))) return [];
    sessionIndex.set(session.id, index + 1);
    return [{
      title: session.title.trim().slice(0, 80),
      started_at: new Date(session.started_at).toISOString(),
      completed: session.finished_at !== null,
    }];
  });
  const safeSets = sets.slice(0, 80).flatMap(set => {
    if (!set || typeof set.session_id !== "string" || !sessionIndex.has(set.session_id) || typeof set.exercise_name !== "string" ||
        !set.exercise_name.trim() || !Number.isSafeInteger(set.set_number) ||
        set.set_number < 1 || set.set_number > 100 ||
        !Number.isSafeInteger(set.repetitions) || set.repetitions < 1 || set.repetitions > 100 ||
        typeof set.weight_kg !== "number" || !Number.isFinite(set.weight_kg) ||
        set.weight_kg < 0 || set.weight_kg > 10000) return [];
    return [{
      session_number: sessionIndex.get(set.session_id),
      exercise: set.exercise_name.trim().slice(0, 80),
      set_number: set.set_number,
      repetitions: set.repetitions,
      weight_kg: set.weight_kg,
    }];
  });
  return JSON.stringify({ sessions: allowedSessions, sets: safeSets });
}

export function validateWorkoutCoachQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const question = value.trim();
  return question && question.length <= 800 ? question : null;
}

export function validateWorkoutCoachAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const answer = value.trim();
  return answer && answer.length <= 3000 ? answer : null;
}
