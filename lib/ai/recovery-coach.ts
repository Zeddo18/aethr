export type RecoveryCoachLog = {
  log_date: string;
  sleep_start: string | null;
  sleep_end: string | null;
  energy: string | null;
  rest_feeling: string | null;
  activity_feeling: string | null;
};

/** Share only a small wellness reflection summary; never include notes or raw sleep timestamps. */
export function buildRecoveryCoachContext(rows: RecoveryCoachLog[]): string {
  const safe = rows.slice(0, 14).flatMap(row => {
    if (!row || typeof row.log_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(row.log_date)) return [];
    const allowedEnergy = [null, "low", "okay", "high"];
    const allowedRest = [null, "rested", "neutral", "tired"];
    const allowedActivity = [null, "ready", "unsure", "rest"];
    if (!allowedEnergy.includes(row.energy) || !allowedRest.includes(row.rest_feeling) ||
        !allowedActivity.includes(row.activity_feeling)) return [];
    let sleepMinutes: number | null = null;
    if (row.sleep_start !== null || row.sleep_end !== null) {
      if (typeof row.sleep_start !== "string" || typeof row.sleep_end !== "string") return [];
      const start = Date.parse(row.sleep_start), end = Date.parse(row.sleep_end);
      const minutes = (end - start) / 60000;
      if (!Number.isFinite(start) || !Number.isFinite(end) || minutes <= 0 || minutes > 1440) return [];
      sleepMinutes = Math.round(minutes);
    }
    return [{
      date: row.log_date,
      sleep_minutes: sleepMinutes,
      energy: row.energy,
      rest_feeling: row.rest_feeling,
      activity_feeling: row.activity_feeling,
    }];
  });
  return JSON.stringify(safe);
}

export function validateRecoveryCoachQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const question = value.trim();
  return question && question.length <= 800 ? question : null;
}

export function validateRecoveryCoachAnswer(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const answer = value.trim();
  return answer && answer.length <= 3000 ? answer : null;
}
