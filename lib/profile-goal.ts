export const PROFILE_GOALS = ["maintain"] as const;
export type ProfileGoal = (typeof PROFILE_GOALS)[number];

/**
 * AETHR currently supports a neutral routine-maintenance focus only.
 * It does not store weight-loss or muscle-gain goals or prescribe targets.
 */
export function parseProfileGoal(value: unknown): ProfileGoal | null {
  if (typeof value !== "string" || value === "") return null;
  return (PROFILE_GOALS as readonly string[]).includes(value)
    ? value as ProfileGoal
    : null;
}
