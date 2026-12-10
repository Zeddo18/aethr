export type RunCoachActivity = {
  activity_type: string;
  source: string;
  started_at: string;
  duration_seconds: number;
  distance_km: number | string;
};

/** Keep only bounded, validated activity summaries; never include route points or notes. */
export function buildRunCoachContext(rows: RunCoachActivity[]): string {
  const safe = rows.slice(0, 20).flatMap(row => {
    if (!row || !["run", "walk", "treadmill"].includes(row.activity_type) ||
        !["manual", "gps"].includes(row.source) ||
        typeof row.started_at !== "string" || !Number.isFinite(Date.parse(row.started_at)) ||
        !Number.isSafeInteger(row.duration_seconds) || row.duration_seconds < 1 ||
        row.duration_seconds > 86400) return [];
    const distance = Number(row.distance_km);
    if (!Number.isFinite(distance) || distance < 0 || distance > 1000) return [];
    const paceSecondsPerKm = distance > 0 ? Math.round(row.duration_seconds / distance) : null;
    return [{
      activity: row.activity_type,
      source: row.source,
      started_at: new Date(row.started_at).toISOString(),
      duration_minutes: Math.round(row.duration_seconds / 60),
      distance_km: Math.round(distance * 1000) / 1000,
      pace_seconds_per_km: paceSecondsPerKm,
    }];
  });
  return JSON.stringify(safe);
}

export function validateRunCoachQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const question = value.trim();
  return question && question.length <= 800 ? question : null;
}

export function validateRunCoachAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const answer = value.trim();
  return answer && answer.length <= 3000 ? answer : null;
}
